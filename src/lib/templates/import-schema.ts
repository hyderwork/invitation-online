import { z } from "zod";
import { InvitationPageSchema } from "@/lib/editor/schema";

export const TemplateCategorySchema = z.enum([
  "luxury-royal",
  "floral-romantic",
  "south-asian",
  "illustrated-artistic",
  "modern-editorial",
  "destination",
]);

export const TemplatePackageSchema = z.object({
  version: z.literal(1),
  name: z.string().trim().min(2).max(120),
  slug: z.string().trim().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(80),
  category: TemplateCategorySchema,
  description: z.string().max(2000).default(""),
  pages: z.array(z.unknown()).min(1).max(30),
});

export const TemplateImportRequestSchema = z.object({
  name: z.string().trim().min(2).max(120),
  slug: z.string().trim().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(80),
  category: TemplateCategorySchema,
  description: z.string().max(2000).default(""),
  isPremium: z.boolean().default(false),
  publish: z.boolean().default(false),
  thumbnailUrl: z.string().url().nullable().default(null),
  designConfig: z.object({
    version: z.literal(1),
    format: z.enum(["json", "svg", "zip", "raster", "source-with-preview"]),
    editable: z.literal(true),
    pages: z.array(InvitationPageSchema).min(1).max(30),
    assets: z.array(z.object({
      url: z.string().url(),
      filename: z.string().max(255),
      role: z.enum(["artwork", "font", "source", "supporting"]),
    })).default([]),
  }),
});

export type TemplateImportRequest = z.infer<typeof TemplateImportRequestSchema>;
export type TemplatePackage = z.infer<typeof TemplatePackageSchema>;
