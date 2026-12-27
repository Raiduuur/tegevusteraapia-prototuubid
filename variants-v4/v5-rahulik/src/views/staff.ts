import { TRAINING_AUDIENCES } from "../data/catalog";
import { TASKS } from "../data/finder";
import { portrait } from "../data/photos";
import { data, FORMATS, live, slotsFor, store, today, type DirectoryProvider } from "../model";
import { btn, euro, fullDate, h, option, pageHead, shortSlot } from "../ui";
import { providerRole } from "./directory";

export const plans = [
  {
    id: "baas", label: "Üksikspetsialist · Baas", capacity: "1 terapeut", price: "Tasuta", aria: "Vali Baas",
    features: ["Profiil ja kontaktid Eesti kaardil", "Kutse ja isiku kinnituse märge"],
  },
  {
    id: "profi", label: "Üksikspetsialist · Profi", capacity: "1 terapeut", price: "24 €/kuu + km", aria: "Vali Profi",
    features: ["Kõik Baas võimalused", "Veebibroneeringud ja koolituste avaldamine"],
  },
  {
    id: "praksis", label: "Väike praksis", capacity: "2–5 terapeuti", price: "69 €/kuu + km", aria: "Vali Väike praksis",
    features: ["Kõik Profi võimalused", "Praksise ühine profiil ja meeskonna kalender"],
  },
  {
    id: "kliinik", label: "Suur kliinik", capacity: "6 või enam terapeuti", price: "189 €/kuu + km", aria: "Vali Suur kliinik",
    features: ["Kõik Väikese praksise võimalused", "Mitu asukohta ja meeskonda ühel töölaual"],
  },
] as const;

