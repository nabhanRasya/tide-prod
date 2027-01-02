import {useEffect, useRef, useState} from 'react';
import {
  AnimatePresence,
  MotionConfig,
  type MotionValue,
  motion,
  useInView,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  useVelocity,
} from 'motion/react';
import {applyDocumentSeo} from '../lib/seo';
import './landing.css';
import {
  Bintang,
  Buka,
  Buku,
  Bunga,
  Daun,
  Gembok,
  Hati,
  type IconProps,
  Langkah,
  Menu,
  Obrolan,
  Orang,
  Panah,
  Ponsel,
  Tameng,
  Tanya,
  Tutup,
} from './icons';

import {Mascot as PhaseMascot} from '../components/doodles';
import {
  type LandingConfig,
  type StoreUrls,
  isConfiguredAppUrl,
  resolveLandingConfig,
} from './config';
import {
  LOCALE_STORAGE_KEY,
  TRANSLATIONS,
  type TranslationContent,
  formatPlatformLabel,
  getInitialLocale,
  persistLocale,
} from './i18n';
import {ImageSlot} from './ImageSlot';
import {BlurFade} from './magicui/blur-fade';
import {InteractiveHoverButton} from './magicui/interactive-hover-button';
import {ProgressiveBlur} from './magicui/progressive-blur';
import {Iphone} from './magicui/iphone';
import {ShimmerButton} from './magicui/shimmer-button';
import {BorderBeam} from './magicui/border-beam';
import {MagicCard} from './magicui/magic-card';
import {Particles} from './magicui/particles';
import {TextAnimate} from './magicui/text-animate';
import {
  EMAIL_MAX_LENGTH,
  type Locale,
  SubmissionError,
  type WaitlistPlatform,
  submitNewsletterSubscriber,
  submitWaitlistEntry,
  validateEmail,
} from './submissions';

import mascot from './assets/mascot.webp';
import mascotMark from './assets/mascot-mark.webp';
import beranda from './assets/beranda.webp';
import curhat from './assets/curhat.webp';
import konektor from './assets/konektor.webp';
import kalender from './assets/kalender.webp';
import komunitas from './assets/komunitas.webp';
import riwayat from './assets/riwayat.webp';
import rumputImg from './images/rumput.webp';

export interface LandingProps {
  appUrl?: string;
  storeUrl?: Partial<StoreUrls>;
  subscribeUrl?: string;
  contactEmail?: string;
  initialLocale?: Locale;
  onOpenApp?: (context: {locale: Locale; source: string}) => void;
  onNavigateLegal?: (page: 'privasi' | 'ketentuan', locale: Locale) => void;
  onAssetsReady?: () => void;
}

interface WaitlistOpenOptions {
  platform?: WaitlistPlatform;
  source?: string;
}

function getBasePath(): string {
  const baseUrl = (import.meta as ImportMeta & {env?: {BASE_URL?: string}}).env?.BASE_URL;
  return (baseUrl || '/').replace(/\/+$/, '');
}

function withLocaleHref(href: string, locale: Locale, contactEmail?: string): string {
  if (href === '/privasi.html' || href === '/ketentuan.html') {
    return `${getBasePath()}${href}?lang=${locale}`;
  }
  if (href.startsWith('mailto:') && contactEmail) {
    return `mailto:${contactEmail}`;
  }
  return href;
}

