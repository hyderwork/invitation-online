"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowLeft, Eye, EyeOff, LoaderCircle } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export default function ResetPasswordPage() {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(""); setMessage("");
    if (password.length < 8) return setError("Use at least 8 characters.");
    if (password !== confirm) return setError("The passwords do not match.");
    setLoading(true);
    try {
      const supabase = createClient();
      const { data: { user }, error: userError } = await supabase.auth.getUser();
      if (userError || !user) throw new Error("This reset link is invalid or has expired. Request a new one.");
      const { error: updateError } = await supabase.auth.updateUser({ password });
      if (updateError) throw updateError;
      setMessage("Your password has been updated. You can now continue to your account.");
      setPassword(""); setConfirm("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Password could not be updated.");
    } finally {
      setLoading(false);
    }
  }

  return <main className="flex min-h-screen items-center justify-center bg-[#fbf8f4] px-5 py-12"><section className="w-full max-w-[420px] rounded-2xl border border-[#e9e1d8] bg-[#fffdfa] p-7 shadow-[0_20px_60px_rgba(55,42,31,.07)] sm:p-10"><Link href="/login" className="mb-9 inline-flex items-center gap-2 text-xs text-[#81766c]"><ArrowLeft size={14}/> Back to sign in</Link><p className="eyebrow mb-3">Account recovery</p><h1 className="display-title text-5xl">Choose a new password.</h1><p className="mt-4 text-sm leading-6 text-[#81766c]">Set a new password for your Everly account.</p><form onSubmit={submit} className="mt-8 space-y-4"><div><label htmlFor="password" className="mb-2 block text-xs font-medium">New password</label><div className="relative"><input id="password" type={show ? "text" : "password"} required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} className="studio-input !py-3.5 !pr-12"/><button type="button" onClick={() => setShow((v) => !v)} className="absolute right-3 top-1/2 -translate-y-1/2 text-[#94877b]" aria-label="Toggle password visibility">{show ? <EyeOff size={17}/> : <Eye size={17}/>}</button></div></div><div><label htmlFor="confirm" className="mb-2 block text-xs font-medium">Confirm new password</label><input id="confirm" type={show ? "text" : "password"} required minLength={8} value={confirm} onChange={(e) => setConfirm(e.target.value)} className="studio-input !py-3.5"/></div>{error && <p role="alert" className="rounded-lg bg-[#f9e9e5] px-3 py-2.5 text-xs text-[#9b493c]">{error}</p>}{message && <p role="status" className="rounded-lg bg-[#edf4eb] px-3 py-3 text-xs leading-5 text-[#4e704b]">{message}</p>}<button disabled={loading} className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#80583c] text-sm font-semibold text-white disabled:opacity-60">{loading && <LoaderCircle size={16} className="animate-spin"/>}Update password</button></form></section></main>;
}
