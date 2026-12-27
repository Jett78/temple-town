"use client";

import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Ruler, Trash2, X, Plus } from "lucide-react";
import { apiClient } from "@/lib/api-client";
import { API_ROUTES } from "@/config/api-routes";
import { showSuccess, showError } from "@/lib/toast-helper";
import { revalidateCompanyProfile } from "@/actions/revalidate-action";
import type { SizeGuideRow } from "@/lib/size-guide";

interface GuideRowState {
  size: string;
  chestMin: string;
  chestMax: string;
  heightMin: string;
  heightMax: string;
  weightMin: string;
  weightMax: string;
  shoulder: string;
  length: string;
  sleeve: string;
}

const emptyRow = (size = ""): GuideRowState => ({
  size,
  chestMin: "",
  chestMax: "",
  heightMin: "",
  heightMax: "",
  weightMin: "",
  weightMax: "",
  shoulder: "",
  length: "",
  sleeve: "",
});

const STANDARD_CHEST: Record<string, [string, string]> = {
  XS: ["32", "35"],
  S: ["35", "38"],
  M: ["38", "40"],
  L: ["40", "42"],
  XL: ["42", "44"],
  "2XL": ["44", "46"],
  "3XL": ["46", "48"],
};

const toState = (rows?: SizeGuideRow[] | null): GuideRowState[] =>
  (rows ?? []).map((r) => ({
    size: r.size,
    chestMin: r.chestMin?.toString() ?? "",
    chestMax: r.chestMax?.toString() ?? "",
    heightMin: r.heightMin?.toString() ?? "",
    heightMax: r.heightMax?.toString() ?? "",
    weightMin: r.weightMin?.toString() ?? "",
    weightMax: r.weightMax?.toString() ?? "",
    shoulder: r.shoulder?.toString() ?? "",
    length: r.length?.toString() ?? "",
    sleeve: r.sleeve?.toString() ?? "",
  }));

/**
 * Store-wide size guide editor (Step 65) — lives on Dashboard -> Products
 * beside Add New. One chart for the whole store, saved on the company
 * profile; the product-page "Know your size" finder uses it for every
 * product. Empty guide = the finder falls back to the standard chart.
 */