function appendLocaleToAppUrl(appUrl: string, locale: Locale): string {
  if (!appUrl || appUrl.startsWith('#')) return appUrl;
  try {
    const base = typeof window !== 'undefined' ? window.location.origin : 'https://tideapp.id';
    const parsed = new URL(appUrl, base);
    if (!parsed.searchParams.has('lang')) {
      parsed.searchParams.set('lang', locale);
    }
    return appUrl.startsWith('http://') || appUrl.startsWith('https://')
      ? parsed.toString()
      : `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return appUrl;
  }
}

/** Efek berat hanya dipasang saat terlihat di layar; bisa dimatikan di ponsel. */
function Hidup({children, desktop = false, className = ''}: {children: React.ReactNode; desktop?: boolean; className?: string}) {
  const ref = useRef<HTMLDivElement>(null);
  const terlihat = useInView(ref);
  const [isDesktop, setIsDesktop] = useState(() =>
    !desktop || (typeof window !== 'undefined' && window.matchMedia('(min-width: 40rem)').matches),
  );

  useEffect(() => {
    if (!desktop) {
      setIsDesktop(true);
      return;
    }
    const mq = window.matchMedia('(min-width: 40rem)');
    const update = () => setIsDesktop(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, [desktop]);

  return (
    <div ref={ref} aria-hidden="true" className={`pointer-events-none absolute inset-0 rounded-[inherit] ${className}`}>
      {terlihat && isDesktop && children}
    </div>
  );
}

function AppleGlyph({size = 18}: {size?: number}) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
      <path d="M11.182.008C11.148-.03 9.923.023 8.857 1.18c-1.066 1.156-.902 2.482-.878 2.516s1.52.087 2.475-1.258.762-2.391.728-2.43m3.314 11.733c-.048-.096-2.325-1.234-2.113-3.422s1.675-2.789 1.698-2.854-.597-.79-1.254-1.157a3.7 3.7 0 0 0-1.563-.434c-.108-.003-.483-.095-1.254.116-.508.139-1.653.589-1.968.607-.316.018-1.256-.522-2.267-.665-.647-.125-1.333.131-1.824.328-.49.196-1.422.754-2.074 2.237-.652 1.482-.311 3.83-.067 4.56s.625 1.924 1.273 2.796c.576.984 1.34 1.667 1.659 1.899s1.219.386 1.843.067c.502-.308 1.408-.485 1.766-.472.357.013 1.061.154 1.782.539.571.197 1.111.115 1.652-.105.541-.221 1.324-1.059 2.238-2.758q.52-1.185.473-1.282" />
    </svg>
  );
}

function PlayGlyph({size = 18}: {size?: number}) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
      <path d="M14.222 9.374c1.037-.61 1.037-2.137 0-2.748L11.528 5.04 8.32 8l3.207 2.96zm-3.595 2.116L7.583 8.68 1.03 14.73c.201 1.029 1.36 1.61 2.303 1.055zM1 13.396V2.603L6.846 8zM1.03 1.27l6.553 6.05 3.044-2.81L3.333.215C2.39-.341 1.231.24 1.03 1.27" />
    </svg>
  );
}

function BothGlyph({size = 18}: {size?: number}) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="4" y="3" width="10" height="18" rx="2.5" />
      <path d="M14 7h4a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-4" />
      <path d="M8.5 17h1" />
    </svg>
  );
}

function CheckGlyph({size = 24}: {size?: number}) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5 12.5 9.5 17 19 7.5" />
    </svg>
  );
}

function Cta({
  label,
  small = false,
  interactive = false,
  source,
  hasAppConnection,
  onLaunchApp,
  onOpenPlatform,
}: {
  label: string;
  small?: boolean;
  interactive?: boolean;
  source: string;
  hasAppConnection: boolean;
  onLaunchApp: (source: string) => void;
  onOpenPlatform: (opts?: WaitlistOpenOptions) => void;
}) {
  const handleClick = () => {
    if (hasAppConnection) {
      onLaunchApp(source);
      return;
    }
    onOpenPlatform({platform: 'both', source});
  };

  const content = (
    <span className="relative z-10 flex items-center gap-3">
      {label}
      <span className={`flex items-center justify-center rounded-full bg-white text-[#5B3EC7] shadow-xs transition-transform group-hover:translate-x-0.5 ${small ? 'size-7' : 'size-9'}`}>
        <Panah size={small ? 15 : 19} />
      </span>
    </span>
  );
  const className = `group font-semibold ${small ? 'py-1 pr-1 pl-4 text-caption1' : 'py-1.5 pr-1.5 pl-6 text-footnote'}`;

  if (interactive) {
    return (
      <InteractiveHoverButton className="font-semibold" onClick={handleClick}>
        {label}
      </InteractiveHoverButton>
    );
  }

  return (
    <ShimmerButton
      background="linear-gradient(135deg, #6E52DF 0%, #5B3EC7 58%, #472CA8 100%)"
      shimmerDuration="3s"
      className={className}
      onClick={handleClick}
    >
      {content}
    </ShimmerButton>
  );
}

function LanguageSwitch({
  locale,
  onChange,
  label,
  compact = false,
}: {
  locale: Locale;
  onChange: (next: Locale) => void;
  label: string;
  compact?: boolean;
}) {
  return (
    <div role="group" aria-label={label} className={`lang-switch ${compact ? 'is-compact' : ''}`}>
      {(['id', 'en'] as const).map((code) => (
        <button
          key={code}
          type="button"
          aria-pressed={locale === code}
          onClick={() => onChange(code)}
          className={locale === code ? 'is-active' : ''}
        >
          {code.toUpperCase()}
        </button>
      ))}
    </div>
  );
}

function PlatformModal({
  open,
  initialPlatform,
  source,
  locale,
  t,
  hasAppConnection,
  onLaunchApp,
  onClose,
}: {
  open: boolean;
  initialPlatform: WaitlistPlatform;
  source: string;
  locale: Locale;
  t: TranslationContent;
  hasAppConnection: boolean;
  onLaunchApp: (source: string) => void;
  onClose: () => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [platform, setPlatform] = useState<WaitlistPlatform>(initialPlatform);
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedEmail, setSubmittedEmail] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    setPlatform(initialPlatform);
  }, [initialPlatform, open]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      setErrorMessage('');
      setSubmittedEmail('');
      dialog.showModal();
      window.setTimeout(() => inputRef.current?.focus(), 60);
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    if (!validateEmail(email)) {
      setErrorMessage(t.waitlist.invalidEmail);
      inputRef.current?.focus();
      return;
    }

    setSubmitting(true);
    setErrorMessage('');
    try {
      const savedEmail = await submitWaitlistEntry({
        email,
        platform,
        locale,
        source,
      });
      setSubmittedEmail(savedEmail);
      setEmail('');
    } catch (err) {
      if (err instanceof SubmissionError && err.code === 'invalid_email') {
        setErrorMessage(t.waitlist.invalidEmail);
      } else if (err instanceof SubmissionError && err.code === 'quota_exceeded') {
        setErrorMessage(t.waitlist.quotaError);
      } else {
        setErrorMessage(t.waitlist.genericError);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const platformOptions: {
    id: WaitlistPlatform;
    icon: React.ReactNode;
    title: string;
    note: string;
  }[] = [
    {id: 'ios', icon: <AppleGlyph size={18} />, ...t.waitlist.platforms.ios},
    {id: 'android', icon: <PlayGlyph size={17} />, ...t.waitlist.platforms.android},
    {id: 'both', icon: <BothGlyph size={18} />, ...t.waitlist.platforms.both},
  ];

  return (
    <dialog
      ref={dialogRef}
      className="pilih"
      aria-labelledby="pilih-judul"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === dialogRef.current) onClose();
      }}
    >
      <button type="button" className="pilih-tutup" aria-label={t.waitlist.closeAria} onClick={onClose}>
        ×
      </button>

      {submittedEmail ? (
        <div className="waitlist-sukses">
          <div className="waitlist-ikon-sukses" aria-hidden="true">
            <CheckGlyph size={26} />
          </div>
          <h2 id="pilih-judul">{t.waitlist.successTitle}</h2>
          <p className="waitlist-sub">
            {t.waitlist.successLead} <strong>{submittedEmail}</strong> {t.waitlist.successPlatformPrefix}{' '}
            <strong>{formatPlatformLabel(platform, locale)}</strong>.
          </p>
          <div className="waitlist-badge-platform">{formatPlatformLabel(platform, locale)}</div>
          <div className="waitlist-aksi-sukses">
            <button type="button" className="waitlist-kirim" onClick={onClose}>
              {t.waitlist.done}
            </button>
            <button
              type="button"
              className="waitlist-ulang"
              onClick={() => {
                setSubmittedEmail('');
                setErrorMessage('');
                window.setTimeout(() => inputRef.current?.focus(), 40);
              }}
            >
              {t.waitlist.registerAnother}
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate>
          <span className="waitlist-tag">{t.waitlist.badge}</span>
          <h2 id="pilih-judul">{t.waitlist.title}</h2>
          <p className="waitlist-sub">{t.waitlist.sub}</p>

          {hasAppConnection && (
            <>
              <button
                type="button"
                className="waitlist-web-cta"
                onClick={() => {
                  onClose();
                  onLaunchApp('modal_web');
                }}
              >
                <div>
                  <strong>{t.waitlist.openWebTitle}</strong>
                  <small>{t.waitlist.openWebNote}</small>
                </div>
                <span className="waitlist-web-arrow" aria-hidden="true">
                  <Panah size={16} />
                </span>
              </button>
              <div className="waitlist-divider">{t.waitlist.dividerWaitlist}</div>
            </>
          )}

          <div role="radiogroup" aria-label={t.waitlist.platformGroupAria} className="waitlist-platforms">
            {platformOptions.map((item) => {
              const active = platform === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => setPlatform(item.id)}
                  className={`waitlist-platform-card ${active ? 'is-selected' : ''}`}
                >
                  <span className="waitlist-platform-icon">{item.icon}</span>
                  <strong>{item.title}</strong>
                  <small>{item.note}</small>
                </button>
              );
            })}
          </div>

          <div className="waitlist-field">
            <label htmlFor="waitlist-email">{t.waitlist.emailLabel}</label>
            <input
              ref={inputRef}
              id="waitlist-email"
              type="email"
              inputMode="email"
              autoComplete="email"
              maxLength={EMAIL_MAX_LENGTH}
              required
              placeholder={t.waitlist.emailPlaceholder}
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (errorMessage) setErrorMessage('');
              }}
            />
          </div>

          {errorMessage && (
            <p role="alert" className="waitlist-error">
              {errorMessage}
            </p>
          )}

          <button type="submit" disabled={submitting} className="waitlist-kirim">
            {submitting ? t.waitlist.submitting : t.waitlist.submit}
          </button>
          <p className="waitlist-hint">{t.waitlist.privacyHint}</p>
        </form>
      )}
    </dialog>
  );
}

