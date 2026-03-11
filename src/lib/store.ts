import { create } from "zustand";
import { Agent, AgentEvent, RoomId, eventToRoom } from "./supabase";

export interface AgentWithRoom extends Agent {
  currentRoom: RoomId;
  previousRoom?: RoomId;
}

interface OfficeState {
  // Data
  agents: AgentWithRoom[];
  events: Record<string, AgentEvent[]>; // agent_id -> events
  globalFeed: AgentEvent[];             // last N events across all agents
  companyName: string;

  // UI
  selectedAgentId: string | null;
  nightMode: boolean;
  zoom: number;
  incidentMode: boolean;
  soundEnabled: boolean;

  // Actions
  setCompanyName: (name: string) => void;
  setAgents: (agents: Agent[]) => void;
  updateAgent: (agent: Agent) => void;
  addAgent: (agent: Agent) => void;
  addEvent: (event: AgentEvent) => void;
  setEventsForAgent: (agentId: string, events: AgentEvent[]) => void;
  selectAgent: (id: string | null) => void;
  toggleNightMode: () => void;
  setZoom: (z: number) => void;
  setIncidentMode: (v: boolean) => void;
  toggleSound: () => void;
}

function agentToRoom(agent: Agent, latestEventType?: string): RoomId {
  if (latestEventType) return eventToRoom(latestEventType);
  if (agent.status === "idle" || agent.status === "offline") return "breakroom";
  if (agent.status === "thinking") return "manager";
  return "workspace";
}

export const useOfficeStore = create<OfficeState>((set, get) => ({
  agents: [],
  events: {},
  globalFeed: [],
  companyName: "AgentHQ",

  selectedAgentId: null,
  nightMode: false,
  zoom: 1,
  incidentMode: false,
  soundEnabled: false,

  setCompanyName: (name) => set({ companyName: name }),

  setAgents: (rawAgents) => {
    const events = get().events;
    const agents: AgentWithRoom[] = rawAgents.map((a) => {
      const agentEvents = events[a.id] || [];
      const latestType = agentEvents[0]?.event_type;
      return { ...a, currentRoom: agentToRoom(a, latestType) };
    });
    set({ agents });
  },

  updateAgent: (updated) => {
    const events = get().events;
    const latestType = (events[updated.id] || [])[0]?.event_type;
    const newRoom = agentToRoom(updated, latestType);

    set((s) => ({
      agents: s.agents.map((a) =>
        a.id === updated.id
          ? { ...updated, currentRoom: newRoom, previousRoom: a.currentRoom }
          : a
      ),
    }));
  },

  addAgent: (raw) => {
    const room = agentToRoom(raw);
    set((s) => {
      if (s.agents.find((a) => a.id === raw.id)) return s;
      return { agents: [...s.agents, { ...raw, currentRoom: room }] };
    });
  },

  addEvent: (event) => {
    // Check for incident-triggering events
    const incidentTypes = ["test_failed", "deploy_failed", "error", "runtime_error", "incident"];
    const isIncident = incidentTypes.includes(event.event_type) ||
      (event.message && /fail|error|crash|incident/i.test(event.message));

    set((s) => {
      const agentEvents = [event, ...(s.events[event.agent_id] || [])].slice(0, 50);
      const globalFeed = [event, ...s.globalFeed].slice(0, 100);

      // Update room based on new event
      const newRoom = eventToRoom(event.event_type);
      const agents = s.agents.map((a) =>
        a.id === event.agent_id
          ? { ...a, currentRoom: newRoom, previousRoom: a.currentRoom }
          : a
      );

      return {
        events: { ...s.events, [event.agent_id]: agentEvents },
        globalFeed,
        agents,
        ...(isIncident ? { incidentMode: true } : {}),
      };
    });

    // Auto-clear incident mode after 15 seconds
    if (isIncident) {
      setTimeout(() => set({ incidentMode: false }), 15000);
    }
  },

  setEventsForAgent: (agentId, evts) =>
    set((s) => ({ events: { ...s.events, [agentId]: evts } })),

  selectAgent: (id) => set({ selectedAgentId: id }),
  toggleNightMode: () => set((s) => ({ nightMode: !s.nightMode })),
  setZoom: (z) => set({ zoom: Math.max(0.5, Math.min(2, z)) }),
  setIncidentMode: (v) => set({ incidentMode: v }),
  toggleSound: () => set((s) => ({ soundEnabled: !s.soundEnabled })),
}));
