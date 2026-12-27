import { CATEGORIES, type Product } from "../data/catalog";
import { AUDIENCES, TASKS, UNSURE } from "../data/finder";
import { PHOTOS, productMedia } from "../data/photos";
import { data, live, store } from "../model";
import { btn, euro, h, pageHead } from "../ui";

type Shelf = Product["category"] | "Terapeutide valik";
export const SHOP_TABS = ["Terapeutide valik", ...CATEGORIES] as const;
const audienceNames = {
  laps: "lapsed", ise: "täiskasvanud", eakas: "eakad", hooldaja: "hooldajad", asutus: "asutused",
};
/** Shelf photos illustrate a category, never a single product. */
const SHELF_PHOTOS: Record<Product["category"], string> = {
  "Söömine ja riietumine": PHOTOS.tileCeramic,
  "Käed ja kirjutamine": PHOTOS.tilePencilsA,
  "Päevakava ja rahu": PHOTOS.tileTea,
  "Asutuste komplektid": PHOTOS.tilePencilsB,
};
const SHELVES = CATEGORIES.filter((category): category is Product["category"] => category !== "Kõik");
const fold = (text: string) => text.toLocaleLowerCase("et").normalize("NFD").replace(/\p{Diacritic}/gu, "");
const countText = (count: number) => `${count} ${count === 1 ? "vahend" : "vahendit"}`;
const slug = (text: string) => fold(text).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

function audienceLine(product: Product): string {
  const names = UNSURE.tools.some((tool) => tool === product.name) ? "kõik sihtrühmad" : AUDIENCES
    .filter(({ id }) => TASKS.some((task) => task.audience === id && task.tools.includes(product.name)))
    .map(({ id }) => audienceNames[id]).join(", ");
  return names ? names.charAt(0).toLocaleUpperCase("et") + names.slice(1) : "";
}

function productRow(product: Product): string {
  const audience = audienceLine(product);
  const spec = [product.digital ? "<span>Prinditav PDF</span>" : "", h(audience), live && product.safety ? h(product.safety) : ""].filter(Boolean).join(" · ");
  return `<article class="product">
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

function shelf(title: Shelf, products: Product[], showPhoto = true): string {
  const id = `shelf-${slug(title)}`;
  const photo = showPhoto && title !== "Terapeutide valik" ? SHELF_PHOTOS[title] : "";
  const showCount = title !== "Terapeutide valik";
  return `<section class="shelf" aria-labelledby="${id}">
    ${photo ? `<figure class="shelf-lead"><img class="photo" src="${photo}" alt="" width="560" height="700"><figcaption class="caption">Kategooria foto on illustreeriv.</figcaption></figure>` : ""}
    <div class="shelf-body">
      <header class="shelf-head"><h2 id="${id}">${h(title)}</h2>${showCount ? `<p class="num">${countText(products.length)}</p>` : ""}</header>
      <div class="product-grid">${products.map(productRow).join("")}</div>
      ${complianceNote(products)}
    </div>
  </section>`;
}

function matches(product: Product, terms: string[]): boolean {
  const text = fold([product.name, product.reason, product.category, product.digital ? "pdf prinditav" : "", audienceLine(product)].join(" "));
  return terms.every((term) => text.includes(term));
}

function baseCatalog(): Product[] {
  const { query, pdf } = store.shop;
  const terms = fold(query).split(/\s+/).filter(Boolean);
  return data.products.filter((product) => (!pdf || product.digital) && (!terms.length || matches(product, terms)));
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
    return products.length
      ? `<h2 class="visually-hidden">Otsingu tulemused</h2><div class="product-grid flat">${products.map(productRow).join("")}</div>${complianceNote(products)}`
      : `<p class="shop-empty">„${h(query.trim())}” ei andnud tulemusi. Proovige lühemat sõna või valige teine kategooria.</p>`;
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
      ${pdf ? '<label class="text-button" for="shop-pdf">Eemalda PDF-i filter</label>' : ""}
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
        "Tegevusterapeutide valitud abivahendid ja prinditavad töölehed. Iga toote juures on kirjas, miks seda soovitame ja kellele see ei sobi.",
        btn("Küsi pakkumist asutusele", "quote"),
      )}
      <div class="shop-tools">
        <label class="shop-search-label" for="shop-search">Otsi vahendit</label>
        <input type="search" id="shop-search" class="shop-search" value="${h(query)}" autocomplete="off" maxlength="60" placeholder="Näiteks lusikas või päevakava">
        <label class="check-line" for="shop-pdf"><input id="shop-pdf" type="checkbox" data-shop-filter="pdf"${pdf ? " checked" : ""}> Ainult prinditavad PDF-id</label>
        <p class="shop-count" role="status">${h(shopCount())}</p>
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
