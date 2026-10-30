// Kompres pas foto di browser: format apa pun yang bisa didekode browser -> JPEG,
// sisi terpanjang maks. 800 px, kualitas diturunkan bertahap sampai <= maxBytes.

const MAX_EDGE = 800;
const MIN_EDGE = 300;
const QUALITIES = [0.85, 0.75, 0.65, 0.55, 0.45];

/** Browser tidak bisa membuka berkas (mis. HEIC di Chrome desktop, atau bukan gambar). */
export class PhotoDecodeError extends Error {}

export async function compressPhoto(file: File, maxBytes: number): Promise<File> {
  let bitmap: ImageBitmap;
  try {
    // Orientasi EXIF diikuti, jadi foto ponsel tidak miring.
    bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    throw new PhotoDecodeError("Foto tidak bisa dibaca.");
  }

  try {
    const longest = Math.max(bitmap.width, bitmap.height);
    let edge = Math.min(MAX_EDGE, longest);
    const canvas = document.createElement("canvas");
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
  }
}
