import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import { resolveMediaUrls } from "./resolve-media";

const SETTINGS_ID = "00000000-0000-0000-0000-000000000001";

export const getSiteSettings = cache(async () => {
  const supabase = await createClient();
  const { data } = await supabase.from("site_settings").select("*").eq("id", SETTINGS_ID).maybeSingle();
  if (!data) return null;

  const urls = await resolveMediaUrls(supabase, [
    data.logo_media_id,
    data.favicon_media_id,
    data.default_hero_bg_media_id,
  ]);

  return {
    ...data,
    logo_url: data.logo_media_id ? urls[data.logo_media_id] ?? null : null,
    favicon_url: data.favicon_media_id ? urls[data.favicon_media_id] ?? null : null,
    default_hero_bg_url: data.default_hero_bg_media_id ? urls[data.default_hero_bg_media_id] ?? null : null,
  };
});

async function getAllSocialLinksResolved() {
  const supabase = await createClient();
  const { data } = await supabase.from("social_links").select("*").order("sort_order", { ascending: true });
  if (!data) return [];
  const urls = await resolveMediaUrls(supabase, data.map((s) => s.icon_media_id));
  return data.map((s) => ({ ...s, icon_url: s.icon_media_id ? urls[s.icon_media_id] ?? null : null }));
}

export const getActiveSocialLinks = cache(async () => {
  const all = await getAllSocialLinksResolved();
  // A row whose URL is still the "#" placeholder (no real profile entered
  // yet) would render as a dead icon that just opens a blank tab, so only
  // links with a real http(s) URL are shown publicly.
  return all.filter((s) => s.is_active && /^https?:\/\//.test(s.url ?? ""));
});

export const getAllSocialLinks = cache(async () => {
  return getAllSocialLinksResolved();
});

export const getActiveNavItems = cache(async () => {
  const supabase = await createClient();
  const { data } = await supabase
    .from("nav_items")
    .select("*")
    .eq("is_active", true)
    .order("sort_order", { ascending: true });
  return data ?? [];
});

export const getAllNavItems = cache(async () => {
  const supabase = await createClient();
  const { data } = await supabase.from("nav_items").select("*").order("sort_order", { ascending: true });
  return data ?? [];
});

export const getPageSeo = cache(async (pageKey: string) => {
  const supabase = await createClient();
  const { data } = await supabase.from("page_seo").select("*").eq("page_key", pageKey).maybeSingle();
  if (!data) return null;

  const urls = await resolveMediaUrls(supabase, [data.og_image_media_id]);
  return {
    ...data,
    og_image_url: data.og_image_media_id ? urls[data.og_image_media_id] ?? null : null,
  };
});

export const getAllPageSeo = cache(async () => {
  const supabase = await createClient();
  const { data } = await supabase.from("page_seo").select("*").order("page_key", { ascending: true });
  const rows = data ?? [];

  const urls = await resolveMediaUrls(supabase, rows.map((row) => row.og_image_media_id));
  return rows.map((row) => ({
    ...row,
    og_image_url: row.og_image_media_id ? urls[row.og_image_media_id] ?? null : null,
  }));
});

export const getFinalCtaContent = cache(async () => {
  const supabase = await createClient();
  const { data } = await supabase.from("final_cta_content").select("*").eq("id", SETTINGS_ID).maybeSingle();
  return data;
});

export const getFooterContent = cache(async () => {
  const supabase = await createClient();
  const { data } = await supabase.from("footer_content").select("*").eq("id", SETTINGS_ID).maybeSingle();
  return data;
});
