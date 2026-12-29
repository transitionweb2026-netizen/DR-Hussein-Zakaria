"use client";

/** Leaves room under the Storage limit for container overhead and for
 * encoders that land slightly above the bitrate they were asked for. */
const TARGET_FILL = 0.9;
const AUDIO_BITRATE = 128_000;
/** Below this the picture is too poor to publish. */
const MIN_VIDEO_BITRATE = 400_000;
const MAX_VIDEO_BITRATE = 8_000_000;

function shortSideFor(bitrate: number) {
  if (bitrate >= 2_000_000) return 1080;
  if (bitrate >= 1_000_000) return 720;
  return 480;
}

/**
 * Re-encodes a video in the browser (WebCodecs) so that it fits under
 * `maxBytes`, keeping the audio. Throws an Error with a message fit to show
 * the admin when the browser or the file makes that impossible -- it never
 * returns a file over the limit or one that silently lost its sound.
 */
export async function compressVideo(
  file: File,
  maxBytes: number,
  onProgress?: (pct: number) => void
): Promise<File> {
  if (typeof VideoEncoder === "undefined") {
    throw new Error("This browser can't compress video. Open this page in an up-to-date Chrome or Edge and try again.");
  }

  // Loaded on demand: only an oversized video needs it.
  const { ALL_FORMATS, BlobSource, BufferTarget, Conversion, Input, Mp4OutputFormat, Output, Quality } = await import(
    "mediabunny"
  );

  let fill = TARGET_FILL;
  for (let attempt = 0; attempt < 3; attempt++) {
    const input = new Input({ source: new BlobSource(file), formats: ALL_FORMATS });
    try {
      if (!(await input.canRead())) throw new Error("This video format can't be read. Export it as MP4 and try again.");

      const videoTrack = await input.getPrimaryVideoTrack();
      if (!videoTrack) throw new Error("This file has no video in it.");
      const audioTrack = await input.getPrimaryAudioTrack();
      const duration = await input.computeDuration();

      const totalBitrate = (maxBytes * fill * 8) / duration;
      const videoBitrate = Math.min(MAX_VIDEO_BITRATE, Math.floor(totalBitrate - (audioTrack ? AUDIO_BITRATE : 0)));
      if (!(videoBitrate >= MIN_VIDEO_BITRATE)) {
        throw new Error("This video is too long to fit the upload limit at a good quality. Shorten it, or use a YouTube/Vimeo link.");
      }

      const width = await videoTrack.getDisplayWidth();
      const height = await videoTrack.getDisplayHeight();
      const shortSide = Math.min(width, height, shortSideFor(videoBitrate));

      const target = new BufferTarget();
      const conversion = await Conversion.init({
        input,
        // fastStart puts the index first, so the site can start playback
        // before the whole file has downloaded.
        output: new Output({ format: new Mp4OutputFormat({ fastStart: "in-memory" }), target }),
        tracks: "primary",
        video: {
          codec: "avc",
          quality: new Quality({ bitrate: videoBitrate }),
          forceTranscode: true,
          ...(width >= height ? { height: shortSide } : { width: shortSide }),
        },
        audio: { quality: new Quality({ bitrate: AUDIO_BITRATE }), forceTranscode: true },
        showWarnings: false,
      });

      const used = conversion.utilizedTracks;
      if (!conversion.isValid || !used.includes(videoTrack) || (audioTrack && !used.includes(audioTrack))) {
        throw new Error("This browser can't convert this video. Try an up-to-date Chrome or Edge, or export it as an H.264 MP4.");
      }

      conversion.onProgress = (p) => onProgress?.(Math.min(99, Math.round(p * 100)));
      await conversion.execute();

      const buffer = target.buffer;
      if (!buffer) throw new Error("Compressing the video failed. Try again.");
      if (buffer.byteLength <= maxBytes) {
        const name = `${file.name.replace(/\.[^.]*$/, "")}.mp4`;
        return new File([buffer], name, { type: "video/mp4" });
      }
      // Overshot: aim lower by however much it missed.
      fill *= (maxBytes / buffer.byteLength) * 0.9;
    } finally {
      input.dispose();
    }
  }
  throw new Error("Couldn't compress this video enough to upload it. Shorten it, or use a YouTube/Vimeo link.");
}
