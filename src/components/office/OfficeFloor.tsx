"use client";

import { useEffect } from "react";
import { AnimatePresence } from "framer-motion";
import { supabase, Agent, AgentEvent } from "@/lib/supabase";
import { useOfficeStore } from "@/lib/store";
import { useOfficeSounds } from "./SoundManager";
import FloorPlan from "./FloorPlan";
import ActivityFeed from "./ActivityFeed";
import AgentPanel from "./AgentPanel";
import Controls from "./Controls";
import IncidentOverlay from "./IncidentOverlay";
import SoundManager from "./SoundManager";

export default function OfficeFloor() {
  const setCompanyName = useOfficeStore((s) => s.setCompanyName);
  const setAgents = useOfficeStore((s) => s.setAgents);
  const updateAgent = useOfficeStore((s) => s.updateAgent);
  const addAgent = useOfficeStore((s) => s.addAgent);
  const addEvent = useOfficeStore((s) => s.addEvent);
  const setEventsForAgent = useOfficeStore((s) => s.setEventsForAgent);
  const agents = useOfficeStore((s) => s.agents);
  const companyName = useOfficeStore((s) => s.companyName);
  const selectedAgentId = useOfficeStore((s) => s.selectedAgentId);
  const nightMode = useOfficeStore((s) => s.nightMode);

  const activeCount = agents.filter(
    (a) => a.status === "working" || a.status === "thinking"
  ).length;

  const { playTaskStart, playTaskEnd, playIncident } = useOfficeSounds();

  // ── Load initial data ──
  useEffect(() => {
    async function load() {
      const { data: companyData } = await supabase
        .from("companies")
        .select("*")
        .limit(1)
        .single();

      if (companyData) setCompanyName(companyData.name);

      const { data: agentData } = await supabase
        .from("agents")
        .select("*")
        .order("created_at");

      if (agentData) {
        // Load events first so room assignment works
        for (const agent of agentData) {
          const { data: eventData } = await supabase
            .from("events")
            .select("*")
            .eq("agent_id", agent.id)
            .order("created_at", { ascending: false })
            .limit(50);

          if (eventData) setEventsForAgent(agent.id, eventData);
        }
        setAgents(agentData);

        // Build initial global feed
        const { data: recentEvents } = await supabase
          .from("events")
          .select("*")
          .order("created_at", { ascending: false })
          .limit(100);

        if (recentEvents) {
          const store = useOfficeStore.getState();
          useOfficeStore.setState({ globalFeed: recentEvents, events: { ...store.events } });
        }
      }
    }
    load();
  }, [setCompanyName, setAgents, setEventsForAgent]);

  // ── Realtime subscriptions ──
  useEffect(() => {
    const channel = supabase
      .channel("office-realtime")
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "events" },
        (payload) => {
          const newEvent = payload.new as AgentEvent;
          addEvent(newEvent);

          // Sound effects
          const isIncident = /fail|error|crash/i.test(newEvent.event_type + newEvent.message);
          if (isIncident) {
            playIncident();
          } else if (newEvent.event_type === "starting_task") {
            playTaskStart();
          } else if (newEvent.event_type === "finished_task") {
            playTaskEnd();
          }
        }
      )
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "agents" },
        (payload) => updateAgent(payload.new as Agent)
      )
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "agents" },
        (payload) => addAgent(payload.new as Agent)
      )
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [addEvent, updateAgent, addAgent, playTaskStart, playTaskEnd, playIncident]);

  return (
    <div className={`h-screen flex flex-col ${nightMode ? "bg-gray-950" : "bg-gray-950"} text-white overflow-hidden`}>
      {/* Header */}
      <header className="border-b border-gray-800/50 bg-gray-900/40 backdrop-blur-md z-40 shrink-0">
        <div className="px-5 py-2.5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center text-white text-[9px] font-bold tracking-tight">
              HQ
            </div>
            <div>
              <h1 className="text-sm font-bold text-white leading-tight">
                {companyName}
              </h1>
              <p className="text-[9px] text-gray-500 tracking-[0.15em] uppercase">
                Agent Operations Center
              </p>
            </div>
          </div>

          <div className="flex items-center gap-5">
            <div className="flex items-center gap-4 text-xs text-gray-400">
              <span>
                <span className="text-cyan-400 font-bold">{activeCount}</span> active
              </span>
              <span className="text-gray-700">|</span>
              <span>
                <span className="text-gray-300 font-medium">{agents.length}</span> agents
              </span>
            </div>

            <Controls />

            <div className="flex items-center gap-1.5">
              <div className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
              <span className="text-[9px] text-green-400/70 uppercase tracking-wider font-medium">
                Live
              </span>
            </div>
          </div>
        </div>
      </header>

      {/* Main content: floor plan + activity feed */}
      <div className="flex flex-1 min-h-0">
        <FloorPlan />
        <ActivityFeed />
      </div>

      {/* Agent detail panel (overlay) */}
      <AnimatePresence>
        {selectedAgentId && <AgentPanel />}
      </AnimatePresence>

      {/* Incident overlay */}
      <IncidentOverlay />

      {/* Ambient sound engine */}
      <SoundManager />
    </div>
  );
}
