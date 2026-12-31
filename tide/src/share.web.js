export const canPdf = false;
export async function shareText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return 'Tersalin.';
  } catch {
    return 'Tidak bisa menyalin otomatis. Pilih teksnya lalu salin.';
  }
}
export async function sharePdf() {}
export async function shareHtmlPdf() {}
