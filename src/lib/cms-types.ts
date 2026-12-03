// ─── Admin-managed content (CMS) ───
// Shared by the admin panel (client SDK) and the public site (Admin SDK).
// Keep this file free of server-only / client-only imports.

// ── Khaiwal chart (the yellow "Game Schedule & Contact" card on the homepage) ──

export interface KhaiwalScheduleRow {
  name: string;
  time: string;
}

export interface KhaiwalRate {
  label: string;
  value: string;
}

export interface KhaiwalConfig {
  enabled: boolean;
  sectionTitle: string;
  sectionSubtitle: string;
  badgeText: string;
  name: string;
  phone: string; // digits with country code, e.g. 919876543210
  whatsappNumber: string; // digits with country code
  whatsappMessage: string;
  schedule: KhaiwalScheduleRow[];
  rates: KhaiwalRate[];
  paymentText: string;
  paymentNote: string;
  ctaText: string;
  showFloatingWhatsapp: boolean;
  floatingButtonText: string;
  updatedAt?: number;
}

const ENV_PHONE = (process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "911234567890").replace(/[^0-9]/g, "");

export const DEFAULT_KHAIWAL: KhaiwalConfig = {
  enabled: true,
  sectionTitle: "Game Schedule & Contact",
  sectionSubtitle: "Game play करने के लिये संपर्क करे",
  badgeText: "Direct Company No.1 Khaiwal",
  name: "KARAN BHAI",
  phone: ENV_PHONE,
  whatsappNumber: ENV_PHONE,
  whatsappMessage: "KARAN BHAI",
  schedule: [
    { name: "शिवधाम", time: "01:20 PM" },
    { name: "पुष्कर बाजार", time: "02:20 PM" },
    { name: "दिल्ली बाजार", time: "03:00 PM" },
    { name: "श्री श्याम", time: "04:10 PM" },
    { name: "श्री गणेश", time: "04:20 PM" },
    { name: "कोलंबिया", time: "05:00 PM" },
    { name: "फरीदाबाद", time: "06:00 PM" },
    { name: "मक्का मदीना", time: "07:20 PM" },
    { name: "गाज़ियाबाद", time: "09:20 PM" },
    { name: "कालका नाइट", time: "09:50 PM" },
    { name: "गली", time: "11:20 PM" },
    { name: "दिसावर", time: "03:20 AM" },
  ],
  rates: [
    { label: "Jodi Rate", value: "10-960" },
    { label: "Haruf Rate", value: "100-960" },
  ],
  paymentText: "PAYTM • PHONEPE • GOOGLE PAY • BANK TRANSFER",
  paymentNote: "PhonePe, GooglePay & Paytm Scanner Available",
  ctaText: "Game play karne ke liye niche link par click kare",
  showFloatingWhatsapp: true,
  floatingButtonText: "Game खेलने के लिए संपर्क करें",
};

// ── Homepage SEO ──

export interface SeoSection {
  heading: string;
  body: string; // plain text; blank lines become paragraphs
}

export interface SeoFaq {
  question: string;
  answer: string;
}

export interface HomepageSeoConfig {
  metaTitle: string;
  metaDescription: string;
  keywords: string[];
  ogImage: string;
  h1: string;
  heroSubtitle: string;
  disclaimerShort: string;
  contentTitle: string;
  sections: SeoSection[];
  faqs: SeoFaq[];
  disclaimerLong: string;
  updatedAt?: number;
}

export const SITE_URL = "https://www.todaysattaresults.com";
export const SITE_NAME = "Today Satta Result";

