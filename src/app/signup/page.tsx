"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { ArrowLeft, Eye, EyeOff, Flower2, LoaderCircle, Sparkles } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export default function SignupPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setMessage("");
    if (name.trim().length < 2) return setError("Please enter your name.");
    if (password.length < 8) return setError("Your password must be at least 8 characters.");
    setLoading(true);
    try {
      const supabase = createClient();
      const { data, error: authError } = await supabase.auth.signUp({
        email: email.trim().toLowerCase(),
        password,
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback?next=/dashboard`,
          data: { full_name: name.trim() },
        },
      });
      if (authError) throw authError;
      if (data.session) {
        router.replace("/dashboard");
        router.refresh();
        return;
      }
      setMessage("Your account has been created. Check your inbox for the confirmation email, then return here to sign in.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "We could not create your account. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return <main className="grid min-h-screen bg-[#fbf8f4] lg:grid-cols-[1fr_.92fr]">
    <section className="relative hidden overflow-hidden bg-[#e9ded1] p-12 lg:flex lg:flex-col lg:justify-between">
      <Link href="/" className="flex items-center gap-2 font-serif text-3xl tracking-[-.06em]"> <Flower2 className="text-[#80583c]" size={24}/> everly<span className="text-[#a87954]">.</span></Link>
      <div className="mx-auto max-w-lg py-16 text-center">
        <div className="mx-auto mb-8 grid size-14 place-items-center rounded-full border border-[#b99575]/50 text-[#80583c]"><Sparkles size={22}/></div>
        <p className="eyebrow mb-5">A beautiful beginning</p>
        <h1 className="display-title text-6xl leading-[1.04]">Your story deserves an invitation of its own.</h1>
        <p className="mx-auto mt-6 max-w-sm text-sm leading-7 text-[#76685d]">Create a celebration that feels like you. Bring every event, every detail and every guest together.</p>
      </div>
      <p className="text-xs text-[#8b7b6d]">Thoughtfully made for your once-in-a-lifetime moments.</p>
    </section>
    <section className="flex min-h-screen items-center justify-center px-6 py-12">
      <div className="w-full max-w-[420px]">
        <Link href="/" className="mb-12 inline-flex items-center gap-2 text-xs text-[#81766c] hover:text-[#80583c]"><ArrowLeft size={14}/> Back to Everly</Link>
        <div className="mb-8 lg:hidden"><Link href="/" className="font-serif text-3xl tracking-[-.06em]">everly<span className="text-[#a87954]">.</span></Link></div>
        <p className="eyebrow mb-3">Create your account</p>
        <h2 className="display-title text-5xl leading-none">Let’s make it memorable.</h2>
        <p className="mt-4 text-sm leading-6 text-[#81766c]">Sign up to save your designs, manage your guests and publish your wedding website.</p>
        <form onSubmit={submit} className="mt-9 space-y-4">
          <div><label htmlFor="name" className="mb-2 block text-xs font-medium text-[#5e5146]">Your name</label><input id="name" autoComplete="name" required value={name} onChange={(e) => setName(e.target.value)} className="studio-input !py-3.5" placeholder="e.g. Ayesha Khan"/></div>
          <div><label htmlFor="email" className="mb-2 block text-xs font-medium text-[#5e5146]">Email address</label><input id="email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="studio-input !py-3.5" placeholder="you@example.com"/></div>
          <div><label htmlFor="password" className="mb-2 block text-xs font-medium text-[#5e5146]">Password</label><div className="relative"><input id="password" type={showPassword ? "text" : "password"} autoComplete="new-password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} className="studio-input !py-3.5 !pr-12" placeholder="At least 8 characters"/><button type="button" onClick={() => setShowPassword((v) => !v)} className="absolute right-3 top-1/2 -translate-y-1/2 text-[#94877b]" aria-label={showPassword ? "Hide password" : "Show password"}>{showPassword ? <EyeOff size={17}/> : <Eye size={17}/>}</button></div></div>
          {error && <p role="alert" className="rounded-lg bg-[#f9e9e5] px-3 py-2.5 text-xs text-[#9b493c]">{error}</p>}
          {message && <p role="status" className="rounded-lg bg-[#edf4eb] px-3 py-3 text-xs leading-5 text-[#4e704b]">{message}</p>}
          <button disabled={loading} className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#80583c] text-sm font-semibold text-white transition hover:bg-[#68452f] disabled:opacity-60">{loading && <LoaderCircle size={16} className="animate-spin"/>}Create account</button>
        </form>
        <p className="mt-7 text-center text-xs text-[#81766c]">Already have an account? <Link href="/login" className="font-semibold text-[#80583c] hover:underline">Sign in</Link></p>
        <p className="mt-10 text-center text-[10px] leading-5 text-[#a1968c]">By creating an account, you agree to Everly’s Terms of Service and Privacy Policy.</p>
      </div>
    </section>
  </main>;
}
