"use client";

import { useEffect, useState, FormEvent } from "react";
import toast from "react-hot-toast";
import { FiEdit2, FiTrash2, FiPlus, FiArrowUp, FiArrowDown, FiExternalLink } from "react-icons/fi";
import { deleteGame, loadGames, revalidateSite, saveGame } from "@/lib/cms-client";
import { normalizeTime, slugify, type CustomGame } from "@/lib/cms-types";
import { Card, Field, PageHeader, Toggle, btnDanger, btnPrimary, btnSecondary, inputCls } from "@/components/admin/ui";

type FormState = {
  id?: string;
  name: string;
  slug: string;
  time: string;
  displayOrder: number;
  isActive: boolean;
  showOnHomepage: boolean;
  description: string;
};

const EMPTY: FormState = {
  name: "",
  slug: "",
  time: "",
  displayOrder: 0,
  isActive: true,
  showOnHomepage: true,
  description: "",
};

export default function AdminGamesPage() {
  const [games, setGames] = useState<CustomGame[]>([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState<FormState>(EMPTY);
  const [slugTouched, setSlugTouched] = useState(false);
  const [saving, setSaving] = useState(false);

  async function refresh() {
    setLoading(true);
    try {
      setGames(await loadGames());
    } catch {
      toast.error("Failed to load games");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadGames()
      .then(setGames)
      .catch(() => toast.error("Failed to load games"))
      .finally(() => setLoading(false));
  }, []);

  function startNew() {
    setForm({ ...EMPTY, displayOrder: (games.at(-1)?.displayOrder ?? 0) + 1 });
    setSlugTouched(false);
  }

  function startEdit(g: CustomGame) {
    setForm({
      id: g.id,
      name: g.name,
      slug: g.slug,
      time: g.time,
      displayOrder: g.displayOrder ?? 0,
      isActive: g.isActive !== false,
      showOnHomepage: g.showOnHomepage !== false,
      description: g.description ?? "",
    });
    setSlugTouched(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const name = form.name.trim();
    const slug = slugify(form.slug || name);
    const time = normalizeTime(form.time);
    if (!name) return toast.error("Game name is required");
    if (!slug) return toast.error("Slug is required");
    if (!time) return toast.error("Time must look like 06:15 PM");
    if (games.some((g) => g.slug === slug && g.id !== form.id)) {
      return toast.error(`Slug "${slug}" is already used by another game`);
    }

    setSaving(true);
    try {
      await saveGame({
        id: form.id,
        name: name.toUpperCase(),
        slug,
        time,
        displayOrder: Number(form.displayOrder) || 0,
        isActive: form.isActive,
        showOnHomepage: form.showOnHomepage,
        description: form.description.trim(),
      });
      await revalidateSite();
      toast.success(form.id ? "Game updated" : "Game added");
      setForm(EMPTY);
      setSlugTouched(false);
      refresh();
    } catch {
      toast.error("Failed to save game");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(g: CustomGame) {
    if (!window.confirm(`Delete ${g.name}? Its old results stay in the database but will no longer be shown.`)) return;
    try {
      await deleteGame(g.id);
      await revalidateSite();
      toast.success("Game deleted");
      if (form.id === g.id) setForm(EMPTY);
      refresh();
    } catch {
      toast.error("Failed to delete game");
    }
  }

  async function quickToggle(g: CustomGame, key: "isActive" | "showOnHomepage") {
    try {
      await saveGame({ ...g, [key]: !(g[key] !== false) });
      await revalidateSite();
      refresh();
    } catch {
      toast.error("Failed to update");
    }
  }

  async function move(index: number, dir: -1 | 1) {
    const target = index + dir;
    if (target < 0 || target >= games.length) return;
    const a = games[index];
    const b = games[target];
    try {
      await Promise.all([
        saveGame({ ...a, displayOrder: b.displayOrder }),
        saveGame({ ...b, displayOrder: a.displayOrder === b.displayOrder ? a.displayOrder + dir : a.displayOrder }),
      ]);
      await revalidateSite();
      refresh();
    } catch {
      toast.error("Failed to reorder");
    }
  }

  return (
    <div>
      <PageHeader
        title="Games"
        subtitle="Your own games. They show in the “Fast Result” table on the homepage, get a chart page at /chart/<slug>, and appear in Results entry."
        actions={
          <button onClick={startNew} className={btnSecondary}>
            <FiPlus /> New game
          </button>
        }
      />

      <div className="grid lg:grid-cols-[380px_1fr] gap-6 items-start">
        <Card title={form.id ? `Edit ${form.name}` : "Add game"}>
          <form onSubmit={handleSubmit} className="space-y-4">
            <Field label="Game name">
              <input
                className={inputCls}
                value={form.name}
                onChange={(e) => {
                  const name = e.target.value;
                  setForm((f) => ({ ...f, name, slug: slugTouched ? f.slug : slugify(name) }));
                }}
                placeholder="e.g. RAJ SHREE"
                required
              />
            </Field>
            <Field label="URL slug" hint={`Chart page: /chart/${form.slug || "your-slug"}`}>
              <input
                className={inputCls}
                value={form.slug}
                onChange={(e) => {
                  setSlugTouched(true);
                  setForm((f) => ({ ...f, slug: e.target.value }));
                }}
                onBlur={() => setForm((f) => ({ ...f, slug: slugify(f.slug) }))}
                placeholder="raj-shree"
              />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Result time (IST)" hint="e.g. 06:15 PM">
                <input
                  className={inputCls}
                  value={form.time}
                  onChange={(e) => setForm((f) => ({ ...f, time: e.target.value }))}
                  onBlur={() => setForm((f) => ({ ...f, time: normalizeTime(f.time) ?? f.time }))}
                  placeholder="06:15 PM"
                  required
                />
              </Field>
              <Field label="Display order">
                <input
                  type="number"
                  className={inputCls}
                  value={form.displayOrder}
                  onChange={(e) => setForm((f) => ({ ...f, displayOrder: Number(e.target.value) }))}
                />
              </Field>
            </div>
            <Field label="Short description (optional)" hint="Shown on the game's chart page for SEO">
              <textarea
                className={`${inputCls} resize-none`}
                rows={2}
                value={form.description}
                onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              />
            </Field>
            <div className="flex flex-col gap-2">
              <Toggle checked={form.isActive} onChange={(v) => setForm((f) => ({ ...f, isActive: v }))} label="Active" />
              <Toggle
                checked={form.showOnHomepage}
                onChange={(v) => setForm((f) => ({ ...f, showOnHomepage: v }))}
                label="Show on homepage"
              />
            </div>
            <div className="flex gap-2">
              <button type="submit" className={`${btnPrimary} flex-1`} disabled={saving}>
                {saving ? "Saving..." : form.id ? "Update game" : "Add game"}
              </button>
              {form.id && (
                <button type="button" className={btnSecondary} onClick={() => setForm(EMPTY)}>
                  Cancel
                </button>
              )}
            </div>
          </form>
        </Card>

        <Card title={`All games (${games.length})`}>
          {loading ? (
            <p className="text-sm text-gray-500">Loading...</p>
          ) : games.length === 0 ? (
            <p className="text-sm text-gray-500">No games yet. Add your first game on the left.</p>
          ) : (
            <div className="overflow-x-auto -mx-4 md:mx-0">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-xs uppercase text-gray-500 border-b">
                    <th className="py-2 px-2">Order</th>
                    <th className="py-2 px-2">Game</th>
                    <th className="py-2 px-2">Time</th>
                    <th className="py-2 px-2">Active</th>
                    <th className="py-2 px-2">Homepage</th>
                    <th className="py-2 px-2 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {games.map((g, i) => (
                    <tr key={g.id} className="border-b last:border-0">
                      <td className="py-2 px-2 whitespace-nowrap">
                        <button className="p-1 text-gray-400 hover:text-gray-700 disabled:opacity-30" disabled={i === 0} onClick={() => move(i, -1)} aria-label="Move up">
                          <FiArrowUp />
                        </button>
                        <button className="p-1 text-gray-400 hover:text-gray-700 disabled:opacity-30" disabled={i === games.length - 1} onClick={() => move(i, 1)} aria-label="Move down">
                          <FiArrowDown />
                        </button>
                      </td>
                      <td className="py-2 px-2">
                        <div className="font-bold text-gray-800">{g.name}</div>
                        <a href={`/chart/${g.slug}`} target="_blank" rel="noreferrer" className="text-xs text-blue-600 inline-flex items-center gap-1 hover:underline">
                          /chart/{g.slug} <FiExternalLink size={10} />
                        </a>
                      </td>
                      <td className="py-2 px-2 font-mono whitespace-nowrap">{g.time}</td>
                      <td className="py-2 px-2">
                        <Toggle checked={g.isActive !== false} onChange={() => quickToggle(g, "isActive")} label="" />
                      </td>
                      <td className="py-2 px-2">
                        <Toggle checked={g.showOnHomepage !== false} onChange={() => quickToggle(g, "showOnHomepage")} label="" />
                      </td>
                      <td className="py-2 px-2 text-right whitespace-nowrap">
                        <button className={btnSecondary} onClick={() => startEdit(g)}>
                          <FiEdit2 size={14} />
                        </button>{" "}
                        <button className={btnDanger} onClick={() => handleDelete(g)} aria-label={`Delete ${g.name}`}>
                          <FiTrash2 size={14} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
