import { TRAINING_AUDIENCES, type Course } from "../data/catalog";
import { coursePhotoFor, portrait } from "../data/photos";
import { courseEligible, courseIsPast, data, live, moveMonth, store, today } from "../model";
import { btn, euro, fullDate, h, pageHead } from "../ui";

const monthName = new Intl.DateTimeFormat("et-EE", { month: "long", year: "numeric", timeZone: "UTC" });
const monthOnly = new Intl.DateTimeFormat("et-EE", { month: "long", timeZone: "UTC" });
const capitalize = (text: string) => text.charAt(0).toLocaleUpperCase("et") + text.slice(1);
const MONTH_GENITIVE = ["jaanuari", "veebruari", "märtsi", "aprilli", "mai", "juuni", "juuli", "augusti", "septembri", "oktoobri", "novembri", "detsembri"];
const WEEKDAYS = ["pühapäev", "esmaspäev", "teisipäev", "kolmapäev", "neljapäev", "reede", "laupäev"];
const MONTHS = ["jaan", "veebr", "märts", "apr", "mai", "juuni", "juuli", "aug", "sept", "okt", "nov", "dets"];
const startTime = (course: Course) => course.time.split(/[–-]/)[0]?.trim() ?? "";
const priceText = (course: Course) => course.cents ? euro(course.cents) : "Tasuta";
const hoursText = (hours: number) => `${hours} ${hours === 1 ? "akadeemiline tund" : "akadeemilist tundi"}`;
const weekday = (iso: string) => WEEKDAYS[new Date(`${iso}T12:00Z`).getUTCDay()] ?? "";
const formatName = (course: Course) => course.county ? "Kohapeal" : "Veebis";
const formatTag = (course: Course) => `<span class="format-tag ${course.county ? "physical" : "online"}">${formatName(course)}</span>`;
const placeText = (course: Course) => course.place === formatName(course) ? "" : course.place;
const byStart = (a: Course, b: Course) => a.date.localeCompare(b.date) || a.time.localeCompare(b.time);

function statusText(course: Course): string {
  if (courseIsPast(course)) return "Toimunud";
  return course.seats ? `${course.seats} ${course.seats === 1 ? "vaba koht" : "vaba kohta"}` : "Kohad täis";
}

export function courseDetail(course: Course): string {
  const teacher = data.providers.find((person) => person.name === course.teacher);
  const open = courseEligible(course);
  const past = courseIsPast(course);
  return `<img class="photo course-photo" src="${coursePhotoFor(course)}" alt="" width="800" height="450">
  <div class="course-detail">
    <p class="course-type">${formatTag(course)} <span>${h(course.audience)}</span></p>
    <h2>${h(course.title)}</h2>
    <p>${h(course.description)}</p>
    <div class="course-price"><strong class="num">${priceText(course)}</strong><span class="course-seats num${open ? "" : " is-full"}">${statusText(course)}</span></div>
    ${open ? btn("Registreeru koolitusele", "register", course.id, "button primary full") : `<p class="caption">${past ? "See koolitus on juba toimunud." : "Sellele koolitusele ei ole praegu vabu kohti."}</p>`}
    <dl class="detail-list">
      <div><dt>Millal</dt><dd class="num">${capitalize(weekday(course.date))}, ${fullDate(course.date)} kell ${h(course.time)}</dd></div>
      <div><dt>Toimumiskoht</dt><dd>${h(course.place)}</dd></div>
      <div><dt>Maht</dt><dd class="num">${hoursText(course.hours)}</dd></div>
      ${course.audience === "Spetsialistid" ? `<div><dt>EHIS</dt><dd>${h(course.ehis)}</dd></div>` : ""}
    </dl>
    <div class="teacher">${portrait(teacher ?? { id: course.teacher, name: course.teacher }, 48)}<div><span>Koolitaja</span><strong>${h(course.teacher)}</strong></div></div>
    <div class="course-detail-foot">
      ${btn("Telli oma asutusele", "training-inquiry", course.id, "text-button")}
    </div>
  </div>`;
}

function agendaRow(course: Course, active: boolean): string {
  const day = weekday(course.date);
  const place = placeText(course);
  const status = statusText(course);
  const open = courseEligible(course);
  const label = [course.title, `${day}, ${fullDate(course.date)}`, course.time, formatName(course), place, priceText(course), status].filter(Boolean).join(", ");
  return `<button type="button" class="overview-course" data-action="agenda-course" data-value="${h(course.id)}" aria-pressed="${active}" aria-label="${h(label)}">
    <span class="overview-date num"><b>${Number(course.date.slice(8, 10))}</b> <span>${MONTHS[Number(course.date.slice(5, 7)) - 1] ?? ""}</span></span>
    <span class="overview-course-text"><strong>${h(course.title)}</strong>
      <span class="agenda-when num">${capitalize(day)}, ${h(course.time)}</span>
      <span class="agenda-where">${formatTag(course)} ${h(place)}</span></span>
    <span class="overview-price num">${priceText(course)} <small class="agenda-seats${open ? "" : " is-full"}">${status}</small></span>
  </button>`;
}

