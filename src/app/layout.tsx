import type { Metadata, Viewport } from "next";
import "./globals.css";
export const metadata: Metadata = { title: { default: "Everly — Digital Wedding Invitations", template: "%s | Everly" }, description: "Create a wedding invitation that feels like your story. Beautiful templates, thoughtful details, and effortless sharing.", applicationName: "Everly", keywords: ["digital wedding invitations","online wedding invite","wedding website"] };
export const viewport: Viewport = { themeColor: "#fbf8f4", width: "device-width", initialScale: 1 };
export default function RootLayout({children}:{readonly children:React.ReactNode}) { return <html lang="en"><body>{children}</body></html>; }
