import Link from "next/link";
import { ArrowLeft } from "lucide-react";
export default function NotFound(){return <main className="grid min-h-screen place-items-center px-6 text-center"><div><p className="eyebrow mb-4">404 · Page not found</p><h1 className="display-title text-5xl">This page is not here.</h1><p className="mt-4 text-sm text-stone-500">The page may have moved, or the link may be incorrect.</p><Link href="/" className="mt-8 inline-flex items-center gap-2 rounded-full bg-stone-800 px-6 py-3 text-sm text-white"><ArrowLeft size={15}/> Back home</Link></div></main>;}
