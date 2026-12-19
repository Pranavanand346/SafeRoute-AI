"use client";

import React from "react";

type RiskLevel = "LOW" | "MEDIUM" | "HIGH" | "UNKNOWN";

const STYLES: Record<RiskLevel, string> = {
  LOW: "bg-emerald-500/15 text-emerald-300 border-emerald-400/50",
  MEDIUM: "bg-amber-500/15 text-amber-300 border-amber-400/50",
  HIGH: "bg-red-500/15 text-red-300 border-red-400/50",
  UNKNOWN: "bg-slate-400/15 text-slate-300 border-slate-400/40",
};

export function RiskBadge({ level }: { level: RiskLevel }) {
  const cls = STYLES[level] || STYLES.UNKNOWN;
  const label = level === "UNKNOWN" ? "UNKNOWN / INSUFFICIENT DATA" : `${level} RISK`;
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-bold tracking-wide ${cls}`}>
      <span className="h-2 w-2 rounded-full bg-current" />
      {label}
    </span>
  );
}
