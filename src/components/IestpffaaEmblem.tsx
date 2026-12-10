import React, {useEffect, useState} from 'react';

export const OFFICIAL_IESTPFFAA_LOGO_URL = `${import.meta.env.BASE_URL}assets/aistudio/logo_04d6bcad.png`;

let cachedSharpenedLogoUrl: string | null = null;

/**
 * Upscales the official 250x238 PNG emblem to 750x714 using high-quality interpolation
 * and a light RGB-only sharpening kernel (alpha-safe) so it looks crisp on A4 screen and Word export.
 */
async function buildSharpenedPngCanvas(src: string): Promise<HTMLCanvasElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const natW = img.naturalWidth || 250;
      const natH = img.naturalHeight || 238;
      const scale = natW < 500 ? 3 : 1;
      const targetW = Math.round(natW * scale);
      const targetH = Math.round(natH * scale);

      const canvas = document.createElement('canvas');
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext('2d');
      if (!ctx) return resolve(null);

      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(img, 0, 0, targetW, targetH);

      if (scale > 1) {
        try {
          const imgData = ctx.getImageData(0, 0, targetW, targetH);
          const srcPx = new Uint8ClampedArray(imgData.data);
          const dstPx = imgData.data;
          // Mild 3x3 unsharp-mask kernel [0, -0.35, 0, -0.35, 2.4, -0.35, 0, -0.35, 0]
          const kCenter = 2.4;
          const kEdge = -0.35;
          for (let y = 1; y < targetH - 1; y++) {
            for (let x = 1; x < targetW - 1; x++) {
              const idx = (y * targetW + x) * 4;
              if (srcPx[idx + 3] < 20) continue; // Keep transparent edges untouched
              const top = ((y - 1) * targetW + x) * 4;
              const bot = ((y + 1) * targetW + x) * 4;
              const lft = (y * targetW + (x - 1)) * 4;
              const rgt = (y * targetW + (x + 1)) * 4;
              for (let c = 0; c < 3; c++) {
                const val =
                  srcPx[idx + c] * kCenter +
                  (srcPx[top + c] + srcPx[bot + c] + srcPx[lft + c] + srcPx[rgt + c]) * kEdge;
                dstPx[idx + c] = val < 0 ? 0 : val > 255 ? 255 : val;
              }
            }
          }
          ctx.putImageData(imgData, 0, 0);
        } catch {
          // Ignore tainted canvas if any
        }
      }

      resolve(canvas);
    };
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

interface EmblemProps {
  customDataUrl?: string;
  sizePx?: number;
}

export const IestpffaaEmblem: React.FC<EmblemProps> = ({customDataUrl, sizePx = 304}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const [crispSrc, setCrispSrc] = useState<string>(() => cachedSharpenedLogoUrl || OFFICIAL_IESTPFFAA_LOGO_URL);

  useEffect(() => {
    if (customDataUrl || cachedSharpenedLogoUrl) return;
    let active = true;
    buildSharpenedPngCanvas(OFFICIAL_IESTPFFAA_LOGO_URL).then((canvas) => {
      if (!active || !canvas) return;
      try {
        const url = canvas.toDataURL('image/png');
        cachedSharpenedLogoUrl = url;
        setCrispSrc(url);
      } catch {
        // Fallback to raw PNG URL
      }
    });
    return () => {
      active = false;
    };
  }, [customDataUrl]);

  const src = customDataUrl || crispSrc;

  if (!imgFailed || customDataUrl) {
    return (
      <img
        src={src}
        alt="Insignia oficial del IESTPFFAA"
        style={{height: `${sizePx}px`, width: 'auto', maxWidth: `${Math.round(sizePx * 1.4)}px`}}
        className="mx-auto object-contain select-none"
        onError={() => {
          if (!customDataUrl) setImgFailed(true);
        }}
      />
    );
  }

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 200 200"
      width={sizePx}
      height={sizePx}
      className="mx-auto"
      aria-label="Emblema referencial IESTPFFAA"
    >
      <circle cx="100" cy="100" r="88" fill="#0F2744" stroke="#B45309" strokeWidth="4" />
      <circle cx="100" cy="100" r="76" fill="none" stroke="#FCD34D" strokeWidth="1.5" strokeDasharray="6 4" />
      <path
        d="M60 56h80v44c0 28-17 48-40 58-23-10-40-30-40-58V56z"
        fill="#FFFFFF"
        stroke="#B45309"
        strokeWidth="3"
      />
      <path d="M62 58h76v18H62z" fill="#0F2744" />
      <text
        x="100"
        y="71"
        textAnchor="middle"
        fill="#FCD34D"
        fontSize="10"
        fontWeight="700"
        fontFamily="Arial, sans-serif"
        letterSpacing="1"
      >
        IESTPFFAA
      </text>
      <circle cx="100" cy="104" r="18" fill="none" stroke="#0F2744" strokeWidth="4" strokeDasharray="5 3" />
      <circle cx="100" cy="104" r="7" fill="#B45309" />
      <path d="M74 128c10-6 20-4 26 2 6-6 16-8 26-2v12c-10-5-20-3-26 3-6-6-16-8-26-3v-12z" fill="#0F2744" />
      <text
        x="100"
        y="174"
        textAnchor="middle"
        fill="#FCD34D"
        fontSize="8.5"
        fontWeight="700"
        fontFamily="Arial, sans-serif"
        letterSpacing="0.8"
      >
        RÍMAC · PERÚ
      </text>
    </svg>
  );
};

export async function dataUrlToUint8Array(dataUrl: string): Promise<Uint8Array> {
  const res = await fetch(dataUrl);
  const buf = await res.arrayBuffer();
  return new Uint8Array(buf);
}

export async function getImageDimensions(url: string): Promise<{width: number; height: number}> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      resolve({
        width: img.naturalWidth || 420,
        height: img.naturalHeight || 260,
      });
    };
    img.onerror = () => resolve({width: 420, height: 260});
    img.src = url;
  });
}

export async function getEmblemImageForDocx(
  customDataUrl?: string,
  maxH = 301
): Promise<{bytes: Uint8Array; width: number; height: number} | null> {
  try {
    const src = customDataUrl || OFFICIAL_IESTPFFAA_LOGO_URL;
    const dims = await getImageDimensions(src);
    const scale = maxH / Math.max(1, dims.height);
    const targetW = Math.max(80, Math.round(dims.width * scale));
    const targetH = maxH;

    const canvas = await buildSharpenedPngCanvas(src);
    if (canvas) {
      const pngBytes = await new Promise<Uint8Array | null>((resolve) => {
        canvas.toBlob(async (blob) => {
          if (!blob) return resolve(null);
          resolve(new Uint8Array(await blob.arrayBuffer()));
        }, 'image/png');
      });
      if (pngBytes) {
        return {bytes: pngBytes, width: targetW, height: targetH};
      }
    }

    const directBytes = await dataUrlToUint8Array(src);
    return {bytes: directBytes, width: targetW, height: targetH};
  } catch {
    return null;
  }
}

export async function getEmblemPngBytes(customDataUrl?: string): Promise<Uint8Array | null> {
  const res = await getEmblemImageForDocx(customDataUrl);
  return res ? res.bytes : null;
}
