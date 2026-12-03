"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { FiList, FiMail, FiGrid, FiCheckCircle, FiPhoneCall, FiSearch, FiExternalLink, FiClock } from "react-icons/fi";
import { getContactMessages } from "@/lib/admin-api";
import { loadGames, loadResultDay } from "@/lib/cms-client";
import type { CustomGame } from "@/lib/cms-types";
import { PageHeader } from "@/components/admin/ui";

function istToday(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

export default function AdminDashboardPage() {
  const [games, setGames] = useState<CustomGame[]>([]);
  const [today, setToday] = useState<Record<string, string>>({});
  const [unread, setUnread] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      loadGames().then((g) => setGames(g.filter((x) => x.isActive !== false))),
      loadResultDay(istToday()).then(setToday),
      getContactMessages()
        .then((m) => setUnread(m.filter((x) => !x.isRead).length))
        .catch(() => setUnread(null)),
    ])
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const declared = games.filter((g) => today[g.id]).length;
  const pending = games.filter((g) => !today[g.id]);

  return (
    <div>
      <PageHeader
        title="Dashboard"
        subtitle={`Today (IST): ${istToday()}`}
        actions={
          <a href="/" target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 text-sm font-medium text-blue-600 hover:underline">
            View website <FiExternalLink size={14} />
          </a>
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatCard icon={<FiCheckCircle size={22} />} label="Declared today" value={loading ? "…" : `${declared}/${games.length}`} color="green" />
        <StatCard icon={<FiClock size={22} />} label="Pending today" value={loading ? "…" : String(pending.length)} color="amber" />
        <StatCard icon={<FiGrid size={22} />} label="Active games" value={loading ? "…" : String(games.length)} color="blue" />
        <StatCard icon={<FiMail size={22} />} label="Unread messages" value={unread === null ? "--" : String(unread)} color="purple" />
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        <section className="lg:col-span-2 bg-white rounded-xl shadow-sm border border-gray-200 p-4 md:p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold text-gray-800">Today&apos;s results</h2>
            <Link href="/admin/results" className="text-sm font-semibold text-emerald-600 hover:underline">
              Declare results →
            </Link>
          </div>
          {loading ? (
            <p className="text-sm text-gray-500">Loading...</p>
          ) : games.length === 0 ? (
            <p className="text-sm text-gray-500">
              No games yet.{" "}
              <Link href="/admin/games" className="text-blue-600 hover:underline">
                Add your first game
              </Link>
            </p>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
              {games.map((g) => (
                <Link
                  key={g.id}
                  href="/admin/results"
                  className={`rounded-lg border p-3 text-center transition-colors hover:border-[#1e3a5f] ${
                    today[g.id] ? "border-emerald-200 bg-emerald-50/50" : "border-gray-200"
                  }`}
                >
                  <p className="text-xs font-bold uppercase text-gray-600 truncate">{g.name}</p>
                  <p className="text-2xl font-mono font-extrabold mt-1">
                    {today[g.id] ? <span className="text-emerald-600">{today[g.id]}</span> : <span className="text-gray-300">--</span>}
                  </p>
                  <p className="text-[11px] text-gray-400 mt-0.5">{g.time}</p>
                </Link>
              ))}
            </div>
          )}
        </section>

        <section className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 md:p-6">
          <h2 className="text-lg font-bold text-gray-800 mb-4">Quick actions</h2>
          <div className="space-y-2">
            <QuickLink href="/admin/results" icon={<FiList />} label="Declare / edit results" />
            <QuickLink href="/admin/games" icon={<FiGrid />} label="Manage games" />
            <QuickLink href="/admin/khaiwal" icon={<FiPhoneCall />} label="Edit khaiwal chart" />
            <QuickLink href="/admin/seo" icon={<FiSearch />} label="Edit homepage SEO" />
            <QuickLink href="/admin/contacts" icon={<FiMail />} label="Read messages" />
          </div>
        </section>
      </div>
    </div>
  );
}

function QuickLink({ href, icon, label }: { href: string; icon: React.ReactNode; label: string }) {
  return (
    <Link href={href} className="flex items-center gap-3 px-3 py-2.5 rounded-lg border border-gray-200 text-sm font-medium text-gray-700 hover:bg-gray-50 hover:border-[#1e3a5f]">
      <span className="text-[#1e3a5f]">{icon}</span>
      {label}
    </Link>
  );
}

function StatCard({ icon, label, value, color }: { icon: React.ReactNode; label: string; value: string; color: "blue" | "green" | "amber" | "purple" }) {
  const colors = {
    blue: "bg-blue-50 text-blue-600",
    green: "bg-emerald-50 text-emerald-600",
    amber: "bg-amber-50 text-amber-600",
    purple: "bg-purple-50 text-purple-600",
  };
  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 md:p-5">
      <div className="flex items-center gap-3 mb-2">
        <div className={`p-2 rounded-lg ${colors[color]}`}>{icon}</div>
        <span className="text-xs md:text-sm font-medium text-gray-600">{label}</span>
      </div>
      <p className="text-2xl font-bold text-gray-800">{value}</p>
    </div>
  );
}
