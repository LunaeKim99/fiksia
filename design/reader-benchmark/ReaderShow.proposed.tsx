/**
 * DRAF / PROPOSAL — BUKAN FILE AKTIF.
 * ---------------------------------------------------------------------------
 * Jangan di-wire ke routing sebelum:
 *  1. DTO ReaderShowProps diperluas (author, view_count, word_count).
 *  2. Skrip pre-paint di resources/views/app.blade.php ditambahkan agar tema
 *     dan ukuran teks diterapkan sebelum paint (lihat README).
 *  3. Kontrak komentar/like disepakati (belum termasuk di draf ini).
 *
 * Komponen ini mempertahankan pemanggilan router.post progress & bookmark
 * yang sudah dipakai Reader/Show.tsx saat ini.
 */

import {
    useCallback,
    useEffect,
    useLayoutEffect,
    useMemo,
    useRef,
    useState,
    type CSSProperties,
    type KeyboardEvent as ReactKeyboardEvent,
} from 'react';
import { Head, Link, router } from '@inertiajs/react';
import novels from '@/routes/novels';
import chapters from '@/routes/novels/chapters';
import reader from '@/routes/reader';
import type { ChapterReader, ReaderShowProps } from '@/types';

/* -------------------------------------------------------------------------- */
/* Types                                                                      */
/* -------------------------------------------------------------------------- */

type ReaderTheme = 'light' | 'sepia' | 'dark' | 'navy';
type ReaderFont = 'sans' | 'serif';
type ReaderLeading = 'tight' | 'normal' | 'loose';
type ReaderWidth = 'narrow' | 'normal' | 'wide';
type ReaderAlign = 'left' | 'justify';

type ReaderPrefs = {
    theme: ReaderTheme;
    font: ReaderFont;
    fontSize: number;
    leading: ReaderLeading;
    width: ReaderWidth;
    align: ReaderAlign;
};

type ChapterWithMeta = ChapterReader & {
    word_count?: number | null;
    view_count?: number | null;
};

type NovelWithAuthor = ReaderShowProps['novel'] & {
    author?: { name: string; username?: string } | null;
};

type ReaderShowProposedProps = Omit<ReaderShowProps, 'novel' | 'chapter'> & {
    novel: NovelWithAuthor;
    chapter: ChapterWithMeta;
};

type IconName =
    | 'back'
    | 'prev'
    | 'next'
    | 'list'
    | 'sliders'
    | 'expand'
    | 'collapse'
    | 'share'
    | 'bookmark'
    | 'bookmarkFill'
    | 'close'
    | 'check'
    | 'keyboard'
    | 'clock'
    | 'eye'
    | 'calendar'
    | 'text'
    | 'arrowUp'
    | 'reset'
    | 'menu';

type SegmentedOption<T extends string> = { value: T; label: string };

type ReadingAnchor = { index: number; top: number };

/* -------------------------------------------------------------------------- */
/* Constants                                                                  */
/* -------------------------------------------------------------------------- */

const PREF_KEY = 'fiksia-reader-prefs';
const POS_PREFIX = 'fiksia-reader-pos:';
const WORDS_PER_MINUTE = 200;

const DEFAULT_PREFS: ReaderPrefs = {
    theme: 'light',
    font: 'sans',
    fontSize: 20,
    leading: 'normal',
    width: 'normal',
    align: 'left',
};

const THEME_ORDER: ReaderTheme[] = ['light', 'sepia', 'dark', 'navy'];

const THEME_LABEL: Record<ReaderTheme, string> = {
    light: 'Terang',
    sepia: 'Sepia',
    dark: 'Gelap',
    navy: 'Malam',
};

const THEME_SWATCH: Record<ReaderTheme, { paper: string; text: string }> = {
    light: { paper: '#FFF9F2', text: '#1C0F0E' },
    sepia: { paper: '#F4E8D0', text: '#2B2117' },
    dark: { paper: '#121212', text: '#E8E2DA' },
    navy: { paper: '#141D2A', text: '#E8EEF8' },
};

const MEASURE: Record<ReaderWidth, string> = {
    narrow: '58ch',
    normal: '66ch',
    wide: '74ch',
};

const LEADING_VALUE: Record<ReaderLeading, number> = {
    tight: 1.6,
    normal: 1.72,
    loose: 1.9,
};

const useIsomorphicLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

const FONT_STACK = {
    sans: '"Instrument Sans", ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
    serif: 'Georgia, "Times New Roman", Times, serif',
} as const;

const READER_CSS = `
.fiksia-reader {
  color-scheme: light;
  --reader-bg: #FFF9F2;
  --reader-text: #1C0F0E;
  --reader-muted: #5C4A44;
  --reader-card: #F4EAE1;
  --reader-card-strong: #EDE1D6;
  --reader-border: #CDBCB0;
  --reader-border-soft: #E8DCD0;
  --reader-accent: #7C3AED;
  --reader-accent-ink: #5B21B6;
  --reader-on-accent: #FFFFFF;
  --reader-accent-soft: #EDE4FF;
  --reader-accent-soft-text: #2B0B5E;
  --reader-shadow: 0 18px 44px -24px rgba(43, 17, 5, .30);
}
.fiksia-reader[data-theme="light"] {
  color-scheme: light;
  --reader-bg: #FFF9F2;
  --reader-text: #1C0F0E;
  --reader-muted: #5C4A44;
  --reader-card: #F4EAE1;
  --reader-card-strong: #EDE1D6;
  --reader-border: #CDBCB0;
  --reader-border-soft: #E8DCD0;
  --reader-accent: #7C3AED;
  --reader-accent-ink: #5B21B6;
  --reader-on-accent: #FFFFFF;
  --reader-accent-soft: #EDE4FF;
  --reader-accent-soft-text: #2B0B5E;
}
.fiksia-reader[data-theme="sepia"] {
  color-scheme: light;
  --reader-bg: #F4E8D0;
  --reader-text: #2B2117;
  --reader-muted: #6B563F;
  --reader-card: #EBDCC2;
  --reader-card-strong: #E3D2B4;
  --reader-border: #CBB892;
  --reader-border-soft: #E1D1B3;
  --reader-accent: #7C3AED;
  --reader-accent-ink: #5B21B6;
  --reader-on-accent: #FFFFFF;
  --reader-accent-soft: #ECE0FF;
  --reader-accent-soft-text: #2E0A63;
}
.fiksia-reader[data-theme="dark"] {
  color-scheme: dark;
  --reader-bg: #121212;
  --reader-text: #E8E2DA;
  --reader-muted: #B8B1A8;
  --reader-card: #1C1B1A;
  --reader-card-strong: #252321;
  --reader-border: #4B4640;
  --reader-border-soft: #2D2A27;
  --reader-accent: #D0BCFF;
  --reader-accent-ink: #DCCDFF;
  --reader-on-accent: #2A1245;
  --reader-accent-soft: #4A3670;
  --reader-accent-soft-text: #F2EAFF;
  --reader-shadow: 0 20px 50px -22px rgba(0, 0, 0, .85);
}
.fiksia-reader[data-theme="navy"] {
  color-scheme: dark;
  --reader-bg: #141D2A;
  --reader-text: #E8EEF8;
  --reader-muted: #A9B8CC;
  --reader-card: #1B2736;
  --reader-card-strong: #233246;
  --reader-border: #40526A;
  --reader-border-soft: #2B3A4E;
  --reader-accent: #B9CCFF;
  --reader-accent-ink: #CAD9FF;
  --reader-on-accent: #0E1A2E;
  --reader-accent-soft: #263A55;
  --reader-accent-soft-text: #E8EEF8;
  --reader-shadow: 0 20px 50px -22px rgba(0, 0, 0, .78);
}
.fiksia-reader .reader-body p { margin: 0 0 1.32em; }
.fiksia-reader .reader-body p:last-child { margin-bottom: 0; }
.fiksia-reader .reader-body > p:first-of-type::first-letter {
  float: left;
  padding: .06em .1em 0 0;
  font-size: 3.3em;
  line-height: .82;
  font-weight: 650;
  color: var(--reader-accent-ink);
}
@media (prefers-reduced-motion: reduce) {
  .fiksia-reader *,
  .fiksia-reader *::before,
  .fiksia-reader *::after {
    animation-duration: .01ms !important;
    transition-duration: .01ms !important;
    scroll-behavior: auto !important;
  }
}
`;

/* -------------------------------------------------------------------------- */
/* Small utilities                                                            */
/* -------------------------------------------------------------------------- */

function clamp(value: number, min: number, max: number): number {
    return Math.min(max, Math.max(min, value));
}

function countWords(text: string): number {
    return text.trim().split(/\s+/).filter(Boolean).length;
}

function formatInt(value: number): string {
    try {
        return new Intl.NumberFormat('id-ID').format(value);
    } catch {
        return String(value);
    }
}

function formatCompact(value: number): string {
    if (value < 1000) return String(value);
    try {
        return `${new Intl.NumberFormat('id-ID', { maximumFractionDigits: 1 }).format(value / 1000)} rb`;
    } catch {
        return `${Math.round(value / 100) / 10} rb`;
    }
}

function formatDate(iso: string | null): string | null {
    if (!iso) return null;
    try {
        return new Intl.DateTimeFormat('id-ID', {
            day: 'numeric',
            month: 'long',
            year: 'numeric',
        }).format(new Date(iso));
    } catch {
        return iso;
    }
}

function scrollBehavior(): ScrollBehavior {
    if (typeof window === 'undefined') return 'auto';
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
}

function articleRange(element: HTMLElement): { start: number; end: number } {
    const top = element.getBoundingClientRect().top + window.scrollY;
    const viewport = window.innerHeight;
    const start = top - Math.min(120, viewport * 0.12);
    const end = Math.max(start + 1, top + element.offsetHeight - viewport * 0.7);
    return { start, end };
}

function captureReadingAnchor(element: HTMLElement | null): ReadingAnchor | null {
    if (!element || window.scrollY < 40) return null;
    const paragraphs = Array.from(element.children) as HTMLElement[];
    for (let index = 0; index < paragraphs.length; index += 1) {
        const rect = paragraphs[index].getBoundingClientRect();
        if (rect.bottom > 0) return { index, top: rect.top };
    }
    return null;
}