const planLabel = (id: string) => plans.find((plan) => plan.id === id)?.label ?? "Spetsialisti konto";
const textInput = (name: string, title: string, extra = "") => `<label>${title}<input name="${name}" ${extra} required></label>`;
const plural = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`;
const dateInput = () => textInput("date", "Kuupäev", `type="date" min="${today()}"`);

function slotForm(person: DirectoryProvider): string {
  return `<form class="field-stack" id="new-slot" aria-label="Lisa vastuvõtuaeg">
    <p class="caption">Valige kuupäev, kellaaeg ja kohtumisviis. Vajadusel muutke kestust või hinda.</p>
    ${dateInput()}
    <div class="field-row">
      ${textInput("time", "Kellaaeg", 'type="time"')}
      ${textInput("minutes", "Kestus minutites", `type="number" min="15" max="240" value="${h(person.visit.minutes)}"`)}
    </div>
    <label>Kohtumisviis<select name="format" required>${person.formats.map((format) => option(format, FORMATS[format], "")).join("")}</select></label>
    ${textInput("price", "Hind eurodes", `type="number" min="0" max="1000" step="0.01" value="${h(person.visit.price)}"`)}
    <p class="field-error" role="alert" hidden></p>
    <button class="button primary" type="submit">Avalda vastuvõtuaeg</button>
  </form>`;
}

function courseForm(): string {
  return `<form class="field-stack" id="new-course" aria-label="Lisa koolitus">
    <p class="caption">Pärast avaldamist ilmub koolitus koolituskalendrisse.</p>
    ${textInput("title", "Koolituse pealkiri", 'maxlength="100"')}
    <label>Sihtrühm<select name="audience" required>${TRAINING_AUDIENCES.slice(1).map((item) => option(item, item, "")).join("")}</select></label>
    <label>Teema<select name="topic" required>${TASKS.map((task) => option(task.id, task.label, "")).join("")}</select></label>
    <label>Koolituse kirjeldus<textarea name="description" maxlength="350" rows="3" placeholder="Mida osalejad õpivad ja harjutavad?" required></textarea></label>
    <fieldset class="field-stack">
      <legend><strong>Aeg ja koht</strong></legend>
      ${dateInput()}
      <div class="field-row">
        ${textInput("time", "Algusaeg", 'type="time"')}
        ${textInput("end", "Lõpuaeg", 'type="time"')}
      </div>
      ${textInput("place", "Toimumiskoht", 'maxlength="100" aria-describedby="place-hint"')}
      <p class="small-print" id="place-hint">Kirjutage linn ja aadress või veebikoolituse puhul „Veebis“.</p>
    </fieldset>
    <fieldset class="field-stack">
      <legend><strong>Maht ja osalemine</strong></legend>
      ${textInput("hours", "Maht (akadeemilised tunnid)", 'type="number" min="1" max="300"')}
      <label>Õppekava number EHISes (valikuline)<input name="ehis" maxlength="80"></label>
      <div class="field-row">
        ${textInput("seats", "Vabad kohad", 'type="number" min="1" max="1000"')}
        ${textInput("price", "Hind eurodes", 'type="number" min="0" max="10000" step="0.01" aria-describedby="price-hint"')}
      </div>
      <p class="small-print" id="price-hint">Ühe osaleja hind. Tasuta koolituse korral sisestage 0.</p>
    </fieldset>
    <p class="field-error" role="alert" hidden></p>
    <button class="button primary" type="submit">Avalda koolitus</button>
  </form>`;
}

if (typeof window !== "undefined") window.addEventListener("click", (event) => {
  if (!store.staff || store.view !== "terapeudid" || !(event.target instanceof Element)) return;
  if (!event.target.closest('.staff-strip [data-action="directory-region"]')) return;
  const id = CSS.escape(store.staff.provider.id);
  const card = document.querySelector(`.provider-card [data-action="credentials"][data-value="${id}"]`)?.closest(".provider-card");
  const heading = card?.querySelector("h3");
  if (!heading) return;
  heading.tabIndex = -1;
  heading.focus({ preventScroll: true });
  card?.scrollIntoView({ block: "center" });
});

function dashboard(): string {
  const staff = store.staff;
  if (!staff) return "";
  const person = staff.provider;
  const isBase = staff.plan === "baas";
  const slots = slotsFor(person.id);
  const courses = data.courses.filter((course) => course.teacher === person.name)
    .sort((a, b) => a.date.localeCompare(b.date) || a.time.localeCompare(b.time));
  const status = store.availability === "loading" ? "Laadime avaldatud aegu ja koolitusi."
    : store.availability === "stale" ? "Avaldatud andmeid ei õnnestunud värskendada."
    : "";
  const counts = [
    slots.length ? plural(slots.length, "vaba vastuvõtuaeg", "vaba vastuvõtuaega") : "",
    courses.length ? plural(courses.length, "avaldatud koolitus", "avaldatud koolitust") : "",
  ].filter(Boolean);
  const summary = status || (counts.length ? `${planLabel(staff.plan)} · teil on ${counts.join(" ja ")}.` : `${planLabel(staff.plan)} · alustage esimese aja või koolituse lisamisest.`);
  return `<section class="page wrap">
    ${pageHead("Spetsialisti töölaud", summary, btn("Logi välja", "logout"))}
    <div class="staff-strip">
      ${portrait(person, 56)}
      <div>
        <h2>${h(person.name)}</h2>
        <p>${h(providerRole(person))} · ${h(person.city)}</p>
        ${btn("Vaata oma profiili kaardil", "directory-region", person.county, "text-button")}
      </div>
    </div>
    ${isBase ? `<p class="caption staff-plan-note">Valisite tasuta Baas-konto. Pärislehel näitab Baas teie profiili ja kontakte; näidisrežiimis saate siin proovida ka aegade ja koolituste lisamist.</p>` : ""}
    <div class="staff-dashboard">
      <section class="staff-panel">
        <h2>Vabad vastuvõtuajad</h2>
        <ul class="published">${slots.length ? slots.map((slot) => `<li>
          <strong><time datetime="${h(slot.at)}">${h(shortSlot(slot.at))}</time></strong>
          <p class="small-print">${FORMATS[slot.format]} · ${slot.minutes} min · ${euro(slot.cents)}</p>
        </li>`).join("") : `<li>${status || "Vabu vastuvõtuaegu praegu ei ole."}</li>`}</ul>
        <details class="staff-disclosure"${slots.length ? "" : " open"}>
          <summary>Lisa uus vastuvõtuaeg</summary>
          ${slotForm(person)}
        </details>
      </section>
      <section class="staff-panel">
        <h2>Avaldatud koolitused</h2>
        <ul class="published">${courses.length ? courses.map((course) => `<li>
          <strong>${h(course.title)}</strong>
          <p class="small-print"><time datetime="${h(course.date)}">${fullDate(course.date)}</time> kell ${h(course.time)} · ${h(course.place)}</p>
        </li>`).join("") : `<li>${status || "Te pole veel ühtegi koolitust avaldanud."}</li>`}</ul>
        <details class="staff-disclosure"${courses.length ? "" : " open"}>
          <summary>Lisa uus koolitus</summary>
          ${courseForm()}
        </details>
      </section>
    </div>
  </section>`;
}

/** Static, accessible profile example — no misleading interactive buttons. */
function profilePreview(): string {
  const example = data.providers[0];
  if (!example) return "";
  const org = example.org.startsWith(example.name) ? example.org.slice(example.name.length).trim() : example.org;
  const sampleSlots = slotsFor(example.id).slice(0, 3);
  const mins = sampleSlots.length ? sampleSlots.map((slot) => slot.minutes) : [example.visit.minutes];
  const minLow = Math.min(...mins), minHigh = Math.max(...mins);
  const dur = minLow === minHigh ? `${minLow} min` : `${minLow}–${minHigh} min`;
  const prices = sampleSlots.length ? sampleSlots.map((slot) => slot.cents) : [example.visit.price * 100];
  const pLow = Math.min(...prices), pHigh = Math.max(...prices);
  const priceLabel = pLow === pHigh ? euro(pLow) : `alates ${euro(pLow)}`;
  return `<div class="staff-preview">
    <h2>Profiili näidis</h2>
    <article class="provider-card profile-preview-card" aria-label="Profiili näidis: ${h(example.name)}">
      ${portrait(example, 56)}
      <div class="provider-head">
        <h3>${h(example.name)}</h3>
        <p class="provider-role">${h(providerRole(example))}</p>
        <p class="provider-meta">${h([example.city, org, example.languages.join(", ")].filter(Boolean).join(" · "))}</p>
        <p class="preview-badge">Kutse kinnituse näidis</p>
      </div>
      <div class="provider-availability">
        <p class="small-label">Lähimad vabad ajad · <span class="num">${dur} · ${priceLabel}</span></p>
        <ul class="preview-slots">${sampleSlots.map((slot) => `<li class="preview-slot num">${shortSlot(slot.at)}<small>${FORMATS[slot.format]} · ${euro(slot.cents)}</small></li>`).join("")}</ul>
      </div>
      <p class="provider-funding">${h(example.funding)}</p>
    </article>
    <p class="caption">Nii näeb abiotsija teie kutset, vastuvõtu hinda ja vabu aegu.</p>
  </div>`;
}

function planRow(plan: typeof plans[number]): string {
  return `<article class="plan">
    <div><h3>${h(plan.label)}</h3><p class="num">${h(plan.capacity)}</p></div>
    <ul>${plan.features.map((feature) => `<li>${h(feature)}</li>`).join("")}</ul>
    <div class="plan-action">
      <strong class="num">${h(plan.price)}</strong>
      <button type="button" class="button secondary small plan-btn" data-action="auth" data-value="${h(plan.id)}" aria-label="${h(plan.aria)}">Vali</button>
    </div>
  </article>`;
}

export function staffView(): string {
  if (store.staff) return dashboard();
  return `<section class="page wrap">
    ${pageHead("Spetsialistile ja kliinikule", "Näidake Eesti kaardil, kus te vastu võtate ja millal on vabu aegu.")}
    <div class="staff-layout">
      <div>
        <h2>Kuidas konto avada?</h2>
        <ol class="steps">
          <li><span class="step-num num" aria-hidden="true">1</span><h3>Kinnitage oma isik</h3><p>Logige sisse Smart-ID või Mobiil-ID abil.</p></li>
          <li><span class="step-num num" aria-hidden="true">2</span><h3>Kinnitame teie kutse</h3><p>Kontrollime kutset Kutseregistrist. Asutuse korral ka Äriregistri ja Terviseameti andmeid.</p></li>
          <li><span class="step-num num" aria-hidden="true">3</span><h3>Avage töölaud</h3><p>Pärast kinnitamist saate avaldada vastuvõtuajad ja koolitused.</p></li>
        </ol>
        <div class="actions">
          ${btn("Ava konto", "auth", "profi", "button primary")}
          ${btn("Konto on juba olemas? Logi sisse", "auth", "profi", "text-button")}
        </div>
      </div>
      ${profilePreview()}
    </div>
    <section class="plans" aria-labelledby="plans-title">
      <h2 id="plans-title">Kontod ja hinnad</h2>
      <div class="plan-list">${plans.map(planRow).join("")}</div>
    </section>
  </section>`;
}

export function authStart(plan: string): string {
  return `<p>Valige, kuidas soovite sisse logida.</p>
    ${live ? "" : '<p class="small-print">See on näidis. Kuvatakse neljakohaline proovikood siin lehel. Telefoni ega PIN-koodi pole vaja.</p>'}
    <div class="field-stack">
      ${btn("Jätka Smart-ID-ga", "auth-start", `smart-id:${plan}`, "button primary full")}
      ${btn("Jätka Mobiil-ID-ga", "auth-start", `mobile-id:${plan}`, "button secondary full")}
    </div>
    ${live ? '<p class="small-print">Isiku kinnitamiseks suuname teid SK Authentigate’i lehele.</p>' : ""}`;
}

export function demoRegistry(plan: string, certificate: string): string {
  const clinic = plan === "kliinik", org = clinic || plan === "praksis";
  return `<div class="transaction-summary">
      <p><strong>Proovikood sobis.</strong></p>
      <p>Jätkake eeltäidetud näidisandmetega. Päris registritesse päringuid ei tehta.</p>
    </div>
    <form id="registry-form" class="field-stack">
      ${textInput("certificate", "Kutsetunnistuse number Kutseregistris", `inputmode="numeric" pattern="[0-9]{6}" value="${h(certificate)}"`)}
      ${org ? textInput("organisation", "Äriregistri registrikood", 'inputmode="numeric" pattern="[0-9]{8}" value="12345678"') : ""}
      ${clinic ? textInput("licence", "Terviseameti tegevusloa number", 'pattern="L[0-9]{5}" value="L06231"') : ""}
      <p class="field-error" role="alert" hidden></p>
      <div class="drawer-actions"><button class="button primary full" type="submit">Kontrolli ja ava töölaud</button></div>
    </form>`;
}
