"use client";

import { Upload, DetailedError } from "tus-js-client";
import { createClient } from "@/lib/supabase/client";
import { compressVideo } from "./compress-video";

// Supabase's resumable-upload endpoint requires every chunk except the
// last to be exactly this size.
const CHUNK_SIZE = 6 * 1024 * 1024;

// The project's Storage "Upload file size limit": one byte more is refused
// with 413. Bigger videos are compressed to fit first. If the limit is
// raised in Supabase (needs a paid plan), raise this to match.
const MAX_UPLOAD_BYTES = 50 * 1024 * 1024;

// A dropped connection can leave a request hanging with no error at all,
// so an upload that stops moving for this long is restarted from the last
// chunk the server has.
const STALL_MS = 60_000;
const MAX_STALLS = 5;

// Supabase drops unfinished uploads after 24h.
const RESUMABLE_FOR_MS = 23 * 60 * 60 * 1000;

export type UploadPhase = "compressing" | "uploading";

function slugifyFilename(name: string) {
  const dot = name.lastIndexOf(".");
  const base = dot > 0 ? name.slice(0, dot) : name;
  const ext = dot > 0 ? name.slice(dot) : "";
  const slug = base
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 60);
  return `${slug || "file"}${ext.toLowerCase()}`;
}

function friendlyError(err: Error | DetailedError): string {
  const status = err instanceof DetailedError ? err.originalResponse?.getStatus() : undefined;
  if (status === 413) {
    return "This video is larger than the project's Storage upload limit. Raise it in Supabase → Project Settings → Storage (\"Upload file size limit\"), or paste a YouTube/Vimeo link in the Video URL field instead.";
  }
  if (status === 401 || status === 403) {
    return "Your session expired or you're not signed in as an admin. Reload the page and try again.";
  }
  return err.message || "Upload failed. Check your connection and try again.";
}

type SupabaseBrowserClient = ReturnType<typeof createClient>;

/** Sends the file and resolves to the Storage path it ended up at. */
async function sendToStorage(
  supabase: SupabaseBrowserClient,
  file: File,
  folder: string,
  onProgress: (pct: number) => void
): Promise<{ path: string } | { error: string }> {
  let path = `${folder}/${crypto.randomUUID()}-${slugifyFilename(file.name)}`;
  const metadata: Record<string, string> = {
    bucketName: "media",
    objectName: path,
    contentType: file.type || "video/mp4",
    cacheControl: "3600",
  };

  const error = await new Promise<string | null>((resolve) => {
    let lastActivity = Date.now();
    let stalls = 0;

    const finish = (result: string | null) => {
      clearInterval(watchdog);
      resolve(result);
    };

    const upload = new Upload(file, {
      endpoint: `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/upload/resumable`,
      retryDelays: [0, 3000, 5000, 10000, 20000, 30000, 30000],
      headers: {
        apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
        "x-upsert": "false",
      },
      // Asked for on every request, not once: getSession() renews the token
      // when it is about to expire, so a slow upload can outlive it.
      onBeforeRequest: async (req) => {
        const { data } = await supabase.auth.getSession();
        if (data.session) req.setHeader("authorization", `Bearer ${data.session.access_token}`);
      },
      // The default also gives up at once while the browser is offline;
      // a short drop should be waited out instead.
      onShouldRetry: (err) => {
        const status = err.originalResponse?.getStatus() ?? 0;
        return status < 400 || status >= 500 || status === 409 || status === 423 || status === 429;
      },
      removeFingerprintOnSuccess: true,
      chunkSize: CHUNK_SIZE,
      metadata,
      onError: (err) => finish(friendlyError(err)),
      onProgress: (sent, total) => {
        lastActivity = Date.now();
        onProgress(total > 0 ? Math.round((sent / total) * 100) : 0);
      },
      onChunkComplete: () => {
        stalls = 0;
      },
      onSuccess: () => finish(null),
    });

    const watchdog = setInterval(() => {
      if (Date.now() - lastActivity < STALL_MS) return;
      lastActivity = Date.now();
      void upload.abort();
      if (++stalls > MAX_STALLS) {
        finish("The connection keeps dropping. Check your internet, then pick the same file again.");
        return;
      }
      upload.start();
    }, 5000);

    upload
      .findPreviousUploads()
      .catch(() => [])
      .then((uploads) => {
        const previous = uploads.find(
          (u) =>
            u.metadata.objectName?.startsWith(`${folder}/`) &&
            Date.now() - new Date(u.creationTime).getTime() < RESUMABLE_FOR_MS
        );
        if (previous) {
          // The server stores a resumed upload under its original name, so
          // that is the path to record -- not the one generated above.
          path = previous.metadata.objectName;
          metadata.objectName = path;
          upload.resumeFromPreviousUpload(previous);
        }
        upload.start();
      });
  });

  if (error) {
    // The last response can get lost after the server stored the whole file.
    const { data } = await supabase.storage.from("media").info(path);
    if (data?.size !== file.size) return { error };
  }
  return { path };
}

/**
 * Uploads a video File straight from the browser to the "media" Storage
 * bucket, bypassing Next.js Server Actions entirely for the file bytes.
 * A file over the Storage limit is compressed in the browser first. The
 * transfer uses Supabase's resumable (TUS) protocol: 6MB chunks that
 * survive a flaky connection and report real progress. RLS is unchanged --
 * the same is_admin() policies on the "media" bucket that already govern
 * image uploads apply here too, evaluated against the admin's own access
 * token. Only the resulting URL (a short string) is later sent through a
 * Server Action to update the target row.
 */
export async function uploadVideoFromBrowser(
  original: File,
  folder: string,
  onProgress: (phase: UploadPhase, pct: number) => void
): Promise<{ id: string; url: string } | { error: string }> {
  if (original.size === 0) return { error: "No file selected." };

  const supabase = createClient();
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) {
    return { error: "Your session expired. Reload the page and sign in again." };
  }

  let file = original;
  if (file.size > MAX_UPLOAD_BYTES) {
    onProgress("compressing", 0);
    try {
      file = await compressVideo(original, MAX_UPLOAD_BYTES, (pct) => onProgress("compressing", pct));
    } catch (err) {
      return { error: err instanceof Error && err.message ? err.message : "Compressing the video failed. Try again." };
    }
  }

  onProgress("uploading", 0);
  const sent = await sendToStorage(supabase, file, folder, (pct) => onProgress("uploading", pct));
  if ("error" in sent) return sent;
  const { path } = sent;

  const { data: row, error: insertError } = await supabase
    .from("media")
    .insert({
      bucket: "media",
      path,
      folder,
      filename: file.name,
      mime_type: file.type || "video/mp4",
      size_bytes: file.size,
      alt_text: { en: "", ar: "" },
      uploaded_by: userData.user.id,
    })
    .select("id")
    .single();

  if (insertError || !row) {
    await supabase.storage.from("media").remove([path]);
    return { error: insertError?.message ?? "Could not save media record." };
  }

  return { id: row.id, url: `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/media/${path}` };
}
