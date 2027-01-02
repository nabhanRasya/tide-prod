import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Animated,
  PanResponder,
  Pressable,
  SafeAreaView,
  ScrollView,
  StatusBar,
  useWindowDimensions,
  View,
} from 'react-native';
<<<<<<< HEAD
import Svg, { Circle, Defs, Ellipse, G, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import { fromDay, todayStr, toDay } from './cycle';
import { Mascot, TideLogo } from './doodles';
import { AppIcon } from './icons';
import { BText, Box, C, Chip, RoughLine } from './theme';
=======
import Svg, { Circle, Defs, Ellipse, G, LinearGradient, Path, RadialGradient, Rect, Stop, Text as SvgText } from 'react-native-svg';
import { fromDay, todayStr, toDay } from './cycle';
import { Mascot, MascotArt, TideLogo } from './doodles';
import { AppIcon } from './icons';
import { Ambient, BText, Box, C, Chip, RoughLine } from './theme';
>>>>>>> a4b0baf (feat: implement markdown parsing and sanitization functions)

const INTRO_SLIDES = [
  {
    id: 'welcome',
    title: 'Kenali ritme\ntubuhmu.',
    body: 'Catat siklus haid, keluhan harian, dan perkiraan masa subur dengan tenang.',
    stageBg: '#E8F5EF',
    darkStageBg: '#1A312C',
  },
  {
    id: 'binar',
    title: 'Tanya Binar\nkapan saja.',
    body: 'Ceritakan keluhanmu atau kirim foto label obat untuk penjelasan yang mudah dipahami.',
    stageBg: '#EAF2FA',
    darkStageBg: '#1E2940',
  },
  {
    id: 'privacy',
    title: 'Semua tetap\nprivat di sini.',
    body: 'Catatanmu tersimpan langsung di perangkat sendiri dan bisa dikunci dengan PIN.',
    stageBg: '#FCE8F0',
    darkStageBg: '#3B2231',
  },
];

const GOAL_CARDS = [
  {
    id: 'pantau',
    title: 'Pantau rutin',
    desc: 'Tahu jadwal haid dan fase bulananmu dengan rapi.',
    focusLine: 'Jadwal haid · Kalender fase · Pengingat lembut',
    badgePrimary: '#E1F5ED',
    badgeSecondary: '#36B889',
    selectedBorder: '#28634F',
    selectedBgKey: 'heroFolikular',
  },
  {
    id: 'hamil',
    title: 'Program hamil (TTC)',
    desc: 'Fokus masa subur, ovulasi, dan pencatatan suhu BBT.',
    focusLine: 'Masa subur · Suhu basal (BBT) · Cairan serviks',
    badgePrimary: '#FDE8F1',
    badgeSecondary: '#EE6C9C',
    selectedBorder: '#D45787',
    selectedBgKey: 'heroHaid',
  },
  {
    id: 'sehat',
    title: 'Jaga kesehatan',
    desc: 'Pahami pola mood, tidur, hidrasi, dan keluhan harian.',
    focusLine: 'Mood & energi · Pola tidur · Hidrasi harian',
    badgePrimary: '#EFEAFB',
    badgeSecondary: '#7B61E8',
    selectedBorder: '#6247C9',
    selectedBgKey: 'heroLuteal',
  },
  {
    id: 'hormon',
    title: 'Keseimbangan hormon',
    desc: 'Amati keteraturan siklus dan gejala PMS tiap bulan.',
    focusLine: 'Keteraturan siklus · Gejala PMS · Tren bulanan',
    badgePrimary: '#FFF3DA',
    badgeSecondary: '#E7A538',
    selectedBorder: '#B97827',
    selectedBgKey: 'heroSubur',
  },
];

function GoalEmblem({ card, active, isDark }) {
  return (
    <View
      style={{
        width: 48,
        height: 48,
        borderRadius: 16,
        backgroundColor: active ? C.card : (C[card.selectedBgKey] || C.muted),
        alignItems: 'center',
        justifyContent: 'center',
        ...(active
          ? {
              shadowColor: '#1C182B',
              shadowOpacity: 0.1,
              shadowRadius: 8,
              shadowOffset: { width: 0, height: 3 },
              elevation: 2,
            }
          : {}),
      }}
    >
      <Svg width={26} height={26} viewBox="0 0 28 28" fill="none">
        {card.id === 'pantau' && (
          <G>
            <Rect x={4} y={6} width={20} height={17} rx={5.5} fill={card.badgeSecondary} fillOpacity={0.18} />
            <Rect x={4} y={6} width={20} height={6} rx={3} fill={card.badgeSecondary} />
            <Circle cx={9.5} cy={17} r={2} fill={card.badgeSecondary} />
            <Circle cx={14.5} cy={17} r={2} fill={card.badgeSecondary} fillOpacity={0.5} />
            <Circle cx={19.5} cy={17} r={2} fill={card.badgeSecondary} fillOpacity={0.3} />
          </G>
        )}
        {card.id === 'hamil' && (
          <G>
            <Circle cx={14} cy={14} r={9.5} fill={card.badgeSecondary} fillOpacity={0.18} />
            <Circle cx={14} cy={14} r={5} fill={card.badgeSecondary} />
            <Circle cx={20.5} cy={7.5} r={2.8} fill="#FFAB4A" />
            <Circle cx={14} cy={14} r={1.8} fill="#FFFFFF" />
          </G>
        )}
        {card.id === 'sehat' && (
          <G>
            <Path
              d="M14 4.5C16.8 9.2 21 12.6 21 17.2C21 21 17.9 23.8 14 23.8C10.1 23.8 7 21 7 17.2C7 12.6 11.2 9.2 14 4.5Z"
              fill={card.badgeSecondary}
              fillOpacity={0.24}
            />
            <Path
              d="M14 7.8C15.9 11.1 18.6 13.5 18.6 16.8C18.6 19.4 16.6 21.3 14 21.3C11.4 21.3 9.4 19.4 9.4 16.8C9.4 13.5 12.1 11.1 14 7.8Z"
              fill={card.badgeSecondary}
            />
            <Circle cx={12.2} cy={16.2} r={1.4} fill="#FFFFFF" fillOpacity={0.85} />
          </G>
        )}
        {card.id === 'hormon' && (
          <G>
            <Circle cx={14} cy={14} r={9.5} fill={card.badgeSecondary} fillOpacity={0.18} />
            <Path
              d="M5.5 15.5C8 15.5 8.8 10.5 11.8 10.5C14.8 10.5 14.5 18 17.5 18C20.1 18 20.8 13.2 22.8 13.2"
              stroke={card.badgeSecondary}
              strokeWidth={2.6}
              strokeLinecap="round"
            />
            <Circle cx={11.8} cy={10.5} r={2.2} fill={card.badgeSecondary} />
            <Circle cx={17.5} cy={18} r={2.2} fill={card.badgeSecondary} />
          </G>
        )}
      </Svg>
    </View>
  );
}

<<<<<<< HEAD
function OnboardingStageArtwork({ step }) {
  const isPrivacySlide = step >= 2;
  return (
    <View style={{ width: '100%', height: 196, alignItems: 'center', justifyContent: 'center', position: 'relative' }}>
      <Svg
        viewBox="0 0 360 220"
        width="100%"
        height="100%"
        style={{ position: 'absolute', left: 0, top: 0 }}
      >
        <Defs>
          <RadialGradient id={`ob-coral-${step}`} cx="35%" cy="28%" r="72%">
            <Stop offset="0.08" stopColor="#FF6B7A" />
            <Stop offset="1" stopColor="#FFB3A8" />
          </RadialGradient>
          <RadialGradient id={`ob-amber-${step}`} cx="35%" cy="28%" r="72%">
            <Stop offset="0.08" stopColor="#FFAE1F" />
            <Stop offset="1" stopColor="#FFDF7E" />
          </RadialGradient>
          <RadialGradient id={`ob-mint-${step}`} cx="35%" cy="28%" r="72%">
            <Stop offset="0.08" stopColor="#32C48F" />
            <Stop offset="1" stopColor="#A8EBC9" />
          </RadialGradient>
          <RadialGradient id={`ob-rose-${step}`} cx="35%" cy="28%" r="72%">
            <Stop offset="0.08" stopColor="#F76FC0" />
            <Stop offset="1" stopColor="#FFB8CF" />
          </RadialGradient>
          <RadialGradient id={`ob-indigo-${step}`} cx="35%" cy="28%" r="72%">
            <Stop offset="0.08" stopColor="#6674D6" />
            <Stop offset="1" stopColor="#C2CAF8" />
          </RadialGradient>
          <RadialGradient id={`ob-indigo-deep-${step}`} cx="32%" cy="22%" r="78%">
            <Stop offset="0.06" stopColor="#5D6AD2" />
            <Stop offset="1" stopColor="#9DA8F0" />
          </RadialGradient>
          <RadialGradient id={`ob-sky-${step}`} cx="35%" cy="28%" r="72%">
            <Stop offset="0.08" stopColor="#3EA6F4" />
            <Stop offset="1" stopColor="#AEDCF9" />
          </RadialGradient>
          <LinearGradient id={`ob-wave-back-${step}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <Stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.24" />
            <Stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.04" />
          </LinearGradient>
          <LinearGradient id={`ob-wave-${step}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <Stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.46" />
            <Stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.08" />
          </LinearGradient>
          <LinearGradient id={`ob-glass-${step}`} x1="0%" y1="0%" x2="0%" y2="100%">
            <Stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.46" />
            <Stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.16" />
          </LinearGradient>
        </Defs>

        {step === 0 && (
          <G>
            <Path d="M0 166 Q110 136 215 162 T360 148 L360 220 L0 220 Z" fill={`url(#ob-wave-back-${step})`} />
            <Path d="M0 178 Q95 150 182 172 T360 160 L360 220 L0 220 Z" fill={`url(#ob-wave-${step})`} />
            <Ellipse
              cx={180}
              cy={112}
              rx={106}
              ry={74}
              fill="none"
              stroke={`url(#ob-mint-${step})`}
              strokeWidth={4.5}
              strokeDasharray="10 12"
              strokeLinecap="round"
              opacity={0.45}
            />
            <G transform="translate(52 46) rotate(-10)">
              <Path
                d="M0 -24 C10 -24 24 0 24 14 C24 28 13 36 0 36 C-13 36 -24 28 -24 14 C-24 0 -10 -24 0 -24 Z"
                fill={`url(#ob-coral-${step})`}
              />
              <Ellipse cx={-7} cy={12} rx={3.5} ry={7} fill="#FFFFFF" fillOpacity={0.42} transform="rotate(-14 -7 12)" />
            </G>
            <G transform="translate(306 54)">
              <Path
                d="M0 -24 C9 -24 14 -14 10 -6 C18 -10 26 -2 22 7 C26 16 18 24 9 20 C12 29 -12 29 -9 20 C-18 24 -26 16 -22 7 C-26 -2 -18 -10 -10 -6 C-14 -14 -9 -24 0 -24 Z"
                fill={`url(#ob-amber-${step})`}
              />
              <Circle cx={0} cy={3} r={6.8} fill="#FFF7D1" fillOpacity={0.9} />
            </G>
            <G transform="translate(46 146) rotate(-7)">
              <Rect x={-26} y={-20} width={52} height={44} rx={15} fill={`url(#ob-indigo-${step})`} />
              <Path d="M-26 -6 C-26 -14 -20 -20 -11 -20 H11 C20 -20 26 -14 26 -6 V-5 H-26 Z" fill={`url(#ob-coral-${step})`} />
              <Circle cx={-12} cy={7} r={3.5} fill="#FFFFFF" fillOpacity={0.78} />
              <Circle cx={0} cy={7} r={3.5} fill="#FFFFFF" fillOpacity={0.78} />
              <Circle cx={12} cy={7} r={3.5} fill="#FFFFFF" fillOpacity={0.48} />
              <Rect x={-3} y={13.5} width={18} height={7} rx={3.5} fill="#FFFFFF" fillOpacity={0.85} />
            </G>
            <G transform="translate(302 154) rotate(12)">
              <Path d="M-18 14 C-18 -6 -2 -22 22 -20 C22 4 4 20 -18 14 Z" fill={`url(#ob-mint-${step})`} />
              <Circle cx={-22} cy={-16} r={7.5} fill={`url(#ob-sky-${step})`} />
            </G>
          </G>
        )}

        {step === 1 && (
          <G>
            <Path d="M0 164 Q100 138 195 162 T360 148 L360 220 L0 220 Z" fill={`url(#ob-wave-back-${step})`} />
            <Path d="M0 176 Q120 146 210 170 T360 156 L360 220 L0 220 Z" fill={`url(#ob-wave-${step})`} />
            <G transform="translate(66 56)">
              <Path
                d="M-34 -10 C-34 -22 -24 -30 -10 -30 H12 C26 -30 36 -22 36 -10 C36 2 26 10 12 10 H-2 L-16 20 L-13 9 C-26 7 -34 0 -34 -10 Z"
                fill={`url(#ob-rose-${step})`}
              />
              <Circle cx={-12} cy={-10} r={3.6} fill="#FFFFFF" fillOpacity={0.88} />
              <Circle cx={1} cy={-10} r={3.6} fill="#FFFFFF" fillOpacity={0.88} />
              <Circle cx={14} cy={-10} r={3.6} fill="#FFFFFF" fillOpacity={0.62} />
            </G>
            <G transform="translate(296 54) rotate(8)">
              <Rect x={-26} y={-20} width={52} height={40} rx={15} fill={`url(#ob-sky-${step})`} />
              <Circle cx={0} cy={0} r={12} fill="#FFFFFF" fillOpacity={0.34} />
              <Circle cx={0} cy={0} r={6.8} fill="#FFFFFF" fillOpacity={0.82} />
            </G>
            <G transform="translate(64 156) rotate(-5)">
              <Path
                d="M-32 -8 C-32 -19 -23 -26 -10 -26 H14 C27 -26 36 -19 36 -8 C36 3 27 10 14 10 H8 L18 19 L-4 10 H-10 C-23 10 -32 3 -32 -8 Z"
                fill={`url(#ob-indigo-${step})`}
              />
              <Rect x={-18} y={-13} width={28} height={5} rx={2.5} fill="#FFFFFF" fillOpacity={0.76} />
              <Rect x={-18} y={-4} width={18} height={5} rx={2.5} fill="#FFFFFF" fillOpacity={0.5} />
            </G>
            <G transform="translate(298 150)">
              <Path d="M0 -24 Q4 -5 24 0 Q4 5 0 24 Q-4 5 -24 0 Q-4 -5 0 -24 Z" fill={`url(#ob-amber-${step})`} />
              <Circle cx={-26} cy={-22} r={6} fill={`url(#ob-coral-${step})`} />
            </G>
          </G>
        )}

        {isPrivacySlide && (
          <G>
            <Path d="M0 164 Q105 138 205 162 T360 148 L360 220 L0 220 Z" fill={`url(#ob-wave-back-${step})`} />
            <Path d="M0 176 Q92 152 186 172 T360 160 L360 220 L0 220 Z" fill={`url(#ob-wave-${step})`} />
            <Circle
              cx={180}
              cy={108}
              r={88}
              fill="none"
              stroke={`url(#ob-indigo-${step})`}
              strokeWidth={3.5}
              strokeDasharray="12 10"
              strokeLinecap="round"
              opacity={0.36}
            />
            <Circle cx={180} cy={108} r={68} fill="#FFFFFF" fillOpacity={0.22} />
            <Ellipse cx={180} cy={182} rx={48} ry={7.5} fill="#1C182B" fillOpacity={0.1} />

            {/* Local Device Vault Centerpiece (no mascot) */}
            <G transform="translate(180 108)">
              <Rect x={-48} y={-70} width={96} height={138} rx={26} fill={`url(#ob-indigo-${step})`} />
              <Rect x={-37} y={-52} width={74} height={108} rx={18} fill={`url(#ob-glass-${step})`} />
              <Rect x={-12} y={-62} width={24} height={4.2} rx={2.1} fill="#FFFFFF" fillOpacity={0.62} />
              <G transform="translate(0 -4)">
                <Path
                  d="M-12 -10 V-18 C-12 -25.5 -6.5 -30.5 0 -30.5 C6.5 -30.5 12 -25.5 12 -18 V-10"
                  fill="none"
                  stroke={`url(#ob-indigo-deep-${step})`}
                  strokeWidth={7}
                  strokeLinecap="round"
                />
                <Rect x={-22} y={-11} width={44} height={34} rx={13} fill={`url(#ob-indigo-deep-${step})`} />
                <Circle cx={0} cy={3.5} r={4.2} fill="#FFFFFF" fillOpacity={0.92} />
                <Path d="M-2 5.5 L2 5.5 L3 13.5 L-3 13.5 Z" fill="#FFFFFF" fillOpacity={0.92} />
              </G>
              <Rect x={-24} y={30} width={48} height={14} rx={7} fill="#FFFFFF" fillOpacity={0.55} />
              <Circle cx={-13.5} cy={37} r={3} fill={`url(#ob-indigo-deep-${step})`} />
              <Circle cx={-4.5} cy={37} r={3} fill={`url(#ob-indigo-deep-${step})`} />
              <Circle cx={4.5} cy={37} r={3} fill={`url(#ob-indigo-deep-${step})`} />
              <Circle cx={13.5} cy={37} r={3} fill={`url(#ob-indigo-deep-${step})`} />
            </G>

            {/* Mint shield */}
            <G transform="translate(232 60) rotate(8)">
              <Path
                d="M0 -22 C13 -22 23 -15.5 23 -3.5 C23 11 13 22 0 27 C-13 22 -23 11 -23 -3.5 C-23 -15.5 -13 -22 0 -22 Z"
                fill={`url(#ob-mint-${step})`}
              />
              <Path
                d="M-8 1.5 L-1.5 8 L9.5 -5"
                fill="none"
                stroke="#FFFFFF"
                strokeOpacity={0.92}
                strokeWidth={4.5}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </G>
            {/* Sky cloud */}
            <G transform="translate(64 62)">
              <Path
                d="M-20 12 C-30 12 -36 5 -33 -3 C-36 -11 -28 -19 -18 -18 C-12 -26 3 -26 9 -17 C20 -18 28 -9 25 0 C27 8 21 12 11 12 Z"
                fill={`url(#ob-sky-${step})`}
              />
            </G>
            {/* Rose heart */}
            <G transform="translate(66 154) rotate(-10)">
              <Path
                d="M0 17 C-13 9 -20 1 -17 -7 C-14 -16 -4 -16 0 -8 C4 -16 14 -16 17 -7 C20 1 13 9 0 17 Z"
                fill={`url(#ob-rose-${step})`}
              />
            </G>
            {/* Amber sparkle */}
            <G transform="translate(298 152) rotate(8)">
              <Path d="M0 -20 Q4.5 -4.5 20 0 Q4.5 4.5 0 20 Q-4.5 4.5 -20 0 Q-4.5 -4.5 0 -20 Z" fill={`url(#ob-amber-${step})`} />
            </G>
          </G>
        )}
      </Svg>

      {!isPrivacySlide && (
        <View style={{ alignItems: 'center' }}>
          <Mascot phase={step === 0 ? 'folikular' : 'empty'} size={98} animate={false} />
        </View>
      )}
    </View>
=======
const ART_INK = '#2D243B';

const star = (r) =>
  `M0 ${-r} Q${r * 0.18} ${-r * 0.18} ${r} 0 Q${r * 0.18} ${r * 0.18} 0 ${r} Q${-r * 0.18} ${r * 0.18} ${-r} 0 Q${-r * 0.18} ${-r * 0.18} 0 ${-r} Z`;

const ArtChip = ({ w, text, dot }) => (
  <G>
    <Rect x={-w / 2} y={-8} width={w} height={22} rx={11} fill="#3B2A7A" opacity={0.08} />
    <Rect x={-w / 2} y={-11} width={w} height={22} rx={11} fill="#FFFFFF" />
    <Circle cx={-w / 2 + 12} cy={0} r={4} fill={dot} />
    <SvgText x={-w / 2 + 21} y={3.8} fontSize={10.5} fontFamily="Manrope_700Bold" fill={ART_INK}>
      {text}
    </SvgText>
  </G>
);

// Sama dengan ilustrasi web (src/components/EntryIllustrations.tsx), tanpa animasi.
function OnboardingStageArtwork({ step }) {
  const slide = Math.min(step, 2);
  const tint = ['#32C48F', '#3EA6F4', '#F76FC0'][slide];
  const url = (name) => `url(#ob-${name})`;
  const INK = ART_INK;

  return (
    <Svg viewBox="0 0 360 260" preserveAspectRatio="xMidYMax meet" width="100%" height="100%">
      <Defs>
        {[
          ['coral', '#FF6B7A', '#FFB3A8'],
          ['amber', '#FFAE1F', '#FFDF7E'],
          ['mint', '#32C48F', '#A8EBC9'],
          ['rose', '#F76FC0', '#FFB8CF'],
          ['indigo', '#6674D6', '#C2CAF8'],
          ['sky', '#3EA6F4', '#AEDCF9'],
        ].map(([name, from, to]) => (
          <RadialGradient key={name} id={`ob-${name}`} cx="35%" cy="28%" r="75%">
            <Stop offset="0.08" stopColor={from} />
            <Stop offset="1" stopColor={to} />
          </RadialGradient>
        ))}
        <RadialGradient id="ob-halo">
          <Stop offset="0.25" stopColor="#FFFFFF" stopOpacity="0.95" />
          <Stop offset="1" stopColor="#FFFFFF" stopOpacity="0" />
        </RadialGradient>
      </Defs>
      {/* Latar: pendar, awan, kilau, dan dua lapis bukit sampai ke tepi panggung */}
      <Circle cx={180} cy={118} r={150} fill={url('halo')} />
      <G fill="#FFFFFF">
        <Path d="M22 58 q2 -15 18 -13 q6 -13 22 -8 q12 3 12 15 q12 1 11 10 H20 z" opacity={0.75} />
        <Path d="M262 30 q2 -11 13 -10 q5 -10 16 -6 q9 2 9 11 q9 1 8 8 H261 z" opacity={0.6} />
        {[[128, 22, 7], [336, 96, 6], [24, 128, 5], [236, 214, 5]].map(([x, y, r], i) => (
          <G key={i} transform={`translate(${x} ${y})`}>
            <Path d={star(r)} style={{animationDelay: `${-i * 0.6}s`, transformBox: 'fill-box', transformOrigin: 'center'}} />
          </G>
        ))}
      </G>
      <Path d="M-120 212 Q40 166 170 204 T480 184 V340 H-120 Z" fill={tint} opacity={0.2} />
      <Path d="M-120 232 Q70 192 210 228 T480 212 V340 H-120 Z" fill={tint} opacity={0.34} />

      {slide === 0 && (
        <G>
          {/* Cincin siklus 28 hari */}
          <Circle cx={180} cy={120} r={88} fill="none" stroke="#FFFFFF" strokeWidth={15} opacity={0.85} />
          {Array.from({length: 28}, (_, i) => {
            const a = (i / 28) * Math.PI * 2 - Math.PI / 2;
            const color = i < 5 ? '#FF6B7A' : i < 12 ? '#32C48F' : i < 17 ? '#FFAE1F' : '#6674D6';
            return <Circle key={i} cx={180 + 88 * Math.cos(a)} cy={120 + 88 * Math.sin(a)} r={i === 11 ? 7 : 4} fill={color} stroke={i === 11 ? '#FFFFFF' : 'none'} strokeWidth={3} />;
          })}
          <Ellipse cx={180} cy={174} rx={36} ry={6} fill="#3B2A7A" opacity={0.1} />
          <MascotArt phase="folikular" x={180} y={118} size={116} />

          {/* Tiga maskot fase lain menempel di cincin */}
          <MascotArt phase="haid" x={92} y={66} size={54} />
          <MascotArt phase="subur" x={272} y={84} size={56} />
          <MascotArt phase="luteal" x={112} y={190} size={52} />

          <G transform="translate(56 106) rotate(0)"><ArtChip w={54} text="Haid" dot="#FF6B7A" /></G>
          <G transform="translate(310 126) rotate(0)"><ArtChip w={58} text="Subur" dot="#FFAE1F" /></G>
          <G transform="translate(58 206) rotate(0)"><ArtChip w={62} text="Luteal" dot="#6674D6" /></G>
          <G transform="translate(270 200) rotate(0)"><ArtChip w={72} text="Hari ke-12" dot="#32C48F" /></G>
        </G>
      )}

      {slide === 1 && (
        <G>
          <Ellipse cx={180} cy={194} rx={42} ry={7} fill="#3B2A7A" opacity={0.1} />
          <MascotArt phase="empty" x={180} y={136} size={132} />

          {/* Pertanyaan pengguna */}
          <G transform="translate(90 52) rotate(-3)">
            <G>
              <Path d="M-62 -6 C-62 -17 -53 -22 -42 -22 H44 C56 -22 64 -16 64 -6 C64 5 56 12 44 12 H-34 L-52 22 L-50 10 C-58 7 -62 2 -62 -6 Z" fill={url('indigo')} />
              <SvgText x={1} y={-1} textAnchor="middle" fontSize={11} fontFamily="Manrope_700Bold" fill="#FFFFFF">Perutku kram…</SvgText>
            </G>
          </G>
          {/* Jawaban Binar */}
          <G transform="translate(278 82) rotate(3)">
            <G>
              <Path d="M-56 -8 C-56 -20 -46 -24 -34 -24 H36 C50 -24 58 -17 58 -7 V2 C58 13 50 18 38 18 H-30 L-50 30 L-46 15 C-53 11 -56 6 -56 -2 Z" fill="#FFFFFF" />
              <SvgText x={1} y={-7} textAnchor="middle" fontSize={11} fontFamily="Manrope_700Bold" fill={INK}>Aku temani ya.</SvgText>
              <SvgText x={1} y={8} textAnchor="middle" fontSize={10} fontFamily="Manrope_600SemiBold" fill="#6B6480">Kompres hangat</SvgText>
            </G>
          </G>
          {/* Foto label obat yang sedang dipindai */}
          <G transform="translate(72 152) rotate(-9)">
            <G>
              <Rect x={-31} y={-36} width={62} height={74} rx={14} fill="#FFFFFF" />
              <Rect x={-11} y={-25} width={22} height={9} rx={3} fill={url('indigo')} />
              <Rect x={-18} y={-17} width={36} height={43} rx={9} fill={url('sky')} />
              <Rect x={-18} y={-4} width={36} height={19} fill="#FFFFFF" fillOpacity={0.92} />
              <Path d="M-3 0 h6 v3.500 h3.500 v6 h-3.500 v3.500 h-6 v-3.500 h-3.500 v-6 h3.500 Z" fill="#FF6B7A" />
              <Path d="M-25 -20 v-9 h9 M25 -20 v-9 h-9 M-25 22 v9 h9 M25 22 v9 h-9" fill="none" stroke="#3EA6F4" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
            </G>
          </G>
          {/* Sedang mengetik */}
          <G transform="translate(284 170) rotate(0)">
            <G>
              <Rect x={-30} y={-15} width={60} height={30} rx={15} fill={url('rose')} />
              {[-13, 0, 13].map((x, i) => (
                <Circle key={x} cx={x} cy={0} r={4} fill="#FFFFFF" style={{animationDelay: `${i * 0.18}s`}} />
              ))}
            </G>
          </G>
          <G transform="translate(248 36) rotate(0)"><Path d={star(13)} fill={url('amber')} /></G>
        </G>
      )}

      {/* Slide privasi sengaja tanpa maskot */}
      {slide === 2 && (
        <G>
          <Circle cx={180} cy={122} r={98} fill="none" stroke={url('indigo')} strokeWidth={3} strokeDasharray="2 13" strokeLinecap="round" opacity={0.7} />
          <Circle cx={180} cy={122} r={76} fill="#FFFFFF" opacity={0.45} />
          <Ellipse cx={180} cy={212} rx={54} ry={8} fill="#3B2A7A" opacity={0.14} />

          {/* Ponsel sebagai brankas catatan */}
          <G transform="translate(180 122) rotate(0)">
            <G>
              <Rect x={-52} y={-86} width={104} height={170} rx={24} fill={url('indigo')} />
              <Rect x={-44} y={-76} width={88} height={150} rx={17} fill="#FFFFFF" />
              <Rect x={-15} y={-71} width={30} height={7} rx={3.500} fill={INK} opacity={0.85} />
              <Path d="M-14 -24 V-33 C-14 -52 14 -52 14 -33 V-24" fill="none" stroke="#8B97E6" strokeWidth={8} strokeLinecap="round" />
              <Rect x={-25} y={-27} width={50} height={40} rx={13} fill={url('indigo')} />
              <Circle cx={0} cy={-11} r={5} fill="#FFFFFF" />
              <Path d="M-2.500 -9 h5 l1.500 12 h-8 Z" fill="#FFFFFF" />
              {/* Titik PIN */}
              {[-21, -7, 7, 21].map((x, i) => (
                <Circle key={x} cx={x} cy={33} r={4.500} fill={i < 3 ? '#6674D6' : '#DAD7EE'} />
              ))}
              <Rect x={-30} y={50} width={60} height={11} rx={5.500} fill="#ECEAF8" />
            </G>
          </G>

          <G transform="translate(246 62) rotate(8)">
            <G>
              <Path d="M0 -27 C16 -27 28 -19 28 -5 C28 13 16 27 0 33 C-16 27 -28 13 -28 -5 C-28 -19 -16 -27 0 -27 Z" fill={url('mint')} />
              <Path d="M-11 2 L-3 10 L13 -8" fill="none" stroke="#FFFFFF" strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" />
            </G>
          </G>
          {/* Kunci */}
          <G transform="translate(82 84) rotate(-24)">
            <G fill={url('amber')}>
              <Path d="M-18 -17 a17 17 0 1 0 0.100 0 Z M-18 -7 a7 7 0 1 1 -0.100 0 Z" fillRule="evenodd" />
              <Path d="M-4 -5 H30 Q35 -5 35 0 V13 H25 V5 H19 V11 H10 V5 H-4 Z" />
            </G>
          </G>
          <G transform="translate(82 178) rotate(0)"><ArtChip w={104} text="Hanya di HP-mu" dot="#32C48F" /></G>
          <G transform="translate(284 160) rotate(0)"><ArtChip w={80} text="Kunci PIN" dot="#6674D6" /></G>
          <G transform="translate(300 214) rotate(0)"><Path d={star(12)} fill={url('amber')} /></G>
          <G transform="translate(58 36) rotate(0)"><Path d={star(9)} fill={url('rose')} /></G>
        </G>
      )}
    </Svg>
>>>>>>> a4b0baf (feat: implement markdown parsing and sanitization functions)
  );
}

function StepperRow({ label, value, min, max, onChange }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 8 }}>
      <BText size={14.5} weight={600} color={C.ink}>{label}</BText>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Pressable
          onPress={() => onChange(Math.max(min, value - 1))}
          disabled={value <= min}
          accessibilityRole="button"
          accessibilityLabel={`Kurangi ${label}`}
          style={{
            width: 34,
            height: 34,
            borderRadius: 17,
            backgroundColor: C.muted,
            alignItems: 'center',
            justifyContent: 'center',
            opacity: value <= min ? 0.45 : 1,
          }}
        >
          <AppIcon name="minus" size={16} color={C.ink} />
        </Pressable>
        <BText size={16} weight={800} tabular style={{ minWidth: 64, textAlign: 'center' }}>
          {value} hari
        </BText>
        <Pressable
          onPress={() => onChange(Math.min(max, value + 1))}
          disabled={value >= max}
          accessibilityRole="button"
          accessibilityLabel={`Tambah ${label}`}
          style={{
            width: 34,
            height: 34,
            borderRadius: 17,
            backgroundColor: C.muted,
            alignItems: 'center',
            justifyContent: 'center',
            opacity: value >= max ? 0.45 : 1,
          }}
        >
          <AppIcon name="plus" size={16} color={C.ink} />
        </Pressable>
      </View>
    </View>
  );
}

function toIsoDate(text) {
  const m = /^(\d{2})-(\d{2})-(\d{4})$/.exec(text);
  if (!m) return undefined;
  const iso = `${m[3]}-${m[2]}-${m[1]}`;
  if (fromDay(toDay(iso)) !== iso || toDay(iso) > toDay(todayStr())) return undefined;
  return iso;
}

export function Onboarding({
  initialName = '',
  initialGoal,
  initialCycle = 28,
  initialPeriod = 5,
  initialMode = 'light',
  onThemeChange,
  onCompleteSetup,
  onSignIn,
  onDone,
}) {
<<<<<<< HEAD
=======
  const { height: screenHeight } = useWindowDimensions();
>>>>>>> a4b0baf (feat: implement markdown parsing and sanitization functions)
  const [step, setStep] = useState(0);
  const [selectedGoal, setSelectedGoal] = useState(initialGoal || null);
  const [name, setName] = useState(initialName || '');
  const [lastStart, setLastStart] = useState('');
  const [dateError, setDateError] = useState('');
  const [cycle, setCycle] = useState(initialCycle);
  const [period, setPeriod] = useState(initialPeriod);
  const [colorMode, setColorMode] = useState(initialMode === 'dark' ? 'dark' : 'light');

  const fade = useRef(new Animated.Value(1)).current;
  const slideX = useRef(new Animated.Value(0)).current;
  const stepRef = useRef(0);
  stepRef.current = step;

  const isIntro = step <= 2;
  const isGoalStep = step === 3;
  const isProfileStep = step === 4;
  const isDark = colorMode === 'dark';

  const next = useCallback(() => {
    if (step < 3) setStep((s) => s + 1);
    else if (step === 3 && selectedGoal) setStep(4);
  }, [step, selectedGoal]);

  const prev = useCallback(() => {
    if (step > 0) setStep((s) => s - 1);
  }, [step]);

  useEffect(() => {
    fade.setValue(0);
    slideX.setValue(16);
    Animated.parallel([
      Animated.timing(fade, { toValue: 1, duration: 240, useNativeDriver: true }),
      Animated.spring(slideX, { toValue: 0, friction: 9, tension: 85, useNativeDriver: true }),
    ]).start();
  }, [step, fade, slideX]);

  const panResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, gs) =>
        stepRef.current <= 2 && Math.abs(gs.dx) > 18 && Math.abs(gs.dx) > Math.abs(gs.dy),
      onPanResponderRelease: (_, gs) => {
        if (stepRef.current > 2) return;
        if (gs.dx <= -48 && stepRef.current < 2) {
          setStep((s) => Math.min(2, s + 1));
        } else if (gs.dx >= 48 && stepRef.current > 0) {
          setStep((s) => Math.max(0, s - 1));
        }
      },
    }),
  ).current;

  const finishSetup = () => {
    if (lastStart) {
      const iso = toIsoDate(lastStart);
      if (!iso) {
        setDateError('Tanggal belum pas. Gunakan format HH-BB-TTTT.');
        return;
      }
      if (onCompleteSetup) {
        onCompleteSetup({
          ...(name.trim() ? { name: name.trim() } : {}),
          cycleGoal: selectedGoal || 'pantau',
          lastStart: iso,
          cycle,
          period,
          colorMode,
        });
        return;
      }
    }
    if (onCompleteSetup) {
      onCompleteSetup({
        ...(name.trim() ? { name: name.trim() } : {}),
        cycleGoal: selectedGoal || 'pantau',
        cycle,
        period,
        colorMode,
      });
    } else {
      onDone?.();
    }
  };

  const activeIntro = isIntro ? INTRO_SLIDES[step] : null;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.paper }}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} backgroundColor={C.paper} />
