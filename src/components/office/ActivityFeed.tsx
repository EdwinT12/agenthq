"use client";

import { motion, AnimatePresence } from "framer-motion";
import { useOfficeStore } from "@/lib/store";

const typeColors: Record<string, string> = {
  writing_code: "text-blue-400",
  editing_file: "text-blue-400",
  reading_file: "text-cyan-400",
  running_tests: "text-green-400",
  deploying: "text-green-300",
  running_ci: "text-green-300",
  debugging: "text-red-400",
  investigating: "text-red-400",
  fixing_bug: "text-red-400",
  thinking: "text-yellow-400",
  starting_task: "text-purple-400",
  finished_task: "text-gray-400",
  test_failed: "text-red-500",
  deploy_failed: "text-red-500",
  error: "text-red-500",
};

function timeAgo(dateStr: string) {
  const diff = Date.now() - new Date(dateStr).getTime();
  const secs = Math.floor(diff / 1000);
  if (secs < 60) return `${secs}s ago`;
  const mins = Math.floor(secs / 60);
  if (mins < 60) return `${mins}m ago`;
  return `${Math.floor(mins / 60)}h ago`;
}

export default function ActivityFeed() {
  const feed = useOfficeStore((s) => s.globalFeed);
  const agents = useOfficeStore((s) => s.agents);
  const nightMode = useOfficeStore((s) => s.nightMode);

  const agentMap = new Map(agents.map((a) => [a.id, a]));

  return (
    <div
      className={`w-72 border-l flex flex-col h-full ${
        nightMode
          ? "bg-gray-950/90 border-gray-800/50"
          : "bg-gray-900/90 border-gray-700/50"
      }`}
    >
      <div className="px-3 py-2.5 border-b border-gray-800/50 flex items-center justify-between">
        <span className="text-[10px] text-gray-500 uppercase tracking-[0.15em] font-semibold">
          Live Feed
        </span>
        <div className="flex items-center gap-1">
          <div className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
          <span className="text-[9px] text-gray-600">{feed.length}</span>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto">
        <AnimatePresence initial={false}>
          {feed.slice(0, 50).map((event) => {
            const agent = agentMap.get(event.agent_id);
            const colorClass = typeColors[event.event_type] || "text-gray-400";

            return (
              <motion.div
                key={event.id}
                initial={{ opacity: 0, x: 20, height: 0 }}
                animate={{ opacity: 1, x: 0, height: "auto" }}
                exit={{ opacity: 0 }}
                className="px-3 py-2 border-b border-gray-800/20 hover:bg-gray-800/30 transition-colors"
              >
                <div className="flex items-start gap-2">
                  <div
                    className={`w-1 h-1 rounded-full mt-1.5 shrink-0 ${
                      event.event_type.includes("fail") || event.event_type === "error"
                        ? "bg-red-500"
                        : "bg-cyan-500/50"
                    }`}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-[11px] text-gray-300 leading-snug">
                      <span className="text-white font-medium">
                        {agent?.name || "Unknown"}
                      </span>{" "}
                      <span className={colorClass}>{event.message}</span>
                    </p>
                    <div className="flex items-center gap-2 mt-0.5">
                      <span className="text-[9px] text-gray-600 font-mono">
                        {event.event_type}
                      </span>
                      <span className="text-[9px] text-gray-700">
                        {timeAgo(event.created_at)}
                      </span>
                    </div>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>

        {feed.length === 0 && (
          <div className="px-3 py-8 text-center">
            <p className="text-[11px] text-gray-600">Waiting for events...</p>
          </div>
        )}
      </div>
    </div>
  );
}
