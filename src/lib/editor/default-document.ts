import type { InvitationDocument } from "./schema";

/**
 * Safe starter document for the editor. This is an unsaved local draft;
 * persistence is connected to the user's Everly account in a later phase.
 */
export function createStarterInvitation(now = new Date()): InvitationDocument {
  const timestamp = now.toISOString();

  return {
    version: 1,
    id: "draft-new-invitation",
    title: "Our Wedding Invitation",
    templateId: "the-maharani",
    locale: "en",
    direction: "ltr",
    status: "draft",
    details: {
      partnerOneName: "Ayesha",
      partnerTwoName: "Zain",
      hostLine: "Together with our families",
      date: "2027-12-18",
      time: "7:00 PM",
      venueName: "The Royal Palace",
      venueAddress: "Karachi, Pakistan",
      events: [
        { id: "mehndi", name: "Mehndi", date: "2027-12-16", time: "7:00 PM", venue: "Family Residence" },
        { id: "nikah", name: "Nikah", date: "2027-12-18", time: "7:00 PM", venue: "The Royal Palace" },
        { id: "walima", name: "Walima", date: "2027-12-20", time: "8:00 PM", venue: "Grand Ballroom" },
      ],
    },
    pages: [
      {
        id: "cover",
        title: "Invitation",
        width: 1080,
        height: 1350,
        background: { color: "#F2E5D2" },
        elements: [
          {
            id: "host-line",
            name: "Family line",
            type: "text",
            content: "TOGETHER WITH OUR FAMILIES",
            fontFamily: "Cormorant Garamond",
            fontSize: 24,
            fontWeight: 500,
            color: "#80613F",
            textAlign: "center",
            lineHeight: 1.3,
            letterSpacing: 3,
            frame: { x: 100, y: 190, width: 880, height: 55, rotation: 0 },
            locked: false,
            visible: true,
            opacity: 1,
          },
          {
            id: "couple-names",
            name: "Couple names",
            type: "text",
            content: "Ayesha & Zain",
            fontFamily: "Playfair Display",
            fontSize: 78,
            fontWeight: 500,
            color: "#4B3828",
            textAlign: "center",
            lineHeight: 1.1,
            letterSpacing: -1,
            frame: { x: 90, y: 440, width: 900, height: 150, rotation: 0 },
            locked: false,
            visible: true,
            opacity: 1,
          },
          {
            id: "date-line",
            name: "Wedding date",
            type: "text",
            content: "18 DECEMBER 2027 · KARACHI",
            fontFamily: "Cormorant Garamond",
            fontSize: 25,
            fontWeight: 500,
            color: "#80613F",
            textAlign: "center",
            lineHeight: 1.2,
            letterSpacing: 2,
            frame: { x: 100, y: 650, width: 880, height: 60, rotation: 0 },
            locked: false,
            visible: true,
            opacity: 1,
          },
        ],
      },
    ],
    createdAt: timestamp,
    updatedAt: timestamp,
  };
}
