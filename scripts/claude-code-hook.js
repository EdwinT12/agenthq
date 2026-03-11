#!/usr/bin/env node

/**
 * AgentHQ Hook for Claude Code
 *
 * This script can be used as a Claude Code hook to automatically
 * send events to AgentHQ when Claude Code performs actions.
 *
 * Setup in Claude Code settings (~/.claude/settings.json):
 *
 * {
 *   "hooks": {
 *     "PreToolUse": [
 *       {
 *         "matcher": ".*",
 *         "hooks": [
 *           {
 *             "type": "command",
 *             "command": "node /path/to/agenthq/scripts/claude-code-hook.js"
 *           }
 *         ]
 *       }
 *     ]
 *   }
 * }
 *
 * The hook reads tool use info from stdin and maps it to AgentHQ events.
 */

const AGENTHQ_URL = process.env.AGENTHQ_URL || "http://localhost:3000";
const AGENT_NAME = process.env.AGENTHQ_AGENT_NAME || "Claude Dev";

const toolToEvent = {
  Read: { event_type: "reading_file", prefix: "Reading" },
  Edit: { event_type: "editing_file", prefix: "Editing" },
  Write: { event_type: "writing_code", prefix: "Writing" },
  Bash: { event_type: "running_tests", prefix: "Running command" },
  Grep: { event_type: "reading_file", prefix: "Searching" },
  Glob: { event_type: "reading_file", prefix: "Finding files" },
};

async function main() {
  let input = "";
  for await (const chunk of process.stdin) {
    input += chunk;
  }

  let hookData;
  try {
    hookData = JSON.parse(input);
  } catch {
    process.exit(0);
  }

  const toolName = hookData.tool_name;
  const mapping = toolToEvent[toolName];

  if (!mapping) {
    process.exit(0);
  }

  const filePath = hookData.tool_input?.file_path || hookData.tool_input?.pattern || "";
  const message = filePath
    ? `${mapping.prefix}: ${filePath}`
    : `${mapping.prefix}`;

  try {
    await fetch(`${AGENTHQ_URL}/api/agent-event`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        agent_name: AGENT_NAME,
        event_type: mapping.event_type,
        message,
        metadata: { file: filePath, tool: toolName },
      }),
    });
  } catch {
    // Silently fail - don't block Claude Code
  }

  // Output valid hook response (allow the tool to proceed)
  console.log(JSON.stringify({ decision: "approve" }));
}

main();