function Tag({icon: Icon, children}: {icon: typeof Daun; children: string}) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-accent/15 bg-white px-3 py-1.5 pl-3 text-caption1 font-semibold text-soft shadow-sm">
      <Icon size={20} /> {children}
    </span>
  );
}

function Heading({
  icon,
  tag,
  title,
  sub,
  locale,
}: {
  icon: typeof Daun;
  tag: string;
  title: string;
  sub: string;
  locale: Locale;
}) {
  return (
    <BlurFade inView className="mx-auto max-w-xl text-center">
      <Tag icon={icon}>{tag}</Tag>
      <TextAnimate
        key={`${locale}-${title}`}
        as="h2"
        by="word"
        animation="slideUp"
        once
        duration={0.9}
        className="mt-4 text-title1 leading-tight font-semibold text-balance sm:text-display"
      >
        {title}
      </TextAnimate>
      <p className="mx-auto mt-3 max-w-md text-footnote text-pretty text-soft">{sub}</p>
    </BlurFade>
  );
}

const Mascot = ({className = ''}: {className?: string}) => (
  <div className={className}>
    <img src={mascot} alt="" decoding="async" fetchPriority="high" className="w-full animate-float drop-shadow-[0_14px_18px_rgba(190,30,140,0.3)]" style={{animationDelay: 'inherit'}} />
  </div>
);

/** Maskot fase dari aplikasi, hanya sebagai hiasan melayang. */
function Buddy({phase, className, delay = 0}: {phase: 'haid' | 'folikular' | 'subur' | 'luteal' | 'telat'; className: string; delay?: number}) {
  return (
    <div aria-hidden="true" className={`pointer-events-none absolute ${className}`}>
      <div className="animate-float drop-shadow-[0_12px_16px_rgba(60,30,120,0.22)] [&_svg]:!h-auto [&_svg]:!w-full" style={{animationDelay: `${-delay}s`}}>
        <PhaseMascot phase={phase} size={96} />
      </div>
    </div>
  );
}

function Nav({
  t,
  locale,
  hasAppConnection,
  onLaunchApp,
  onLocaleChange,
  onOpenPlatform,
}: {
  t: TranslationContent;
  locale: Locale;
  hasAppConnection: boolean;
  onLaunchApp: (source: string) => void;
  onLocaleChange: (next: Locale) => void;
  onOpenPlatform: (opts?: WaitlistOpenOptions) => void;
}) {
  const [open, setOpen] = useState(false);
  const [aktif, setAktif] = useState('#atas');
  const navRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const sections = t.nav.map(([, h]) => [h, document.querySelector(h)] as const);
    let raf = 0;
    const cek = () => {
      raf = 0;
      const threshold = window.innerHeight * 0.4;
      let kini = '#atas';
      for (const [h, el] of sections) {
        if (el && el.getBoundingClientRect().top <= threshold) kini = h;
      }
      setAktif((prev) => (prev === kini ? prev : kini));
    };
    const onScroll = () => {
      if (!raf) raf = window.requestAnimationFrame(cek);
    };
    cek();
    window.addEventListener('scroll', onScroll, {passive: true});
    return () => {
      if (raf) window.cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScroll);
    };
  }, [t.nav]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    const onPointerDown = (e: PointerEvent) => {
      if (navRef.current && !navRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('pointerdown', onPointerDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('pointerdown', onPointerDown);
    };
  }, [open]);

  return (
    <header className="absolute inset-x-0 top-0 z-30 px-4 pt-4 sm:px-10">
      <nav ref={navRef} aria-label={t.navAria} className="mx-auto max-w-6xl text-white">
        <div className="flex items-center justify-between gap-3">
          <a href="#atas" aria-label={t.brandAria} className="flex items-center gap-2 font-display text-title2 font-extrabold">
            <img src={mascotMark} alt="" decoding="async" fetchPriority="high" className="h-9 w-9 object-contain drop-shadow-[0_3px_8px_rgba(40,20,80,0.16)]" />
            <span>tide</span>
          </a>
          <div className="hidden gap-8 text-footnote font-medium md:flex">
            {t.nav.map(([label, h]) => (
              <a key={h} href={h} aria-current={aktif === h ? 'location' : undefined}>
                {label}
              </a>
            ))}
          </div>
          <div className="flex items-center gap-2">
            <Cta
              small
              label={t.navCta}
              source="navbar_cta"
              hasAppConnection={hasAppConnection}
              onLaunchApp={onLaunchApp}
              onOpenPlatform={onOpenPlatform}
            />
            <button
              type="button"
              className="rounded-full p-2 md:hidden"
              aria-label={t.menuAria}
              aria-expanded={open}
              onClick={() => setOpen(!open)}
            >
              {open ? <Tutup size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>
        {open && (
          <div className="mt-2 grid rounded-2xl bg-white p-4 text-ink shadow-xl md:hidden">
            {t.nav.map(([label, h]) => (
              <a key={h} href={h} onClick={() => setOpen(false)} className="py-2 font-medium">
                {label}
              </a>
            ))}
            <div className="nav-lang-row">
              <span>{t.languageLabel}</span>
              <LanguageSwitch locale={locale} onChange={onLocaleChange} label={t.languageLabel} compact />
            </div>
          </div>
        )}
      </nav>
    </header>
  );
}

/** Masuk dari bawah; opasitas selesai cepat agar tidak tampak seperti bayangan. */
function Naik({delay, className, children}: {delay: number; className: string; children: React.ReactNode}) {
  return (
    <motion.div
      className={className}
      initial={{opacity: 0, y: 56}}
      animate={{opacity: 1, y: 0}}
      transition={{y: {delay, duration: 0.9, ease: [0.16, 1, 0.3, 1]}, opacity: {delay, duration: 0.28}}}
    >
      {children}
    </motion.div>
  );
}

