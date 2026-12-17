-- Step 94: banner title optional (image-only banners allowed)
ALTER TABLE banners ALTER COLUMN title DROP NOT NULL;
