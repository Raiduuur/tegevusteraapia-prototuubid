import { TECH_PHOTOS } from "../data/photos";
import { btn, nav } from "../ui";

export function koduKohandamineView(): string {
  return `<section class="page wrap">
    <div class="tech-hero">
      <header class="tech-hero-copy">
        <h1 id="page-title" tabindex="-1">Kodu kohandamine tegevusterapeudi abiga</h1>
        <p class="lead">Kas kodus liikumine, pesemine või toiduvalmistamine on muutunud keeruliseks? Tegevusterapeut aitab välja selgitada, mis igapäevatoiminguid raskendab. Koos leiate lahendused, mis aitavad teil kodus turvalisemalt ja iseseisvamalt toime tulla.</p>
        <div class="actions">
          ${btn("Vaata koduvisiitide aegu", "home-visits", "", "button primary")}
          ${btn("Kuidas abi küsida?", "conversation", "", "text-button")}
        </div>
      </header>
      <figure class="tech-hero-media">
        <img class="photo tech-hero-photo" src="${TECH_PHOTOS.andurid}" alt="Madalad seinavalgustid valgustavad teed voodi juurest esikusse." width="560" height="420">
        <figcaption class="caption">Öösel võib teed vannituppa valgustada mahe tuli põranda lähedal.</figcaption>
      </figure>
    </div>
    <section class="tech-support" aria-labelledby="visit-title">
      <h2 id="visit-title">Mis toimub koduvisiidil?</h2>
      <div class="tech-support-body">
        <p>Tegevusterapeut tutvub teie kodu ja igapäevaste harjumustega. Teie valite, milliseid tegevusi soovite näidata ja mille puhul abi vajate.</p>
        <ul>
          <li>Kas pääsete välisuksest sisse ja saate tubade vahel liikuda ka abivahendiga?</li>
          <li>Kas saate ise voodist tõusta ja voodisse heita?</li>
          <li>Kas vannitoas on turvaline pesta ja tualetti kasutada?</li>
          <li>Kas ulatute köögis vajalike nõude ja toiduaineteni?</li>
          <li>Kas saate iseseisvalt riietuda ja muude igapäevatoimingutega hakkama?</li>
        </ul>
        <p>Terapeut vaatab üle ka valgustuse, põrandakatted, lävepakud ja mööbli paigutuse ning hindab kukkumisohtu.</p>
      </div>
    </section>
    <section class="tech-support" aria-labelledby="rooms-title">
      <h2 id="rooms-title">Mida saab kodus muuta?</h2>
      <div class="tech-support-body">
        <p>Kodu kohandamiseks pole alati vaja remonti. Vahel piisab mööbli ümberpaigutamisest, esemete käeulatusse tõstmisest või sobivast abivahendist.</p>
        <details class="tech-prep">
          <summary>Esikus on rulaatoriga kitsas</summary>
          <p>Tõstke jalatsiriiul vajadusel mujale, eemaldage liigsed esemed ja kontrollige, kas uks avaneb piisavalt laialt.</p>
        </details>
        <details class="tech-prep">
          <summary>Pesema minnes on raske üle vanniserva astuda</summary>
          <p>Abiks võib olla vannilaud või tugikäepide. Koos terapeudiga saate hinnata ka võimalust asendada vann dušinurgaga.</p>
        </details>
        <details class="tech-prep">
          <summary>Köögis jäävad nõud liiga kõrgele</summary>
          <p>Tõstke sagedamini kasutatavad nõud käeulatusse. Vajadusel paigutage riiulid madalamale või kasutage väljatõmmatavaid sahtleid.</p>
        </details>
        <details class="tech-prep">
          <summary>Laps vajab riietumisel iga kord abi</summary>
          <p>Kohandage riietumisala lapse pikkuse ja oskuste järgi. Abiks on madalad nagid, kergesti avatavad sahtlid ja istumispink.</p>
        </details>
        <details class="tech-prep">
          <summary>Öösel on raske turvaliselt liikuda</summary>
          <p>Paigaldage liikumisanduriga öövalgustid voodi juurde ja teele vannituppa. Eemaldage liikumisteelt lahtised vaibad ja juhtmed.</p>
        </details>
      </div>
    </section>
    <section class="tech-support" aria-labelledby="solutions-title">
      <h2 id="solutions-title">Milliseid lahendusi tegevusterapeut soovitab?</h2>
      <div class="tech-support-body">
        <p>Soovitused sõltuvad teie vajadustest ja kodu võimalustest.</p>
        <ul>
          <li><strong>Liikumine</strong> – käsipuud, kaldteed, lävepakkude eemaldamine või ukseavade laiendamine.</li>
          <li><strong>Vannituba</strong> – tugikäepidemed, dušitool, vannilaud või kõrgendatud WC-pott.</li>
          <li><strong>Köök</strong> – madalamad riiulid, väljatõmmatavad sahtlid ja ergonoomilised köögitarvikud.</li>
          <li><strong>Magamistuba</strong> – sobiva kõrgusega voodi ja voodist tõusmist hõlbustavad abivahendid.</li>
          <li><strong>Igapäevatoimingud</strong> – riietumisabivahendid, haaratsid ja muud igapäevaelu lihtsustavad vahendid.</li>
          <li><strong>Turvalisus</strong> – parem valgustus ja libisemiskindlad põrandakatted.</li>
        </ul>
        ${nav("tehnoloogia", "Vaata ka kodus abiks olevaid seadmeid")}
      </div>
    </section>
  </section>`;
}
