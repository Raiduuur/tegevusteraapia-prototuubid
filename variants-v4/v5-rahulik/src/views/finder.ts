import type { Course, Product } from "../data/catalog";
import { AUDIENCES, NEEDS_FITTING, SKA_AIDS_URL, TASKS, tasksFor, TOOL_TRY_NOTE, UNSURE } from "../data/finder";
import { PHOTOS, portrait, productMedia } from "../data/photos";
import { findPlace, suggestPlaces } from "../data/places";
import type { AudienceId } from "../data/types";
import {
  data, finderMatches, helpline, live, localTimeNow, newFinder, nextOpenProviders, providerCovers, selectedFinderSlots,
  store, upcomingCourses, type DirectoryProvider, type Region, type VisitSlot,
} from "../model";
import { btn, call, euro, fullDate, h, nav } from "../ui";
import { sheetLinks } from "./conversation";
import { credentialsButton, estoniaMapSvg, slotButton } from "./directory";

const MODES = [["all", "Kõik"], ["kohal", "Kohapeal"], ["kodu", "Koduvisiit"], ["video", "Videokõne"]] as const;
const TOWNS: readonly (readonly [string, Region])[] = [
  ["Tallinn", "Harjumaa"], ["Tartu", "Tartumaa"], ["Narva", "Ida-Virumaa"], ["Pärnu", "Pärnumaa"],
  ["Viljandi", "Viljandimaa"], ["Rakvere", "Lääne-Virumaa"], ["Kuressaare", "Saaremaa"],
];
/** One common situation per audience, shown until the visitor says who needs help. */
const STARTER_TASKS = ["laps-pliiats", "ise-pesemine", "eakas-vannituba", "hooldaja-vahend", "asutus-koolitus"];
const STARTER_HINT = "Need on sagedased mured. Kõik valikud näete, kui valite, kellele abi otsite.";
/** Preferred tile first, then any featured product from the same category. */
const HOME_AIDS = [
  ["jame-pliiats", "Käed ja kirjutamine"],
  ["libisemiskindel-lauamatt", "Söömine ja riietumine"],
  ["piltidega-paevakava", "Päevakava ja rahu"],
] as const;
const MONTHS = ["jaan", "veebr", "märts", "apr", "mai", "juuni", "juuli", "aug", "sept", "okt", "nov", "dets"];

