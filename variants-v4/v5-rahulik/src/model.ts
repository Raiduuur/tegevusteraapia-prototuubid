import { COURSES, PRODUCTS, type Course, type Product, type TrainingAudience, CATEGORIES } from "./data/catalog";
import { PROVIDERS } from "./data/providers";
import { TASKS, UNSURE, type Task } from "./data/finder";
import { findPlace } from "./data/places";
import type { AudienceId, County, Format, Provider, ProviderKind } from "./data/types";

export const live = import.meta.env.VITE_TTK_MODE === "live";
// The demo intentionally has no contact phone. Only show a configured live number.
const configuredPhone = String(import.meta.env.VITE_TTK_PHONE ?? "");
export const helpline = live && /^\+372[\d ]{7,13}$/.test(configuredPhone) ? configuredPhone : "";
const tallinnDate = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Tallinn" });
const DEMO_ANCHOR = "2026-11-25";
const demoDayOffset = (): number => {
  const realToday = tallinnDate.format(new Date());
  const ms = Date.parse(`${realToday}T12:00Z`) - Date.parse(`${DEMO_ANCHOR}T12:00Z`);
  return Math.max(0, Math.round(ms / 86_400_000));
};
const EE_HOLIDAYS = new Set(["01-01", "02-24", "05-01", "06-23", "06-24", "08-20", "12-24", "12-25", "12-26"]);
const shiftIsoDate = (iso: string, days: number, workdayOnly = false): string => {
  if (!days && !workdayOnly) return iso;
  const d = new Date(`${iso.slice(0, 10)}T12:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  if (workdayOnly) {
    while (d.getUTCDay() === 0 || d.getUTCDay() === 6 || EE_HOLIDAYS.has(d.toISOString().slice(5, 10))) {
      d.setUTCDate(d.getUTCDate() + 1);
    }
  }
  return `${d.toISOString().slice(0, 10)}${iso.slice(10)}`;
};
const DEMO_SHIFT = live ? 0 : demoDayOffset();
export const today = () => tallinnDate.format(new Date());
export const FORMATS = { kohal: "Kohapeal", kodu: "Koduvisiit", video: "Videokõne", all: "Kõik kohtumisviisid" } as const;
export const KINDS: Record<ProviderKind, string> = { uksik: "Üksikspetsialist", praksis: "Väike praksis", kliinik: "Suur kliinik" };
export const REGIONS = {
  Harjumaa: "Tallinn ja Harjumaa", Tartumaa: "Tartu ja Tartumaa", Pärnumaa: "Pärnu ja Pärnumaa",
  "Lääne-Virumaa": "Rakvere ja Lääne-Virumaa", "Ida-Virumaa": "Narva ja Ida-Virumaa", Viljandimaa: "Viljandi ja Viljandimaa",
  Saaremaa: "Saaremaa", Hiiumaa: "Hiiumaa", Läänemaa: "Läänemaa", Raplamaa: "Raplamaa",
  Järvamaa: "Järvamaa", Jõgevamaa: "Jõgevamaa", Põlvamaa: "Põlvamaa", Valgamaa: "Valgamaa", Võrumaa: "Võrumaa",
} satisfies Record<County, string>;
export const QUICK_REGIONS = (Object.keys(REGIONS) as County[]).slice(0, 7);
export type View = "leia-abi" | "terapeudid" | "koolituskalender" | "e-pood" | "kodu-kohandamine" | "tehnoloogia" | "spetsialistile";
export const VIEWS: Record<View, string> = {
  "leia-abi": "Leia abi",
  terapeudid: "Terapeudid ja kaart",
  koolituskalender: "Koolituskalender",
  "e-pood": "E-pood",
  "kodu-kohandamine": "Kodu kohandamine",
  tehnoloogia: "Tehnoloogia abil kauem kodus",
  spetsialistile: "Spetsialistile",
};
export type Region = County | "all" | "video";
type Funding = "all" | "Tasuline" | "Tervisekassa" | "SKA";
interface Finder { step: number; audience: AudienceId | ""; task: string; format: Format | "all" | ""; region: Region; place: string; error: string }
export const newFinder = (): Finder => ({ step: 1, audience: "", task: "", format: "", region: "all", place: "", error: "" });

export interface VisitSlot {
  id: string;
  providerId: string;
  at: string;
  format: Format;
  minutes: number;
  cents: number;
  location: string;
  condition: string;
  requestOnly?: boolean;
  demoTaken?: boolean;
}
export type DirectoryProvider = Omit<Provider, "slots" | "requestOnly">;
type PublicData = { providers: DirectoryProvider[]; slots: VisitSlot[]; courses: Course[]; products: Product[]; generatedAt: string };
export interface Staff { id: string; name: string; clearance: "verified"; plan: string; provider: DirectoryProvider }
const INITIAL_COURSES = COURSES.map((course) => ({ ...course, date: shiftIsoDate(course.date, DEMO_SHIFT) }));
export const store = {
  view: "leia-abi" as View,
  finder: newFinder(),
  directory: { language: "all", region: "all" as Region, audience: "all" as AudienceId | "all", kind: "all" as ProviderKind | "all", funding: "all" as Funding, week: false, more: false },
  calendar: { month: live ? today().slice(0, 7) : (INITIAL_COURSES[0]?.date.slice(0, 7) ?? today().slice(0, 7)), audience: "Kõik" as TrainingAudience, selected: "kirjutamine" },
  shop: { category: "Terapeutide valik" as "Terapeutide valik" | (typeof CATEGORIES)[number], more: false, query: "", pdf: false },
  cart: new Map<string, number>(),
  checkout: { bank: "", delivery: "", consent: false },
  staff: undefined as Staff | undefined,
  menu: false,
  availability: (live ? "loading" : "fresh") as "loading" | "fresh" | "stale",
};

export function slotPricing(provider: DirectoryProvider, format: Format, basePrice = provider.visit.price): { cents: number; condition: string } {
  const isHomeSurcharge = format === "kodu" && provider.id === "riin-saar";
  const effectivePrice = isHomeSurcharge && basePrice === provider.visit.price ? basePrice + 15 : basePrice;
  const cents = Math.round(effectivePrice * 100);
  let condition: string;
  if (cents === 0) {
    condition = "Tasuta vastuvõtt.";
  } else if (provider.id === "riin-saar") {
    condition = isHomeSurcharge && basePrice === provider.visit.price
      ? "Saatekiri pole vajalik. Sisaldab koduvisiidi lisatasu 15 €."
      : "Saatekiri pole vajalik.";
  } else if (basePrice !== provider.visit.price) {
    condition = "Saatekiri pole vajalik.";
  } else {
    condition = provider.funding;
  }
  return { cents, condition };
}

const INITIAL_SLOTS = PROVIDERS.flatMap((provider) => provider.slots.map((slot, index): VisitSlot => {
  const format = provider.formats[index % provider.formats.length] ?? "kohal";
  const { cents, condition } = slotPricing(provider, format);
  return {
    id: slot.id, providerId: provider.id, at: shiftIsoDate(slot.at, DEMO_SHIFT, true), format, minutes: provider.visit.minutes,
    cents,
    location: format === "video" ? "Veebis" : format === "kodu" ? "Teie juures" : provider.city,
    condition,
    demoTaken: slot.id === "s-rs-4",
  };
}));
export const data: PublicData = live ? { providers: [], slots: [], courses: [], products: [], generatedAt: "" }
  : { providers: [...PROVIDERS], slots: INITIAL_SLOTS, courses: INITIAL_COURSES, products: PRODUCTS, generatedAt: "" };

const tallinnTime = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Tallinn", dateStyle: "short", timeStyle: "short" });
export function localTimeNow(): string {
  return tallinnTime.format(new Date()).replace(" ", "T");
}
export function weekEnd(): string {
  const day = new Date(`${today()}T12:00Z`);
  day.setUTCDate(day.getUTCDate() + 6);
  return day.toISOString().slice(0, 10);
}

export function courseStartIso(course: Pick<Course, "date" | "time">): string {
  const start = (course.time.split(/[–-]/)[0] ?? "00.00").trim().replace(".", ":");
  const [hPart = "00", mPart = "00"] = start.split(":");
  return `${course.date}T${hPart.padStart(2, "0")}:${mPart.padStart(2, "0")}`;
}

export function courseIsPast(course: Pick<Course, "date" | "time">): boolean {
  return courseStartIso(course) <= localTimeNow();
}

export function courseEligible(course: Course): boolean {
  return store.availability === "fresh" && course.seats > 0 && !courseIsPast(course);
}
export function slotsFor(id: string, format?: Format | "all" | "", week = false): VisitSlot[] {
  if (store.availability !== "fresh") return [];
  const now = localTimeNow();
  const end = week ? weekEnd() : undefined;
  return data.slots.filter((slot) => slot.providerId === id && slot.at >= now &&
    (!end || slot.at.slice(0, 10) <= end) && (!format || format === "all" || slot.format === format))
    .sort((a, b) => a.at.localeCompare(b.at));
}

export function providerCovers(provider: DirectoryProvider, region: Region, format?: Format | "all" | ""): boolean {
  if (region === "video") return provider.formats.includes("video");
  if (format && format !== "all" && !provider.formats.includes(format)) return false;
  if (region === "all" || format === "video") return true;
  if (format === "kodu") return provider.homeCounties.includes(region);
  if (format === "kohal") return provider.county === region;
  return (provider.formats.includes("kohal") && provider.county === region) || provider.homeCounties.includes(region);
}

export function regionSlots(provider: DirectoryProvider, region: Region, week = false): VisitSlot[] {
  return slotsFor(provider.id, region === "video" ? "video" : "all", week).filter((slot) =>
    region === "all" || region === "video" || providerCovers(provider, region, slot.format) && slot.format !== "video");
}

export function directoryProviders(region = store.directory.region, filters = store.directory): DirectoryProvider[] {
  const { audience, kind, funding, week, language } = filters;
  return data.providers.filter((provider) =>
    providerCovers(provider, region)
    && (audience === "all" || provider.audiences.includes(audience))
    && (language === "all" || provider.languages.includes(language))
    && (kind === "all" || provider.kind === kind)
    && (funding === "all" || funding === "Tasuline" && provider.visit.price > 0 || funding !== "Tasuline" && provider.funding.includes(funding))
    && (!week || regionSlots(provider, region, true).length > 0));
}

function finderVisitFilters() {
  const { format, region, place: input, task } = store.finder;
  const place = format === "video" ? undefined : findPlace(input);
  return { format, region: format === "video" ? "all" as const : place?.county ?? region, place,
    videoOk: TASKS.find(({ id }) => id === task)?.videoOk ?? true };
}

function finderModeMatches(p: DirectoryProvider, mode: Format, filters: ReturnType<typeof finderVisitFilters>): boolean {
  const { format, region, place, videoOk } = filters;
  if (format !== "all" && format !== mode) return false;
  if (mode === "video") return videoOk && region === "all";
  if (place && mode === "kohal") {
    const name = place.name.toLocaleLowerCase("et");
    const city = p.city.toLocaleLowerCase("et");
    if (name !== city && name !== `${city} linn` && p.municipality?.toLocaleLowerCase("et") !== name) return false;
  }
  return providerCovers(p, region, mode);
}

export function finderMatches(): { task: Task | typeof UNSURE; providers: DirectoryProvider[]; courses: Course[] } {
  const { audience, task: chosen } = store.finder;
  const { format, region, place } = finderVisitFilters();
  const task = TASKS.find(({ id }) => id === chosen) ?? UNSURE;
  const primaryTag = "tags" in task ? task.tags[0] : undefined;
  const filters = finderVisitFilters();
  const rank = (provider: DirectoryProvider) => selectedFinderSlots(provider)[0]?.at ?? "9999";
  const providers = data.providers.filter((provider) =>
    (!audience || provider.audiences.includes(audience))
    && (primaryTag ? provider.tags.includes(primaryTag) : provider.firstConversation)
    && provider.formats.some((mode) => finderModeMatches(provider, mode, filters)))
    .sort((a, b) => rank(a).localeCompare(rank(b)) || a.name.localeCompare(b.name, "et"));
  const courses = data.courses.filter((course) => courseEligible(course)
    && audience && course.eligible.includes(audience) && (!primaryTag || course.tags.includes(primaryTag))
    && (region === "all" || !course.county || region === course.county)
    && (!place || !course.county || course.place.toLocaleLowerCase("et").startsWith(place.name.toLocaleLowerCase("et")))
    && (format !== "video" || !course.county)).sort((a, b) => a.date.localeCompare(b.date));
  return { task, providers, courses };
}

export function selectedFinderSlots(provider: DirectoryProvider): VisitSlot[] {
  const filters = finderVisitFilters();
  return slotsFor(provider.id, filters.format).filter((slot) => finderModeMatches(provider, slot.format, filters));
}

export function finderRegionLabel(): string {
  const { region, place } = finderVisitFilters();
  return place?.name ?? (region === "video" ? "Veebikohtumised" : region === "all" ? "Kogu Eesti" : REGIONS[region]);
}

/** Opens the directory with a single, clean region filter (used by overview town chips). */
export function presetDirectory(region: Region): void {
  store.directory = { language: "all", region, audience: "all", kind: "all", funding: "all", week: false, more: false };
}

/** Opens the training calendar on the exact month and course, keeping a compatible audience filter. */
export function presetCalendar(course: Course): void {
  const keepAudience = store.calendar.audience === course.audience ? store.calendar.audience : "Kõik";
  store.calendar = { month: course.date.slice(0, 7), audience: keepAudience, selected: course.id };
}

export function upcomingCourses(): Course[] {
  return data.courses.filter((course) => courseEligible(course))
    .sort((a, b) => a.date.localeCompare(b.date) || a.time.localeCompare(b.time));
}

/** Verified therapists ordered by their earliest open slot, filtered by the finder's „Kohtumisviis“ and place. */
export function nextOpenProviders(limit = 3): { person: DirectoryProvider; slots: VisitSlot[] }[] {
  return data.providers.map((person) => ({ person, slots: selectedFinderSlots(person) }))
    .filter(({ slots }) => slots.length > 0)
    .sort((a, b) => a.slots[0]!.at.localeCompare(b.slots[0]!.at) || a.person.name.localeCompare(b.person.name, "et"))
    .slice(0, limit);
}

export const productById = (id: string) => data.products.find((product) => product.id === id);
export const courseById = (id: string) => data.courses.find((course) => course.id === id);
export const providerById = (id: string) => data.providers.find((provider) => provider.id === id);
export const cartCount = () => [...store.cart.values()].reduce((sum, count) => sum + count, 0);

export function moveMonth(month: string, amount: number): string {
  const date = new Date(`${month}-01T12:00Z`);
  date.setUTCMonth(date.getUTCMonth() + amount);
  return date.toISOString().slice(0, 7);
}

export function safelyNavigate(url: string, allowedHosts: string[]): void {
  const target = new URL(url, location.origin);
  if (target.origin !== location.origin && (target.protocol !== "https:" || !allowedHosts.includes(target.hostname))) {
    throw new Error("Teenuse aadressi ei saanud kinnitada.");
  }
  location.assign(target);
}

export class ServiceError extends Error {
  constructor(readonly status: number) {
    super("Teenusega ei õnnestunud ühendust saada. Proovige uuesti.");
  }
}

export async function request<T>(path: string, payload?: object): Promise<T> {
  if (!live || !location.protocol.startsWith("http")) throw new ServiceError(503);
  const response = await fetch(`/api/ttk/${path}`, {
    method: payload ? "POST" : "GET", body: payload ? JSON.stringify(payload) : undefined,
    headers: payload ? { "Content-Type": "application/json", Accept: "application/json" } : { Accept: "application/json" },
    credentials: "same-origin", referrerPolicy: "no-referrer", redirect: "error", cache: "no-store",
    signal: AbortSignal.timeout(15_000),
  });
  if (!response.ok) throw new ServiceError(response.status);
  return response.json() as Promise<T>;
}

const reservedSlots = new Set<string>();
export function reserveLocally(id: string): void {
  reservedSlots.add(id);
  data.slots = data.slots.filter((slot) => slot.id !== id);
}
export function releaseLocally(id: string): void {
  reservedSlots.delete(id);
}

export async function refreshPublicData(): Promise<void> {
  try {
    const snapshot = await request<PublicData>("public");
    const age = Date.now() - Date.parse(snapshot.generatedAt);
    if (!Number.isFinite(age) || age < -60_000 || age > 5 * 60_000 ||
        ![snapshot.providers, snapshot.slots, snapshot.courses, snapshot.products].every(Array.isArray)) throw new ServiceError(503);
    if (data.generatedAt && Date.parse(data.generatedAt) > Date.parse(snapshot.generatedAt)) return;
    Object.assign(data, { ...snapshot, slots: snapshot.slots.filter((slot) => !reservedSlots.has(slot.id)) });
    store.availability = "fresh";
  } catch {
    store.availability = "stale";
  }
}