export function SizeGuideButton() {
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [profileId, setProfileId] = useState<string | null>(null);
  const [rows, setRows] = useState<GuideRowState[]>([]);

  useEffect(() => {
    if (!open) return;
    (async () => {
      setLoading(true);
      try {
        const res = await apiClient<any>(API_ROUTES.COMPANY_PROFILE, { isAuthenticated: true });
        const profile = (res as any)?.data ?? res;
        setProfileId(profile?.id ?? null);
        setRows(toState(profile?.sizeGuide));
      } catch {
        showError("Failed to load the size guide");
      } finally {
        setLoading(false);
      }
    })();
  }, [open ]);

  const fillStandard = () => {
    setRows(
      Object.keys(STANDARD_CHEST).map((sz) => {
        const row = emptyRow(sz);
        row.chestMin = STANDARD_CHEST[sz]![0];
        row.chestMax = STANDARD_CHEST[sz]![1];
        return row;
      }),
    );
  };

  const handleSave = async () => {
    if (!profileId) {
      showError("Company profile not found — set up the company profile first");
      return;
    }
    const n = (v: string) => {
      const x = parseFloat(v);
      return Number.isFinite(x) && x > 0 ? x : undefined;
    };
    const payload = rows
      .map((r) => ({
        size: r.size.trim(),
        chestMin: n(r.chestMin),
        chestMax: n(r.chestMax),
        heightMin: n(r.heightMin),
        heightMax: n(r.heightMax),
        weightMin: n(r.weightMin),
        weightMax: n(r.weightMax),
        shoulder: n(r.shoulder),
        length: n(r.length),
        sleeve: n(r.sleeve),
      }))
      .filter(
        (r) =>
          r.size &&
          [r.chestMin, r.chestMax, r.heightMin, r.heightMax, r.weightMin, r.weightMax, r.shoulder, r.length, r.sleeve].some(
            (v) => v !== undefined,
          ),
      );
    setSaving(true);
    try {
      await apiClient(`${API_ROUTES.COMPANY_PROFILE}/${profileId}`, {
        method: "PUT",
        isAuthenticated: true,
        body: JSON.stringify({ sizeGuide: payload }),
      });
      showSuccess(
        payload.length > 0
          ? "Size guide saved — the Know Your Size finder now uses your chart"
          : "Size guide cleared — the finder will use the standard chart",
      );
      queryClient.invalidateQueries({ queryKey: ["company-profile"] });
      queryClient.invalidateQueries({ queryKey: ["company-profile-size-guide"] });
      // The storefront reads the profile through a tagged server fetch —
      // bust it so product pages pick up the new guide immediately.
      await revalidateCompanyProfile();
      setOpen(false);
    } catch (e: any) {
      showError(e?.message || "Failed to save the size guide");
    } finally {
      setSaving(false);
    }
  };

  const numCls =
    "h-9 w-full rounded-lg border border-slate-200 bg-slate-50 px-2 text-center text-sm text-slate-900 outline-none transition-colors focus:border-slate-900 focus:bg-white";

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex items-center gap-2 rounded-md border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-700 duration-200 hover:bg-slate-50"
      >
        <Ruler className="size-4" />
        <span>Size Guide</span>
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => setOpen(false)}
        >
          <div
            className="max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl sm:p-8"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-base font-semibold text-slate-900">Size guide — Know Your Size</h3>
                <p className="mt-1 max-w-lg text-xs text-slate-500">
                  One chart for the whole store. A shopper is recommended the size whose ranges fit
                  ALL their measurements — e.g. chest 40–42 and height 165–180 → size L. A range
                  left blank doesn't matter. Chest in <span className="font-medium">inches</span>,
                  height in <span className="font-medium">cm</span>, weight in{" "}
                  <span className="font-medium">kg</span>. Leave the guide empty to use the standard
                  chart.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-full p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-900"
                aria-label="Close"
              >
                <X className="size-4" />
              </button>
            </div>

            <div className="mt-6">
              {rows.length > 0 && !loading && (
                <div className="grid grid-cols-[56px_1.2fr_1.2fr_1.2fr_0.7fr_0.7fr_0.7fr_32px] items-center gap-3 px-3 pb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  <span>Size</span>
                  <span className="text-center">Chest (in)</span>
                  <span className="text-center">Height (cm)</span>
                  <span className="text-center">Weight (kg)</span>
                  <span className="text-center">Shoulder</span>
                  <span className="text-center">Length</span>
                  <span className="text-center">Sleeve</span>
                  <span />
                </div>
              )}
              <div className="space-y-2">
              {loading ? (
                <p className="py-6 text-center text-sm text-slate-400">Loading…</p>
              ) : rows.length === 0 ? (
                <p className="rounded-md border border-dashed border-slate-200 px-4 py-3 text-xs text-slate-400">
                  No rows yet. Add a row per size, or fill the standard chart and adjust it.
                </p>
              ) : (
                rows.map((row, i) => {
                  const set =
                    (field: keyof GuideRowState) => (e: React.ChangeEvent<HTMLInputElement>) =>
                      setRows((prev) =>
                        prev.map((r, ri) => (ri === i ? { ...r, [field]: e.target.value } : r)),
                      );
                  return (
                    <div
                      key={i}
                      className="grid grid-cols-[56px_1.2fr_1.2fr_1.2fr_0.7fr_0.7fr_0.7fr_32px] items-center gap-3 rounded-xl border border-slate-200 px-3 py-2.5 transition-colors hover:border-slate-300"
                    >
                      <input
                        value={row.size}
                        onChange={set("size")}
                        placeholder="L"
                        className="h-9 w-full rounded-lg border border-slate-900 bg-slate-900 px-2 text-center text-sm font-bold uppercase text-white outline-none"
                      />
                      <div className="flex items-center gap-1.5">
                        <input type="number" value={row.chestMin} onChange={set("chestMin")} placeholder="40" className={numCls} />
                        –
                        <input type="number" value={row.chestMax} onChange={set("chestMax")} placeholder="42" className={numCls} />
                      </div>
                      <div className="flex items-center gap-1.5">
                        <input type="number" value={row.heightMin} onChange={set("heightMin")} placeholder="165" className={numCls} />
                        –
                        <input type="number" value={row.heightMax} onChange={set("heightMax")} placeholder="180" className={numCls} />
                      </div>
                      <div className="flex items-center gap-1.5">
                        <input type="number" value={row.weightMin} onChange={set("weightMin")} placeholder="60" className={numCls} />
                        –
                        <input type="number" value={row.weightMax} onChange={set("weightMax")} placeholder="75" className={numCls} />
                      </div>
                      <input type="number" value={row.shoulder} onChange={set("shoulder")} placeholder="18" className={numCls} />
                      <input type="number" value={row.length} onChange={set("length")} placeholder="26" className={numCls} />
                      <input type="number" value={row.sleeve} onChange={set("sleeve")} placeholder="24" className={numCls} />
                      <button
                        type="button"
                        onClick={() => setRows((prev) => prev.filter((_, ri) => ri !== i))}
                        aria-label={`Remove size ${row.size || i + 1}`}
                        className="flex size-8 items-center justify-center rounded-full text-slate-400 transition-colors hover:bg-red-50 hover:text-red-600"
                      >
                        <Trash2 className="size-4" />
                      </button>
                    </div>
                  );
                })
              )}
              </div>
            </div>

            <div className="mt-5 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setRows((prev) => [...prev, emptyRow()])}
                className="rounded-md border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                <span className="flex items-center gap-1"><Plus className="size-3.5" /> Add size row</span>
              </button>
              <button
                type="button"
                onClick={fillStandard}
                className="rounded-md border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Fill standard chart
              </button>
              <button
                type="button"
                onClick={handleSave}
                disabled={saving || loading}
                className="ml-auto rounded-lg bg-slate-900 px-5 py-2.5 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
              >
                {saving ? "Saving…" : "Save size guide"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
