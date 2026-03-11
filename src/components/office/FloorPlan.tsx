"use client";

import { useMemo, useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ROOMS, getSlotPosition, RoomDef } from "@/lib/supabase";
import { useOfficeStore, AgentWithRoom } from "@/lib/store";

// ── Clock (client-only to avoid hydration mismatch) ──

function Clock() {
  const [t, setT] = useState("");
  useEffect(() => {
    const u = () => setT(new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }));
    u();
    const id = setInterval(u, 30000);
    return () => clearInterval(id);
  }, []);
  return <span className="text-[10px] text-gray-600 font-mono">{t}</span>;
}

// ── Room Component ──

const roomStyles: Record<string, { gradient: string; glow: string; border: string; iconBg: string }> = {
  manager:   { gradient: "from-indigo-950/80 to-violet-950/60", glow: "shadow-indigo-500/5",  border: "border-indigo-800/40",  iconBg: "bg-indigo-900/50" },
  meeting:   { gradient: "from-blue-950/80 to-slate-950/60",    glow: "shadow-blue-500/5",    border: "border-blue-800/40",    iconBg: "bg-blue-900/50" },
  server:    { gradient: "from-emerald-950/80 to-teal-950/60",  glow: "shadow-emerald-500/5", border: "border-emerald-800/30", iconBg: "bg-emerald-900/50" },
  workspace: { gradient: "from-slate-900/80 to-blue-950/60",    glow: "shadow-blue-500/5",    border: "border-slate-700/40",   iconBg: "bg-slate-800/50" },
  debug:     { gradient: "from-red-950/80 to-rose-950/60",      glow: "shadow-red-500/5",     border: "border-red-900/40",     iconBg: "bg-red-900/50" },
  breakroom: { gradient: "from-amber-950/80 to-orange-950/40",  glow: "shadow-amber-500/5",   border: "border-amber-900/30",   iconBg: "bg-amber-900/50" },
};

function RoomCard({ room, isIncident }: { room: RoomDef; isIncident: boolean }) {
  const s = roomStyles[room.id] || roomStyles.workspace;
  const alerted = isIncident && (room.id === "debug" || room.id === "server");

  return (
    <div
      className={`absolute rounded-xl border bg-gradient-to-br shadow-lg backdrop-blur-sm transition-all duration-500
        ${s.gradient} ${s.glow} ${alerted ? "border-red-500/60 shadow-red-500/10" : s.border}`}
      style={{
        left: `${(room.x / 1000) * 100}%`,
        top: `${(room.y / 700) * 100}%`,
        width: `${(room.w / 1000) * 100}%`,
        height: `${(room.h / 700) * 100}%`,
      }}
    >
      {/* Room header */}
      <div className="flex items-center gap-2 px-3 pt-2.5 pb-1">
        <div className={`w-1.5 h-1.5 rounded-full ${alerted ? "bg-red-400 animate-pulse" : room.id === "server" ? "bg-emerald-400" : "bg-gray-500"}`} />
        <span className="text-[9px] font-semibold uppercase tracking-[0.15em] text-gray-400">
          {room.label}
        </span>
      </div>

      {/* Room-specific furniture */}
      <RoomFurniture roomId={room.id} />
    </div>
  );
}

