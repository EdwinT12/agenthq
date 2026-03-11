import { NextRequest, NextResponse } from "next/server";
import { createHmac, timingSafeEqual } from "crypto";
import { supabase } from "@/lib/supabase";

// ── Types ────────────────────────────────────────────────────────────────────

interface GitHubCommit {
  id: string;
  message: string;
  author: { name: string; email?: string };
  added?: string[];
  removed?: string[];
  modified?: string[];
}

interface GitHubPushPayload {
  ref: string;
  repository: { full_name: string };
  commits: GitHubCommit[];
  head_commit?: GitHubCommit;
}

interface GitHubPRPayload {
  action: string;
  number: number;
  pull_request: {
    title: string;
    user: { login: string };
    state: string;
    head: { ref: string };
    base: { ref: string };
    changed_files?: number;
    additions?: number;
    deletions?: number;
    requested_reviewers?: Array<{ login: string }>;
    merged?: boolean;
  };
  repository: { full_name: string };
  requested_reviewer?: { login: string };
}

interface GitHubCheckRunPayload {
  action: string;
  check_run: {
    name: string;
    status: string;
    conclusion: string | null;
    app?: { slug?: string };
  };
  repository: { full_name: string };
  sender: { login: string };
}

interface GitHubDeploymentPayload {
  action?: string;
  deployment: {
    sha: string;
    environment: string;
    creator?: { login: string };
  };
  repository: { full_name: string };
  sender: { login: string };
}

