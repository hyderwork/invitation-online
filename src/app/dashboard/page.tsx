import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, CalendarDays, CirclePlus, Flower2, Globe2, Heart, Sparkles } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { SignOutButton } from "./sign-out-button";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const [{ data: profile }, { data: invitations }] = await Promise.all([
    supabase.from("profiles").select("display_name").eq("id", user.id).maybeSingle(),
    supabase.from("invitations").select("id,title,status,updated_at,slug").eq("owner_id", user.id).order("updated_at", { ascending: false }).limit(12),
  ]);

  const firstName = profile?.display_name?.trim().split(/\s+/)[0] || user.email?.split("@")[0] || "there";

  return <main className="min-h-screen bg-[#fbf8f4]">
    <header className="border-b border-[#e9e1d8] bg-[#fffdfa]"><div className="container flex h-[76px] items-center justify-between"><Link href="/" className="flex items-center gap-2 font-serif text-3xl tracking-[-.06em]"><Flower2 size={22} className="text-[#80583c]"/>everly<span className="text-[#a87954]">.</span></Link><div className="flex items-center gap-3">{user.app_metadata?.role === "admin" && <Link href="/admin/templates" className="hidden rounded-full border border-[#e7ddd2] px-4 py-2.5 text-xs font-medium text-[#80583c] sm:inline-flex">Template admin</Link>}<span className="hidden text-xs text-[#8a8077] sm:block">{user.email}</span><SignOutButton/></div></div></header>
    <section className="container py-12 md:py-16">
      <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end"><div><p className="eyebrow mb-3 flex items-center gap-2"><Sparkles size={13}/> Your Everly workspace</p><h1 className="display-title text-5xl md:text-6xl">Welcome, {firstName}.</h1><p className="mt-3 text-sm text-[#81766c]">A little space for all the details of your celebration.</p></div><Link href="/studio" className="inline-flex items-center justify-center gap-2 rounded-full bg-[#80583c] px-6 py-3.5 text-xs font-semibold text-white shadow-sm hover:bg-[#68452f]"><CirclePlus size={15}/> Create invitation <ArrowRight size={14}/></Link></div>
      <div className="mt-10 grid gap-4 sm:grid-cols-3"><div className="rounded-xl border border-[#e9e1d8] bg-[#fffdfa] p-5"><div className="mb-5 grid size-10 place-items-center rounded-full bg-[#f3eae0] text-[#80583c]"><Heart size={18}/></div><p className="text-xs text-[#8a8077]">Your invitations</p><p className="mt-1 font-serif text-3xl">{invitations?.length ?? 0}</p></div><div className="rounded-xl border border-[#e9e1d8] bg-[#fffdfa] p-5"><div className="mb-5 grid size-10 place-items-center rounded-full bg-[#f3eae0] text-[#80583c]"><Globe2 size={18}/></div><p className="text-xs text-[#8a8077]">Published websites</p><p className="mt-1 font-serif text-3xl">{invitations?.filter((item) => item.status === "published").length ?? 0}</p></div><div className="rounded-xl border border-[#e9e1d8] bg-[#fffdfa] p-5"><div className="mb-5 grid size-10 place-items-center rounded-full bg-[#f3eae0] text-[#80583c]"><CalendarDays size={18}/></div><p className="text-xs text-[#8a8077]">Workspace</p><p className="mt-1 font-serif text-3xl">Ready</p></div></div>
      <div className="mt-12"><div className="mb-5 flex items-center justify-between"><div><p className="eyebrow mb-2">Your projects</p><h2 className="display-title text-3xl">Invitations & websites</h2></div><Link href="/templates" className="text-xs font-medium text-[#80583c] hover:underline">Browse designs</Link></div>
        {invitations?.length ? <div className="grid gap-3 md:grid-cols-2">{invitations.map((item) => <article key={item.id} className="flex items-center justify-between gap-4 rounded-xl border border-[#e9e1d8] bg-[#fffdfa] p-5"><div className="min-w-0"><p className="truncate font-serif text-xl">{item.title}</p><p className="mt-1 text-[10px] uppercase tracking-[.16em] text-[#9a8d81]">{item.status} · Updated {new Date(item.updated_at).toLocaleDateString()}</p></div><Link href="/studio" className="shrink-0 rounded-full border border-[#e7ddd2] px-4 py-2 text-[11px] font-medium text-[#80583c]">Open studio</Link></article>)}</div> : <div className="rounded-2xl border border-dashed border-[#d9cabc] bg-[#fffdfa] px-6 py-14 text-center"><div className="mx-auto mb-4 grid size-12 place-items-center rounded-full bg-[#f3eae0] text-[#80583c]"><Flower2 size={21}/></div><h3 className="display-title text-3xl">Your first invitation starts here.</h3><p className="mx-auto mt-2 max-w-sm text-xs leading-6 text-[#8a8077]">Choose a design, add your details and build a beautiful invitation for your guests.</p><Link href="/studio" className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#80583c] px-5 py-3 text-xs font-semibold text-white">Create your first invitation <ArrowRight size={14}/></Link></div>}
      </div>
    </section>
  </main>;
}
