import { TECH_PHOTOS } from "../data/photos";
import { btn, nav } from "../ui";

export function koduKohandamineView(): string {
  return `<section class="page wrap">
    <div class="tech-hero">
      <header class="tech-hero-copy">
        <h1 id="page-title" tabindex="-1">Kodu kohandamine</h1>
        <p class="lead">Kas välisuksest on raske sisse saada või jäävad köögis vajalikud asjad käeulatusest välja? Koos tegevusterapeudiga saate läbi mõelda, mida kodus muuta, et saaksite igapäevaseid asju ise teha.</p>
        <div class="tech-principle">
          <h2>Mis toimub koduvisiidil?</h2>
          <p>Teie valite, millist tegevust soovite näidata. Terapeut vaatab koos teiega, kus tekib raskus. Vahel piisab mööbli ümbertõstmisest. Kui vaja, arutate ka abivahendeid või suuremaid ümberehitusi.</p>
        </div>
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
    <section class="tech-support" aria-labelledby="rooms-title">
      <h2 id="rooms-title">Mida saaks kodus muuta?</h2>
      <div class="tech-support-body">
        <details class="tech-prep">
          <summary>Esikus on rulaatoriga kitsas</summary>
          <p>Vaadake koos terapeudiga, kuhu uks avaneb ja kui palju ruumi jääb pööramiseks. Kas jalatsiriiulile leiduks teine koht?</p>
        </details>
        <details class="tech-prep">
          <summary>Pesema minnes on raske üle vanniserva astuda</summary>
          <p>Arutage terapeudiga, milline osa liigutusest on kõige raskem. Koos saate hinnata, kas teie vannituppa sobiks vanniiste või vajab pesemiskoht ümberehitust.</p>
        </details>
        <details class="tech-prep">
          <summary>Köögis jäävad nõud liiga kõrgele</summary>
          <p>Mõelge, mida kasutate igal hommikul. Kas tass, kohvipurk ja lusikas võiksid olla kõrvuti sellisel kõrgusel, et ulatuksite nendeni ka istudes?</p>
        </details>
        <details class="tech-prep">
          <summary>Laps vajab riietumisel iga kord abi</summary>
          <p>Vaadake, millise sammu juures laps abi küsib. Kui ta ei ulatu oma asjadeni, võib proovida madalamat nagi või panna riided selgapaneku järjekorras käeulatusse.</p>
        </details>
        ${nav("tehnoloogia", "Vaata ka kodus abiks olevaid seadmeid")}
      </div>
    </section>
  </section>`;
}
