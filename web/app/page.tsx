"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ShieldAlert, Navigation, Truck, Bike, Car, CloudRain, Activity, ArrowRight } from "lucide-react";

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-[#071E24] text-[#F4F3E9] overflow-x-hidden">
      {/* Ambient background glow */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-40 -left-40 h-96 w-96 rounded-full bg-[#48DDEB]/10 blur-3xl" />
        <div className="absolute top-1/3 -right-40 h-96 w-96 rounded-full bg-[#DFFF45]/8 blur-3xl" />
      </div>

      <header className="relative z-10 mx-auto flex max-w-7xl items-center justify-between px-6 py-6">
        <div className="flex items-center gap-2.5">
          <div className="h-3 w-3 rounded-full bg-[#DFFF45] glow-lime" />
          <span className="text-xl font-black tracking-widest text-[#F4F3E9]">SAFEROUTE AI</span>
        </div>
        <nav className="flex items-center gap-6">
          <Link href="/dashboard" className="text-sm font-semibold text-[#D8EFF0] hover:text-[#DFFF45] transition">
            Live Map
          </Link>
          <Link href="/analytics" className="text-sm font-semibold text-[#D8EFF0] hover:text-[#DFFF45] transition">
            Analytics
          </Link>
          <Link
            href="/login"
            className="rounded-full bg-[#DFFF45] px-5 py-2 text-sm font-extrabold text-[#071E24] glow-lime hover:scale-105 transition"
          >
            Sign In
          </Link>
        </nav>
      </header>

      <main className="relative z-10 mx-auto max-w-7xl px-6 pt-10 pb-24">
        <div className="grid gap-12 lg:grid-cols-2 lg:items-center">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <span className="inline-flex items-center gap-2 rounded-full border border-[#48DDEB]/30 bg-[#102F36]/80 px-4 py-1.5 text-xs font-bold uppercase tracking-widest text-[#48DDEB]">
              IIT Madras Road Safety Hackathon • Rural Roads & Highways
            </span>
            <h1 className="mt-6 text-5xl font-black leading-[1.08] tracking-tight sm:text-6xl">
              Predict the Risk. <br />
              <span className="bg-gradient-to-r from-[#DFFF45] to-[#48DDEB] bg-clip-text text-transparent">
                Navigate Safer.
              </span>
            </h1>
            <p className="mt-6 max-w-xl text-lg text-[#D8EFF0]/85 leading-relaxed">
              Conventional navigation optimizes for speed and distance. SafeRoute AI adds a
              dedicated road-safety intelligence layer—combining conditional ML severity priors,
              OpenStreetMap geometry, live weather, and verified hazards.
            </p>
            <div className="mt-9 flex flex-wrap gap-4">
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-2 rounded-full bg-[#DFFF45] px-7 py-3.5 text-base font-extrabold text-[#071E24] glow-lime hover:scale-105 transition"
              >
                Explore Live Map <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/analytics"
                className="inline-flex items-center gap-2 rounded-full border border-[#D8EFF0]/30 bg-[#102F36]/60 px-7 py-3.5 text-base font-bold text-[#D8EFF0] hover:border-[#48DDEB] transition"
              >
                View Safety Analytics
              </Link>
            </div>
          </motion.div>

          {/* 3D Automotive Intelligence Visual */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.7, delay: 0.1 }}
            className="panel-3d rounded-3xl p-6 relative overflow-hidden"
          >
            <div className="flex items-center justify-between border-b border-[#48DDEB]/15 pb-4">
              <span className="text-xs font-bold uppercase tracking-widest text-[#48DDEB]">
                Multi-Vehicle Risk Engine
              </span>
              <span className="rounded-full bg-[#DFFF45]/15 px-3 py-0.5 text-[11px] font-bold text-[#DFFF45]">
                NH-32 Prototype Corridor
              </span>
            </div>

            <div className="mt-5 grid gap-3.5">
              {[
                {
                  icon: Bike,
                  color: "#DFFF45",
                  title: "Two-Wheelers",
                  desc: "Gravel, unpaved surfaces, potholes & night-lighting sensitivity.",
                },
                {
                  icon: Car,
                  color: "#48DDEB",
                  title: "Cars",
                  desc: "Sharp curves, junction density, rainfall visibility & flooding.",
                },
                {
                  icon: Truck,
                  color: "#B995FF",
                  title: "Heavy Vehicles",
                  desc: "Narrow-bridge advisories (< 5.5m) & road-class compatibility.",
                },
              ].map((item, idx) => (
                <motion.div
                  key={item.title}
                  whileHover={{ y: -3, scale: 1.01 }}
                  transition={{ type: "spring", stiffness: 300 }}
                  className="flex items-start gap-4 rounded-2xl bg-[#071E24]/80 p-4 border border-[#48DDEB]/10"
                >
                  <item.icon className="h-6 w-6 shrink-0 mt-0.5" style={{ color: item.color }} />
                  <div>
                    <h3 className="font-bold text-[#F4F3E9]">{item.title}</h3>
                    <p className="text-sm text-[#D8EFF0]/75">{item.desc}</p>
                  </div>
                </motion.div>
              ))}
            </div>

            <div className="mt-5 flex items-center justify-between rounded-2xl bg-[#D8EFF0]/10 p-4 border border-[#D8EFF0]/15">
              <div className="flex items-center gap-2.5 text-xs font-semibold text-[#D8EFF0]">
                <ShieldAlert className="h-5 w-5 text-[#DFFF45] shrink-0" />
                Honest AI: Missing OSM attributes are marked UNKNOWN, never LOW RISK.
              </div>
              <Navigation className="h-4 w-4 text-[#48DDEB] shrink-0" />
            </div>
          </motion.div>
        </div>

        {/* Scrolling Feature Cards */}
        <motion.section
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="mt-24 grid gap-6 md:grid-cols-3"
        >
          <div className="panel-3d rounded-2xl p-6">
            <Activity className="h-7 w-7 text-[#DFFF45]" />
            <h3 className="mt-4 text-lg font-bold">Conditional ML Severity</h3>
            <p className="mt-2 text-sm text-[#D8EFF0]/75">
              XGBoost classifier trained on 12,316 Indian accident records with SHAP explainability—kept strictly separate from crash probability.
            </p>
          </div>
          <div className="panel-3d rounded-2xl p-6">
            <CloudRain className="h-7 w-7 text-[#48DDEB]" />
            <h3 className="mt-4 text-lg font-bold">Live Weather & Hazards</h3>
            <p className="mt-2 text-sm text-[#D8EFF0]/75">
              Integrates Open-Meteo rainfall/visibility and authority-verified community hazard reports without fabricating unavailable data.
            </p>
          </div>
          <div className="panel-3d rounded-2xl p-6">
            <Navigation className="h-7 w-7 text-[#B995FF]" />
            <h3 className="mt-4 text-lg font-bold">Nonlinear Route Scoring</h3>
            <p className="mt-2 text-sm text-[#D8EFF0]/75">
              Applies a 3.0x penalty to HIGH RISK segments so short, dangerous curves or bridges are never hidden by route averages.
            </p>
          </div>
        </motion.section>
      </main>
    </div>
  );
}
