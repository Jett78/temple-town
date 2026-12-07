-- Step 33: banner video support.
-- A banner can now carry a video (S3 link from the Media library) that the
-- storefront plays in the same slot/size as the image. The image becomes
-- optional (poster / fallback when a video is set).
ALTER TABLE "banners" ADD COLUMN IF NOT EXISTS "video_url" varchar(500);
ALTER TABLE "banners" ALTER COLUMN "image_url" DROP NOT NULL;
