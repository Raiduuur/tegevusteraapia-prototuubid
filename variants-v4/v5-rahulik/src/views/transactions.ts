import type { Course, Product } from "../data/catalog";
import { portrait } from "../data/photos";
import { activeLines, type Booker, type CartLine, type Receipt } from "../transactions";
import { live, FORMATS, providerById, REGIONS, store, type DirectoryProvider, type VisitSlot } from "../model";
import { btn, euro, fullDate, h, option } from "../ui";

const error = '<p class="field-error" role="alert" tabindex="-1" hidden></p>';
const input = (name: string, label: string, attrs = "", value = "") =>
  `<label>${label}<input name="${name}" ${attrs} value="${h(value)}" required></label>`;
const contactInput = (initial?: Booker) => {
  const email = initial?.kind === "email";
  return `<label>Kuidas soovite vastust?<select name="kind" data-contact-kind>${option("phone", "Telefon", email ? "email" : "phone")}${option("email", "E-post", email ? "email" : "phone")}</select></label>
    <label><span data-contact-label>${email ? "E-posti aadress" : "Telefoninumber"}</span>
    <input name="contact" autocomplete="${email ? "email" : "tel"}" type="${email ? "email" : "tel"}" required maxlength="120" value="${h(initial?.contact)}"></label>`;
};

/** Every submit button sits in a sticky footer that is always the last child of its form. */
export const drawerActions = (buttons: string) => `<div class="drawer-actions">${buttons}</div>`;

