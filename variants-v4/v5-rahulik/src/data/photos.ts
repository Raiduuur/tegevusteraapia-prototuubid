/**
 * Every photo the site shows. Files are optimized in assets/derived/ and
 * mapped cleanly to therapists, assistive aids, courses, home technology and founders.
 */
import founders from "../../assets/derived/founders.jpg";
import heroChild from "../../assets/derived/hero-child.jpg";
import heroSeniors from "../../assets/derived/hero-seniors.jpg";
import portraitAnu from "../../assets/derived/portrait-anu.jpg";
import portraitHelen from "../../assets/derived/portrait-helen.jpg";
import portraitJelena from "../../assets/derived/portrait-jelena.jpg";
import portraitKadri from "../../assets/derived/portrait-kadri.jpg";
import portraitKristiina from "../../assets/derived/portrait-kristiina.jpg";
import portraitLiis from "../../assets/derived/portrait-liis.jpg";
import portraitMarju from "../../assets/derived/portrait-marju.jpg";
import portraitMartin from "../../assets/derived/portrait-martin.jpg";
import portraitRiin from "../../assets/derived/portrait-riin.jpg";
import portraitTonu from "../../assets/derived/portrait-tonu.jpg";
import prodCards from "../../assets/derived/prod-cards.jpg";
import prodCup from "../../assets/derived/prod-cup.jpg";
import prodJar from "../../assets/derived/prod-jar.jpg";
import prodLaces from "../../assets/derived/prod-laces.jpg";
import prodMat from "../../assets/derived/prod-mat.jpg";
import prodPencil from "../../assets/derived/prod-pencil.jpg";
import prodSchedule from "../../assets/derived/prod-schedule.jpg";
import prodScissors from "../../assets/derived/prod-scissors.jpg";
import prodSpoon from "../../assets/derived/prod-spoon.jpg";
import prodTimer from "../../assets/derived/prod-timer.jpg";
import techAndurid from "../../assets/derived/tech-andurid.jpg";
import techHairenupp from "../../assets/derived/tech-hairenupp.jpg";
import techHero from "../../assets/derived/tech-hero.jpg";
import techMalu from "../../assets/derived/tech-malu.jpg";
import techOhutus from "../../assets/derived/tech-ohutus.jpg";
import techRavimid from "../../assets/derived/tech-ravimid.jpg";
import techSuhtlus from "../../assets/derived/tech-suhtlus.jpg";
import tileCeramic from "../../assets/derived/tile-ceramic.jpg";
import tileMug from "../../assets/derived/tile-mug.jpg";
import tilePencilsA from "../../assets/derived/tile-pencils-a.jpg";
import tilePencilsB from "../../assets/derived/tile-pencils-b.jpg";
import tileTea from "../../assets/derived/tile-tea.jpg";
import wideCeramic from "../../assets/derived/wide-ceramic.jpg";
import wideMug from "../../assets/derived/wide-mug.jpg";
import widePen from "../../assets/derived/wide-pen.jpg";
import widePencils from "../../assets/derived/wide-pencils.jpg";
import wideSeniors from "../../assets/derived/wide-seniors.jpg";
import wideToy from "../../assets/derived/wide-toy.jpg";
import wideWorkshop from "../../assets/derived/wide-workshop.jpg";
import type { Art, Course, Product } from "./catalog";
import { h } from "../ui";

export const PHOTOS = {
  founders, heroChild, heroSeniors, techHero,
  tileCeramic, tileMug, tilePencilsA, tilePencilsB, tileTea,
  wideCeramic, wideMug, widePen, widePencils, wideSeniors, wideToy, wideWorkshop,
} as const;

export const TECH_PHOTOS: Record<string, string> = {
  hairenupp: techHairenupp,
  andurid: techAndurid,
  ravimid: techRavimid,
  ohutus: techOhutus,
  malu: techMalu,
  suhtlus: techSuhtlus,
};

const PORTRAITS: Record<string, string> = {
  "kadri-tamm": portraitKadri,
  "marju-kask": portraitMarju,
  "tonu-magi": portraitTonu,
  "anu-sepp": portraitAnu,
  "jelena-ivanova": portraitJelena,
  "kristiina-lepp": portraitKristiina,
  "riin-saar": portraitRiin,
  "liis-rebane": portraitLiis,
  "helen-org": portraitHelen,
  "martin-kuusk": portraitMartin,
};

const PRODUCT_BY_ART: Record<Art, string> = {
  pencil: prodPencil,
  scissors: prodScissors,
  spoon: prodSpoon,
  jar: prodJar,
  mat: prodMat,
  lace: prodLaces,
  plan: prodSchedule,
  timer: prodTimer,
  home: prodSchedule,
  cards: prodCards,
};

/** Therapist portrait photograph (with initials fallback only for unknown custom names). */
export function portrait(person: { id: string; name: string } | undefined, size = 64): string {
  const src = person ? PORTRAITS[person.id] : undefined;
  if (src) {
    return `<img class="portrait photo" src="${src}" alt="" width="${size}" height="${Math.round(size * 1.25)}">`;
  }
  const initials = (person?.name ?? "").split(/\s+/).map((part) => part.charAt(0)).slice(0, 2).join("").toLocaleUpperCase("et");
  return `<span class="portrait mono" aria-hidden="true">${h(initials)}</span>`;
}

/** Studio product photo matching each assistive aid or printable sheet. */
export function productPhoto(product: Product): string {
  if (/tass/i.test(product.name)) return prodCup;
  return PRODUCT_BY_ART[product.art] ?? prodCards;
}

export function productMedia(product: Product): string {
  return `<img class="tile-media photo" src="${productPhoto(product)}" alt="" width="480" height="360">`;
}

/** Course photo by the first tag that has a matching picture. */
export function coursePhotoFor(course: Pick<Course, "tags" | "audience">): string {
  for (const tag of course.tags) {
    if (tag === "kirjutamine") return widePencils;
    if (tag === "sensoorne" || tag === "uleminekud") return wideToy;
    if (tag === "soomine" || tag === "riietumine" || tag === "pesemine") return course.audience === "Hooldekodud" ? wideCeramic : wideSeniors;
    if (tag === "too") return widePen;
    if (tag === "kodu" || tag === "kukkumine" || tag === "siirdumine") {
      return course.audience === "Spetsialistid" || course.audience === "Lasteaiad ja koolid" ? wideWorkshop : wideSeniors;
    }
  }
  return wideMug;
}
