"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft, Check, ChevronRight, Download, Eye, FilePlus2,
  ImagePlus, Layers3, Minus, Plus, Redo2, Save, Sparkles, Type, Undo2,
  Upload, WandSparkles, X,
} from "lucide-react";
import { createStarterInvitation } from "@/lib/editor/default-document";
import { InvitationPageSchema, type EditorElement, type InvitationDocument, type InvitationPage } from "@/lib/editor/schema";

type Panel = "details" | "layers" | "uploads";
const PAPER_COLORS = ["#F2E5D2", "#FFF9F0", "#F3E4E2", "#E9E8D9", "#EADCCB", "#3E2935", "#263D35"];
const INK_COLORS = ["#4B3828", "#76523C", "#8D4B4B", "#344C40", "#252525", "#F8EBD4"];

function makeId() {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `element-${Date.now()}`;
}

export default function StudioPage() {
  const [document, setDocument] = useState<InvitationDocument>(() => createStarterInvitation());
  const [pageId, setPageId] = useState("cover");
  const [selectedId, setSelectedId] = useState<string | null>("couple-names");
  const [panel, setPanel] = useState<Panel>("details");
  const [zoom, setZoom] = useState(55);
  const [saved, setSaved] = useState(false);
  const [saveMessage, setSaveMessage] = useState("Unsaved changes");
  const [draftId, setDraftId] = useState<string | null>(null);
  const [undoStack, setUndoStack] = useState<InvitationDocument[]>([]);
  const [redoStack, setRedoStack] = useState<InvitationDocument[]>([]);
  const [showPreview, setShowPreview] = useState(false);

  useEffect(() => {
    const slug = new URLSearchParams(window.location.search).get("template");
    if (!slug) return;
    let active = true;
    fetch("/api/templates/" + encodeURIComponent(slug))
      .then(async (response) => {
        if (!response.ok) throw new Error("Template could not be loaded.");
        return response.json() as Promise<{ template: { id: string; name: string; design_config: { pages?: unknown[] } } }>;
      })
      .then(({ template }) => {
        if (!active || !Array.isArray(template.design_config.pages)) return;
        const pages = template.design_config.pages.map((item) => InvitationPageSchema.parse(item));
        if (!pages.length) return;
        const starter = createStarterInvitation();
        setDocument({ ...starter, title: template.name, templateId: template.id, pages, updatedAt: new Date().toISOString() });
        setPageId(pages[0].id);
        setSelectedId(pages[0].elements[0]?.id ?? null);
      })
      .catch(() => {
        if (active) setSaveMessage("Template could not be loaded · Starting with a blank design");
      });
    return () => { active = false; };
  }, []);

  const page = document.pages.find((item) => item.id === pageId) ?? document.pages[0];
  const selected = page.elements.find((item) => item.id === selectedId) ?? null;
  const textElement = selected?.type === "text" ? selected : null;

  function commit(next: InvitationDocument) {
    setUndoStack((items) => [...items.slice(-39), document]);
    setRedoStack([]);
    setDocument(next);
    setSaved(false);
    setSaveMessage("Unsaved changes");
  }

  function updatePage(nextPage: InvitationPage) {
    commit({ ...document, pages: document.pages.map((item) => item.id === nextPage.id ? nextPage : item), updatedAt: new Date().toISOString() });
  }

  function updateElement(id: string, patch: Partial<EditorElement>) {
    updatePage({ ...page, elements: page.elements.map((item) => item.id === id ? ({ ...item, ...patch } as EditorElement) : item) });
  }

  function updateDetails(key: "partnerOneName" | "partnerTwoName" | "date" | "venueName" | "venueAddress", value: string) {
    const details = { ...document.details, [key]: value };
    const name = `${details.partnerOneName || "Partner one"} & ${details.partnerTwoName || "Partner two"}`;
    const dateLine = [details.date ? new Date(details.date + "T12:00:00").toLocaleDateString("en-GB", { day: "2-digit", month: "long", year: "numeric" }).toUpperCase() : "", details.venueName || "YOUR CITY"].filter(Boolean).join(" · ");
    const pages = document.pages.map((item) => ({
      ...item,
      elements: item.elements.map((element) => {
        if (element.type !== "text") return element;
        if (element.id === "couple-names") return { ...element, content: name };
        if (element.id === "date-line") return { ...element, content: dateLine };
        return element;
      }),
    }));
    commit({ ...document, details, pages, updatedAt: new Date().toISOString() });
  }

  function addText() {
    const id = makeId();
    const next: EditorElement = {
      id, name: "New text", type: "text", content: "Your words here",
      fontFamily: "Cormorant Garamond", fontSize: 38, fontWeight: 500,
      color: "#4B3828", textAlign: "center", lineHeight: 1.2, letterSpacing: 0,
      frame: { x: 140, y: 850, width: 800, height: 90, rotation: 0 },
      locked: false, visible: true, opacity: 1,
    };
    updatePage({ ...page, elements: [...page.elements, next] });
    setSelectedId(id);
  }

  function addPage() {
    const id = makeId();
    const next: InvitationPage = {
      id, title: `Page ${document.pages.length + 1}`, width: 1080, height: 1350,
      background: { color: "#FFF9F0" }, elements: [],
    };
    commit({ ...document, pages: [...document.pages, next], updatedAt: new Date().toISOString() });
    setPageId(id);
    setSelectedId(null);
  }

  function removeSelected() {
    if (!selected || selected.locked) return;
    updatePage({ ...page, elements: page.elements.filter((item) => item.id !== selected.id) });
    setSelectedId(null);
  }

  async function saveLocal() {
    try {
      localStorage.setItem("everly:studio:draft", JSON.stringify(document));
      const response = await fetch(
        draftId ? `/api/invitations/${draftId}` : "/api/invitations",
        {
          method: draftId ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ document }),
        },
      );

      if (response.ok) {
        const result = await response.json() as { id: string };
        setDraftId(result.id);
        setSaved(true);
        setSaveMessage("Saved to your Everly account");
        return;
      }

      if (response.status === 401) {
        setSaved(true);
        setSaveMessage("Saved on this device · Sign in to sync");
        return;
      }

      setSaved(true);
      setSaveMessage("Saved locally · Cloud sync needs attention");
    } catch {
      setSaved(true);
      setSaveMessage("Saved locally on this device");
    }
  }

  function downloadJson() {
    const blob = new Blob([JSON.stringify(document, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const anchor = window.document.createElement("a");
    anchor.href = url;
    anchor.download = "everly-invitation-draft.json";
    anchor.click();
    URL.revokeObjectURL(url);
  }

  function undo() {
    const previous = undoStack.at(-1);
    if (!previous) return;
    setRedoStack((items) => [...items, document]);
    setUndoStack((items) => items.slice(0, -1));
    setDocument(previous);
    setSaved(false);
  }

  function redo() {
    const next = redoStack.at(-1);
    if (!next) return;
    setUndoStack((items) => [...items, document]);
    setRedoStack((items) => items.slice(0, -1));
    setDocument(next);
    setSaved(false);
  }

  const visibleElements = useMemo(() => page.elements.filter((item) => item.visible), [page.elements]);

  return (
    <main className="min-h-screen bg-[#f4f1ec] text-[#29231f]">
      <header className="sticky top-0 z-30 flex h-[68px] items-center justify-between border-b border-[#e5ded5] bg-[#fffdfa] px-4 md:px-7">
        <div className="flex items-center gap-4">
          <Link href="/templates" className="grid size-9 place-items-center rounded-full border border-[#e9e1d8] text-[#76685d] hover:bg-[#f6f0e9]" aria-label="Back to templates"><ArrowLeft size={16}/></Link>
          <div className="leading-tight"><Link href="/" className="font-serif text-[23px] tracking-[-.06em]">everly<span className="text-[#a87954]">.</span></Link><p className="hidden text-[9px] uppercase tracking-[.2em] text-[#a49a90] sm:block">Invitation studio</p></div>
          <div className="hidden h-8 w-px bg-[#e9e1d8] md:block"/>
          <input aria-label="Invitation title" value={document.title} onChange={(e) => commit({ ...document, title: e.target.value, updatedAt: new Date().toISOString() })} className="hidden w-48 border-0 bg-transparent text-sm font-medium outline-none md:block"/>
        </div>
        <div className="flex items-center gap-1.5">
          <button onClick={undo} disabled={!undoStack.length} className="grid size-9 place-items-center rounded-lg text-[#76685d] hover:bg-[#f3eee8] disabled:opacity-30" title="Undo"><Undo2 size={17}/></button>
          <button onClick={redo} disabled={!redoStack.length} className="grid size-9 place-items-center rounded-lg text-[#76685d] hover:bg-[#f3eee8] disabled:opacity-30" title="Redo"><Redo2 size={17}/></button>
          <span className="mx-2 hidden h-7 w-px bg-[#e9e1d8] sm:block"/>
          <span className="hidden items-center gap-1.5 text-[11px] text-[#8a8077] sm:flex">{saved ? <><Check size={13} className="text-emerald-700"/> {saveMessage}</> : saveMessage}</span>
          <button onClick={() => setShowPreview(true)} className="ml-1 inline-flex h-9 items-center gap-2 rounded-full border border-[#e7ddd2] px-3 text-xs font-medium hover:bg-[#f8f4ef]"><Eye size={14}/> <span className="hidden sm:inline">Preview</span></button>
          <button onClick={saveLocal} className="inline-flex h-9 items-center gap-2 rounded-full bg-[#80583c] px-4 text-xs font-semibold text-white shadow-sm hover:bg-[#68452f]"><Save size={14}/> Save draft</button>
        </div>
      </header>

      <div className="grid min-h-[calc(100vh-68px)] grid-cols-1 lg:grid-cols-[248px_minmax(0,1fr)_286px]">
        <aside className="order-2 border-t border-[#e5ded5] bg-[#fffdfa] lg:order-1 lg:border-r lg:border-t-0">
          <div className="grid grid-cols-3 border-b border-[#eee7df] p-2 lg:grid-cols-1 lg:gap-1">
            {([
              ["details", "Details", Sparkles],
              ["layers", "Layers", Layers3],
              ["uploads", "Uploads", ImagePlus],
            ] as const).map(([id, label, Icon]) => (
              <button key={id} onClick={() => setPanel(id)} className={`flex items-center justify-center gap-2 rounded-lg px-3 py-2.5 text-xs lg:justify-start ${panel === id ? "bg-[#f4eee7] font-semibold text-[#80583c]" : "text-[#82776d] hover:bg-[#faf7f3]"}`}><Icon size={15}/>{label}</button>
            ))}
          </div>

          {panel === "details" && <section className="space-y-5 p-4">
            <div><p className="mb-3 text-[10px] font-semibold uppercase tracking-[.18em] text-[#a1968c]">Your celebration</p>
              <label className="mb-1.5 block text-[11px] text-[#81766c]">Partner one</label><input value={document.details.partnerOneName} onChange={(e) => updateDetails("partnerOneName", e.target.value)} className="studio-input"/>
              <label className="mb-1.5 mt-3 block text-[11px] text-[#81766c]">Partner two</label><input value={document.details.partnerTwoName} onChange={(e) => updateDetails("partnerTwoName", e.target.value)} className="studio-input"/>
              <label className="mb-1.5 mt-3 block text-[11px] text-[#81766c]">Wedding date</label><input type="date" value={document.details.date} onChange={(e) => updateDetails("date", e.target.value)} className="studio-input"/>
              <label className="mb-1.5 mt-3 block text-[11px] text-[#81766c]">Venue</label><input value={document.details.venueName} onChange={(e) => updateDetails("venueName", e.target.value)} className="studio-input"/>
              <label className="mb-1.5 mt-3 block text-[11px] text-[#81766c]">Venue address</label><textarea value={document.details.venueAddress} onChange={(e) => updateDetails("venueAddress", e.target.value)} rows={2} className="studio-input resize-y"/>
            </div>
            <div className="border-t border-[#eee7df] pt-4"><p className="mb-3 text-[10px] font-semibold uppercase tracking-[.18em] text-[#a1968c]">Page background</p><div className="flex flex-wrap gap-2">{PAPER_COLORS.map((color) => <button key={color} onClick={() => updatePage({ ...page, background: { ...page.background, color } })} className={`size-8 rounded-full border shadow-sm ${page.background.color === color ? "ring-2 ring-[#80583c] ring-offset-2" : "border-black/10"}`} style={{ background: color }} aria-label={`Background ${color}`}/>)}</div></div>
            <div className="border-t border-[#eee7df] pt-4"><p className="mb-2 text-[10px] font-semibold uppercase tracking-[.18em] text-[#a1968c]">Language</p><div className="grid grid-cols-2 gap-2"><button onClick={() => commit({ ...document, locale: "en", direction: "ltr" })} className={`rounded-lg border px-3 py-2 text-xs ${document.locale === "en" ? "border-[#a87954] bg-[#f7f0e9] text-[#80583c]" : "border-[#eee7df]"}`}>English</button><button onClick={() => commit({ ...document, locale: "ur", direction: "rtl" })} className={`rounded-lg border px-3 py-2 text-xs ${document.locale === "ur" ? "border-[#a87954] bg-[#f7f0e9] text-[#80583c]" : "border-[#eee7df]"}`}>اردو</button></div><p className="mt-2 text-[10px] leading-5 text-[#a1968c]">RTL canvas rendering and Urdu font selection will be added in the typography phase.</p></div>
          </section>}

          {panel === "layers" && <section className="p-4"><div className="mb-3 flex items-center justify-between"><p className="text-[10px] font-semibold uppercase tracking-[.18em] text-[#a1968c]">Page layers</p><button onClick={addText} className="grid size-7 place-items-center rounded-md bg-[#f4eee7] text-[#80583c]" title="Add text"><Plus size={15}/></button></div><div className="space-y-1">{[...page.elements].reverse().map((element) => <button key={element.id} onClick={() => setSelectedId(element.id)} className={`flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-left text-xs ${selectedId === element.id ? "bg-[#f4eee7] text-[#80583c]" : "text-[#6f665e] hover:bg-[#faf7f3]"}`}><Type size={14}/><span className="min-w-0 flex-1 truncate">{element.name || element.type}</span>{element.locked && <span className="text-[9px]">Locked</span>}</button>)}</div><button onClick={addText} className="mt-4 flex w-full items-center justify-center gap-2 rounded-lg border border-dashed border-[#d9cabc] py-3 text-xs font-medium text-[#80583c]"><Plus size={14}/> Add text layer</button></section>}

          {panel === "uploads" && <section className="p-4"><p className="mb-3 text-[10px] font-semibold uppercase tracking-[.18em] text-[#a1968c]">Your photos</p><label className="flex cursor-pointer flex-col items-center rounded-xl border border-dashed border-[#d9cabc] bg-[#fcfaf7] px-4 py-7 text-center hover:bg-[#f7f1e9]"><Upload size={20} className="mb-2 text-[#9b795d]"/><span className="text-xs font-medium text-[#6e5948]">Choose photos</span><span className="mt-1 text-[10px] text-[#a1968c]">JPG, PNG, WebP · max 20 MB</span><input type="file" accept="image/jpeg,image/png,image/webp,image/avif" multiple className="sr-only" onChange={() => alert("Photo upload will be connected to your private Everly storage after account sign-in is enabled.")}/></label><p className="mt-3 text-[10px] leading-5 text-[#a1968c]">Your photos will be stored privately in your Everly account. Upload is not enabled until sign-in is connected.</p></section>}
        </aside>

        <section className="order-1 flex min-h-[680px] flex-col bg-[#eae6e0] lg:order-2">
          <div className="flex h-12 items-center justify-between border-b border-[#ddd6ce] bg-[#f6f3ef] px-4">
            <div className="flex items-center gap-2 text-[11px] text-[#80766d]"><span className="font-medium text-[#554a40]">{page.title}</span><ChevronRight size={13}/><span>{document.title}</span></div>
            <div className="flex items-center gap-2"><button onClick={() => setZoom((v) => Math.max(30, v - 5))} className="grid size-7 place-items-center rounded hover:bg-white" aria-label="Zoom out"><Minus size={13}/></button><span className="w-9 text-center text-[10px] tabular-nums text-[#82776d]">{zoom}%</span><button onClick={() => setZoom((v) => Math.min(85, v + 5))} className="grid size-7 place-items-center rounded hover:bg-white" aria-label="Zoom in"><Plus size={13}/></button></div>
          </div>
          <div className="flex flex-1 items-start justify-center overflow-auto p-5 md:p-9">
            <div className="relative shrink-0 shadow-[0_20px_60px_rgba(55,42,31,.18)]" style={{ width: `min(calc(100vw - 36px), ${1080 * zoom / 100}px)`, aspectRatio: "1080 / 1350", background: page.background.color }}>
              <div className="absolute inset-[3%] border border-[#b28a5d]/50 pointer-events-none"/>
              <div className="absolute inset-[3.8%] border border-[#b28a5d]/20 pointer-events-none"/>
              <div className="absolute inset-x-[8%] top-[8%] text-center font-serif text-[clamp(8px,1vw,12px)] uppercase tracking-[.22em] text-[#80613f]">Together with our families</div>
              <div className="absolute inset-x-[8%] top-[17%] text-center font-serif text-[clamp(24px,4.4vw,56px)] italic text-[#a87954]">Wedding Celebration</div>
              {visibleElements.map((element) => {
                const frame = element.frame;
                const isSelected = selectedId === element.id;
                return <button key={element.id} onClick={() => setSelectedId(element.id)} className={`absolute flex items-center justify-center overflow-visible whitespace-pre-wrap px-1 text-center leading-tight ${isSelected ? "outline outline-1 outline-[#98704d] outline-offset-2" : "hover:outline hover:outline-1 hover:outline-[#c6a17f]"}`} style={{ left: `${frame.x / page.width * 100}%`, top: `${frame.y / page.height * 100}%`, width: `${frame.width / page.width * 100}%`, height: `${frame.height / page.height * 100}%`, transform: `rotate(${frame.rotation}deg)`, opacity: element.opacity, color: element.type === "text" ? element.color : undefined, fontFamily: element.type === "text" ? element.fontFamily : undefined, fontSize: element.type === "text" ? `clamp(9px, ${element.fontSize / 1080 * 100}vw, ${element.fontSize * zoom / 100}px)` : undefined, fontWeight: element.type === "text" ? element.fontWeight : undefined, textAlign: element.type === "text" ? element.textAlign : undefined, letterSpacing: element.type === "text" ? element.letterSpacing : undefined }}>
                  {element.type === "text" ? element.content : element.type === "shape" ? "" : <span className="rounded bg-black/5 px-2 py-1 text-xs">Photo placeholder</span>}
                </button>;
              })}
              <div className="absolute inset-x-[10%] bottom-[8%] text-center font-serif text-[clamp(7px,1vw,11px)] uppercase tracking-[.2em] text-[#80613f]">{document.details.venueAddress || "Karachi · Pakistan"}</div>
            </div>
          </div>
          <div className="flex min-h-16 items-center justify-between gap-3 border-t border-[#ddd6ce] bg-[#f6f3ef] px-4 py-2">
            <div className="flex items-center gap-2 overflow-x-auto">{document.pages.map((item, index) => <button key={item.id} onClick={() => { setPageId(item.id); setSelectedId(item.elements[0]?.id ?? null); }} className={`flex shrink-0 items-center gap-2 rounded-lg border px-3 py-2 text-[10px] ${item.id === pageId ? "border-[#b38c68] bg-white text-[#80583c]" : "border-transparent text-[#8d8379] hover:bg-white/70"}`}><span className="font-serif text-sm">{String(index + 1).padStart(2, "0")}</span>{item.title}</button>)}</div>
            <button onClick={addPage} className="flex shrink-0 items-center gap-1.5 rounded-full border border-[#d9cabc] bg-white px-3 py-2 text-[10px] font-medium text-[#80583c]"><FilePlus2 size={13}/> Add page</button>
          </div>
        </section>

        <aside className="order-3 border-t border-[#e5ded5] bg-[#fffdfa] lg:border-l lg:border-t-0">
          <div className="flex h-12 items-center justify-between border-b border-[#eee7df] px-4"><p className="text-[10px] font-semibold uppercase tracking-[.18em] text-[#9b9085]">Properties</p>{selected && <button onClick={removeSelected} className="grid size-7 place-items-center rounded-md text-[#9d7662] hover:bg-[#f8efea]" title="Delete layer"><X size={15}/></button>}</div>
          {textElement ? <div className="space-y-5 p-4">
            <div><label className="mb-2 block text-[11px] text-[#81766c]">Text content</label><textarea value={textElement.content} onChange={(e) => updateElement(textElement.id, { content: e.target.value })} rows={4} className="studio-input resize-y"/></div>
            <div><label className="mb-2 block text-[11px] text-[#81766c]">Font family</label><select value={textElement.fontFamily} onChange={(e) => updateElement(textElement.id, { fontFamily: e.target.value })} className="studio-input"><option>Cormorant Garamond</option><option>Playfair Display</option><option>Georgia</option><option>Arial</option><option>Times New Roman</option></select></div>
            <div><div className="mb-2 flex justify-between"><label className="text-[11px] text-[#81766c]">Font size</label><span className="text-[10px] text-[#9b9085]">{textElement.fontSize}px</span></div><input type="range" min="8" max="150" value={textElement.fontSize} onChange={(e) => updateElement(textElement.id, { fontSize: Number(e.target.value) })} className="w-full accent-[#80583c]"/></div>
            <div><label className="mb-2 block text-[11px] text-[#81766c]">Text color</label><div className="flex flex-wrap gap-2">{INK_COLORS.map((color) => <button key={color} onClick={() => updateElement(textElement.id, { color })} className={`size-7 rounded-full border border-black/10 ${textElement.color === color ? "ring-2 ring-[#80583c] ring-offset-2" : ""}`} style={{ background: color }} aria-label={`Text color ${color}`}/>)}</div></div>
            <div><label className="mb-2 block text-[11px] text-[#81766c]">Alignment</label><div className="grid grid-cols-3 gap-1">{(["left","center","right"] as const).map((value) => <button key={value} onClick={() => updateElement(textElement.id, { textAlign: value })} className={`rounded-lg border py-2 text-[10px] capitalize ${textElement.textAlign === value ? "border-[#b38c68] bg-[#f7f0e9] text-[#80583c]" : "border-[#eee7df] text-[#80766d]"}`}>{value}</button>)}</div></div>
            <div><div className="mb-2 flex justify-between"><label className="text-[11px] text-[#81766c]">Letter spacing</label><span className="text-[10px] text-[#9b9085]">{textElement.letterSpacing}px</span></div><input type="range" min="-5" max="20" value={textElement.letterSpacing} onChange={(e) => updateElement(textElement.id, { letterSpacing: Number(e.target.value) })} className="w-full accent-[#80583c]"/></div>
          </div> : selected ? <div className="p-5 text-xs text-[#8a8077]">Select a text layer to edit its typography.</div> : <div className="p-5 text-center"><div className="mx-auto mb-3 grid size-10 place-items-center rounded-full bg-[#f4eee7] text-[#98704d]"><Type size={18}/></div><p className="text-xs font-medium text-[#65594e]">Nothing selected</p><p className="mt-1 text-[10px] leading-5 text-[#a1968c]">Select an element on the invitation or add a text layer to begin editing.</p><button onClick={addText} className="mt-4 inline-flex items-center gap-2 rounded-full bg-[#80583c] px-4 py-2.5 text-[11px] font-semibold text-white"><Plus size={13}/> Add text</button></div>}
          <div className="border-t border-[#eee7df] p-4"><button onClick={downloadJson} className="flex w-full items-center justify-center gap-2 rounded-lg border border-[#e7ddd2] py-2.5 text-xs font-medium text-[#76685d] hover:bg-[#faf7f3]"><Download size={14}/> Export editable JSON</button><p className="mt-2 text-center text-[9px] leading-4 text-[#a1968c]">Exports your structured draft data. Print, PDF and image exports are not connected yet.</p></div>
        </aside>
      </div>

      {showPreview && <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1d1713]/70 p-4" onClick={() => setShowPreview(false)}><div className="relative max-h-[92vh] w-full max-w-[540px] overflow-auto rounded-2xl bg-[#fffdfa] p-5 shadow-2xl" onClick={(e) => e.stopPropagation()}><button onClick={() => setShowPreview(false)} className="absolute right-4 top-4 grid size-8 place-items-center rounded-full bg-[#f3eee8]"><X size={16}/></button><div className="mx-auto mb-4 aspect-[4/5] w-full max-w-[390px] border border-[#d9c6ad] p-7 text-center" style={{ background: page.background.color }}><div className="flex h-full flex-col items-center justify-center border border-[#b28a5d]/50 px-4"><p className="text-[9px] uppercase tracking-[.2em] text-[#80613f]">Together with our families</p><p className="mt-10 font-serif text-3xl italic text-[#a87954]">Wedding Celebration</p>{visibleElements.filter((item) => item.type === "text").map((item) => item.type === "text" && <p key={item.id} className="mt-5 whitespace-pre-wrap font-serif text-2xl" style={{ color: item.color, fontSize: `min(7vw, ${item.fontSize / 2}px)` }}>{item.content}</p>)}<p className="mt-auto text-[9px] uppercase tracking-[.2em] text-[#80613f]">{document.details.venueAddress}</p></div></div><p className="text-center font-serif text-xl">{document.title}</p><p className="mt-1 text-center text-xs text-[#8a8077]">Preview only · Publish and guest sharing will be enabled in a later phase.</p></div></div>}
    </main>
  );
}
