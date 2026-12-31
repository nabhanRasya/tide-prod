import firebaseConfig from '../../firebase-applet-config.json';

// URL backend Express (Groq AI) untuk Web / Simulator / Perangkat fisik.
export const API_URL = (process.env.EXPO_PUBLIC_API_URL || 'http://127.0.0.1:3000').replace(/\/$/, '');

// Alamat Tide versi web yang sudah online, dipakai untuk tautan "Bagikan profil".
export const WEB_URL = (process.env.EXPO_PUBLIC_WEB_URL || '').replace(/\/+$/, '');

// Konfigurasi Firebase project & database ID bersama dengan aplikasi Web Tide.
export const FIREBASE_CONFIG = firebaseConfig;