export const DEFAULT_HOMEPAGE_SEO: HomepageSeoConfig = {
  metaTitle: "Today Satta Result {year} | Live Gali, Desawar, Faridabad & Ghaziabad Results",
  metaDescription:
    "Check Today Satta Result {year} with live Satta King results for Gali, Desawar, Faridabad and Ghaziabad. Get fast daily updates, charts, records and market results.",
  keywords: [
    "today satta result",
    "satta king result",
    "satta king",
    "satta result",
    "gali result",
    "desawar result",
    "ghaziabad result",
    "faridabad result",
    "satta king chart",
    "satta king {year}",
    "satta king live",
    "delhi bazar result",
    "shri ganesh result",
    "satta result today",
    "satta chart {year}",
    "todaysattaresult",
  ],
  ogImage: "",
  h1: "TodaySattaResults.com - Live Gali, Desawar, Faridabad & Ghaziabad Results",
  heroSubtitle: "",
  disclaimerShort:
    "TodaySattaResults.com is an independent informational website. We do not promote gambling or betting.",
  contentTitle: "Today Satta Result {year}",
  sections: [
    {
      heading: "Live Satta King Result",
      body: "Our website updates the latest Satta King results throughout the day. Whether you are looking for Gali Result, Desawar Result, Faridabad Result or Ghaziabad Result, you can check all available market results quickly.",
    },
    {
      heading: "Gali Result Today",
      body: "Gali is one of the most searched Satta markets. We publish the latest Gali Result along with previous records so users can easily review earlier outcomes.",
    },
    {
      heading: "Desawar Result Today",
      body: "Find the latest Desawar Result with daily updates. Historical results are also available to help visitors check previous records.",
    },
    {
      heading: "Faridabad Result Today",
      body: "Today's Faridabad Result is updated regularly after the official market declaration. Previous charts and old results are also available.",
    },
    {
      heading: "Ghaziabad Result Today",
      body: "Check the latest Ghaziabad Result along with daily updates and historical records in a simple and easy-to-read format.",
    },
    {
      heading: "Satta King Chart",
      body: "Our website also provides Satta King charts for different markets. You can view old records and previous results for reference using the chart links beside each game.",
    },
  ],
  faqs: [
    {
      question: "What is Today Satta Result?",
      answer:
        "Today Satta Result shows the latest daily results for popular Satta King markets including Gali, Desawar, Faridabad and Ghaziabad.",
    },
    {
      question: "How often are results updated?",
      answer: "Results are updated as soon as the respective market declares them.",
    },
    {
      question: "Can I check old Satta results?",
      answer: "Yes. Previous results and charts are available for different markets.",
    },
    {
      question: "Is this website mobile friendly?",
      answer: "Yes. The website is designed to work smoothly on mobile, tablet and desktop devices.",
    },
  ],
  disclaimerLong:
    "This website is provided for informational purposes only. We do not own, operate, or facilitate any form of online gambling, lottery, betting, or Satta Matka operations. Participation in these activities may be illegal or restricted under your local state laws. Visitors should use the information responsibly and comply with the laws applicable in their location.",
};

/** Replace {year} placeholders so SEO text never goes stale. */
export function fillYear(text: string, year: number | string = new Date().getFullYear()): string {
  return (text || "").replace(/\{year\}/gi, String(year));
}

// ── Admin-managed games & results ──

export interface CustomGame {
  id: string;
  name: string;
  slug: string;
  time: string; // "hh:mm AM/PM" IST
  displayOrder: number;
  isActive: boolean;
  showOnHomepage: boolean;
  description?: string;
}

/** Firestore doc `custom_results/{YYYY-MM-DD}` → results keyed by game id. */
export interface CustomResultDay {
  date: string;
  results: Record<string, string>;
}

export const CUSTOM_GAMES_COLLECTION = "custom_games";
export const CUSTOM_RESULTS_COLLECTION = "custom_results";
export const CMS_COLLECTION = "cms";

export function slugify(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function isValidResult(v: string): boolean {
  return /^\d{2}$/.test(v);
}

/** "9:5 pm" → "09:05 PM"; returns null if not a valid clock time. */
export function normalizeTime(input: string): string | null {
  const m = input.trim().match(/^(\d{1,2}):(\d{1,2})\s*(am|pm)$/i);
  if (!m) return null;
  const h = Number(m[1]);
  const min = Number(m[2]);
  if (h < 1 || h > 12 || min > 59) return null;
  return `${String(h).padStart(2, "0")}:${String(min).padStart(2, "0")} ${m[3].toUpperCase()}`;
}
