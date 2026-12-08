"use client";
import JSZip from "jszip";
import { useState } from "react";
import { CheckCircle2, FileArchive, FileUp, LoaderCircle, PackageCheck, ShieldCheck } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { InvitationPageSchema, type InvitationPage } from "@/lib/editor/schema";
import { TemplateCategorySchema } from "@/lib/templates/import-schema";

type Asset = {url:string;filename:string;role:"artwork"|"font"|"source"|"supporting"};
type TemplateRow = {id:string;slug:string;name:string;category:string;description:string;thumbnail_url:string|null;is_premium:boolean;is_published:boolean;created_at:string};
const categories=[["luxury-royal","Luxury / Royal"],["floral-romantic","Floral / Romantic"],["south-asian","South Asian"],["illustrated-artistic","Illustrated / Artistic"],["modern-editorial","Modern / Editorial"],["destination","Destination"]] as const;
const maxFile=30*1024*1024;
const imageExt=/\.(png|jpe?g|webp|avif|svg)$/i;
const sourceExt=/\.(pdf|psd|ai)$/i;
const slugify=(s:string)=>s.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"").slice(0,80);
const mimeTypes:Record<string,string>={png:"image/png",jpg:"image/jpeg",jpeg:"image/jpeg",webp:"image/webp",avif:"image/avif",svg:"image/svg+xml",pdf:"application/pdf",psd:"image/vnd.adobe.photoshop",ai:"application/postscript",zip:"application/zip",json:"application/json"};
const mime=(n:string)=>mimeTypes[n.split(".").pop()?.toLowerCase()||""]||"application/octet-stream";
const safeName=(n:string)=>n.split(/[\\/]/).pop()?.replace(/[^a-zA-Z0-9._-]/g,"-").slice(0,120)||"asset";

