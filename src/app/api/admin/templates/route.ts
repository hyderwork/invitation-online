import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { TemplateImportRequestSchema } from "@/lib/templates/import-schema";
import type { Json } from "@/lib/supabase/database.types";

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }
  if (user.app_metadata?.role !== "admin") {
    return NextResponse.json({ error: "Administrator access is required." }, { status: 403 });
  }

  const body: unknown = await request.json().catch(() => null);
  const parsed = TemplateImportRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({
      error: "The template package did not pass validation.",
      issues: parsed.error.flatten(),
    }, { status: 400 });
  }

  const input = parsed.data;
  const { data, error } = await supabase.from("templates").insert({
    name: input.name,
    slug: input.slug,
    category: input.category,
    description: input.description,
    thumbnail_url: input.thumbnailUrl,
    preview_images: input.thumbnailUrl ? [input.thumbnailUrl] : [],
    design_config: JSON.parse(JSON.stringify(input.designConfig)) as NonNullable<Json>,
    is_premium: input.isPremium,
    is_published: input.publish,
    sort_order: 0,
  }).select("id,slug,name,is_published").single();

  if (error) {
    if (error.code === "23505") {
      return NextResponse.json({ error: "This template slug is already in use. Choose a different name or slug." }, { status: 409 });
    }
    return NextResponse.json({ error: "The template could not be saved. Check the database permissions and try again." }, { status: 500 });
  }

  return NextResponse.json({ template: data }, { status: 201 });
}
