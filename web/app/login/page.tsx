"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { setToken, webApi } from "@/lib/api";

export default function LoginPage() {
  const router = useRouter();
  const [isRegister, setIsRegister] = useState(false);
  const [email, setEmail] = useState("");
  const [fullName, setFullName] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      if (isRegister) {
        await webApi.register(email, fullName, password);
      }
      const res = await webApi.login(email, password);
      setToken(res.access_token);
      router.push("/dashboard");
    } catch (err: any) {
      setError(err.message || "Authentication failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#071E24] px-4">
      <form onSubmit={handleSubmit} className="panel-3d w-full max-w-md rounded-3xl p-8">
        <div className="text-xs font-black tracking-widest text-[#DFFF45]">SAFEROUTE AI</div>
        <h1 className="mt-2 text-2xl font-black text-[#F4F3E9]">
          {isRegister ? "Create Account" : "Sign In"}
        </h1>
        {error && (
          <div className="mt-4 rounded-xl bg-red-500/15 border border-red-500/30 p-3 text-sm font-semibold text-red-300">
            {error}
          </div>
        )}
        <div className="mt-6 space-y-4">
          {isRegister && (
            <input
              type="text"
              required
              placeholder="Full Name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full rounded-xl border border-[#48DDEB]/25 bg-[#071E24] px-4 py-3 text-sm text-[#F4F3E9]"
            />
          )}
          <input
            type="email"
            required
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-xl border border-[#48DDEB]/25 bg-[#071E24] px-4 py-3 text-sm text-[#F4F3E9]"
          />
          <input
            type="password"
            required
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full rounded-xl border border-[#48DDEB]/25 bg-[#071E24] px-4 py-3 text-sm text-[#F4F3E9]"
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          className="mt-6 w-full rounded-full bg-[#DFFF45] py-3.5 text-sm font-extrabold text-[#071E24] glow-lime"
        >
          {loading ? "Please wait..." : isRegister ? "Register & Continue" : "Sign In"}
        </button>
        <button
          type="button"
          onClick={() => setIsRegister(!isRegister)}
          className="mt-4 w-full text-center text-xs font-semibold text-[#D8EFF0]/70 underline"
        >
          {isRegister ? "Already have an account? Sign In" : "Need an account? Register"}
        </button>
      </form>
    </div>
  );
}
