"use client";

import { useEffect, useRef, useCallback } from "react";
import { useOfficeStore } from "@/lib/store";

/**
 * Lightweight sound system using Web Audio API.
 * Generates simple tones -- no external audio files needed.
 */

function createOscillator(
  ctx: AudioContext,
  freq: number,
  duration: number,
  volume: number,
  type: OscillatorType = "sine"
) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(volume, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start();
  osc.stop(ctx.currentTime + duration);
}

export function useOfficeSounds() {
  const soundEnabled = useOfficeStore((s) => s.soundEnabled);
  const ctxRef = useRef<AudioContext | null>(null);

  const getCtx = useCallback(() => {
    if (!ctxRef.current) {
      ctxRef.current = new AudioContext();
    }
    return ctxRef.current;
  }, []);

  const playTaskStart = useCallback(() => {
    if (!soundEnabled) return;
    const ctx = getCtx();
    createOscillator(ctx, 660, 0.1, 0.05);
    setTimeout(() => createOscillator(ctx, 880, 0.15, 0.04), 100);
  }, [soundEnabled, getCtx]);

  const playTaskEnd = useCallback(() => {
    if (!soundEnabled) return;
    const ctx = getCtx();
    createOscillator(ctx, 523, 0.15, 0.04);
    setTimeout(() => createOscillator(ctx, 659, 0.15, 0.04), 120);
    setTimeout(() => createOscillator(ctx, 784, 0.2, 0.03), 240);
  }, [soundEnabled, getCtx]);

  const playIncident = useCallback(() => {
    if (!soundEnabled) return;
    const ctx = getCtx();
    createOscillator(ctx, 440, 0.3, 0.06, "sawtooth");
    setTimeout(() => createOscillator(ctx, 330, 0.3, 0.06, "sawtooth"), 300);
  }, [soundEnabled, getCtx]);

  const playKeyboard = useCallback(() => {
    if (!soundEnabled) return;
    const ctx = getCtx();
    const freq = 2000 + Math.random() * 3000;
    createOscillator(ctx, freq, 0.03, 0.01, "square");
  }, [soundEnabled, getCtx]);

  return { playTaskStart, playTaskEnd, playIncident, playKeyboard };
}

/** Ambient keyboard typing sound loop */
export default function SoundManager() {
  const soundEnabled = useOfficeStore((s) => s.soundEnabled);
  const agents = useOfficeStore((s) => s.agents);
  const { playKeyboard } = useOfficeSounds();

  const workingCount = agents.filter(
    (a) => a.status === "working"
  ).length;

  useEffect(() => {
    if (!soundEnabled || workingCount === 0) return;

    // Type sounds proportional to active agents
    const interval = setInterval(() => {
      if (Math.random() < 0.3 * workingCount) {
        playKeyboard();
      }
    }, 200);

    return () => clearInterval(interval);
  }, [soundEnabled, workingCount, playKeyboard]);

  return null; // Invisible component
}
