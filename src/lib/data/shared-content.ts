import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import { resolveMediaUrls } from "./resolve-media";

/** career_timeline, certificates, and service_categories are shared
 * between the Home page and the About Doctor page -- one source of truth
 * for the doctor's career facts, edited in one place. */

export const getAllCareerTimeline = cache(async () => {
  const supabase = await createClient();
  const { data } = await supabase.from("career_timeline").select("*").order("sort_order", { ascending: true });
  if (!data) return [];
  const urls = await resolveMediaUrls(supabase, data.map((t) => t.icon_media_id));
  return data.map((t) => ({ ...t, icon_url: t.icon_media_id ? urls[t.icon_media_id] ?? null : null }));
});

export const getPublishedCareerTimeline = cache(async () => {
  const all = await getAllCareerTimeline();
  return all.filter((t) => t.status === "published");
});

export const getAllCertificates = cache(async () => {
  const supabase = await createClient();
  const { data } = await supabase.from("certificates").select("*").order("sort_order", { ascending: true });
  if (!data) return [];
  const urls = await resolveMediaUrls(supabase, data.map((c) => c.image_media_id));
  return data.map((c) => ({ ...c, image_url: c.image_media_id ? urls[c.image_media_id] ?? null : null }));
});

export const getPublishedCertificates = cache(async () => {
  const all = await getAllCertificates();
  return all.filter((c) => c.status === "published");
});

export const getAllServiceCategories = cache(async () => {
  const supabase = await createClient();
  const { data } = await supabase.from("service_categories").select("*").order("sort_order", { ascending: true });
  if (!data) return [];
  const urls = await resolveMediaUrls(supabase, data.flatMap((c) => [c.image_media_id, c.icon_media_id]));
  return data.map((c) => ({
    ...c,
    image_url: c.image_media_id ? urls[c.image_media_id] ?? null : null,
    icon_url: c.icon_media_id ? urls[c.icon_media_id] ?? null : null,
  }));
});

export const getPublishedServiceCategories = cache(async () => {
  const all = await getAllServiceCategories();
  return all.filter((c) => c.status === "published");
});
