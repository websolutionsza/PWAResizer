/**
 * Image loading and decoding: validation, EXIF-orientation-aware decoding
 * via createImageBitmap, and SVG rasterization with intrinsic-size parsing.
 * Runs entirely in the browser — nothing is ever uploaded.
 */

import { createCanvas } from "./render";
import type { LoadedImage } from "./types";

export const ACCEPTED_TYPES = [
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/svg+xml",
] as const;

export const ACCEPTED_EXTENSIONS = ["png", "jpg", "jpeg", "webp", "svg"];

export const HEIC_TYPES = [
  "image/heic",
  "image/heif",
  "image/heic-sequence",
  "image/heif-sequence",
];

/** Very large images can exhaust memory on low-end devices. */
export const MEGAPIXEL_WARN = 20;

export interface LoadResult {
  images: LoadedImage[];
  warnings: string[];
}

export function isHeic(file: File): boolean {
  if (HEIC_TYPES.includes(file.type)) return true;
  const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
  return ext === "heic" || ext === "heif";
}

export function isAccepted(file: File): boolean {
  if ((ACCEPTED_TYPES as readonly string[]).includes(file.type)) return true;
  if (file.type === "") {
    const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
    return ACCEPTED_EXTENSIONS.includes(ext);
  }
  return false;
}

export function validateFiles(files: File[]): { valid: File[]; warnings: string[] } {
  const valid: File[] = [];
  const warnings: string[] = [];
  for (const f of files) {
    if (isHeic(f)) {
      if (files.length === 1) {
        warnings.push(
          "HEIC/HEIF images are not supported by this browser. Please convert to JPEG or PNG first."
        );
      }
      continue;
    }
    if (!isAccepted(f)) {
      if (files.length === 1) {
        warnings.push("Unsupported file type. Please use PNG, JPEG, WebP or SVG.");
      }
      continue;
    }
    valid.push(f);
  }
  return { valid, warnings };
}

function parseSvgIntrinsicSize(svgText: string): { width: number; height: number } {
  let width = 0;
  let height = 0;
  try {
    const doc = new DOMParser().parseFromString(svgText, "image/svg+xml");
    const svg = doc.querySelector("svg");
    if (!svg) return { width: 512, height: 512 };
    const wAttr = svg.getAttribute("width");
    const hAttr = svg.getAttribute("height");
    if (wAttr) {
      const n = parseFloat(wAttr);
      if (!Number.isNaN(n) && n > 0) width = n;
    }
    if (hAttr) {
      const n = parseFloat(hAttr);
      if (!Number.isNaN(n) && n > 0) height = n;
    }
    if (width === 0 || height === 0) {
      const viewBox = svg.getAttribute("viewBox");
      if (viewBox) {
        const parts = viewBox.split(/[\s,]+/).map(parseFloat);
        if (parts.length === 4 && parts[2] > 0 && parts[3] > 0) {
          if (width === 0) width = parts[2];
          if (height === 0) height = parts[3];
        }
      }
    }
  } catch {
    return { width: 512, height: 512 };
  }
  return { width: width || 512, height: height || 512 };
}

let idCounter = 0;
function nextId(): string {
  idCounter += 1;
  return `img-${Date.now()}-${idCounter}`;
}

function loadImageElement(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Image could not be decoded."));
    img.src = url;
  });
}

