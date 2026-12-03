"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import toast from "react-hot-toast";
import { FiCalendar, FiGrid, FiChevronLeft, FiChevronRight } from "react-icons/fi";
import {
  loadGames,
  loadResultDay,
  loadResultMonth,
  revalidateSite,
  saveGameMonth,
  saveResultDay,
} from "@/lib/cms-client";
import { isValidResult, type CustomGame } from "@/lib/cms-types";
import { Card, PageHeader, btnPrimary, btnSecondary, inputCls } from "@/components/admin/ui";

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

function istToday(offsetDays = 0): string {
  const d = new Date(Date.now() + offsetDays * 86_400_000);
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(d);
}

function shiftDate(date: string, days: number): string {
  const d = new Date(date + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

function cleanDigits(v: string) {
  return v.replace(/\D/g, "").slice(0, 2);
}

export default function AdminResultsPage() {
  const [tab, setTab] = useState<"daily" | "month">("daily");
  const [games, setGames] = useState<CustomGame[]>([]);
  const [loadingGames, setLoadingGames] = useState(true);

  useEffect(() => {
    loadGames()
      .then((g) => setGames(g.filter((x) => x.isActive !== false)))
      .catch(() => toast.error("Failed to load games"))
      .finally(() => setLoadingGames(false));
  }, []);

  return (
    <div>
      <PageHeader
        title="Game Results"
        subtitle="Declare today's numbers or fill a full month of old records. Saved results go live on the homepage and chart pages immediately."
      />

      <div className="inline-flex bg-white border border-gray-200 rounded-lg p-1 mb-6">
        <TabButton active={tab === "daily"} onClick={() => setTab("daily")} icon={<FiCalendar />} label="Daily entry" />
        <TabButton active={tab === "month"} onClick={() => setTab("month")} icon={<FiGrid />} label="Monthly chart editor" />
      </div>

      {loadingGames ? (
        <p className="text-sm text-gray-500">Loading games...</p>
      ) : games.length === 0 ? (
        <Card>
          <p className="text-sm text-gray-600">
            No active games yet.{" "}
            <Link href="/admin/games" className="text-blue-600 font-medium hover:underline">
              Add a game first →
            </Link>
          </p>
        </Card>
      ) : tab === "daily" ? (
        <DailyEntry games={games} />
      ) : (
        <MonthEditor games={games} />
      )}
    </div>
  );
}

function TabButton({ active, onClick, icon, label }: { active: boolean; onClick: () => void; icon: React.ReactNode; label: string }) {
  return (
    <button
      onClick={onClick}
      className={`inline-flex items-center gap-2 px-4 py-2 rounded-md text-sm font-semibold transition-colors ${
        active ? "bg-[#1e3a5f] text-white" : "text-gray-600 hover:bg-gray-100"
      }`}
    >
      {icon} {label}
    </button>
  );
}

// ─── Daily entry: every game for one date ───

function DailyEntry({ games }: { games: CustomGame[] }) {
  const [date, setDate] = useState(istToday());
  const [saved, setSaved] = useState<Record<string, string>>({});
  const [prevDay, setPrevDay] = useState<Record<string, string>>({});
  const [values, setValues] = useState<Record<string, string>>({});
  const [loadedDate, setLoadedDate] = useState<string | null>(null);
  const [savingId, setSavingId] = useState<string | null>(null);
  const loading = loadedDate !== date;

  useEffect(() => {
    let cancelled = false;
    Promise.all([loadResultDay(date), loadResultDay(shiftDate(date, -1))])
      .then(([day, prev]) => {
        if (cancelled) return;
        setSaved(day);
        setValues(day);
        setPrevDay(prev);
        setLoadedDate(date);
      })
      .catch(() => toast.error("Failed to load results"));
    return () => {
      cancelled = true;
    };
  }, [date]);

  const changedIds = games.map((g) => g.id).filter((id) => (values[id] ?? "") !== (saved[id] ?? ""));

  async function persist(ids: string[]) {
    const patch: Record<string, string> = {};
    for (const id of ids) {
      const v = values[id] ?? "";
      if (v && !isValidResult(v)) {
        const g = games.find((x) => x.id === id);
        toast.error(`${g?.name ?? "Result"} must be 2 digits (00-99)`);
        return false;
      }
      patch[id] = v;
    }
    await saveResultDay(date, patch);
    await revalidateSite();
    setSaved((s) => {
      const next = { ...s };
      for (const [id, v] of Object.entries(patch)) {
        if (v) next[id] = v;
        else delete next[id];
      }
      return next;
    });
    return true;
  }

  async function saveOne(g: CustomGame) {
    setSavingId(g.id);
    try {
      if (await persist([g.id])) {
        const v = values[g.id];
        toast.success(v ? `${g.name} → ${v} published` : `${g.name} result cleared`);
      }
    } catch {
      toast.error("Failed to save");
    } finally {
      setSavingId(null);
    }
  }

  async function saveAll() {
    if (changedIds.length === 0) return;
    setSavingId("all");
    try {
      if (await persist(changedIds)) toast.success(`${changedIds.length} result(s) published`);
    } catch {
      toast.error("Failed to save");
    } finally {
      setSavingId(null);
    }
  }

  const isToday = date === istToday();

  return (
    <Card
      title={`Results for ${date}${isToday ? " (today)" : ""}`}
      description="Type the 2-digit number and press Enter or Publish. Leave empty and publish to clear a result."
      actions={
        <div className="flex items-center gap-1">
          <button className={btnSecondary} onClick={() => setDate((d) => shiftDate(d, -1))} aria-label="Previous day">
            <FiChevronLeft />
          </button>
          <input type="date" value={date} onChange={(e) => e.target.value && setDate(e.target.value)} className={`${inputCls} w-auto`} />
          <button className={btnSecondary} onClick={() => setDate((d) => shiftDate(d, 1))} aria-label="Next day">
            <FiChevronRight />
          </button>
        </div>
      }
    >
      {loading ? (
        <p className="text-sm text-gray-500">Loading...</p>
      ) : (
        <>
          <div className="divide-y border rounded-lg">
            {games.map((g) => {
              const v = values[g.id] ?? "";
              const isSaved = !!saved[g.id];
              const dirty = v !== (saved[g.id] ?? "");
              return (
                <div key={g.id} className="flex items-center gap-3 p-3">
                  <div className="flex-1 min-w-0">
                    <p className="font-bold text-gray-800 truncate">{g.name}</p>
                    <p className="text-xs text-gray-400">
                      {g.time} · Prev day: <span className="font-mono font-semibold text-gray-600">{prevDay[g.id] || "--"}</span>
                    </p>
                  </div>
                  <span
                    className={`hidden sm:inline text-xs font-semibold px-2 py-0.5 rounded-full ${
                      dirty ? "bg-amber-100 text-amber-700" : isSaved ? "bg-emerald-100 text-emerald-700" : "bg-gray-100 text-gray-500"
                    }`}
                  >
                    {dirty ? "Unsaved" : isSaved ? "Declared" : "Pending"}
                  </span>
                  <input
                    inputMode="numeric"
                    value={v}
                    onChange={(e) => setValues((s) => ({ ...s, [g.id]: cleanDigits(e.target.value) }))}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        saveOne(g);
                      }
                    }}
                    placeholder="--"
                    className={`${inputCls} w-20 text-center font-mono text-xl font-bold`}
                    aria-label={`${g.name} result`}
                  />
                  <button className={btnPrimary} onClick={() => saveOne(g)} disabled={savingId !== null || !dirty}>
                    {savingId === g.id ? "..." : "Publish"}
                  </button>
                </div>
              );
            })}
          </div>
          <div className="flex justify-end mt-4">
            <button className={btnPrimary} onClick={saveAll} disabled={savingId !== null || changedIds.length === 0}>
              {savingId === "all" ? "Publishing..." : `Publish all changes (${changedIds.length})`}
            </button>
          </div>
        </>
      )}
    </Card>
  );
}

