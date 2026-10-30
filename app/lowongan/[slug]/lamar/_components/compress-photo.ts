// Kompres pas foto di browser: format apa pun yang bisa didekode browser -> JPEG,
// sisi terpanjang maks. 800 px, kualitas diturunkan bertahap sampai <= maxBytes.

const MAX_EDGE = 800;
const MIN_EDGE = 300;
const QUALITIES = [0.85, 0.75, 0.65, 0.55, 0.45];
/** Batas berkas asli sebelum didekode, supaya ponsel tidak kehabisan memori. */
export const PHOTO_INPUT_MAX_BYTES = 25 * 1024 * 1024;

/**
 * Foto ditolak sebelum/saat didekode.
 * - "too-large": berkas asli > PHOTO_INPUT_MAX_BYTES.
 * - "not-image": isinya bukan JPG/PNG/HEIC padahal mengaku JPG/PNG, atau bukan berkas gambar sama sekali.
 * - "unsupported": HEIC/HEIF atau jenis gambar lain yang tidak bisa dibuka browser ini.
 * - "failed": isinya JPG/PNG tetapi gagal didekode (rusak, atau memori tidak cukup).
 */
export class PhotoError extends Error {
  constructor(readonly reason: "too-large" | "not-image" | "unsupported" | "failed") {
    super(`Foto ditolak: ${reason}.`);
  }
}

/** Golongkan berkas yang gagal didekode dari beberapa byte pertamanya, lalu MIME/ekstensi. */
async function classifyUndecodable(file: File): Promise<PhotoError["reason"]> {
  let head = new Uint8Array();
  try {
    head = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  } catch {
    // Tidak terbaca: tetap golongkan dari nama/MIME.
  }
  const isJpeg = head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
  const isPng = head[0] === 0x89 && head[1] === 0x50 && head[2] === 0x4e && head[3] === 0x47;
  if (isJpeg || isPng) return "failed";
  // HEIC/HEIF/AVIF: kotak "ftyp" di offset 4.
  const isFtyp = head[4] === 0x66 && head[5] === 0x74 && head[6] === 0x79 && head[7] === 0x70;
  const type = file.type.toLowerCase();
  const name = file.name.toLowerCase();
  if (isFtyp || /hei[cf]/.test(type) || /\.hei[cf]$/.test(name)) return "unsupported";
  const claimsJpegPng = /^image\/(jpeg|png)$/.test(type) || /\.(jpe?g|png)$/.test(name);
  if (claimsJpegPng || !type.startsWith("image/")) return "not-image";
  return "unsupported";
}

export async function compressPhoto(file: File, maxBytes: number): Promise<File> {
  if (file.size > PHOTO_INPUT_MAX_BYTES) throw new PhotoError("too-large");

  let bitmap: ImageBitmap;
  try {
    // Orientasi EXIF diikuti, jadi foto ponsel tidak miring.
    bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    throw new PhotoError(await classifyUndecodable(file));
  }

  const canvas = document.createElement("canvas");
  try {
    const longest = Math.max(bitmap.width, bitmap.height);
    let edge = Math.min(MAX_EDGE, longest);
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas tidak tersedia.");

    while (edge >= Math.min(MIN_EDGE, longest)) {
      const scale = edge / longest;
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      // Latar putih: area transparan PNG menjadi hitam bila langsung disimpan sebagai JPEG.
      ctx.fillStyle = "#fff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);

      for (const quality of QUALITIES) {
        const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", quality));
        if (!blob) throw new Error("Gagal memproses foto.");
        if (blob.size <= maxBytes) return new File([blob], "pas-foto.jpg", { type: "image/jpeg" });
      }
      edge = Math.round(edge * 0.75);
    }
    throw new Error("Foto terlalu besar setelah dikompres.");
  } finally {
    bitmap.close();
    // Lepas memori canvas segera (Safari iOS membatasi total memori canvas).
    canvas.width = canvas.height = 0;
  }
}
