// Demo company "Harbor & Pine Renovations" (fictional). Used by the seed and the nightly demo reset.
// Dates are offsets in days from today, so the schedule always looks alive.

import type { Kind } from "@/lib/money";
import type { Stage } from "@/lib/stages";

type P = { name: string; kind: Kind; unit: string; price: number; keywords: string[]; trade: string };

export const PRICE_BOOK: P[] = [
  { trade: "Demolition", name: "Demolition and haul-out", kind: "LABOR", unit: "sq ft", price: 3.5, keywords: ["remove", "tear out", "demo", "demolish", "rip out"] },
  { trade: "Tile", name: "Tile installation", kind: "LABOR", unit: "sq ft", price: 9, keywords: ["tile", "retile", "re-tile"] },
  { trade: "Tile", name: "Porcelain tile, mid-range", kind: "MATERIAL", unit: "sq ft", price: 4.8, keywords: ["tile", "retile", "re-tile"] },
  { trade: "Tile", name: "Thinset, grout and cement board", kind: "MATERIAL", unit: "sq ft", price: 2.1, keywords: ["tile", "retile", "re-tile"] },
  { trade: "Tile", name: "Waterproofing membrane", kind: "MATERIAL", unit: "sq ft", price: 1.9, keywords: ["shower", "waterproof"] },
  { trade: "Flooring", name: "Vinyl plank installation", kind: "LABOR", unit: "sq ft", price: 3.25, keywords: ["vinyl plank", "lvp", "laminate"] },
  { trade: "Flooring", name: "Luxury vinyl plank, 20 mil", kind: "MATERIAL", unit: "sq ft", price: 3.6, keywords: ["vinyl plank", "lvp"] },
  { trade: "Flooring", name: "Hardwood sand and refinish", kind: "LABOR", unit: "sq ft", price: 4.25, keywords: ["refinish", "sand the", "hardwood"] },
  { trade: "Carpentry", name: "Baseboard installation", kind: "LABOR", unit: "lin ft", price: 3, keywords: ["baseboard", "trim"] },
  { trade: "Carpentry", name: "Primed MDF baseboard", kind: "MATERIAL", unit: "lin ft", price: 1.85, keywords: ["baseboard"] },
  { trade: "Painting", name: "Interior painting, walls and ceiling (per sq ft of floor)", kind: "LABOR", unit: "sq ft", price: 2.4, keywords: ["paint", "repaint", "painting"] },
  { trade: "Painting", name: "Paint and primer, premium", kind: "MATERIAL", unit: "sq ft", price: 0.65, keywords: ["paint", "repaint", "painting"] },
  { trade: "Drywall", name: "Drywall patch and repair", kind: "LABOR", unit: "each", price: 185, keywords: ["drywall", "patch", "hole"] },
  { trade: "Plumbing", name: "Licensed plumber", kind: "LABOR", unit: "hour", price: 115, keywords: ["plumbing", "toilet", "faucet", "vanity", "shower valve", "sink"] },
  { trade: "Plumbing", name: "Toilet, elongated, installed parts", kind: "MATERIAL", unit: "each", price: 289, keywords: ["toilet"] },
  { trade: "Plumbing", name: "Vanity with quartz top, 36 in", kind: "MATERIAL", unit: "each", price: 640, keywords: ["vanity"] },
  { trade: "Plumbing", name: "Shower valve and trim kit", kind: "MATERIAL", unit: "each", price: 315, keywords: ["shower valve", "shower"] },
  { trade: "Electrical", name: "Licensed electrician", kind: "LABOR", unit: "hour", price: 125, keywords: ["electrical", "outlet", "wiring", "recessed", "light fixture", "panel", "switch"] },
  { trade: "Electrical", name: "Outlet or switch, with box", kind: "MATERIAL", unit: "each", price: 38, keywords: ["outlet", "switch"] },
  { trade: "Electrical", name: "LED recessed light, 6 in", kind: "MATERIAL", unit: "each", price: 64, keywords: ["recessed", "can light", "pot light"] },
  { trade: "Kitchen", name: "Cabinet installation", kind: "LABOR", unit: "lin ft", price: 95, keywords: ["cabinet"] },
  { trade: "Kitchen", name: "Shaker cabinets, painted", kind: "MATERIAL", unit: "lin ft", price: 310, keywords: ["cabinet"] },
  { trade: "Kitchen", name: "Quartz countertop, fabricated", kind: "MATERIAL", unit: "lin ft", price: 118, keywords: ["countertop", "quartz"] },
  { trade: "Kitchen", name: "Tile backsplash, standard kitchen", kind: "OTHER", unit: "each", price: 1450, keywords: ["backsplash"] },
  { trade: "Exterior", name: "Composite deck framing and install", kind: "LABOR", unit: "sq ft", price: 22, keywords: ["deck"] },
  { trade: "Exterior", name: "Composite decking and hardware", kind: "MATERIAL", unit: "sq ft", price: 14, keywords: ["deck"] },
  { trade: "Exterior", name: "Window replacement", kind: "LABOR", unit: "each", price: 220, keywords: ["window"] },
  { trade: "Exterior", name: "Vinyl double-hung window", kind: "MATERIAL", unit: "each", price: 410, keywords: ["window"] },
  { trade: "Carpentry", name: "Interior door, prehung, installed", kind: "OTHER", unit: "each", price: 360, keywords: ["interior door", "prehung door"] },
  { trade: "Permits", name: "Permit and inspection fees", kind: "OTHER", unit: "job", price: 380, keywords: ["permit"] },
  { trade: "General", name: "Site protection and daily cleanup", kind: "OTHER", unit: "job", price: 250, keywords: ["cleanup"] },
  { trade: "General", name: "Dumpster and disposal", kind: "OTHER", unit: "job", price: 495, keywords: ["dumpster"] },
];

