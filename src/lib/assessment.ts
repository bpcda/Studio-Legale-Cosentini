import { scoreModel } from "./assessment-score.js";

export const questions = [
  ["Adozione formale del Modello", "L’organo dirigente ha deliberato l’adozione del Modello di organizzazione, gestione e controllo?"],
  ["Mappatura delle attività a rischio", "Esiste una mappatura scritta delle attività in cui potrebbero essere commessi i reati previsti dal decreto?"],
  ["Aggiornamento del Modello", "Dopo gli ultimi cambiamenti normativi o organizzativi, l’ente ha riesaminato il Modello?"],
  ["Protocolli e separazione dei compiti", "Per le attività a rischio, i protocolli indicano chi decide, chi esegue e chi controlla?"],
  ["Controlli sui flussi finanziari", "L’ente controlla e traccia fornitori, fatture e pagamenti?"],
  ["Organismo di Vigilanza", "L’ente ha nominato un Organismo di Vigilanza con autonomia, competenze e mezzi adeguati?"],
  ["Flussi informativi e verbali", "L’Organismo riceve informazioni periodiche e documenta le verifiche che svolge?"],
  ["Canale di segnalazione", "È attivo un canale di segnalazione (whistleblowing) conforme al D.Lgs. 24/2023?"],
  ["Formazione", "Il personale riceve formazione sul Modello e le presenze vengono registrate?"],
  ["Sistema disciplinare", "Esiste un sistema disciplinare per le violazioni del Modello, conosciuto e applicato?"],
];

export const choices = ["Sì", "In parte", "No", "Non so"] as const;
export type Answer = typeof choices[number];

export function assess(answers: Answer[]) {
  const {score, category} = scoreModel(answers.map(answer => choices.indexOf(answer)));
  const [title, advice] = category === "adoption"
    ? ["Adozione del Modello da verificare", "Verifichi prima se esiste una delibera di adozione e quali rischi riguardano l’ente. I singoli controlli, anche se presenti, da soli non equivalgono a un Modello."]
    : category === "weak" ? ["Presidio debole", "Diversi controlli risultano assenti o da confermare. Conviene riesaminare il sistema nel suo insieme, a partire dalla mappatura dei rischi."]
    : category === "improve" ? ["Presidio da rafforzare", "Per le aree ancora incomplete, definisca gli interventi, i responsabili e le scadenze."]
    : ["Presidio strutturato, da verificare nei fatti", "Verifichi con documenti, verbali e riscontri operativi che i controlli previsti siano applicati con continuità."];
  return { score, category, title, advice, gaps: questions.flatMap(([label],i) =>
    answers[i] === "Sì" ? [] : [{ label, answer: answers[i] }]) };
}

export const areas = {
  pa: ["Pubblica Amministrazione e corruzione", "Partecipiamo a gare o lavoriamo con enti pubblici", "Richiediamo contributi, finanziamenti, autorizzazioni o concessioni", "Ci avvaliamo di intermediari o consulenti nei rapporti con enti pubblici"],
  so: ["Reati societari e corruzione tra privati", "Siamo una società con bilanci, soci o finanziatori", "Più persone hanno deleghe di spesa", "Offriamo omaggi, provvigioni o benefici a clienti e fornitori"],
  tr: ["Reati tributari", "Gestiamo molte fatture o molti fornitori", "Ricorriamo a subappalti o affidiamo servizi a terzi", "Effettuiamo operazioni infragruppo o con l’estero"],
  sl: ["Salute e sicurezza sul lavoro", "Abbiamo cantieri, magazzini, impianti o mezzi", "Il personale svolge mansioni manuali o guida veicoli", "Altre imprese lavorano nelle nostre sedi o per nostro conto in appalto"],
  am: ["Ambiente", "Produciamo, trasportiamo o trattiamo rifiuti", "Abbiamo scarichi o emissioni", "Utilizziamo sostanze pericolose o siti a rischio di contaminazione"],
  la: ["Lavoro e filiera", "Impieghiamo manodopera tramite appalti, cooperative o intermediari", "Impieghiamo lavoratori stranieri", "Il lavoro è stagionale, a turni o soggetto a picchi di produzione"],
  it: ["Reati informatici e diritto d’autore", "Il personale usa sistemi e credenziali aziendali", "Trattiamo grandi quantità di dati o accediamo a sistemi di terzi", "Usiamo software, contenuti o marchi di terzi"],
  ri: ["Riciclaggio e strumenti di pagamento", "Gestiamo contanti", "Riceviamo o effettuiamo pagamenti da o verso soggetti diversi dalla controparte", "L’uso di carte, conti o strumenti di pagamento aziendali è diffuso"],
  ue: ["Commercio estero e misure restrittive UE", "Importiamo o esportiamo beni o tecnologie", "Abbiamo controparti in Paesi soggetti a restrizioni UE o in Paesi limitrofi", "Vendiamo tramite distributori esteri senza verificare i destinatari finali"],
};
export type Area = keyof typeof areas;
export const keys = Object.keys(areas) as Area[];
export const sectors: Record<string, Area[]> = {
  "Edilizia e appalti": ["pa","sl","la","am"],
  "Trasporto e logistica": ["sl","la","tr","am"],
  "Manifattura": ["sl","am","ue"],
  "Commercio": ["tr","ri","ue"],
  "Sanità e servizi alla persona": ["pa","sl","it"],
  "ICT e servizi professionali": ["it","tr","so"],
  "Agroalimentare": ["la","sl","am"],
  "Altro": [],
};

export function exposure(data: FormData) {
  return keys.map(key => {
    const count = data.getAll(key).length;
    return {key, count, percent: Math.round(count / 3 * 100)};
  }).sort((a,b) => b.count - a.count);
}

export function modelOutcome(data: FormData) {
  const answers = questions.map((_, i) => data.get("q" + i) as Answer);
  return assess(answers);
}

export function consultationSummary(data: FormData) {
  if (data.has("sector")) {
    const lines = keys.flatMap(key => {
      const selected = data.getAll(key);
      return selected.length ? [areas[key][0], ...selected.map(text => "• " + text)] : [];
    });
    return ["Autovalutazione 231 — Settore " + data.get("sector"),
      "Situazioni selezionate", ...lines.length ? lines : ["Nessuna"]].join("\n");
  }
  const {score, title} = modelOutcome(data);
  return ["Autovalutazione 231 — " + score + "/20 · " + title,
    ...questions.map(([label], i) => label + " — " + data.get("q"+i))].join("\n");
}

export type Topic = { yes: number; partial: number; no: number; unknown: number };

export function rankTopics(topics: Topic[]) {
  const rows = topics.map((counts, index) => {
    const {yes, partial, no, unknown} = counts;
    const total = yes + partial + no + unknown;
    return { ...counts, total, label: questions[index][0], mean: total ? (yes * 2 + partial) / total : 0 };
  });
  const comparable = rows.length === questions.length &&
    rows.every(row => row.total >= 10 && row.total === rows[0].total);
  if (comparable) rows.sort((a,b) => a.mean - b.mean || b.no - a.no);
  return { rows, comparable };
}
