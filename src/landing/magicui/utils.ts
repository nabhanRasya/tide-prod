import {clsx, type ClassValue} from "clsx"
import {extendTailwindMerge} from "tailwind-merge"

// Daftarkan skala teks Tide agar tidak dianggap kelas warna.
const twMerge = extendTailwindMerge({extend: {theme: {text: ["caption2", "caption1", "footnote", "subheadline", "callout", "body", "title3", "title2", "title1", "large-title", "display", "hero"]}}})
export const cn = (...i: ClassValue[]) => twMerge(clsx(i))
