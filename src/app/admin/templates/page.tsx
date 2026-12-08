import Link from "next/link";
import { redirect, notFound } from "next/navigation";
import { ArrowLeft, Flower2 } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { TemplateImporter } from "./template-importer";

export const dynamic = "force-dynamic";

export default async function AdminTemplatesPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  if (user.app_metadata?.role !== "admin") notFound();

  const { data: templates } = await supabase.from("templates")
    .select("id,slug,name,category,description,thumbnail_url,is_premium,is_published,created_at")
    .order("created_at", { ascending: false })
    .limit(100);

  return <main className="min-h-screen bg-[#fbf8f4] text-[#352b24]">
    <header className="border-b border-[#e9e1d8] bg-[#fffdfa]">
      <div className="mx-auto flex h-[72px] max-w-7xl items-center justify-between px-5 md:px-8">
        <Link href="/" className="flex items-center gap-2 font-serif text-3xl tracking-[-.06em]"><Flower2 size={21} className="text-[#80583c]"/>everly<span className="text-[#a87954]">.</span></Link>
        <Link href="/dashboard" className="inline-flex items-center gap-2 text-xs text-[#81766c] hover:text-[#80583c]"><ArrowLeft size={14}/> Workspace</Link>
      </div>
    </header>
    <section className="mx-auto max-w-7xl px-5 py-10 md:px-8 md:py-14">
      <div className="mb-9">
        <p className="mb-3 text-[10px] font-semibold uppercase tracking-[.22em] text-[#a87954]">Everly administration</p>
        <h1 className="font-serif text-5xl tracking-[-.045em] md:text-6xl">Template library</h1>
        <p className="mt-3 max-w-2xl text-sm leading-7 text-[#81766c]">Import wedding artwork, convert supported formats into editable page layers, and publish curated designs to the customer collection.</p>
      </div>
      <TemplateImporter initialTemplates={templates ?? []}/>
    </section>
  </main>;
}
