"use client";

import { useCallback, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Cropper from "react-easy-crop";

function getRadianAngle(degreeValue) {
  return (degreeValue * Math.PI) / 180;
}

function rotateSize(width, height, rotation) {
  const rotRad = getRadianAngle(rotation);
  return {
    width:
      Math.abs(Math.cos(rotRad) * width) + Math.abs(Math.sin(rotRad) * height),
    height:
      Math.abs(Math.sin(rotRad) * width) + Math.abs(Math.cos(rotRad) * height),
  };
}

function loadImage(url) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.addEventListener("load", () => resolve(img));
    img.addEventListener("error", (err) => reject(err));
    img.setAttribute("crossOrigin", "anonymous");
    img.src = url;
  });
}

async function getCroppedAvatarBlob(imageSrc, pixelCrop, rotation = 0) {
  const image = await loadImage(imageSrc);
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas context tidak tersedia.");

  const rotRad = getRadianAngle(rotation);
  const { width: bBoxWidth, height: bBoxHeight } = rotateSize(
    image.width,
    image.height,
    rotation,
  );

  canvas.width = bBoxWidth;
  canvas.height = bBoxHeight;

  ctx.translate(bBoxWidth / 2, bBoxHeight / 2);
  ctx.rotate(rotRad);
  ctx.translate(-image.width / 2, -image.height / 2);
  ctx.drawImage(image, 0, 0);

  // Resize hasil akhir ke 400x400 agar ringan & tajam
  const outputSize = 400;
  const outputCanvas = document.createElement("canvas");
  outputCanvas.width = outputSize;
  outputCanvas.height = outputSize;
  const outCtx = outputCanvas.getContext("2d");
  if (!outCtx) throw new Error("Output canvas tidak tersedia.");

  outCtx.imageSmoothingEnabled = true;
  outCtx.imageSmoothingQuality = "high";
  outCtx.drawImage(
    canvas,
    pixelCrop.x,
    pixelCrop.y,
    pixelCrop.width,
    pixelCrop.height,
    0,
    0,
    outputSize,
    outputSize,
  );

  return new Promise((resolve, reject) => {
    outputCanvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error("Gagal memproses gambar."));
      },
      "image/webp",
      0.9,
    );
  });
}

export default function AvatarCropModal({
  open,
  imageSrc,
  uploading = false,
  onClose,
  onConfirm,
}) {
  const [mounted, setMounted] = useState(false);
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState(null);
  const [processing, setProcessing] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Reset kontrol setiap buka gambar baru
  useEffect(() => {
    if (open) {
      setCrop({ x: 0, y: 0 });
      setZoom(1);
      setRotation(0);
      setCroppedAreaPixels(null);
    }
  }, [open, imageSrc]);

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (e) => {
      if (e.key === "Escape" && !uploading && !processing) onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open, uploading, processing, onClose]);

  const onCropComplete = useCallback((_croppedArea, pixels) => {
    setCroppedAreaPixels(pixels);
  }, []);

  const handleSave = async () => {
    if (!imageSrc || !croppedAreaPixels || processing || uploading) return;
    setProcessing(true);
    try {
      const blob = await getCroppedAvatarBlob(
        imageSrc,
        croppedAreaPixels,
        rotation,
      );
      await onConfirm(blob);
    } catch (err) {
      console.error(err);
    } finally {
      setProcessing(false);
    }
  };

  if (!mounted || !open || !imageSrc) return null;

  const busy = processing || uploading;

  return createPortal(
    <div
      onClick={() => {
        if (!busy) onClose();
      }}
      className="fixed inset-0 z-[110] bg-ink/45 dark:bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Edit Foto Profil"
        className="w-full max-w-md bg-surface border border-strong/70 rounded-3xl shadow-gfx-md overflow-hidden animate-sheet-up flex flex-col"
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-subtle flex items-center justify-between gap-3">
          <div>
            <p className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-accent">
              Avatar Editor
            </p>
            <h3 className="text-base font-extrabold text-ink">
              Atur Foto{" "}
              <span className="font-serif italic font-normal text-accent">
                Profil
              </span>
            </h3>
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={onClose}
            aria-label="Tutup editor foto"
            className="w-8 h-8 rounded-full bg-canvas hover:bg-tint border border-subtle text-muted hover:text-ink flex items-center justify-center text-xs transition-colors disabled:opacity-40"
          >
            ✕
          </button>
        </div>

        {/* Cropper Stage */}
        <div className="relative w-full aspect-square max-h-[320px] bg-[#120E10]">
          <Cropper
            image={imageSrc}
            crop={crop}
            zoom={zoom}
            rotation={rotation}
            aspect={1}
            cropShape="round"
            showGrid={false}
            minZoom={1}
            maxZoom={3}
            onCropChange={setCrop}
            onZoomChange={setZoom}
            onRotationChange={setRotation}
            onCropComplete={onCropComplete}
          />
        </div>

        {/* Controls: Zoom & Rotate */}
        <div className="p-5 space-y-4">
          {/* Zoom Slider */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[11px] font-bold">
              <span className="text-muted">Zoom</span>
              <span className="font-mono text-ink">
                {Math.round(zoom * 100)}%
              </span>
            </div>
            <input
              type="range"
              min={1}
              max={3}
              step={0.02}
              value={zoom}
              disabled={busy}
              onChange={(e) => setZoom(Number(e.target.value))}
              className="w-full accent-[rgb(var(--rgb-accent))] cursor-pointer"
            />
          </div>

          {/* Rotation Slider + Quick Rotate */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[11px] font-bold">
              <span className="text-muted">Rotasi</span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => setRotation((r) => (r - 90 + 360) % 360)}
                  className="px-2 py-0.5 rounded-full bg-canvas hover:bg-tint border border-subtle font-mono text-[10px] text-ink transition-colors"
                >
                  -90°
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => setRotation((r) => (r + 90) % 360)}
                  className="px-2 py-0.5 rounded-full bg-canvas hover:bg-tint border border-subtle font-mono text-[10px] text-ink transition-colors"
                >
                  +90°
                </button>
                <span className="font-mono text-ink w-9 text-right">
                  {rotation}°
                </span>
              </div>
            </div>
            <input
              type="range"
              min={0}
              max={360}
              step={1}
              value={rotation}
              disabled={busy}
              onChange={(e) => setRotation(Number(e.target.value))}
              className="w-full accent-[rgb(var(--rgb-accent))] cursor-pointer"
            />
          </div>

          {/* Action Buttons */}
          <div className="flex items-center justify-between gap-2.5 pt-2">
            <button
              type="button"
              disabled={busy}
              onClick={() => {
                setCrop({ x: 0, y: 0 });
                setZoom(1);
                setRotation(0);
              }}
              className="px-4 py-2.5 rounded-full bg-canvas hover:bg-tint border border-subtle text-xs font-bold text-muted hover:text-ink transition-colors disabled:opacity-40"
            >
              Reset
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={busy}
                onClick={onClose}
                className="px-4 py-2.5 rounded-full bg-canvas hover:bg-tint border border-subtle text-xs font-bold text-ink transition-colors disabled:opacity-40"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={handleSave}
                className="px-5 py-2.5 rounded-full bg-accent hover:opacity-90 text-accent-ink text-xs font-bold shadow-vogue-blush active:scale-95 transition-all disabled:opacity-50"
              >
                {busy ? "Menyimpan..." : "Pakai Foto"}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
