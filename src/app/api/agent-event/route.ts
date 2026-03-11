import { NextRequest, NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";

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

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { agent_name, event_type, message, metadata } = body;

    if (!agent_name || !event_type) {
      return NextResponse.json(
        { error: "agent_name and event_type are required" },
        { status: 400 }
      );
    }

    // Find or create agent
    let { data: agent } = await supabase
      .from("agents")
      .select("id")
      .eq("name", agent_name)
      .single();

    if (!agent) {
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

      const { data: newAgent, error: createError } = await supabase
        .from("agents")
        .insert({
          name: agent_name,
          role: body.role || guessRole(agent_name),
          avatar: "/avatars/default.png",
          status: "idle",
          company_id: company!.id,
        })
        .select("id")
        .single();

      if (createError) {
        return NextResponse.json({ error: createError.message }, { status: 500 });
      }
      agent = newAgent;
    }

    // Map event types to agent status
    const statusMap: Record<string, string> = {
      starting_task: "working",
      reading_file: "working",
      writing_code: "working",
      editing_file: "working",
      running_tests: "working",
      running_ci: "working",
      deploying: "working",
      debugging: "working",
      investigating: "working",
      fixing_bug: "working",
      searching: "working",
      reviewing: "working",
      collaborating: "working",
      meeting: "working",
      planning: "thinking",
      thinking: "thinking",
      finished_task: "idle",
      idle: "idle",
      // Incident types
      test_failed: "working",
      deploy_failed: "working",
      error: "working",
      runtime_error: "working",
      incident: "working",
    };

    const newStatus = statusMap[event_type] || "working";

    await supabase
      .from("agents")
      .update({ status: newStatus })
      .eq("id", agent!.id);

    const { data: event, error: eventError } = await supabase
      .from("events")
      .insert({
        agent_id: agent!.id,
        event_type,
        message: message || event_type,
        metadata: metadata || {},
      })
      .select()
      .single();

    if (eventError) {
      return NextResponse.json({ error: eventError.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, event });
  } catch {
    return NextResponse.json(
      { error: "Invalid request body" },
      { status: 400 }
    );
  }
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const agentId = searchParams.get("agent_id");
  const limit = parseInt(searchParams.get("limit") || "20");

  let query = supabase
    .from("events")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(limit);

  if (agentId) {
    query = query.eq("agent_id", agentId);
  }

  const { data, error } = await query;

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ events: data });
}
