import { CATEGORIES, type Product } from "../data/catalog";
import { AUDIENCES, TASKS, UNSURE } from "../data/finder";
import { productMedia } from "../data/photos";
import { data, live, store } from "../model";
import { btn, euro, h, pageHead } from "../ui";
import "./shop.css";

type Shelf = Product["category"] | "Terapeutide valik";
export const SHOP_TABS = ["Terapeutide valik", ...CATEGORIES] as const;
const audienceNames = {
  laps: "lapsed", ise: "täiskasvanud", eakas: "eakad", hooldaja: "hooldajad", asutus: "asutused",
};
const SHELVES = CATEGORIES.filter((category): category is Product["category"] => category !== "Kõik");
const fold = (text: string) => text.toLocaleLowerCase("et").normalize("NFD").replace(/\p{Diacritic}/gu, "");
const countText = (count: number) => `${count} ${count === 1 ? "vahend" : "vahendit"}`;
const slug = (text: string) => fold(text).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

/**
 * Everyday words people type for a problem, mapped to words the catalogue
 * already uses. A term expands when it starts with one of the stems (folded,
 * no diacritics); the words it expands to must start a word in the product
 * text. Only words for activities and things: diagnoses are handled
 * separately, because tools are not chosen by diagnosis.
 */
const SYNONYMS: ReadonlyArray<readonly [stems: readonly string[], words: readonly string[]]> = [
  [["soo", "soog", "suua", "toit", "lusik", "kahvl", "taldrik", "lauas"], ["lusik", "taldrik", "tass", "lauamatt", "suua"]],
  [["jook", "joog", "joom", "tass", "kruus", "loksu", "lake"], ["tass"]],
  [["kook", "toidut", "sooki"], ["kook", "purgi", "alus"]],
  [["purk", "purgi", "kaan", "pudel", "avam", "avad", "keera"], ["purgi", "avaja"]],
  [["riid", "riie", "riiet", "jope", "luku", "lukk", "tomb", "noop"], ["riie", "riid", "luku", "pael", "soki", "kingalusik"]],
  [["king", "jalan", "sok", "sukk", "pael", "sidu"], ["kinga", "soki", "pael"]],
  [["pese", "pest", "pesu", "dus", "vann", "hugieen", "puhta"], ["pesu", "pese", "vanni", "dus"]],
  [["kukk", "kukub", "tasakaal", "komist"], ["kukkuda", "vannitoa"]],
  [["pust", "tous", "voodi", "tool", "istu", "iste"], ["pusti", "tool", "voodi", "iste"]],
  [["kirjut", "joonist", "pliiats", "kasikiri", "kriidi"], ["pliiats"]],
  [["loik", "kaari", "kaarid"], ["kaari", "loika"]],
  [["haar", "kinni", "nork", "sorm", "kasi", "kaed", "kaes", "valus"], ["haarde", "haare", "kaepide", "jame", "jamed"]],
  [["meel", "unu", "malu", "maleta", "meenu"], ["meelest", "meeldetuletus", "kalender", "kell", "juhis"]],
  [["mura", "larm", "heli", "valju", "kara"], ["mura", "korvaklap", "sirm"]],
  [["rahu", "arev", "paus", "stress", "puhka", "vasi", "keskendu"], ["paus", "rahu", "liivakell", "sirm", "korvaklap"]],
  [["aeg", "aja", "kell", "taimer", "oota", "hiline"], ["kell", "taimer", "aja"]],
  [["plaan", "kava", "paev", "rutiin", "jarjekor", "kord", "hommik", "ohtu"], ["paevakava", "paevaplaan", "plaan", "jarjekorda", "nimekiri"]],
  [["kodu", "korter", "haigla", "trepp"], ["kodu", "haiglast", "ruumi"]],
  [["laps", "lapse", "beebi", "kooliel", "eelkool"], ["lapse", "lapsel"]],
  [["eaka", "eakas", "vanur", "vanaem", "vanais", "vanem", "seenior", "pension"], ["eakad", "lahedane", "lahedase"]],
  [["lasteaed", "lasteaia", "kool", "hooldekod", "asutus", "ruhm", "klass"], ["asutus"]],
  [["prindi", "printi", "pdf", "tooleht", "paber", "allalaa", "fail"], ["pdf"]],
];

/** Diagnoses people may type. Tools are chosen by what is hard, not by diagnosis. */
const DIAGNOSES = ["insult", "dement", "alzheimer", "parkinson", "autis", "adhd", "artriit", "artroos", "skleroos", "ajuhalvat", "down", "reuma", "infarkt", "luumurd", "vahk"];