function Hero({
  t,
  locale,
  hasAppConnection,
  onLaunchApp,
  onOpenPlatform,
}: {
  t: TranslationContent;
  locale: Locale;
  hasAppConnection: boolean;
  onLaunchApp: (source: string) => void;
  onOpenPlatform: (opts?: WaitlistOpenOptions) => void;
}) {
  const ref = useRef<HTMLElement>(null);
  const diam = useReducedMotion();
  const {scrollYProgress} = useScroll({target: ref, offset: ['start start', 'end start']});
  const p = useSpring(scrollYProgress, {stiffness: 90, damping: 26});
  const latarY = useTransform(p, [0, 1], ['0%', diam ? '0%' : '22%']);
  const teksY = useTransform(p, [0, 1], [0, diam ? 0 : 140]);
  const teksOpacity = useTransform(p, [0, 0.65], [1, diam ? 1 : 0]);
  const ponselY = useTransform(p, [0, 1], [0, diam ? 0 : -60]);
  return (
    <section ref={ref} id="atas" className="relative overflow-hidden px-4 pt-24 pb-16 text-center sm:pt-28">
      <motion.div aria-hidden="true" className="absolute inset-0" style={{y: latarY}}>
        <motion.div className="absolute inset-0" initial={{scale: 1.12}} animate={{scale: 1}} transition={{duration: 1.8, ease: [0.16, 1, 0.3, 1]}}>
          <ImageSlot name="hero" priority size="1200×896" label="bottom-3 left-3" />
            <ProgressiveBlur className="h-28 sm:h-40" />
        </motion.div>
      </motion.div>
      <span aria-hidden="true" className="hero-rumput" />
      <motion.div className="relative mx-auto max-w-3xl text-white" style={{y: teksY, opacity: teksOpacity}}>
        <TextAnimate
          key={`${locale}-hero-title`}
          as="h1"
          by="word"
          animation="slideUp"
          once
          delay={0.05}
          duration={0.5}
          className="mt-4 text-large-title leading-[1.08] font-semibold text-balance drop-shadow-sm sm:text-display"
        >
          {t.hero.title}
        </TextAnimate>
        <BlurFade delay={0.15}>
          <p className="mx-auto mt-4 max-w-md text-footnote text-pretty sm:text-callout">{t.hero.subtitle}</p>
        </BlurFade>
        <BlurFade delay={0.2} className="mt-6 flex justify-center">
          <Cta
            label={t.hero.cta}
            interactive
            source="hero_cta"
            hasAppConnection={hasAppConnection}
            onLaunchApp={onLaunchApp}
            onOpenPlatform={onOpenPlatform}
          />
        </BlurFade>
        <BlurFade delay={0.25}>
          <p className="hero-catatan">{t.hero.note}</p>
        </BlurFade>
      </motion.div>
      <div className="hero-panggung relative mx-auto mt-10 max-w-xl">
        <Mascot className="maskot-kiri hero-muncul absolute bottom-6 left-1 z-20 w-24 -rotate-12 sm:-left-3 sm:w-40" />
        <Buddy phase="subur" className="hp-sembunyi hero-muncul top-0 -left-3 z-20 w-12 -rotate-12 sm:-left-28 sm:w-20" delay={1} />
        <Buddy phase="telat" className="hp-sembunyi hero-muncul -right-2 bottom-4 z-20 w-16 rotate-12 sm:-right-24 sm:w-28" delay={2} />
        <Buddy phase="haid" className="maskot-kanan hero-muncul z-20" delay={3} />
        {/* hanya ponsel yang ber-parallax (di belakang rumput); maskot tetap di depan */}
        <motion.div style={{y: ponselY}} className="relative z-10 flex items-start justify-center">
          <Naik delay={0.3} className="z-10 w-[48%] max-w-[250px] -rotate-6">
            <div className="animate-float drop-shadow-2xl">
              <Iphone src={beranda} aria-label={t.hero.phoneHomeAlt} />
            </div>
          </Naik>
          <Naik delay={0.4} className="mt-6 -ml-3 w-[45%] max-w-[232px] rotate-6">
            <div className="animate-float drop-shadow-2xl [animation-delay:-3.5s]">
              <Iphone src={curhat} aria-label={t.hero.phoneChatAlt} />
            </div>
          </Naik>
        </motion.div>
      </div>
    </section>
  );
}

const Inline = ({icon: Icon, tone}: {icon: typeof Daun; tone?: IconProps['tone']}) => (
  <Icon size={32} tone={tone} className="inline -translate-y-0.5" />
);

/** Satu kata yang menyala sesuai posisi gulir (pola Text Reveal Magic UI). */
function Kata({p, i, n, children}: {p: MotionValue<number>; i: number; n: number; children: React.ReactNode}) {
  const opacity = useTransform(p, [i / n, (i + 1) / n], [0.22, 1]);
  return (
    <>
      <motion.span className="inline-block" style={{opacity}}>
        {children}
      </motion.span>{' '}
    </>
  );
}

function Meet({t}: {t: TranslationContent}) {
  const ref = useRef<HTMLParagraphElement>(null);
  const diam = useReducedMotion();
  const {scrollYProgress} = useScroll({target: ref, offset: ['start 0.92', 'end 0.55']});
  const kata = (txt: string) => txt.split(' ');
  const [p1, p2, p3, p4] = t.meet.parts;
  const isi: React.ReactNode[] = [
    ...kata(p1),
    <img key="m" src={mascot} alt="" loading="eager" decoding="async" className="inline h-9 w-auto -translate-y-0.5" />,
    ...kata(p2),
    <Inline key="h" icon={Hati} tone="pink" />,
    ...kata(p3),
    <Inline key="d" icon={Daun} tone="hijau" />,
    ...kata(p4),
  ];
  return (
    <section id="tentang" className="relative overflow-hidden px-4 py-24">
      <BlurFade inView className="mx-auto max-w-3xl text-center">
        <Tag icon={Daun}>{t.meet.tag}</Tag>
      </BlurFade>
      <p ref={ref} className="mx-auto mt-5 max-w-3xl text-center font-display text-title2 leading-relaxed font-medium sm:text-large-title sm:leading-[1.5]">
        {isi.map((x, i) =>
          diam ? (
            <span key={i}>{x} </span>
          ) : (
            <Kata key={i} p={scrollYProgress} i={i} n={isi.length}>
              {x}
            </Kata>
          ),
        )}
      </p>
      <div className="fase">
        {t.meet.phases.map(([phase, title, text]) => (
          <div key={phase}>
            <div className="fase-maskot">
              <Buddy phase={phase} className="" />
            </div>
            <h3>{title}</h3>
            <p>{text}</p>
          </div>
        ))}
      </div>
      <p className="fase-catatan">{t.meet.note}</p>
    </section>
  );
}

