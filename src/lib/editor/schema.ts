import { z } from "zod";

/**
 * Everly's editor document is stored as structured JSON, never as a flattened
 * preview image. Keep this schema versioned so future editor releases can
 * migrate saved invitations safely.
 */

export const EDITOR_DOCUMENT_VERSION = 1 as const;

export const EditorColorSchema = z.string().regex(/^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/);

export const EditorFrameSchema = z.object({
  x: z.number().finite(),
  y: z.number().finite(),
  width: z.number().positive(),
  height: z.number().positive(),
  rotation: z.number().finite().default(0),
});

const EditorElementBase = z.object({
  id: z.string().min(1).max(100),
  name: z.string().max(120).default(""),
  locked: z.boolean().default(false),
  visible: z.boolean().default(true),
  opacity: z.number().min(0).max(1).default(1),
  frame: EditorFrameSchema,
});

export const TextElementSchema = EditorElementBase.extend({
  type: z.literal("text"),
  content: z.string().max(5000),
  fontFamily: z.string().min(1).max(120),
  fontSize: z.number().min(6).max(300),
  fontWeight: z.number().int().min(100).max(900).default(400),
  color: EditorColorSchema,
  textAlign: z.enum(["left", "center", "right", "justify"]).default("center"),
  lineHeight: z.number().min(0.5).max(4).default(1.2),
  letterSpacing: z.number().min(-10).max(50).default(0),
});

export const ImageElementSchema = EditorElementBase.extend({
  type: z.literal("image"),
  assetId: z.string().min(1).max(160).optional(),
  src: z.string().url().optional(),
  alt: z.string().max(300).default(""),
  fit: z.enum(["cover", "contain", "fill"]).default("cover"),
  crop: z.object({
    x: z.number().min(0).max(1).default(0.5),
    y: z.number().min(0).max(1).default(0.5),
    zoom: z.number().min(0.1).max(8).default(1),
  }).default({ x: 0.5, y: 0.5, zoom: 1 }),
  adjustments: z.object({
    brightness: z.number().min(0).max(2).default(1),
    contrast: z.number().min(0).max(2).default(1),
    saturation: z.number().min(0).max(2).default(1),
  }).default({ brightness: 1, contrast: 1, saturation: 1 }),
});

export const ShapeElementSchema = EditorElementBase.extend({
  type: z.literal("shape"),
  shape: z.enum(["rectangle", "ellipse", "line", "ornament"]),
  fill: EditorColorSchema.optional(),
  stroke: EditorColorSchema.optional(),
  strokeWidth: z.number().min(0).max(100).default(0),
  cornerRadius: z.number().min(0).max(500).default(0),
});

export const EditorElementSchema = z.discriminatedUnion("type", [
  TextElementSchema,
  ImageElementSchema,
  ShapeElementSchema,
]);

export const InvitationPageSchema = z.object({
  id: z.string().min(1).max(100),
  title: z.string().min(1).max(120),
  width: z.number().positive().max(10000),
  height: z.number().positive().max(10000),
  background: z.object({
    color: EditorColorSchema,
    assetId: z.string().min(1).max(160).optional(),
  }),
  elements: z.array(EditorElementSchema).max(500),
});

export const WeddingDetailsSchema = z.object({
  partnerOneName: z.string().max(120).default(""),
  partnerTwoName: z.string().max(120).default(""),
  hostLine: z.string().max(240).default(""),
  date: z.string().max(40).default(""),
  time: z.string().max(40).default(""),
  venueName: z.string().max(180).default(""),
  venueAddress: z.string().max(500).default(""),
  events: z.array(z.object({
    id: z.string().min(1).max(100),
    name: z.string().min(1).max(120),
    date: z.string().max(40).default(""),
    time: z.string().max(40).default(""),
    venue: z.string().max(180).default(""),
  })).max(30).default([]),
});

export const InvitationDocumentSchema = z.object({
  version: z.literal(EDITOR_DOCUMENT_VERSION),
  id: z.string().min(1).max(100),
  ownerId: z.string().uuid().optional(),
  title: z.string().min(1).max(160),
  templateId: z.string().min(1).max(100),
  locale: z.enum(["en", "ur"]).default("en"),
  direction: z.enum(["ltr", "rtl"]).default("ltr"),
  status: z.enum(["draft", "published", "archived"]).default("draft"),
  details: WeddingDetailsSchema,
  pages: z.array(InvitationPageSchema).min(1).max(30),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

export type EditorElement = z.infer<typeof EditorElementSchema>;
export type InvitationPage = z.infer<typeof InvitationPageSchema>;
export type WeddingDetails = z.infer<typeof WeddingDetailsSchema>;
export type InvitationDocument = z.infer<typeof InvitationDocumentSchema>;

/** Validate untrusted editor JSON before loading, saving, or publishing it. */
export function parseInvitationDocument(input: unknown): InvitationDocument {
  return InvitationDocumentSchema.parse(input);
}
