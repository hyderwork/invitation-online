"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { ArrowLeft, Eye, EyeOff, Flower2, LoaderCircle } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [resetMode, setResetMode] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setMessage("");
    setLoading(true);
    try {
      const supabase = createClient();
      if (resetMode) {
        const { error: resetError } = await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase(), {
          redirectTo: `${window.location.origin}/auth/callback?next=/reset-password`,
        });
        if (resetError) throw resetError;
        setMessage("If an account exists for this email, a password reset link is on its way.");
      } else {
        const { error: authError } = await supabase.auth.signInWithPassword({ email: email.trim().toLowerCase(), password });
        if (authError) throw authError;
        router.replace("/dashboard");
        router.refresh();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "We could not complete your request. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return <main className="grid min-h-screen bg-[#fbf8f4] lg:grid-cols-[.92fr_1fr]">
    <section className="flex min-h-screen items-center justify-center px-6 py-12">
      <div className="w-full max-w-[420px]">
        <Link href="/" className="mb-12 inline-flex items-center gap-2 text-xs text-[#81766c] hover:text-[#80583c]"><ArrowLeft size={14}/> Back to Everly</Link>
        <div className="mb-12 lg:hidden"><Link href="/" className="font-serif text-3xl tracking-[-.06em]">everly<span className="text-[#a87954]">.</span></Link></div>
        <p className="eyebrow mb-3">{resetMode ? "Account recovery" : "Welcome back"}</p>
        <h1 className="display-title text-5xl leading-none">{resetMode ? "Reset your password." : "Your story continues."}</h1>
        <p className="mt-4 text-sm leading-6 text-[#81766c]">{resetMode ? "Enter your account email and we’ll send you a secure reset link." : "Sign in to continue designing, manage your invitations and welcome your guests."}</p>
        <form onSubmit={submit} className="mt-9 space-y-4">
          <div><label htmlFor="email" className="mb-2 block text-xs font-medium text-[#5e5146]">Email address</label><input id="email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="studio-input !py-3.5" placeholder="you@example.com"/></div>
          {!resetMode && <div><div className="mb-2 flex items-center justify-between"><label htmlFor="password" className="text-xs font-medium text-[#5e5146]">Password</label><button type="button" onClick={() => { setResetMode(true); setError(""); setMessage(""); }} className="text-[11px] font-medium text-[#80583c] hover:underline">Forgot password?</button></div><div className="relative"><input id="password" type={showPassword ? "text" : "password"} autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} className="studio-input !py-3.5 !pr-12" placeholder="Your password"/><button type="button" onClick={() => setShowPassword((v) => !v)} className="absolute right-3 top-1/2 -translate-y-1/2 text-[#94877b]" aria-label={showPassword ? "Hide password" : "Show password"}>{showPassword ? <EyeOff size={17}/> : <Eye size={17}/>}</button></div></div>}
          {error && <p role="alert" className="rounded-lg bg-[#f9e9e5] px-3 py-2.5 text-xs text-[#9b493c]">{error}</p>}
          {message && <p role="status" className="rounded-lg bg-[#edf4eb] px-3 py-3 text-xs leading-5 text-[#4e704b]">{message}</p>}
          <button disabled={loading} className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#80583c] text-sm font-semibold text-white transition hover:bg-[#68452f] disabled:opacity-60">{loading && <LoaderCircle size={16} className="animate-spin"/>}{resetMode ? "Send reset link" : "Sign in"}</button>
        </form>
        {resetMode && <button onClick={() => { setResetMode(false); setError(""); setMessage(""); }} className="mt-5 w-full text-center text-xs text-[#80583c] hover:underline">Back to sign in</button>}
        <p className="mt-7 text-center text-xs text-[#81766c]">New to Everly? <Link href="/signup" className="font-semibold text-[#80583c] hover:underline">Create an account</Link></p>
      </div>
    </section>
    <section className="relative hidden overflow-hidden bg-[#e9ded1] p-12 lg:flex lg:flex-col lg:justify-between">
      <Link href="/" className="flex items-center gap-2 font-serif text-3xl tracking-[-.06em]"><Flower2 className="text-[#80583c]" size={24}/> everly<span className="text-[#a87954]">.</span></Link>
      <div className="mx-auto max-w-lg py-16 text-center"><p className="eyebrow mb-5">The moments that matter</p><h2 className="display-title text-6xl leading-[1.04]">Every detail, just as you imagined.</h2><p className="mx-auto mt-6 max-w-sm text-sm leading-7 text-[#76685d]">Your invitations, wedding website, guest list and memories—together in one thoughtful space.</p></div>
      <p className="text-xs text-[#8b7b6d]">Thoughtfully made for your once-in-a-lifetime moments.</p>
    </section>
  </main>;
}
