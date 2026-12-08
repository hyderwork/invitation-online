import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { InvitationDocumentSchema } from "@/lib/editor/schema";
import type { Json } from "@/lib/supabase/database.types";

export async function GET() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });

  const { data, error } = await supabase.from("invitations")
    .select("id,title,status,updated_at,slug")
    .eq("owner_id", user.id)
    .order("updated_at", { ascending: false });
  if (error) return NextResponse.json({ error: "Could not load invitations." }, { status: 500 });
  return NextResponse.json({ invitations: data });
}

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });

  const body: unknown = await request.json().catch(() => null);
  const parsed = InvitationDocumentSchema.safeParse(
    body && typeof body === "object" && "document" in body ? (body as { document: unknown }).document : null,
  );
  if (!parsed.success) return NextResponse.json({ error: "The invitation document is invalid.", issues: parsed.error.flatten() }, { status: 400 });

  const document = parsed.data;
  const { data, error } = await supabase.from("invitations").insert({
    owner_id: user.id,
    template_id: /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(document.templateId) ? document.templateId : null,
    title: document.title,
    locale: document.locale,
    direction: document.direction,
    status: "draft",
    document_version: document.version,
    document: JSON.parse(JSON.stringify({ ...document, ownerId: user.id })) as NonNullable<Json>,
  }).select("id").single();

  if (error) return NextResponse.json({ error: "Could not save this invitation." }, { status: 500 });
  return NextResponse.json({ id: data.id }, { status: 201 });
}
