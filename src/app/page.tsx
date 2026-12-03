import type { Metadata } from "next";
import { AdSlot } from "@/components/layout/AdSlot";
import Link from "next/link";
import { format } from "date-fns";
import { FiClock, FiTrendingUp, FiZap } from "react-icons/fi";
import { FaTelegramPlane } from "react-icons/fa";
import { WhatsAppModal } from "@/components/layout/WhatsAppModal";
import { MonthlyChartSection } from "@/components/home/MonthlyChartSection";
import { ScrollAnimator } from "@/components/home/ScrollAnimator";
import { getHomepageData, getSK24Data, getMonthlyChart } from "@/lib/api-helpers";
import { FEATURED_GAMES } from "@/lib/featured-games";
import { isTodayResultDeclared } from "@/lib/utils";
import type { GameResult, SK24Game } from "@/lib/types";
import { KhaiwalSection } from "@/components/home/KhaiwalSection";
import { CustomGamesSection } from "@/components/home/CustomGamesSection";
import { HomeSeoContent, HomeJsonLd } from "@/components/home/HomeSeoContent";
import { getCustomGameRows, getHomepageSeo, getKhaiwalConfig } from "@/lib/cms-server";
import { SITE_NAME, SITE_URL, fillYear } from "@/lib/cms-types";

// Server-render the page and revalidate at most once every 30s. The HTML
// (results + charts) is cached at the edge, so a traffic spike triggers at most
// one regeneration per window — no per-request scraping, no client fetch waterfall.
export const revalidate = 60;

// ─── SEO metadata (Admin → Homepage SEO) ───

export async function generateMetadata(): Promise<Metadata> {
  const seo = await getHomepageSeo();
  const year = new Date().getFullYear();
  const title = fillYear(seo.metaTitle, year);
  const description = fillYear(seo.metaDescription, year);
  const images = seo.ogImage ? [{ url: seo.ogImage, width: 1200, height: 630, alt: title }] : undefined;
  return {
    title: { absolute: title },
    description,
    keywords: seo.keywords.map((k) => fillYear(k, year)),
    alternates: { canonical: SITE_URL },
    openGraph: {
      type: "website",
      locale: "en_IN",
      url: SITE_URL,
      siteName: SITE_NAME,
      title,
      description,
      images,
    },
    twitter: { card: images ? "summary_large_image" : "summary", title, description },
    robots: {
      index: true,
      follow: true,
      googleBot: { index: true, follow: true, "max-snippet": -1, "max-image-preview": "large" },
    },
  };
}

// ─── Main Page (Server Component) ───

