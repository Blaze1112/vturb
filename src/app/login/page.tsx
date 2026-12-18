"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ kind: "error" | "info"; text: string } | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    const supabase = createClient();
    if (mode === "login") {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) setMsg({ kind: "error", text: "Email ou palavra-passe incorrectos, ou email ainda não confirmado." });
      else {
        router.replace("/dashboard");
        router.refresh();
      }
    } else {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
      });
      if (error) setMsg({ kind: "error", text: error.message });
      else if (data.session) {
        router.replace("/dashboard");
        router.refresh();
      } else setMsg({ kind: "info", text: "Conta criada. Confirme o seu email através do link que enviámos e depois entre." });
    }
    setBusy(false);
  }

  return (
    <main className="min-h-screen flex items-center justify-center p-4 bg-zinc-950 text-zinc-100">
      <form onSubmit={submit} className="w-full max-w-sm space-y-4 rounded-2xl border border-zinc-800 bg-zinc-900 p-6 shadow-xl">
        <div>
          <div className="text-2xl font-bold">
            VSL<span className="text-rose-500">Player</span>
          </div>
          <p className="text-sm text-zinc-400 mt-1">{mode === "login" ? "Entre na sua conta" : "Crie a sua conta"}</p>
        </div>
        <label className="block">
          <span className="text-sm text-zinc-300">Email</span>
          <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="input mt-1" autoComplete="email" />
        </label>
        <label className="block">
          <span className="text-sm text-zinc-300">Palavra-passe</span>
          <input
            type="password"
            required
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="input mt-1"
            autoComplete={mode === "login" ? "current-password" : "new-password"}
          />
        </label>
        {msg && <p className={`text-sm ${msg.kind === "error" ? "text-rose-400" : "text-emerald-400"}`}>{msg.text}</p>}
        <button disabled={busy} className="btn-primary w-full">
          {busy ? "Aguarde…" : mode === "login" ? "Entrar" : "Criar conta"}
        </button>
        <button type="button" onClick={() => setMode(mode === "login" ? "signup" : "login")} className="w-full text-sm text-zinc-400 hover:text-zinc-200">
          {mode === "login" ? "Ainda não tem conta? Criar conta" : "Já tem conta? Entrar"}
        </button>
      </form>
    </main>
  );
}
