export interface LogoVariant {
  id: string;
  name: string;
  subtitle: string;
  idea: string;
  svgInner: string;
  compact?: boolean;
}

export const LOGOS: readonly LogoVariant[] = [
  {
    id: "1",
    name: "01 · Sillus ja tugi",
    subtitle: "Vaikne T-kaar",
    idea: "Ülemine joon on ukse sillus ja jalg kaardub pehmelt sooja punkti alla — tugi hoiab, aga ei suru.",
    svgInner: `<path vector-effect="non-scaling-stroke" d="M3 4.75h18M12 4.75v7.75a6.75 6.75 0 0 0 6.75 6.75H21"/><circle class="brand-dot" cx="17.75" cy="12.5" r="2" stroke="none"/>`,
  },
  {
    id: "2",
    name: "02 · Kaks kaart",
    subtitle: "Terapeut ja inimene",
    idea: "Kaks avatud vastakuti kaart loovad turvalise ruumi ümber keskse punkti — koostöö ja usaldus.",
    svgInner: `<path vector-effect="non-scaling-stroke" d="M9.5 4.5a7.5 7.5 0 0 0 0 15M14.5 19.5a7.5 7.5 0 0 0 0-15"/><circle class="brand-dot" cx="12" cy="12" r="2.1" stroke="none"/>`,
  },
  {
    id: "3",
    name: "03 · Avatud ring",
    subtitle: "Igapäevaring",
    idea: "Peaaegu täisring, mille avatud nurgas on soe punkt — päevarütm, järjepidevus ja iseseisvus.",
    svgInner: `<path vector-effect="non-scaling-stroke" d="M19.5 12a7.5 7.5 0 1 1-7.5-7.5"/><circle class="brand-dot" cx="17.6" cy="6.4" r="2.2" stroke="none"/>`,
  },
  {
    id: "4",
    name: "04 · Sammhaaval",
    subtitle: "Kaks tõusvat sammu",
    idea: "Lihtne geomeetriline astmestik, mis viib rahulikult ülespoole — väikesed sammud annavad tulemuse.",
    svgInner: `<path vector-effect="non-scaling-stroke" d="M3.5 18.5h6.5V13h6.5V7.5"/><circle class="brand-dot" cx="19.5" cy="7.5" r="2.1" stroke="none"/>`,
  },
  {
    id: "5",
    name: "05 · Monogramm TK",
    subtitle: "Arhitektuurne TK",
    idea: "Ühise tüvega puhas T ja K siduv joon — eksimatult Tegevusteraapia Keskus, ilma kasti ja mürata.",
    svgInner: `<path vector-effect="non-scaling-stroke" d="M3.5 5.5h11M9 5.5v13.5M12 12l6.5-6.5M12 12l6.5 7"/><circle class="brand-dot" cx="19.5" cy="5.5" r="1.9" stroke="none"/>`,
  },
  {
    id: "6",
    name: "06 · Tasakaal",
    subtitle: "Kaalupunkt ja tugi",
    idea: "Horisontaalne tasakaalujoon pehme aluskaare kohal — stabiilsus, kindel jalgealune ja rahu.",
    svgInner: `<path vector-effect="non-scaling-stroke" d="M3.5 11.75h17M6.25 14.5a5.75 5.75 0 0 0 11.5 0"/><circle class="brand-dot" cx="12" cy="6.75" r="2.2" stroke="none"/>`,
  },
  {
    id: "7",
    name: "07 · Kodukatus",
    subtitle: "Kauem oma kodus",
    idea: "Ülilihtne avatud katusejoon ja põrandajoon ümber sooja keskme — koduvisiit ja turvaline kodu.",
    svgInner: `<path vector-effect="non-scaling-stroke" d="M3 13 12 5l9 8M6.5 18.5h11"/><circle class="brand-dot" cx="12" cy="13.25" r="2.1" stroke="none"/>`,
  },
  {
    id: "8",
    name: "08 · Lõim",
    subtitle: "Tegevuse rütm",
    idea: "Kaks pehmelt põimuvat joont — peenmotoorika, käeline tegevus ja sujuv liikumine.",
    svgInner: `<path vector-effect="non-scaling-stroke" d="M3.5 15.5c3-7.5 6.5-7.5 8.5-3.5s5.5 4 8.5-3.5M3.5 8.5c3 7.5 6.5 7.5 8.5 3.5"/><circle class="brand-dot" cx="19.5" cy="15.5" r="2" stroke="none"/>`,
  },
  {
    id: "9",
    name: "09 · Elukaar",
    subtitle: "Laps · Täiskasvanu · Eakas",
    idea: "Kolm rahulikult tõusvat sammast — tegevusteraapia igas vanuses, lapsepõlvest kõrge eani.",
    svgInner: `<path vector-effect="non-scaling-stroke" d="M5.5 19.5v-6M12 19.5V10M18.5 19.5V7"/><circle class="brand-dot" cx="18.5" cy="4.25" r="2" stroke="none"/>`,
  },
  {
    id: "10",
    name: "10 · Puhas punkt",
    subtitle: "Ainult sõnamärk + punkt",
    idea: "Null sümbolimüra — ainult üks vaikne soe punkt kondise kirja ees nagu põhjamaisel arhitektuuribürool.",
    svgInner: `<circle class="brand-dot" cx="10" cy="12" r="4" stroke="none"/>`,
    compact: true,
  },
];

export const VALID_LOGOS = new Set(LOGOS.map((l) => l.id));

export function logoById(id?: string | null): LogoVariant {
  return LOGOS.find((item) => item.id === id) ?? LOGOS[0]!;
}

export function wordmarkHtml(id?: string | null): string {
  const logo = logoById(id);
  const cls = logo.compact ? "brand-mark is-compact" : "brand-mark";
  return `<svg class="${cls}" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.75" aria-hidden="true" focusable="false">${logo.svgInner}</svg><span class="brand-name"><span>Tegevusteraapia</span> <span>Keskus</span></span>`;
}
