export const SIZE_ORDER = ["XS", "S", "M", "L", "XL", "2XL", "3XL"] as const;

/** Map the many ways a size can be labelled onto the canonical order. */
export function normalizeSize(label: string): string {
  const u = label.trim().toUpperCase().replace(/\s+/g, "");
  if (u === "XXL" || u === "2X" || u === "XLL") return "2XL";
  if (u === "XXXL" || u === "3X") return "3XL";
  if (u === "X-SMALL" || u === "EXTRA-SMALL") return "XS";
  if (u === "X-LARGE" || u === "EXTRA-LARGE" || u === "XLARGE") return "XL";
  if (u === "SMALL") return "S";
  if (u === "MEDIUM") return "M";
  if (u === "LARGE") return "L";
  return u;
}

export interface SizeGuideRow {
  size: string;
  chestMin?: number;
  chestMax?: number;
  heightMin?: number;
  heightMax?: number;
  weightMin?: number;
  weightMax?: number;
  /** Garment measurements (inches) shown in the size chart table. */
  shoulder?: number;
  length?: number;
  sleeve?: number;
}

export interface SizeMatch {
  /** The product's own size label to select. */
  size: string;
  notes: string[];
}

interface BodyInput {
  weightKg: number;
  heightCm: number;
  chestIn: number;
}

/**
 * Standard-chart recommendation (used when the product has no
 * admin-defined size guide): chest picks the base size, build (BMI)
 * and height adjust it, then it snaps to the nearest available size.
 */
export function recommendFromChart(input: BodyInput & { availableSizes: string[] }): SizeMatch | null {
  const { weightKg, heightCm, chestIn, availableSizes } = input;
  if (!(weightKg > 0) || !(heightCm > 0) || !(chestIn > 0) || availableSizes.length === 0) {
    return null;
  }

  let idx =
    chestIn < 35 ? 0 : chestIn < 38 ? 1 : chestIn < 40 ? 2 : chestIn < 42 ? 3 : chestIn < 44 ? 4 : chestIn < 46 ? 5 : 6;
  const notes: string[] = [`Your chest (${chestIn}") fits ${SIZE_ORDER[idx]}`];

  const bmi = weightKg / Math.pow(heightCm / 100, 2);
  if (bmi >= 28 && idx < 6) {
    idx += 1;
    notes.push("Moved up a size for your build, for a comfortable fit");
  } else if (bmi <= 18 && idx > 0) {
    idx -= 1;
    notes.push("Moved down a size for your slim build");
  }
  if (heightCm >= 188 && idx <= 2) {
    idx += 1;
    notes.push("Moved up a size for your height");
  }

  const avail = availableSizes
    .map((label) => ({ label, canon: normalizeSize(label) }))
    .filter((a) => (SIZE_ORDER as readonly string[]).includes(a.canon));
  if (avail.length === 0) return null;

  let best = avail[0]!;
  let bestDist = Math.abs(SIZE_ORDER.indexOf(best.canon as (typeof SIZE_ORDER)[number]) - idx);
  for (const a of avail.slice(1)) {
    const ai = SIZE_ORDER.indexOf(a.canon as (typeof SIZE_ORDER)[number]);
    const d = Math.abs(ai - idx);
    if (d < bestDist || (d === bestDist && ai > SIZE_ORDER.indexOf(best.canon as (typeof SIZE_ORDER)[number]))) {
      best = a;
      bestDist = d;
    }
  }
  if (best.canon !== SIZE_ORDER[idx]) {
    notes.push(`${SIZE_ORDER[idx]} is not available in this product — showing the nearest size`);
  }
  return { size: best.label, notes };
}

const inRange = (v: number, min?: number, max?: number) =>
  (min === undefined || v >= min) && (max === undefined || v <= max);

const rangeText = (min?: number, max?: number, unit = "") => {
  if (min !== undefined && max !== undefined) return `${min}–${max}${unit}`;
  if (min !== undefined) return `${min}${unit}+`;
  if (max !== undefined) return `up to ${max}${unit}`;
  return "";
};

const distToRange = (v: number, min?: number, max?: number) => {
  if (min === undefined && max === undefined) return Number.POSITIVE_INFINITY;
  if (min !== undefined && v < min) return min - v;
  if (max !== undefined && v > max) return v - max;
  return 0;
};

/**
 * Admin-guide matching: a row fully matches when every range the admin
 * set contains the shopper's measurement. Among full matches the most
 * specific (narrowest chest range) wins. With no full match, the row
 * whose chest range is closest wins, so the shopper always gets the
 * nearest size the guide offers.
 */
export function matchSizeGuide(
  guide: SizeGuideRow[],
  input: BodyInput & { availableSizes: string[] },
): SizeMatch | null {
  const { weightKg, heightCm, chestIn, availableSizes } = input;
  const labelByCanon = new Map<string, string>();
  for (const label of availableSizes) labelByCanon.set(normalizeSize(label), label);

  const rows = guide
    .map((row) => ({ row, label: labelByCanon.get(normalizeSize(row.size)) }))
    .filter((x): x is { row: SizeGuideRow; label: string } => !!x.label);
  if (rows.length === 0) return null;

  const full = rows.filter(
    ({ row }) =>
      inRange(chestIn, row.chestMin, row.chestMax) &&
      inRange(heightCm, row.heightMin, row.heightMax) &&
      inRange(weightKg, row.weightMin, row.weightMax),
  );

  if (full.length > 0) {
    const width = (r: SizeGuideRow) =>
      (r.chestMax ?? Number.POSITIVE_INFINITY) - (r.chestMin ?? Number.NEGATIVE_INFINITY);
    const best = [...full].sort((a, b) => width(a.row) - width(b.row))[0]!;
    const parts: string[] = [];
    const chest = rangeText(best.row.chestMin, best.row.chestMax, '"');
    if (chest) parts.push(`chest ${chest}`);
    const height = rangeText(best.row.heightMin, best.row.heightMax, " cm");
    if (height) parts.push(`height ${height}`);
    const weight = rangeText(best.row.weightMin, best.row.weightMax, " kg");
    if (weight) parts.push(`weight ${weight}`);
    return {
      size: best.label,
      notes: [`Size ${best.row.size} fits you${parts.length ? ` (${parts.join(", ")})` : ""} — set by the store's size guide`],
    };
  }

  let best = rows[0]!;
  let bestDist = distToRange(chestIn, best.row.chestMin, best.row.chestMax);
  for (const cand of rows.slice(1)) {
    const d = distToRange(chestIn, cand.row.chestMin, cand.row.chestMax);
    if (d < bestDist) {
      best = cand;
      bestDist = d;
    }
  }
  return {
    size: best.label,
    notes: [
      `Closest size in the store's guide for your chest (${chestIn}")`,
      "Your measurements fall outside the guide's exact ranges — between sizes, we suggest the larger one",
    ],
  };
}
