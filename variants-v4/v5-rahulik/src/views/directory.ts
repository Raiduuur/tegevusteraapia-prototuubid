import { AUDIENCES } from "../data/finder";
import { COUNTY_PATHS, PINS } from "../data/map";
import { portrait } from "../data/photos";
import {
  data, directoryProviders, FORMATS, KINDS, live, providerCovers, REGIONS, regionSlots, store, today,
  type DirectoryProvider, type Region, type VisitSlot,
} from "../model";
import { btn, call, euro, fullDate, h, nav, option, pageHead, shortSlot } from "../ui";

const OSM = "https://www.openstreetmap.org/copyright";
const geob = "https://www.geoboundaries.org/";
const plural = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`;

function nextSlotPhrase(iso: string): string {
  const day = iso.slice(0, 10);
  const time = iso.slice(11, 16).replace(":", ".");
  const now = today();
  const tomorrowDate = new Date(`${now}T12:00Z`);
  tomorrowDate.setUTCDate(tomorrowDate.getUTCDate() + 1);
  const tomorrow = tomorrowDate.toISOString().slice(0, 10);
  if (day === now) return `täna kell ${time}`;
  if (day === tomorrow) return `homme kell ${time}`;
  return `${shortSlot(iso)}`;
}

function resultCounts(people: DirectoryProvider[], region: Region, weekOnly = false): string {
  const therapists = plural(people.length, "terapeut", "terapeuti");
  if (store.availability === "loading") return "Laadime vastuvõtuaegu…";
  if (store.availability === "stale") return people.length ? `${therapists} · ajad pole saadaval` : "Andmeid ei õnnestunud laadida.";
  if (weekOnly) {
    const open = people.reduce((sum, person) => sum + regionSlots(person, region, true).length, 0);
    return `${therapists} · ${plural(open, "vaba aeg", "vaba aega")} 7 päeva jooksul`;
  }
  const earliest = people
    .flatMap((person) => regionSlots(person, region, false))
    .sort((a, b) => a.at.localeCompare(b.at))[0];
  return earliest ? `${therapists} · esimene vaba aeg ${nextSlotPhrase(earliest.at)}` : `${therapists} · veebis vabu aegu ei ole`;
}

interface MapOptions {
  /** Click action on counties and pins. The overview uses „home-region“ so strict test locators stay unique. */
  action?: "map-region" | "home-region";
  /** „all“ counts every listed therapist and ignores directory filters. */
  counts?: "filtered" | "all";
  /** Whether to show numeric therapist counts beside city names inside map pins. */
  showCounts?: boolean;
}

function mapPin({ city, county, x, y }: typeof PINS[number], selected: Region, action: string, counts: "filtered" | "all", showCounts: boolean): string {
  const people = counts === "all" ? data.providers.filter((person) => providerCovers(person, county)) : directoryProviders(county);
  const countStr = showCounts && store.availability === "fresh" ? ` ${people.length}` : "";
  const width = (city.length + countStr.length) * 9.2 + 26;
  const center = city === "Narva" ? -24 : city === "Tartu" ? 22 : 0;
  const top = city === "Pärnu" ? 16 : -41;
  const label = `${city}, ${county}, ${resultCounts(people, county, false)}`;
  return `<g class="map-pin ${selected === county ? "is-selected" : ""}" data-pin="${county}" data-action="${action}" data-value="${county}"
      tabindex="0" role="button" aria-pressed="${selected === county}" aria-label="${h(label)}" transform="translate(${x} ${y})">
    <title>${h(label)}</title>
    <circle class="pin-hit" r="24" fill="transparent"/><circle r="13" class="pin-halo"/><circle r="6.6" class="pin-dot"/>
    <rect class="pin-label" x="${(center - width / 2).toFixed(1)}" y="${top}" width="${width.toFixed(1)}" height="27" rx="6"/>
    <text class="pin-text" text-anchor="middle" x="${center}" y="${top + 18.5}">${h(city)}${countStr ? `<tspan class="pin-count">${h(countStr)}</tspan>` : ""}</text>
  </g>`;
}

export function estoniaMapSvg(region: Region, { action = "map-region", counts = "filtered", showCounts = true }: MapOptions = {}): string {
  return `<svg class="estonia-map" viewBox="0 0 698 456" role="group" aria-label="Eesti maakondade kaart">
    ${COUNTY_PATHS.map(({ county, path }) => `<path class="county map-pin ${county === region ? "is-selected" : ""}" d="${path}" fill-rule="evenodd"
      data-action="${action}" data-value="${county}" tabindex="0" role="button" aria-pressed="${county === region}" aria-label="${h(REGIONS[county])}">
      <title>${h(REGIONS[county])}</title></path>`).join("")}
    <text class="water-label" x="56" y="64" aria-hidden="true">Läänemeri</text>
    ${PINS.map((pin) => mapPin(pin, region, action, counts, showCounts)).join("")}
  </svg>`;
}

function orgLine(person: DirectoryProvider): string {
  const org = person.org.startsWith(person.name) ? person.org.slice(person.name.length).trim() : person.org;
  return org ? `${person.city} · ${org}` : person.city;
}

export function slotButton(person: DirectoryProvider, slot: VisitSlot, showPrice = true): string {
  const timeText = slot.at.slice(11, 16).replace(":", ".");
  const priceDiffers = slot.cents !== person.visit.price * 100;
  const minsDiffers = slot.minutes !== person.visit.minutes;
  const parts: string[] = [FORMATS[slot.format]];
  if (minsDiffers) parts.push(`${slot.minutes} min`);
  if (showPrice || priceDiffers) parts.push(euro(slot.cents));
  const sub = parts.join(" · ");
  return `<button type="button" class="slot" data-action="book" data-value="${h(slot.id)}"
    aria-label="Vali see aeg, ${h(person.name)}, ${fullDate(slot.at)} kell ${timeText}, ${slot.minutes} min, ${FORMATS[slot.format]}, ${euro(slot.cents)}">${shortSlot(slot.at)}<small>${sub}</small></button>`;
}

export function credentialsButton(person: DirectoryProvider): string {
  const label = "Kutse ja isik kontrollitud";
  return `<button class="text-button credentials" type="button" data-action="credentials" data-value="${h(person.id)}"
    aria-haspopup="dialog" aria-label="${label}, ${h(person.name)}">${label}</button>`;
}

export function providerRole(person: DirectoryProvider): string {
  const level = person.kutse.match(/tase (\d)/)?.[1];
  return level ? `Tegevusterapeut, kutsetase ${level}` : "Tegevusterapeut";
}

function durationRange(person: DirectoryProvider, slots: VisitSlot[]): string {
  const mins = slots.length ? slots.map((slot) => slot.minutes) : [person.visit.minutes];
  const low = Math.min(...mins);
  const high = Math.max(...mins);
  return low === high ? `${low} min` : `${low}–${high} min`;
}

export function providerCard(person: DirectoryProvider, slots: VisitSlot[]): string {
  const prices = slots.map((slot) => slot.cents);
  const minimum = prices.length ? Math.min(...prices) : person.visit.price * 100;
  const hasVariablePrice = prices.some((cents) => cents !== minimum);
  const price = hasVariablePrice ? `alates ${euro(minimum)}` : euro(minimum);
  const metaParts = [orgLine(person), person.languages.join(", ")].filter(Boolean);
  return `<article class="provider-card" data-provider-county="${person.county}" aria-label="${h(person.name)}">
    ${portrait(person, 56)}
    <div class="provider-head">
      <h3>${h(person.name)}</h3>
      <p class="provider-role">${h(providerRole(person))}</p>
      <p class="provider-meta">${h(metaParts.join(" · "))}</p>
      ${credentialsButton(person)}
      ${person.licence ? `<p class="licence">Terviseameti tegevusluba ${h(person.licence)}</p>` : ""}
    </div>
    <div class="provider-availability">
      ${slots.length ? `<h4 class="small-label">Lähimad vabad ajad · <span class="num">${durationRange(person, slots)} · ${price}</span></h4>
        <div class="slot-list">${slots.slice(0, 3).map((slot) => slotButton(person, slot, hasVariablePrice)).join("")}</div>
        ${slots.length > 3 ? btn("Vaata teisi aegu", "provider-slots", person.id, "text-button") : ""}`
        : `<p>${store.availability === "stale" ? "Vabu aegu ei õnnestunud laadida." : store.availability === "loading" ? "Laadime vabu aegu." : "Praegu ei ole veebis vabu aegu."}</p>
        ${person.contact?.phone ? btn("Vaata terapeudi kontakte", "provider-contact", person.id, "text-button") : ""}`}
    </div>
    <p class="provider-funding">${h(person.funding)}</p>
  </article>`;
}

export function directoryView(): string {
  const { region, audience, kind, funding, week, more } = store.directory;
  const regionLabel = region === "video" ? "Veebikohtumised" : region === "all" ? "Kogu Eesti" : REGIONS[region];
  const secondaryCount = [audience !== "all", kind !== "all", funding !== "all"].filter(Boolean).length;
  const filters = [
    AUDIENCES.find((item) => item.id === audience)?.label,
    kind !== "all" && KINDS[kind],
    funding !== "all" && funding,
    week && "7 päeva jooksul",
  ].filter(Boolean);
  const filtered = region !== "all" || filters.length > 0;
  const people = directoryProviders();
  const providers = people
    .map((person) => ({ person, slots: regionSlots(person, region, week) }))
    .sort((a, b) => (a.slots[0]?.at ?? "9999").localeCompare(b.slots[0]?.at ?? "9999") || a.person.name.localeCompare(b.person.name, "et"));
  return `<section class="page directory-page">
    <div class="wrap">${pageHead("Terapeudid ja Eesti kaart", "Valige piirkond nimekirjast või kaardilt. Esimesena näete terapeute, kelle juurde pääseb kõige varem.", nav("leia-abi", "Aita mul leida õige abi", "button secondary"))}</div>
    <div class="wrap filter-panel" role="group" aria-label="Terapeutide filtrid">
      <label class="filter-primary">Piirkond<select data-filter="region">${option("all", "Kogu Eesti", region)}${option("video", "Veebikohtumised", region)}${Object.entries(REGIONS).map(([id, label]) => option(id, label, region)).join("")}</select></label>
      <div class="filter-secondary${more ? " is-open" : ""}" id="directory-more-filters">
        <label>Sihtrühm<select data-filter="audience">${option("all", "Kõik", audience)}${AUDIENCES.map((a) => option(a.id, a.label, audience)).join("")}</select></label>
        <label>Pakkuja tüüp<select data-filter="kind">${option("all", "Kõik", kind)}${Object.entries(KINDS).map(([id, value]) => option(id, value, kind)).join("")}</select></label>
        <label>Rahastus<select data-filter="funding">${option("all", "Kõik", funding)}${["Tasuline", "Tervisekassa", "SKA"].map((value) => option(value, value, funding)).join("")}</select></label>
      </div>
      <div class="filter-foot">
        <label class="check-line week"><input type="checkbox" data-filter="week" ${week ? "checked" : ""}> Vabad ajad 7 päeva jooksul</label>
        <button type="button" class="text-button filter-toggle" data-action="directory-more" aria-expanded="${more}" aria-controls="directory-more-filters">${more ? "Peida filtrid" : `Täpsusta${secondaryCount ? ` (${secondaryCount})` : ""}`}</button>
      </div>
    </div>
    <div class="wrap">
      <div class="section-title directory-summary">
        <div class="map-summary" role="status" aria-atomic="true">
          ${region !== "all" ? `<strong>${h(regionLabel)}</strong>` : ""}
          ${filters.length ? `<span>${h(filters.join(" · "))}</span>` : ""}
          <span class="num">${resultCounts(people, region, week)}</span>
        </div>
        <div class="directory-summary-actions">
          <a class="text-link map-jump" href="#directory-map">Vaata kaarti</a>
          ${filtered ? btn("Tühjenda filtrid", "clear-directory", "", "text-button clear-filters") : ""}
        </div>
      </div>
      <div class="directory-layout">
        <div class="map-panel" id="directory-map" tabindex="-1">
          <div class="map-top">
            <h2 class="visually-hidden">Eesti kaart</h2>
            <div class="segmented" role="group" aria-label="Piirkonna kiirvalik">
              <button type="button" data-action="map-region" data-value="all" aria-pressed="${region === "all"}">Kaardil</button>
              <button type="button" class="map-video" data-action="map-region" data-value="video" aria-pressed="${region === "video"}">Veebis</button>
            </div>
            ${region !== "all" && region !== "video" ? `<p class="map-county">${h(region)}</p>` : ""}
          </div>
          <div class="map-frame">${estoniaMapSvg(region)}</div>
          ${store.availability === "fresh" ? `<p class="map-legend">Arv linna juures näitab maakonnas vastu võtvate terapeutide arvu (osa töötab mitmes maakonnas).</p>` : ""}
          <p class="map-source">Kaardiandmed © <a href="${OSM}" target="_blank" rel="noreferrer">OpenStreetMapi kaastöötajad</a> · <a href="${geob}" target="_blank" rel="noreferrer">geoBoundaries</a> · <a href="https://www.geonames.org/" target="_blank" rel="noreferrer">GeoNames</a></p>
        </div>
        <section class="directory-list" id="directory-list" tabindex="-1" aria-labelledby="directory-list-title">
          <div class="section-title">
            <h2 id="directory-list-title">Terapeudid</h2>
          </div>
          ${store.availability === "stale" ? `<div class="message"><p>Vabu aegu ei õnnestunud laadida.</p>${btn("Proovi uuesti", "retry-public", "", "text-button")}</div>` : ""}
          ${providers.map(({ person, slots }) => providerCard(person, slots)).join("")}
          ${!providers.length && store.availability === "fresh" ? `<div class="empty"><p>${week ? "Järgmise 7 päeva jooksul sobivaid aegu ei ole." : "Selle valikuga terapeute ei leitud. Proovige teist piirkonda või tühjendage filtrid."}</p>${week ? btn("Näita hilisemaid aegu", "clear-week", "", "button secondary small") : btn("Tühjenda filtrid", "clear-directory", "", "button secondary small")}</div>` : ""}
        </section>
      </div>
      <aside class="help-panel"><div><h2>Ei leidnud sobivat aega?</h2><p>Võite küsida terapeutidelt teist aega. Soovi korral märkige, milline päev teile sobiks.</p></div>${btn("Küsi teist aega", "inquiry")}</aside>
      ${live && !providers.length && !week ? `<p>${call()}</p>` : ""}
    </div>
  </section>`;
}
