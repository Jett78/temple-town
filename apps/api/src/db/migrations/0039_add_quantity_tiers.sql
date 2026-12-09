-- Quantity-based bulk pricing tiers per product (Step 60).
-- [{ "minQty": 10, "price": 1000 }] = at 10+ pcs of the product in one
-- order (sizes/colours pooled), the unit price becomes 1000.
ALTER TABLE products ADD COLUMN IF NOT EXISTS quantity_tiers jsonb;
