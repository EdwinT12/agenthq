#!/usr/bin/env node

/**
 * AgentHQ Event Sender
 *
 * Send events from any terminal agent to the AgentHQ dashboard.
 *
 * Usage:
 *   node send-event.js --agent "Claude Dev" --type reading_file --message "Reading auth.ts"
 *
 * Or use the sendEvent function in your own scripts:
 *   const { sendEvent } = require('./send-event');
 *   await sendEvent({ agent_name: "Claude Dev", event_type: "writing_code", message: "Updating login" });
 */

const AGENTHQ_URL = process.env.AGENTHQ_URL || "http://localhost:3000";

async function sendEvent({ agent_name, event_type, message, metadata }) {
  const res = await fetch(`${AGENTHQ_URL}/api/agent-event`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ agent_name, event_type, message, metadata }),
  });

  const data = await res.json();

  if (!res.ok) {
    console.error(`Error: ${data.error}`);
    return null;
  }

  console.log(`Event sent: [${event_type}] ${message}`);
  return data;
}

// CLI usage
if (require.main === module) {
  const args = process.argv.slice(2);
  const flags = {};

  for (let i = 0; i < args.length; i += 2) {
    const key = args[i].replace("--", "");
    flags[key] = args[i + 1];
  }

  if (!flags.agent || !flags.type) {
    console.log("Usage: node send-event.js --agent <name> --type <event_type> --message <msg>");
    console.log("");
    console.log("Event types: starting_task, reading_file, writing_code, editing_file, running_tests, thinking, finished_task");
    process.exit(1);
  }

  sendEvent({
    agent_name: flags.agent,
    event_type: flags.type,
    message: flags.message || flags.type,
    metadata: flags.file ? { file: flags.file } : {},
  });
}

module.exports = { sendEvent };
