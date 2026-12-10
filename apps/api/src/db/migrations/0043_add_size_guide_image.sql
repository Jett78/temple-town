-- Size-chart image on the company profile (Step 67), uploaded from
-- Dashboard -> Products -> Size Guide.
ALTER TABLE company_profiles ADD COLUMN IF NOT EXISTS size_guide_image_url varchar(500);