function RoomFurniture({ roomId }: { roomId: string }) {
  switch (roomId) {
    case "server":
      return (
        <div className="flex gap-3 px-3 pt-2 flex-wrap">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="w-10 h-20 rounded bg-gray-900/60 border border-emerald-900/30 flex flex-col items-center justify-center gap-1 p-1">
              {[0, 1, 2, 3].map((l) => (
                <motion.div
                  key={l}
                  className={`w-1.5 h-1.5 rounded-full ${l % 3 === 0 ? "bg-emerald-400" : l % 3 === 1 ? "bg-yellow-400" : "bg-red-400"}`}
                  animate={{ opacity: [0.3, 1, 0.3] }}
                  transition={{ duration: 1.2 + l * 0.3, repeat: Infinity, delay: i * 0.15 }}
                />
              ))}
              <span className="text-[6px] text-emerald-800 font-mono mt-0.5">SRV{i}</span>
            </div>
          ))}
        </div>
      );
    case "workspace":
      return (
        <div className="grid grid-cols-4 gap-x-3 gap-y-2 px-3 pt-1">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="flex flex-col items-center gap-0.5">
              <div className="w-full h-5 rounded bg-gray-800/40 border border-slate-700/20" />
              <div className="w-3 h-2 rounded-sm bg-slate-800/30" />
            </div>
          ))}
        </div>
      );
    case "debug":
      return (
        <div className="flex gap-4 px-3 pt-2 items-start">
          <div className="text-red-800/30 text-3xl font-light select-none">?</div>
          <div className="flex gap-3">
            {[1, 2].map((i) => (
              <div key={i} className="w-16 h-10 rounded bg-gray-900/40 border border-red-900/20 flex items-center justify-center">
                <div className="w-8 h-5 rounded-sm bg-red-950/40 border border-red-900/20" />
              </div>
            ))}
          </div>
        </div>
      );
    case "meeting":
      return (
        <div className="flex flex-col items-center gap-2 pt-2 px-3">
          <div className="w-3/4 h-3 rounded bg-blue-900/30 border border-blue-800/20" />
          <div className="w-2/3 h-8 rounded-lg bg-blue-950/30 border border-blue-800/20" />
          <div className="flex gap-4">
            {[0, 1, 2].map((i) => (
              <div key={i} className="w-4 h-4 rounded-full bg-blue-950/30 border border-blue-800/20" />
            ))}
          </div>
        </div>
      );
    case "manager":
      return (
        <div className="flex gap-3 items-start pt-2 px-3">
          <div className="w-20 h-10 rounded bg-indigo-950/40 border border-indigo-800/20 flex items-center justify-center">
            <div className="w-8 h-5 rounded-sm bg-indigo-900/30 border border-indigo-700/20" />
          </div>
          <div className="w-8 h-6 rounded bg-indigo-950/30 border border-indigo-800/20 flex items-center justify-center">
            <span className="text-[6px] text-indigo-600 font-mono">TEL</span>
          </div>
        </div>
      );
    case "breakroom":
      return (
        <div className="flex gap-6 items-center px-4 pt-2">
          {/* Coffee */}
          <div className="flex flex-col items-center gap-0.5">
            <motion.div
              className="w-2 h-2 rounded-full bg-gray-400/10"
              animate={{ y: [0, -3, 0], opacity: [0.1, 0.03, 0.1] }}
              transition={{ duration: 3, repeat: Infinity }}
            />
            <div className="w-8 h-12 rounded bg-amber-950/40 border border-amber-800/20 flex items-center justify-center">
              <span className="text-[5px] text-amber-700 font-mono">COFFEE</span>
            </div>
          </div>
          {/* Table */}
          <div className="w-12 h-12 rounded-full bg-amber-950/20 border border-amber-800/15" />
          {/* Sofa */}
          <div className="w-24 h-10 rounded-xl bg-amber-950/25 border border-amber-800/15" />
          {/* Plant */}
          <div className="flex flex-col items-center">
            <div className="w-6 h-6 rounded-full bg-green-800/20" />
            <div className="w-2 h-4 rounded bg-amber-900/30 -mt-1" />
          </div>
          {/* Vending */}
          <div className="w-8 h-12 rounded bg-slate-800/30 border border-slate-700/20 flex items-center justify-center">
            <span className="text-[5px] text-slate-600 font-mono">SNACK</span>
          </div>
        </div>
      );
    default:
      return null;
  }
}

// ── Agent Chip (HTML-based, replaces SVG sprites) ──

