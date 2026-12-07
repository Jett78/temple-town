-- Banner image for collections (Step 38). Idempotent.
ALTER TABLE collections ADD COLUMN IF NOT EXISTS image_key varchar(500);
