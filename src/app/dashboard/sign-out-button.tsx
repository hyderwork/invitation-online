"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LogOut, LoaderCircle } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export function SignOutButton() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  async function signOut() {
    setLoading(true);
    const supabase = createClient();
    await supabase.auth.signOut();
    router.replace("/");
    router.refresh();
  }
  return <button onClick={signOut} disabled={loading} className="inline-flex items-center gap-2 rounded-full border border-[#e7ddd2] px-4 py-2.5 text-xs font-medium text-[#76685d] hover:bg-[#faf7f3] disabled:opacity-50">{loading ? <LoaderCircle size={14} className="animate-spin"/> : <LogOut size={14}/>}Sign out</button>;
}