export type SampleUser = { key: string; email: string; name: string; role: "OWNER" | "OFFICE" | "CREW"; color: string };

export const TEAM: SampleUser[] = [
  { key: "maya", email: "maya@harborpine.example", name: "Maya Torres", role: "OWNER", color: "#ff5b14" },
  { key: "leo", email: "leo@harborpine.example", name: "Leo Grant", role: "OFFICE", color: "#2453ff" },
  { key: "jake", email: "jake@harborpine.example", name: "Jake Miller", role: "CREW", color: "#e8590c" },
  { key: "sam", email: "sam@harborpine.example", name: "Sam Okafor", role: "CREW", color: "#0f9d58" },
  { key: "priya", email: "priya@harborpine.example", name: "Priya Shah", role: "CREW", color: "#7048e8" },
];

/** The accounts behind the one-click demo buttons. */
export const DEMO_LOGINS = { OWNER: "maya@harborpine.example", OFFICE: "leo@harborpine.example", CREW: "jake@harborpine.example" } as const;

export type SampleClient = { key: string; name: string; company?: string; email: string; phone: string; address: string; notes?: string };

export const CLIENTS: SampleClient[] = [
  { key: "chen", name: "Grace Chen", email: "grace.chen@example.com", phone: "(503) 555-0142", address: "2218 NE Alder St, Portland, OR 97232", notes: "Two kids and a dog. Prefers texts before 9am." },
  { key: "rivera", name: "Marco Rivera", email: "marco.rivera@example.com", phone: "(503) 555-0178", address: "614 SE Ash St, Portland, OR 97214", notes: "Repeat client: kitchen last spring." },
  { key: "okonkwo", name: "Ada Okonkwo", email: "ada.okonkwo@example.com", phone: "(503) 555-0119", address: "88 N Willamette Blvd, Portland, OR 97203" },
  { key: "patel", name: "Dev Patel", email: "dev.patel@example.com", phone: "(971) 555-0163", address: "1402 SW Hawthorne Ter, Portland, OR 97201", notes: "Basement floods a little every spring: ask about drainage." },
  { key: "nguyen", name: "Linh Nguyen", email: "linh.nguyen@example.com", phone: "(503) 555-0187", address: "3307 SE Grant St, Portland, OR 97214" },
  { key: "brooks", name: "Tom Brooks", company: "Brooks Rentals LLC", email: "tom@brooksrentals.example", phone: "(971) 555-0104", address: "5120 N Commercial Ave, Portland, OR 97217", notes: "Owns 4 rental units. Pays on net 15." },
  { key: "lindqvist", name: "Elin Lindqvist", email: "elin.lindqvist@example.com", phone: "(503) 555-0151", address: "990 NW Irving St, Portland, OR 97209" },
  { key: "alvarez", name: "Sofia Alvarez", email: "sofia.alvarez@example.com", phone: "(503) 555-0136", address: "4021 NE Fremont St, Portland, OR 97212" },
  { key: "harper", name: "James Harper", company: "Harper Dental Studio", email: "office@harperdental.example", phone: "(503) 555-0190", address: "210 SW Morrison St, Portland, OR 97204" },
];

