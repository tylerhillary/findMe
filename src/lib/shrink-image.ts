import { MAX_WORK_PHOTO_CHARS } from "./work-limits";

/**
 * Shrinks a photo to at most 900px on its longest side and saves it as a low-quality JPEG,
 * stepping the quality down until it's small (about 120 KB or less). Plenty for showing work,
 * cheap to store and fast to load on mobile data.
 */
export async function shrink(file: File, maxSide = 900): Promise<string> {
  const img = await createImageBitmap(file);
  const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(img.width * scale);
  canvas.height = Math.round(img.height * scale);
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#fff"; // transparent PNGs would otherwise turn black
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  for (const q of [0.55, 0.45, 0.35, 0.28]) {
    const url = canvas.toDataURL("image/jpeg", q);
    if (url.length <= MAX_WORK_PHOTO_CHARS) return url;
  }
  if (maxSide > 500) return shrink(file, 600);
  throw new Error("too large");
}
