// Visito's own legal details for the main page and the legal pages (Flitt asks for
// them before real card payments). Levan published name, email and phone on
// 2026-12-04; an empty value is simply not shown.
type Localized = { ka: string; en: string; ru: string };

export const COMPANY: {
  legalName: Localized;
  idCode: string;
  address: string;
  phone: string;
  email: string;
} = {
  legalName: { ka: "ი/მ ლევან მედოშვილი", en: "I/E Levan Medoshvili", ru: "ИП Леван Медошвили" },
  idCode: "", // identification code (not yet decided)
  address: "", // legal address (not yet decided)
  phone: "+995 591 31 43 16",
  email: "info@visito.ge",
};

export const legalName = (locale: string) =>
  COMPANY.legalName[(["ka", "en", "ru"].includes(locale) ? locale : "ka") as keyof Localized];