export default async function HomePage() {
  const now = new Date();
  const month = format(now, "MMMM").toLowerCase();
  const year = format(now, "yyyy");

  // Fetch everything on the server, directly from the data layer (no self-HTTP).
  const [homepage, sk24, chart, khaiwal, seo, customRows] = await Promise.all([
    getHomepageData(),
    getSK24Data(),
    getMonthlyChart(month, year),
    getKhaiwalConfig(),
    getHomepageSeo(),
    getCustomGameRows(),
  ]);
  const yearNum = now.getFullYear();
  const khaiwalWa = (khaiwal.whatsappNumber || khaiwal.phone).replace(/[^0-9]/g, "");
  const waLink = `https://wa.me/${khaiwalWa}?text=${encodeURIComponent(khaiwal.whatsappMessage)}`;

  const liveResults = homepage?.live ?? [];
  const nextResults = homepage?.next ?? [];
  const restResults = homepage?.rest ?? [];
  const sk24Games = sk24?.games ?? [];
  const spotlight = sk24?.spotlight ?? null;
  const chartData = chart
    ? { month: chart.month, year: chart.year, results: chart.results }
    : { month: "", year: "", results: [] };

  const updatedAt = format(now, "dd MMMM yyyy, hh:mm a") + " IST";

  // Filter out SK24 games from existing sections to avoid duplicates
  const sk24Names = new Set(sk24Games.map((g) => g.name.toLowerCase().replace(/\s+/g, "")));
  const isInSK24 = (name: string) => sk24Names.has(name.toLowerCase().replace(/\s+/g, ""));
  const filteredLive = liveResults.filter((g) => !isInSK24(g.name));
  const filteredNext = nextResults.filter((g) => !isInSK24(g.name));
  // const filteredRest = restResults.filter((g) => !isInSK24(g.name));
  const filteredRest = restResults.filter(
    (g) =>
      !isInSK24(g.name) &&
      !g.name.toLowerCase().includes("show your game here")
  );
  return (
    <ScrollAnimator>
      <HomeJsonLd seo={seo} year={yearNum} />
      {khaiwal.enabled && khaiwal.showFloatingWhatsapp && khaiwalWa && (
        <WhatsAppModal phone={khaiwalWa} message={khaiwal.whatsappMessage} text={khaiwal.floatingButtonText} />
      )}

      {/* Hero */}
      <div className="bg-gradient-to-b from-[#0f172a] to-[#1e293b] text-white text-center py-5 md:py-8 px-3 md:px-4">
        <h1 className="text-2xl sm:text-xl md:text-4xl font-extrabold tracking-tight mb-1 md:mb-2">
          {fillYear(seo.h1, yearNum)}
        </h1>
        {seo.heroSubtitle && (
          <p className="text-slate-300 text-xs md:text-sm max-w-2xl mx-auto">{fillYear(seo.heroSubtitle, yearNum)}</p>
        )}
        <div className="mt-2.5 md:mt-4 inline-flex items-center gap-1.5 md:gap-2 bg-white/5 border border-white/10 rounded-full px-3 md:px-5 py-1.5 md:py-2 text-[14px] md:text-xs text-slate-300">
          <span className="w-1.5 h-1.5 md:w-2 md:h-2 bg-emerald-400 rounded-full animate-live-pulse" />
          Last Updated: {updatedAt}
        </div>
      </div>

      {/* Disclaimer */}
      <div className="bg-[#1e293b] border-b border-slate-700 py-1.5 md:py-2 px-2 md:px-4">
        <p className="text-center text-[12px] sm:text-[10px] md:text-xs text-slate-400 max-w-4xl mx-auto leading-relaxed">
          <span className="font-bold text-[#e63946]">DISCLAIMER:</span>{" "}
          {fillYear(seo.disclaimerShort, yearNum)}{" "}
          <Link href="/disclaimer" className="text-[#d4a017] hover:underline font-medium">
            Read Full Disclaimer
          </Link>
        </p>
      </div>

     
      <div className="max-w-[1400px] mx-auto px-2 sm:px-3 md:px-6 py-4 md:py-6 space-y-6 md:space-y-8">
        <AdSlot placement="homepage_top" />

        {/* Live Spotlight — next upcoming + last declared */}
        {spotlight && <LiveSpotlight spotlight={spotlight} />}

        {/* Admin-declared games (Admin → Games / Game Results) */}
        <CustomGamesSection rows={customRows} year={yearNum} />

        {/* Satta King 24 Results */}
        {sk24Games.length > 0 && <SK24ResultsSection games={sk24Games} />}

        {/* Game Schedule & Contact */}
        <KhaiwalSection data={khaiwal} />
{/* Monthly Chart */}
{chartData.results.length > 0 && (
          <MonthlyChartSection
            month={chartData.month}
            year={chartData.year}
            rows={chartData.results}
          />
        )}
        {/* LIVE Section */}
        {filteredLive.length > 0 && (
          <GameSection
            title="LIVE Results"
            subtitle="Games currently being declared"
            icon={<FiZap size={18} />}
            accentColor="text-[#dc2626]"
            headerBg="bg-[#dc2626]"
            badgeBg="bg-red-50 text-[#dc2626]"
            games={filteredLive}
            isLive
          />
        )}

        <AdSlot placement="homepage_middle" />
  
        {/* NEXT Section */}
        {filteredNext.length > 0 && (
          <GameSection
            title="Upcoming Results"
            subtitle="These games will be declared soon"
            icon={<FiClock size={18} />}
            accentColor="text-[#b45309]"
            headerBg="bg-[#d97706]"
            badgeBg="bg-amber-50 text-[#b45309]"
            games={filteredNext}
          />
        )}

        {/* REST Section */}
        {filteredRest.length > 0 && (
          <GameSection
            title="Declared Results"
            subtitle="Today's completed game results"
            icon={<FiTrendingUp size={18} />}
            accentColor="text-[#059669]"
            headerBg="bg-[#059669]"
            badgeBg="bg-emerald-50 text-[#059669]"
            games={filteredRest}
          />
        )}
 {/* Featured Game Result Pages */}
 <FeaturedGamesBox year={year} />

      

        {/* Telegram Section */}
        {khaiwal.enabled && khaiwalWa && <TelegramSection waLink={waLink} />}

        {/* CTA */}
        <div className="sa opacity-0 translate-y-8 bg-[#0d1b2a] rounded-xl p-4 md:p-6 text-center border border-white/10">
          <p className="text-sm md:text-lg font-extrabold text-white">ADVERTISE YOUR GAME HERE</p>
          <p className="text-xs md:text-sm text-gray-400 mt-1">Contact us to feature your game on TodaySattaResult.com</p>
        </div>

        <AdSlot placement="homepage_bottom" />

        {/* SEO Content */}
        <HomeSeoContent seo={seo} year={yearNum} customGames={customRows.map((r) => r.game)} />
      </div>
    </ScrollAnimator>
  );
}

