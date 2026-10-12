"use client";

// Procesamiento de fotos en el navegador antes de subirlas a Supabase Storage:
// orienta según EXIF, reduce a 2048 px por lado, añade la marca de agua y convierte a WebP.

const MAX_SIDE = 2048;
const QUALITY = 0.85;
/** Alto/ancho del viewBox de spropio-logo-white.svg (el SVG no declara tamaño intrínseco). */
const LOGO_RATIO = 138.77 / 406;
let watermark: Promise<HTMLImageElement> | undefined;

function loadWatermark() {
  watermark ??= new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = "/brand/spropio-logo-white.svg";
  });
  return watermark;
}

export type ProcessedImage = { blob: Blob; width: number; height: number };

export async function processImage(file: File, withWatermark: boolean, maxSide = MAX_SIDE): Promise<ProcessedImage> {
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const width = Math.round(bitmap.width * scale);
  const height = Math.round(bitmap.height * scale);

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d")!;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();

  if (withWatermark) {
    const logo = await loadWatermark();
    // ~22 % del ancho, centrada abajo (sobrevive al recorte de las miniaturas), con sombra suave.
    const w = Math.round(width * 0.22);
    const h = Math.round(w * LOGO_RATIO);
    const margin = Math.round(width * 0.025);
    ctx.save();
    ctx.globalAlpha = 0.85;
    ctx.shadowColor = "rgba(0,0,0,0.45)";
    ctx.shadowBlur = Math.max(4, Math.round(w * 0.04));
    ctx.drawImage(logo, (width - w) / 2, height - h - margin * 2, w, h);
    ctx.restore();
  }

  const blob = await new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("No se pudo procesar la imagen"))), "image/webp", QUALITY),
  );
  return { blob, width, height };
}