/** Short words that only make a query fail; skipped when matching. */
const STOP = new Set(["ja", "ning", "ei", "on", "mul", "ma", "mu", "minu", "mina", "ta", "tal", "tema", "et", "kui", "kuidas", "abi", "raske", "jaoks", "vaja", "soovin", "soovime", "otsin", "otsime", "palun", "vahend", "vahendit", "vahendid", "midagi", "panna", "laheb", "saa", "kas", "ka", "voi", "see", "seda"]);

/** Common needs shown as one-tap searches. Each finds products in the current catalogue (checked by hand). */
const COMMON_NEEDS = [
  ["söömine", "Söömine"], ["riietumine", "Riietumine"], ["purgi avamine", "Purgi avamine"], ["pesemine", "Pesemine"],
  ["kukkumine", "Kukkumise mure"], ["pliiats", "Kirjutamine"], ["meelespidamine", "Meelespidamine"], ["müra", "Müra ja rahu"],
] as const;

/** Everyday problem sentences (from the finder) that mention a product by name. */
const PROBLEM_TEXT = new Map<string, string>();
for (const task of TASKS) for (const tool of task.tools) PROBLEM_TEXT.set(tool, `${PROBLEM_TEXT.get(tool) ?? ""} ${task.label}`);

const searchTerms = (query: string) => fold(query).split(/[\s,.;:!?„”"«»()]+/).filter((term) => term && !STOP.has(term));
const expand = (term: string) => SYNONYMS.filter(([stems]) => stems.some((stem) => term.startsWith(stem))).flatMap(([, words]) => words);
const diagnosisIn = (query: string) => searchTerms(query).some((term) => DIAGNOSES.some((name) => term.startsWith(name)));

function audienceLine(product: Product): string {
  const names = UNSURE.tools.some((tool) => tool === product.name) ? "kõik sihtrühmad" : AUDIENCES
    .filter(({ id }) => TASKS.some((task) => task.audience === id && task.tools.includes(product.name)))
    .map(({ id }) => audienceNames[id]).join(", ");
  return names ? names.charAt(0).toLocaleUpperCase("et") + names.slice(1) : "";
}

function productRow(product: Product): string {
  const audience = audienceLine(product);
  const kind = product.digital
    ? '<span class="product-kind is-pdf">PDF ise printimiseks</span>'
    : '<span class="product-kind is-object">Füüsiline toode</span>';
  const spec = [kind, h(audience), live && product.safety ? h(product.safety) : ""].filter(Boolean).join(" · ");
  return `<article class="product">
    <button class="product-thumb-btn" type="button" data-action="open-product" data-value="${h(product.id)}" aria-label="Vaata toodet ${h(product.name)}" aria-haspopup="dialog">${productMedia(product)}</button>
    <div class="product-body">
      <h3><button class="product-name" type="button" data-action="open-product" data-value="${h(product.id)}" aria-label="Vaata toodet ${h(product.name)}" aria-haspopup="dialog">${h(product.name)}</button></h3>
      <p>${h(product.reason)}</p>
      ${spec ? `<p class="product-spec">${spec}</p>` : ""}
      <button class="text-button product-more" type="button" data-action="open-product" data-value="${h(product.id)}" aria-haspopup="dialog">Vaata lähemalt</button>
    </div>
    <div class="product-buy"><strong class="num">${euro(product.cents)}</strong>
      ${btn("Lisa ostukorvi", "add-product", product.id, "button secondary small")}</div>
  </article>`;
}

function complianceNote(_products: Product[]): string {
  return "";
}

function shelf(title: Shelf, products: Product[], _showPhoto = false): string {
  const id = `shelf-${slug(title)}`;
  const showCount = title !== "Terapeutide valik";
  return `<section class="shelf" aria-labelledby="${id}">
    <div class="shelf-body">
      <header class="shelf-head"><h2 id="${id}">${h(title)}</h2>${showCount ? `<p class="num">${countText(products.length)}</p>` : ""}</header>
      <div class="product-grid">${products.map(productRow).join("")}</div>
      ${complianceNote(products)}
    </div>
  </section>`;
}

/**
 * A term matches the product's own words directly, or through its everyday
 * synonyms. The text is the name, the reason, the finder's problem sentences
 * and the audience. Shelf names are left out on purpose, so „lusikas” does
 * not bring back the whole „Söömine ja riietumine” shelf.
 */
function matches(product: Product, terms: string[]): boolean {
  const text = fold([
    product.name, product.reason, PROBLEM_TEXT.get(product.name) ?? "", audienceLine(product),
    product.digital ? "pdf prinditav tooleht" : "vahend",
  ].join(" "));
  const words = text.split(/[^\p{L}\p{N}]+/u);
  return terms.every((term) => text.includes(term) || expand(term).some((start) => words.some((word) => word.startsWith(start))));
}

function baseCatalog(pdf = store.shop.pdf): Product[] {
  const terms = searchTerms(store.shop.query);
  return data.products.filter((product) => (!pdf || product.digital) && (!terms.length || matches(product, terms)));
}

function needChips(label: string): string {
  const chips = COMMON_NEEDS.map(([term, text]) => `<button type="button" class="shop-need" data-action="shop-need" data-value="${h(term)}">${h(text)}</button>`).join("");
  return `<details class="shop-needs"><summary>${h(label)}</summary><div class="shop-choices">${chips}</div></details>`;
}

/** No results for a search: say why, offer the nearest way out, and never leave a dead end. */
function emptySearch(query: string): string {
  const { category, pdf } = store.shop;
  const inAll = category !== "Kõik" ? baseCatalog().length : 0;
  const withObjects = pdf ? baseCatalog(false).length : 0;
  const ways = [
    inAll ? btn(`Otsi kõigist kategooriatest (${inAll})`, "category", "Kõik", "text-button") : "",
    withObjects > inAll ? btn(`Näita kõiki vasteid ilma PDF-i filtrita (${withObjects})`, "shop-show-objects", "all", "text-button") : "",
  ].filter(Boolean).join("");
  const why = diagnosisIn(query)
    ? "<p>Vahendeid ei vali me diagnoosi järgi. Kirjutage, mis on igapäevaselt raske, näiteks „süüa”, „riidesse panna” või „purki avada”.</p>"
    : "<p>Kirjutage lühidalt, mis on raske, näiteks „süüa”, „pesta” või „meelest läheb”.</p>";
  return `<div class="shop-empty">
    <p class="shop-empty-title">„${h(query.trim())}” ei andnud tulemusi.</p>
    ${why}
    ${ways ? `<div class="shop-empty-ways">${ways}</div>` : ""}
    <p>Võite valida ka tegevuse otsingukasti all.</p>
    <p class="shop-empty-help">Ei tea, mis vahend sobiks? <a class="text-link" href="#leia-abi" data-nav="leia-abi">Kirjeldage muret ja leidke tegevusterapeut</a></p>
  </div>`;
}

function visibleProducts(products = baseCatalog()): Product[] {
  const { category } = store.shop;
  if (category === "Terapeutide valik") return products.filter((product) => product.featured);
  if (category === "Kõik") return products;
  return products.filter((product) => product.category === category);
}

export function shopCount(): string {
  if (live && store.availability === "loading") return "Laadime tooteid.";
  const count = visibleProducts().length;
  if (store.shop.query.trim()) return `Leitud ${countText(count)}`;
  if (store.shop.category === "Terapeutide valik") return "";
  return countText(count);
}

function productList(products: Product[], totalMatched: number): string {
  const { category, query } = store.shop;
  if (live && store.availability === "loading") return "";
  if (query.trim()) {
    const terms = searchTerms(query);
    const named = (product: Product) => terms.filter((term) => fold(product.name).includes(term)).length;
    const ranked = products.map((product, index) => ({ product, index, rank: named(product) }))
      .sort((a, b) => b.rank - a.rank || a.index - b.index).map(({ product }) => product);
    return ranked.length
      ? `<h2 class="visually-hidden">Otsingu tulemused</h2><div class="product-grid flat">${ranked.map(productRow).join("")}</div>${complianceNote(ranked)}`
      : emptySearch(query);
  }
  if (!products.length) {
    return '<p class="shop-empty">Selles valikus ei ole praegu tooteid.</p>';
  }
  if (category === "Terapeutide valik") {
    return `${shelf("Terapeutide valik", products, false)}<div class="show-products">${btn(`Vaata kõiki ${totalMatched} vahendit`, "category", "Kõik")}${btn("Küsi pakkumist asutusele", "quote", "", "text-button shop-quote-mobile")}</div>`;
  }
  if (category === "Kõik") {
    const ordered = (list: Product[]) => [...list.filter((p) => p.featured), ...list.filter((p) => !p.featured)];
    return SHELVES.map((name) => products.filter((product) => product.category === name))
      .map((list, index) => list.length ? shelf(SHELVES[index]!, ordered(list), true) : "").join("");
  }
  return shelf(category, products, true);
}

export function shopResults(): string {
  const { category, query, pdf } = store.shop;
  const matched = baseCatalog();
  const categories = SHOP_TABS.map((name) => {
    const count = name === "Kõik" ? matched.length
      : name === "Terapeutide valik" ? matched.filter((product) => product.featured).length
      : matched.filter((product) => product.category === name).length;
    return `<button type="button" data-action="category" data-value="${h(name)}" aria-pressed="${category === name}">${h(name)} <span class="num">(${count})</span></button>`;
  });
  return `<div class="shop-categories">
      <div class="segmented" role="group" aria-label="Tootekategooria">${categories.join("")}</div>
      ${query.trim() ? btn("Tühjenda otsing", "shop-clear", "", "text-button") : ""}
      ${pdf ? btn("Eemalda PDF-i filter", "shop-show-objects", "", "text-button") : ""}
    </div>
    ${productList(visibleProducts(matched), matched.length)}`;
}

export function productDetail(product: Product): string {
  const media = productMedia(product);
  const delivery = product.digital
    ? (live ? "Prinditav PDF, kohe kättesaadav" : "Prinditav PDF (näidis — faili ei saadeta)")
    : (live ? "Pakiautomaati või asutusele e-arvega" : "Näidistoode — päris tellimust ei tehta");
  return `<div class="product-detail">
    ${media ? `<div class="product-media">${media}</div>` : ""}
    <div class="product-price"><strong class="num">${euro(product.cents)}</strong><span>${delivery}</span></div>
    <section><h3>Miks tegevusterapeudid soovitavad</h3><p>${h(product.reason)}</p></section>
    <section><h3>Mis te saate</h3><p>${product.digital
      ? "Saate PDF-faili, mille prindite ise. Pakki teile ei saadeta."
      : "Saate füüsilise toote. Kui te pole kindel, kas mõõt või kuju sobib, küsige enne ostu tegevusterapeudilt nõu."}</p></section>
    <section><h3>Kellele see ei sobi</h3><p>${h(product.caution)}</p></section>
    ${product.reviewer ? `<p class="signed">Soovituse kinnitas <strong>${h(product.reviewer)}</strong>.</p>` : ""}
    <section class="product-safety"><h3>Tooteohutus ja märgistus</h3><p>${h(product.safety)}</p></section>
    <footer class="drawer-actions">
      ${btn("Lisa ostukorvi", "add-product", product.id, "button primary full")}
      ${btn("Küsi pakkumist asutusele", "quote", product.id, "button secondary full")}
    </footer>
  </div>`;
}

export function shopView(): string {
  const { query, pdf } = store.shop;
  return `<section class="page shop-page">
    <div class="wrap">
      ${pageHead(
        "Abivahendite e-pood",
        "Siit leiate abivahendeid ja prinditavaid töölehti. Vaadake enne ostu, kellele vahend sobib.",
        btn("Küsi pakkumist asutusele", "quote"),
      )}
      <div class="shop-tools">
        <label class="shop-search-label" for="shop-search">Otsi vahendit</label>
        <input type="search" id="shop-search" class="shop-search" value="${h(query)}" autocomplete="off" maxlength="60" placeholder="Mida on raske teha?" aria-describedby="shop-search-hint">
        <p class="shop-search-hint" id="shop-search-hint">Kirjutage näiteks „purgiavaja” või „purki avada”.</p>
        <label class="check-line" for="shop-pdf"><input id="shop-pdf" type="checkbox" data-shop-filter="pdf"${pdf ? " checked" : ""}> Ainult prinditavad PDF-id</label>
        <p class="shop-count" role="status">${h(shopCount())}</p>
        ${needChips("Otsi igapäevase tegevuse järgi")}
      </div>
      <div id="shop-results" tabindex="-1">${shopResults()}</div>
      <aside class="help-panel shop-technology" aria-label="Tehnoloogia abil kauem kodus">
        <div>
          <h2>Otsite häirenuppu, öövalgust või pliidivalvurit?</h2>
          <p>Vaadake kodutehnoloogia lahendusi, mis aitavad üksi elaval inimesel kodus kauem toime tulla.</p>
        </div>
        <a class="button secondary" href="#tehnoloogia" data-nav="tehnoloogia">Tehnoloogia abil kauem kodus</a>
      </aside>
    </div>
  </section>`;
}