function AgentChip({
  agent,
  latestMessage,
  selected,
  onClick,
}: {
  agent: AgentWithRoom;
  latestMessage?: string;
  selected: boolean;
  onClick: () => void;
}) {
  const isActive = agent.status === "working" || agent.status === "thinking";

  const statusColor =
    agent.status === "working" ? "bg-green-400" :
    agent.status === "thinking" ? "bg-yellow-400" :
    agent.status === "offline" ? "bg-red-400" : "bg-gray-500";

  const ringColor =
    agent.status === "working" ? "ring-green-400/30" :
    agent.status === "thinking" ? "ring-yellow-400/30" : "ring-transparent";

  // Shirt color for avatar
  const colors: Record<string, string> = {
    "Code Assistant": "from-blue-500 to-cyan-500",
    Researcher: "from-purple-500 to-pink-500",
    "QA Engineer": "from-green-500 to-emerald-500",
    "Code Reviewer": "from-orange-500 to-yellow-500",
    Designer: "from-pink-500 to-rose-500",
    DevOps: "from-red-500 to-orange-500",
    "Technical Writer": "from-cyan-500 to-teal-500",
    Architect: "from-violet-500 to-purple-500",
    Debugger: "from-yellow-500 to-amber-500",
    Manager: "from-indigo-500 to-blue-500",
  };
  const grad = colors[agent.role] || "from-gray-500 to-gray-400";
  const initials = agent.name.split(" ").map((w) => w[0]).join("").slice(0, 2);

  return (
    <motion.div
      layout
      onClick={onClick}
      className={`absolute flex flex-col items-center cursor-pointer group`}
      style={{ transform: "translate(-50%, -50%)" }}
      whileHover={{ scale: 1.08 }}
      whileTap={{ scale: 0.95 }}
    >
      {/* Activity tooltip */}
      <AnimatePresence>
        {latestMessage && isActive && (
          <motion.div
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 4 }}
            className="absolute -top-8 left-1/2 -translate-x-1/2 whitespace-nowrap bg-black/80 backdrop-blur-sm text-cyan-300 text-[7px] font-mono px-2 py-0.5 rounded-full border border-cyan-800/20 shadow-lg z-10"
          >
            {latestMessage.length > 30 ? latestMessage.slice(0, 29) + ".." : latestMessage}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Avatar */}
      <div className="relative">
        <motion.div
          animate={isActive ? { y: [0, -2, 0] } : {}}
          transition={isActive ? { duration: 1.5, repeat: Infinity, ease: "easeInOut" } : {}}
          className={`w-8 h-8 rounded-full bg-gradient-to-br ${grad} flex items-center justify-center text-white text-[8px] font-bold shadow-md
            ring-2 ${selected ? "ring-cyan-400/60" : ringColor} transition-all`}
        >
          {initials}
        </motion.div>

        {/* Status dot */}
        <div className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full ${statusColor} border-2 border-gray-950`} />
        {isActive && (
          <motion.div
            className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full ${statusColor}`}
            animate={{ scale: [1, 2], opacity: [0.4, 0] }}
            transition={{ duration: 1.2, repeat: Infinity }}
          />
        )}

        {/* Thinking indicator */}
        {agent.status === "thinking" && (
          <motion.div
            className="absolute -top-1 -right-1 w-3 h-3 rounded-full bg-yellow-400 flex items-center justify-center text-[6px] text-black font-bold"
            animate={{ scale: [1, 1.15, 1] }}
            transition={{ duration: 1, repeat: Infinity }}
          >
            ?
          </motion.div>
        )}
      </div>

      {/* Name */}
      <div className="mt-1 bg-black/60 backdrop-blur-sm rounded px-1.5 py-0.5 max-w-[60px]">
        <p className="text-[7px] text-gray-200 font-semibold truncate text-center leading-tight">
          {agent.name}
        </p>
        <p className="text-[5.5px] text-gray-500 truncate text-center leading-tight">
          {agent.role}
        </p>
      </div>
    </motion.div>
  );
}