const WEEKDAYS = ["P", "E", "T", "K", "N", "R", "L"];
const dayMonth = new Intl.DateTimeFormat("et-EE", { day: "numeric", month: "long", timeZone: "UTC" });
const plural = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`;

/** „N 26. november kell 11.00“ */
export function slotWhen(at: string): string {
  const day = new Date(`${at.slice(0, 10)}T12:00Z`);
  return `${WEEKDAYS[day.getUTCDay()]} ${dayMonth.format(day)} kell ${at.slice(11, 16).replace(":", ".")}`;
}

/** Face, name and organisation at the top of every therapist drawer. */
export function bookingWho(person: DirectoryProvider): string {
  const org = person.org.startsWith(person.name) ? person.org.slice(person.name.length).trim() : person.org;
  return `<div class="booking-who">${portrait(person, 56)}<div><h3>${h(person.name)}</h3><p>Tegevusterapeut${org ? ` · ${h(org)}` : ""}</p></div></div>`;
}

function slotSummary(person: DirectoryProvider, slot: VisitSlot, extra: string): string {
  return `<div class="transaction-summary">
    ${bookingWho(person)}
    <div class="booking-when"><strong class="num">${slotWhen(slot.at)}</strong>
      <p>${slot.minutes} min · ${h(FORMATS[slot.format])} · ${h(slot.location)}</p>${extra}</div>
  </div>`;
}

const TECH_TOPIC_OPTIONS: readonly [string, string][] = [
  ["", "Ei oska veel öelda"],
  ["hairenupp", "Häirenupp ja abi kutsumine"],
  ["andurid", "Kukkumis- ja liikumisandurid"],
  ["ravimid", "Ravimite meeldetuletus"],
  ["ohutus", "Kodu ohutus köögis ja uksel"],
  ["malu", "Kell, kalender ja meeldetuletused"],
  ["suhtlus", "Lihtne suhtlus ja kaugabi"],
];

export function bookingForm(slot: VisitSlot, initial?: Booker, collision = ""): string {
  const person = providerById(slot.providerId);
  if (!person) return "<p>Seda aega ei leitud.</p>";
  const priceLine = slot.cents ? `Kokku ${euro(slot.cents)}` : "Tasuta";
  return `${slotSummary(person, slot, `<p><strong class="num">${priceLine}</strong> · ${h(slot.condition)}</p>`)}
  ${!live ? '<p class="small-print">Proovige väljamõeldud nime ja kontaktiga. Päris aega siin broneerida ei saa.</p>' : ""}
  ${collision ? `<p class="field-error" role="alert">${h(collision)}</p>` : ""}
  ${btn("Muuda aega", "booking-alternatives", slot.id, "text-button")}
  <form id="booking-form" class="field-stack" novalidate>
    ${input("name", "Teie nimi", 'autocomplete="name" maxlength="90"', initial?.name)}
    ${contactInput(initial)}
    ${live
      ? `<p class="small-print">Kasutame teie nime ja kontakti aja broneerimiseks ja kinnituse saatmiseks. Andmed saab ${h(person.org)}. ${btn("Kuidas teie andmeid kasutame?", "privacy", "", "text-button")}</p>`
      : `<p class="small-print">Näidisbroneering jääb selle lehe mällu. Kontaktandmeid ei saadeta. ${btn("Kuidas andmeid pärislehel kasutame?", "privacy", "", "text-button")}</p>`}
    ${error}
    ${drawerActions(`<button class="button primary full" type="submit">${slot.requestOnly ? "Saada aja soov" : "Broneeri aeg"}</button>`)}
  </form>`;
}

export function bookingReceipt(slot: VisitSlot, receipt: Receipt): string {
  const person = providerById(slot.providerId);
  const priceText = slot.cents ? euro(slot.cents) : "Tasuta";
  return `${person ? slotSummary(person, slot, `<p><strong class="num">${priceText}</strong> · Viide <strong class="num">${h(receipt.reference)}</strong></p>`) : `<div class="transaction-summary"><p>Viide <strong class="num">${h(receipt.reference)}</strong></p></div>`}
  <p>${!live ? "Näidisaeg märgiti selleks sirvimiskorraks broneerituks. Kontaktandmeid ei salvestatud ja kinnitust välja ei saadetud."
    : receipt.status === "pending" ? "Teie ajasoov on edastatud. Oodake teenusepakkuja kinnitust."
      : "Aeg on kinnitatud. Kinnituse saadame teie antud kontaktile."}</p>
  ${drawerActions(`${receipt.status === "confirmed" ? btn("Laadi kalendrisse (.ics)", "download-ics", "", "button primary full") : ""}
    ${btn("Tühista aeg", "cancel-booking", "", "button secondary full")}
    ${btn("Sulge", "close", "", "text-button")}`)}`;
}

export function formDrawer(
  kind: "inquiry" | "training-inquiry" | "quote" | "register" | "withdraw" | "tech-inquiry",
  value: string,
  course?: Course,
  product?: Product,
  withdrawalEmail = "",
  cartLines: CartLine[] = [],
): string {
  const organisation = kind === "training-inquiry" || kind === "quote";
  const register = kind === "register";
  const withdraw = kind === "withdraw";
  const techInquiry = kind === "tech-inquiry";
  const personFields = withdraw ? "" : input("name", "Teie nimi", 'autocomplete="name" maxlength="90"');
  const { region } = store.directory;
  const regionLabel = region === "video" ? "Veebikohtumised" : region === "all" ? "Kogu Eesti" : REGIONS[region];
  const selectedTopic = TECH_TOPIC_OPTIONS.some(([id]) => id === value) ? value : "";
  const cartSummary = kind === "quote" && !product && cartLines.length
    ? `<div class="transaction-summary"><h3>Ostukorvi tooted (${cartLines.reduce((n, l) => n + l.quantity, 0)} tk)</h3><ul class="quote-items">${cartLines.map(({ product: item, quantity }) => `<li>${h(item.name)} × ${quantity} · <span class="num">${euro(item.cents * quantity)}</span></li>`).join("")}</ul><p><strong class="num">Kokku ${euro(cartLines.reduce((s, l) => s + l.product.cents * l.quantity, 0))}</strong></p></div>`
    : "";
  const demoNote = !live
    ? `<p class="small-print">${withdraw
      ? "Näidisrežiimis ei tehta päris taganemist. Võite proovida tellimuse numbriga TTK-1001 või oma näidistellimuse numbriga."
      : "Näidisvorm: andmeid ei saadeta ega salvestata kuhugi. Kasutage prooviks väljamõeldud nime ja kontakti."}</p>`
    : "";
  const submitLabel = register ? "Registreeru koolitusele"
    : withdraw ? "Edasi"
      : techInquiry ? "Saada nõustamispäring"
        : "Saada päring";

  return `
    ${course ? `<div class="transaction-summary"><h3>${h(course.title)}</h3><p class="num">${fullDate(course.date)} kell ${h(course.time)} · ${h(course.place)} · ${course.cents ? euro(course.cents) : "Tasuta"}</p></div>` : ""}
    ${product ? `<div class="transaction-summary"><h3>${h(product.name)}</h3><p class="num">${euro(product.cents)}${product.digital ? " · Prinditav PDF" : ""}</p></div>` : ""}
    ${cartSummary}
    ${kind === "inquiry" ? `<p>Piirkond: <strong>${h(regionLabel)}</strong>. Päring on mõeldud selle piirkonna terapeutidele. Valige soovi korral sobiv kuupäev.</p>` : ""}
    ${kind === "training-inquiry" ? `<p>${course ? "Küsige seda koolitust oma asutusse. Arve saadame e-arvena." : "Tellige praktiline koolitus oma lasteaeda, kooli või hooldekodusse. Arve saadame e-arvena."}</p>` : ""}
    ${kind === "quote" ? "<p>Koostame pakkumise ja saadame arve e-arvena teie asutuse registrikoodi alusel.</p>" : ""}
    ${techInquiry ? "<p>Kirjeldage lühidalt, mis kodus muret teeb. Tegevusterapeut võtab ühendust ja aitab valida lihtsad lahendused.</p>" : ""}
    ${withdraw ? "<p>Sisestage tellimuse number ja sama e-posti aadress, mida kasutasite ostul.</p>" : ""}
    ${demoNote}
    <form id="action-form" class="field-stack" data-kind="${kind}" data-value="${h(value)}" novalidate>
      ${withdraw ? input("order", "Tellimuse number", 'maxlength="30"', value) : ""}
      ${personFields}
      ${kind === "inquiry" || techInquiry ? contactInput() : input("contact", "E-posti aadress", 'type="email" autocomplete="email" maxlength="120"', withdrawalEmail)}
      ${techInquiry ? `<label>Milline teema teid enim huvitab?<select name="topic">${TECH_TOPIC_OPTIONS.map(([id, label]) => option(id, label, selectedTopic)).join("")}</select></label>
        <label>Kirjeldage lühidalt igapäevast muret <span class="optional">(soovi korral)</span><span class="small-print">Jätke isikukood ja terviseandmed välja.</span><textarea name="notes" rows="3" maxlength="400"></textarea></label>` : ""}
      ${register ? `<label>Registreerun<select name="buyer" data-buyer><option value="private">Eraisikuna</option><option value="institution">Asutusena (e-arvega)</option></select></label>` : ""}
      ${organisation || register ? `<div class="field-stack" data-organisation ${register ? "hidden" : ""}>
          ${input("organisation", "Asutuse nimi", 'autocomplete="organization" maxlength="120"')}
          <label>Registrikood<input name="registry" inputmode="numeric" maxlength="8" pattern="[0-9]{8}" required></label>
        </div>` : ""}
      ${kind === "inquiry" || kind === "training-inquiry" ? `<label>Eelistatud kuupäev <span class="optional">(soovi korral)</span><input name="date" type="date"></label>` : ""}
      ${error}
      ${drawerActions(`<button class="button primary full" type="submit">${submitLabel}</button>`)}
    </form>`;
}

export const BANKS = ["Swedbank", "SEB", "LHV", "Coop", "Luminor", "Kaart"];
export const CARRIERS = ["Omniva", "SmartPosti", "DPD", "Venipak"];
const picker = (label: string, key: "bank" | "delivery", options: string[]) =>
  `<fieldset class="checkout-options" data-group="${key}"><legend>${label}</legend><div>${options.map((value) =>
    `<label><input type="radio" name="${key}" value="${value}"${store.checkout[key] === value ? " checked" : ""}><span>${value}</span></label>`).join("")}</div></fieldset>`;

const cartLine = ({ product, quantity }: CartLine) => `<div class="cart-line">
  <div><h3>${h(product.name)}</h3><p class="num">${euro(product.cents)} / tk${product.digital ? " · Prinditav PDF" : ""}</p>
  <div class="quantity"><button type="button" data-action="cart-decrease" data-value="${h(product.id)}" aria-label="${quantity === 1 ? `Eemalda toode ${h(product.name)} ostukorvist` : `Vähenda toote ${h(product.name)} kogust`}">−</button><span class="num">${quantity}</span><button type="button" data-action="cart-increase" data-value="${h(product.id)}" aria-label="Suurenda toote ${h(product.name)} kogust">+</button></div></div>
  <strong class="num">${euro(product.cents * quantity)}</strong>
