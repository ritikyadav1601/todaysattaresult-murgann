import Link from "next/link";
import { FEATURED_GAMES } from "@/lib/featured-games";
import { SITE_NAME, SITE_URL, fillYear, type HomepageSeoConfig } from "@/lib/cms-types";
import type { CustomGame } from "@/lib/cms-types";

// Homepage SEO article + FAQs, all editable from Admin → Homepage SEO.

function Paragraphs({ text }: { text: string }) {
  return (
    <>
      {text
        .split(/\n\s*\n/)
        .map((p) => p.trim())
        .filter(Boolean)
        .map((p, i) => (
          <p key={i} className="whitespace-pre-line">
            {p}
          </p>
        ))}
    </>
  );
}

export function HomeSeoContent({
  seo,
  year,
  customGames,
}: {
  seo: HomepageSeoConfig;
  year: number;
  customGames: CustomGame[];
}) {
  const f = (t: string) => fillYear(t, year);

  return (
    <div className="sa opacity-0 translate-y-8 bg-white rounded-xl border border-gray-200 p-4 md:p-8 space-y-4 md:space-y-5 text-xs md:text-sm text-gray-600 leading-relaxed shadow-sm">
      <h2 className="text-xl md:text-2xl font-extrabold text-[#0d1b2a]">{f(seo.contentTitle)}</h2>

      {seo.sections.map((s, i) => (
        <div key={i} className="space-y-2">
          {s.heading && <h2 className="text-xl font-bold text-[#0d1b2a]">{f(s.heading)}</h2>}
          <Paragraphs text={f(s.body)} />
        </div>
      ))}

      <h2 className="text-xl font-bold text-[#0d1b2a]">Satta King Result Time Table {year}</h2>
      <div className="overflow-x-auto">
        <table className="w-full text-xs md:text-sm border border-gray-200 rounded-lg overflow-hidden">
          <thead>
            <tr className="bg-[#0f172a] text-white">
              <th className="py-2 px-3 text-left font-semibold">Game Name</th>
              <th className="py-2 px-3 text-left font-semibold">Result Time (IST)</th>
              <th className="py-2 px-3 text-left font-semibold">Result Page</th>
            </tr>
          </thead>
          <tbody>
            {[
              ...customGames.map((g) => ({ key: g.id, name: g.name, time: g.time, href: `/chart/${g.slug}`, label: `${g.name} Chart` })),
              ...FEATURED_GAMES.map((g) => ({ key: g.slug, name: g.name, time: g.time, href: `/${g.slug}`, label: `${g.name} Result ${year}` })),
            ].map((row, i) => (
              <tr key={row.key} className={`border-t border-gray-100 ${i % 2 ? "bg-gray-50/40" : "bg-white"}`}>
                <td className="py-2 px-3 font-bold text-[#1a1a2e]">{row.name}</td>
                <td className="py-2 px-3">{row.time}</td>
                <td className="py-2 px-3">
                  <Link href={row.href} className="text-blue-600 hover:underline font-medium">
                    {row.label}
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {seo.faqs.length > 0 && (
        <>
          <h2 className="text-xl font-bold text-[#0d1b2a]">Frequently Asked Questions</h2>
          <div className="space-y-3">
            {seo.faqs.map((q, i) => (
              <div key={i}>
                <h3 className="text-base font-bold text-[#0d1b2a]">{f(q.question)}</h3>
                <p>{f(q.answer)}</p>
              </div>
            ))}
          </div>
        </>
      )}

      {seo.disclaimerLong && (
        <>
          <h3 className="text-lg font-bold text-[#0d1b2a]">Disclaimer</h3>
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-xs text-red-700">{f(seo.disclaimerLong)}</div>
        </>
      )}
      {/* Spacer for fixed WhatsApp button */}
      <div className="h-20" />
    </div>
  );
}

/** WebSite + Organization + FAQPage structured data for the homepage. */
export function HomeJsonLd({ seo, year }: { seo: HomepageSeoConfig; year: number }) {
  const f = (t: string) => fillYear(t, year);
  const graph: Record<string, unknown>[] = [
    {
      "@type": "WebSite",
      "@id": `${SITE_URL}/#website`,
      url: SITE_URL,
      name: SITE_NAME,
      description: f(seo.metaDescription),
      inLanguage: "en-IN",
    },
    {
      "@type": "Organization",
      "@id": `${SITE_URL}/#organization`,
      name: SITE_NAME,
      url: SITE_URL,
    },
    {
      "@type": "WebPage",
      "@id": `${SITE_URL}/#webpage`,
      url: SITE_URL,
      name: f(seo.metaTitle),
      isPartOf: { "@id": `${SITE_URL}/#website` },
      dateModified: new Date().toISOString(),
    },
  ];
  if (seo.faqs.length > 0) {
    graph.push({
      "@type": "FAQPage",
      mainEntity: seo.faqs.map((q) => ({
        "@type": "Question",
        name: f(q.question),
        acceptedAnswer: { "@type": "Answer", text: f(q.answer) },
      })),
    });
  }
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: JSON.stringify({ "@context": "https://schema.org", "@graph": graph }).replace(/</g, "\\u003c"),
      }}
    />
  );
}