function sanitizeSvg(source:string){
 const doc=new DOMParser().parseFromString(source,"image/svg+xml");
 if(doc.querySelector("parsererror")||doc.documentElement.localName!=="svg")throw new Error("Invalid SVG file.");
 doc.querySelectorAll("script,foreignObject,iframe,object,embed,audio,video").forEach(n=>n.remove());
 doc.querySelectorAll("*").forEach(el=>[...el.attributes].forEach(a=>{
  const k=a.name.toLowerCase(),v=a.value.trim().toLowerCase();
  if(k.startsWith("on"))el.removeAttribute(a.name);
  if((k==="href"||k.endsWith(":href"))&&(v.startsWith("javascript:")||v.startsWith("http:")||v.startsWith("https:")))el.removeAttribute(a.name);
  if(k==="style"&&(v.includes("expression(")||v.includes("@import")||v.includes("javascript:")))el.removeAttribute(a.name);
 }));
 const root=doc.documentElement;if(!root.hasAttribute("xmlns"))root.setAttribute("xmlns","http://www.w3.org/2000/svg");
 const vb=(root.getAttribute("viewBox")||"").split(/[\s,]+/).map(Number);
 const width=Number.parseFloat(root.getAttribute("width")||"")||(vb.length===4?vb[2]:1080);
 const height=Number.parseFloat(root.getAttribute("height")||"")||(vb.length===4?vb[3]:1350);
 const textLayers=[...root.querySelectorAll("text")].map((node,i)=>{
  const fs=Number.parseFloat(node.getAttribute("font-size")||"32"),x=Number.parseFloat(node.getAttribute("x")||"540"),y=Number.parseFloat(node.getAttribute("y")||String(height*.65)),fill=node.getAttribute("fill")||"#4b3828";
  const text=(node.textContent||"").trim();if(!text)return null;
  return {id:i===0?"couple-names":i===1?"date-line":"svg-text-"+i,name:"SVG text "+(i+1),type:"text" as const,content:text,fontFamily:node.getAttribute("font-family")||"Cormorant Garamond",fontSize:Math.max(8,Math.min(fs,300)),fontWeight:500,color:/^#[0-9a-f]{3,8}$/i.test(fill)?fill:"#4b3828",textAlign:node.getAttribute("text-anchor")==="start"?"left" as const:node.getAttribute("text-anchor")==="end"?"right" as const:"center" as const,lineHeight:1.2,letterSpacing:0,frame:{x:Math.max(0,x-width*.4),y:Math.max(0,y-fs),width:width*.8,height:fs*2,rotation:0},locked:false,visible:true,opacity:1};
 }).filter((x):x is NonNullable<typeof x>=>Boolean(x));
 root.querySelectorAll("text").forEach(n=>n.remove());
 return {svg:new XMLSerializer().serializeToString(doc),width:Math.min(10000,Math.max(1,width)),height:Math.min(10000,Math.max(1,height)),textLayers};
}
async function svgToPng(source:string,width:number,height:number,filename:string){
 const scale=Math.min(1,3000/Math.max(width,height)),canvas=document.createElement("canvas");
 canvas.width=Math.max(1,Math.round(width*scale));canvas.height=Math.max(1,Math.round(height*scale));
 const context=canvas.getContext("2d");if(!context)throw new Error("Your browser could not prepare the SVG preview.");
 const objectUrl=URL.createObjectURL(new Blob([source],{type:"image/svg+xml"}));
 try{
  const image=new Image();image.src=objectUrl;await image.decode();context.drawImage(image,0,0,canvas.width,canvas.height);
  const blob=await new Promise<Blob>((resolve,reject)=>canvas.toBlob(result=>result?resolve(result):reject(new Error("SVG preview conversion failed.")),"image/png"));
  return new File([blob],filename.replace(/\.svg$/i,".png"),{type:"image/png"});
 }finally{URL.revokeObjectURL(objectUrl);}
}
function overlayText(id:string,label:string,content:string,y:number,size:number){
 return {id,name:label,type:"text" as const,content,fontFamily:"Cormorant Garamond",fontSize:size,fontWeight:500,color:"#4b3828",textAlign:"center" as const,lineHeight:1.2,letterSpacing:0,frame:{x:100,y,width:880,height:size*2,rotation:0},locked:false,visible:true,opacity:1};
}
function artworkPage(url:string):InvitationPage{
 return InvitationPageSchema.parse({id:"cover",title:"Invitation",width:1080,height:1350,background:{color:"#fff9f0"},elements:[
  {id:"imported-artwork",name:"Original artwork",type:"image",src:url,alt:"Imported wedding invitation artwork",fit:"contain",crop:{x:.5,y:.5,zoom:1},adjustments:{brightness:1,contrast:1,saturation:1},frame:{x:0,y:0,width:1080,height:1350,rotation:0},locked:true,visible:true,opacity:1},
  overlayText("couple-names","Couple names","Partner One & Partner Two",820,62),
  overlayText("date-line","Date and venue","YOUR WEDDING DATE · YOUR VENUE",930,24)
 ]});
}
export function TemplateImporter({initialTemplates}:{initialTemplates:TemplateRow[]}){
 const [templates,setTemplates]=useState(initialTemplates),[file,setFile]=useState<File|null>(null),[preview,setPreview]=useState<File|null>(null);
 const [name,setName]=useState(""),[slug,setSlug]=useState(""),[slugEdited,setSlugEdited]=useState(false),[category,setCategory]=useState<(typeof categories)[number][0]>("south-asian"),[description,setDescription]=useState("");
 const [premium,setPremium]=useState(false),[publish,setPublish]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState(""),[message,setMessage]=useState("");
 const sourceOnly=Boolean(file&&sourceExt.test(file.name));
 async function upload(supabase:ReturnType<typeof createClient>,asset:File,templateSlug:string,role:Asset["role"]):Promise<Asset>{
  if(asset.size>maxFile)throw new Error(asset.name+" exceeds the 30 MB limit.");
  const path=templateSlug+"/"+crypto.randomUUID()+"-"+safeName(asset.name),type=asset.type||mime(asset.name);
  const {error}=await supabase.storage.from("everly-template-assets").upload(path,asset,{contentType:type,upsert:false,cacheControl:"31536000"});
  if(error)throw new Error("Upload failed for "+asset.name+": "+error.message);
  return {url:supabase.storage.from("everly-template-assets").getPublicUrl(path).data.publicUrl,filename:asset.name,role};
 }
 async function importSvg(input:File,supabase:ReturnType<typeof createClient>,s:string){
  const clean=sanitizeSvg(await input.text()),png=await svgToPng(clean.svg,clean.width,clean.height,input.name),asset=await upload(supabase,png,s,"artwork");
  const page=InvitationPageSchema.parse({id:"cover",title:"Invitation",width:clean.width,height:clean.height,background:{color:"#fff9f0"},elements:[
   {id:"svg-artwork",name:"Vector artwork",type:"image",src:asset.url,alt:"Imported vector artwork",fit:"contain",crop:{x:.5,y:.5,zoom:1},adjustments:{brightness:1,contrast:1,saturation:1},frame:{x:0,y:0,width:clean.width,height:clean.height,rotation:0},locked:true,visible:true,opacity:1},
   ...clean.textLayers
  ]});
  return {format:"svg" as const,pages:[page],assets:[asset],thumbnailUrl:asset.url};
 }
 async function importZip(input:File,supabase:ReturnType<typeof createClient>,s:string){
  if(input.size>20*1024*1024)throw new Error("ZIP packages must be 20 MB or smaller.");
  const zip=await JSZip.loadAsync(input,{checkCRC32:true}),mf=zip.file("manifest.json")||zip.file("template.json");
  if(!mf)throw new Error("ZIP needs manifest.json or template.json at its root.");
  const raw:unknown=JSON.parse(await mf.async("text"));
  if(!raw||typeof raw!=="object")throw new Error("Invalid template manifest.");
  const manifest=raw as Record<string,unknown>;
  if(manifest.version!==1||!Array.isArray(manifest.pages)||manifest.pages.length<1||manifest.pages.length>30)throw new Error("Manifest version must be 1 and include 1–30 pages.");
  const entries=Object.values(zip.files).filter(e=>!e.dir&&imageExt.test(e.name));
  if(entries.length>80)throw new Error("A ZIP can contain at most 80 image assets.");
  const assets:Asset[]=[],urls=new Map<string,string>();let total=0,declaredTotal=0;
  for(const entry of entries){
   const path=entry.name.replace(/\\/g,"/").replace(/^\.\/+/,"");
   if(path.split("/").includes("..")||path.startsWith("__MACOSX/"))continue;
   const declared=(entry as unknown as {_data?:{uncompressedSize?:number}})._data?.uncompressedSize||0;declaredTotal+=declared;
   if(declared>maxFile||declaredTotal>60*1024*1024)throw new Error("ZIP declared uncompressed asset sizes exceed the allowed limit.");
   const blob=await entry.async("blob");total+=blob.size;
   if(blob.size>maxFile||total>60*1024*1024)throw new Error("Uncompressed package assets exceed the allowed size.");
   let asset=new File([blob],safeName(path),{type:mime(path)});
   if(/\.svg$/i.test(path)){const clean=sanitizeSvg(await asset.text());asset=await svgToPng(clean.svg,clean.width,clean.height,path);}
   const saved=await upload(supabase,asset,s,"supporting");assets.push(saved);urls.set(path,saved.url);urls.set(path.replace(/^assets\//,""),saved.url);
  }
  const pages=await Promise.all(manifest.pages.map(async value=>{
   if(!value||typeof value!=="object")throw new Error("Each manifest page must be an object.");
   const page=JSON.parse(JSON.stringify(value)) as Record<string,unknown>;
   if(Array.isArray(page.elements))page.elements=page.elements.map(value=>{
    if(!value||typeof value!=="object")return value;
    const el=value as Record<string,unknown>;
    if(el.type==="image"&&typeof el.src==="string"&&!/^https?:\/\//i.test(el.src)){
     const key=el.src.replace(/\\/g,"/").replace(/^\.\/+/,"").replace(/^\/+/,""),url=urls.get(key);
     if(!url)throw new Error("Package image not found: "+key);el.src=url;
    }
    return el;
   });
   return InvitationPageSchema.parse(page);
  }));
  const thumb=assets.find(a=>/\.(png|jpe?g|webp|avif|svg)$/i.test(a.filename))?.url||null;
  return {format:"zip" as const,pages,assets,thumbnailUrl:thumb};
 }
 async function importRaster(input:File,supabase:ReturnType<typeof createClient>,s:string,previewFile?:File|null){
  const image=previewFile||input;if(!/^image\/(png|jpeg|webp|avif)$/i.test(image.type||mime(image.name)))throw new Error("Preview must be PNG, JPG, WebP or AVIF.");
  const saved=await upload(supabase,image,s,"artwork");
  return {format:previewFile&&previewFile!==input?"source-with-preview" as const:"raster" as const,pages:[artworkPage(saved.url)],assets:[saved],thumbnailUrl:saved.url};
 }
 async function submit(e:React.FormEvent<HTMLFormElement>){
  e.preventDefault();setError("");setMessage("");
  if(!file)return setError("Choose a design file first.");
  if(file.size>maxFile)return setError("Selected file exceeds 30 MB.");
  const finalSlug=slugify(slug||name);
  if(name.trim().length<2||!finalSlug)return setError("Enter a template name and valid slug.");
  if(sourceOnly&&!preview)return setError("PDF, PSD and AI need a separate exported preview image to create editable layers.");
  setBusy(true);
  try{
   const supabase=createClient();let imported:{format:"json"|"svg"|"zip"|"raster"|"source-with-preview";pages:InvitationPage[];assets:Asset[];thumbnailUrl:string|null};
   if(/\.zip$/i.test(file.name))imported=await importZip(file,supabase,finalSlug);
   else if(/\.json$/i.test(file.name)){
    const raw:unknown=JSON.parse(await file.text());
    if(!raw||typeof raw!=="object")throw new Error("JSON must contain a template object.");
    const obj=raw as Record<string,unknown>,rawPages=Array.isArray(obj.pages)?obj.pages:obj.document&&typeof obj.document==="object"&&"pages" in obj.document?(obj.document as {pages:unknown[]}).pages:null;
    if(!rawPages||rawPages.length<1||rawPages.length>30)throw new Error("JSON must include 1–30 editable pages.");
    imported={format:"json" as const,pages:rawPages.map(p=>InvitationPageSchema.parse(p)),assets:[],thumbnailUrl:typeof obj.thumbnailUrl==="string"&&/^https?:\/\//i.test(obj.thumbnailUrl)?obj.thumbnailUrl:null};
   }else if(/\.svg$/i.test(file.name))imported=await importSvg(file,supabase,finalSlug);
   else imported=await importRaster(file,supabase,finalSlug,sourceOnly?preview:null);
   const response=await fetch("/api/admin/templates",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({
    name:name.trim(),slug:finalSlug,category,description:description.trim(),isPremium:premium,publish,thumbnailUrl:imported.thumbnailUrl,
    designConfig:{version:1,format:imported.format,editable:true,pages:imported.pages,assets:imported.assets}
   })});
   const result=await response.json() as {error?:string;template?:TemplateRow};
   if(!response.ok||!result.template)throw new Error(result.error||"Template could not be saved.");
   setTemplates(current=>[{...result.template!,category,description,thumbnail_url:imported.thumbnailUrl,is_premium:premium,is_published:publish,created_at:new Date().toISOString()},...current]);
   setMessage(name.trim()+" imported successfully"+(publish?" and published.":" as a draft."));
   setFile(null);setPreview(null);setName("");setSlug("");setSlugEdited(false);setDescription("");setPremium(false);setPublish(false);
  }catch(err){setError(err instanceof Error?err.message:"Import failed. Check the file and try again.");}
  finally{setBusy(false);}
 }
 return <div className="grid items-start gap-8 xl:grid-cols-[minmax(0,1.1fr)_minmax(320px,.9fr)]">
  <form onSubmit={submit} className="rounded-2xl border border-[#e9e1d8] bg-[#fffdfa] p-5 shadow-[0_18px_55px_rgba(62,45,31,.045)] md:p-7">
   <div className="mb-6"><p className="mb-2 text-[10px] font-semibold uppercase tracking-[.2em] text-[#a87954]">Template library</p><h2 className="font-serif text-3xl">Import a design</h2><p className="mt-2 text-xs leading-5 text-[#8a8077]">Add editable wedding invitations from source artwork or a structured package.</p></div>
   <label className="mb-2 block text-xs font-semibold">Design file</label>
   <label className="flex min-h-36 cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-[#d8c6b5] bg-[#fcfaf7] px-4 py-6 text-center hover:bg-[#f8f1e9]">
    <FileUp size={25} className="mb-2 text-[#9b795d]"/><span className="text-sm font-semibold">{file?file.name:"Choose a design or package"}</span><span className="mt-1 text-[11px] text-[#94877b]">ZIP, JSON, SVG, PNG, JPG, WebP, AVIF, PDF, PSD, AI · max 30 MB</span>
    <input type="file" accept=".zip,.json,.svg,.png,.jpg,.jpeg,.webp,.avif,.pdf,.psd,.ai" className="sr-only" onChange={e=>{setFile(e.target.files?.[0]||null);setPreview(null);setError("");}}/>
   </label>
   {sourceOnly&&<div className="mt-4 rounded-xl border border-[#ead8c5] bg-[#fbf4eb] p-4"><p className="text-xs font-semibold text-[#6b4d35]">Preview required for source artwork</p><p className="mt-1 text-[11px] leading-5 text-[#8a7461]">PDF, PSD and AI are used as source references in this browser session and are not stored. Export a page to PNG/JPG/WebP so Everly can create an editable canvas with overlay fields.</p><label className="mt-3 block cursor-pointer rounded-lg border border-[#e2d0bd] bg-white px-3 py-3 text-xs text-[#6b4d35]">{preview?preview.name:"Choose exported preview image"}<input type="file" accept=".png,.jpg,.jpeg,.webp,.avif" className="sr-only" onChange={e=>setPreview(e.target.files?.[0]||null)}/></label></div>}
   <div className="mt-6 grid gap-4 sm:grid-cols-2">
    <div><label className="mb-2 block text-xs font-semibold" htmlFor="imp-name">Template name</label><input id="imp-name" required minLength={2} maxLength={120} value={name} onChange={e=>{setName(e.target.value);if(!slugEdited)setSlug(slugify(e.target.value));}} className="studio-input" placeholder="The Royal Mehndi"/></div>
    <div><label className="mb-2 block text-xs font-semibold" htmlFor="imp-slug">URL slug</label><input id="imp-slug" required value={slug} onChange={e=>{setSlugEdited(true);setSlug(slugify(e.target.value));}} className="studio-input" placeholder="the-royal-mehndi"/></div>
    <div><label className="mb-2 block text-xs font-semibold" htmlFor="imp-category">Category</label><select id="imp-category" value={category} onChange={e=>{const v=TemplateCategorySchema.safeParse(e.target.value);if(v.success)setCategory(v.data);}} className="studio-input">{categories.map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></div>
    <div className="flex items-end gap-4 pb-2"><label className="flex items-center gap-2 text-xs"><input type="checkbox" checked={premium} onChange={e=>setPremium(e.target.checked)} className="accent-[#80583c]"/> Premium</label><label className="flex items-center gap-2 text-xs"><input type="checkbox" checked={publish} onChange={e=>setPublish(e.target.checked)} className="accent-[#80583c]"/> Publish now</label></div>
    <div className="sm:col-span-2"><label className="mb-2 block text-xs font-semibold" htmlFor="imp-description">Description</label><textarea id="imp-description" rows={3} maxLength={2000} value={description} onChange={e=>setDescription(e.target.value)} className="studio-input resize-y" placeholder="Describe the palette, art direction and occasion..."/></div>
   </div>
   {error&&<p role="alert" className="mt-5 rounded-lg bg-[#f9e9e5] px-4 py-3 text-xs leading-5 text-[#9b493c]">{error}</p>}
   {message&&<p role="status" className="mt-5 flex items-start gap-2 rounded-lg bg-[#edf4eb] px-4 py-3 text-xs leading-5 text-[#4e704b]"><CheckCircle2 size={15}/>{message}</p>}
   <button disabled={busy||!file} className="mt-6 flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#80583c] px-5 text-xs font-semibold text-white hover:bg-[#68452f] disabled:opacity-50">{busy?<><LoaderCircle size={16} className="animate-spin"/>Importing and validating…</>:<><PackageCheck size={16}/>Import template</>}</button>
   <p className="mt-3 text-center text-[10px] leading-5 text-[#a1968c]">Administrator-only. Supported layers are validated before the template is saved.</p>
  </form>
  <aside className="space-y-5">
   <section className="rounded-2xl border border-[#e9e1d8] bg-[#fffdfa] p-5 md:p-6"><h3 className="font-serif text-2xl">ZIP package structure</h3><pre className="mt-4 overflow-x-auto rounded-xl bg-[#29231f] p-4 text-[10px] leading-5 text-[#f4e8d9]">{"wedding-template.zip\n├── manifest.json\n├── preview.webp\n└── assets/\n    ├── floral-frame.svg\n    ├── paper-texture.webp\n    └── arch.png"}</pre><p className="mt-3 text-[11px] leading-5 text-[#81766c]">Manifest pages use Everly&apos;s editor JSON schema. Image elements can reference files inside assets/ by relative path; Everly uploads and resolves them during import.</p><div className="mt-4 flex items-start gap-2 text-[11px] leading-5 text-[#81766c]"><ShieldCheck size={15} className="mt-0.5 shrink-0 text-[#80583c]"/>SVG script and unsafe event attributes are removed before storage. ZIPs are size-checked and limited to 80 image assets.</div></section>
   <section className="rounded-2xl border border-[#e9e1d8] bg-[#fffdfa] p-5 md:p-6"><p className="text-[10px] font-semibold uppercase tracking-[.18em] text-[#a1968c]">Library inventory</p><h3 className="mt-1 font-serif text-2xl">{templates.length} templates</h3>{templates.length?<div className="mt-4 space-y-3">{templates.map(t=><div key={t.id} className="flex items-center gap-3 border-t border-[#f0e9e1] pt-3"><div className="grid size-12 shrink-0 place-items-center overflow-hidden rounded-lg bg-[#f3eae0] text-[#80583c]">{t.thumbnail_url?<div className="size-full bg-cover bg-center" style={{backgroundImage:"url("+JSON.stringify(t.thumbnail_url)+")"}}/>:<FileArchive size={18}/>}</div><div className="min-w-0 flex-1"><p className="truncate text-xs font-semibold">{t.name}</p><p className="mt-1 text-[10px] text-[#94877b]">{t.category.replaceAll("-"," ")} · {t.is_premium?"Premium":"Free"}</p></div><span className="shrink-0 rounded-full bg-[#f3eee8] px-2 py-1 text-[9px]">{t.is_published?"Published":"Draft"}</span></div>)}</div>:<p className="py-7 text-center text-xs text-[#94877b]">Imported templates will appear here.</p>}</section>
   <section className="rounded-2xl border border-[#e9e1d8] bg-[#f6f0e8] p-5"><p className="text-xs font-semibold text-[#684d37]">What becomes editable?</p><p className="mt-2 text-[11px] leading-5 text-[#887665]">JSON and ZIP keep supported text, image and shape layers. SVG text is extracted as editable text while the remaining vector artwork is rasterized into a high-resolution background image. Raster, PDF, PSD and AI previews use an artwork layer with editable couple-name and date overlays; flattened source layers cannot be recovered automatically.</p></section>
  </aside>
 </div>;
}
