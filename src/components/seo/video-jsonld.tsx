import { JsonLd } from "./json-ld";
import { pickLocale } from "@/lib/i18n-content";
import type { Bilingual } from "@/lib/supabase/database.types";

type VideoRow = {
  id: string;
  title: Bilingual;
  description: Bilingual;
  thumbnail_url: string | null;
  video_url: string | null;
  video_provider: string | null;
  duration: string | null;
  created_at: string;
};

/** "M:SS" / "H:MM:SS" (as typed in the CMS) → ISO 8601 duration; anything
 * else is omitted rather than guessed. */
function isoDuration(value: string | null) {
  const m = value?.trim().match(/^(?:(\d+):)?(\d{1,2}):(\d{2})$/);
  if (!m) return undefined;
  const [, h, min, sec] = m;
  return `PT${h ? `${Number(h)}H` : ""}${Number(min)}M${Number(sec)}S`;
}

/** schema.org VideoObject for each published video shown on the page,
 * built only from real CMS fields: title, description, thumbnail, the
 * file/embed URL, and the date the video was added to the site. */
export function VideoListJsonLd({ videos, locale }: { videos: VideoRow[]; locale: string }) {
  const objects = videos
    .filter((v) => v.thumbnail_url && v.video_url)
    .map((v) => {
      const duration = isoDuration(v.duration);
      return {
        "@context": "https://schema.org",
        "@type": "VideoObject",
        name: pickLocale(v.title, locale),
        description: pickLocale(v.description, locale) || pickLocale(v.title, locale),
        thumbnailUrl: v.thumbnail_url,
        uploadDate: v.created_at,
        inLanguage: locale,
        ...(v.video_provider === "mp4" ? { contentUrl: v.video_url } : { embedUrl: v.video_url }),
        ...(duration ? { duration } : {}),
      };
    });
  if (objects.length === 0) return null;
  return <JsonLd data={objects} />;
}