// ── Main FloorPlan ──

export default function FloorPlan() {
  const agents = useOfficeStore((s) => s.agents);
  const events = useOfficeStore((s) => s.events);
  const selectedAgentId = useOfficeStore((s) => s.selectedAgentId);
  const selectAgent = useOfficeStore((s) => s.selectAgent);
  const nightMode = useOfficeStore((s) => s.nightMode);
  const zoom = useOfficeStore((s) => s.zoom);
  const incidentMode = useOfficeStore((s) => s.incidentMode);

  const containerRef = useRef<HTMLDivElement>(null);

  const agentPositions = useMemo(() => {
    const roomGroups: Record<string, AgentWithRoom[]> = {};
    for (const agent of agents) {
      if (!roomGroups[agent.currentRoom]) roomGroups[agent.currentRoom] = [];
      roomGroups[agent.currentRoom].push(agent);
    }
    const positions: Record<string, { x: number; y: number }> = {};
    for (const [roomId, roomAgents] of Object.entries(roomGroups)) {
      const roomDef = ROOMS.find((r) => r.id === roomId);
      if (!roomDef) continue;
      roomAgents.forEach((agent, idx) => {
        positions[agent.id] = getSlotPosition(roomDef, idx, roomAgents.length);
      });
    }
    return positions;
  }, [agents]);

  return (
    <div
      ref={containerRef}
      className="flex-1 overflow-auto relative"
      style={{ backgroundColor: nightMode ? "#030306" : "#080a14" }}
    >
      <div
        style={{
          transform: `scale(${zoom})`,
          transformOrigin: "top center",
          width: "100%",
          minHeight: "100%",
        }}
      >
        {/* Floor container -- proportional box matching the 1000x700 viewBox */}
        <div className="relative w-full" style={{ paddingBottom: "70%" }}>
          <div className="absolute inset-0">
            {/* Floor texture */}
            <div
              className="absolute inset-0 opacity-[0.03]"
              style={{
                backgroundImage: `radial-gradient(circle at 1px 1px, ${nightMode ? "#fff" : "#8899bb"} 0.5px, transparent 0.5px)`,
                backgroundSize: "24px 24px",
              }}
            />

            {/* Night mode glow overlay */}
            {nightMode && (
              <div className="absolute inset-0 bg-black/20 pointer-events-none" />
            )}

            {/* Incident vignette */}
            {incidentMode && (
              <motion.div
                className="absolute inset-0 pointer-events-none z-10"
                style={{ boxShadow: "inset 0 0 120px rgba(239,68,68,0.08)" }}
                animate={{ opacity: [0.5, 1, 0.5] }}
                transition={{ duration: 1.5, repeat: Infinity }}
              />
            )}

            {/* Rooms */}
            {ROOMS.map((room) => (
              <RoomCard key={room.id} room={room} isIncident={incidentMode} />
            ))}

            {/* Agent chips */}
            {agents.map((agent) => {
              const pos = agentPositions[agent.id] || { x: 500, y: 580 };
              const agentEvents = events[agent.id] || [];
              const latestMsg = agentEvents[0]?.message;
              // Convert from SVG 1000x700 coords to percentage
              const pctX = (pos.x / 1000) * 100;
              const pctY = (pos.y / 700) * 100;

              return (
                <motion.div
                  key={agent.id}
                  className="absolute z-20"
                  animate={{ left: `${pctX}%`, top: `${pctY}%` }}
                  transition={{ type: "spring", stiffness: 35, damping: 14, mass: 0.8 }}
                >
                  <AgentChip
                    agent={agent}
                    latestMessage={latestMsg}
                    selected={selectedAgentId === agent.id}
                    onClick={() => selectAgent(selectedAgentId === agent.id ? null : agent.id)}
                  />
                </motion.div>
              );
            })}

            {/* Bottom-right clock */}
            <div className="absolute bottom-2 right-3 z-10">
              <Clock />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