// ─── Month editor: one game, every day of a month (for old records) ───

function MonthEditor({ games }: { games: CustomGame[] }) {
  const now = new Date();
  const [gameId, setGameId] = useState(games[0]?.id ?? "");
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [existing, setExisting] = useState<Record<string, Record<string, string>>>({});
  const [values, setValues] = useState<Record<string, string>>({});
  const [loadedKey, setLoadedKey] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const key = `${gameId}|${year}|${month}`;
  const loading = loadedKey !== key;

  const daysInMonth = new Date(year, month, 0).getDate();
  const dates = useMemo(
    () =>
      Array.from({ length: daysInMonth }, (_, i) =>
        `${year}-${String(month).padStart(2, "0")}-${String(i + 1).padStart(2, "0")}`
      ),
    [year, month, daysInMonth]
  );

  useEffect(() => {
    let cancelled = false;
    loadResultMonth(year, month)
      .then((data) => {
        if (cancelled) return;
        setExisting(data);
        const v: Record<string, string> = {};
        for (const d of dates) v[d] = data[d]?.[gameId] ?? "";
        setValues(v);
        setLoadedKey(`${gameId}|${year}|${month}`);
      })
      .catch(() => toast.error("Failed to load month"));
    return () => {
      cancelled = true;
    };
  }, [year, month, gameId, dates]);

  const changed = dates.filter((d) => (values[d] ?? "") !== (existing[d]?.[gameId] ?? ""));
  const game = games.find((g) => g.id === gameId);

  async function save() {
    const bad = changed.find((d) => values[d] && !isValidResult(values[d]));
    if (bad) return toast.error(`${bad}: result must be 2 digits`);
    setSaving(true);
    try {
      const n = await saveGameMonth(gameId, Object.fromEntries(changed.map((d) => [d, values[d] ?? ""])), existing);
      await revalidateSite();
      const fresh = await loadResultMonth(year, month);
      setExisting(fresh);
      toast.success(`${n} day(s) saved for ${game?.name}`);
    } catch {
      toast.error("Failed to save month");
    } finally {
      setSaving(false);
    }
  }

  function shiftMonth(dir: -1 | 1) {
    const d = new Date(year, month - 1 + dir, 1);
    setYear(d.getFullYear());
    setMonth(d.getMonth() + 1);
  }

  const firstWeekday = new Date(year, month - 1, 1).getDay();

  return (
    <Card
      title="Monthly chart editor"
      description="Fill or correct a whole month for one game. Use Tab to move between days."
      actions={
        <button className={btnPrimary} onClick={save} disabled={saving || changed.length === 0}>
          {saving ? "Saving..." : `Save month (${changed.length})`}
        </button>
      }
    >
      <div className="flex flex-wrap items-center gap-2 mb-4">
        <select className={`${inputCls} w-auto`} value={gameId} onChange={(e) => setGameId(e.target.value)}>
          {games.map((g) => (
            <option key={g.id} value={g.id}>
              {g.name} ({g.time})
            </option>
          ))}
        </select>
        <button className={btnSecondary} onClick={() => shiftMonth(-1)} aria-label="Previous month">
          <FiChevronLeft />
        </button>
        <select className={`${inputCls} w-auto`} value={month} onChange={(e) => setMonth(Number(e.target.value))}>
          {MONTHS.map((m, i) => (
            <option key={m} value={i + 1}>
              {m}
            </option>
          ))}
        </select>
        <input
          type="number"
          className={`${inputCls} w-24`}
          value={year}
          onChange={(e) => setYear(Number(e.target.value) || now.getFullYear())}
        />
        <button className={btnSecondary} onClick={() => shiftMonth(1)} aria-label="Next month">
          <FiChevronRight />
        </button>
      </div>

      {loading ? (
        <p className="text-sm text-gray-500">Loading...</p>
      ) : (
        <div className="grid grid-cols-7 gap-1.5 md:gap-2">
          {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
            <div key={d} className="text-center text-[11px] font-semibold uppercase text-gray-400">
              {d}
            </div>
          ))}
          {Array.from({ length: firstWeekday }).map((_, i) => (
            <div key={`pad-${i}`} />
          ))}
          {dates.map((d) => {
            const v = values[d] ?? "";
            const dirty = v !== (existing[d]?.[gameId] ?? "");
            return (
              <label
                key={d}
                className={`flex flex-col items-center rounded-lg border p-1 md:p-2 ${
                  dirty ? "border-amber-400 bg-amber-50" : v ? "border-emerald-200 bg-emerald-50/50" : "border-gray-200"
                }`}
              >
                <span className="text-[11px] font-bold text-gray-500">{Number(d.slice(8))}</span>
                <input
                  inputMode="numeric"
                  value={v}
                  onChange={(e) => setValues((s) => ({ ...s, [d]: cleanDigits(e.target.value) }))}
                  placeholder="--"
                  className="w-full text-center font-mono text-base md:text-lg font-bold bg-transparent outline-none"
                  aria-label={`${game?.name} ${d}`}
                />
              </label>
            );
          })}
        </div>
      )}
    </Card>
  );
}