function restoreReadingAnchor(element: HTMLElement | null, anchor: ReadingAnchor): void {
    if (!element) return;
    const paragraph = element.children[anchor.index] as HTMLElement | undefined;
    if (!paragraph) return;

    const rect = paragraph.getBoundingClientRect();
    const target = window.scrollY + rect.top - anchor.top;
    const root = document.documentElement;
    const previousBehavior = root.style.scrollBehavior;
    root.style.scrollBehavior = 'auto';
    window.scrollTo(0, target);
    root.style.scrollBehavior = previousBehavior;
}

function readPrefs(): ReaderPrefs {
    if (typeof window === 'undefined') return DEFAULT_PREFS;

    try {
        const raw = window.localStorage.getItem(PREF_KEY);
        if (!raw) return DEFAULT_PREFS;

        const parsed: unknown = JSON.parse(raw);
        if (typeof parsed !== 'object' || parsed === null) return DEFAULT_PREFS;

        const value = parsed as Record<string, unknown>;
        const prefs: ReaderPrefs = { ...DEFAULT_PREFS };

        if (THEME_ORDER.includes(value.theme as ReaderTheme)) prefs.theme = value.theme as ReaderTheme;
        if (value.font === 'sans' || value.font === 'serif') prefs.font = value.font;
        if (value.leading === 'tight' || value.leading === 'normal' || value.leading === 'loose') prefs.leading = value.leading;
        if (value.width === 'narrow' || value.width === 'normal' || value.width === 'wide') prefs.width = value.width;
        if (value.align === 'left' || value.align === 'justify') prefs.align = value.align;

        /* Migrasi skema lama Reader/Show.tsx:
           fontSize: "small" | "normal" | "large",
           lineHeight: "1.5" | "1.7" | "2.0". */
        const legacySize: Record<string, number> = {
            small: 16,
            normal: 20,
            large: 24,
            sm: 16,
            md: 20,
            lg: 24,
            xl: 28,
        };

        if (typeof value.fontSize === 'number' && Number.isFinite(value.fontSize)) {
            prefs.fontSize = clamp(Math.round(value.fontSize), 16, 28);
        } else if (typeof value.fontSize === 'string' && legacySize[value.fontSize]) {
            prefs.fontSize = legacySize[value.fontSize];
        } else if (typeof value.size === 'string' && legacySize[value.size]) {
            prefs.fontSize = legacySize[value.size];
        }

        if (value.lineHeight === '1.5') prefs.leading = 'tight';
        else if (value.lineHeight === '1.7') prefs.leading = 'normal';
        else if (value.lineHeight === '2.0') prefs.leading = 'loose';

        return prefs;
    } catch {
        return DEFAULT_PREFS;
    }
}

function savePrefs(prefs: ReaderPrefs): void {
    try {
        window.localStorage.setItem(PREF_KEY, JSON.stringify(prefs));
    } catch {
        /* storage can be unavailable */
    }
}

function trapFocus(event: KeyboardEvent, container: HTMLElement): void {
    if (event.key !== 'Tab') return;
    const nodes = Array.from(
        container.querySelectorAll<HTMLElement>(
            'button:not([disabled]), input:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])',
        ),
    );
    const first = nodes[0];
    const last = nodes[nodes.length - 1];
    if (!first || !last) return;

    if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
    }
}

/* -------------------------------------------------------------------------- */
/* Icons                                                                      */
/* -------------------------------------------------------------------------- */

function Icon({ name, className = 'h-[18px] w-[18px]' }: { name: IconName; className?: string }) {
    return (
        <svg
            className={className}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={1.7}
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
        >
            {name === 'back' && <path d="M15 5l-7 7 7 7" />}
            {name === 'prev' && <path d="M14.5 6l-6 6 6 6" />}
            {name === 'next' && <path d="M9.5 6l6 6-6 6" />}
            {name === 'list' && (
                <>
                    <path d="M9 6h11M9 12h11M9 18h11" />
                    <path d="M4.5 6h.01M4.5 12h.01M4.5 18h.01" />
                </>
            )}
            {name === 'sliders' && (
                <>
                    <path d="M4 7h5M15 7h5M4 17h10M19 17h1" />
                    <circle cx="12" cy="7" r="2.2" />
                    <circle cx="16.5" cy="17" r="2.2" />
                </>
            )}
            {name === 'expand' && <path d="M9 4H4v5M15 4h5v5M9 20H4v-5M15 20h5v-5" />}
            {name === 'collapse' && <path d="M4 9h5V4M20 9h-5V4M4 15h5v5M20 15h-5v5" />}
            {name === 'share' && (
                <>
                    <path d="M12 16V4M8 8l4-4 4 4" />
                    <path d="M5 14v5a1 1 0 001 1h12a1 1 0 001-1v-5" />
                </>
            )}
            {name === 'bookmark' && <path d="M6.5 4h11a1 1 0 011 1v15l-6.5-4.2L5.5 20V5a1 1 0 011-1z" />}
            {name === 'bookmarkFill' && (
                <path d="M6.5 4h11a1 1 0 011 1v15l-6.5-4.2L5.5 20V5a1 1 0 011-1z" fill="currentColor" stroke="none" />
            )}
            {name === 'close' && <path d="M6 6l12 12M18 6L6 18" />}
            {name === 'check' && <path d="M5 13l4 4L19 7" />}
            {name === 'keyboard' && (
                <>
                    <rect x="3" y="6" width="18" height="12" rx="2" />
                    <path d="M7 10h.01M10 10h.01M13 10h.01M16 10h.01M8 14h8" />
                </>
            )}
            {name === 'clock' && (
                <>
                    <circle cx="12" cy="12" r="8.5" />
                    <path d="M12 7.5V12l3 2" />
                </>
            )}
            {name === 'eye' && (
                <>
                    <path d="M2.5 12S6 6.2 12 6.2 21.5 12 21.5 12 18 17.8 12 17.8 2.5 12 2.5 12z" />
                    <circle cx="12" cy="12" r="2.7" />
                </>
            )}
            {name === 'calendar' && (
                <>
                    <rect x="4" y="5.5" width="16" height="15" rx="2" />
                    <path d="M4 10h16M8 3.5v4M16 3.5v4" />
                </>
            )}
            {name === 'text' && <path d="M4 6h16M4 12h10M4 18h13" />}
            {name === 'arrowUp' && <path d="M12 19V5M6 11l6-6 6 6" />}
            {name === 'reset' && (
                <>
                    <path d="M4 4v5h5" />
                    <path d="M4.8 9A8 8 0 1112 20a8 8 0 01-6.9-4" />
                </>
            )}
            {name === 'menu' && <path d="M4 7h16M4 12h16M4 17h16" />}
        </svg>
    );
}

/* -------------------------------------------------------------------------- */
/* Reusable form pieces                                                       */
/* -------------------------------------------------------------------------- */

function ThemeSwatches({
    value,
    onChange,
}: {
    value: ReaderTheme;
    onChange: (theme: ReaderTheme) => void;
}) {
    const groupRef = useRef<HTMLDivElement | null>(null);

    const handleKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
        const index = THEME_ORDER.indexOf(value);
        let nextIndex: number | null = null;

        if (event.key === 'ArrowRight' || event.key === 'ArrowDown') nextIndex = (index + 1) % THEME_ORDER.length;
        else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') nextIndex = (index - 1 + THEME_ORDER.length) % THEME_ORDER.length;
        else if (event.key === 'Home') nextIndex = 0;
        else if (event.key === 'End') nextIndex = THEME_ORDER.length - 1;

        if (nextIndex === null) return;
        event.preventDefault();

        const nextTheme = THEME_ORDER[nextIndex] ?? 'light';
        onChange(nextTheme);
        groupRef.current?.querySelectorAll<HTMLButtonElement>('[role="radio"]')[nextIndex]?.focus();
    };

    return (
        <div
            ref={groupRef}
            role="radiogroup"
            aria-label="Tema kertas"
            className="grid grid-cols-4 gap-2"
            onKeyDown={handleKeyDown}
        >
            {THEME_ORDER.map((theme) => {
                const active = theme === value;
                const swatch = THEME_SWATCH[theme];
                return (
                    <button
                        key={theme}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        aria-label={`Tema ${THEME_LABEL[theme]}`}
                        tabIndex={active ? 0 : -1}
                        onClick={() => onChange(theme)}
                        className={`relative flex min-h-[82px] flex-col items-center justify-center gap-1.5 rounded-[13px] border px-1.5 py-2 transition ${
                            active
                                ? 'border-[var(--reader-accent)] bg-[var(--reader-accent-soft)] text-[var(--reader-accent-soft-text)] ring-2 ring-[var(--reader-accent)]'
                                : 'border-[var(--reader-border-soft)] bg-[var(--reader-card)] text-[var(--reader-muted)] hover:border-[var(--reader-border)] hover:text-[var(--reader-text)]'
                        }`}
                    >
                        <span
                            className="grid h-9 w-9 place-items-center rounded-full font-serif text-[13px] font-semibold shadow-sm ring-1 ring-black/10"
                            style={{ backgroundColor: swatch.paper, color: swatch.text }}
                        >
                            Aa
                        </span>
                        <span className="text-[11px] font-semibold">{THEME_LABEL[theme]}</span>
                        {active && (
                            <span className="absolute right-1.5 top-1.5 grid h-4 w-4 place-items-center rounded-full bg-[var(--reader-accent)] text-[var(--reader-on-accent)]">
                                <Icon name="check" className="h-2.5 w-2.5" />
                            </span>
                        )}
                    </button>
                );
            })}
        </div>
    );
}

function Segmented<T extends string>({
    legend,
    name,
    value,
    options,
    onChange,
}: {
    legend: string;
    name: string;
    value: T;
    options: ReadonlyArray<SegmentedOption<T>>;
    onChange: (value: T) => void;
}) {
    return (
        <fieldset className="border-0 border-b border-[var(--reader-border-soft)] px-0 py-3.5 last:border-b-0">
            <legend className="mb-2 p-0 text-[10.5px] font-bold uppercase tracking-[0.14em] text-[var(--reader-muted)]">
                {legend}
            </legend>
            <div className="flex flex-wrap gap-1.5 rounded-xl border border-[var(--reader-border-soft)] bg-[var(--reader-card)] p-1">
                {options.map((option) => (
                    <label key={option.value} className="relative min-w-0 flex-1 basis-16">
                        <input
                            type="radio"
                            name={name}
                            value={option.value}
                            checked={value === option.value}
                            onChange={() => onChange(option.value)}
                            className="peer sr-only"
                        />
                        <span className="flex min-h-11 cursor-pointer items-center justify-center rounded-lg px-2 text-center text-xs font-medium text-[var(--reader-muted)] transition hover:text-[var(--reader-text)] peer-checked:bg-[var(--reader-bg)] peer-checked:font-semibold peer-checked:text-[var(--reader-text)] peer-checked:shadow-sm peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[var(--reader-accent)]">
                            {option.label}
                        </span>
                    </label>
                ))}
            </div>
        </fieldset>
    );
}