/** The closest upcoming course with free seats for the chosen audience, preferring one after the given month. */
function nearestOpen(month: string, audience: string): Course | undefined {
  const upcoming = data.courses.filter((course) => courseEligible(course) && (audience === "Kõik" || course.audience === audience)).sort(byStart);
  return upcoming.find((course) => course.date.slice(0, 7) > month) ?? upcoming[0];
}

/** An empty month names the closest upcoming suitable course and offers one click towards it. */
function emptyMonth(): string {
  const { month, audience } = store.calendar;
  if (live && store.availability !== "fresh" && !data.courses.length) {
    return `<div class="calendar-empty"><p>${store.availability === "loading" ? "Laadime koolitusi." : "Koolitusi ei õnnestunud laadida."}</p>${store.availability === "stale" ? btn("Proovi uuesti", "retry-public", "", "text-button") : ""}</div>`;
  }
  const all = audience === "Kõik";
  const nearest = nearestOpen(month, audience);
  const others = all ? 0 : data.courses.filter((course) => course.date.startsWith(month) && courseEligible(course)).length;
  const nextMonth = nearest?.date.startsWith(moveMonth(month, 1));
  return `<div class="calendar-empty">
    <h3>${all ? "Sel kuul koolitusi ei ole" : "Sel kuul selle sihtrühma koolitusi ei ole"}</h3>
    <p>${nearest ? `Lähim ${all ? "" : "sobiv "}tulevane koolitus on <strong>${h(nearest.title)}</strong>, ${fullDate(nearest.date)}.` : "Uusi aegu praegu kalendris ei ole. Koolituse saate tellida ka oma asutusse."}</p>
    ${nearest || others ? `<div class="calendar-empty-actions">
      ${nearest ? nextMonth ? btn("Vaata järgmist kuud", "month", "1", "button primary small") : btn("Ava lähim koolitus", "calendar-course", nearest.id, "button primary small") : ""}
      ${others ? btn("Näita kõiki sihtrühmi", "training-audience", "Kõik", "button secondary small") : ""}
    </div>` : ""}
  </div>`;
}

/** A month whose courses are all full or already held points straight to the next course with free seats. */
function noOpenSeats(courses: Course[]): string {
  if (store.availability !== "fresh" || courses.some((course) => courseEligible(course))) return "";
  const { month, audience } = store.calendar;
  const all = audience === "Kõik";
  const allPast = courses.every((course) => courseIsPast(course));
  const nearest = nearestOpen(month, audience);
  const othersOpen = !all && !nearest && data.courses.some((course) => courseEligible(course));
  return `<div class="calendar-empty">
    <h3>${allPast ? "Selle kuu koolitused on juba toimunud" : "Selle kuu koolitustel ei ole praegu vabu kohti"}</h3>
    <p>${nearest ? `Lähim ${all ? "" : "sobiv "}koolitus, kus on vabu kohti: <strong>${h(nearest.title)}</strong>, ${weekday(nearest.date)}, ${fullDate(nearest.date)}.` : "Uusi vabade kohtadega aegu praegu kalendris ei ole. Koolituse saate tellida ka oma asutusse."}</p>
    ${nearest || othersOpen ? `<div class="calendar-empty-actions">
      ${nearest ? btn("Ava lähim vaba koolitus", "calendar-course", nearest.id, "button primary small") : ""}
      ${othersOpen ? btn("Näita kõiki sihtrühmi", "training-audience", "Kõik", "button secondary small") : ""}
    </div>` : ""}
  </div>`;
}

function monthSummary(courses: Course[]): string {
  const total = `${courses.length} ${courses.length === 1 ? "koolitus" : "koolitust"}`;
  if (!courses.length || store.availability !== "fresh") return total;
  const open = courses.filter((course) => courseEligible(course)).length;
  if (!open || open === courses.length) return total;
  return `${total}, vabu kohti ${open} koolitusel`;
}