const FEATURE_META = [
  {src: kalender, y: 235, slot: 'fitur-1', span: 'lg:col-span-2'},
  {src: curhat, y: 440, slot: 'fitur-2', span: 'lg:col-span-2'},
  {src: riwayat, y: 235, slot: 'fitur-3', span: 'lg:col-span-2'},
  {src: konektor, y: 0, slot: 'fitur-4', span: 'lg:col-span-3'},
  {src: komunitas, y: 228, slot: 'fitur-5', span: 'md:col-span-2 lg:col-span-3'},
] as const;

function Features({t, locale}: {t: TranslationContent; locale: Locale}) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({left: false, right: true});

  useEffect(() => {
    const el = trackRef.current;
    if (!el) return;
    let raf = 0;
    const sync = () => {
      raf = 0;
      const maxScroll = el.scrollWidth - el.clientWidth;
      if (maxScroll <= 4) {
        setEdges((prev) => (!prev.left && !prev.right ? prev : {left: false, right: false}));
        return;
      }
      const left = el.scrollLeft > 8;
      const right = el.scrollLeft < maxScroll - 8;
      setEdges((prev) => (prev.left === left && prev.right === right ? prev : {left, right}));
    };
    const onScroll = () => {
      if (!raf) raf = window.requestAnimationFrame(sync);
    };
    sync();
    el.addEventListener('scroll', onScroll, {passive: true});
    window.addEventListener('resize', sync);
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(sync) : null;
    ro?.observe(el);
    return () => {
      if (raf) window.cancelAnimationFrame(raf);
      el.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', sync);
      ro?.disconnect();
    };
  }, []);

  return (
    <section id="fitur" className="relative overflow-hidden bg-linear-to-b from-white via-mist to-white px-4 py-20">
      <Heading icon={Hati} tag={t.features.tag} title={t.features.title} sub={t.features.sub} locale={locale} />
      <div className="fitur-wadah relative mx-auto mt-12 max-w-5xl">
        <div ref={trackRef} className="fitur-daftar grid gap-4 md:grid-cols-2 lg:grid-cols-6">
          {t.features.items.map((item, i) => {
            const meta = FEATURE_META[i];
            return (
              <BlurFade inView delay={(i % 3) * 0.1} key={meta.slot} className={meta.span}>
                <article className="group h-full rounded-2xl">
                  <MagicCard className="h-full rounded-2xl" gradientSize={260} gradientColor="#e9e2ff" gradientOpacity={0.55} gradientFrom="#8b6ef0" gradientTo="#f0a8d4">
                    <div className="p-2">
                      <div className="relative h-64 overflow-hidden rounded-xl">
                        <ImageSlot name={meta.slot} size="900×640" label="top-2 left-2" />
                        <div className="relative mx-auto mt-9 h-full w-[78%] max-w-[290px] overflow-hidden rounded-t-2xl bg-white shadow-xl shadow-brand/15 transition-transform duration-500 group-hover:-translate-y-2">
                          <img
                            src={meta.src}
                            alt={`${t.features.screenshotPrefix} ${item.title}`}
                            loading="eager"
                            decoding="async"
                            className="w-full"
                            style={{transform: `translateY(-${(meta.y / 1688) * 100}%)`}}
                          />
                        </div>
                      </div>
                      <div className="px-2 py-3">
                        <h3 className="text-body font-semibold">{item.title}</h3>
                        <p className="mt-1 text-caption1 leading-relaxed text-soft">{item.text}</p>
                      </div>
                    </div>
                  </MagicCard>
                </article>
              </BlurFade>
            );
          })}
        </div>
        <div aria-hidden="true" className={`fitur-blur fitur-blur-kiri ${edges.left ? 'is-visible' : ''}`} />
        <div aria-hidden="true" className={`fitur-blur fitur-blur-kanan ${edges.right ? 'is-visible' : ''}`} />
      </div>
    </section>
  );
}

const STEP_ICONS = [Orang, Langkah, Obrolan, Buku] as const;

function Step({i, t}: {i: number; t: TranslationContent}) {
  const Icon = STEP_ICONS[i];
  const s = t.how.steps[i];
  return (
    <BlurFade inView delay={i * 0.1} className="h-full">
      <MagicCard className="h-full rounded-2xl transition-transform duration-500 hover:-translate-y-1" gradientSize={220} gradientColor="#e9e2ff" gradientOpacity={0.55} gradientFrom="#8b6ef0" gradientTo="#f0a8d4">
        <div className="relative flex h-full flex-col p-6">
          <span className="ikon-kotak">
            <Icon size={34} />
          </span>
          <h3 className="mt-auto pt-10 text-body font-semibold">{s.title}</h3>
          <p className="mt-1.5 text-caption1 leading-relaxed text-soft">{s.text}</p>
        </div>
      </MagicCard>
    </BlurFade>
  );
}

function How({t, locale}: {t: TranslationContent; locale: Locale}) {
  return (
    <section id="cara" className="relative overflow-hidden bg-linear-to-b from-white via-mist to-white px-4 py-20">
      <Heading icon={Langkah} tag={t.how.tag} title={t.how.title} sub={t.how.sub} locale={locale} />
      <div className="mx-auto mt-12 grid max-w-4xl gap-4 lg:grid-cols-[1fr_19rem_1fr]">
        <div className="grid gap-4 lg:grid-rows-2">
          <Step i={0} t={t} />
          <Step i={1} t={t} />
        </div>
        <div className="relative h-[27rem] overflow-hidden rounded-2xl max-lg:order-first">
          <ImageSlot name="cara-kerja" size="760×1080" label="top-2 left-2" />
          <div className="relative mx-auto mt-8 w-60">
            <Iphone src={beranda} aria-label={t.how.phoneAlt} />
          </div>
          <Hidup desktop>
            <BorderBeam size={140} duration={9} borderWidth={2} colorFrom="#ffffff" colorTo="#c9a8ff" />
          </Hidup>
        </div>
        <div className="grid gap-4 lg:grid-rows-2">
          <Step i={2} t={t} />
          <Step i={3} t={t} />
        </div>
      </div>
    </section>
  );
}

