"use client";

import * as React from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  matchSizeGuide,
  recommendFromChart,
  type SizeGuideRow,
} from "@/lib/size-guide";

const STORAGE_KEY = "tt-size-finder-v1";

interface SizeFinderModalProps {
  sizes: string[];
  /** Admin-defined guide from the dashboard; null = standard chart. */
  sizeGuide?: SizeGuideRow[] | null;
  onClose: () => void;
  onSelect: (size: string) => void;
}

export function SizeFinderModal({ sizes, sizeGuide, onClose, onSelect }: SizeFinderModalProps) {
  const [weight, setWeight] = React.useState("");
  const [heightMode, setHeightMode] = React.useState<"cm" | "ft">("cm");
  const [heightCm, setHeightCm] = React.useState("");
  const [heightFt, setHeightFt] = React.useState("");
  const [heightIn, setHeightIn] = React.useState("");
  const [chestMode, setChestMode] = React.useState<"in" | "cm">("in");
  const [chest, setChest] = React.useState("");

  // Prefill from the last time the shopper used the finder.
  React.useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const saved = JSON.parse(raw);
      if (saved.weight) setWeight(String(saved.weight));
      if (saved.heightCm) setHeightCm(String(saved.heightCm));
      if (saved.chestIn) setChest(String(saved.chestIn));
    } catch {
      /* ignore */
    }
  }, []);

  const weightKg = parseFloat(weight);
  const heightCmValue =
    heightMode === "cm"
      ? parseFloat(heightCm)
      : (parseFloat(heightFt) || 0) * 30.48 + (parseFloat(heightIn) || 0) * 2.54;
  const chestInValue = chestMode === "in" ? parseFloat(chest) : parseFloat(chest) / 2.54;
  const chestInRounded = Math.round(chestInValue * 10) / 10;

  const valid =
    weightKg >= 30 &&
    weightKg <= 250 &&
    heightCmValue >= 120 &&
    heightCmValue <= 230 &&
    chestInValue >= 26 &&
    chestInValue <= 65;

  const guideRows = (sizeGuide ?? []).filter((r) => r && r.size);
  const filled = weightKg > 0 && heightCmValue > 0 && chestInValue > 0;
  // Out-of-range measurements still get the nearest size: clamp each
  // value into the chart range instead of showing nothing.
  const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));
  const rawRecommendation = filled
    ? guideRows.length > 0
      ? matchSizeGuide(guideRows, { weightKg: clamp(weightKg, 30, 250), heightCm: clamp(heightCmValue, 120, 230), chestIn: clamp(chestInRounded, 26, 65), availableSizes: sizes })
      : recommendFromChart({ weightKg: clamp(weightKg, 30, 250), heightCm: clamp(heightCmValue, 120, 230), chestIn: clamp(chestInRounded, 26, 65), availableSizes: sizes })
    : null;
  const recommendation = rawRecommendation
    ? valid
      ? rawRecommendation
      : { ...rawRecommendation, notes: ["Your measurements are outside the usual range — showing the nearest size. Check the chest unit (inches/cm) if this looks wrong.", ...rawRecommendation.notes] }
    : null;

  // Switching units converts the typed value instead of silently
  // re-interpreting it (40 typed in inches must become ~102 in cm).
  const switchChestMode = (mode: "in" | "cm") => {
    if (mode === chestMode) return;
    const n = parseFloat(chest);
    if (Number.isFinite(n) && n > 0) {
      setChest(mode === "cm" ? String(Math.round(n * 2.54)) : String(Math.round((n / 2.54) * 10) / 10));
    }
    setChestMode(mode);
  };
  const switchHeightMode = (mode: "cm" | "ft") => {
    if (mode === heightMode) return;
    if (mode === "ft") {
      const cm = parseFloat(heightCm);
      if (Number.isFinite(cm) && cm > 0) {
        const totalIn = cm / 2.54;
        setHeightFt(String(Math.floor(totalIn / 12)));
        setHeightIn(String(Math.round(totalIn % 12)));
      }
    } else {
      const ft = parseFloat(heightFt) || 0;
      const inch = parseFloat(heightIn) || 0;
      if (ft > 0 || inch > 0) setHeightCm(String(Math.round(ft * 30.48 + inch * 2.54)));
    }
    setHeightMode(mode);
  };

  const handleSelect = () => {
    if (!recommendation) return;
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ weight: weightKg, heightCm: Math.round(heightCmValue), chestIn: chestInRounded }),
      );
    } catch {
      /* ignore */
    }
    onSelect(recommendation.size);
  };

  const inputCls =
    "h-11 w-full border border-black bg-white/60 px-3 text-sm text-gray-900 outline-none transition-colors focus:border-black";
  const labelCls = "text-[11px] font-semibold uppercase tracking-[0.15em] text-gray-900";
  const toggleBtn = (active: boolean) =>
    cn(
      "px-2.5 py-1 text-[11px] font-medium uppercase tracking-wide transition-colors",
      active ? "bg-black text-white" : "text-gray-500 hover:text-gray-900",
    );

  return createPortal(
    <div
      className="fixed inset-0 z-[90] flex items-center justify-center bg-black/30 p-4 backdrop-blur-md"
      onClick={(e) => {
        e.stopPropagation();
        onClose();
      }}
    >
      <div
        className="max-h-[92vh] w-full max-w-md overflow-y-auto rounded-3xl border border-white/60 bg-white/75 shadow-2xl backdrop-blur-2xl p-6 sm:p-8"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between">
          <div>
            <h2 className="text-base font-semibold uppercase tracking-[0.15em] text-gray-900">
              Know your size
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-gray-500">
              Tell us a little about you and we&apos;ll pick the size that fits best.
            </p>
          </div>
          <button
            onClick={onClose}
            aria-label="Close"
            className="p-1 text-gray-400 transition-colors hover:text-gray-900"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-6 space-y-5">
          {/* Weight */}
          <div>
            <label className={labelCls}>Weight</label>
            <div className="mt-2 flex items-center gap-2">
              <input
                type="number"
                inputMode="decimal"
                min={30}
                max={250}
                value={weight}
                onChange={(e) => setWeight(e.target.value)}
                placeholder="e.g. 70"
                className={inputCls}
              />
              <span className="w-8 text-sm text-gray-500">kg</span>
            </div>
          </div>

          {/* Height */}
          <div>
            <div className="flex items-center justify-between">
              <label className={labelCls}>Height</label>
              <div className="flex border border-gray-300">
                <button type="button" className={toggleBtn(heightMode === "cm")} onClick={() => switchHeightMode("cm")}>
                  cm
                </button>
                <button type="button" className={toggleBtn(heightMode === "ft")} onClick={() => switchHeightMode("ft")}>
                  ft / in
                </button>
              </div>
            </div>
            <div className="mt-2">
              {heightMode === "cm" ? (
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    inputMode="decimal"
                    min={120}
                    max={230}
                    value={heightCm}
                    onChange={(e) => setHeightCm(e.target.value)}
                    placeholder="e.g. 170"
                    className={inputCls}
                  />
                  <span className="w-8 text-sm text-gray-500">cm</span>
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    inputMode="numeric"
                    min={3}
                    max={7}
                    value={heightFt}
                    onChange={(e) => setHeightFt(e.target.value)}
                    placeholder="5"
                    className={inputCls}
                  />
                  <span className="text-sm text-gray-500">ft</span>
                  <input
                    type="number"
                    inputMode="decimal"
                    min={0}
                    max={11}
                    value={heightIn}
                    onChange={(e) => setHeightIn(e.target.value)}
                    placeholder="7"
                    className={inputCls}
                  />
                  <span className="text-sm text-gray-500">in</span>
                </div>
              )}
            </div>
          </div>

          {/* Chest */}
          <div>
            <div className="flex items-center justify-between">
              <label className={labelCls}>Chest</label>
              <div className="flex border border-gray-300">
                <button type="button" className={toggleBtn(chestMode === "in")} onClick={() => switchChestMode("in")}>
                  inches
                </button>
                <button type="button" className={toggleBtn(chestMode === "cm")} onClick={() => switchChestMode("cm")}>
                  cm
                </button>
              </div>
            </div>
            <div className="mt-2 flex items-center gap-2">
              <input
                type="number"
                inputMode="decimal"
                value={chest}
                onChange={(e) => setChest(e.target.value)}
                placeholder={chestMode === "in" ? "e.g. 40" : "e.g. 102"}
                className={inputCls}
              />
              <span className="w-8 text-sm text-gray-500">{chestMode === "in" ? "in" : "cm"}</span>
            </div>
            <p className="mt-1.5 text-[11px] leading-relaxed text-gray-400">
              Measure around the fullest part of your chest, under your arms.
            </p>
          </div>
        </div>

        {/* Recommendation */}
        {recommendation ? (
          <div className="mt-7 border border-gray-900 px-5 py-5 text-center">
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-gray-500">
              Your recommended size
            </p>
            <p className="mt-2 text-4xl font-semibold uppercase tracking-wide text-gray-900">
              {recommendation.size}
            </p>
            <ul className="mt-3 space-y-1">
              {recommendation.notes.map((n) => (
                <li key={n} className="text-xs leading-relaxed text-gray-500">
                  {n}
                </li>
              ))}
            </ul>
            <button
              onClick={handleSelect}
              className="mt-5 h-12 w-full bg-black text-xs font-medium uppercase tracking-[0.2em] text-white transition-colors hover:bg-gray-900"
            >
              Select size {recommendation.size}
            </button>
            <p className="mt-3 text-[11px] text-gray-400">
              Recommended for a relaxed fit. Between sizes? We suggest sizing up.
            </p>
          </div>
        ) : (
          <p className="mt-7 border border-dashed border-gray-300 px-5 py-4 text-center text-xs leading-relaxed text-gray-400">
            {filled
              ? "No size found for these measurements. Check your weight, height and chest (and the inches/cm unit) and try again."
              : "Enter your weight, height and chest and your size will appear here automatically."}
          </p>
        )}
      </div>
    </div>,
    document.body,
  );
}
