-- Banner call-to-action button label (Step 83), set from
-- Dashboard -> Banners. Title and redirect link already existed;
-- this adds the button text shown over the banner.
ALTER TABLE banners ADD COLUMN IF NOT EXISTS button_text varchar(100);
