-- Know-Your-Size guide per product (Step 63): admin-defined measurement
-- ranges per size, e.g. { size: "L", chestMin: 40, chestMax: 42,
-- heightMin: 165, heightMax: 180 }. Null = use the standard chart.
ALTER TABLE products ADD COLUMN IF NOT EXISTS size_guide jsonb;