<<<<<<< HEAD
=======
      <Ambient dark={isDark} />
>>>>>>> a4b0baf (feat: implement markdown parsing and sanitization functions)

      <ScrollView
        contentContainerStyle={{
          flexGrow: 1,
          justifyContent: 'space-between',
          paddingHorizontal: 20,
          paddingTop: 14,
          paddingBottom: 20,
        }}
        keyboardShouldPersistTaps="handled"
      >
        {/* Top bar */}
        {isIntro ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 40 }}>
            <TideLogo size={22} />
            {step < 2 ? (
              <Pressable onPress={() => setStep(3)} hitSlop={10} style={{ paddingHorizontal: 10, paddingVertical: 8 }}>
                <BText size={14} weight={600} color={C.ink}>Lewati</BText>
              </Pressable>
            ) : (
              <View style={{ width: 48 }} />
            )}
          </View>
        ) : (
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 40 }}>
            <Pressable
              onPress={prev}
              accessibilityRole="button"
              accessibilityLabel="Kembali"
              style={{
                width: 40,
                height: 40,
                borderRadius: 20,
                backgroundColor: C.muted,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <AppIcon name="arrow-left" size={18} color={C.ink} />
            </Pressable>
            <TideLogo size={20} />
            <BText size={12.5} weight={600} color={C.soft} tabular>
              {isGoalStep ? '1 / 2' : '2 / 2'}
            </BText>
          </View>
        )}

        {/* Center stage */}
        <Animated.View
          {...panResponder.panHandlers}
          style={{
            flexGrow: 1,
            justifyContent: 'center',
            paddingVertical: 16,
            opacity: fade,
            transform: [{ translateX: slideX }],
          }}
        >
          {isIntro && activeIntro && (
            <View style={{ alignItems: 'center' }}>
              <View
                style={{
                  width: '100%',
<<<<<<< HEAD
                  height: 242,
=======
                  height: Math.max(232, Math.min(340, Math.round(screenHeight * 0.37))),
>>>>>>> a4b0baf (feat: implement markdown parsing and sanitization functions)
                  borderRadius: 28,
                  backgroundColor: isDark ? activeIntro.darkStageBg : activeIntro.stageBg,
                  alignItems: 'center',
                  justifyContent: 'center',
                  overflow: 'hidden',
<<<<<<< HEAD
                  padding: 16,
=======
                  padding: 0,
>>>>>>> a4b0baf (feat: implement markdown parsing and sanitization functions)
                }}
              >
                <OnboardingStageArtwork step={step} />
              </View>

              {/* Segmented pill indicators */}
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: 18 }}>
                {INTRO_SLIDES.map((s, idx) => {
                  const active = idx === step;
                  return (
                    <Pressable
                      key={s.id}
                      onPress={() => setStep(idx)}
                      accessibilityRole="tab"
                      accessibilityState={{ selected: active }}
                      style={{ paddingVertical: 8, paddingHorizontal: 2 }}
                    >
                      <View
                        style={{
                          width: active ? 24 : 6,
                          height: 5,
                          borderRadius: 99,
                          backgroundColor: active ? C.ink : C.stroke,
                        }}
                      />
                    </Pressable>
                  );
                })}
              </View>

              <BText
                title
                size={32}
                weight={800}
                style={{ textAlign: 'center', lineHeight: 36, marginTop: 8 }}
              >
                {activeIntro.title}
              </BText>
              <BText
                size={14.5}
                color={C.soft}
                style={{ textAlign: 'center', marginTop: 12, lineHeight: 22, maxWidth: 310 }}
              >
                {activeIntro.body}
              </BText>
            </View>
          )}

          {isGoalStep && (
            <View>
              <BText title size={31} weight={800} style={{ lineHeight: 35 }}>
                Kenali tujuanmu
              </BText>
              <BText size={14.5} color={C.soft} style={{ marginTop: 6, marginBottom: 18, lineHeight: 21 }}>
                Pilih fokus utama agar Tide menyesuaikan ringkasan dan pencatatan harian untukmu.
              </BText>
              <View style={{ gap: 11 }}>
                {GOAL_CARDS.map((card) => {
                  const active = selectedGoal === card.id;
                  const activeBg = C[card.selectedBgKey] || C.heroFolikular;
                  return (
                    <Pressable
                      key={card.id}
                      onPress={() => setSelectedGoal(card.id)}
                      accessibilityRole="radio"
                      accessibilityState={{ selected: active }}
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        gap: 13,
                        minHeight: 82,
                        padding: 15,
                        borderRadius: 22,
                        backgroundColor: active ? activeBg : C.card,
                        borderWidth: active ? 1.5 : 1,
                        borderColor: active ? card.selectedBorder : C.line,
                        ...(active
                          ? {
                              shadowColor: '#1C182B',
                              shadowOpacity: 0.08,
                              shadowRadius: 12,
                              shadowOffset: { width: 0, height: 4 },
                              elevation: 2,
                            }
                          : {}),
                      }}
                    >
                      <GoalEmblem card={card} active={active} isDark={isDark} />
                      <View style={{ flex: 1 }}>
                        <BText size={16} weight={800} color={C.ink}>{card.title}</BText>
                        <BText size={13} color={C.soft} style={{ marginTop: 2, lineHeight: 18 }}>{card.desc}</BText>
                        {active && (
                          <BText size={11.5} weight={600} color={C.ink} style={{ marginTop: 7, lineHeight: 16 }}>
                            {card.focusLine}
                          </BText>
                        )}
                      </View>
                      <View
                        style={{
                          width: 24,
                          height: 24,
                          borderRadius: 12,
                          alignItems: 'center',
                          justifyContent: 'center',
                          backgroundColor: active ? C.ink : 'transparent',
                          borderWidth: 1.5,
                          borderColor: active ? C.ink : C.stroke,
                        }}
                      >
                        {active && <AppIcon name="check" size={14} color={C.paper} />}
                      </View>
                    </Pressable>
                  );
                })}
              </View>
              <BText size={12.5} color={C.soft} style={{ textAlign: 'center', marginTop: 14 }}>
                {selectedGoal
                  ? 'Fokus ini bisa diganti kapan saja di Pengaturan.'
                  : 'Pilih satu tujuan untuk melanjutkan.'}
              </BText>
            </View>
          )}

          {isProfileStep && (
            <View>
              <BText title size={28} weight={800} style={{ lineHeight: 33 }}>
                Atur profil & siklus
              </BText>
              <BText size={14.5} color={C.soft} style={{ marginTop: 6, marginBottom: 18 }}>
                Semua pengaturan ini bisa diubah kapan saja nanti.
              </BText>

              <View style={{ gap: 14 }}>
                <View style={{ gap: 6 }}>
                  <BText size={13} weight={600} color={C.soft}>Nama panggilan</BText>
                  <Box
                    value={name}
                    onChangeText={setName}
                    maxLength={30}
                    placeholder="Contoh: Nadia"
                  />
                </View>

                <View style={{ gap: 6 }}>
                  <BText size={13} weight={600} color={C.soft}>Hari pertama haid terakhir (opsional)</BText>
                  <Box
                    value={lastStart}
                    onChangeText={(v) => {
                      const d = v.replace(/\D/g, '').slice(0, 8);
                      setLastStart([d.slice(0, 2), d.slice(2, 4), d.slice(4)].filter(Boolean).join('-'));
                      if (dateError) setDateError('');
                    }}
                    keyboardType="number-pad"
                    placeholder="HH-BB-TTTT"
                  />
                  {!!dateError && <BText size={12.5} color={C.berry}>{dateError}</BText>}
                </View>

                <View style={{ borderTopWidth: 1, borderBottomWidth: 1, borderColor: C.line, paddingVertical: 4 }}>
                  <StepperRow label="Panjang siklus" value={cycle} min={21} max={45} onChange={setCycle} />
                  <RoughLine />
                  <StepperRow label="Lama haid" value={period} min={2} max={10} onChange={setPeriod} />
                </View>

                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                  <BText size={13.5} weight={700}>Tampilan</BText>
                  <View style={{ flexDirection: 'row', gap: 6 }}>
                    <Chip
                      label="Terang"
                      on={colorMode === 'light'}
                      fill={C.lilac}
                      onPress={() => {
                        setColorMode('light');
                        onThemeChange?.({ colorMode: 'light' });
                      }}
                    />
                    <Chip
                      label="Gelap"
                      on={colorMode === 'dark'}
                      fill={C.lilac}
                      onPress={() => {
                        setColorMode('dark');
                        onThemeChange?.({ colorMode: 'dark' });
                      }}
                    />
                  </View>
                </View>
              </View>
            </View>
          )}
        </Animated.View>

        {/* Footer actions */}
        <View style={{ paddingTop: 8 }}>
          {isIntro && step < 2 && (
            <Pressable
              onPress={next}
              accessibilityRole="button"
              style={{
                minHeight: 52,
                borderRadius: 999,
                backgroundColor: C.berry,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <BText size={15} weight={700} color={C.onBerry}>Lanjut</BText>
            </Pressable>
          )}

          {isIntro && step === 2 && (
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <Pressable
                onPress={onSignIn || onDone}
                accessibilityRole="button"
                style={{
                  minHeight: 52,
                  minWidth: 110,
                  borderRadius: 999,
                  backgroundColor: C.muted,
                  alignItems: 'center',
                  justifyContent: 'center',
                  paddingHorizontal: 18,
                }}
              >
                <BText size={15} weight={700} color={C.ink}>Masuk</BText>
              </Pressable>
              <Pressable
                onPress={next}
                accessibilityRole="button"
                style={{
                  flex: 1,
                  minHeight: 52,
                  borderRadius: 999,
                  backgroundColor: C.berry,
                  alignItems: 'center',
                  justifyContent: 'center',
                  paddingHorizontal: 20,
                }}
              >
                <BText size={15} weight={700} color={C.onBerry}>Mulai sekarang</BText>
              </Pressable>
            </View>
          )}

          {isGoalStep && (
            <View>
              <Pressable
                disabled={!selectedGoal}
                onPress={next}
                accessibilityRole="button"
                style={{
                  minHeight: 52,
                  borderRadius: 999,
                  backgroundColor: selectedGoal ? C.berry : C.muted,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <BText size={15} weight={700} color={selectedGoal ? C.onBerry : C.soft}>
                  {selectedGoal ? 'Lanjut ke profil' : 'Pilih tujuan dulu'}
                </BText>
              </Pressable>
              {onSignIn && (
                <Pressable onPress={onSignIn} style={{ alignItems: 'center', paddingTop: 12 }}>
                  <BText size={13} color={C.soft}>
                    Sudah punya akun?{' '}
                    <BText size={13} weight={700} color={C.ink}>Masuk</BText>
                  </BText>
                </Pressable>
              )}
            </View>
          )}

          {isProfileStep && (
            <View>
              <Pressable
                onPress={finishSetup}
                accessibilityRole="button"
                style={{
                  minHeight: 52,
                  borderRadius: 999,
                  backgroundColor: C.berry,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <BText size={15} weight={700} color={C.onBerry}>Simpan dan mulai</BText>
              </Pressable>
              <Pressable onPress={onDone} style={{ alignItems: 'center', paddingTop: 10, paddingBottom: 4 }}>
                <BText size={13} weight={600} color={C.soft}>Lewati dulu</BText>
              </Pressable>
            </View>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
