import { manipulateAsync, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';

const AVATAR_MAX_CHARS = 58_000;

/** Potong persegi lalu kecilkan bertahap, sama seperti compressAvatarFile di web. */
export async function pickAvatarDataUrl() {
  const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (status !== 'granted') {
    throw new Error('Izin akses galeri diperlukan untuk memilih foto.');
  }
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsEditing: true,
    aspect: [1, 1],
    quality: 1,
  });
  if (result.canceled || !result.assets?.[0]) return null;
  const { uri, width, height } = result.assets[0];
  const side = Math.min(width, height);
  const crop = { originX: Math.floor((width - side) / 2), originY: Math.floor((height - side) / 2), width: side, height: side };

  for (const size of [224, 160, 128]) {
    for (const compress of [0.82, 0.7, 0.56, 0.42]) {
      const out = await manipulateAsync(uri, [{ crop }, { resize: { width: size, height: size } }], {
        compress,
        format: SaveFormat.JPEG,
        base64: true,
      });
      const dataUrl = `data:image/jpeg;base64,${out.base64}`;
      if (dataUrl.length <= AVATAR_MAX_CHARS) return dataUrl;
    }
  }
  throw new Error('Ukuran foto terlalu besar. Coba pilih foto lain.');
}

export async function pickImageAsDataUrl({ maxBytes = 240_000, aspect = null } = {}) {
  const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (status !== 'granted') {
    throw new Error('Izin akses galeri diperlukan untuk memilih foto.');
  }
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsEditing: Boolean(aspect),
    ...(aspect ? { aspect } : {}),
    quality: 0.45,
    base64: true,
  });
  if (result.canceled || !result.assets?.[0]) return null;
  const asset = result.assets[0];
  if (!asset.base64) {
    throw new Error('Foto tidak bisa dibaca. Coba pilih gambar JPG atau PNG lain.');
  }
  const dataUrl = `data:image/jpeg;base64,${asset.base64}`;
  if (dataUrl.length > maxBytes) {
    throw new Error('Ukuran foto terlalu besar. Pilih foto yang lebih ringan atau potong terlebih dulu.');
  }
  return dataUrl;
}
