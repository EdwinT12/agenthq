#!/usr/bin/env node
/**
 * demo-github.js
 *
 * Sends a sequence of fake GitHub webhook events to the local dev server to
 * exercise the /api/github-webhook route and trigger office animations.
 *
 * Usage:
 *   node scripts/demo-github.js
 *
 * Optional env vars:
 *   WEBHOOK_URL   - defaults to http://localhost:3000/api/github-webhook
 *   GITHUB_WEBHOOK_SECRET - must match the server's secret if validation is on
 */

const crypto = require("crypto");

const WEBHOOK_URL =
  process.env.WEBHOOK_URL || "http://localhost:3000/api/github-webhook";
const SECRET = process.env.GITHUB_WEBHOOK_SECRET || "";

// ── Helpers ──────────────────────────────────────────────────────────────────

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function sign(body) {
  if (!SECRET) return null;
  const hmac = crypto.createHmac("sha256", SECRET);
  hmac.update(body, "utf8");
  return `sha256=${hmac.digest("hex")}`;
}

async function send(event, payload) {
  const body = JSON.stringify(payload);
  const headers = {
    "Content-Type": "application/json",
    "X-GitHub-Event": event,
    "X-GitHub-Delivery": crypto.randomUUID(),
  };

  const sig = sign(body);
  if (sig) headers["X-Hub-Signature-256"] = sig;

  try {
    const res = await fetch(WEBHOOK_URL, { method: "POST", headers, body });
    const json = await res.json();
    const status = res.ok ? "OK" : "FAIL";
    console.log(`[${status}] ${event} -> ${res.status}`, JSON.stringify(json));
  } catch (err) {
    console.error(`[ERROR] ${event}:`, err.message);
  }
}

// ── Payloads ─────────────────────────────────────────────────────────────────

const REPO = { full_name: "acme-org/ai-dashboard" };

const COMMIT_SHA_1 = "a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2";
const COMMIT_SHA_2 = "b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3";
const COMMIT_SHA_3 = "c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4";
const DEPLOY_SHA   = "d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5";
const PR_NUMBER    = 42;

// 1. Push with 3 commits
const pushPayload = {
  ref: "refs/heads/feature/github-integration",
  repository: REPO,
  commits: [
    {
      id: COMMIT_SHA_1,
      message: "feat: add GitHub webhook handler",
      author: { name: "Claude Dev", email: "claude@acme.io" },
      added: ["src/app/api/github-webhook/route.ts"],
      modified: [],
      removed: [],
    },
    {
      id: COMMIT_SHA_2,
      message: "feat: add GitHub schema tables",
      author: { name: "Claude Dev", email: "claude@acme.io" },
      added: ["database/github-schema.sql"],
      modified: ["database/schema.sql"],
      removed: [],
    },
    {
      id: COMMIT_SHA_3,
      message: "chore: add demo script",
      author: { name: "Claude Dev", email: "claude@acme.io" },
      added: ["scripts/demo-github.js"],
      modified: ["README.md"],
      removed: [],
    },
  ],
  head_commit: {
    id: COMMIT_SHA_3,
    message: "chore: add demo script",
    author: { name: "Claude Dev", email: "claude@acme.io" },
    added: ["scripts/demo-github.js"],
    modified: ["README.md"],
    removed: [],
  },
};

// 2. PR opened
const prOpenedPayload = {
  action: "opened",
  number: PR_NUMBER,
  pull_request: {
    title: "feat: GitHub integration for AgentHQ",
    user: { login: "Claude Dev" },
    state: "open",
    head: { ref: "feature/github-integration" },
    base: { ref: "main" },
    changed_files: 3,
    additions: 280,
    deletions: 12,
    requested_reviewers: [],
    merged: false,
  },
  repository: REPO,
};

// 3. PR review requested
const prReviewPayload = {
  action: "review_requested",
  number: PR_NUMBER,
  pull_request: {
    title: "feat: GitHub integration for AgentHQ",
    user: { login: "Claude Dev" },
    state: "open",
    head: { ref: "feature/github-integration" },
    base: { ref: "main" },
    changed_files: 3,
    additions: 280,
    deletions: 12,
    requested_reviewers: [{ login: "Refactor Agent" }],
    merged: false,
  },
  requested_reviewer: { login: "Refactor Agent" },
  repository: REPO,
};

// 4a. CI check started
const checkRunCreatedPayload = {
  action: "created",
  check_run: {
    name: "TypeScript / Build",
    status: "in_progress",
    conclusion: null,
    app: { slug: "github-actions" },
  },
  repository: REPO,
  sender: { login: "Claude Dev" },
};

// 4b. CI check passed
const checkRunPassedPayload = {
  action: "completed",
  check_run: {
    name: "TypeScript / Build",
    status: "completed",
    conclusion: "success",
    app: { slug: "github-actions" },
  },
  repository: REPO,
  sender: { login: "Claude Dev" },
};

// 5a. Deployment created
const deploymentPayload = {
  deployment: {
    sha: DEPLOY_SHA,
    environment: "production",
    creator: { login: "Claude Dev" },
  },
  repository: REPO,
  sender: { login: "Claude Dev" },
};

// 5b. Deployment succeeded
const deploymentStatusPayload = {
  deployment_status: {
    state: "success",
    environment: "production",
  },
  deployment: {
    sha: DEPLOY_SHA,
    environment: "production",
    creator: { login: "Claude Dev" },
  },
  repository: REPO,
  sender: { login: "Claude Dev" },
};

// ── Main sequence ─────────────────────────────────────────────────────────────

(async () => {
  console.log("=== AgentHQ GitHub Demo ===");
  console.log(`Target: ${WEBHOOK_URL}\n`);

  console.log("Step 1/5: Push with 3 commits...");
  await send("push", pushPayload);
  await sleep(2500);

  console.log("\nStep 2/5: PR opened...");
  await send("pull_request", prOpenedPayload);
  await sleep(2000);

  console.log("\nStep 3/5: PR review requested...");
  await send("pull_request", prReviewPayload);
  await sleep(2500);

  console.log("\nStep 4/5: CI check started...");
  await send("check_run", checkRunCreatedPayload);
  await sleep(3000);

  console.log("       CI check passed...");
  await send("check_run", checkRunPassedPayload);
  await sleep(2000);

  console.log("\nStep 5/5: Deployment triggered...");
  await send("deployment", deploymentPayload);
  await sleep(3000);

  console.log("       Deployment succeeded...");
  await send("deployment_status", deploymentStatusPayload);

  console.log("\nDone! Check the AgentHQ dashboard for live updates.");
})();
