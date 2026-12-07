// Visito's own legal details for the main page and the legal pages (Flitt asks for
// them before real card payments). Levan published name, email and phone on
// 2026-12-04, the ID code (terms only, not the footer) and address on 2026-12-05;
// an empty value is simply not shown.
type Localized = { ka: string; en: string; ru: string };

export const COMPANY: {
  legalName: Localized;
  address: Localized;
  phone: string;
  email: string;
  /** Facebook Messenger chat for the front page "ask us" button (designer brief 2026-12-06) */
  messenger: string;
} = {
  legalName: { ka: "ი/მ ლევან მედოშვილი", en: "I/E Levan Medoshvili", ru: "ИП Леван Медошвили" },
  address: {
    ka: "თბილისი, სოფიკო ჭიაურელის ქ. №9",
    en: "9 Sopiko Chiaureli St, Tbilisi",
    ru: "Тбилиси, ул. Софико Чиаурели, 9",
  },
  phone: "+995 591 31 43 16",
  email: "info@visito.ge",
  messenger: "https://m.me/61596938326125",
};

const pick = (v: Localized, locale: string) =>
  v[(["ka", "en", "ru"].includes(locale) ? locale : "ka") as keyof Localized];

export const legalName = (locale: string) => pick(COMPANY.legalName, locale);
export const legalAddress = (locale: string) => pick(COMPANY.address, locale);
