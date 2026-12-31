import type {ThemeMood} from './firebase';

export type CardTheme = {
  id: ThemeMood;
  label: string;
  bgTop: string;
  bgMid: string;
  bgBottom: string;
  accent: string;
  accentSoft: string;
  inkDark: string;
  moon: string;
  pill: string;
  chipFill: string;
};

export const CARD_THEMES: Record<ThemeMood, CardTheme> = {
  rose: {
    id: 'rose',
    label: 'Mawar Senja',
    bgTop: '#4A1850',
    bgMid: '#B8336E',
    bgBottom: '#FF9DBB',
    accent: '#D2306A',
    accentSoft: '#FCE4E8',
    inkDark: '#3A2B3D',
    moon: '#FFF0C2',
    pill: '#FCE4E8',
    chipFill: '#FCE4E8',
  },
  lilac: {
    id: 'lilac',
    label: 'Bulan Ungu',
    bgTop: '#271765',
    bgMid: '#6A45C4',
    bgBottom: '#C9B5FF',
    accent: '#7551E0',
    accentSoft: '#EBE4F4',
    inkDark: '#322645',
    moon: '#FFEBA8',
    pill: '#EBE4F4',
    chipFill: '#EBE4F4',
  },
  sage: {
    id: 'sage',
    label: 'Teh Sage',
    bgTop: '#1A3E31',
    bgMid: '#3C7A61',
    bgBottom: '#B8DCCB',
    accent: '#235C45',
    accentSoft: '#DDEEE4',
    inkDark: '#1E3A2F',
    moon: '#FFF3C9',
    pill: '#DDEEE4',
    chipFill: '#DDEEE4',
  },
  sun: {
    id: 'sun',
    label: 'Madu Pagi',
    bgTop: '#5B3712',
    bgMid: '#B97827',
    bgBottom: '#F6D792',
    accent: '#8B5710',
    accentSoft: '#FDEBC0',
    inkDark: '#472E10',
    moon: '#FFF8DF',
    pill: '#FDEBC0',
    chipFill: '#FDEBC0',
  },
};
