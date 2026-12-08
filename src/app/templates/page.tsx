"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowLeft, ArrowRight, Search, Sparkles } from "lucide-react";

const categories=["All designs","Luxury / Royal","Floral / Romantic","Minimal / Modern","Traditional / Cultural","Cinematic / Animated","Destination / Outdoor"];
const concepts=[
 {name:"The Heirloom",category:"Luxury / Royal",tone:"A timeless invitation with regal details.",style:"linear-gradient(145deg,#d7c0a0,#f4e9d8 48%,#a98764)",tag:"Elegant"},
 {name:"Garden Vows",category:"Floral / Romantic",tone:"Soft botanical details for a garden celebration.",style:"linear-gradient(145deg,#c9d2b9,#f5eee4 52%,#d6b8a7)",tag:"Romantic"},
 {name:"Quietly Yours",category:"Minimal / Modern",tone:"Understated typography and considered space.",style:"linear-gradient(145deg,#e7e1d8,#faf8f2 52%,#c9b9a7)",tag:"Minimal"},
 {name:"Mehfil",category:"Traditional / Cultural",tone:"A warm, festive look inspired by celebration.",style:"linear-gradient(145deg,#9f5847,#e8c99d 52%,#6d3940)",tag:"Cultural"},
 {name:"The Film Edit",category:"Cinematic / Animated",tone:"A cinematic opening for your wedding story.",style:"linear-gradient(145deg,#292b2b,#8e7761 52%,#d5b99c)",tag:"Motion concept"},
 {name:"Somewhere in Italy",category:"Destination / Outdoor",tone:"A sunlit invitation for a destination wedding.",style:"linear-gradient(145deg,#d8bd91,#f7ead0 52%,#9eaa88)",tag:"Destination"},
];
export default function TemplatesPage(){
 const [active,setActive]=useState("All designs");const [query,setQuery]=useState("");
 const filtered=useMemo(()=>concepts.filter(x=>(active==="All designs"||x.category===active)&&(!query||[x.name,x.category,x.tone].join(" ").toLowerCase().includes(query.toLowerCase()))),[active,query]);
 return <main className="min-h-screen">
  <header className="container flex h-[78px] items-center justify-between border-b" style={{borderColor:"var(--line)"}}><Link href="/" className="display-title text-2xl">everly<span style={{color:"var(--accent)"}}>.</span></Link><Link href="/" className="flex items-center gap-2 text-xs text-stone-500"><ArrowLeft size={14}/> Back to home</Link></header>
  <section className="container py-16 md:py-24">
   <div className="mx-auto max-w-2xl text-center"><p className="eyebrow mb-4 flex items-center justify-center gap-2"><Sparkles size={13}/> The invitation collection</p><h1 className="display-title text-5xl leading-[1.05] md:text-7xl">Find the one that feels like <em className="italic" style={{color:"var(--accent)"}}>you.</em></h1><p className="mx-auto mt-5 max-w-xl text-sm leading-7 text-stone-500">Explore the creative directions we are preparing. Each design will be customizable with your names, events, venue and story.</p></div>
   <div className="mx-auto mt-12 flex max-w-xl items-center gap-3 rounded-full border bg-white/70 px-5 py-3" style={{borderColor:"var(--line)"}}><Search size={16} className="text-stone-400"/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search invitation styles..." className="w-full bg-transparent text-sm outline-none placeholder:text-stone-400"/></div>
   <div className="mt-8 flex flex-wrap justify-center gap-2">{categories.map(c=><button key={c} onClick={()=>setActive(c)} className="rounded-full border px-4 py-2.5 text-xs transition" style={{borderColor:active===c?"#80583c":"var(--line)",background:active===c?"#80583c":"transparent",color:active===c?"white":"#756e67"}}>{c}</button>)}</div>
   <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{filtered.map((item,i)=><article key={item.name} className="group"><div className="relative grid aspect-[4/5] place-items-center overflow-hidden p-8" style={{background:item.style}}><div className="absolute inset-5 border border-white/40"/><div className="relative flex h-full w-[78%] flex-col items-center justify-center border border-white/50 bg-[#fffaf0]/75 px-5 text-center shadow-xl backdrop-blur-sm"><span className="text-[9px] uppercase tracking-[.25em] text-stone-500">Together with our families</span><div className="my-6 text-xl text-[#a87954]">✳</div><p className="display-title text-3xl text-stone-800">Alex <em>&</em> Jamie</p><div className="my-5 h-px w-10 bg-[#a87954]"/><span className="text-[9px] uppercase tracking-[.2em] text-stone-500">Invite you to celebrate</span><span className="display-title mt-4 text-xl text-stone-800">Their Wedding</span><span className="mt-5 text-[9px] uppercase tracking-[.2em] text-stone-500">Save the date</span></div><span className="absolute left-5 top-5 rounded-full bg-white/80 px-3 py-1.5 text-[9px] uppercase tracking-widest text-stone-600">{item.tag}</span></div><div className="flex items-start justify-between gap-3 pt-4"><div><h2 className="display-title text-2xl">{item.name}</h2><p className="mt-1 text-xs text-stone-500">{item.tone}</p></div><span className="mt-1 whitespace-nowrap text-[10px] text-stone-400">Concept {String(i+1).padStart(2,"0")}</span></div></article>)}</div>
   {filtered.length===0&&<p className="py-16 text-center text-sm text-stone-500">No styles match that search. Try another phrase.</p>}
   <div className="mt-16 border-t pt-8 text-center" style={{borderColor:"var(--line)"}}><p className="text-sm text-stone-500">The full template library and guided editor are part of the next build milestone.</p><Link href="/" className="mt-4 inline-flex items-center gap-2 text-sm font-semibold" style={{color:"var(--accent-dark)"}}>Back to Everly <ArrowRight size={15}/></Link></div>
  </section>
 </main>;
}
