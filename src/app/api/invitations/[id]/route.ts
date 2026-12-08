import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { InvitationDocumentSchema } from "@/lib/editor/schema";
import type { Json } from "@/lib/supabase/database.types";

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(request: NextRequest, context: RouteContext) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });

  const { id } = await context.params;
  const body: unknown = await request.json().catch(() => null);
  const parsed = InvitationDocumentSchema.safeParse(
    body && typeof body === "object" && "document" in body ? (body as { document: unknown }).document : null,
  );
  if (!parsed.success) return NextResponse.json({ error: "The invitation document is invalid.", issues: parsed.error.flatten() }, { status: 400 });

  const document = parsed.data;
  const { data, error } = await supabase.from("invitations").update({
    title: document.title,
    locale: document.locale,
    direction: document.direction,
    document_version: document.version,
    document: JSON.parse(JSON.stringify({ ...document, ownerId: user.id })) as NonNullable<Json>,
  }).eq("id", id).eq("owner_id", user.id).select("id").maybeSingle();

  if (error) return NextResponse.json({ error: "Could not update this invitation." }, { status: 500 });
  if (!data) return NextResponse.json({ error: "Invitation not found." }, { status: 404 });
  return NextResponse.json({ id: data.id });
}
