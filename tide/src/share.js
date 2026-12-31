import { Share } from 'react-native';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';

export const canPdf = true;
export async function shareText(text) {
  await Share.share({ message: text });
  return 'Dibagikan.';
}
export async function sharePdf(text) {
  const safe = String(text || '').replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const { uri } = await Print.printToFileAsync({
    html: `<pre style="font:14px sans-serif;white-space:pre-wrap;padding:32px">${safe}</pre>`,
  });
  await Sharing.shareAsync(uri, { mimeType: 'application/pdf' });
}
export async function shareHtmlPdf(html) {
  const { uri } = await Print.printToFileAsync({ html });
  await Sharing.shareAsync(uri, { mimeType: 'application/pdf' });
}
