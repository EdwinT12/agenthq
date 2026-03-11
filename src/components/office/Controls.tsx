"use client";

import { useOfficeStore } from "@/lib/store";

export default function Controls() {
  const nightMode = useOfficeStore((s) => s.nightMode);
  const toggleNightMode = useOfficeStore((s) => s.toggleNightMode);
  const zoom = useOfficeStore((s) => s.zoom);
  const setZoom = useOfficeStore((s) => s.setZoom);
  const soundEnabled = useOfficeStore((s) => s.soundEnabled);
  const toggleSound = useOfficeStore((s) => s.toggleSound);

  const btnClass =
    "px-2.5 py-1.5 rounded-md text-[10px] font-medium transition-colors border";
  const active = "bg-gray-700 border-gray-600 text-white";
  const inactive = "bg-gray-800/50 border-gray-700/50 text-gray-500 hover:text-gray-300 hover:border-gray-600";

  return (
    <div className="flex items-center gap-2">
      {/* Zoom controls */}
      <div className="flex items-center gap-0.5 mr-2">
        <button
          onClick={() => setZoom(zoom - 0.15)}
          className={`${btnClass} ${inactive} px-2`}
          title="Zoom out"
        >
          -
        </button>
        <span className="text-[10px] text-gray-500 w-10 text-center font-mono">
          {Math.round(zoom * 100)}%
        </span>
        <button
          onClick={() => setZoom(zoom + 0.15)}
          className={`${btnClass} ${inactive} px-2`}
          title="Zoom in"
        >
          +
        </button>
      </div>

      {/* Night mode */}
      <button
        onClick={toggleNightMode}
        className={`${btnClass} ${nightMode ? active : inactive}`}
        title="Toggle night mode"
      >
        {nightMode ? "Night" : "Day"}
      </button>

      {/* Sound */}
      <button
        onClick={toggleSound}
        className={`${btnClass} ${soundEnabled ? active : inactive}`}
        title="Toggle ambient sounds"
      >
        {soundEnabled ? "Sound On" : "Sound Off"}
      </button>
    </div>
  );
}
