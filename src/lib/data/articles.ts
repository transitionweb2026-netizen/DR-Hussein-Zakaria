import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import { resolveMediaUrls } from "./resolve-media";

const ID = "00000000-0000-0000-0000-000000000001";

export const getArticlesPageContent = cache(async () => {
  const supabase = await createClient();
  const { data } = await supabase.from("articles_page_content").select("*").eq("id", ID).maybeSingle();
  if (!data) return null;
  const urls = await resolveMediaUrls(supabase, [data.hero_background_media_id]);
  return { ...data, hero_background_url: data.hero_background_media_id ? urls[data.hero_background_media_id] ?? null : null };
});

export const getAllArticles = cache(async () => {
  const supabase = await createClient();
  const { data } = await supabase.from("articles").select("*").order("sort_order", { ascending: true });
  if (!data) return [];
  const urls = await resolveMediaUrls(supabase, data.map((a) => a.image_media_id));
  return data.map((a) => ({ ...a, image_url: a.image_media_id ? urls[a.image_media_id] ?? null : null }));
});

export const getPublishedArticles = cache(async () => {
  const all = await getAllArticles();
  return all.filter((a) => a.status === "published");
});

/** The single is_featured=true row (enforced by a partial unique index),
 * if it's also published; otherwise null so the frontend can fall back
 * gracefully instead of assuming one always exists. */
export const getFeaturedArticle = cache(async () => {
  const published = await getPublishedArticles();
  return published.find((a) => a.is_featured) ?? null;
});

export const getNonFeaturedPublishedArticles = cache(async () => {
  const published = await getPublishedArticles();
  return published.filter((a) => !a.is_featured);
});