export type SampleJob = {
  n: number;
  client: string;
  title: string;
  description: string;
  stage: Stage;
  start?: number;
  days?: number;
  crew?: string[];
  quote?: "DRAFT" | "SENT" | "ACCEPTED" | "DECLINED";
  quoteSentAgo?: number;
  /** invoices: deposit / final, with paid-days-ago or due-in-days */
  invoices?: { kind: "DEPOSIT" | "PROGRESS" | "FINAL"; pct: number; paidAgo?: number; dueIn?: number; draft?: boolean }[];
  notes?: { who: string; ago: number; text: string }[];
};

export const JOBS: SampleJob[] = [
  {
    n: 1041,
    client: "chen",
    title: "Hall bathroom remodel",
    description: "Tear out the old vinyl floor and tub surround in an 8x10 bathroom. Retile the floor and shower walls, new shower valve, new vanity and toilet. Permit needed.",
    stage: "IN_PROGRESS",
    start: -3,
    days: 9,
    crew: ["jake", "sam"],
    quote: "ACCEPTED",
    quoteSentAgo: 16,
    invoices: [{ kind: "DEPOSIT", pct: 30, paidAgo: 12 }, { kind: "PROGRESS", pct: 40, dueIn: 6 }],
    notes: [
      { who: "jake", ago: 2, text: "Demo done. Subfloor is solid, no rot under the toilet." },
      { who: "sam", ago: 0, text: "Membrane is curing. Tile goes in tomorrow morning." },
    ],
  },
  {
    n: 1042,
    client: "rivera",
    title: "Kitchen backsplash and lighting",
    description: "Tile backsplash for the kitchen, 6 LED recessed lights and 3 new outlets under the cabinets.",
    stage: "SCHEDULED",
    start: 2,
    days: 3,
    crew: ["sam", "priya"],
    quote: "ACCEPTED",
    quoteSentAgo: 9,
    invoices: [{ kind: "DEPOSIT", pct: 30, paidAgo: 5 }],
  },
  {
    n: 1043,
    client: "okonkwo",
    title: "Backyard composite deck",
    description: "Build a new 12x16 composite deck off the back door. Permit needed.",
    stage: "SCHEDULED",
    start: 8,
    days: 6,
    crew: ["jake"],
    quote: "ACCEPTED",
    quoteSentAgo: 6,
    invoices: [{ kind: "DEPOSIT", pct: 30, dueIn: 3 }],
  },
  {
    n: 1044,
    client: "patel",
    title: "Basement vinyl plank flooring",
    description: "Remove old carpet and install luxury vinyl plank in the basement, about 620 sq ft. New baseboard, 110 linear ft.",
    stage: "ESTIMATING",
    quote: "SENT",
    quoteSentAgo: 2,
  },
  {
    n: 1045,
    client: "nguyen",
    title: "Repaint three bedrooms",
    description: "Paint 3 bedrooms, walls and ceilings, about 420 sq ft of floor in total. Patch 2 drywall holes first.",
    stage: "ESTIMATING",
    quote: "DRAFT",
  },
  {
    n: 1046,
    client: "brooks",
    title: "Window replacement, unit B",
    description: "Replace 6 old aluminium windows with vinyl double-hung in rental unit B. Tenant is home after 4pm.",
    stage: "LEAD",
  },
  {
    n: 1047,
    client: "lindqvist",
    title: "Powder room refresh",
    description: "Small powder room, about 5x6. New toilet and vanity, paint, maybe new floor tile. Wants a price before the holidays.",
    stage: "LEAD",
  },
  {
    n: 1038,
    client: "alvarez",
    title: "Hardwood floor refinish",
    description: "Sand and refinish the hardwood in living and dining, 450 sq ft. New baseboard, 90 linear ft.",
    stage: "COMPLETED",
    start: -9,
    days: 5,
    crew: ["jake"],
    quote: "ACCEPTED",
    quoteSentAgo: 24,
    invoices: [{ kind: "DEPOSIT", pct: 30, paidAgo: 19 }, { kind: "FINAL", pct: 70, dueIn: -2 }],
    notes: [{ who: "jake", ago: 4, text: "Third coat done. Client asked us to keep furniture off for 3 days." }],
  },
  {
    n: 1040,
    client: "brooks",
    title: "Guest bath floor tile, unit A",
    description: "Tear out and retile the guest bathroom floor, 6x8.",
    stage: "IN_PROGRESS",
    start: -1,
    days: 3,
    crew: ["sam"],
    quote: "ACCEPTED",
    quoteSentAgo: 11,
    invoices: [{ kind: "DEPOSIT", pct: 50, paidAgo: 8 }],
  },
  {
    n: 1035,
    client: "harper",
    title: "Reception lighting upgrade",
    description: "8 LED recessed lights and 4 new outlets in the reception area. Electrical permit.",
    stage: "CLOSED",
    start: -20,
    days: 2,
    crew: ["priya"],
    quote: "ACCEPTED",
    quoteSentAgo: 34,
    invoices: [{ kind: "DEPOSIT", pct: 30, paidAgo: 30 }, { kind: "FINAL", pct: 70, paidAgo: 15 }],
  },
  {
    n: 1039,
    client: "okonkwo",
    title: "Garage drywall and paint",
    description: "Patch 6 drywall holes and paint the garage, 400 sq ft.",
    stage: "LOST",
    quote: "DECLINED",
    quoteSentAgo: 20,
  },
  { n: 1037, client: "lindqvist", title: "Attic bedroom flooring", description: "Install vinyl plank in the attic bedroom, 260 sq ft, with baseboard 70 linear ft.", stage: "LOST", quote: "DECLINED", quoteSentAgo: 27 },
  { n: 1036, client: "patel", title: "Primary bath refresh", description: "New vanity and toilet, repaint the bathroom, 70 sq ft.", stage: "LOST", quote: "DECLINED", quoteSentAgo: 38 },
  { n: 1033, client: "harper", title: "Break room cabinets", description: "Install 12 linear ft of cabinets with quartz countertop, 12 linear ft.", stage: "LOST", quote: "DECLINED", quoteSentAgo: 55 },
  { n: 1030, client: "nguyen", title: "Front porch deck", description: "Build a 8x10 composite deck at the front door.", stage: "LOST", quote: "DECLINED", quoteSentAgo: 90 },
  { n: 1028, client: "alvarez", title: "Hallway repaint", description: "Paint the hallway and stairs, 180 sq ft.", stage: "LOST", quote: "DECLINED", quoteSentAgo: 120 },
];

/** Older finished jobs, so the revenue chart has six months of history. */
export const HISTORY: { client: string; title: string; description: string; ago: number }[] = [
  { client: "rivera", title: "Kitchen cabinets and countertops", description: "Remove old cabinets. Install 22 linear ft of shaker cabinets with quartz countertop, 22 linear ft. Tile backsplash. Permit.", ago: 160 },
  { client: "harper", title: "Waiting room flooring", description: "Install vinyl plank flooring, 380 sq ft, with baseboard 85 linear ft.", ago: 132 },
  { client: "alvarez", title: "Primary bath tile", description: "Tear out and retile a 7x9 bathroom floor and shower, new shower valve.", ago: 104 },
  { client: "chen", title: "Living room repaint", description: "Paint living room and hallway, 360 sq ft.", ago: 85 },
  { client: "brooks", title: "Unit C turnover", description: "Paint 2 bedrooms, 300 sq ft, patch 4 drywall holes, replace 2 interior doors.", ago: 63 },
  { client: "lindqvist", title: "Front windows", description: "Replace 4 windows at the front of the house.", ago: 44 },
  { client: "patel", title: "Laundry room outlets", description: "Add 4 outlets and 2 recessed lights in the laundry room.", ago: 31 },
];