</div>`;

export function cartDrawer(): string {
  const lines = activeLines();
  if (!lines.length) {
    return `<div class="empty-cart"><h3>Ostukorv on tühi</h3><p>E-poest leiate terapeutide valitud abivahendid ja prinditavad töölehed.</p>${btn("Sirvi e-poodi", "to-shop", "", "button primary")}</div>`;
  }
  const digital = lines.some(({ product }) => product.digital);
  const physical = lines.some(({ product }) => !product.digital);
  const itemCount = lines.reduce((sum, line) => sum + line.quantity, 0);
  const subtotal = lines.reduce((total, line) => total + line.product.cents * line.quantity, 0);
  return `<div class="cart-lines">${lines.map(cartLine).join("")}</div>
    <form id="checkout-form" class="field-stack" novalidate>
      ${picker("1. Makseviis · Maksekeskus", "bank", BANKS)}
      ${physical ? picker("2. Pakiautomaat · Tarne+", "delivery", CARRIERS) : ""}
      ${digital ? `<label class="check-line consent"><input name="consent" type="checkbox" ${store.checkout.consent ? "checked" : ""}> <span>Soovin PDF-i kohe kätte saada. Nõustun, et pärast allalaadimise võimaldamist kaotan digitoote taganemisõiguse.</span></label>` : ""}
      <div class="cart-total"><span>Vahesumma (${plural(itemCount, "toode", "toodet")})</span><strong class="num">${euro(subtotal)}</strong></div>
      ${btn("Ostate asutusele? Küsi pakkumist", "quote", "cart", "text-button cart-quote")}
      ${physical ? `<p class="small-print">${live ? "Konkreetse pakiautomaadi ja tarnehinna valite järgmises sammus." : "Näidistellimuses pakiautomaati ei valita, PDF-i ei saadeta ja makset ei tehta."}</p>` : ""}
      ${!live && !physical ? '<p class="small-print">Näidistellimus: makset ei tehta ja PDF-i välja ei saadeta.</p>' : ""}
      ${error}
      ${drawerActions(`<button class="button primary full" type="submit">${live ? "Edasi Shopify kassasse" : "Vormista näidistellimus"}</button>`)}
    </form>
    ${btn("Taganemisavaldus", "withdraw", "", "text-button")}`;
}
