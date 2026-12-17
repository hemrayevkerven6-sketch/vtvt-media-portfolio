export const SITE = {
  url: 'https://kervenbasmacy.pages.dev',
  name: 'Kerven Hemrayev',
  description:
    'Engineering student documenting what he learns, builds and figures out.',
} as const;

export type Lang = 'en' | 'ro';

export const OG_LOCALE: Record<Lang, string> = {
  en: 'en_GB',
  ro: 'ro_RO',
};

export interface NavItem {
  key: string;
  label: string;
  /** Path without the language prefix, e.g. "/about/". */
  path: string;
}

export const NAV: Record<Lang, NavItem[]> = {
  en: [
    { key: 'home', label: 'Home', path: '/' },
    { key: 'about', label: 'About', path: '/about/' },
    { key: 'experience', label: 'Experience', path: '/experience/' },
    { key: 'projects', label: 'Projects', path: '/projects/' },
    { key: 'skills', label: 'Skills', path: '/skills/' },
    { key: 'journal', label: 'Journal', path: '/blog/' },
    { key: 'contact', label: 'Contact', path: '/contact/' },
  ],
  ro: [
    { key: 'home', label: 'Acasă', path: '/ro/' },
    { key: 'about', label: 'Despre', path: '/ro/despre/' },
    { key: 'experience', label: 'Experiență', path: '/ro/experienta/' },
    { key: 'projects', label: 'Proiecte', path: '/ro/proiecte/' },
    { key: 'skills', label: 'Competențe', path: '/ro/competente/' },
    { key: 'journal', label: 'Jurnal', path: '/ro/blog/' },
    { key: 'contact', label: 'Contact', path: '/ro/contact/' },
  ],
};

/**
 * English path → Romanian path. Used for the language switcher and hreflang.
 * Keep in sync when adding routes.
 */
export const ROUTES: Array<{ en: string; ro: string }> = [
  { en: '/', ro: '/ro/' },
  { en: '/about/', ro: '/ro/despre/' },
  { en: '/experience/', ro: '/ro/experienta/' },
  { en: '/projects/', ro: '/ro/proiecte/' },
  { en: '/skills/', ro: '/ro/competente/' },
  { en: '/contact/', ro: '/ro/contact/' },
  { en: '/blog/', ro: '/ro/blog/' },
];

/** Returns the equivalent path in the other language, falling back to its home page. */
export function counterpart(path: string, lang: Lang): string {
  const target: Lang = lang === 'en' ? 'ro' : 'en';
  const match = ROUTES.find((r) => r[lang] === path);
  if (match) return match[target];
  return target === 'ro' ? '/ro/' : '/';
}

export interface FooterStrings {
  tagline: string;
  location: string;
  explore: string;
  elsewhere: string;
  rights: string;
  built: string;
}

export const FOOTER: Record<Lang, FooterStrings> = {
  en: {
    tagline:
      'I am an automation engineering student documenting what I learn, build and figure out.',
    location: 'Ploiești, Romania',
    explore: 'Explore',
    elsewhere: 'Elsewhere',
    rights: '© 2026 Kerven Hemrayev. All rights reserved.',
    built: 'I built this site with Astro, Tailwind CSS and a lot of curiosity.',
  },
  ro: {
    tagline:
      'Sunt student inginer în automatică și documentez ce învăț, construiesc și descopăr.',
    location: 'Ploiești, România',
    explore: 'Explorează',
    elsewhere: 'În altă parte',
    rights: '© 2026 Kerven Hemrayev. Toate drepturile rezervate.',
    built: 'Am construit acest site cu Astro, Tailwind CSS și multă curiozitate.',
  },
};

export const SOCIALS = {
  instagram: 'https://www.instagram.com/kervenhemraev/',
  whatsapp: 'https://wa.me/40735425498',
  email: 'hemrayevkerven5@gmail.com',
} as const;

export const RSS_TITLES: Record<Lang, string> = {
  en: 'Kerven Hemrayev — English',
  ro: 'Kerven Hemrayev — Română',
};