export function calendarView(): string {
  const { month, audience, selected } = store.calendar;
  const courses = data.courses.filter((course) => course.date.startsWith(month) && (audience === "Kõik" || course.audience === audience))
    .sort(byStart);
  const active = courses.find((course) => course.id === selected) ?? courses.find((course) => courseEligible(course)) ?? courses[0];
  const date = new Date(`${month}-01T12:00Z`);
  const prevMonthLabel = capitalize(monthOnly.format(new Date(`${moveMonth(month, -1)}-01T12:00Z`)));
  const nextMonthLabel = capitalize(monthOnly.format(new Date(`${moveMonth(month, 1)}-01T12:00Z`)));
  const monthLabel = capitalize(monthName.format(date));
  const genitive = capitalize(MONTH_GENITIVE[date.getUTCMonth()] ?? "");
  const now = today();
  const firstDay = (date.getUTCDay() + 6) % 7;
  const monthDays = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0)).getUTCDate();
  const cellCount = Math.ceil((monthDays + firstDay) / 7) * 7;
  const days = Array.from({ length: cellCount }, (_, index) => {
    const cell = new Date(date);
    cell.setUTCDate(index - firstDay + 1);
    const iso = cell.toISOString().slice(0, 10);
    const events = courses.filter((course) => course.date === iso);
    const inMonth = iso.startsWith(month);
    return `<div class="calendar-cell ${inMonth ? "" : "outside"} ${active?.date === iso ? "active-day" : ""} ${iso === now ? "is-today" : ""}" role="cell">
      <time datetime="${iso}" aria-label="${fullDate(iso)}"${iso === now ? ' aria-current="date"' : ""}>${cell.getUTCDate()}</time>
      ${events.map((course) => `<button type="button" class="calendar-event ${course.county ? "physical" : "online"}" data-action="select-course" data-value="${h(course.id)}" aria-pressed="${course.id === active?.id}"
      aria-label="${h(`${course.title}, ${fullDate(iso)}, ${course.time}, ${formatName(course)}`)}" title="${h(course.title)}"><span>${h(course.short)}</span><span class="compact-event" aria-hidden="true">${h(course.compact ?? course.short)}</span><small>${h(startTime(course))}</small></button>`).join("")}
    </div>`;
  });
  return `<section class="page calendar-page has-band">
    <div class="wrap">
    ${pageHead("Koolituskalender", "Praktilised koolitused omastehooldajatele, lasteaedadele, koolidele, hooldekodudele ja spetsialistidele. Kohapeal eri paigus Eestis või veebis.")}
    <p class="calendar-filter-label" id="training-audience-label">Kellele koolitust otsite?</p>
    <div class="segmented" role="group" aria-labelledby="training-audience-label">${TRAINING_AUDIENCES.map((value) =>
      `<button type="button" data-action="training-audience" data-value="${h(value)}" aria-pressed="${audience === value}">${h(value)}</button>`).join("")}</div>
    <div class="calendar-layout">
      <section class="calendar" aria-labelledby="month-title">
        <div class="calendar-top">
          <div><h2 id="month-title">${h(monthLabel)}</h2><p>${monthSummary(courses)}</p></div>
          <div class="month-actions">
            <button type="button" class="button secondary small" data-action="month" data-value="-1" aria-label="Eelmine kuu: ${h(prevMonthLabel)}">← ${h(prevMonthLabel)}</button>
            <button type="button" class="button secondary small" data-action="month" data-value="1" aria-label="Järgmine kuu: ${h(nextMonthLabel)}">${h(nextMonthLabel)} →</button>
          </div>
        </div>
        ${courses.length ? noOpenSeats(courses) : emptyMonth()}
        ${courses.length ? `<div class="agenda mobile-first-agenda">
          <h3>${h(genitive)} koolitused</h3>
          ${courses.map((course) => agendaRow(course, course.id === active?.id)).join("")}
        </div>` : ""}
        <div class="calendar-table-wrap" role="table" aria-label="${h(monthLabel)}">
          <div class="calendar-grid weekdays" role="row">${["E","T","K","N","R","L","P"].map((day) => `<span role="columnheader">${day}</span>`).join("")}</div>
          ${Array.from({ length: cellCount / 7 }, (_, week) => `<div class="calendar-grid calendar-row" role="row">${days.slice(week * 7, week * 7 + 7).join("")}</div>`).join("")}
        </div>
        <div class="calendar-legend"><span><i></i> Kohapeal</span><span><i></i> Veebis</span></div>
      </section>
      <section class="calendar-detail" id="calendar-detail" tabindex="-1" aria-label="Koolituse üksikasjad">${active ? courseDetail(active) : "<h2>Koolituse üksikasjad</h2><p>Valige kuu või sihtrühm, kus on tulevasi koolitusi.</p>"}</section>
    </div>
    </div>
    <section class="band band-oat page-band" aria-labelledby="house-title"><div class="wrap band-cta">
      <div><h2 id="house-title">Koolitus teie majas</h2><p>Tuleme teie lasteaeda, kooli või hooldekodusse. Arve saadame e-arvena teie asutuse registrikoodi alusel.</p></div>
      ${btn("Telli koolitus oma asutusele", "training-inquiry", "", "button primary")}
    </div></section>
  </section>`;
}
