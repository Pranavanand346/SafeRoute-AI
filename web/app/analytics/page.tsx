"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";
import { webApi } from "@/lib/api";

export default function AnalyticsPage() {
  const [segments, setSegments] = useState<any[]>([]);
  const [reports, setReports] = useState<any[]>([]);
  const [modelInfo, setModelInfo] = useState<any>(null);

  useEffect(() => {
    webApi.getSegments(120).then(setSegments).catch(() => setSegments([]));
    webApi.getReports().then(setReports).catch(() => setReports([]));
    webApi.getModelInfo().then(setModelInfo).catch(() => setModelInfo(null));
  }, []);

  const roadTypeCounts = Object.entries(
    segments.reduce((acc: Record<string, number>, s) => {
      const k = s.highway_type || "unknown";
      acc[k] = (acc[k] || 0) + 1;
      return acc;
    }, {})
  ).map(([name, count]) => ({ name, count }));

  return (
    <div className="min-h-screen bg-[#071E24] p-8 text-[#F4F3E9]">
      <div className="mx-auto max-w-6xl">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-xs font-bold uppercase tracking-widest text-[#48DDEB]">
              Live Backend Telemetry
            </div>
            <h1 className="text-3xl font-black mt-1">Road Safety Analytics</h1>
          </div>
          <Link
            href="/dashboard"
            className="rounded-full bg-[#DFFF45] px-5 py-2.5 text-sm font-extrabold text-[#071E24] glow-lime"
          >
            Back to Live Map
          </Link>
        </div>

        <div className="mt-8 grid gap-4 md:grid-cols-3">
          {[
            { label: "OSM Segments Loaded", value: segments.length, accent: "#48DDEB" },
            { label: "Community Reports", value: reports.length, accent: "#DFFF45" },
            {
              label: "Active ML Model",
              value: modelInfo?.selected_model || "Unavailable",
              sub: `Version ${modelInfo?.model_version || "-"}`,
              accent: "#B995FF",
            },
          ].map((card, i) => (
            <motion.div
              key={card.label}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.08 }}
              className="panel-3d rounded-2xl p-6"
            >
              <div className="text-xs font-bold uppercase tracking-wider text-[#D8EFF0]/70">
                {card.label}
              </div>
              <div className="mt-2 text-3xl font-black" style={{ color: card.accent }}>
                {card.value}
              </div>
              {card.sub && <div className="mt-1 text-xs text-[#D8EFF0]/60">{card.sub}</div>}
            </motion.div>
          ))}
        </div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.25 }}
          className="panel-3d mt-8 rounded-2xl p-6"
        >
          <h2 className="text-lg font-bold mb-4 text-[#F4F3E9]">
            Extracted OSM Road Classification Distribution
          </h2>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={roadTypeCounts}>
                <XAxis dataKey="name" stroke="#D8EFF0" fontSize={12} />
                <YAxis stroke="#D8EFF0" fontSize={12} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#071E24",
                    border: "1px solid rgba(72,221,235,0.3)",
                    borderRadius: "12px",
                    color: "#F4F3E9",
                  }}
                />
                <Bar dataKey="count" fill="#48DDEB" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
