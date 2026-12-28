import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import { resolveMediaUrls } from "./resolve-media";

const ID = "00000000-0000-0000-0000-000000000001";

export const getPatientStoriesPageContent = cache(async () => {
  const supabase = await createClient();
  const { data } = await supabase.from("patient_stories_page_content").select("*").eq("id", ID).maybeSingle();
  if (!data) return null;
  const urls = await resolveMediaUrls(supabase, [data.hero_background_media_id]);
  return { ...data, hero_background_url: data.hero_background_media_id ? urls[data.hero_background_media_id] ?? null : null };
});

export const getAllPatientStories = cache(async () => {
  const supabase = await createClient();
  const { data } = await supabase.from("patient_stories").select("*").order("sort_order", { ascending: true });
  if (!data) return [];
  const urls = await resolveMediaUrls(supabase, data.map((s) => s.image_media_id));
  return data.map((s) => ({ ...s, image_url: s.image_media_id ? urls[s.image_media_id] ?? null : null }));
});

export const getPublishedPatientStories = cache(async () => {
  const all = await getAllPatientStories();
  return all.filter((s) => s.status === "published");
});

export const getAllReviews = cache(async () => {
  const supabase = await createClient();
  const { data } = await supabase.from("reviews").select("*").order("sort_order", { ascending: true });
  if (!data) return [];
  const urls = await resolveMediaUrls(supabase, data.map((r) => r.avatar_media_id));
  return data.map((r) => ({ ...r, avatar_url: r.avatar_media_id ? urls[r.avatar_media_id] ?? null : null }));
});

export const getPublishedReviews = cache(async () => {
  const all = await getAllReviews();
  return all.filter((r) => r.status === "published");
});
