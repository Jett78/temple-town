-- Store-wide size guide on the company profile (Step 65). One chart for
-- all products, edited from Dashboard -> Products -> Size Guide.
ALTER TABLE company_profiles ADD COLUMN IF NOT EXISTS size_guide jsonb;
