"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { webApi } from "@/lib/api";

export default function AdminPage() {
  const [reports, setReports] = useState<any[]>([]);
  const [error, setError] = useState<string | null>(null);

  const loadReports = () => {
    webApi.getReports().then(setReports).catch((e) => setError(e.message));
  };

  useEffect(() => {
    loadReports();
  }, []);

  const handleAction = async (id: number, action: "verified" | "rejected") => {
    setError(null);
    try {
      await webApi.verifyReport(id, action, "Reviewed via Admin Operations");
      loadReports();
    } catch (e: any) {
      setError(e.message || "Administrator privileges required");
    }
  };

  return (
    <div className="min-h-screen bg-[#071E24] p-8 text-[#F4F3E9]">
      <div className="mx-auto max-w-5xl">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-xs font-bold uppercase tracking-widest text-[#B995FF]">
              RBAC Protected Operations
            </div>
            <h1 className="text-3xl font-black mt-1">Authority Verification Dashboard</h1>
          </div>
          <Link
            href="/dashboard"
            className="rounded-full bg-[#DFFF45] px-5 py-2.5 text-sm font-extrabold text-[#071E24] glow-lime"
          >
            Back to Live Map
          </Link>
        </div>

        {error && (
          <div className="mt-6 rounded-xl bg-red-500/15 border border-red-500/30 p-4 text-sm font-bold text-red-300">
            {error}
          </div>
        )}

        <div className="mt-8 space-y-3">
          {reports.length === 0 ? (
            <div className="panel-3d rounded-2xl p-6 text-sm text-[#D8EFF0]/70">
              No community hazard reports submitted yet.
            </div>
          ) : (
            reports.map((r) => (
              <div
                key={r.id}
                className="panel-3d flex flex-wrap items-center justify-between gap-4 rounded-2xl p-5"
              >
                <div>
                  <div className="font-bold capitalize text-[#F4F3E9]">
                    {r.category.replace("_", " ")} •{" "}
                    <span className="text-xs uppercase text-[#48DDEB]">{r.status}</span>
                  </div>
                  <div className="text-xs text-[#D8EFF0]/70 mt-1">
                    {r.description || "No description"} ({r.latitude.toFixed(4)}, {r.longitude.toFixed(4)})
                  </div>
                </div>
                {r.status === "pending" && (
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleAction(r.id, "verified")}
                      className="rounded-full bg-emerald-500 px-4 py-1.5 text-xs font-bold text-[#071E24]"
                    >
                      Verify
                    </button>
                    <button
                      onClick={() => handleAction(r.id, "rejected")}
                      className="rounded-full bg-red-500 px-4 py-1.5 text-xs font-bold text-white"
                    >
                      Reject
                    </button>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
