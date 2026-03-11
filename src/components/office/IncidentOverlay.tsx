"use client";

import { motion } from "framer-motion";
import { useOfficeStore } from "@/lib/store";

export default function IncidentOverlay() {
  const incidentMode = useOfficeStore((s) => s.incidentMode);
  const setIncidentMode = useOfficeStore((s) => s.setIncidentMode);

  if (!incidentMode) return null;

  return (
    <>
      {/* Red border pulse around entire viewport */}
      <motion.div
        className="fixed inset-0 pointer-events-none z-30"
        style={{ boxShadow: "inset 0 0 60px rgba(239,68,68,0.15)" }}
        animate={{ opacity: [0.5, 1, 0.5] }}
        transition={{ duration: 1.5, repeat: Infinity }}
      />

      {/* Top banner */}
      <motion.div
        initial={{ y: -60 }}
        animate={{ y: 0 }}
        className="fixed top-14 left-1/2 -translate-x-1/2 z-40 flex items-center gap-3 bg-red-950/90 border border-red-800/60 backdrop-blur-md rounded-full px-5 py-2 shadow-lg shadow-red-500/10"
      >
        <motion.div
          className="w-2.5 h-2.5 rounded-full bg-red-500"
          animate={{ opacity: [1, 0.3, 1] }}
          transition={{ duration: 0.8, repeat: Infinity }}
        />
        <span className="text-red-300 text-xs font-semibold uppercase tracking-wider">
          Incident Detected
        </span>
        <span className="text-red-400/60 text-[10px]">
          Agents dispatched to Debug Lab
        </span>
        <button
          onClick={() => setIncidentMode(false)}
          className="ml-2 text-red-400/60 hover:text-red-300 text-xs transition-colors"
        >
          Dismiss
        </button>
      </motion.div>
    </>
  );
}
