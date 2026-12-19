"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { Bike, Car, Truck, Navigation, ShieldCheck, AlertTriangle } from "lucide-react";
import { webApi } from "@/lib/api";
import { GeocodingResult, searchPlace } from "@/lib/geocoding";
import { WebMap } from "@/components/WebMap";
import { RiskBadge } from "@/components/RiskBadge";

export default function DashboardPage() {
  const [vehicle, setVehicle] = useState<"two_wheeler" | "car" | "heavy_vehicle">("two_wheeler");
  const [originQuery, setOriginQuery] = useState("");
  const [originSelected, setOriginSelected] = useState<GeocodingResult | null>(null);
  const [originSuggestions, setOriginSuggestions] = useState<GeocodingResult[]>([]);
  const [destQuery, setDestQuery] = useState("");
  const [destSelected, setDestSelected] = useState<GeocodingResult | null>(null);
  const [destSuggestions, setDestSuggestions] = useState<GeocodingResult[]>([]);
  const [routes, setRoutes] = useState<any[]>([]);
  const [routeNote, setRouteNote] = useState<string>("");
  const [hazards, setHazards] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    webApi.getReports().then(setHazards).catch(() => setHazards([]));
  }, []);

  useEffect(() => {
    if (!originQuery.trim() || (originSelected && originSelected.label === originQuery)) {
      setOriginSuggestions([]);
      return;
    }
    const t = setTimeout(() => {
      searchPlace(originQuery).then(setOriginSuggestions).catch(() => setOriginSuggestions([]));
    }, 450);
    return () => clearTimeout(t);
  }, [originQuery, originSelected]);

  useEffect(() => {
    if (!destQuery.trim() || (destSelected && destSelected.label === destQuery)) {
      setDestSuggestions([]);
      return;
    }
    const t = setTimeout(() => {
      searchPlace(destQuery).then(setDestSuggestions).catch(() => setDestSuggestions([]));
    }, 450);
    return () => clearTimeout(t);
  }, [destQuery, destSelected]);

  const handleUseCurrentLocation = () => {
    if (!navigator.geolocation) {
      setError("Geolocation is not supported by your browser.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const loc = {
          label: `Current Location (${pos.coords.latitude.toFixed(4)}, ${pos.coords.longitude.toFixed(4)})`,
          lat: pos.coords.latitude,
          lon: pos.coords.longitude,
        };
        setOriginSelected(loc);
        setOriginQuery(loc.label);
        setOriginSuggestions([]);
      },
      () => setError("Location permission denied.")
    );
  };

  const handlePlan = async () => {
    setError(null);
    if (!originSelected || !destSelected) {
      setError("Please search and select both an Origin and a Destination.");
      return;
    }
    setLoading(true);
    try {
      const res = await webApi.planRoutes({
        origin_lat: originSelected.lat,
        origin_lon: originSelected.lon,
        dest_lat: destSelected.lat,
        dest_lon: destSelected.lon,
        vehicle_category: vehicle,
      });
      setRoutes(res.routes || []);
      setRouteNote(res.note || "");
    } catch (e: any) {
      setError(e.message || "Unable to reach backend");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex h-screen flex-col bg-[#071E24] text-[#F4F3E9] lg:flex-row">
      <aside className="panel-3d w-full border-b border-[#48DDEB]/15 p-6 lg:w-[420px] lg:border-b-0 lg:border-r flex flex-col justify-between overflow-y-auto z-10">
        <div>
          <div className="flex items-center justify-between">
            <Link href="/" className="flex items-center gap-2 text-lg font-black tracking-wider text-[#DFFF45]">
              <span className="h-2.5 w-2.5 rounded-full bg-[#DFFF45] glow-lime" />
              SAFEROUTE AI
            </Link>
            <div className="flex gap-4 text-xs font-bold text-[#D8EFF0]">
              <Link href="/analytics" className="hover:text-[#DFFF45] transition">Analytics</Link>
              <Link href="/admin" className="hover:text-[#DFFF45] transition">Admin</Link>
            </div>
          </div>

          <div className="mt-6">
            <label className="text-[11px] font-bold uppercase tracking-widest text-[#48DDEB]">
              Select Vehicle Category
            </label>
            <div className="mt-2.5 grid grid-cols-3 gap-2">
              {[
                { id: "two_wheeler", label: "Two-Wheeler", icon: Bike },
                { id: "car", label: "Car", icon: Car },
                { id: "heavy_vehicle", label: "Heavy", icon: Truck },
              ].map((v) => {
                const active = vehicle === v.id;
                return (
                  <button
                    key={v.id}
                    onClick={() => setVehicle(v.id as any)}
                    className={`flex flex-col items-center gap-1.5 rounded-xl py-3 px-2 text-xs font-bold transition ${
                      active
                        ? "bg-[#DFFF45] text-[#071E24] glow-lime"
                        : "bg-[#102F36] text-[#D8EFF0] border border-[#48DDEB]/15 hover:border-[#48DDEB]/50"
                    }`}
                  >
                    <v.icon className="h-4 w-4" />
                    {v.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-5 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#D8EFF0]/60">
                Origin & Destination
              </span>
              <button
                type="button"
                onClick={handleUseCurrentLocation}
                className="text-[11px] font-bold text-[#48DDEB] hover:underline"
              >
                Use Current Location
              </button>
            </div>
            <input
              type="text"
              value={originQuery}
              onChange={(e) => {
                setOriginQuery(e.target.value);
                setOriginSelected(null);
              }}
              placeholder="Search origin (e.g. Chengalpattu)..."
              className="w-full rounded-xl border border-[#48DDEB]/20 bg-[#071E24] px-3 py-2.5 text-xs text-[#F4F3E9]"
            />
            {originSuggestions.map((s, i) => (
              <button
                key={`o-${i}`}
                onClick={() => {
                  setOriginSelected(s);
                  setOriginQuery(s.label);
                  setOriginSuggestions([]);
                }}
                className="block w-full text-left rounded-lg bg-[#102F36] px-3 py-1.5 text-xs text-[#48DDEB] hover:bg-[#173E47]"
              >
                {s.label}
              </button>
            ))}

            <input
              type="text"
              value={destQuery}
              onChange={(e) => {
                setDestQuery(e.target.value);
                setDestSelected(null);
              }}
              placeholder="Search destination (e.g. Tambaram)..."
              className="w-full rounded-xl border border-[#48DDEB]/20 bg-[#071E24] px-3 py-2.5 text-xs text-[#F4F3E9]"
            />
            {destSuggestions.map((s, i) => (
              <button
                key={`d-${i}`}
                onClick={() => {
                  setDestSelected(s);
                  setDestQuery(s.label);
                  setDestSuggestions([]);
                }}
                className="block w-full text-left rounded-lg bg-[#102F36] px-3 py-1.5 text-xs text-[#48DDEB] hover:bg-[#173E47]"
              >
                {s.label}
              </button>
            ))}
          </div>

          <button
            onClick={handlePlan}
            disabled={loading}
            className="mt-4 flex w-full items-center justify-center gap-2 rounded-full bg-[#DFFF45] py-3.5 text-sm font-extrabold text-[#071E24] glow-lime hover:scale-[1.01] transition"
          >
            <Navigation className="h-4 w-4" />
            {loading ? "Analyzing Corridor..." : "Plan Risk-Aware Route"}
          </button>

          {error && (
            <div className="mt-4 rounded-xl bg-red-500/15 border border-red-500/30 p-3 text-xs text-red-300">
              {error}
            </div>
          )}

          {routeNote && (
            <div className="mt-4 flex items-start gap-2 rounded-xl bg-[#102F36] border border-[#48DDEB]/20 p-3 text-xs text-[#D8EFF0]">
              <AlertTriangle className="h-4 w-4 text-[#DFFF45] shrink-0 mt-0.5" />
              <span>{routeNote}</span>
            </div>
          )}

          <div className="mt-5 space-y-3">
            {routes.map((r, idx) => (
              <motion.div
                key={r.route_index}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.08 }}
                className="rounded-2xl bg-[#071E24]/90 p-4 border border-[#48DDEB]/20"
              >
                <div className="flex items-center justify-between">
                  <span className="text-base font-black text-[#F4F3E9]">
                    {r.distance_km} km • {r.duration_min} min
                  </span>
                  <RiskBadge level={r.max_segment_risk || "UNKNOWN"} />
                </div>
                <div className="mt-3 grid grid-cols-2 gap-2 text-xs text-[#D8EFF0]/80">
                  <div>Matched Segments: <span className="font-bold text-[#48DDEB]">{r.matched_segment_count ?? 0}</span></div>
                  <div>Coverage: <span className="font-bold uppercase text-[#DFFF45]">{r.coverage_status || "partial"}</span></div>
                  <div>High-Risk Exp: <span className="font-bold">{r.high_risk_exposure_km ?? 0} km</span></div>
                  <div className="flex items-center gap-1">
                    <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
                    {r.vehicle_compatible ? "Compatible" : "Restricted"}
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>

        <div className="mt-6 text-[11px] text-[#D8EFF0]/60">
          Lower estimated risk does not guarantee absolute safety. Missing data is marked UNKNOWN.
        </div>
      </aside>

      <main className="flex-1 p-4">
        <WebMap
          routeGeoJson={routes[0]?.geometry}
          segmentsGeoJson={routes[0]?.matched_segments_geojson}
          hazards={routes[0]?.matched_hazards?.length ? routes[0].matched_hazards : hazards}
        />
      </main>
    </div>
  );
}