/* -------------------------------------------------------------------------- */
/* Page component                                                             */
/* -------------------------------------------------------------------------- */

export default function ReaderShowProposed({
    novel,
    chapter,
    prevChapter,
    nextChapter,
    chapterList,
    isGuest,
    isBookmarked,
    user,
}: ReaderShowProposedProps) {
    /* Pre-paint note: in production the theme/size must also be applied by an
       inline script in the Blade root before React hydrates. See README. */
    const [prefs, setPrefs] = useState<ReaderPrefs>(() =>
        typeof window === 'undefined' ? DEFAULT_PREFS : readPrefs(),
    );
    const [bookmarked, setBookmarked] = useState(isBookmarked);
    const [bookmarkPending, setBookmarkPending] = useState(false);
    const [progress, setProgress] = useState(0);
    const [barHidden, setBarHidden] = useState(false);
    const [isSettingsOpen, setSettingsOpen] = useState(false);
    const [isChaptersOpen, setChaptersOpen] = useState(false);
    const [isImmersive, setImmersive] = useState(false);
    const [immersiveControls, setImmersiveControls] = useState(false);
    const [toastMessage, setToastMessage] = useState<string | null>(null);

    const articleRef = useRef<HTMLElement | null>(null);
    const chapterBodyRef = useRef<HTMLDivElement | null>(null);
    const settingsPanelRef = useRef<HTMLDivElement | null>(null);
    const settingsCloseRef = useRef<HTMLButtonElement | null>(null);
    const chapterSheetRef = useRef<HTMLDivElement | null>(null);
    const sheetCloseRef = useRef<HTMLButtonElement | null>(null);
    const immersiveExitRef = useRef<HTMLButtonElement | null>(null);
    const lastScrollYRef = useRef(0);
    const saveTimerRef = useRef<number | null>(null);
    const toastTimerRef = useRef<number | null>(null);
    const readingAnchorRef = useRef<ReadingAnchor | null>(null);

    const wordCount = useMemo(
        () => (chapter.word_count && chapter.word_count > 0 ? chapter.word_count : countWords(chapter.content)),
        [chapter.content, chapter.word_count],
    );
    const readingMinutes = Math.max(1, Math.round(wordCount / WORDS_PER_MINUTE));
    const paragraphs = useMemo(
        () => chapter.content.split(/\n{2,}/).map((paragraph) => paragraph.trim()).filter(Boolean),
        [chapter.content],
    );
    const authorName = novel.author?.name ?? 'Penulis';
    const authorInitials = authorName
        .split(' ')
        .map((part) => part.charAt(0))
        .slice(0, 2)
        .join('')
        .toUpperCase();
    const published = formatDate(chapter.published_at);
    const views = chapter.view_count ?? null;

    const nextItem = nextChapter === null
        ? null
        : chapterList.find((item) => item.chapter_number === nextChapter) ?? null;
    const prevItem = prevChapter === null
        ? null
        : chapterList.find((item) => item.chapter_number === prevChapter) ?? null;
    const nextTitle = nextItem?.title ?? 'Bab berikutnya';
    const prevTitle = prevItem?.title ?? 'Bab sebelumnya';

    const percent = Math.round(progress * 100);
    const remainingMinutes = (wordCount * (1 - progress)) / WORDS_PER_MINUTE;
    const remainingText = progress >= 0.995
        ? 'Selesai'
        : remainingMinutes < 0.5
            ? 'sisa <1 mnt'
            : `sisa ${Math.max(1, Math.round(remainingMinutes))} mnt`;

    const showToast = useCallback((message: string) => {
        setToastMessage(message);
        if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
        toastTimerRef.current = window.setTimeout(() => setToastMessage(null), 3600);
    }, []);

    const chapterUrl = useCallback(
        (chapterNumber: number) => chapters.show.url({ novel: novel.slug, chapter: chapterNumber }),
        [novel.slug],
    );

    const measureProgress = useCallback(() => {
        const element = chapterBodyRef.current;
        if (!element) return 0;
        const { start, end } = articleRange(element);
        return clamp((window.scrollY - start) / (end - start), 0, 1);
    }, []);

    const persistPosition = useCallback(() => {
        try {
            window.localStorage.setItem(POS_PREFIX + chapter.id, measureProgress().toFixed(4));
        } catch {
            /* storage can be unavailable */
        }
    }, [chapter.id, measureProgress]);

    const visitChapter = useCallback(
        (chapterNumber: number | null) => {
            if (chapterNumber === null) return;
            persistPosition();
            router.visit(chapterUrl(chapterNumber));
        },
        [chapterUrl, persistPosition],
    );

    function updatePref<K extends keyof ReaderPrefs>(key: K, value: ReaderPrefs[K]) {
        if (key !== 'theme') readingAnchorRef.current = captureReadingAnchor(chapterBodyRef.current);
        setPrefs((current) => ({ ...current, [key]: value }));
    }

    const cycleTheme = useCallback(() => {
        setPrefs((current) => {
            const index = THEME_ORDER.indexOf(current.theme);
            const next = THEME_ORDER[(index + 1) % THEME_ORDER.length] ?? 'light';
            return { ...current, theme: next };
        });
    }, []);

    const enterImmersive = useCallback(
        (on: boolean) => {
            setImmersive(on);
            setImmersiveControls(false);
            if (on) {
                setSettingsOpen(false);
                setChaptersOpen(false);
                showToast('Mode imersif · tekan Esc untuk keluar');
                window.setTimeout(() => immersiveExitRef.current?.focus({ preventScroll: true }), 50);
            }
        },
        [showToast],
    );

    const openChapterList = useCallback(() => {
        if (typeof window !== 'undefined' && window.innerWidth >= 1024) {
            const active = document.querySelector<HTMLElement>('[data-reader-toc] [aria-current="page"]');
            active?.scrollIntoView({ block: 'nearest', behavior: scrollBehavior() });
            active?.focus({ preventScroll: true });
            return;
        }
        setChaptersOpen(true);
    }, []);

    const shareChapter = useCallback(async () => {
        const data = {
            title: `${chapter.title} — ${novel.title}`,
            text: `Baca Bab ${chapter.chapter_number} "${chapter.title}" dari ${novel.title} karya ${authorName}.`,
            url: window.location.href,
        };
        try {
            if (navigator.share) {
                await navigator.share(data);
                return;
            }
            if (navigator.clipboard?.writeText) {
                await navigator.clipboard.writeText(window.location.href);
                showToast('Tautan bab disalin ke papan klip');
                return;
            }
            showToast('Salin tautan dari bilah alamat untuk membagikan bab ini.');
        } catch (error) {
            if (error instanceof Error && error.name === 'AbortError') return;
            showToast('Tidak dapat membagikan otomatis. Salin tautan dari bilah alamat.');
        }
    }, [authorName, chapter.chapter_number, chapter.title, novel.title, showToast]);

    const toggleBookmark = () => {
        if (isGuest || bookmarkPending) return;
        setBookmarkPending(true);
        router.post(
            bookmarked ? reader.unbookmark.url() : reader.bookmark.url(),
            { chapter_id: chapter.id },
            {
                preserveScroll: true,
                onSuccess: () => setBookmarked((current) => !current),
                onFinish: () => setBookmarkPending(false),
            },
        );
    };

    /* Preferences persist on every change. */
    useEffect(() => {
        savePrefs(prefs);
    }, [prefs]);

    /* Keep the visible paragraph anchored when typography reflows the page. */
    useIsomorphicLayoutEffect(() => {
        const anchor = readingAnchorRef.current;
        if (!anchor) return;
        readingAnchorRef.current = null;
        restoreReadingAnchor(chapterBodyRef.current, anchor);
    }, [prefs.font, prefs.fontSize, prefs.leading, prefs.width, prefs.align]);

    /* The app should already be id; keep the reader explicit. */
    useEffect(() => {
        document.documentElement.lang = 'id';
    }, []);

    /* Preserve the existing progress ping. */
    useEffect(() => {
        if (isGuest) return;

        const options = {
            preserveScroll: true,
            keepAlive: true,
            onError: () => {},
            onHttpException: () => false,
        };

        router.post(
            reader.progress.url(),
            {
                novel_id: novel.id,
                chapter_id: chapter.id,
            },
            options,
        );
    }, [chapter.id, isGuest, novel.id]);

    useEffect(() => {
        setBookmarked(isBookmarked);
    }, [isBookmarked]);

    /* Restore per-chapter scroll position after the new chapter paints. */
    useEffect(() => {
        let cancelled = false;
        let frame = 0;

        const restore = () => {
            if (cancelled) return;
            const element = chapterBodyRef.current;
            if (!element) return;

            let saved = 0;
            try {
                saved = parseFloat(window.localStorage.getItem(POS_PREFIX + chapter.id) ?? '0');
            } catch {
                saved = 0;
            }

            if (Number.isFinite(saved) && saved > 0.05 && saved < 0.95) {
                const { start, end } = articleRange(element);
                window.scrollTo({ top: start + saved * (end - start), behavior: 'auto' });
                showToast(`Melanjutkan dari ${Math.round(saved * 100)}%`);
            } else {
                window.scrollTo({ top: 0, behavior: 'auto' });
            }

            setProgress(measureProgress());
            lastScrollYRef.current = window.scrollY;
            setBarHidden(false);
        };

        frame = window.requestAnimationFrame(() => {
            frame = window.requestAnimationFrame(restore);
        });

        return () => {
            cancelled = true;
            window.cancelAnimationFrame(frame);
        };
    }, [chapter.id, measureProgress, showToast]);

    /* Scroll: progress, auto-hiding mobile bar, debounced position save. */
    useEffect(() => {
        let frame = 0;

        const onScroll = () => {
            if (frame) return;
            frame = window.requestAnimationFrame(() => {
                frame = 0;
                setProgress(measureProgress());

                const y = window.scrollY;
                if (window.innerWidth > 768) {
                    setBarHidden(false);
                } else {
                    const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
                    if (y <= 80 || y >= maxScroll - 8) setBarHidden(false);
                    else if (y > lastScrollYRef.current + 6) setBarHidden(true);
                    else if (y < lastScrollYRef.current - 6) setBarHidden(false);
                }
                lastScrollYRef.current = y;

                if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
                saveTimerRef.current = window.setTimeout(persistPosition, 260);
            });
        };

        window.addEventListener('scroll', onScroll, { passive: true });
        window.addEventListener('resize', onScroll);

        return () => {
            window.removeEventListener('scroll', onScroll);
            window.removeEventListener('resize', onScroll);
            if (frame) window.cancelAnimationFrame(frame);
            if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
            persistPosition();
        };
    }, [measureProgress, persistPosition]);

    useEffect(() => {
        const save = () => persistPosition();
        const onVisibility = () => {
            if (document.visibilityState === 'hidden') save();
        };
        window.addEventListener('pagehide', save);
        document.addEventListener('visibilitychange', onVisibility);
        return () => {
            window.removeEventListener('pagehide', save);
            document.removeEventListener('visibilitychange', onVisibility);
        };
    }, [persistPosition]);

    useEffect(() => {
        return () => {
            if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
        };
    }, []);

    /* Focus management for settings. */
    useEffect(() => {
        if (!isSettingsOpen) return;
        const previous = document.activeElement as HTMLElement | null;
        const timer = window.setTimeout(() => settingsCloseRef.current?.focus({ preventScroll: true }), 40);
        const onKeyDown = (event: KeyboardEvent) => {
            if (settingsPanelRef.current) trapFocus(event, settingsPanelRef.current);
        };
        document.addEventListener('keydown', onKeyDown);
        return () => {
            window.clearTimeout(timer);
            document.removeEventListener('keydown', onKeyDown);
            try {
                previous?.focus({ preventScroll: true });
            } catch {
                /* node may be detached */
            }
        };
    }, [isSettingsOpen]);

    /* Focus management for the chapter sheet. */
    useEffect(() => {
        if (!isChaptersOpen) return;
        const previous = document.activeElement as HTMLElement | null;
        const timer = window.setTimeout(() => sheetCloseRef.current?.focus({ preventScroll: true }), 40);
        const onKeyDown = (event: KeyboardEvent) => {
            if (chapterSheetRef.current) trapFocus(event, chapterSheetRef.current);
        };
        document.addEventListener('keydown', onKeyDown);
        return () => {
            window.clearTimeout(timer);
            document.removeEventListener('keydown', onKeyDown);
            try {
                previous?.focus({ preventScroll: true });
            } catch {
                /* node may be detached */
            }
        };
    }, [isChaptersOpen]);

    /* Keyboard shortcuts. */
    useEffect(() => {
        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                if (isSettingsOpen) {
                    event.preventDefault();
                    setSettingsOpen(false);
                    return;
                }
                if (isChaptersOpen) {
                    event.preventDefault();
                    setChaptersOpen(false);
                    return;
                }
                if (isImmersive) {
                    event.preventDefault();
                    enterImmersive(false);
                    return;
                }
            }

            if (isSettingsOpen || isChaptersOpen) return;

            const target = event.target;
            if (target instanceof HTMLElement && target.closest('input, textarea, select, [contenteditable="true"]')) return;
            if (event.ctrlKey || event.metaKey || event.altKey) return;

            if (event.key === 'ArrowLeft') {
                event.preventDefault();
                visitChapter(prevChapter);
            } else if (event.key === 'ArrowRight') {
                event.preventDefault();
                visitChapter(nextChapter);
            } else if (event.key === 'j' || event.key === 'J') {
                event.preventDefault();
                window.scrollBy({ top: window.innerHeight * 0.82, behavior: scrollBehavior() });
            } else if (event.key === 'k' || event.key === 'K') {
                event.preventDefault();
                window.scrollBy({ top: -window.innerHeight * 0.82, behavior: scrollBehavior() });
            } else if ((event.key === 'f' || event.key === 'F') && !event.repeat) {
                event.preventDefault();
                enterImmersive(!isImmersive);
            } else if ((event.key === 't' || event.key === 'T') && !event.repeat) {
                event.preventDefault();
                cycleTheme();
            } else if ((event.key === 's' || event.key === 'S') && !event.repeat) {
                event.preventDefault();
                setSettingsOpen(true);
            }
        };

        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [
        cycleTheme,
        enterImmersive,
        isChaptersOpen,
        isImmersive,
        isSettingsOpen,
        nextChapter,
        prevChapter,
        visitChapter,
    ]);

    const detailUrl = novels.show.url(novel.slug);
    const nextChapterUrl = nextChapter === null ? null : chapterUrl(nextChapter);
    const prevChapterUrl = prevChapter === null ? null : chapterUrl(prevChapter);
    const readingFont = FONT_STACK[prefs.font];
    const articleStyle: CSSProperties = {
        maxWidth: MEASURE[prefs.width],
        fontFamily: readingFont,
        fontSize: `${prefs.fontSize}px`,
        lineHeight: LEADING_VALUE[prefs.leading],
    };

    return (
        <>
            <style>{READER_CSS}</style>
            <Head title={`${chapter.title} — ${novel.title} | Fiksia Reader`} />

            <div className="fiksia-reader min-h-screen bg-[var(--reader-bg)] text-[var(--reader-text)]" data-theme={prefs.theme}>
                {/* Top progress bar */}
                <div
                    className="fixed inset-x-0 top-0 z-[140] h-[3px] bg-[var(--reader-border-soft)]"
                    role="progressbar"
                    aria-label="Progres baca bab"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={percent}
                    aria-valuetext={`${percent} persen dibaca`}
                >
                    <div
                        className="h-full bg-[var(--reader-accent)] transition-[width] duration-100"
                        style={{ width: `${percent}%` }}
                    />
                </div>

                {/* Header */}
                {!isImmersive && (
                    <header className="sticky top-[3px] z-[100] border-b border-[var(--reader-border-soft)] bg-[var(--reader-bg)]">
                        <div className="mx-auto flex h-16 max-w-[1360px] items-center gap-3 px-4 sm:px-6">
                            <Link
                                href={detailUrl}
                                className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-[var(--reader-muted)] transition hover:bg-[var(--reader-card)] hover:text-[var(--reader-text)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--reader-accent)]"
                                aria-label="Kembali ke halaman novel"
                            >
                                <Icon name="back" className="h-5 w-5" />
                            </Link>

                            <div className="min-w-0 flex-1">
                                <p className="truncate text-[13px] font-semibold">{novel.title}</p>
                                <p className="truncate text-[11.5px] text-[var(--reader-muted)]">
                                    Bab {chapter.chapter_number} · {chapter.title}
                                </p>
                            </div>

                            <div className="flex shrink-0 items-center gap-1.5">
                                {!isGuest && (
                                    <button
                                        type="button"
                                        onClick={toggleBookmark}
                                        aria-pressed={bookmarked}
                                        aria-label={bookmarked ? `Hapus bookmark: ${chapter.title}` : `Simpan bookmark: ${chapter.title}`}
                                        disabled={bookmarkPending}
                                        className={`inline-flex h-11 items-center justify-center gap-1.5 rounded-full border px-3 text-xs font-medium transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--reader-accent)] disabled:opacity-50 ${
                                            bookmarked
                                                ? 'border-transparent bg-[var(--reader-accent-soft)] text-[var(--reader-accent-soft-text)]'
                                                : 'border-[var(--reader-border-soft)] text-[var(--reader-muted)] hover:bg-[var(--reader-card)] hover:text-[var(--reader-text)]'
                                        }`}
                                    >
                                        <Icon name={bookmarked ? 'bookmarkFill' : 'bookmark'} className="h-4 w-4" />
                                        <span className="hidden sm:inline">{bookmarkPending ? 'Memproses...' : bookmarked ? 'Tersimpan' : 'Bookmark'}</span>
                                    </button>
                                )}

                                <button
                                    type="button"
                                    onClick={openChapterList}
                                    aria-label="Daftar bab"
                                    className="hidden h-11 items-center gap-1.5 rounded-full border border-[var(--reader-border-soft)] px-3 text-xs font-medium text-[var(--reader-muted)] transition hover:bg-[var(--reader-card)] hover:text-[var(--reader-text)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--reader-accent)] lg:inline-flex"
                                >
                                    <Icon name="list" className="h-4 w-4" />
                                    Daftar Bab
                                </button>

                                <button
                                    type="button"
                                    onClick={() => setSettingsOpen(true)}
                                    aria-label="Pengaturan baca"
                                    aria-haspopup="dialog"
                                    className="hidden h-11 items-center gap-1.5 rounded-full border border-[var(--reader-border-soft)] px-3 text-xs font-medium text-[var(--reader-muted)] transition hover:bg-[var(--reader-card)] hover:text-[var(--reader-text)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--reader-accent)] lg:inline-flex"
                                >
                                    <Icon name="sliders" className="h-4 w-4" />
                                    Atur
                                </button>

                                <button
                                    type="button"
                                    onClick={() => enterImmersive(true)}
                                    aria-pressed={false}
                                    aria-label="Masuk mode imersif"
                                    className="inline-flex h-11 items-center justify-center gap-1.5 rounded-full bg-[var(--reader-accent)] px-3 text-xs font-semibold text-[var(--reader-on-accent)] transition hover:brightness-105 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--reader-accent)]"
                                >
                                    <Icon name="expand" className="h-4 w-4" />
                                    <span className="hidden sm:inline">Imersif</span>
                                </button>
                            </div>
                        </div>
                    </header>
                )}

                {/* Main grid */}
                <div
                    className={`mx-auto grid max-w-[1360px] gap-6 px-4 pb-32 sm:px-6 lg:pb-24 ${
                        isImmersive ? 'grid-cols-1' : 'grid-cols-1 lg:grid-cols-[60px_minmax(0,1fr)_336px] lg:gap-8'
                    }`}
                >
                    {/* Rail */}
                    {!isImmersive && (
                        <nav
                            aria-label="Kontrol baca"
                            className="sticky top-24 hidden self-start rounded-full border border-[var(--reader-border-soft)] bg-[var(--reader-bg)] p-2 shadow-sm lg:flex lg:flex-col lg:items-center lg:gap-1"
                        >
                            {prevChapterUrl ? (
                                <Link
                                    href={prevChapterUrl}
                                    aria-label={`Bab sebelumnya: ${prevTitle}`}
                                    className="group relative grid h-11 w-11 place-items-center rounded-full text-[var(--reader-muted)] transition hover:bg-[var(--reader-card)] hover:text-[var(--reader-text)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--reader-accent)]"
                                >
                                    <Icon name="prev" className="h-5 w-5" />
                                    <span className="pointer-events-none absolute left-full ml-3 whitespace-nowrap rounded-md bg-[var(--reader-text)] px-2 py-1.5 text-[11.5px] font-medium text-[var(--reader-bg)] opacity-0 transition group-hover:opacity-100 group-focus-visible:opacity-100">
                                        Bab sebelumnya
                                    </span>
                                </Link>
                            ) : (
                                <span aria-disabled="true" className="grid h-11 w-11 place-items-center rounded-full text-[var(--reader-muted)] opacity-30">
                                    <Icon name="prev" className="h-5 w-5" />
                                </span>
                            )}

                            {nextChapterUrl ? (
                                <Link
                                    href={nextChapterUrl}
                                    aria-label={`Bab berikutnya: ${nextTitle}`}
                                    className="group relative grid h-11 w-11 place-items-center rounded-full text-[var(--reader-muted)] transition hover:bg-[var(--reader-card)] hover:text-[var(--reader-text)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--reader-accent)]"
                                >
                                    <Icon name="next" className="h-5 w-5" />
                                    <span className="pointer-events-none absolute left-full ml-3 whitespace-nowrap rounded-md bg-[var(--reader-text)] px-2 py-1.5 text-[11.5px] font-medium text-[var(--reader-bg)] opacity-0 transition group-hover:opacity-100 group-focus-visible:opacity-100">
                                        Bab berikutnya
                                    </span>
                                </Link>
                            ) : (
                                <span aria-disabled="true" className="grid h-11 w-11 place-items-center rounded-full text-[var(--reader-muted)] opacity-30">
                                    <Icon name="next" className="h-5 w-5" />
                                </span>
                            )}

                            <span className="my-1 h-px w-5 bg-[var(--reader-border-soft)]" aria-hidden="true" />

                            <button
                                type="button"
                                onClick={openChapterList}
                                aria-label="Daftar bab"
                                className="group relative grid h-11 w-11 place-items-center rounded-full text-[var(--reader-muted)] transition hover:bg-[var(--reader-card)] hover:text-[var(--reader-text)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--reader-accent)]"
                            >
                                <Icon name="list" className="h-5 w-5" />
                                <span className="pointer-events-none absolute left-full ml-3 whitespace-nowrap rounded-md bg-[var(--reader-text)] px-2 py-1.5 text-[11.5px] font-medium text-[var(--reader-bg)] opacity-0 transition group-hover:opacity-100 group-focus-visible:opacity-100">
                                    Daftar bab
                                </span>
                            </button>

                            <button
                                type="button"
                                onClick={() => setSettingsOpen(true)}
                                aria-label="Pengaturan baca"
                                className="group relative grid h-11 w-11 place-items-center rounded-full text-[var(--reader-muted)] transition hover:bg-[var(--reader-card)] hover:text-[var(--reader-text)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--reader-accent)]"
                            >
                                <Icon name="sliders" className="h-5 w-5" />
                                <span className="pointer-events-none absolute left-full ml-3 whitespace-nowrap rounded-md bg-[var(--reader-text)] px-2 py-1.5 text-[11.5px] font-medium text-[var(--reader-bg)] opacity-0 transition group-hover:opacity-100 group-focus-visible:opacity-100">
                                    Atur tampilan
                                </span>
                            </button>

                            <span className="my-1 h-px w-5 bg-[var(--reader-border-soft)]" aria-hidden="true" />

                            <button
                                type="button"
                                onClick={() => enterImmersive(true)}
                                aria-label="Masuk mode imersif"
                                className="group relative grid h-11 w-11 place-items-center rounded-full bg-[var(--reader-accent)] text-[var(--reader-on-accent)] transition hover:brightness-105 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--reader-accent)]"
                            >
                                <Icon name="expand" className="h-5 w-5" />
                                <span className="pointer-events-none absolute left-full ml-3 whitespace-nowrap rounded-md bg-[var(--reader-text)] px-2 py-1.5 text-[11.5px] font-medium text-[var(--reader-bg)] opacity-0 transition group-hover:opacity-100 group-focus-visible:opacity-100">
                                    Mode imersif
                                </span>
                            </button>

                            <button
                                type="button"
                                onClick={shareChapter}
                                aria-label="Bagikan bab"
                                className="group relative grid h-11 w-11 place-items-center rounded-full text-[var(--reader-muted)] transition hover:bg-[var(--reader-card)] hover:text-[var(--reader-text)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--reader-accent)]"
                            >
                                <Icon name="share" className="h-5 w-5" />
                                <span className="pointer-events-none absolute left-full ml-3 whitespace-nowrap rounded-md bg-[var(--reader-text)] px-2 py-1.5 text-[11.5px] font-medium text-[var(--reader-bg)] opacity-0 transition group-hover:opacity-100 group-focus-visible:opacity-100">
                                    Bagikan
                                </span>
                            </button>
                        </nav>
                    )}

                    {/* Article */}
                    <main className={`min-w-0 ${isImmersive ? 'pt-20' : 'pt-8 lg:pt-14'}`}>
                        <article
                            ref={articleRef}
                            className="mx-auto"
                            style={articleStyle}
                            aria-labelledby="chapter-title"
                        >
                            <header>
                                <p className="mb-4 font-sans text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--reader-accent-ink)]">
                                    Bab {chapter.chapter_number}
                                </p>
                                <h1
                                    id="chapter-title"
                                    className="m-0 font-bold leading-[1.14] tracking-[-0.022em] text-[var(--reader-text)] [text-wrap:balance]"
                                    style={{ fontSize: '1.35em' }}
                                >
                                    {chapter.title}
                                </h1>

                                <div
                                    className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 font-sans text-[12.5px] text-[var(--reader-muted)]"
                                    aria-label="Informasi bab"
                                >
                                    <span className="inline-flex items-center gap-1.5 font-medium text-[var(--reader-text)]">
                                        <span className="grid h-6 w-6 place-items-center rounded-full bg-[var(--reader-accent-soft)] text-[9px] font-bold text-[var(--reader-accent-soft-text)]">
                                            {authorInitials || 'A'}
                                        </span>
                                        {authorName}
                                    </span>

                                    {published && (
                                        <span className="inline-flex items-center gap-1.5">
                                            <Icon name="calendar" className="h-3.5 w-3.5 opacity-80" />
                                            <time dateTime={chapter.published_at ?? undefined}>{published}</time>
                                        </span>
                                    )}

                                    <span className="inline-flex items-center gap-1.5">
                                        <Icon name="text" className="h-3.5 w-3.5 opacity-80" />
                                        {formatInt(wordCount)} kata
                                    </span>

                                    <span className="inline-flex items-center gap-1.5">
                                        <Icon name="clock" className="h-3.5 w-3.5 opacity-80" />
                                        ± {readingMinutes} menit baca
                                    </span>

                                    {views !== null && (
                                        <span className="inline-flex items-center gap-1.5">
                                            <Icon name="eye" className="h-3.5 w-3.5 opacity-80" />
                                            {formatCompact(views)} kali dibaca
                                        </span>
                                    )}
                                </div>
                            </header>

                            <div className="my-7 h-px bg-gradient-to-r from-[var(--reader-border)] to-transparent" aria-hidden="true" />

                            <div
                                ref={chapterBodyRef}
                                className="reader-body [hyphens:auto] [text-wrap:pretty]"
                                style={{ textAlign: prefs.align }}
                            >
                                {paragraphs.length > 0 ? (
                                    paragraphs.map((paragraph, index) => (
                                        <p key={index} className="whitespace-pre-wrap">
                                            {paragraph}
                                        </p>
                                    ))
                                ) : (
                                    <p className="whitespace-pre-wrap">Isi bab belum tersedia.</p>
                                )}
                            </div>

                            <div className="my-12 flex items-center gap-3 font-sans text-[10.5px] font-semibold uppercase tracking-[0.17em] text-[var(--reader-muted)]">
                                <span className="h-px flex-1 bg-[var(--reader-border-soft)]" aria-hidden="true" />
                                <span className="text-[var(--reader-accent)]" aria-hidden="true">✦</span>
                                <span>Akhir Bab {chapter.chapter_number}</span>
                                <span className="text-[var(--reader-accent)]" aria-hidden="true">✦</span>
                                <span className="h-px flex-1 bg-[var(--reader-border-soft)]" aria-hidden="true" />
                            </div>

                            {/* TODO(fase-2): muat bab berikutnya inline di sini
                                dan tambahkan scroll-spy pada TOC. Untuk sekarang
                                navigasi memakai Link per bab. */}
                            <section aria-labelledby="next-chapter-heading" className="grid gap-3 sm:grid-cols-[0.86fr_1.14fr]">
                                {prevChapterUrl ? (
                                    <Link
                                        href={prevChapterUrl}
                                        aria-label={`Bab sebelumnya: ${prevTitle}`}
                                        className="flex min-h-[108px] flex-col gap-1.5 rounded-2xl border border-[var(--reader-border-soft)] bg-[var(--reader-card)] p-4 font-sans text-[var(--reader-text)] transition hover:-translate-y-0.5 hover:border-[var(--reader-border)] hover:shadow-[var(--reader-shadow)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--reader-accent)]"
                                    >
                                        <span className="inline-flex items-center gap-1.5 text-[10.5px] font-semibold uppercase tracking-[0.14em] text-[var(--reader-accent-ink)]">
                                            <Icon name="prev" className="h-3.5 w-3.5" />
                                            Bab sebelumnya
                                        </span>
                                        <span className="text-[15px] font-semibold leading-snug">{prevTitle}</span>
                                        <span className="text-[11px] text-[var(--reader-muted)]">Bab {prevChapter}</span>
                                    </Link>
                                ) : (
                                    <div
                                        aria-disabled="true"
                                        className="flex min-h-[108px] flex-col gap-1.5 rounded-2xl border border-[var(--reader-border-soft)] bg-[var(--reader-card)] p-4 font-sans opacity-45"
                                    >
                                        <span className="inline-flex items-center gap-1.5 text-[10.5px] font-semibold uppercase tracking-[0.14em] text-[var(--reader-accent-ink)]">
                                            <Icon name="prev" className="h-3.5 w-3.5" />
                                            Bab sebelumnya
                                        </span>
                                        <span className="text-[15px] font-semibold leading-snug">Awal cerita</span>
                                        <span className="text-[11px] text-[var(--reader-muted)]">Tidak ada bab sebelumnya</span>
                                    </div>
                                )}

                                {nextChapterUrl ? (
                                    <Link
                                        href={nextChapterUrl}
                                        aria-label={`Bab berikutnya: ${nextTitle}`}
                                        className="flex min-h-[108px] flex-col gap-1.5 rounded-2xl border border-[var(--reader-border)] p-4 font-sans text-[var(--reader-text)] transition hover:-translate-y-0.5 hover:shadow-[var(--reader-shadow)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--reader-accent)]"
                                        style={{ background: 'linear-gradient(135deg, var(--reader-accent-soft), var(--reader-card))' }}
                                    >
                                        <span className="inline-flex items-center gap-1.5 text-[10.5px] font-semibold uppercase tracking-[0.14em] text-[var(--reader-accent-ink)]">
                                            Bab berikutnya
                                            <Icon name="next" className="h-3.5 w-3.5" />
                                        </span>
                                        <h2 id="next-chapter-heading" className="m-0 text-[16px] font-semibold leading-snug">
                                            {nextTitle}
                                        </h2>
                                        <span className="text-[11px] text-[var(--reader-muted)]">Bab {nextChapter}</span>
                                    </Link>
                                ) : (
                                    <div
                                        aria-disabled="true"
                                        className="flex min-h-[108px] flex-col gap-1.5 rounded-2xl border border-[var(--reader-border-soft)] bg-[var(--reader-card)] p-4 font-sans opacity-45"
                                    >
                                        <span className="text-[10.5px] font-semibold uppercase tracking-[0.14em] text-[var(--reader-accent-ink)]">
                                            Bab berikutnya
                                        </span>
                                        <h2 id="next-chapter-heading" className="m-0 text-[16px] font-semibold leading-snug">
                                            Tamat
                                        </h2>
                                        <span className="text-[11px] text-[var(--reader-muted)]">Tidak ada bab berikutnya</span>
                                    </div>
                                )}
                            </section>

                            <div className="mt-6 flex flex-wrap justify-center gap-2.5 font-sans">
                                <button
                                    type="button"
                                    onClick={openChapterList}
                                    className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-full border border-[var(--reader-border-soft)] px-4 text-xs font-medium text-[var(--reader-muted)] transition hover:bg-[var(--reader-card)] hover:text-[var(--reader-text)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--reader-accent)]"
                                >
                                    <Icon name="list" className="h-4 w-4" />
                                    Kembali ke daftar bab
                                </button>
                                <button
                                    type="button"
                                    onClick={() => window.scrollTo({ top: 0, behavior: scrollBehavior() })}
                                    className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-full border border-[var(--reader-border-soft)] px-4 text-xs font-medium text-[var(--reader-muted)] transition hover:bg-[var(--reader-card)] hover:text-[var(--reader-text)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--reader-accent)]"
                                >
                                    <Icon name="arrowUp" className="h-4 w-4" />
                                    Kembali ke atas
                                </button>
                            </div>

                            <p className="mt-7 hidden text-center font-sans text-[10.5px] leading-relaxed text-[var(--reader-muted)] opacity-80 lg:block">
                                <kbd className="rounded border border-[var(--reader-border)] px-1.5 py-0.5 text-[10px]">←</kbd>{' '}
                                <kbd className="rounded border border-[var(--reader-border)] px-1.5 py-0.5 text-[10px]">→</kbd> ganti bab ·{' '}
                                <kbd className="rounded border border-[var(--reader-border)] px-1.5 py-0.5 text-[10px]">J</kbd>{' '}
                                <kbd className="rounded border border-[var(--reader-border)] px-1.5 py-0.5 text-[10px]">K</kbd> gulir ·{' '}
                                <kbd className="rounded border border-[var(--reader-border)] px-1.5 py-0.5 text-[10px]">F</kbd> imersif ·{' '}
                                <kbd className="rounded border border-[var(--reader-border)] px-1.5 py-0.5 text-[10px]">T</kbd> tema ·{' '}
                                <kbd className="rounded border border-[var(--reader-border)] px-1.5 py-0.5 text-[10px]">S</kbd> atur
                            </p>
                        </article>
                    </main>

                    {/* Sidebar TOC */}
                    {!isImmersive && (
                        <aside data-reader-toc className="hidden self-start lg:block">
                            <div className="sticky top-24 max-h-[calc(100vh-7rem)] overflow-y-auto pr-1">
                                <div className="flex gap-3.5 rounded-[18px] border border-[var(--reader-border-soft)] bg-[var(--reader-card)] p-4 shadow-sm">
                                    <div
                                        className="relative h-[88px] w-[62px] shrink-0 overflow-hidden rounded-lg"
                                        style={{ background: 'linear-gradient(135deg, #3B1D6E, #120C1C)' }}
                                        aria-hidden="true"
                                    >
                                        <svg viewBox="0 0 62 88" className="h-full w-full" fill="none">
                                            <path d="M13 88V43a18 18 0 0136 0v45" stroke="#D0BCFF" strokeOpacity=".42" strokeWidth="1.2" />
                                            <path d="M18 88V45a13 13 0 0126 0v43" stroke="#D0BCFF" strokeOpacity=".22" strokeWidth=".8" />
                                            <path d="M31 20v68M25 88V46a6 6 0 0112 0v42" stroke="#D0BCFF" strokeOpacity=".18" strokeWidth=".7" />
                                            <circle cx="31" cy="10" r="1.2" fill="#EADDff" fillOpacity=".8" />
                                        </svg>
                                    </div>
                                    <div className="min-w-0 pt-0.5">
                                        <p className="mb-1 text-[9px] font-bold uppercase tracking-[0.16em] text-[var(--reader-accent-ink)]">
                                            Sedang dibaca
                                        </p>
                                        <p className="m-0 text-sm font-bold leading-tight">{novel.title}</p>
                                        <p className="m-0 mt-1 text-[11.5px] text-[var(--reader-muted)]">oleh {authorName}</p>
                                        <p className="m-0 mt-2 text-[10.5px] text-[var(--reader-muted)]">
                                            {chapterList.length} bab · {formatInt(wordCount)} kata
                                        </p>
                                    </div>
                                </div>

                                <div className="mb-2.5 mt-6 flex items-center justify-between gap-2 px-1">
                                    <h2 className="m-0 text-[10.5px] font-bold uppercase tracking-[0.17em] text-[var(--reader-muted)]">
                                        Daftar Bab
                                    </h2>
                                    <span className="rounded-full border border-[var(--reader-border-soft)] bg-[var(--reader-card)] px-2 py-0.5 text-[10px] font-semibold text-[var(--reader-muted)]">
                                        {chapterList.length} bab
                                    </span>
                                </div>

                                <ol className="m-0 flex list-none flex-col gap-0.5 p-0">
                                    {chapterList.map((item) => {
                                        const active = item.chapter_number === chapter.chapter_number;
                                        return (
                                            <li key={item.id}>
                                                <Link
                                                    href={chapterUrl(item.chapter_number)}
                                                    aria-current={active ? 'page' : undefined}
                                                    aria-label={`Bab ${item.chapter_number}: ${item.title}`}
                                                    className={`grid min-h-11 w-full grid-cols-[25px_minmax(0,1fr)_10px] items-center gap-2.5 rounded-xl border px-2.5 py-2 text-left transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--reader-accent)] ${
                                                        active
                                                            ? 'border-[var(--reader-accent)] bg-[var(--reader-accent-soft)] text-[var(--reader-accent-soft-text)]'
                                                            : 'border-transparent text-[var(--reader-muted)] hover:bg-[var(--reader-card)] hover:text-[var(--reader-text)]'
                                                    }`}
                                                >
                                                    <span className={`text-right text-[10.5px] font-semibold tabular-nums ${active ? 'text-[var(--reader-accent-ink)]' : 'opacity-70'}`}>
                                                        {String(item.chapter_number).padStart(2, '0')}
                                                    </span>
                                                    <span className="min-w-0">
                                                        <span className="block truncate text-[12.5px] font-medium leading-snug">{item.title}</span>
                                                    </span>
                                                    <span className={`h-1.5 w-1.5 rounded-full ${active ? 'bg-[var(--reader-accent-ink)]' : 'bg-transparent'}`} aria-hidden="true" />
                                                </Link>
                                            </li>
                                        );
                                    })}
                                </ol>

                                <p className="mt-5 flex gap-2 border-t border-[var(--reader-border-soft)] pt-3.5 text-[10.5px] leading-relaxed text-[var(--reader-muted)] opacity-85">
                                    <Icon name="check" className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--reader-accent-ink)]" />
                                    Progres baca dan preferensi tersimpan otomatis di perangkat ini. Tanpa iklan.
                                </p>
                            </div>
                        </aside>
                    )}
                </div>

                {/* Desktop HUD */}
                {!isImmersive && (
                    <div
                        className="fixed bottom-5 right-5 z-[80] hidden items-center gap-2 rounded-full border border-[var(--reader-border-soft)] bg-[var(--reader-bg)] px-3.5 py-2 text-[11px] text-[var(--reader-muted)] shadow-sm lg:flex"
                        aria-hidden="true"
                    >
                        <span className="h-2 w-2 rounded-full bg-[var(--reader-accent)]" />
                        <strong className="text-[12.5px] font-bold tabular-nums text-[var(--reader-text)]">{percent}%</strong>
                        <span className="opacity-55">·</span>
                        <span>{remainingText}</span>
                    </div>
                )}

                {/* Mobile bottom bar */}
                {!isImmersive && (
                    <nav
                        aria-label="Kontrol baca"
                        className={`fixed inset-x-0 bottom-0 z-[90] grid grid-cols-[1fr_1fr_1.18fr_1fr_1fr] gap-0.5 border-t border-[var(--reader-border-soft)] bg-[var(--reader-bg)] px-2 pb-[calc(0.375rem+env(safe-area-inset-bottom))] pt-1.5 shadow-[0_-12px_30px_-24px_rgba(0,0,0,.4)] transition-transform duration-200 focus-within:translate-y-0 focus-within:opacity-100 focus-within:pointer-events-auto lg:hidden ${
                            barHidden ? '-translate-y-full opacity-0 pointer-events-none' : 'translate-y-0 opacity-100'
                        }`}
                    >
                        {prevChapterUrl ? (
                            <Link
                                href={prevChapterUrl}
                                aria-label={`Bab sebelumnya: ${prevTitle}`}
                                className="flex min-h-12 flex-col items-center justify-center gap-0.5 rounded-xl text-[9.5px] font-medium text-[var(--reader-muted)] transition hover:bg-[var(--reader-card)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--reader-accent)]"
                            >
                                <Icon name="prev" className="h-[19px] w-[19px]" />
                                Sebelum
                            </Link>
                        ) : (
                            <span aria-disabled="true" className="flex min-h-12 flex-col items-center justify-center gap-0.5 rounded-xl text-[9.5px] font-medium text-[var(--reader-muted)] opacity-30">
                                <Icon name="prev" className="h-[19px] w-[19px]" />
                                Sebelum
                            </span>
                        )}

                        <button
                            type="button"
                            onClick={() => setChaptersOpen(true)}
                            aria-label="Daftar bab"
                            aria-haspopup="dialog"
                            className="flex min-h-12 flex-col items-center justify-center gap-0.5 rounded-xl text-[9.5px] font-medium text-[var(--reader-muted)] transition hover:bg-[var(--reader-card)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--reader-accent)]"
                        >
                            <Icon name="list" className="h-[19px] w-[19px]" />
                            Daftar Bab
                        </button>

                        <div className="flex flex-col items-center justify-center gap-0.5 leading-tight text-[var(--reader-muted)]">
                            <strong className="text-[15px] font-bold tabular-nums text-[var(--reader-text)]">{percent}%</strong>
                            <small className="text-[8.5px]">{remainingText}</small>
                        </div>

                        <button
                            type="button"
                            onClick={() => setSettingsOpen(true)}
                            aria-label="Pengaturan baca"
                            aria-haspopup="dialog"
                            className="flex min-h-12 flex-col items-center justify-center gap-0.5 rounded-xl text-[9.5px] font-medium text-[var(--reader-muted)] transition hover:bg-[var(--reader-card)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--reader-accent)]"
                        >
                            <Icon name="sliders" className="h-[19px] w-[19px]" />
                            Atur
                        </button>

                        {nextChapterUrl ? (
                            <Link
                                href={nextChapterUrl}
                                aria-label={`Bab berikutnya: ${nextTitle}`}
                                className="flex min-h-12 flex-col items-center justify-center gap-0.5 rounded-xl text-[9.5px] font-medium text-[var(--reader-muted)] transition hover:bg-[var(--reader-card)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--reader-accent)]"
                            >
                                <Icon name="next" className="h-[19px] w-[19px]" />
                                Lanjut
                            </Link>
                        ) : (
                            <span aria-disabled="true" className="flex min-h-12 flex-col items-center justify-center gap-0.5 rounded-xl text-[9.5px] font-medium text-[var(--reader-muted)] opacity-30">
                                <Icon name="next" className="h-[19px] w-[19px]" />
                                Lanjut
                            </span>
                        )}
                    </nav>
                )}

                {/* Immersive controls */}
                {isImmersive && (
                    <>
                        <button
                            type="button"
                            ref={immersiveExitRef}
                            onClick={() => enterImmersive(false)}
                            className="fixed right-4 top-4 z-[95] inline-flex min-h-11 items-center gap-2 rounded-full border border-[var(--reader-border-soft)] bg-[var(--reader-bg)] px-3.5 text-[11.5px] font-medium text-[var(--reader-muted)] shadow-sm transition hover:bg-[var(--reader-card)] hover:text-[var(--reader-text)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--reader-accent)]"
                        >
                            <Icon name="collapse" className="h-4 w-4" />
                            Keluar Imersif
                            <kbd className="rounded border border-[var(--reader-border)] px-1.5 py-0.5 text-[10px]">Esc</kbd>
                        </button>

                        <button
                            type="button"
                            aria-expanded={immersiveControls}
                            aria-controls="immersive-controls"
                            aria-label="Tampilkan kontrol baca"
                            onClick={() => setImmersiveControls((current) => !current)}
                            onMouseEnter={() => setImmersiveControls(true)}
                            onFocus={() => setImmersiveControls(true)}
                            className="fixed bottom-[calc(0.875rem+env(safe-area-inset-bottom))] left-1/2 z-[95] inline-flex min-h-11 -translate-x-1/2 items-center gap-1.5 rounded-full border border-[var(--reader-border-soft)] bg-[var(--reader-bg)] px-3.5 text-[11px] font-semibold text-[var(--reader-muted)] opacity-80 shadow-sm transition hover:bg-[var(--reader-card)] hover:text-[var(--reader-text)] hover:opacity-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--reader-accent)]"
                        >
                            <Icon name="arrowUp" className={`h-4 w-4 transition ${immersiveControls ? 'rotate-180' : ''}`} />
                            Kontrol baca
                        </button>

                        <div
                            id="immersive-controls"
                            role="group"
                            aria-label="Kontrol imersif"
                            className={`fixed bottom-[calc(4.25rem+env(safe-area-inset-bottom))] left-1/2 z-[95] flex -translate-x-1/2 items-center gap-2 rounded-full border border-[var(--reader-border-soft)] bg-[var(--reader-bg)] p-2 shadow-[var(--reader-shadow)] transition-opacity duration-200 focus-within:pointer-events-auto focus-within:opacity-100 ${
                                immersiveControls ? 'pointer-events-auto opacity-100' : 'pointer-events-none opacity-0'
                            }`}
                        >
                            {prevChapterUrl ? (
                                <Link
                                    href={prevChapterUrl}
                                    aria-label={`Bab sebelumnya: ${prevTitle}`}
                                    className="grid h-10 w-10 place-items-center rounded-full text-[var(--reader-muted)] transition hover:bg-[var(--reader-card)] hover:text-[var(--reader-text)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--reader-accent)]"
                                >
                                    <Icon name="prev" className="h-[18px] w-[18px]" />
                                </Link>
                            ) : (
                                <span aria-disabled="true" className="grid h-10 w-10 place-items-center rounded-full text-[var(--reader-muted)] opacity-30">
                                    <Icon name="prev" className="h-[18px] w-[18px]" />
                                </span>
                            )}
                            <div className="min-w-[96px] px-2 text-center leading-tight">
                                <strong className="block text-[12px] font-bold tabular-nums text-[var(--reader-text)]">{percent}%</strong>
                                <span className="text-[10px] text-[var(--reader-muted)]">{remainingText}</span>
                            </div>
                            {nextChapterUrl ? (
                                <Link
                                    href={nextChapterUrl}
                                    aria-label={`Bab berikutnya: ${nextTitle}`}
                                    className="grid h-10 w-10 place-items-center rounded-full text-[var(--reader-muted)] transition hover:bg-[var(--reader-card)] hover:text-[var(--reader-text)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--reader-accent)]"
                                >
                                    <Icon name="next" className="h-[18px] w-[18px]" />
                                </Link>
                            ) : (
                                <span aria-disabled="true" className="grid h-10 w-10 place-items-center rounded-full text-[var(--reader-muted)] opacity-30">
                                    <Icon name="next" className="h-[18px] w-[18px]" />
                                </span>
                            )}
                        </div>
                    </>
                )}

                {/* Settings dialog */}
                {isSettingsOpen && (
                    <>
                        <div
                            className="fixed inset-0 z-[190] bg-black/40 backdrop-blur-[2px]"
                            onClick={() => setSettingsOpen(false)}
                            aria-hidden="true"
                        />
                        <div
                            ref={settingsPanelRef}
                            role="dialog"
                            aria-modal="true"
                            aria-labelledby="reader-settings-title"
                            className="fixed inset-x-0 bottom-0 z-[200] flex max-h-[88dvh] flex-col overflow-hidden rounded-t-3xl border border-[var(--reader-border)] bg-[var(--reader-bg)] shadow-2xl md:inset-x-auto md:bottom-auto md:left-1/2 md:top-1/2 md:max-h-[84vh] md:w-[min(566px,calc(100vw-32px))] md:-translate-x-1/2 md:-translate-y-1/2 md:rounded-[22px]"
                        >
                            <div className="flex items-start gap-3 border-b border-[var(--reader-border-soft)] px-5 pb-3.5 pt-3 sm:pt-5">
                                <div className="min-w-0 flex-1">
                                    <h2 id="reader-settings-title" className="m-0 text-base font-bold">Pengaturan baca</h2>
                                    <p className="m-0 mt-1 text-[11.5px] leading-relaxed text-[var(--reader-muted)]">
                                        Sesuaikan kenyamanan membaca. Tersimpan otomatis di perangkat ini.
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    ref={settingsCloseRef}
                                    onClick={() => setSettingsOpen(false)}
                                    aria-label="Tutup pengaturan"
                                    className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-[var(--reader-muted)] transition hover:bg-[var(--reader-card)] hover:text-[var(--reader-text)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--reader-accent)]"
                                >
                                    <Icon name="close" className="h-5 w-5" />
                                </button>
                            </div>

                            <div className="overflow-y-auto overscroll-contain px-5 pb-[calc(1rem+env(safe-area-inset-bottom))]">
                                <fieldset className="border-0 border-b border-[var(--reader-border-soft)] px-0 py-3.5">
                                    <legend className="mb-2 p-0 text-[10.5px] font-bold uppercase tracking-[0.14em] text-[var(--reader-muted)]">
                                        Tema kertas
                                    </legend>
                                    <ThemeSwatches value={prefs.theme} onChange={(theme) => updatePref('theme', theme)} />
                                </fieldset>

                                <Segmented
                                    legend="Font"
                                    name="reader-font"
                                    value={prefs.font}
                                    options={[
                                        { value: 'sans', label: 'Sans' },
                                        { value: 'serif', label: 'Serif' },
                                    ]}
                                    onChange={(font) => updatePref('font', font)}
                                />

                                <fieldset className="border-0 border-b border-[var(--reader-border-soft)] px-0 py-3.5">
                                    <legend className="mb-2 p-0 text-[10.5px] font-bold uppercase tracking-[0.14em] text-[var(--reader-muted)]">
                                        Ukuran teks
                                    </legend>
                                    <div className="grid grid-cols-[44px_minmax(0,1fr)_44px] items-center gap-2.5">
                                        <button
                                            type="button"
                                            onClick={() => updatePref('fontSize', clamp(prefs.fontSize - 1, 16, 28))}
                                            disabled={prefs.fontSize <= 16}
                                            aria-label="Perkecil ukuran teks"
                                            className="grid h-11 w-11 place-items-center rounded-xl border border-[var(--reader-border-soft)] bg-[var(--reader-card)] text-lg font-semibold transition hover:bg-[var(--reader-card-strong)] disabled:cursor-not-allowed disabled:opacity-35"
                                        >
                                            −
                                        </button>
                                        <div className="min-w-0">
                                            <input
                                                type="range"
                                                min={16}
                                                max={28}
                                                step={1}
                                                value={prefs.fontSize}
                                                onChange={(event) => updatePref('fontSize', clamp(Number(event.target.value), 16, 28))}
                                                aria-label="Ukuran teks"
                                                aria-valuetext={`${prefs.fontSize} piksel`}
                                                className="h-11 w-full cursor-pointer accent-[var(--reader-accent)]"
                                            />
                                            <div className="-mt-1 grid grid-cols-[1fr_auto_1fr] items-center gap-2 text-[10px] tabular-nums text-[var(--reader-muted)]">
                                                <span>16 px</span>
                                                <output className="min-w-[58px] rounded-full border border-[var(--reader-border-soft)] bg-[var(--reader-bg)] px-2 py-0.5 text-center text-[12.5px] font-bold text-[var(--reader-text)]">
                                                    {prefs.fontSize} px
                                                </output>
                                                <span className="text-right">28 px</span>
                                            </div>
                                        </div>
                                        <button
                                            type="button"
                                            onClick={() => updatePref('fontSize', clamp(prefs.fontSize + 1, 16, 28))}
                                            disabled={prefs.fontSize >= 28}
                                            aria-label="Perbesar ukuran teks"
                                            className="grid h-11 w-11 place-items-center rounded-xl border border-[var(--reader-border-soft)] bg-[var(--reader-card)] text-lg font-semibold transition hover:bg-[var(--reader-card-strong)] disabled:cursor-not-allowed disabled:opacity-35"
                                        >
                                            +
                                        </button>
                                    </div>
                                </fieldset>

                                <Segmented
                                    legend="Spasi baris"
                                    name="reader-leading"
                                    value={prefs.leading}
                                    options={[
                                        { value: 'tight', label: 'Rapat' },
                                        { value: 'normal', label: 'Sedang' },
                                        { value: 'loose', label: 'Luang' },
                                    ]}
                                    onChange={(leading) => updatePref('leading', leading)}
                                />

                                <Segmented
                                    legend="Lebar"
                                    name="reader-width"
                                    value={prefs.width}
                                    options={[
                                        { value: 'narrow', label: 'Sempit' },
                                        { value: 'normal', label: 'Normal' },
                                        { value: 'wide', label: 'Lebar' },
                                    ]}
                                    onChange={(width) => updatePref('width', width)}
                                />

                                <Segmented
                                    legend="Perataan"
                                    name="reader-align"
                                    value={prefs.align}
                                    options={[
                                        { value: 'left', label: 'Kiri' },
                                        { value: 'justify', label: 'Rata kiri-kanan' },
                                    ]}
                                    onChange={(align) => updatePref('align', align)}
                                />

                                <div className="py-4">
                                    <p className="mb-3 flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-[0.14em] text-[var(--reader-muted)]">
                                        <Icon name="keyboard" className="h-3.5 w-3.5" />
                                        Pintasan papan tombol
                                    </p>
                                    <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3.5 gap-y-2 text-xs text-[var(--reader-muted)]">
                                        <span className="inline-flex gap-1"><kbd className="rounded border border-[var(--reader-border)] px-1.5 py-0.5 text-[10px]">←</kbd><kbd className="rounded border border-[var(--reader-border)] px-1.5 py-0.5 text-[10px]">→</kbd></span>
                                        <span>Bab sebelumnya / berikutnya</span>
                                        <span className="inline-flex gap-1"><kbd className="rounded border border-[var(--reader-border)] px-1.5 py-0.5 text-[10px]">J</kbd><kbd className="rounded border border-[var(--reader-border)] px-1.5 py-0.5 text-[10px]">K</kbd></span>
                                        <span>Gulir ke bawah / atas</span>
                                        <span><kbd className="rounded border border-[var(--reader-border)] px-1.5 py-0.5 text-[10px]">F</kbd></span>
                                        <span>Masuk atau keluar mode imersif</span>
                                        <span><kbd className="rounded border border-[var(--reader-border)] px-1.5 py-0.5 text-[10px]">T</kbd></span>
                                        <span>Ganti tema baca</span>
                                        <span><kbd className="rounded border border-[var(--reader-border)] px-1.5 py-0.5 text-[10px]">S</kbd></span>
                                        <span>Buka panel pengaturan</span>
                                        <span><kbd className="rounded border border-[var(--reader-border)] px-1.5 py-0.5 text-[10px]">Esc</kbd></span>
                                        <span>Tutup panel atau keluar imersif</span>
                                    </div>
                                </div>

                                <button
                                    type="button"
                                    onClick={() => {
                                        readingAnchorRef.current = captureReadingAnchor(chapterBodyRef.current);
                                        setPrefs(DEFAULT_PREFS);
                                    }}
                                    className="mb-2 inline-flex min-h-11 w-full items-center justify-center gap-1.5 rounded-full border border-[var(--reader-border-soft)] text-xs font-medium text-[var(--reader-muted)] transition hover:bg-[var(--reader-card)] hover:text-[var(--reader-text)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--reader-accent)]"
                                >
                                    <Icon name="reset" className="h-4 w-4" />
                                    Atur ulang preferensi
                                </button>
                            </div>
                        </div>
                    </>
                )}

                {/* Chapter sheet */}
                {isChaptersOpen && (
                    <>
                        <div
                            className="fixed inset-0 z-[190] bg-black/40 backdrop-blur-[2px]"
                            onClick={() => setChaptersOpen(false)}
                            aria-hidden="true"
                        />
                        <div
                            ref={chapterSheetRef}
                            role="dialog"
                            aria-modal="true"
                            aria-labelledby="reader-sheet-title"
                            className="fixed inset-x-0 bottom-0 z-[205] flex max-h-[88dvh] flex-col overflow-hidden rounded-t-3xl border border-[var(--reader-border)] bg-[var(--reader-bg)] shadow-2xl md:inset-x-auto md:bottom-0 md:right-0 md:top-0 md:h-full md:w-[366px] md:max-h-none md:rounded-none md:border-l"
                        >
                            <div className="flex items-start gap-3 border-b border-[var(--reader-border-soft)] px-4 pb-3 pt-2.5">
                                <div className="min-w-0 flex-1">
                                    <h2 id="reader-sheet-title" className="m-0 text-[15px] font-bold">Daftar Bab</h2>
                                    <p className="m-0 mt-0.5 text-[11px] text-[var(--reader-muted)]">
                                        {novel.title} · {chapterList.length} bab
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    ref={sheetCloseRef}
                                    onClick={() => setChaptersOpen(false)}
                                    aria-label="Tutup daftar bab"
                                    className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-[var(--reader-muted)] transition hover:bg-[var(--reader-card)] hover:text-[var(--reader-text)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--reader-accent)]"
                                >
                                    <Icon name="close" className="h-5 w-5" />
                                </button>
                            </div>

                            <div className="flex-1 overflow-y-auto overscroll-contain p-3">
                                <ol className="m-0 flex list-none flex-col gap-0.5 p-0">
                                    {chapterList.map((item) => {
                                        const active = item.chapter_number === chapter.chapter_number;
                                        return (
                                            <li key={item.id}>
                                                <Link
                                                    href={chapterUrl(item.chapter_number)}
                                                    onClick={() => setChaptersOpen(false)}
                                                    aria-current={active ? 'page' : undefined}
                                                    aria-label={`Bab ${item.chapter_number}: ${item.title}`}
                                                    className={`grid min-h-12 w-full grid-cols-[25px_minmax(0,1fr)_10px] items-center gap-2.5 rounded-xl border px-2.5 py-2 text-left transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--reader-accent)] ${
                                                        active
                                                            ? 'border-[color-mix(in_srgb,var(--reader-accent)_22%,transparent)] bg-[var(--reader-accent-soft)] text-[var(--reader-accent-soft-text)]'
                                                            : 'border-transparent text-[var(--reader-muted)] hover:bg-[var(--reader-card)] hover:text-[var(--reader-text)]'
                                                    }`}
                                                >
                                                    <span className={`text-right text-[10.5px] font-semibold tabular-nums ${active ? 'text-[var(--reader-accent-ink)]' : 'opacity-70'}`}>
                                                        {String(item.chapter_number).padStart(2, '0')}
                                                    </span>
                                                    <span className="min-w-0">
                                                        <span className="block truncate text-[12.5px] font-medium leading-snug">{item.title}</span>
                                                    </span>
                                                    <span className={`h-1.5 w-1.5 rounded-full ${active ? 'bg-[var(--reader-accent-ink)]' : 'bg-transparent'}`} aria-hidden="true" />
                                                </Link>
                                            </li>
                                        );
                                    })}
                                </ol>
                            </div>

                            <div className="border-t border-[var(--reader-border-soft)] p-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
                                <button
                                    type="button"
                                    onClick={() => setChaptersOpen(false)}
                                    className="inline-flex min-h-11 w-full items-center justify-center gap-1.5 rounded-full border border-[var(--reader-border-soft)] text-xs font-medium text-[var(--reader-muted)] transition hover:bg-[var(--reader-card)] hover:text-[var(--reader-text)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--reader-accent)]"
                                >
                                    <Icon name="arrowUp" className="h-4 w-4" />
                                    Kembali ke bacaan
                                </button>
                            </div>
                        </div>
                    </>
                )}

                {/* Toast */}
                {toastMessage && (
                    <div
                        role="status"
                        aria-live="polite"
                        className="fixed bottom-[calc(5.5rem+env(safe-area-inset-bottom))] left-1/2 z-[260] flex max-w-[430px] -translate-x-1/2 items-center gap-2 rounded-xl bg-[var(--reader-text)] px-3.5 py-2.5 text-xs leading-relaxed text-[var(--reader-bg)] shadow-xl lg:bottom-6"
                    >
                        <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--reader-accent)]" aria-hidden="true" />
                        <span>{toastMessage}</span>
                    </div>
                )}
            </div>
        </>
    );
}