const plural = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`;
/** The place field only matters when someone travels: to the therapist or to the visitor. */
const hasPlace = (format: string) => format === "kohal" || format === "kodu";
const audienceLabel = (id: AudienceId | "") => AUDIENCES.find((audience) => audience.id === id)?.label ?? "";

function span(values: number[], unit: string): string {
  const low = Math.min(...values);
  const high = Math.max(...values);
  return low === high ? `${low}${unit}` : `${low}–${high}${unit}`;
}

function centsSpan(values: number[]): string {
  const low = Math.min(...values);
  const high = Math.max(...values);
  return low === high ? euro(low) : `${euro(low).replace(/\s*€$/, "")}–${euro(high)}`;
}

/* ---------- Hero ---------- */

function heroView(): string {
  return `<div class="wrap hero">
    <header class="hero-copy">
      <h1 id="page-title" tabindex="-1">Parema igapäevaelu nimel – igas vanuses, igas eluetapis.</h1>
      <p class="lead">Tegevusteraapia, nõustamine ja praktilised lahendused lastele, täiskasvanutele, lähedastele ning toetavatele spetsialistidele ja asutustele.</p>
      <p>Tegevusteraapia aitab inimestel igas vanuses võimalikult iseseisvalt toime tulla ja osaleda neile olulistes igapäevastes tegevustes, arendades oskusi ning kohandades tegevusi ja keskkonda.</p>
      <p>Tegevusterapeut on tervishoiu tippspetsialist, kes pakub teaduspõhiseid lahendusi nii abivajajatele, lapsevanematele, omastehooldajatele kui ka haridus- ja hooldusasutustele.</p>
      <div class="hero-links">
        <button type="button" class="button primary" data-finder-start>Leia sobiv abi</button>
        ${btn("Ma ei tea, kust alustada", "conversation", "", "text-button")}
        <button type="button" class="text-button" data-finder-jump>Vabad ajad</button>
      </div>
    </header>
    <div class="hero-photos">
      <figure><img class="photo" src="${PHOTOS.heroChild}" alt="Väike tüdruk naerab, nägu ja särk värviplekke täis" width="640" height="800">
        <figcaption><button type="button" class="text-button" data-finder-audience="laps">Otsin abi lapsele</button></figcaption></figure>
      <figure><img class="photo" src="${PHOTOS.heroSeniors}" alt="Eakad vaatavad teelaua ääres koos fotoalbumit" width="540" height="675">
        <figcaption><button type="button" class="text-button" data-finder-audience="eakas">Otsin abi eakale lähedasele</button></figcaption></figure>
    </div>
  </div>`;
}

/* ---------- Finder controls ---------- */

function choice(name: string, value: string, label: string, active: string): string {
  return `<label class="wizard-choice">
    <input type="radio" name="${name}" value="${h(value)}"${value === active ? " checked" : ""}>
    <span>${h(label)}</span>
  </label>`;
}

function taskChoices(audience: AudienceId | "", active: string): string {
  const tasks = audience ? tasksFor(audience) : TASKS.filter(({ id }) => STARTER_TASKS.includes(id));
  return [...tasks, UNSURE].map(({ id, label }) => choice("task", id, label, active)).join("");
}

function audienceHint(id: AudienceId | ""): string {
  const hint = AUDIENCES.find((audience) => audience.id === id)?.hint;
  return hint ? `${hint}.` : STARTER_HINT;
}

function wizardView(): string {
  const { audience, task } = store.finder;
  return `<section class="wizard" aria-labelledby="wizard-title">
    <fieldset class="wizard-question wizard-first">
      <legend id="wizard-title" tabindex="-1">Kellele abi otsite?</legend>
      <div class="wizard-audiences">${AUDIENCES.map(({ id, label }) => choice("audience", id, label, audience)).join("")}</div>
    </fieldset>
    <fieldset class="wizard-question" aria-describedby="wizard-audience-hint">
      <legend>Milline igapäevane tegevus valmistab raskusi?</legend>
      <div class="wizard-tasks" data-wizard-tasks>${taskChoices(audience, task)}</div>
      <p class="wizard-hint-inline" id="wizard-audience-hint">${h(audienceHint(audience))}</p>
    </fieldset>
    <div class="wizard-foot">
      <p class="wizard-privacy">Valikud jäävad ainult teie brauserisse. Neid ei salvestata ega saadeta kuhugi.</p>
      <button type="button" class="text-button wizard-reset" data-action="finder-reset" hidden>Alusta uuesti</button>
    </div>
    <button type="button" class="button primary full wizard-jump" data-finder-jump hidden></button>
  </section>`;
}

function filterView(): string {
  const { format, place } = store.finder;
  return `<fieldset class="match-filter">
    <legend>Kohtumisviis</legend>
    <div class="wizard-modes">${MODES.map(([id, label]) => choice("format", id, label, format)).join("")}</div>
    <p class="wizard-hint-inline format-note" id="format-note" hidden>See tegevus vajab kohtumist kohapeal või kodus. Videokõnet selleks valida ei saa.</p>
    <div class="wizard-region"${hasPlace(format) ? "" : " hidden"}>
      <label for="wizard-place">Linn või vald</label>
      <input type="search" id="wizard-place" value="${h(place)}" list="wizard-places" autocomplete="off"
        placeholder="Näiteks Tartu" maxlength="80" aria-describedby="wizard-place-hint">
      <datalist id="wizard-places"></datalist>
      <p class="wizard-hint-inline" id="wizard-place-hint" hidden>Valige loendist linn või vald. Seni näete vasteid üle Eesti.</p>
    </div>
  </fieldset>`;
}

/* ---------- Results ---------- */

function disclosure(): string {
  return live
    ? "Kinnitatud tegevusterapeudid. Iga aja juures on kohtumise hind."
    : 'Näidisajad ja -hinnad. Siin saate broneerimist proovida.';
}

function availabilityNotice(): string {
  if (store.availability === "loading") return `<p class="soft-message">Laadime vabu aegu.</p>`;
  if (store.availability === "stale") {
    return `<div class="soft-message"><p>Vabu aegu ei õnnestunud laadida.</p>${btn("Proovi uuesti", "retry-public", "", "text-button")}</div>`;
  }
  return "";
}

function emptyMessage(what: string): string {
  const { format, place } = store.finder;
  const town = hasPlace(format) ? findPlace(place) : undefined;
  if (town) return `Valitud piirkond on ${town.name}. Siin ${what} praegu ei ole.`;
  if (format !== "all") return `Selle kohtumisviisiga ${what} praegu ei leidu. Valige teine kohtumisviis.`;
  return `Selle valikuga ${what} praegu ei leidu.`;
}

function emptyResult(what: string): string {
  const { format, place } = store.finder;
  return `<div class="result-empty">
    <p>${h(emptyMessage(what))}</p>
    ${findPlace(place) ? btn("Otsi kogu Eestist", "finder-widen", "place", "text-button") : ""}
    ${format !== "all" ? btn("Näita kõiki kohtumisviise", "finder-widen", "format", "text-button") : ""}
    ${btn("Kust veel abi küsida?", "conversation", "", "text-button")}
  </div>`;
}

/** The headline price covers exactly the times this visitor can pick; each button repeats its own price. */
function visitPrice(person: DirectoryProvider, slots: VisitSlot[]): string {
  const cents = slots.length ? slots.map((slot) => slot.cents) : [person.visit.price * 100];
  const minutes = slots.length ? slots.map((slot) => slot.minutes) : [person.visit.minutes];
  return `<p class="visit-price num">${centsSpan(cents)}<small>${span(minutes, " min")}</small></p>`;
}

function personOrg(person: DirectoryProvider): string {
  const org = person.org.startsWith(person.name) ? person.org.slice(person.name.length).trim() : person.org;
  return org ? `${person.city} · ${org}` : person.city;
}

function personRow(person: DirectoryProvider, slots: VisitSlot[], kind: "next-person" | "provider-card"): string {
  const matched = kind === "provider-card";
  const name = matched ? `<h4>${h(person.name)}</h4>` : `<h3>${h(person.name)}</h3>`;
  const noSlots = store.availability === "fresh"
    ? `<p>Veebis vabu aegu ei ole.</p>${person.contact?.phone ? btn("Vaata terapeudi kontakte", "provider-contact", person.id, "text-button") : ""}`
    : "";
  return `<article class="person-row ${kind}">
    ${portrait(person)}
    <div class="person-info">${name}<p>${h(personOrg(person))}</p>${matched ? credentialsButton(person) : ""}</div>
    ${visitPrice(person, slots)}
    <div class="person-slots">${slots.length
      ? `<div class="slot-list">${slots.slice(0, 3).map((slot) => slotButton(person, slot)).join("")}</div>${slots.length > 3 ? btn("Vaata teisi aegu", "provider-slots", person.id, "text-button") : ""}`
      : noSlots}</div>
  </article>`;
}

function coursesResult(courses: Course[], institution: boolean): string {
  return `<section class="result-group">
    <div class="wizard-result-title"><h3>${institution ? "Koolitused ja nõu teie asutusele" : "Sobiv koolitus"}</h3>${nav("koolituskalender", "Kõik koolitused")}</div>
    ${courses.length ? courses.slice(0, institution ? 3 : 1).map((course) => `<article class="result-course">
        <div><h4>${h(course.title)}</h4><p><span class="num">${fullDate(course.date)}</span> · ${h(course.place)} · <span class="num">${course.cents ? euro(course.cents) : "Tasuta"}</span> · ${plural(course.seats, "vaba koht", "vaba kohta")}</p></div>
        ${btn("Vaata koolitust", "open-course", course.id, "button secondary small")}
      </article>`).join("")
      : `<p class="result-empty">Praegu ei ole siin sobivat koolitust. ${btn("Küsi koolituse kohta", "training-inquiry", "", "text-button")}</p>`}
  </section>`;
}

function toolsResult(tools: readonly string[]): string {
  return `<section class="result-group result-tools">
    <div class="wizard-result-title"><h3>Näiteid vahenditest</h3>${nav("e-pood", "Ava e-pood")}</div>
    <div class="wizard-tools">
      ${tools.map((name) => {
        const fitting = NEEDS_FITTING.has(name);
        const product = fitting ? undefined : data.products.find((item) => item.name === name);
        return `<div class="result-tool"><h4>${h(name)}</h4>
          ${fitting ? "<p>Küsige terapeudilt sobivuse ja paigalduse kohta.</p>" : ""}
          ${product ? `<p>${h(product.reason)}</p><div class="tool-actions">
            <span class="num tool-price">${euro(product.cents)}</span>
            ${btn("Vaata e-poes", "open-product", product.id, "text-button")}
            ${btn("Lisa ostukorvi", "add-product", product.id, "text-button")}
          </div>` : ""}
        </div>`;
      }).join("")}
    </div>
    <p class="tool-note">${h(TOOL_TRY_NOTE)} <a class="text-link" href="${SKA_AIDS_URL}" target="_blank" rel="noreferrer">Kuidas saada vahendit soodsamalt?</a></p>
  </section>`;
}

/** The sample number is plain text; only a configured live number may be dialled. */
function unsureAdvice(): string {
  if (!helpline) return "";
  return live ? `<p class="result-empty">Kui soovite enne nõu, ${call("helistage meile")}.</p>` : "";
}

function unresolvedPlaceNotice(): string {
  const { format, place } = store.finder;
  if (!hasPlace(format) || !place.trim() || findPlace(place)) return "";
  return `<p class="soft-message" role="status">Näitan praegu aegu üle Eesti. Valige linn või vald loendist.</p>`;
}

interface Preview { content: string; status: string }

function matchedPreview(): Preview {
  const { task, providers, courses } = finderMatches();
  const institution = store.finder.audience === "asutus";
  const shown = providers.slice(0, 3);
  const notice = availabilityNotice();
  const placeFallback = unresolvedPlaceNotice();
  const count = shown.length
    ? `Kuvatud ${shown.length} ${shown.length === 1 ? "sobiv tegevusterapeut" : "sobivat tegevusterapeuti"}.`
    : emptyMessage("terapeuti");
  return {
    content: `<div class="panel match-panel">
      <div class="result-intro">
        <h2 id="wizard-preview-title" tabindex="-1">${task.id === UNSURE.id ? "Alustame ühest vestlusest" : "Teie valikule sobiv abi"}</h2>
        <p>${h(task.result)}</p>
        <div class="worksheet-links">
          ${btn(task.id === UNSURE.id ? "Kelle poole pöörduda ja mida öelda?" : "Valmistu vestluseks", "conversation", "", "text-button")}
          ${task.id === "eakas-haiglast" ? btn("Esimese õhtu plaan", "conversation", "koju", "text-button") : ""}
          ${task.id === "hooldaja-koormus" ? btn("Hooldaja varuplaan", "conversation", "asendaja", "text-button") : ""}
        </div>
      </div>
      ${placeFallback}
      ${institution ? coursesResult(courses, true) : ""}
      <section class="result-group">
        <div class="wizard-result-title"><h3>Sobivad tegevusterapeudid</h3>${nav("terapeudid", "Vaata kaarti")}</div>
        ${shown.length ? `<p class="caption">${disclosure()}</p>` : ""}
        ${notice}
        ${shown.length ? `<div class="next-list">${shown.map((person) => personRow(person, selectedFinderSlots(person), "provider-card")).join("")}</div>`
          : notice ? "" : emptyResult("terapeuti")}
        ${task.id === UNSURE.id ? unsureAdvice() : ""}
      </section>
      ${task.tools.length && task.id !== UNSURE.id ? toolsResult(task.tools) : ""}
      ${!institution && task.id !== UNSURE.id && courses.length ? coursesResult(courses, false) : ""}
    </div>`,
    status: notice && !shown.length ? "" : `${task.result} ${count}`,
  };
}

function nextPreview(): Preview {
  const { audience, format, place } = store.finder;
  // Ranking comes from the model; the audience answer narrows it before any task is picked.
  const next = nextOpenProviders(data.providers.length)
    .filter(({ person }) => !audience || person.audiences.includes(audience))
    .slice(0, 3);
  const total = data.providers.length;
  const notice = availabilityNotice();
  const placeFallback = unresolvedPlaceNotice();
  const list = next.length
    ? `<div class="next-list">${next.map(({ person, slots }) => personRow(person, slots, "next-person")).join("")}</div>`
    : emptyResult("vabu aegu");
  const intro = audience
    ? `<p>Teie valik: ${h(audienceLabel(audience))}. Valige ka toiming ja näitame täpsemalt sobivat abi.</p>`
    : "";
  const chosen = audience || format !== "all" || place.trim();
  return {
    content: `<section class="panel next-card" aria-labelledby="wizard-preview-title">
    <div class="card-head">
      <h2 id="wizard-preview-title" tabindex="-1">Lähimad vabad ajad</h2>
      ${intro}
      <p>${disclosure()}</p>
    </div>
    ${placeFallback}
    ${notice || list}
    <div class="card-foot">
      ${btn(total ? `Kõik ${plural(total, "terapeut", "terapeuti")} kaardil` : "Ava Eesti kaart", "directory-region", "all", "button secondary")}
    </div>
  </section>`,
    status: !chosen || notice ? "" : next.length
      ? `Kuvatud ${next.length} terapeudi lähimad vabad ajad.` : emptyMessage("vabu aegu"),
  };
}

/* ---------- Overview bands ---------- */

function visitBand(): string {
  const { providers, slots } = data;
  const cents = [...providers.map((person) => person.visit.price * 100), ...slots.map((slot) => slot.cents)];
  const minutes = [...providers.map((person) => person.visit.minutes), ...slots.map((slot) => slot.minutes)];
  const facts = providers.length
    ? `<p class="visit-facts">Esimene kohtumine kestab <strong class="num">${span(minutes, " minutit")}</strong> ja maksab <strong class="num">${centsSpan(cents)}</strong>. Enne broneerimist küsige, kas vajate saatekirja. ${nav("terapeudid", "Vaata terapeute rahastuse järgi")}</p>`
    : "";
  const callAside = helpline
    ? live
      ? `<aside class="help-call" aria-label="Nõu telefoni teel">
          <h3>Ei tea, kust alustada?</h3>
          <p>Helistage meile ja aitame valida sobiva terapeudi või koolituse.</p>
          <a class="help-call-phone num" href="tel:${helpline.replace(/\s/g, "")}">${h(helpline)}</a>
        </aside>`
      : `<aside class="help-call" aria-label="Vestluseks valmistumine">
          <h3>Mida terapeudilt küsida?</h3>
          <p>Võtke vestlusele kaasa üks näide oma päevast. Küsimused saate ka välja printida.</p>
          <div class="worksheet-links">
            ${btn("Ava vestlusleht", "conversation", "", "text-button")}
            ${sheetLinks()}
          </div>
        </aside>`
    : "";
  return `<section class="band band-mist" aria-labelledby="visit-title"><div class="wrap visit">
    <div>
      <h2 id="visit-title">Mis esimesel kohtumisel juhtub?</h2>
      <p class="lead">Rääkige ühest hetkest oma päevas. Kõike ei pea oskama kohe sõnadesse panna.</p>
      ${callAside}
    </div>
    <div>
      <ol class="steps">
        <li><span class="step-num num" aria-hidden="true">1</span><h3>Räägite, mis on raske</h3><p>Näiteks riidesse panek, söömine või kirjutamine. Terapeut küsib, kuidas päev kodus, koolis või tööl kulgeb.</p></li>
        <li><span class="step-num num" aria-hidden="true">2</span><h3>Proovite koos</h3><p>Terapeut näitab eri võtteid ja laseb vahendeid proovida. Midagi ei pea kohe ostma.</p></li>
        <li><span class="step-num num" aria-hidden="true">3</span><h3>Saate plaani koju kaasa</h3><p>Lepite kokku, mida kodus harjutada ja kas on vaja uut kohtumist.</p></li>
      </ol>
      ${facts}
    </div>
  </div></section>`;
}

function regionsBlock(): string {
  const count = (region: Region) => data.providers.filter((person) => providerCovers(person, region)).length;
  const total = data.providers.length;
  const videoCount = count("video");
  return `<section class="wrap regions" aria-labelledby="regions-title">
    <div class="map-frame">${estoniaMapSvg("all", { action: "home-region", counts: "all", showCounts: false })}</div>
    <div>
      <h2 id="regions-title">Terapeudid üle Eesti</h2>
      <p class="lead">Valige kaardilt maakond või linn. Osa terapeute võtab vastu mitmes piirkonnas ning koduvisiitidel.</p>
      <div class="town-chips">${TOWNS.map(([town, region]) => {
        const people = plural(count(region), "terapeut", "terapeuti");
        return `<button type="button" class="town-chip" data-action="directory-region" data-value="${h(region)}" data-provider-county="${h(region)}"
          aria-label="${h(town)}, ${people}">${h(town)}<span class="num">${people}</span></button>`;
      }).join("")}</div>
      <p class="regions-video">${btn(`Videokõnega nõustab ${plural(videoCount, "terapeut", "terapeuti")} üle Eesti`, "directory-region", "video", "text-button")}</p>
      <div class="actions">${btn(total ? `Ava kaart ja kõik ${plural(total, "terapeut", "terapeuti")}` : "Ava Eesti kaart", "directory-region", "all", "button primary")}</div>
    </div>
  </section>`;
}

function homeTechTeaser(): string {
  return `<div class="wrap">
    <section class="tech-teaser" aria-labelledby="tech-teaser-title">
      <div>
        <h2 id="tech-teaser-title">Tehnoloogia abil kauem kodus</h2>
        <p class="lead">Häirenupp, öövalgus, pliidivalvur ja ravimite meeldetuletus aitavad üksi elaval inimesel kodus kauem ja turvalisemalt toime tulla.</p>
      </div>
      <a class="button secondary" href="#tehnoloogia" data-nav="tehnoloogia">Vaata lahendusi</a>
    </section>
  </div>`;
}

function courseRow(course: Course): string {
  const month = MONTHS[Number(course.date.slice(5, 7)) - 1] ?? "";
  return `<button type="button" class="overview-course" data-action="calendar-course" data-value="${h(course.id)}"
    aria-label="${h(`${course.title}, ${fullDate(course.date)}, ${course.place}, ${course.cents ? euro(course.cents) : "tasuta"}`)}">
    <span class="overview-date num"><b>${Number(course.date.slice(8, 10))}</b><span>${month}</span></span>
    <span class="overview-course-text"><strong>${h(course.title)}</strong><span>${h(course.place)} · ${plural(course.seats, "vaba koht", "vaba kohta")}</span></span>
    <span class="overview-price num">${course.cents ? euro(course.cents) : "Tasuta"}</span>
  </button>`;
}

function coursesBand(): string {
  const courses = upcomingCourses().slice(0, 4);
  return `<section class="band band-oat" aria-labelledby="courses-title"><div class="wrap courses">
    <figure>
      <img class="photo" src="${PHOTOS.wideWorkshop}" alt="Koolitusel osalejad kuulavad laua taga esinejat" width="960" height="640">
    </figure>
    <div>
      <h2 id="courses-title">Koolitused asutustele ja lähedastele</h2>
      <p class="lead">Lasteaedadele, koolidele, hooldekodudele ja omastehooldajatele. Asutusele saadame e-arve.</p>
      <div class="overview-list">${courses.length ? courses.map(courseRow).join("") : `<p class="result-empty">Uued koolitused lisanduvad kalendrisse peagi.</p>`}</div>
      <div class="actions">${btn("Telli koolitus oma asutusele", "training-inquiry", "", "button primary")}${nav("koolituskalender", "Ava koolituskalender")}</div>
    </div>
  </div></section>`;
}

function homeAids(): Product[] {
  return HOME_AIDS.map(([id, category]) => data.products.find((item) => item.id === id)
    ?? data.products.find((item) => item.category === category && item.featured)).filter((item) => item !== undefined);
}

function aidsBand(): string {
  return `<section class="band" aria-labelledby="tools-title"><div class="wrap aids">
    <div class="aids-copy">
      <h2 id="tools-title">Abivahendid igapäevaks</h2>
      <p class="lead">Terapeutide valitud vahendid ja prinditavad lehed. Iga vahendi juures on kirjas, miks seda soovitame ja kellele see ei sobi.</p>
      <div class="actions">${nav("e-pood", data.products.length ? `Vaata e-poodi (${data.products.length})` : "Vaata e-poodi", "button secondary")}</div>
    </div>
    ${homeAids().map((product) => `<article class="overview-product">
        <button type="button" class="product-thumb-btn" data-action="open-product" data-value="${h(product.id)}" aria-label="Vaata toodet ${h(product.name)}">${productMedia(product)}</button>
        <h3><button type="button" class="product-link" data-action="open-product" data-value="${h(product.id)}" aria-label="Vaata toodet ${h(product.name)}">${h(product.name)}</button></h3>
        <p>${h(product.reason)}</p>
        <p class="overview-caution">${h(product.caution)}</p>
        ${product.digital ? '<p class="overview-tag">Prinditav PDF</p>' : ""}
        <div class="tile-buy"><strong class="num">${euro(product.cents)}</strong>${btn("Lisa ostukorvi", "add-product", product.id, "button secondary small")}</div>
      </article>`).join("")}
  </div></section>`;
}

function closingView(): string {
  return `<div class="wrap closing">
    <section class="founders-block" aria-labelledby="founders-title">
      <img class="photo founders-photo" src="${PHOTOS.founders}" alt="" width="640" height="480">
      <div>
        <h2 id="founders-title">Keskuse lõid tegevusterapeudid Terje ja Kristel</h2>
        <p>Mõlemad on praktiseerivad tegevusterapeudid, kes on aastaid toetanud nii lapsi, täiskasvanuid kui eakaid ja nende peresid. Keskus koondab kinnitatud spetsialistid, koolitused ja valitud abivahendid ühte kohta.</p>
      </div>
    </section>
    <section aria-labelledby="join-title">
      <h2 id="join-title">Olete tegevusterapeut?</h2>
      <p>Kinnitage oma isik Smart-ID või Mobiil-ID-ga. Seejärel saate avaldada vastuvõtuajad ja koolitused Eesti kaardil.</p>
      <div class="actions">${nav("spetsialistile", "Liitu spetsialistina", "button primary")}</div>
    </section>
  </div>`;
}

function overviewView(): string {
  return `${visitBand()}<div class="band">${regionsBlock()}${homeTechTeaser()}</div>${coursesBand()}${aidsBand()}${closingView()}`;
}

/* ---------- Element ---------- */

class InstantMatchFinder extends HTMLElement {
  #timer?: number;
  #tasksFor: AudienceId | "" = "";
  /** Last markup written to each slot, so an unchanged slot is never rebuilt. */
  readonly #written = new Map<HTMLElement, string>();

  connectedCallback(): void {
    this.#tasksFor = store.finder.audience;
    this.addEventListener("change", this.#onChange);
    this.addEventListener("click", this.#onClick);
    this.addEventListener("input", this.#onInput);
    this.#updateControls();
    this.#updateResults();
    this.#updateOverview();
    if (live) {
      let version = this.#dataVersion();
      this.#timer = window.setInterval(() => {
        const next = this.#dataVersion();
        if (next === version) return;
        version = next;
        this.#updateResults();
        this.#updateOverview();
      }, 1000);
    }
  }

  disconnectedCallback(): void {
    window.clearInterval(this.#timer);
    this.removeEventListener("change", this.#onChange);
    this.removeEventListener("click", this.#onClick);
    this.removeEventListener("input", this.#onInput);
  }

  #dataVersion(): string {
    return `${store.availability}|${data.generatedAt}|${localTimeNow()}`;
  }

  #part<T extends HTMLElement>(selector: string): T {
    return this.querySelector<T>(selector)!;
  }

  #onChange = ({ target }: Event): void => {
    if (!(target instanceof HTMLInputElement) || target.type !== "radio" || !target.checked) return;
    const { finder } = store;
    if (target.name === "audience") {
      // Tasks belong to one audience, so an earlier answer never carries over.
      finder.audience = target.value as AudienceId;
      finder.task = "";
    } else if (target.name === "task") {
      finder.task = target.value;
      // A starter situation answers the first question too.
      if (!finder.audience) finder.audience = TASKS.find(({ id }) => id === target.value)?.audience ?? "";
    } else if (target.name === "format") {
      finder.format = target.value as typeof finder.format;
      if (!hasPlace(finder.format)) finder.place = "";
    } else return;
    this.#updateControls();
    this.#updateResults();
  };

  #onInput = ({ target }: Event): void => {
    if (!(target instanceof HTMLInputElement) || target.id !== "wizard-place") return;
    store.finder.place = target.value;
    this.#updateControls();
    this.#updateResults();
  };

  #onClick = (event: Event): void => {
    const target = event.target instanceof Element ? event.target : undefined;
    const widen = target?.closest<HTMLElement>("[data-action=finder-widen]");
    if (widen) {
      store.finder.place = "";
      if (widen.dataset.value === "format") store.finder.format = "all";
      this.#updateControls();
      this.#updateResults();
      this.#part("#wizard-preview-title").focus();
      return;
    }
    if (target?.closest("[data-action=finder-reset]")) {
      // Handled here so the visitor returns to the first question, not to the top of the page.
      event.stopPropagation();
      store.finder = { ...newFinder(), format: "all" };
      this.#updateControls();
      this.#updateResults();
      this.#part("#wizard-title").focus();
      return;
    }
    if (target?.closest("[data-finder-start]")) {
      const wizard = this.#part("#wizard-title");
      wizard.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
      wizard.focus({ preventScroll: true });
      return;
    }
    if (target?.closest("[data-finder-jump]")) {
      const preview = this.#part("#wizard-preview-title");
      preview.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
      preview.focus({ preventScroll: true });
      return;
    }
    const audience = target?.closest<HTMLElement>("[data-finder-audience]")?.dataset.finderAudience;
    const radio = audience ? this.querySelector<HTMLInputElement>(`input[name="audience"][value="${CSS.escape(audience)}"]`) : null;
    if (!radio) return;
    if (!radio.checked) {
      radio.checked = true;
      radio.dispatchEvent(new Event("change", { bubbles: true }));
    }
    radio.focus();
  };

  /** Brings every control in line with the store without rebuilding the field in use. */
  #updateControls(): void {
    const videoBlocked = TASKS.some((item) => item.id === store.finder.task && !item.videoOk);
    if (videoBlocked && store.finder.format === "video") store.finder.format = "all";
    const video = this.#part<HTMLInputElement>('input[name="format"][value="video"]');
    video.disabled = videoBlocked;
    this.#part("#format-note").hidden = !videoBlocked;
    const { audience, task, format, place } = store.finder;
    if (this.#tasksFor !== audience) {
      const tasks = this.#part("[data-wizard-tasks]");
      const hadFocus = tasks.contains(document.activeElement);
      tasks.innerHTML = taskChoices(audience, task);
      this.#tasksFor = audience;
      if (hadFocus) tasks.querySelector<HTMLElement>("input:checked")?.focus({ preventScroll: true });
    }
    const answers: Record<string, string> = { audience, task, format };
    for (const radio of this.querySelectorAll<HTMLInputElement>("input[type=radio]")) radio.checked = radio.value === answers[radio.name];
    this.#part("#wizard-audience-hint").textContent = audienceHint(audience);

    const field = this.#part<HTMLInputElement>("#wizard-place");
    if (field.value !== place) field.value = place;
    this.#part(".wizard-region").hidden = !hasPlace(format);
    this.#part("#wizard-places").replaceChildren(...suggestPlaces(place).map((name) => new Option(name)));
    this.#part("#wizard-place-hint").hidden = !place.trim() || Boolean(findPlace(place));

    this.#part(".wizard-reset").hidden = !(audience || task || format !== "all");
    const jump = this.#part(".wizard-jump");
    jump.hidden = !(audience || task);
    jump.textContent = task ? "Vaata sobivat abi" : "Vaata lähimaid vabu aegu";
  }

  #updateResults(): void {
    const { content, status } = store.finder.task ? matchedPreview() : nextPreview();
    this.#write(this.#part(".wizard-preview"), content, "#wizard-preview-title");
    const region = this.#part(".wizard-status");
    if (region.textContent !== status) region.textContent = status;
  }

  #updateOverview(): void {
    this.#write(this.#part(".home-overview-slot"), overviewView());
  }

  /** Replaces a slot only when its markup changed, and keeps keyboard focus on the same control. */
  #write(slot: HTMLElement, content: string, fallback = ""): void {
    if (this.#written.get(slot) === content) return;
    const active = document.activeElement;
    const focused = active && slot.contains(active) ? active : undefined;
    const key = (element: Element) => ["data-action", "data-value", "data-nav"].map((name) => element.getAttribute(name)).join("|");
    slot.innerHTML = content;
    this.#written.set(slot, content);
    if (!focused) return;
    const same = [...slot.querySelectorAll<HTMLElement | SVGElement>("[data-action], [data-nav]")]
      .find((element) => element.tagName === focused.tagName && key(element) === key(focused));
    (same ?? (fallback ? slot.querySelector<HTMLElement>(fallback) : null))?.focus({ preventScroll: true });
  }
}

if (!customElements.get("instant-match-finder")) customElements.define("instant-match-finder", InstantMatchFinder);

export function finderView(): string {
  store.finder.format ||= "all";
  return `<instant-match-finder class="home">
    ${heroView()}
    <div class="wrap tool">
      ${wizardView()}
      <div class="match-col">
        ${filterView()}
        <div class="wizard-preview" role="region" aria-labelledby="wizard-preview-title"></div>
      </div>
    </div>
    <p class="wizard-status" role="status"></p>
    <div class="home-overview-slot"></div>
  </instant-match-finder>`;
}
