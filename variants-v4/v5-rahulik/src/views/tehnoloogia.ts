import { SKA_AIDS_URL } from "../data/finder";
import { PHOTOS, TECH_PHOTOS } from "../data/photos";
import { btn, h, nav } from "../ui";

/** Home technology topics. The id travels with the „tech-inquiry“ action so the consultation drawer pre-selects it. */
export const TECH_TOPICS = [
  {
    id: "hairenupp",
    situation: "Kui telefonini on raske jõuda",
    title: "Häirenupp ja abi kutsumine",
    summary: "Randmel või kaelas kantav veekindel nupp võimaldab abi kutsuda ühe vajutusega ka duši all või kukkudes, ilma toru tõstmata.",
    examples: "Veekindel häirenupp vannituppa · kahepoolse kõnega kodujaam · lähedasele või valvekeskusesse helistav nupp",
    question: "Enne valikut mõelge läbi, kes häireteate saab ja mida ta siis teeb.",
    cta: "Küsi häirenupu kohta",
  },
  {
    id: "andurid",
    situation: "Kui liikumine öösel või üksi olles teeb muret",
    title: "Kukkumis- ja liikumisandurid",
    summary: "Öövalgus süttib voodist tõustes ise ning liikumisandur annab lähedasele märku, kui hommikul pole harjumuspärasel ajal liigutud. Kaamerat selleks vaja ei ole.",
    examples: "Liikumisanduriga öövalgus teekonnal vannituppa · voodi- või põrandaandur · kukkumist märkav randmepael",
    question: "Koduvisiidil vaatame üle, kus liikumisteel tekib kõige suurem komistamisoht.",
    cta: "Küsi andurite kohta",
  },
  {
    id: "ravimid",
    situation: "Kui pole kindel, kas tänased rohud on võetud",
    title: "Ravimite meeldetuletus",
    summary: "Päevade kaupa jaotatud ravimikarp ja õigel ajal kostev helisignaal aitavad vältida vahelejäänud või topelt võetud annust.",
    examples: "Hommiku- ja õhtulahtritega nädalakarp · helisignaaliga ravimijaotur · meeldetuletus kellal või telefonis",
    question: "Ravimite võtmise korra lepite alati kokku arsti või apteekriga.",
    cta: "Küsi ravimikarbi kohta",
  },
  {
    id: "ohutus",
    situation: "Kui pliit kipub sisse ununema või välisuks teeb muret",
    title: "Kodu ohutus köögis ja uksel",
    summary: "Pliidivalvur lülitab ülekuumenenud või unustatud pliidi ise välja, vee- ja vinguandur annavad valju märguande ning pildiga uksekell näitab, kes ukse taga on.",
    examples: "Automaatne pliidivalvur · veelekke- ja vinguandur · ekraaniga uksekell või koodlukk abistajale",
    question: "Tihti piisab ühest pliidivalvurist, et pere saaks toidutegemise pärast rahulikum olla.",
    cta: "Küsi pliidivalvuri kohta",
  },
  {
    id: "malu",
    situation: "Kui nädalapäevad ja kellaajad kipuvad segi minema",
    title: "Kell, kalender ja meeldetuletused",
    summary: "Suur selge kirjaga kell, mis näitab ka nädalapäeva ja päevaaega (hommik, päev, õhtu), ning tuttava häälega meeldetuletus aitavad päevas järge pidada.",
    examples: "Suure kirjaga päevakell · tuttava häälega lindistatud meeldetuletus · helisignaaliga võtmeleidja",
    question: "Paigutame meeldetuletused kohta, kuhu inimene niigi päeva jooksul vaatab.",
    cta: "Küsi kella ja meeldetuletuste kohta",
  },
  {
    id: "suhtlus",
    situation: "Kui nutitelefon on liiga väike või keeruline",
    title: "Lihtne suhtlus ja kaugabi",
    summary: "Suurte nuppude ja fotodega telefoniga helistab inimene lähedasele ise. Ühe puudutusega videokõne ekraan hoiab kontakti ka siis, kui käed värisevad või nägemine on kehvem.",
    examples: "Fotonuppudega laua- või mobiiltelefon · ühe puudutusega videokõne tahvelarvutil · kaugabi seadistamiseks",
    question: "Oluline on proovida, kas nupud on käele ja silmale piisavalt selged.",
    cta: "Küsi telefoni kohta",
  },
] as const;

const STEPS = [
  { title: "Vaatame üle kodu ja harjumused", text: "Räägime, mis on kodus raske ja mis sujub hästi. Koduvisiidil käime läbi teekonnad voodist vannituppa ja kööki." },
  { title: "Valime ainult vajaliku", text: "Kallis või liiga keeruline seade jääb sageli kappi seisma. Soovitame üht-kaht lihtsat abilist, mida inimene ka päriselt kasutab." },
  { title: "Proovime seadme koos läbi", text: "Harjutame rahulikult nii inimese enda kui lähedasega, kuni nupud, helid ja teavitused on täiesti selged." },
] as const;

