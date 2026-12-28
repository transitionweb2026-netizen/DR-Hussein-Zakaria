import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import { resolveMediaUrls } from "./resolve-media";

const ID = "00000000-0000-0000-0000-000000000001";

export const getAboutPageContent = cache(async () => {
  const supabase = await createClient();
  const { data } = await supabase.from("about_page_content").select("*").eq("id", ID).maybeSingle();
  if (!data) return null;
  const urls = await resolveMediaUrls(supabase, [data.doctor_image_media_id, data.hero_background_media_id]);
  return {
    ...data,
    doctor_image_url: data.doctor_image_media_id ? urls[data.doctor_image_media_id] ?? null : null,
    hero_background_url: data.hero_background_media_id ? urls[data.hero_background_media_id] ?? null : null,
  };
});

export const getAboutTimelineSection = cache(async () => {
  const supabase = await createClient();
  const { data } = await supabase.from("about_timeline_section").select("*").eq("id", ID).maybeSingle();
  return data;
});

export const getAboutCertificatesSection = cache(async () => {
  const supabase = await createClient();
  const { data } = await supabase.from("about_certificates_section").select("*").eq("id", ID).maybeSingle();
  return data;
});

export const getAboutSpecialtiesSection = cache(async () => {
  const supabase = await createClient();
  const { data } = await supabase.from("about_specialties_section").select("*").eq("id", ID).maybeSingle();
  return data;
});

export const getAboutVideoIntro = cache(async () => {
  const supabase = await createClient();
  const { data } = await supabase.from("about_video_intro").select("*").eq("id", ID).maybeSingle();
  if (!data) return null;
  const urls = await resolveMediaUrls(supabase, [data.thumbnail_media_id]);
  return { ...data, thumbnail_url: data.thumbnail_media_id ? urls[data.thumbnail_media_id] ?? null : null };
});

export const getAboutStatsSection = cache(async () => {
  const supabase = await createClient();
  const { data } = await supabase.from("about_stats_section").select("*").eq("id", ID).maybeSingle();
  return data;
});

export const getAllAboutEducation = cache(async () => {
  const supabase = await createClient();
  const { data } = await supabase.from("about_education").select("*").order("sort_order", { ascending: true });
  return data ?? [];
});

export const getPublishedAboutEducation = cache(async () => {
  const all = await getAllAboutEducation();
  return all.filter((e) => e.status === "published");
});
