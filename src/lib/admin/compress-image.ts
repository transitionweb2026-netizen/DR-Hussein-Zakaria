"use client";

/** Images travel through a Server Action, whose whole request is capped at
 * 4MB (next.config.ts); this leaves room for the multipart overhead. */
const MAX_IMAGE_BYTES = 3.5 * 1024 * 1024;
const MAX_DIMENSIONS = [2560, 1920, 1280];

/** Returns the image as is when it is small enough, otherwise a WebP copy
 * scaled down until it is. Throws an Error with a displayable message. */
export async function compressImage(file: File): Promise<File> {
  if (file.size <= MAX_IMAGE_BYTES) return file;

  const bitmap = await createImageBitmap(file).catch(() => null);
  if (!bitmap) {
    throw new Error(`This image is ${(file.size / (1024 * 1024)).toFixed(1)}MB and this browser can't shrink it. Save it as JPG or PNG and try again.`);
  }

  try {
    for (const max of MAX_DIMENSIONS) {
      const scale = Math.min(1, max / Math.max(bitmap.width, bitmap.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(bitmap.width * scale);
      canvas.height = Math.round(bitmap.height * scale);
      canvas.getContext("2d")?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/webp", 0.85));
      if (blob && blob.size <= MAX_IMAGE_BYTES) {
        // A browser that can't write WebP hands back a PNG instead.
        const ext = blob.type === "image/webp" ? "webp" : "png";
        return new File([blob], `${file.name.replace(/\.[^.]*$/, "")}.${ext}`, { type: blob.type });
      }
    }
  } finally {
    bitmap.close();
  }
  throw new Error("Couldn't shrink this image enough to upload it. Try a smaller one.");
}

/** Runs an image field's Server Action on a form, shrinking its "file"
 * first. Resolves to a message to show, or null when it was saved. */
export async function submitImage(
  action: (formData: FormData) => Promise<void | { error: string }>,
  formData: FormData
): Promise<string | null> {
  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) return null;
  try {
    formData.set("file", await compressImage(file));
  } catch (err) {
    return err instanceof Error ? err.message : "Couldn't read this image.";
  }
  try {
    const result = await action(formData);
    return result?.error ?? null;
  } catch {
    return "Upload failed. Check your connection and try again.";
  }
}
