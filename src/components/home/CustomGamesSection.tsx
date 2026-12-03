import Link from "next/link";
import { isTodayResultDeclared } from "@/lib/utils";
import type { CustomGameRow } from "@/lib/cms-server";

// Admin-declared games (Admin → Games / Results), shown at the top of the homepage.

export function CustomGamesSection({ rows, year }: { rows: CustomGameRow[]; year: string | number }) {
  if (rows.length === 0) return null;

  return (
    <section id="fast-result">
      <div className="bg-white rounded-xl border-2 border-black overflow-hidden shadow-sm">
        <div className="bg-[#7c3aed] text-white text-center py-2.5 px-3 text-sm md:text-base font-bold uppercase tracking-wide">
          Satta King Fast Result {year}{" "}
          <span className="inline-block w-2 h-2 bg-white rounded-full animate-live-pulse ml-1" />
          <span className="block text-[11px] md:text-xs font-normal normal-case tracking-normal opacity-80">
            Direct result update &mdash; {rows.length} Games
          </span>
        </div>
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
              {rows.map(({ game, today, yesterday }, i) => {
                // An admin can type a number early; still hide it until the
                // game's declared time has passed in IST.
                const show = !!today && isTodayResultDeclared(game.time);
                return (
                  <tr key={game.id} className={`text-center ${i % 2 === 0 ? "bg-white" : "bg-gray-50"}`}>
                    <td className="py-2 px-1.5 md:px-3 text-left border border-black">
                      <div className="leading-tight break-words font-extrabold text-[#1a1a2e] uppercase text-[17px] md:text-2xl">
                        {game.name}
                      </div>
                      <div className="flex items-center gap-2 mt-0.5">
                        <span className="text-[11px] md:hidden text-gray-400 font-medium">{game.time}</span>
                        <Link href={`/chart/${game.slug}`} className="text-[12px] md:text-sm font-bold text-blue-500 hover:text-blue-700">
                          View Chart &rarr;
                        </Link>
                      </div>
                    </td>
                    <td className="py-1.5 px-1 md:px-3 font-mono font-bold text-gray-500 border border-black hidden md:table-cell">
                      {game.time}
                    </td>
                    <td className="py-1.5 px-1 md:px-3 text-[20px] sm:text-xs md:text-base font-mono font-bold text-gray-700 border border-black">
                      {yesterday || "--"}
                    </td>
                    <td
                      className={`py-1.5 px-1 md:px-3 text-[20px] sm:text-xs md:text-base font-mono font-extrabold border border-black ${
                        show ? "text-[#1e40af]" : "text-[#dc2626]"
                      }`}
                    >
                      {show ? today : "XX"}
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