async function decodeRaster(file: File): Promise<ImageBitmap | HTMLImageElement> {
  // createImageBitmap with `from-image` respects EXIF orientation where the
  // browser supports it; explicit parsing below covers the rest.
  if (typeof createImageBitmap === "function") {
    try {
      return await createImageBitmap(file, { imageOrientation: "from-image" });
    } catch {
      // Fall through to <img> decoding below.
    }
  }
  const url = URL.createObjectURL(file);
  try {
    return await loadImageElement(url);
  } finally {
    // Keep URL alive for <img>: the element still references it.
    // (thumbUrl is created separately; this url is only needed during load,
    // so wait one tick before revoking to let decode finish.)
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}

/**
 * Read the JPEG EXIF orientation tag (1-8). Returns 1 for anything that is
 * not an oriented JPEG (PNG/WebP/SVG, parse errors).
 */
export async function getExifOrientation(file: File): Promise<number> {
  try {
    if (file.type !== "image/jpeg" && !file.name.toLowerCase().endsWith(".jpg") && !file.name.toLowerCase().endsWith(".jpeg")) {
      return 1;
    }
    const buf = await file.slice(0, 256 * 1024).arrayBuffer();
    const view = new DataView(buf);
    if (view.byteLength < 4 || view.getUint16(0) !== 0xffd8) return 1;
    let offset = 2;
    while (offset + 4 < view.byteLength) {
      if (view.getUint16(offset) !== 0xffe1) {
        // Advance to the next marker.
        const size = view.getUint16(offset + 2);
        if (size < 2) return 1;
        offset += 2 + size;
        continue;
      }
      // APP1: check for "Exif\0\0"
      const len = view.getUint16(offset + 2);
      if (len < 8) return 1;
      const exifStart = offset + 4;
      if (
        view.getUint32(exifStart) !== 0x45786966 || // "Exif"
        view.getUint16(exifStart + 4) !== 0x0000
      ) {
        offset += 2 + len;
        continue;
      }
      // TIFF header inside APP1
      const tiff = exifStart + 6;
      const little = view.getUint16(tiff) === 0x4949; // "II"
      const ifdOffset = view.getUint32(tiff + 4, little);
      const ifd = tiff + ifdOffset;
      const count = view.getUint16(ifd, little);
      for (let i = 0; i < count; i++) {
        const entry = ifd + 2 + i * 12;
        if (entry + 12 > view.byteLength) return 1;
        if (view.getUint16(entry, little) === 0x0112) {
          const orientation = view.getUint16(entry + 8, little);
          return orientation >= 1 && orientation <= 8 ? orientation : 1;
        }
      }
      return 1;
    }
    return 1;
  } catch {
    return 1;
  }
}

/**
 * Raw (encoded) pixel dimensions of a JPEG, read from its SOF marker.
 * Used to detect whether the decoder already applied EXIF orientation:
 * for orientations 5-8 an upright decode has swapped dimensions.
 */
export async function getJpegRawDimensions(file: File): Promise<{ w: number; h: number } | null> {
  try {
    const buf = await file.slice(0, 256 * 1024).arrayBuffer();
    const view = new DataView(buf);
    if (view.byteLength < 4 || view.getUint16(0) !== 0xffd8) return null;
    let offset = 2;
    while (offset + 9 < view.byteLength) {
      if (view.getUint8(offset) !== 0xff) return null;
      const marker = view.getUint8(offset + 1);
      const size = view.getUint16(offset + 2);
      // SOF0-SOF15 except DHT (C4), JPG (C8), DAC (CC)
      if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
        const h = view.getUint16(offset + 5);
        const w = view.getUint16(offset + 7);
        return { w, h };
      }
      if (size < 2) return null;
      offset += 2 + size;
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Re-encode the source upright according to its EXIF orientation.
 * Only called when the decoder demonstrably ignored the orientation.
 */
async function applyOrientation(
  source: ImageBitmap | HTMLImageElement,
  orientation: number
): Promise<ImageBitmap | HTMLImageElement> {
  const w = "naturalWidth" in source ? source.naturalWidth : source.width;
  const h = "naturalHeight" in source ? source.naturalHeight : source.height;
  const swap = orientation >= 5 && orientation <= 8;
  const cw = swap ? h : w;
  const ch = swap ? w : h;
  const { canvas, ctx } = createCanvas(cw, ch);
  switch (orientation) {
    case 2: ctx.setTransform(-1, 0, 0, 1, w, 0); break;
    case 3: ctx.setTransform(-1, 0, 0, -1, w, h); break;
    case 4: ctx.setTransform(1, 0, 0, -1, 0, h); break;
    case 5: ctx.setTransform(0, 1, 1, 0, 0, 0); break;
    case 6: ctx.setTransform(0, 1, -1, 0, h, 0); break;
    case 7: ctx.setTransform(0, -1, -1, 0, h, w); break;
    case 8: ctx.setTransform(0, -1, 1, 0, 0, w); break;
    default: return source;
  }
  ctx.drawImage(source as CanvasImageSource, 0, 0);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (typeof createImageBitmap === "function") {
    try {
      const bmp = await createImageBitmap(canvas);
      if ("close" in source && typeof source.close === "function") source.close();
      return bmp;
    } catch {
      // fall through to image element
    }
  }
  const url =
    "toDataURL" in canvas
      ? canvas.toDataURL("image/png")
      : await canvas.convertToBlob({ type: "image/png" }).then((b) => URL.createObjectURL(b));
  const img = await loadImageElement(url);
  if ("close" in source && typeof source.close === "function") source.close();
  return img;
}

export async function loadImages(files: File[]): Promise<LoadResult> {
  const { valid, warnings } = validateFiles(files);
  const images: LoadedImage[] = [];

  for (const file of valid) {
    const isSvg =
      file.type === "image/svg+xml" ||
      file.name.toLowerCase().endsWith(".svg");
    try {
      if (isSvg) {
        const text = await file.text();
        const dims = parseSvgIntrinsicSize(text);
        const svgUrl = URL.createObjectURL(new Blob([text], { type: "image/svg+xml" }));
        let img: HTMLImageElement;
        try {
          img = await loadImageElement(svgUrl);
        } catch {
          URL.revokeObjectURL(svgUrl);
          const dataUrl =
            "data:image/svg+xml;charset=utf-8," + encodeURIComponent(text);
          img = await loadImageElement(dataUrl);
        }
        images.push({
          id: nextId(),
          name: file.name,
          bytes: file.size,
          width: dims.width,
          height: dims.height,
          aspect: dims.width / dims.height,
          isSvg: true,
          source: img,
          thumbUrl: svgUrl,
        });
      } else {
        let source = await decodeRaster(file);
        const w0 = "naturalWidth" in source ? source.naturalWidth : source.width;
        const h0 = "naturalHeight" in source ? source.naturalHeight : source.height;
        const orientation = await getExifOrientation(file);
        if (orientation >= 5) {
          // Transform manually only when the decoder demonstrably ignored
          // the EXIF orientation (decoded dimensions match the raw file);
          // otherwise the bitmap is already upright and re-rotating would
          // corrupt it. (Orientations 2-4 are flips: modern decoders that
          // decode at all always honor them, so no re-flip is attempted.)
          const raw = await getJpegRawDimensions(file);
          if (raw !== null && raw.w === w0 && raw.h === h0) {
            try {
              source = await applyOrientation(source, orientation);
            } catch {
              // Keep the decoded source; preview still works.
            }
          }
        }
        const w = "naturalWidth" in source ? source.naturalWidth : source.width;
        const h = "naturalHeight" in source ? source.naturalHeight : source.height;
        images.push({
          id: nextId(),
          name: file.name,
          bytes: file.size,
          width: w,
          height: h,
          aspect: w / h,
          isSvg: false,
          source,
          thumbUrl: URL.createObjectURL(file),
        });
        const megapixels = (w * h) / 1_000_000;
        if (megapixels > MEGAPIXEL_WARN) {
          warnings.push(
            `${file.name} is ${megapixels.toFixed(1)} MP — very large images may be slow or run out of memory.`
          );
        }
      }
    } catch {
      warnings.push(
        `This file couldn't be processed: ${file.name}. It may be corrupt or unsupported.`
      );
    }
  }

  images.sort((a, b) => a.name.localeCompare(b.name));
  return { images, warnings };
}

/** Free GPU/memory resources for a loaded image. */
export function disposeImage(image: LoadedImage): void {
  URL.revokeObjectURL(image.thumbUrl);
  if (typeof image.source === "object" && "close" in image.source) {
    try {
      image.source.close();
    } catch {
      // already closed
    }
  }
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function truncateFileName(name: string, maxLen: number): string {
  if (name.length <= maxLen) return name;
  const ext = name.split(".").pop() ?? "";
  const base = name.substring(0, name.length - ext.length - 1);
  return `${base.substring(0, Math.max(1, maxLen - ext.length - 4))}....${ext}`;
}
