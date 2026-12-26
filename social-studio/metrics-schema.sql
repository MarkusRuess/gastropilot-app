CREATE TABLE public.social_studio_observations (
 brand text NOT NULL CHECK (brand IN ('judith','friedrich','markus','mira','park')),
 business_id uuid NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
 owner_user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
 post_id text NOT NULL CHECK (length(post_id) BETWEEN 1 AND 160 AND post_id !~ '[;\r\n]'),
 platform text NOT NULL CHECK (platform IN ('Instagram','Facebook','TikTok','YouTube','Google','X','Threads','Website')),
 published_at timestamptz NOT NULL,
 measured_at timestamptz NOT NULL CHECK (measured_at >= published_at),
 views bigint CHECK (views>=0 AND views<=9007199254740991),
 clicks bigint CHECK (clicks>=0 AND clicks<=9007199254740991),
 goal text NOT NULL CHECK (length(goal) BETWEEN 1 AND 80 AND goal !~ '[;\r\n]'),
 actions bigint CHECK (actions>=0 AND actions<=9007199254740991),
 avg_seconds numeric CHECK (avg_seconds>=0 AND avg_seconds<=86400),
 duration_seconds numeric CHECK (duration_seconds>0 AND duration_seconds<=86400),
 hook text NOT NULL DEFAULT '' CHECK (length(hook)<=250 AND hook !~ '[;\r\n]'),
 source_label text NOT NULL CHECK (length(source_label) BETWEEN 1 AND 180),
 PRIMARY KEY (brand, business_id, owner_user_id, platform, post_id, published_at, measured_at)
);
ALTER TABLE public.social_studio_observations ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.social_studio_observations FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.social_studio_observations TO authenticated;
CREATE POLICY social_studio_owner_reads ON public.social_studio_observations FOR SELECT TO authenticated
 USING (
  (SELECT auth.uid()) = owner_user_id
  AND EXISTS (SELECT 1 FROM public.business_members m WHERE m.user_id=(SELECT auth.uid()) AND m.business_id=social_studio_observations.business_id AND m.role='owner')
 );
CREATE INDEX social_studio_observations_owner_recent ON public.social_studio_observations(owner_user_id,brand,measured_at DESC);
