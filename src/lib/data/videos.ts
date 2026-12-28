import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import { resolveMediaUrls } from "./resolve-media";

const ID = "00000000-0000-0000-0000-000000000001";

export const getVideosPageContent = cache(async () => {
  const supabase = await createClient();
  const { data } = await supabase.from("videos_page_content").select("*").eq("id", ID).maybeSingle();
  if (!data) return null;
  const urls = await resolveMediaUrls(supabase, [data.hero_background_media_id]);
  return { ...data, hero_background_url: data.hero_background_media_id ? urls[data.hero_background_media_id] ?? null : null };
});

export const getAllVideos = cache(async () => {
  const supabase = await createClient();
  const { data } = await supabase.from("videos").select("*").order("sort_order", { ascending: true });
  if (!data) return [];
  const urls = await resolveMediaUrls(supabase, data.map((v) => v.thumbnail_media_id));
  return data.map((v) => ({
    ...v,
    thumbnail_url: v.thumbnail_media_id ? urls[v.thumbnail_media_id] ?? null : null,
  }));
});

export const getPublishedVideos = cache(async () => {
  const all = await getAllVideos();
  return all.filter((v) => v.status === "published");
});
