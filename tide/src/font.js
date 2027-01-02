import { Platform } from 'react-native';

// iOS memakai San Francisco (font sistem). Android memakai Inter yang bentuknya paling dekat.
const INTER = { 500: 'Inter_500Medium', 600: 'Inter_600SemiBold', 700: 'Inter_700Bold', 800: 'Inter_800ExtraBold' };

export function font(weight = 500) {
  const w = weight >= 800 ? 800 : weight >= 700 ? 700 : weight >= 600 ? 600 : 500;
  if (Platform.OS === 'ios') return { fontWeight: String(w) };
  if (Platform.OS === 'web') return { fontFamily: '-apple-system, BlinkMacSystemFont, Inter_' + w + ', system-ui', fontWeight: String(w) };
  return { fontFamily: INTER[w] };
}
