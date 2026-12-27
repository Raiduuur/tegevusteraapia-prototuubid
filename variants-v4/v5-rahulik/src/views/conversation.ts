import { SKA_AIDS_URL, TASKS } from "../data/finder";
import type { AudienceId } from "../data/types";
import { helpline, live, store } from "../model";
import { btn, call, h } from "../ui";

const starts: Record<AudienceId, string> = {
  laps: "Otsin lapsele abi. Tahaksin rääkida ühest olukorrast, mis meil tihti ette tuleb.",
  ise: "Mõni igapäevane asi on minu jaoks raskeks läinud. Soovin nõu, millest alustada.",
  eakas: "Otsin abi oma lähedasele. Tahaksime koos arutada, kuidas ta saaks kodus paremini hakkama.",
  hooldaja: "Hoolitsen lähedase eest ja vajan ka ise tuge. Kellega saaksin sellest rääkida?",
  asutus: "Otsime oma meeskonnale nõu. Kas saaksime koos ühe olukorra läbi arutada?",
};

const prompts: Record<AudienceId, string> = {
  laps: "Mis lapsele meeldib ja millal tal see tegevus paremini õnnestub?",
  ise: "Mida tahaksin jälle ise teha, kasvõi osaliselt?",
  eakas: "Mida mu lähedane ise tahaks oma päevas muuta?",
  hooldaja: "Millal vajan ise kõige rohkem abi või puhkust?",
  asutus: "Mida oleme koos inimesega juba proovinud?",
};

const practicalQuestions: Record<string, string[]> = {
  "eakas-haiglast": [
    "Mida peaksime haigla meeskonnalt enne kojuminekut küsima?",
    "Kes saab esimesel õhtul abiks olla ja kellele saame järgmisel päeval helistada?",
    "Kas mõnda abivahendit on vaja juba koju jõudes ja kes aitab selle hankida?",
  ],
  "hooldaja-koormus": [
    "Millise ühe ülesande võiks keegi teine sel nädalal üle võtta?",
    "Kellelt saan abi küsida, kui pean ise kodust ära olema?",
  ],
  "ise-vasimus": ["Millal mul tavaliselt kõige rohkem jõudu on? Mis jääb praegu pooleli?"],
  "laps-myra": ["Kuidas laps märku annab, et ta vajab pausi? Mis on seni aidanud?"],
  "hooldaja-vahend": ["Kas saame vahendit enne ostmist kodus proovida? Kust seda üürida saab?"],
};

export function conversationGuide(): string {
  const { task, audience } = store.finder;
  const chosen = TASKS.find((item) => item.id === task && item.audience === audience);
  const opening = chosen
    ? `${chosen.label} Kas tegevusterapeut saaks siin aidata?`
    : audience ? starts[audience] : "Ma ei tea veel, millist abi vajan. Kas võin rääkida, mis eile raske oli?";
  const prompt = audience ? prompts[audience] : "Millise ühe asja tahaksin teha endale lihtsamaks?";
  const questions = [
    prompt,
    ...(practicalQuestions[task] ?? ["Mida saan proovida seni, kuni kohtumist ootan?"]),
    "Kas vajan saatekirja ja kui palju tuleb mul endal maksta?",
  ];
  return `<article class="conversation">
    <p>Helistades või kirjutades piisab ühest näitest. Võite alustada nii.</p>
    <blockquote>„${h(opening)}”</blockquote>
    <h3>Kelle poole pöörduda?</h3>
    ${live && helpline ? `<p>${call("Helistage keskusse")} · ${h(helpline)}</p>` : ""}
    <p>Leidke <a class="text-link" href="https://tervisekassa.ee/inimesele/arsti-ja-oendusabi/tervisekassa-lepingupartnerid" target="_blank" rel="noreferrer">Tervisekassa kaardilt</a> lähim taastusravi pakkuja. Küsige, kas seal töötab tegevusterapeut. Tervisekassa infotelefon on <a class="text-link num" href="tel:+3726696630">669 6630</a>.</p>
    <p>Koduse abi kohta küsige oma linna või valla sotsiaaltöötajalt. Abivahendi ostu ja üüri kohta lugege <a class="text-link" href="${SKA_AIDS_URL}" target="_blank" rel="noreferrer">Sotsiaalkindlustusameti juhendist</a> või helistage <a class="text-link num" href="tel:+3726121360">612 1360</a>.</p>
    <h3>Esimeseks vestluseks</h3>
    <ul>${questions.map((question) => `<li>${h(question)}</li>`).join("")}</ul>
    <div class="paper-notes"><h3>Kellega rääkisin ja milles kokku leppisime?</h3></div>
    <p class="small-print">Paberile jäävad näidislause ja küsimused. Nime ega kontaktandmeid pole vaja.</p>
    ${btn("Prindi vestlusleht", "print-conversation", "", "button primary")}
    <div class="worksheet-links">
      <h3>Veel prinditavaid töölehti</h3>
      ${sheetLinks()}
    </div>
  </article>`;
}

const sheets = [
  {
    id: "koju",
    title: "Esimene õhtu kodus",
    intro: "Enne haiglast lahkumist arutage koos lähedase ja haigla töötajaga, kuidas esimene õhtu kodus välja näeb.",
    questions: [
      "Mida ma ise koju jõudes kõigepealt teha tahan?",
      "Kes tuleb mulle vastu ja kuidas pääsen tuppa?",
      "Milliseid kokkulepitud vahendeid on vaja ja kes toob need koju?",
      "Kes on õhtul abiks ja millal ta tuleb?",
      "Kellelt saan õhtul või nädalavahetusel nõu küsida? Nimi ja telefon.",
    ],
  },
  {
    id: "asendaja",
    title: "Kui hooldaja vajab puhkust",
    intro: "Tehke see plaan koos inimesega, kes abi vajab. Küsige ka asendajalt, millal ja kuidas ta aidata saab.",
    questions: [
      "Kelle abi mu lähedane ise soovib?",
      "Mida soovib ta ise teha ja mille juures palub abi?",
      "Millal saab keegi teine mind asendada? Nimi ja telefon.",
      "Mida peaks asendaja meie päevakorrast teadma?",
      "Kellele helistame, kui ka asendaja ei saa tulla?",
    ],
  },
  {
    id: "nadal",
    title: "Nädal pärast kohtumist",
    intro: "Valige kohtumisel üks tegevus, mida tahate proovida. Tulge nädala pärast nende küsimuste juurde tagasi.",
    questions: [
      "Mida tahaksin ise kergemini teha?",
      "Milles me terapeudiga kokku leppisime?",
      "Millal see õnnestus ja mis mind aitas?",
      "Mis jäi raskeks või ei sobinud mulle?",
      "Mida soovin järgmisel korral koos terapeudiga muuta?",
    ],
  },
];

export function sheetLinks(): string {
  return sheets.map(sheet => btn(sheet.title, "conversation", sheet.id, "text-button")).join("");
}

export function paperGuide(id: string): string {
  const sheet = sheets.find(item => item.id === id);
  if (!sheet) return conversationGuide();
  return `<article class="conversation worksheet">
    <h3>${h(sheet.title)}</h3>
    <p>${h(sheet.intro)}</p>
    <ol>${sheet.questions.map(question => `<li>${h(question)}</li>`).join("")}</ol>
    <p class="small-print">Printige leht ja täitke see käsitsi. Hoidke täidetud lehte enda käes.</p>
    ${btn("Prindi tööleht", "print-conversation", "", "button primary")}
    ${btn("Tagasi vestluslehele", "conversation", "", "text-button")}
  </article>`;
}
