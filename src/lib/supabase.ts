import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "https://placeholder.supabase.co";
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "placeholder";

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

// ── Types ──

export interface Company {
  id: string;
  name: string;
  created_at: string;
}

export type AgentStatus = "idle" | "working" | "thinking" | "offline";

export interface Agent {
  id: string;
  name: string;
  role: string;
  avatar: string;
  status: AgentStatus;
  company_id: string;
  created_at: string;
}

export interface AgentEvent {
  id: string;
  agent_id: string;
  event_type: string;
  message: string;
  metadata: Record<string, unknown>;
  created_at: string;
}

// ── Room system ──
// All coordinates in SVG units within a 1000x700 viewBox.

export type RoomId =
  | "workspace"
  | "meeting"
  | "server"
  | "debug"
  | "breakroom"
  | "manager";

export interface RoomDef {
  id: RoomId;
  label: string;
  x: number;
  y: number;
  w: number;
  h: number;
  bg: string;
  border: string;
  labelColor: string;
}

export function eventToRoom(eventType: string): RoomId {
  switch (eventType) {
    case "writing_code":
    case "editing_file":
    case "reading_file":
    case "starting_task":
    case "searching":
      return "workspace";
    case "running_tests":
    case "deploying":
    case "running_ci":
      return "server";
    case "debugging":
    case "investigating":
    case "fixing_bug":
      return "debug";
    case "reviewing":
    case "collaborating":
    case "meeting":
      return "meeting";
    case "thinking":
    case "planning":
      return "manager";
    case "finished_task":
    case "idle":
      return "breakroom";
    default:
      return "workspace";
  }
}

export const ROOMS: RoomDef[] = [
  { id: "manager",   label: "Manager Office",  x: 15,  y: 15,  w: 200, h: 120, bg: "#1a1535", border: "#3b2d80", labelColor: "#7c6fc4" },
  { id: "meeting",   label: "Meeting Room",    x: 230, y: 15,  w: 200, h: 120, bg: "#152040", border: "#2a4080", labelColor: "#5580cc" },
  { id: "server",    label: "Server Room",     x: 540, y: 15,  w: 440, h: 220, bg: "#0f1f1f", border: "#1a4a4a", labelColor: "#3daaaa" },
  { id: "workspace", label: "Main Workspace",  x: 15,  y: 150, w: 510, h: 310, bg: "#141e30", border: "#2a3f60", labelColor: "#5588bb" },
  { id: "debug",     label: "Debug Lab",       x: 540, y: 250, w: 440, h: 210, bg: "#1f1010", border: "#5a2020", labelColor: "#cc5555" },
  { id: "breakroom", label: "Break Room",      x: 15,  y: 475, w: 965, h: 210, bg: "#1a1610", border: "#3d3520", labelColor: "#aa9955" },
];

export function getSlotPosition(room: RoomDef, slotIndex: number, totalSlots: number) {
  const cols = Math.min(totalSlots, Math.max(2, Math.floor(room.w / 110)));
  const col = slotIndex % cols;
  const row = Math.floor(slotIndex / cols);
  const padX = 50;
  const padY = 40;
  const cellW = (room.w - padX) / cols;
  const cellH = Math.min(80, (room.h - padY) / Math.ceil(totalSlots / cols));
  return {
    x: room.x + padX + cellW * col + cellW * 0.3,
    y: room.y + padY + cellH * row + cellH * 0.3,
  };
}
