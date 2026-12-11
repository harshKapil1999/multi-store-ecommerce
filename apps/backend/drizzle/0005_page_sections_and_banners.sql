ALTER TABLE "category" ADD COLUMN "pageSections" jsonb;--> statement-breakpoint
ALTER TABLE "store" ADD COLUMN "catalogSections" jsonb;--> statement-breakpoint
-- Convert existing section images into real, store-owned library banners once.
INSERT INTO billboard (_id,"storeId",title,subtitle,"imageUrl","ctaText","ctaLink","order","isActive")
SELECT left(md5('section-banner:' || s._id || ':' || (section->>'id')),24),s._id,
  left(coalesce(section->>'title','Store banner'),200),section->>'subtitle',CASE WHEN left(section->>'imageUrl',1)='/' THEN 'https://shop.crabtile.com'||(section->>'imageUrl') ELSE section->>'imageUrl' END,
  section->>'buttonLabel',section->>'ctaLink',coalesce((section->>'order')::int,0),true
FROM store s CROSS JOIN LATERAL jsonb_array_elements(coalesce(s."homeSections",'[]'::jsonb)) section
WHERE section->>'type' IN ('hero','story') AND coalesce(section->>'imageUrl','')<>'' AND coalesce(jsonb_array_length(section->'billboardIds'),0)=0
ON CONFLICT (_id) DO NOTHING;
--> statement-breakpoint
UPDATE store s SET "homeSections"=(
 SELECT coalesce(jsonb_agg(CASE WHEN section->>'type' IN ('hero','story') AND coalesce(section->>'imageUrl','')<>'' AND coalesce(jsonb_array_length(section->'billboardIds'),0)=0
 THEN section || jsonb_build_object('billboardIds',jsonb_build_array(left(md5('section-banner:' || s._id || ':' || (section->>'id')),24))) ELSE section END ORDER BY ordinal),'[]'::jsonb)
 FROM jsonb_array_elements(coalesce(s."homeSections",'[]'::jsonb)) WITH ORDINALITY AS items(section,ordinal)
);
--> statement-breakpoint
-- The classic welcome area used to render outside the section controls.
UPDATE store s SET "homeSections"=jsonb_build_array(jsonb_build_object('id','welcome','type','hero','title',s.name,'subtitle',coalesce(s.description,''),'buttonLabel','Shop all products','ctaLink','/'||s.slug||'/products','billboardIds',coalesce(s."homeBillboards",'[]'::jsonb),'isVisible',true,'order',0)) ||
  (SELECT coalesce(jsonb_agg(section || jsonb_build_object('order',ordinal) ORDER BY ordinal),'[]'::jsonb) FROM jsonb_array_elements(coalesce(s."homeSections",'[]'::jsonb)) WITH ORDINALITY AS items(section,ordinal))
WHERE coalesce(s.theme->>'template','classic')<>'chai' AND jsonb_array_length(coalesce(s."homeSections",'[]'::jsonb))<12 AND NOT EXISTS (SELECT 1 FROM jsonb_array_elements(coalesce(s."homeSections",'[]'::jsonb)) section WHERE section->>'type' IN ('hero','banner'));
