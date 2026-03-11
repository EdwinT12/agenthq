#!/usr/bin/env node

/**
 * AgentHQ Demo Simulation v2
 *
 * Simulates a full office workflow: agents moving between rooms,
 * working at desks, running CI, debugging, and an incident scenario.
 *
 * Usage: node scripts/demo-simulation.js
 */

const { sendEvent } = require("./send-event");

const scenarios = [
  // Manager assigns work
  { agent_name: "Manager AI", event_type: "planning", message: "Planning sprint tasks for the team" },
  { agent_name: "Manager AI", event_type: "starting_task", message: "Assigning auth refactor to Claude Dev" },

  // Claude Dev starts coding
  { agent_name: "Claude Dev", event_type: "starting_task", message: "Starting authentication refactor" },
  { agent_name: "Claude Dev", event_type: "reading_file", message: "Reading auth module", metadata: { file: "src/auth/authentication.ts" } },

  // Research Agent explores
  { agent_name: "Research Agent", event_type: "reading_file", message: "Analyzing project structure", metadata: { file: "src/index.ts" } },
  { agent_name: "Research Agent", event_type: "searching", message: "Searching for auth patterns" },

  // Claude Dev writing code at workspace
  { agent_name: "Claude Dev", event_type: "writing_code", message: "Implementing token validation", metadata: { file: "src/auth/validateToken.ts" } },

  // Test Agent starts testing -> server room
  { agent_name: "Test Agent", event_type: "running_tests", message: "Running unit test suite" },

  // Research finishes
  { agent_name: "Research Agent", event_type: "finished_task", message: "Research complete - found 3 patterns" },

  // Claude Dev edits more files
  { agent_name: "Claude Dev", event_type: "editing_file", message: "Updating middleware", metadata: { file: "src/middleware.ts" } },
  { agent_name: "Claude Dev", event_type: "editing_file", message: "Refactoring database calls", metadata: { file: "src/db/queries.ts" } },

  // Code Reviewer starts -> meeting room
  { agent_name: "Refactor Agent", event_type: "reviewing", message: "Reviewing Claude Dev's changes" },

  // CI pipeline -> server room
  { agent_name: "CI Agent", event_type: "running_ci", message: "Running CI pipeline - build step" },
  { agent_name: "Test Agent", event_type: "finished_task", message: "All 24 tests passed" },

  // INCIDENT: CI fails!
  { agent_name: "CI Agent", event_type: "test_failed", message: "Integration test failed: auth/login.test.ts" },

  // Agents rush to debug lab
  { agent_name: "Claude Dev", event_type: "debugging", message: "Investigating test failure in login flow" },
  { agent_name: "Debug Bot", event_type: "investigating", message: "Analyzing error stack trace" },

  // Fix the bug
  { agent_name: "Claude Dev", event_type: "fixing_bug", message: "Found issue: missing token refresh", metadata: { file: "src/auth/refresh.ts" } },
  { agent_name: "Claude Dev", event_type: "writing_code", message: "Implementing fix", metadata: { file: "src/auth/refresh.ts" } },

  // Re-run CI
  { agent_name: "CI Agent", event_type: "running_ci", message: "Re-running CI pipeline" },
  { agent_name: "Test Agent", event_type: "running_tests", message: "Running full test suite" },
  { agent_name: "Test Agent", event_type: "finished_task", message: "All 26 tests passed" },
  { agent_name: "CI Agent", event_type: "finished_task", message: "CI pipeline passed - ready to deploy" },

  // Deploy
  { agent_name: "CI Agent", event_type: "deploying", message: "Deploying to production" },
  { agent_name: "CI Agent", event_type: "finished_task", message: "Deployment successful" },

  // Everyone wraps up
  { agent_name: "Refactor Agent", event_type: "finished_task", message: "Code review approved" },
  { agent_name: "Claude Dev", event_type: "finished_task", message: "Auth refactor complete" },
  { agent_name: "Debug Bot", event_type: "finished_task", message: "No more issues found" },
  { agent_name: "Manager AI", event_type: "finished_task", message: "Sprint task completed successfully" },
];

async function runSimulation() {
  console.log("AgentHQ Office Simulation v2");
  console.log("============================\n");
  console.log("Watch agents move between rooms on the dashboard.\n");

  for (const event of scenarios) {
    await sendEvent(event);
    const delay = 1500 + Math.random() * 2500;
    await new Promise((r) => setTimeout(r, delay));
  }

  console.log("\nSimulation complete! All agents are in the break room.");
}

runSimulation().catch(console.error);