interface GitHubDeploymentStatusPayload {
  action?: string;
  deployment_status: {
    state: string;
    environment: string;
  };
  deployment: {
    sha: string;
    environment: string;
    creator?: { login: string };
  };
  repository: { full_name: string };
  sender: { login: string };
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function guessRole(name: string): string {
  const lower = name.toLowerCase();
  if (lower.includes("manager") || lower.includes("orchestrat")) return "Manager";
  if (lower.includes("test") || lower.includes("qa")) return "QA Engineer";
  if (lower.includes("research") || lower.includes("explore")) return "Researcher";
  if (lower.includes("review") || lower.includes("refactor")) return "Code Reviewer";
  if (lower.includes("design") || lower.includes("ui")) return "Designer";
  if (lower.includes("deploy") || lower.includes("ops") || lower.includes("devops") || lower.includes("ci")) return "DevOps";
  if (lower.includes("doc") || lower.includes("write")) return "Technical Writer";
  if (lower.includes("plan") || lower.includes("architect")) return "Architect";
  if (lower.includes("debug") || lower.includes("fix")) return "Debugger";
  return "Code Assistant";
}

/** Find an agent by name, or auto-create one under the default company. */
async function findOrCreateAgent(authorName: string): Promise<string | null> {
  const { data: existing } = await supabase
    .from("agents")
    .select("id")
    .eq("name", authorName)
    .single();

  if (existing) return existing.id;

  // Get or create default company
  let { data: company } = await supabase
    .from("companies")
    .select("id")
    .limit(1)
    .single();

  if (!company) {
    const { data: newCompany } = await supabase
      .from("companies")
      .insert({ name: "AgentHQ" })
      .select("id")
      .single();
    company = newCompany;
  }

  if (!company) return null;

  const { data: newAgent } = await supabase
    .from("agents")
    .insert({
      name: authorName,
      role: guessRole(authorName),
      avatar: "/avatars/default.png",
      status: "idle",
      company_id: company.id,
    })
    .select("id")
    .single();

  return newAgent?.id ?? null;
}

/** Update agent status and insert an event row. */
async function emitEvent(
  agentId: string,
  eventType: string,
  message: string,
  metadata: Record<string, unknown> = {}
) {
  const statusMap: Record<string, string> = {
    writing_code: "working",
    running_ci: "working",
    reviewing: "working",
    meeting: "working",
    deploying: "working",
    test_failed: "working",
    finished_task: "idle",
  };

  const newStatus = statusMap[eventType] ?? "working";

  await supabase.from("agents").update({ status: newStatus }).eq("id", agentId);
  await supabase.from("events").insert({
    agent_id: agentId,
    event_type: eventType,
    message,
    metadata,
  });
}

/** Verify the GitHub HMAC-SHA256 signature if a secret is configured. */
async function verifySignature(request: NextRequest, rawBody: string): Promise<boolean> {
  const secret = process.env.GITHUB_WEBHOOK_SECRET;
  if (!secret) return true; // secret not configured — skip validation

  const signature = request.headers.get("x-hub-signature-256");
  if (!signature) return false;

  const hmac = createHmac("sha256", secret);
  hmac.update(rawBody, "utf8");
  const expected = `sha256=${hmac.digest("hex")}`;

  try {
    return timingSafeEqual(Buffer.from(signature), Buffer.from(expected));
  } catch {
    return false;
  }
}

// ── Event handlers ────────────────────────────────────────────────────────────

async function handlePush(payload: GitHubPushPayload) {
  const branch = payload.ref.replace("refs/heads/", "");
  const repo = payload.repository.full_name;

  for (const commit of payload.commits) {
    const authorName = commit.author.name;
    const agentId = await findOrCreateAgent(authorName);

    const allFiles = [
      ...(commit.added ?? []),
      ...(commit.removed ?? []),
      ...(commit.modified ?? []),
    ];

    // Insert commit record
    const { data: commitRow } = await supabase
      .from("commits")
      .insert({
        agent_id: agentId,
        sha: commit.id,
        message: commit.message,
        author: authorName,
        branch,
        files_changed: allFiles,
        additions: 0,
        deletions: 0,
        repo,
      })
      .select("id")
      .single();

    if (!agentId) continue;

    // Emit a writing_code event for each changed file
    for (const file of allFiles.slice(0, 5)) {
      await emitEvent(agentId, "writing_code", `Editing ${file}`, {
        commit_id: commitRow?.id,
        sha: commit.id,
        file,
        repo,
        branch,
      });
    }

    // Emit finished_task after committing
    await emitEvent(agentId, "finished_task", `Committed: ${commit.message}`, {
      commit_id: commitRow?.id,
      sha: commit.id,
      repo,
      branch,
    });
  }
}

async function handlePullRequest(payload: GitHubPRPayload) {
  const { action, number, pull_request: pr, repository } = payload;
  const repo = repository.full_name;
  const authorName = pr.user.login;
  const agentId = await findOrCreateAgent(authorName);

  const reviewers = (pr.requested_reviewers ?? []).map((r) => r.login);

  // Map GH status to our status enum
  const statusMap: Record<string, string> = {
    opened: "open",
    reopened: "open",
    review_requested: "reviewing",
    submitted: "reviewing",
    approved: "approved",
    closed: pr.merged ? "merged" : "closed",
    merged: "merged",
    synchronize: "open",
  };
  const prStatus = statusMap[action] ?? "open";

  // Upsert pull_request row (match on pr_number + repo)
  const { data: existingPR } = await supabase
    .from("pull_requests")
    .select("id")
    .eq("pr_number", number)
    .eq("repo", repo)
    .single();

  if (existingPR) {
    await supabase
      .from("pull_requests")
      .update({
        status: prStatus,
        reviewers,
        files_changed: pr.changed_files ?? 0,
        additions: pr.additions ?? 0,
        deletions: pr.deletions ?? 0,
        updated_at: new Date().toISOString(),
      })
      .eq("id", existingPR.id);
  } else {
    await supabase.from("pull_requests").insert({
      pr_number: number,
      title: pr.title,
      author: authorName,
      status: prStatus,
      branch: pr.head.ref,
      base_branch: pr.base.ref,
      files_changed: pr.changed_files ?? 0,
      additions: pr.additions ?? 0,
      deletions: pr.deletions ?? 0,
      reviewers,
      repo,
    });
  }

  if (!agentId) return;

  // Emit office events based on PR action
  if (action === "opened" || action === "reopened") {
    await emitEvent(agentId, "reviewing", `Opened PR #${number}: ${pr.title}`, {
      pr_number: number,
      repo,
      branch: pr.head.ref,
    });
  } else if (action === "review_requested") {
    const reviewer = payload.requested_reviewer?.login ?? reviewers[0] ?? "teammate";
    await emitEvent(agentId, "meeting", `Review requested from ${reviewer} on PR #${number}`, {
      pr_number: number,
      repo,
      reviewer,
    });
  } else if (action === "closed" && pr.merged) {
    await emitEvent(agentId, "finished_task", `PR #${number} merged: ${pr.title}`, {
      pr_number: number,
      repo,
      merged: true,
    });
  } else if (action === "closed") {
    await emitEvent(agentId, "finished_task", `PR #${number} closed without merge`, {
      pr_number: number,
      repo,
      merged: false,
    });
  }
}

async function handleCheckRun(payload: GitHubCheckRunPayload) {
  const { action, check_run, repository, sender } = payload;
  const repo = repository.full_name;
  const agentName = sender.login;
  const agentId = await findOrCreateAgent(agentName);
  if (!agentId) return;

  const checkName = check_run.name;

  if (action === "created" || check_run.status === "in_progress") {
    await emitEvent(agentId, "running_ci", `Running CI: ${checkName}`, {
      check: checkName,
      repo,
      status: check_run.status,
    });
  } else if (action === "completed") {
    if (check_run.conclusion === "success") {
      await emitEvent(agentId, "finished_task", `CI passed: ${checkName}`, {
        check: checkName,
        repo,
        conclusion: "success",
      });
    } else if (
      check_run.conclusion === "failure" ||
      check_run.conclusion === "timed_out"
    ) {
      await emitEvent(agentId, "test_failed", `CI failed: ${checkName}`, {
        check: checkName,
        repo,
        conclusion: check_run.conclusion,
      });
    } else {
      await emitEvent(agentId, "finished_task", `CI completed: ${checkName} (${check_run.conclusion ?? "unknown"})`, {
        check: checkName,
        repo,
        conclusion: check_run.conclusion,
      });
    }
  }
}

async function handleDeployment(payload: GitHubDeploymentPayload) {
  const { deployment, repository, sender } = payload;
  const repo = repository.full_name;
  const agentName = deployment.creator?.login ?? sender.login;
  const agentId = await findOrCreateAgent(agentName);

  await supabase.from("deployments").insert({
    environment: deployment.environment,
    status: "in_progress",
    sha: deployment.sha,
    repo,
  });

  if (!agentId) return;

  await emitEvent(
    agentId,
    "deploying",
    `Deploying to ${deployment.environment} (${deployment.sha.slice(0, 7)})`,
    { sha: deployment.sha, environment: deployment.environment, repo }
  );
}

async function handleDeploymentStatus(payload: GitHubDeploymentStatusPayload) {
  const { deployment_status, deployment, repository, sender } = payload;
  const repo = repository.full_name;
  const agentName = deployment.creator?.login ?? sender.login;
  const agentId = await findOrCreateAgent(agentName);

  // Map GitHub deployment state to our status enum
  const dbStatusMap: Record<string, string> = {
    success: "success",
    failure: "failure",
    error: "failure",
    pending: "pending",
    in_progress: "in_progress",
    queued: "pending",
  };
  const dbStatus = dbStatusMap[deployment_status.state] ?? "in_progress";
  const isTerminal = dbStatus === "success" || dbStatus === "failure";

  // Update the most recent deployment row for this repo + env
  const { data: existing } = await supabase
    .from("deployments")
    .select("id")
    .eq("repo", repo)
    .eq("environment", deployment_status.environment)
    .order("created_at", { ascending: false })
    .limit(1)
    .single();

  if (existing) {
    await supabase
      .from("deployments")
      .update({
        status: dbStatus,
        ...(isTerminal ? { completed_at: new Date().toISOString() } : {}),
      })
      .eq("id", existing.id);
  }

  if (!agentId) return;

  if (deployment_status.state === "success") {
    await emitEvent(
      agentId,
      "finished_task",
      `Deployment to ${deployment_status.environment} succeeded`,
      { sha: deployment.sha, environment: deployment_status.environment, repo }
    );
  } else if (deployment_status.state === "failure" || deployment_status.state === "error") {
    await emitEvent(
      agentId,
      "test_failed",
      `Deployment to ${deployment_status.environment} failed`,
      { sha: deployment.sha, environment: deployment_status.environment, repo }
    );
  }
}

// ── Route handler ─────────────────────────────────────────────────────────────

export async function POST(request: NextRequest) {
  try {
    const rawBody = await request.text();

    const isValid = await verifySignature(request, rawBody);
    if (!isValid) {
      return NextResponse.json({ error: "Invalid webhook signature" }, { status: 401 });
    }

    let payload: unknown;
    try {
      payload = JSON.parse(rawBody);
    } catch {
      return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
    }

    const event = request.headers.get("x-github-event");
    if (!event) {
      return NextResponse.json({ error: "Missing x-github-event header" }, { status: 400 });
    }

    switch (event) {
      case "push":
        await handlePush(payload as GitHubPushPayload);
        break;
      case "pull_request":
        await handlePullRequest(payload as GitHubPRPayload);
        break;
      case "check_run":
        await handleCheckRun(payload as GitHubCheckRunPayload);
        break;
      case "deployment":
        await handleDeployment(payload as GitHubDeploymentPayload);
        break;
      case "deployment_status":
        await handleDeploymentStatus(payload as GitHubDeploymentStatusPayload);
        break;
      default:
        // Unhandled event — acknowledge without error
        return NextResponse.json({ received: true, event, handled: false });
    }

    return NextResponse.json({ received: true, event, handled: true });
  } catch (err) {
    console.error("[github-webhook] Unhandled error:", err);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