function Faq({
  t,
  locale,
  contactEmail,
}: {
  t: TranslationContent;
  locale: Locale;
  contactEmail: string;
}) {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <section id="faq" className="relative overflow-hidden px-4 py-20">
      <div className="faq-tata">
        <div className="faq-kepala">
          <Heading icon={Tanya} tag={t.faq.tag} title={t.faq.title} sub={t.faq.sub} locale={locale} />
          <p className="faq-kontak">
            {t.faq.contactLead} <a href={`mailto:${contactEmail}`}>{t.faq.contactLink}</a>
          </p>
        </div>
        <div className="faq-daftar grid gap-3">
          {t.faq.items.map(([q, a], i) => (
            <div key={i} className="rounded-xl bg-white shadow-[0_6px_24px_-10px_rgba(98,71,201,0.2)]">
              <h3>
                <button
                  type="button"
                  id={`q${i}`}
                  aria-expanded={open === i}
                  aria-controls={`a${i}`}
                  onClick={() => setOpen(open === i ? null : i)}
                  className="flex w-full cursor-pointer items-center justify-between gap-4 px-5 py-4 text-left font-sans text-footnote font-semibold"
                >
                  {q}
                  <span className="faq-panah">
                    <Buka size={14} className={`transition-transform duration-300 ${open === i ? 'rotate-180' : ''}`} />
                  </span>
                </button>
              </h3>
              <AnimatePresence initial={false}>
                {open === i && (
                  <motion.div
                    id={`a${i}`}
                    role="region"
                    aria-labelledby={`q${i}`}
                    initial={{height: 0, opacity: 0}}
                    animate={{height: 'auto', opacity: 1}}
                    exit={{height: 0, opacity: 0}}
                    transition={{duration: 0.3}}
                    className="overflow-hidden"
                  >
                    <p className="px-5 pb-5 text-footnote leading-relaxed text-soft">{a}</p>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

const EXTRA_ICONS = [Buku, Bintang, Gembok] as const;

function Extras({t, locale}: {t: TranslationContent; locale: Locale}) {
  return (
    <section id="lainnya" className="px-4 py-20">
      <Heading icon={Buku} tag={t.extras.tag} title={t.extras.title} sub={t.extras.sub} locale={locale} />
      <div className="lain-grid">
        {t.extras.items.map(([title, text], i) => {
          const Icon = EXTRA_ICONS[i];
          return (
            <div key={i} className="rounded-2xl bg-mist p-6">
              <Icon size={44} />
              <h3 className="mt-4 text-body font-semibold">{title}</h3>
              <p className="mt-1 text-footnote leading-relaxed text-soft">{text}</p>
            </div>
          );
        })}
      </div>
    </section>
  );
}

const PRIVACY_ICONS = [Orang, Ponsel, Gembok, Tameng] as const;

function Privacy({
  t,
  locale,
  onNavigateLegal,
}: {
  t: TranslationContent;
  locale: Locale;
  onNavigateLegal?: (page: 'privasi' | 'ketentuan', locale: Locale) => void;
}) {
  return (
    <section id="privasi" className="px-4 py-20">
      <div className="privasi-panel">
        <Heading icon={Tameng} tag={t.privacy.tag} title={t.privacy.title} sub={t.privacy.sub} locale={locale} />
        <div className="privasi-grid">
          {t.privacy.items.map(([title, text], i) => {
            const Icon = PRIVACY_ICONS[i];
            return (
              <BlurFade inView delay={i * 0.08} key={i} className="h-full">
                <div className="privasi-kartu">
                  <span className="ikon-kotak">
                    <Icon size={34} />
                  </span>
                  <h3>{title}</h3>
                  <p>{text}</p>
                </div>
              </BlurFade>
            );
          })}
        </div>
        <p className="privasi-tautan">
          <a
            href={withLocaleHref('/privasi.html', locale)}
            onClick={(e) => {
              if (onNavigateLegal && !e.metaKey && !e.ctrlKey && !e.shiftKey) {
                e.preventDefault();
                onNavigateLegal('privasi', locale);
              }
            }}
          >
            {t.privacy.link} <Panah size={14} />
          </a>
        </p>
      </div>
    </section>
  );
}

/** Ikon: Bootstrap Icons (MIT). */
function Stores({
  t,
  storeUrl,
  onOpenPlatform,
}: {
  t: TranslationContent;
  storeUrl: StoreUrls;
  onOpenPlatform: (opts?: WaitlistOpenOptions) => void;
}) {
  const stores = [
    {
      id: 'ios' as const,
      source: 'footer_appstore',
      url: storeUrl.app,
      name: 'App Store',
      icon: <AppleGlyph size={24} />,
    },
    {
      id: 'android' as const,
      source: 'footer_playstore',
      url: storeUrl.play,
      name: 'Google Play',
      icon: <PlayGlyph size={24} />,
    },
  ];

  return (
    <div className="toko">
      {stores.map(({id, source, url, name, icon}) =>
        url ? (
          <a key={name} href={url} target="_blank" rel="noopener noreferrer">
            {icon}
            <div>
              <small>{t.footer.storeDownloadNote}</small>
              <strong>{name}</strong>
            </div>
          </a>
        ) : (
          <button
            key={name}
            type="button"
            onClick={() => onOpenPlatform({platform: id, source})}
            aria-label={`${name} — ${t.footer.storeWaitlistNote}`}
          >
            {icon}
            <div>
              <small>{t.footer.storeWaitlistNote}</small>
              <strong>{name}</strong>
            </div>
          </button>
        ),
      )}
    </div>
  );
}

function Langganan({
  t,
  locale,
  subscribeUrl,
}: {
  t: TranslationContent;
  locale: Locale;
  subscribeUrl: string;
}) {
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [status, setStatus] = useState('');
  const [isError, setIsError] = useState(false);

  async function kirim(e: React.FormEvent) {
    e.preventDefault();
    if (submitting) return;

    if (!validateEmail(email)) {
      setIsError(true);
      setStatus(t.footer.newsletterInvalid);
      return;
    }

    setSubmitting(true);
    setIsError(false);
    setStatus(t.footer.newsletterSending);

    try {
      if (subscribeUrl) {
        const res = await fetch(subscribeUrl, {
          method: 'POST',
          headers: {'Content-Type': 'application/json'},
          body: JSON.stringify({email: email.trim().toLowerCase(), locale}),
        });
        if (!res.ok) throw new Error();
      } else {
        await submitNewsletterSubscriber({email, locale});
      }
      setEmail('');
      setIsError(false);
      setStatus(t.footer.newsletterSuccess);
    } catch (err) {
      setIsError(true);
      if (err instanceof SubmissionError && err.code === 'invalid_email') {
        setStatus(t.footer.newsletterInvalid);
      } else if (err instanceof SubmissionError && err.code === 'quota_exceeded') {
        setStatus(t.footer.newsletterQuota);
      } else {
        setStatus(t.footer.newsletterError);
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form className="langganan" onSubmit={kirim} noValidate>
      <label htmlFor="email-langganan" className="font-display text-body font-semibold">
        {t.footer.newsletterLabel}
      </label>
      <p className="mt-1 text-caption1 text-soft">{t.footer.newsletterSub}</p>
      <div className="langganan-baris">
        <input
          id="email-langganan"
          type="email"
          inputMode="email"
          required
          maxLength={EMAIL_MAX_LENGTH}
          autoComplete="email"
          placeholder={t.footer.newsletterPlaceholder}
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            if (status) {
              setStatus('');
              setIsError(false);
            }
          }}
        />
        <button type="submit" disabled={submitting} aria-label={t.footer.newsletterSubmitAria}>
          <Panah size={18} />
        </button>
      </div>
      <p role="status" className={`langganan-status ${isError ? 'is-error' : ''}`}>
        {status}
      </p>
    </form>
  );
}

/** Maskot di tepi atas kartu footer: meluncur mengikuti kursor atau sentuhan. */
function MaskotIkut() {
  const ref = useRef<HTMLDivElement>(null);
  const diam = useReducedMotion();
  const tujuanX = useMotionValue(0);
  const tujuanY = useMotionValue(0);
  const x = useSpring(tujuanX, {stiffness: 70, damping: 14});
  const y = useSpring(tujuanY, {stiffness: 120, damping: 16});
  const rotate = useTransform(useVelocity(x), [-900, 900], [-18, 18], {clamp: true});

  useEffect(() => {
    if (diam) return;
    let raf = 0;
    let latestX = 0;
    let latestY = 0;
    let rightGap = 0;
    let elWidth = 0;

    const measure = () => {
      const el = ref.current;
      if (!el) return;
      rightGap = parseFloat(getComputedStyle(el).right) || 0;
      elWidth = el.offsetWidth;
    };
    measure();

    const update = () => {
      raf = 0;
      const el = ref.current;
      const kartu = el?.parentElement?.getBoundingClientRect();
      if (!el || !kartu || kartu.top > window.innerHeight) return;
      const baseCenter = kartu.right - rightGap - (elWidth || el.offsetWidth) / 2;
      const minX = kartu.left + 84 - baseCenter;
      const maxX = kartu.right - 84 - baseCenter;
      tujuanX.set(Math.max(minX, Math.min(maxX, latestX - baseCenter)));
      tujuanY.set(Math.max(-28, Math.min(14, (latestY - kartu.top) * 0.12)));
    };

    const ikuti = (e: PointerEvent) => {
      latestX = e.clientX;
      latestY = e.clientY;
      if (!raf) raf = window.requestAnimationFrame(update);
    };

    window.addEventListener('resize', measure, {passive: true});
    window.addEventListener('pointermove', ikuti, {passive: true});
    window.addEventListener('pointerdown', ikuti, {passive: true});
    return () => {
      if (raf) window.cancelAnimationFrame(raf);
      window.removeEventListener('resize', measure);
      window.removeEventListener('pointermove', ikuti);
      window.removeEventListener('pointerdown', ikuti);
    };
  }, [diam, tujuanX, tujuanY]);

  return (
    <motion.div ref={ref} aria-hidden="true" className="kaki-maskot" style={{x, y, rotate}}>
      <PhaseMascot phase="luteal" size={96} />
    </motion.div>
  );
}

function Closing({
  t,
  locale,
  config,
  hasAppConnection,
  onLaunchApp,
  onLocaleChange,
  onOpenPlatform,
  onNavigateLegal,
}: {
  t: TranslationContent;
  locale: Locale;
  config: LandingConfig;
  hasAppConnection: boolean;
  onLaunchApp: (source: string) => void;
  onLocaleChange: (next: Locale) => void;
  onOpenPlatform: (opts?: WaitlistOpenOptions) => void;
  onNavigateLegal?: (page: 'privasi' | 'ketentuan', locale: Locale) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const diam = useReducedMotion();
  const {scrollYProgress} = useScroll({target: ref, offset: ['start end', 'end end']});
  const kataY = useTransform(scrollYProgress, [0.4, 1], diam ? ['0%', '0%'] : ['70%', '0%']);
  const latarScale = useTransform(scrollYProgress, [0, 1], diam ? [1, 1] : [1.16, 1]);
  return (
    <div ref={ref} className="penutup relative overflow-hidden">
      <motion.div aria-hidden="true" className="will-change-transform absolute inset-0 origin-bottom" style={{scale: latarScale}}>
        <ImageSlot name="penutup" size="1920×1400" label="bottom-2 left-2" />
      </motion.div>
      <span aria-hidden="true" className="senja" />
      <Hidup desktop>
        <Particles className="size-full" quantity={35} size={0.9} color="#ffffff" vy={-0.12} />
      </Hidup>
      <section className="relative px-4 pt-20 pb-24 text-center">
        <BlurFade inView>
          <Tag icon={Bunga}>{t.closing.tag}</Tag>
        </BlurFade>
        <TextAnimate
          key={`${locale}-closing-title`}
          as="h2"
          by="word"
          animation="slideUp"
          once
          duration={1}
          className="mx-auto mt-4 max-w-xl text-title1 leading-tight font-semibold text-balance sm:text-display"
        >
          {t.closing.title}
        </TextAnimate>
        <BlurFade inView delay={0.3}>
          <p className="mx-auto mt-3 max-w-sm text-footnote text-soft">{t.closing.sub}</p>
          <div className="mt-6 flex justify-center">
            <Cta
              label={t.closing.cta}
              source="closing_cta"
              hasAppConnection={hasAppConnection}
              onLaunchApp={onLaunchApp}
              onOpenPlatform={onOpenPlatform}
            />
          </div>
        </BlurFade>
      </section>
      <footer className="relative px-4">
        <BlurFade inView direction="up" offset={60} duration={1.1} className="relative mx-auto max-w-5xl">
          <MaskotIkut />
          <div className="kaki-kartu">
            <Hidup desktop>
              <BorderBeam size={220} duration={11} borderWidth={1.5} colorFrom="#8b6ef0" colorTo="#ff9fd2" />
              <BorderBeam size={220} duration={11} delay={5.5} borderWidth={1.5} colorFrom="#ff9fd2" colorTo="#8b6ef0" />
            </Hidup>
            <div className="kaki-atas">
              <div>
                <p className="flex items-center gap-3 font-display text-title1 font-bold text-[#2a1c66]">tide</p>
                <p className="mt-3 max-w-xs text-footnote leading-relaxed text-soft">{t.footer.tagline}</p>
              </div>
              <Langganan t={t} locale={locale} subscribeUrl={config.subscribeUrl} />
            </div>
            <nav aria-label={t.footer.navAria} className="kaki-kolom">
              {t.footer.columns.map(([title, links]) => (
                <div key={title}>
                  <p className="kaki-judul">{title}</p>
                  <ul className="mt-3 grid gap-0.5 text-footnote text-soft">
                    {links.map(([label, href]) => (
                      <li key={label}>
                        {href === '__waitlist__' ? (
                          hasAppConnection ? (
                            <button
                              type="button"
                              className="kaki-tautan cursor-pointer text-left"
                              onClick={() => onLaunchApp('footer_link')}
                            >
                              {t.footer.openAppLabel}
                            </button>
                          ) : (
                            <button
                              type="button"
                              className="kaki-tautan cursor-pointer text-left"
                              onClick={() => onOpenPlatform({platform: 'both', source: 'footer_link'})}
                            >
                              {label}
                            </button>
                          )
                        ) : (
                          <a
                            href={withLocaleHref(href, locale, config.contactEmail)}
                            className="kaki-tautan"
                            onClick={(e) => {
                              if (
                                onNavigateLegal &&
                                !e.metaKey &&
                                !e.ctrlKey &&
                                !e.shiftKey &&
                                (href === '/privasi.html' || href === '/ketentuan.html')
                              ) {
                                e.preventDefault();
                                onNavigateLegal(href === '/privasi.html' ? 'privasi' : 'ketentuan', locale);
                              }
                            }}
                          >
                            {label}
                          </a>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </nav>
            <div className="kaki-toko">
              <span className="text-footnote font-semibold">{t.footer.getApp}</span>
              <Stores t={t} storeUrl={config.storeUrl} onOpenPlatform={onOpenPlatform} />
            </div>
            <div className="kaki-bawah">
              <span>© {new Date().getFullYear()} Tide</span>
              <span>{t.footer.disclaimer}</span>
              <div className="kaki-bawah-aksi">
                <LanguageSwitch locale={locale} onChange={onLocaleChange} label={t.languageLabel} />
                <a href="#atas" className="kaki-naik">
                  {t.footer.backToTop} <Buka size={12} className="rotate-180" />
                </a>
              </div>
            </div>
          </div>
        </BlurFade>
        <div aria-hidden="true" className="kaki-nama">
          <motion.span style={{y: kataY}}>tide</motion.span>
        </div>
      </footer>
    </div>
  );
}

export function Landing({
  appUrl,
  storeUrl,
  subscribeUrl,
  contactEmail,
  initialLocale,
  onOpenApp,
  onNavigateLegal,
  onAssetsReady,
}: LandingProps = {}) {
  const config = resolveLandingConfig({appUrl, storeUrl, subscribeUrl, contactEmail});
  const hasAppConnection = Boolean(onOpenApp) || isConfiguredAppUrl(config.appUrl);

  const [locale, setLocale] = useState<Locale>(() => initialLocale ?? getInitialLocale());
  const [modalOpen, setModalOpen] = useState(false);
  const [modalPlatform, setModalPlatform] = useState<WaitlistPlatform>('both');
  const [modalSource, setModalSource] = useState('hero_cta');
  const onAssetsReadyRef = useRef(onAssetsReady);
  onAssetsReadyRef.current = onAssetsReady;

  const t = TRANSLATIONS[locale];

  const handleLocaleChange = (next: Locale) => {
    setLocale(next);
    persistLocale(next);
  };

  const launchWebApp = (source: string) => {
    if (onOpenApp) {
      onOpenApp({locale, source});
      return;
    }
    window.location.assign(appendLocaleToAppUrl(config.appUrl, locale));
  };

  const openWaitlist = (opts?: WaitlistOpenOptions) => {
    setModalPlatform(opts?.platform ?? 'both');
    setModalSource(opts?.source ?? 'hero_cta');
    setModalOpen(true);
  };

  useEffect(() => {
    persistLocale(locale);
    return applyDocumentSeo({
      title: t.metaTitle,
      description: t.metaDescription,
      lang: locale,
      canonicalPath: '/',
      ogImage: '/og-tide.jpg',
      robots: 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1',
    });
  }, [locale, t.metaTitle, t.metaDescription]);

  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === LOCALE_STORAGE_KEY && (e.newValue === 'id' || e.newValue === 'en')) {
        setLocale(e.newValue);
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  useEffect(() => {
    const loader = document.getElementById('page-loader');
    const win = window as Window & {__hideTideLoader?: () => void};
    let done = false;
    const hideLoader = () => {
      if (done) return;
      done = true;
      onAssetsReadyRef.current?.();
      if (!loader) return;
      if (win.__hideTideLoader) {
        win.__hideTideLoader();
        return;
      }
      loader.classList.add('is-done');
      window.setTimeout(() => loader.remove(), 360);
    };

    const waitImage = (img: HTMLImageElement) => {
      const ready = img.complete
        ? Promise.resolve()
        : new Promise<void>((resolve) => {
            img.addEventListener('load', () => resolve(), {once: true});
            img.addEventListener('error', () => resolve(), {once: true});
          });
      return ready.then(() =>
        img.naturalWidth > 0 && typeof img.decode === 'function' ? img.decode().catch(() => {}) : undefined,
      );
    };

    const waitForLoad =
      document.readyState === 'complete'
        ? Promise.resolve()
        : new Promise<void>((resolve) => {
            window.addEventListener('load', () => resolve(), {once: true});
          });

    const waitForFonts = document.fonts?.ready ? document.fonts.ready.catch(() => {}) : Promise.resolve();
    const waitForImages = Promise.all(
      Array.from(document.querySelectorAll<HTMLImageElement>('.tide-landing img')).map(waitImage),
    );
    const waitForRumput = waitImage(Object.assign(new Image(), {src: rumputImg}));

    const safetyTimer = window.setTimeout(hideLoader, 1800);

    Promise.all([waitForLoad, waitForFonts, waitForImages, waitForRumput]).then(() => {
      window.requestAnimationFrame(() => window.requestAnimationFrame(hideLoader));
    });

    return () => {
      window.clearTimeout(safetyTimer);
    };
  }, []);

  return (
    <div className="tide-landing">
      <MotionConfig reducedMotion="user">
        <Nav
          t={t}
          locale={locale}
          hasAppConnection={hasAppConnection}
          onLaunchApp={launchWebApp}
          onLocaleChange={handleLocaleChange}
          onOpenPlatform={openWaitlist}
        />
        <main>
          <Hero
            t={t}
            locale={locale}
            hasAppConnection={hasAppConnection}
            onLaunchApp={launchWebApp}
            onOpenPlatform={openWaitlist}
          />
          <Meet t={t} />
          <Features t={t} locale={locale} />
          <How t={t} locale={locale} />
          <Extras t={t} locale={locale} />
          <Privacy t={t} locale={locale} onNavigateLegal={onNavigateLegal} />
          <Faq t={t} locale={locale} contactEmail={config.contactEmail} />
        </main>
        <Closing
          t={t}
          locale={locale}
          config={config}
          hasAppConnection={hasAppConnection}
          onLaunchApp={launchWebApp}
          onLocaleChange={handleLocaleChange}
          onOpenPlatform={openWaitlist}
          onNavigateLegal={onNavigateLegal}
        />
        <PlatformModal
          open={modalOpen}
          initialPlatform={modalPlatform}
          source={modalSource}
          locale={locale}
          t={t}
          hasAppConnection={hasAppConnection}
          onLaunchApp={launchWebApp}
          onClose={() => setModalOpen(false)}
        />
      </MotionConfig>
    </div>
  );
}
