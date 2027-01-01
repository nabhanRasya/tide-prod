/** Perkecil foto sebelum dikirim ke Binar (sisi terpanjang 1280 px, JPEG). */
export async function compressChatImage(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) throw new Error('Pilih berkas gambar.');
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode().catch(() => {
      throw new Error('Format foto ini tidak didukung. Coba JPG atau PNG.');
    });
    let side = 1280;
    let quality = 0.82;
    for (let i = 0; i < 4; i++) {
      const scale = Math.min(1, side / Math.max(img.naturalWidth, img.naturalHeight));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
      const ctx = canvas.getContext('2d');
      if (!ctx) break;
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      const out = canvas.toDataURL('image/jpeg', quality);
      if (out.length <= 2_500_000) return out;
      side = Math.round(side * 0.75);
      quality -= 0.1;
    }
    throw new Error('Foto terlalu besar. Coba potong dulu.');
  } finally {
    URL.revokeObjectURL(url);
  }
}