// ─── Featured Games Box — quick links to dedicated result pages ───

function FeaturedGamesBox({ year }: { year: string }) {
  return (
    <div className="bg-[] border-b border-slate-700 py-4 md:py-5 px-3 md:px-4">
      <div className="max-w-4xl mx-auto bg-[] rounded-xl border-2 border-slate-700 p-3.5 md:p-5 shadow-lg">
        <p className="text-center text-sm md:text-base font-extrabold text-black uppercase tracking-wide mb-3">
          Satta King Result {year} <span className="text-[#000]">&mdash;</span> Direct Result Pages
        </p>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 md:gap-3">
          {FEATURED_GAMES.map((game) => (
            <Link
              key={game.slug}
              href={`/${game.slug}`}
              className="block text-center bg-gradient-to-b from-[#1e293b] to-[#0f172a] hover:from-[#d4a017] hover:to-[#b45309] border border-slate-600 hover:border-[#d4a017] rounded-lg py-2.5 md:py-3 px-2 transition-all hover:scale-[1.03]"
            >
              <span className="block text-white font-extrabold text-[13px] md:text-sm uppercase leading-tight">
                {game.name} Result {year}
              </span>
              <span className="block text-[10px] md:text-[11px] text-slate-400 mt-0.5 font-medium">
                {game.time} &bull; Today &amp; Chart
              </span>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── Live Spotlight — upcoming + last declared (scraped from SK24 hero) ───

function LiveSpotlight({ spotlight }: { spotlight: { upcomingName: string; declaredName: string; declaredResult: string } }) {
  if (!spotlight.upcomingName && !spotlight.declaredName) return null;

  return (
    <div className="bg-[#0a0f1a] rounded-xl border-2 border-slate-700 overflow-hidden shadow-lg">
      {/* Date/Time Header */}
      <div className="bg-white py-1.5 px-3 text-center">
        <p className="text-xs md:text-sm font-bold text-[#0f172a] font-mono">
          Live Results
          {/* {format(new Date(), "MMMM d, yyyy h:mm:ss a")} */}
        </p>
      </div>

      {/* Horizontal layout — upcoming + declared */}
      <div className="flex items-center justify-center divide-x divide-slate-700">
        {/* Upcoming */}
        {spotlight.upcomingName && (
          <div className="flex flex-col items-center py-4 md:py-5 px-4 md:px-8 flex-1 animate-fade-pulse">
            <p className="text-sm md:text-lg font-extrabold text-white uppercase text-center tracking-wide leading-tight">
              {spotlight.upcomingName}
            </p>
            <FiClock className="mt-2 w-8 h-8 md:w-10 md:h-10 text-slate-400" />
          </div>
        )}

        {/* Declared */}
        {spotlight.declaredName && (
          <div className="flex flex-col items-center py-4 md:py-5 px-4 md:px-8 flex-1">
            <p className="text-sm md:text-lg font-extrabold text-white uppercase text-center tracking-wide leading-tight">
              {spotlight.declaredName}
            </p>
            <p className="text-3xl md:text-4xl font-extrabold text-slate-300 font-mono mt-1.5">
              {spotlight.declaredResult}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Game Results Table Section ───

function GameSection({
  title,
  subtitle,
  headerBg,
  games,
  isLive,
}: {
  title: string;
  subtitle: string;
  icon: React.ReactNode;
  accentColor: string;
  headerBg: string;
  badgeBg: string;
  games: GameResult[];
  isLive?: boolean;
}) {
  // Map headerBg class to a hex color for the title bar
  const titleBarColor = headerBg.includes("dc2626") ? "#dc2626"
    : headerBg.includes("d97706") ? "#d97706"
    : headerBg.includes("059669") ? "#059669"
    : "#5f9ea0";

  return (
    <section className="">
      <div className="bg-white rounded-xl border-2 border-black overflow-hidden shadow-sm">
        {/* Title Bar */}
        <div
          className="text-white text-center py-2.5 px-3 text-sm md:text-base font-bold uppercase tracking-wide"
          style={{ backgroundColor: titleBarColor }}
        >
          {title} {isLive && <span className="inline-block w-2 h-2 bg-white rounded-full animate-live-pulse ml-1" />}
          <span className="block text-[11px] md:text-xs font-normal normal-case tracking-normal opacity-80">{subtitle}</span>
        </div>

        {/* Column Headers */}
        <div className="overflow-x-auto">
          <table className="w-full table-fixed text-sm md:text-base border-collapse">
            <thead>
              <tr className="bg-[#0f172a] text-white text-xs md:text-sm uppercase">
                <th className="py-2 px-1 md:px-3 font-semibold border border-black text-left w-[46%] md:w-auto">GAME</th>
                <th className="py-2 px-1 md:px-3 font-semibold border border-black text-center hidden md:table-cell">TIME</th>
                <th className="py-2 px-1 md:px-3 font-semibold border border-black text-center w-[27%] md:w-auto">YEST.</th>
                <th className="py-2 px-1 md:px-3 font-semibold border border-black text-center w-[27%] md:w-auto">TODAY</th>
              </tr>
            </thead>
            <tbody>
              {games.map((game, i) => {
                const slug = game.name.toLowerCase().replace(/\s+/g, "-");
                return (
                  <tr
                    key={game.name + i}
                    className={`text-center ${i % 2 === 0 ? "bg-white" : "bg-gray-50"}`}
                  >
                    <td className="py-2 px-1.5 md:px-3 text-left border border-black">
                      <div className="leading-tight break-words font-extrabold text-[#1a1a2e] uppercase text-[17px] md:text-2xl">{game.name}</div>
                      <div className="flex items-center gap-2 mt-0.5">
                        <span className="text-[11px] md:hidden text-gray-400 font-medium">{game.time}</span>
                        <Link
                          href={`/chart/${slug}`}
                          className="text-[12px] md:text-sm font-bold text-blue-500 hover:text-blue-700"
                        >
                          View Chart &rarr;
                        </Link>
                      </div>
                    </td>
                    <td className="py-1.5 px-1 md:px-3 font-mono font-bold text-gray-500 border border-black hidden md:table-cell">
                      {game.time}
                    </td>
                    <td className="py-1.5 px-1 md:px-3 font-mono text-[20px] sm:text-xs md:text-base font-bold text-gray-700 border border-black">
                      {game.yesterday || "--"}
                    </td>
                    <td className="py-1.5 px-1 md:px-3 font-mono text-[20px] sm:text-xs md:text-base font-extrabold border border-black text-[#1e40af]">
                      {game.today || (isLive ? (
                        <span className="inline-flex items-center gap-0.5 text-[9px] font-bold text-[#e63946]">
                          <span className="w-1.5 h-1.5 bg-[#e63946] rounded-full animate-live-pulse" />
                          WAIT
                        </span>
                      ) : "--")}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}

// ─── Satta King 24 Results Section ───

function SK24ResultsSection({ games }: { games: SK24Game[] }) {
  return (
    <section className="">
      <div className="bg-white rounded-xl border-2 border-black overflow-hidden shadow-sm">
        {/* Title Bar */}
        <div className="bg-[#1e40af] text-white text-center py-2.5 px-3 text-sm md:text-base font-bold uppercase tracking-wide">
          Today Satta King Result 2026 <span className="inline-block w-2 h-2 bg-white rounded-full animate-live-pulse ml-1" />
          <span className="block text-[11px] md:text-xs font-normal normal-case tracking-normal opacity-80">
            Fastest Satta King result site on internet &mdash; {games.length} Games
          </span>
        </div>

        {/* Column Headers */}
        <div className="overflow-x-auto">
          <table className="w-full table-fixed text-sm md:text-base border-collapse">
            <thead>
              <tr className="bg-[#0f172a] text-white text-xs md:text-sm uppercase">
                <th className="py-2 px-1 md:px-3 font-semibold border border-black text-left w-[46%] md:w-auto">GAME</th>
                <th className="py-2 px-1 md:px-3 font-semibold border border-black text-center hidden md:table-cell">TIME</th>
                <th className="py-2 px-1 md:px-3 font-semibold border border-black text-center w-[27%] md:w-auto">YEST.</th>
                <th className="py-2 px-1 md:px-3 font-semibold border border-black text-center w-[27%] md:w-auto">TODAY</th>
              </tr>
            </thead>
            <tbody>
              {games.map((game, i) => {
                const slug = game.name.toLowerCase().replace(/\s+/g, "-");
                // The scraped `today` value lingers from the previous day after
                // midnight. Only trust it once this game's declared time has
                // actually passed in IST — otherwise it's not out yet.
                const declared = isTodayResultDeclared(game.time);
                return (
                  <tr
                    key={game.name + i}
                    className={`text-center ${i % 2 === 0 ? "bg-white" : "bg-gray-50"}`}
                  >
                    <td className="py-2 px-1.5 md:px-3 text-left border border-black">
                      <div className="leading-tight break-words font-extrabold text-[#1a1a2e] uppercase text-[17px] md:text-2xl">{game.name}</div>
                      <div className="flex items-center gap-2 mt-0.5">
                        <span className="text-[11px] md:hidden text-gray-400 font-medium">{game.time}</span>
                        <Link
                          href={`/chart/${slug}`}
                          className="text-[12px] md:text-sm font-bold text-blue-500 hover:text-blue-700"
                        >
                          View Chart &rarr;
                        </Link>
                      </div>
                    </td>
                    <td className="py-1.5 px-1 md:px-3 font-mono  font-bold text-gray-500 border border-black hidden md:table-cell">
                      {game.time}
                    </td>
                    <td className="py-1.5 px-1 md:px-3 text-[20px] sm:text-xs md:text-base font-mono font-bold text-gray-700 border border-black">
                      {game.yesterday || "--"}
                    </td>
                    <td className={`py-1.5 px-1 md:px-3 text-[20px] sm:text-xs md:text-base font-mono font-extrabold border border-black ${
                      declared && game.today && game.today !== "XX" ? "text-[#1e40af]" : "text-[#dc2626]"
                    }`}>
                      {declared && game.today && game.today !== "XX" ? game.today : "XX"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}

// ─── Telegram Section ───

function TelegramSection({ waLink }: { waLink: string }) {
  return (
    <div className="sa opacity-0 translate-y-8 bg-gradient-to-b from-[#0f172a] to-[#1e293b] rounded-xl border border-slate-700 p-5 md:p-8 text-center space-y-4 shadow-lg">
      <div className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-[#0088cc]/20 mb-1">
        <FaTelegramPlane className="w-7 h-7 text-[#0088cc]" />
      </div>
      <h3 className="text-white font-extrabold text-lg md:text-xl">
        Satta King Daily Passing Tricks
      </h3>
      <p className="text-slate-300 text-sm md:text-base leading-relaxed max-w-lg mx-auto">
        Delhi Bazar se Disawar tak daily passing pane ke liye hamare WhatsApp par contact karein.
      </p>
      <a
        href={waLink}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-2 bg-[#0088cc] hover:bg-[#0077b5] text-white font-extrabold text-base md:text-lg px-6 py-3 rounded-full shadow-lg shadow-[#0088cc]/20 transition-all hover:scale-105 hover:shadow-[#0088cc]/40 hover:shadow-xl"
      >
        <FaTelegramPlane className="w-5 h-5" />
        Join Telegram Channel
      </a>
      <p className="text-slate-400 text-xs md:text-sm leading-relaxed max-w-lg mx-auto">
        Website ko bookmark kar lo, taaki aapko rozana 2-3 game passing aur latest updates milti rahein.
      </p>
    </div>
  );
}
