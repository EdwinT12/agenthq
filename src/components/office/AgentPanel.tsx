"use client";

import { motion } from "framer-motion";
import { useOfficeStore } from "@/lib/store";

const eventIcons: Record<string, string> = {
  starting_task: ">>",
  reading_file: "[]",
  writing_code: "<>",
  editing_file: "//",
  running_tests: "()",
  running_ci: "CI",
  deploying: "UP",
  debugging: "!?",
  investigating: "??",
  fixing_bug: "FX",
  searching: "??",
  thinking: "..",
  finished_task: "OK",
  idle: "--",
};

function formatTime(dateStr: string) {
  return new Date(dateStr).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

export default function AgentPanel() {
  const selectedId = useOfficeStore((s) => s.selectedAgentId);
  const agents = useOfficeStore((s) => s.agents);
  const events = useOfficeStore((s) => s.events);
  const selectAgent = useOfficeStore((s) => s.selectAgent);

  const agent = agents.find((a) => a.id === selectedId);
  if (!agent) return null;

  const agentEvents = events[agent.id] || [];

  // Extract unique files from metadata
  const recentFiles = Array.from(
    new Set(
      agentEvents
        .filter((e) => e.metadata && typeof e.metadata === "object" && "file" in e.metadata)
        .map((e) => e.metadata.file as string)
    )
  ).slice(0, 8);

  return (
    <motion.div
      initial={{ opacity: 0, x: 40 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 40 }}
      className="fixed right-0 top-0 h-full w-[380px] bg-gray-900/95 backdrop-blur-md border-l border-gray-700/50 shadow-2xl z-50 flex flex-col"
    >
      {/* Header */}
      <div className="p-5 border-b border-gray-800/50">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-3">
            {/* Avatar circle */}
            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center text-white text-sm font-bold">
              {agent.name.split(" ").map((w) => w[0]).join("").slice(0, 2)}
            </div>
            <div>
              <h3 className="text-white font-bold">{agent.name}</h3>
              <p className="text-xs text-gray-400">{agent.role}</p>
            </div>
          </div>
          <button
            onClick={() => selectAgent(null)}
            className="text-gray-500 hover:text-white w-7 h-7 flex items-center justify-center rounded hover:bg-gray-800 transition-colors text-sm"
          >
            x
          </button>
        </div>

        {/* Status + room */}
        <div className="flex items-center gap-3 mt-3">
          <div className="flex items-center gap-1.5">
            <div
              className={`w-2 h-2 rounded-full ${
                agent.status === "working" ? "bg-green-400" :
                agent.status === "thinking" ? "bg-yellow-400" :
                agent.status === "offline" ? "bg-red-400" : "bg-gray-500"
              }`}
            />
            <span className="text-[10px] text-gray-400 uppercase">{agent.status}</span>
          </div>
          <span className="text-[10px] text-gray-600">|</span>
          <span className="text-[10px] text-gray-500">
            Room: <span className="text-gray-300">{agent.currentRoom}</span>
          </span>
        </div>
      </div>

      {/* Current task */}
      {agentEvents[0] && agent.status !== "idle" && (
        <div className="px-5 py-3 border-b border-gray-800/30 bg-gray-800/20">
          <p className="text-[10px] text-gray-500 uppercase tracking-wider mb-1">Current Task</p>
          <p className="text-sm text-cyan-300">{agentEvents[0].message}</p>
        </div>
      )}

      {/* Recent files */}
      {recentFiles.length > 0 && (
        <div className="px-5 py-3 border-b border-gray-800/30">
          <p className="text-[10px] text-gray-500 uppercase tracking-wider mb-2">Files Modified</p>
          <div className="space-y-1">
            {recentFiles.map((file) => (
              <div key={file} className="flex items-center gap-2 text-xs">
                <span className="text-gray-600">//</span>
                <span className="text-cyan-400/70 font-mono truncate">{file}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Activity log */}
      <div className="flex-1 overflow-y-auto px-5 py-3">
        <p className="text-[10px] text-gray-500 uppercase tracking-wider mb-3">Activity Log</p>
        <div className="space-y-1.5">
          {agentEvents.map((event) => (
            <div
              key={event.id}
              className="flex items-start gap-2.5 p-2 rounded-md hover:bg-gray-800/30 transition-colors"
            >
              <span className="text-[9px] font-mono text-cyan-500/50 mt-0.5 w-4 text-center shrink-0">
                {eventIcons[event.event_type] || "**"}
              </span>
              <div className="flex-1 min-w-0">
                <p className="text-[11px] text-gray-300 leading-snug break-words">
                  {event.message}
                </p>
                <div className="flex items-center gap-2 mt-0.5">
                  <span className="text-[9px] text-gray-600 font-mono bg-gray-800/50 px-1 rounded">
                    {event.event_type}
                  </span>
                  <span className="text-[9px] text-gray-700">{formatTime(event.created_at)}</span>
                </div>
              </div>
            </div>
          ))}
          {agentEvents.length === 0 && (
            <p className="text-gray-600 text-xs text-center py-6">No activity yet</p>
          )}
        </div>
      </div>
    </motion.div>
  );
}
