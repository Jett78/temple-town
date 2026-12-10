"use client";

import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Ruler } from "lucide-react";
import { apiClient } from "@/lib/api-client";
import { API_ROUTES } from "@/config/api-routes";
import { showSuccess, showError } from "@/lib/toast-helper";
import FileUpload from "@/components/ui/file-upload";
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
}

const emptyRow = (size = ""): GuideRowState => ({
  size,
  chestMin: "",
  chestMax: "",
  heightMin: "",
  heightMax: "",
  weightMin: "",
  weightMax: "",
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
  const [imageUrl, setImageUrl] = useState("");

  useEffect(() => {
    if (!open) return;
    (async () => {
      setLoading(true);
      try {
        const res = await apiClient<any>(API_ROUTES.COMPANY_PROFILE, { isAuthenticated: true });
        const profile = (res as any)?.data ?? res;
        setProfileId(profile?.id ?? null);
        setRows(toState(profile?.sizeGuide));
        setImageUrl(profile?.sizeGuideImageUrl ?? "");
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
      }))
      .filter(
        (r) =>
          r.size &&
          [r.chestMin, r.chestMax, r.heightMin, r.heightMax, r.weightMin, r.weightMax].some(
            (v) => v !== undefined,
          ),
      );
    setSaving(true);
    try {
      await apiClient(`${API_ROUTES.COMPANY_PROFILE}/${profileId}`, {
        method: "PUT",
        isAuthenticated: true,
        body: JSON.stringify({ sizeGuide: payload, sizeGuideImageUrl: imageUrl || null }),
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
    "w-16 rounded-md border border-slate-300 px-2 py-1.5 text-sm text-right focus:border-slate-500 focus:outline-none";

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
            className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-md bg-white p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Size guide — Know Your Size</h3>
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
                className="px-2 text-lg leading-none text-slate-400 hover:text-slate-700"
                aria-label="Close"
              >
                ✕
              </button>
            </div>

            <div className="mt-5 space-y-2">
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
                      className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-md border border-slate-200 px-3 py-2.5"
                    >
                      <input
                        value={row.size}
                        onChange={set("size")}
                        placeholder="L"
                        className="w-16 rounded-md border border-slate-300 px-2 py-1.5 text-sm font-semibold uppercase focus:border-slate-500 focus:outline-none"
                      />
                      <label className="flex items-center gap-1 text-xs text-slate-500">
                        Chest
                        <input type="number" value={row.chestMin} onChange={set("chestMin")} placeholder="40" className={numCls} />
                        –
                        <input type="number" value={row.chestMax} onChange={set("chestMax")} placeholder="42" className={numCls} />
                        in
                      </label>
                      <label className="flex items-center gap-1 text-xs text-slate-500">
                        Height
                        <input type="number" value={row.heightMin} onChange={set("heightMin")} placeholder="165" className={numCls} />
                        –
                        <input type="number" value={row.heightMax} onChange={set("heightMax")} placeholder="180" className={numCls} />
                        cm
                      </label>
                      <label className="flex items-center gap-1 text-xs text-slate-500">
                        Weight
                        <input type="number" value={row.weightMin} onChange={set("weightMin")} placeholder="60" className={numCls} />
                        –
                        <input type="number" value={row.weightMax} onChange={set("weightMax")} placeholder="75" className={numCls} />
                        kg
                      </label>
                      <button
                        type="button"
                        onClick={() => setRows((prev) => prev.filter((_, ri) => ri !== i))}
                        className="text-xs font-medium text-red-500 hover:text-red-700"
                      >
                        Remove
                      </button>
                    </div>
                  );
                })
              )}
            </div>

            <div className="mt-6 border-t border-slate-100 pt-5">
              <label className="block text-xs font-semibold uppercase tracking-wide text-slate-500">
                Size chart image
              </label>
              <p className="mt-1 text-xs text-slate-400">
                Shown in the Size Chart section below the description on every product page. Leave
                empty to use the built-in chart image.
              </p>
              <div className="mt-3">
                <FileUpload
                  defaultImage={imageUrl || undefined}
                  onSuccess={({ url }) => setImageUrl(url)}
                  returnType="url"
                  folder="size-guide"
                />
              </div>
              {imageUrl && (
                <button
                  type="button"
                  onClick={() => setImageUrl("")}
                  className="mt-2 text-xs font-medium text-red-500 hover:text-red-700"
                >
                  Remove image (use the built-in chart)
                </button>
              )}
            </div>

            <div className="mt-5 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setRows((prev) => [...prev, emptyRow()])}
                className="rounded-md border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                + Add size row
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
                className="ml-auto rounded-md bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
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