function topicRow(topic: (typeof TECH_TOPICS)[number]): string {
  const titleId = `tech-${topic.id}`;
  const photo = TECH_PHOTOS[topic.id];
  return `<article class="tech-item" aria-labelledby="${titleId}">
    ${photo ? `<img class="photo tech-item-photo" src="${photo}" alt="" width="560" height="420">` : ""}
    <p class="tech-situation">${h(topic.situation)}</p>
    <h3 id="${titleId}">${h(topic.title)}</h3>
    <p class="tech-summary">${h(topic.summary)}</p>
    <p class="tech-examples-inline"><span>Näiteks:</span> ${h(topic.examples)}</p>
    <p class="tech-question">${h(topic.question)}</p>
    ${btn(topic.cta, "tech-inquiry", topic.id, "text-button")}
  </article>`;
}

export function tehnoloogiaView(): string {
  return `<section class="page has-band tech-page">
    <div class="wrap tech-hero">
      <header class="tech-hero-copy">
        <h1 id="page-title" tabindex="-1">Tehnoloogia abil kauem kodus</h1>
        <p class="lead">Kas teie lähedane kardab üksi kodus kukkuda või unustab vahel ravimeid võtta? Häirenupp, öövalgus või pliidivalvur aitab üksi elaval inimesel kodus kauem iseseisvalt hakkama saada.</p>
        <div class="tech-principle">
          <h2>Otsustab inimene, kes selles kodus elab</h2>
          <p>Tegevusterapeut aitab leida ühe-kaks lihtsat lahendust, mis sobivad inimese igapäevaste harjumustega. Lepime koos kokku, milliseid seadmeid inimene soovib ja kes nende teateid näeb.</p>
        </div>
      </header>
      <figure class="tech-hero-media">
        <img class="photo tech-hero-photo" src="${PHOTOS.techHero}" alt="Eakas naine valab koduköögis rahulikult teed, randmel diskreetne häirenupp" width="960" height="540">
      </figure>
    </div>
    <section class="band band-mist tech-topics" aria-labelledby="tech-topics-title">
      <div class="wrap">
        <header class="tech-head">
          <h2 id="tech-topics-title">Mis kodus muret teeb?</h2>
          <p class="lead">Kõike korraga vaja ei ole. Alustage ühest murest, mis praegu igapäevaelu kõige rohkem segab.</p>
        </header>
        <div class="tech-list">${TECH_TOPICS.map(topicRow).join("")}</div>
        <p class="tech-safety">Ükski seade ei asenda hädaabi. Kui elu või tervis on ohus, helistage <a href="tel:112">112</a>.</p>
      </div>
    </section>
    <section class="band tech-process" aria-labelledby="tech-process-title">
      <div class="wrap">
        <h2 id="tech-process-title">Kuidas tegevusterapeut aitab valida?</h2>
        <ol class="steps">
          ${STEPS.map((step, index) => `<li><span class="step-num num" aria-hidden="true">${index + 1}</span><h3>${h(step.title)}</h3><p>${h(step.text)}</p></li>`).join("")}
        </ol>
        <div class="tech-support">
          <h3>Kust küsida rahalist tuge?</h3>
          <div class="tech-support-body">
            <p>Häirenuputeenuse ja kodu kohandamise kohta küsige oma kohaliku omavalitsuse sotsiaaltöötajalt. Võimalused ja tingimused on omavalitsuseti erinevad.</p>
            <p>Osa abivahendeid saab osta või üürida riigi soodustusega Sotsiaalkindlustusameti (SKA) kaudu. Riigi soodustuse saamiseks on üldjuhul vaja abivahendi vajadust kinnitavat tõendit ja isikut tõendavat dokumenti. Kõik nutiseadmed soodustuse alla ei kuulu.</p>
            <a class="text-link" href="${SKA_AIDS_URL}" target="_blank" rel="noreferrer">Loe abivahendi soodustusest SKA lehel</a>
          </div>
        </div>
      </div>
    </section>
    <section class="band band-oat page-band" aria-labelledby="tech-cta-title">
      <div class="wrap band-cta">
        <div>
          <h2 id="tech-cta-title">Ei tea, millest pihta hakata?</h2>
          <p>Kirjeldage paari sõnaga, mis kodus muret teeb. Tegevusterapeut aitab valida esimese mõistliku sammu.</p>
        </div>
        <div class="tech-cta-actions">
          ${btn("Küsi nõu terapeudilt", "tech-inquiry", "", "button primary")}
          ${nav("e-pood", "Vaata ka abivahendeid e-poes")}
        </div>
      </div>
    </section>
  </section>`;
}
