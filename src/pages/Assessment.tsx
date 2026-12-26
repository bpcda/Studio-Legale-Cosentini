import { useEffect, useRef, useState, type FormEvent, type MutableRefObject } from "react";
import type { ConsultationDraft } from "@/components/SiteLayout";
import { Link, useNavigate, useOutletContext } from "react-router-dom";
import { ArrowRight, ArrowUpRight, LockKeyhole } from "lucide-react";
import SEO, { BASE_URL } from "@/components/SEO";
import { assessment, compliance } from "@/lib/pages";
import { areas, modelOutcome, choices, exposure, keys, questions, sectors, consultationSummary } from "@/lib/assessment";

function Consequences() {
  return <section className="consequences">
    <h3>Quali conseguenze può avere la responsabilità dell’ente?</h3>
    <p>In generale, il D.Lgs. 231/2001 non sanziona la sola mancata adozione del Modello. Se però viene commesso un reato previsto dal decreto nell’interesse o a vantaggio dell’ente, l’assenza di un Modello efficace può rendere più difficile escluderne la responsabilità.</p>
    <ul>
      <li><strong>Sanzioni pecuniarie.</strong> Di regola, da 100 a 1.000 quote di valore compreso tra 258 e 1.549 euro ciascuna. L’importo per illecito va quindi da 25.800 a 1.549.000 euro, fatte salve le riduzioni, gli aggravamenti e i cumuli. Per la violazione di misure restrittive UE la sanzione può raggiungere il 5% del fatturato globale.</li>
      <li><strong>Misure interdittive.</strong> Nei casi previsti possono riguardare l’esercizio dell’attività, la sospensione o revoca di autorizzazioni, licenze o concessioni, i contratti con la Pubblica Amministrazione, l’accesso a finanziamenti e agevolazioni o la loro revoca e il divieto di pubblicità. Possono intervenire anche in via cautelare, prima della sentenza.</li>
      <li><strong>Altri provvedimenti.</strong> Sono possibili la confisca del prezzo o del profitto del reato, anche per equivalente, la pubblicazione della sentenza e la nomina di un commissario giudiziale.</li>
      <li><strong>Rapporti con terzi.</strong> L’impresa può subire danni reputazionali, difficoltà con banche e committenti e ostacoli nelle gare. Sono possibili azioni di responsabilità verso gli amministratori.</li>
    </ul>
  </section>;
}

function Invitation({data, category}: {data: FormData; category: string}) {
  const draft = useOutletContext<ConsultationDraft>();
  const navigate = useNavigate();
  const positive = category === "structured";
  const risks = category === "risk";
  return <aside className="invitation">
    <h3>{positive ? "Anche un buon Modello merita una seconda lettura."
      : risks ? "Quali rischi riguardano davvero la sua impresa?" : "Da dove cominciare?"}</h3>
    <p>{positive ? "Uno sguardo esterno può cogliere ciò che la familiarità rende meno evidente. Possiamo esaminare con lei il Modello e il funzionamento dell’Organismo di Vigilanza."
      : risks ? "Possiamo esaminare insieme le attività dell’impresa e individuare i controlli da valutare per primi."
      : "Possiamo aiutarla a distinguere i controlli da rivedere subito da quelli che richiedono un approfondimento."}</p>
    <button type="button" className="text-link" onClick={() => {
      draft.current = consultationSummary(data);
      navigate("/consulenza");
    }}>{positive ? "Chiedi una verifica indipendente" : "Richiedi una consulenza"} <ArrowUpRight aria-hidden /></button>
    <small>Nel modulo potrà scegliere se includere le risposte.</small>
  </aside>;
}

function ModelResult({data}: {data: FormData}) {
  const result = modelOutcome(data);
  return <>
    <p className="rubric">{result.score} punti su 20</p>
    <h2>{result.title}</h2><p>{result.advice}</p>
    <Invitation data={data} category={result.category} />
    {!!result.gaps.length && <><h3>Punti da approfondire</h3>
      <ul>{result.gaps.map(gap => <li key={gap.label}>{gap.label} · {gap.answer}</li>)}</ul></>}
    <p className="fine">Ogni «Sì» vale 2 punti, «In parte» 1, «No» e «Non so» 0. Se l’adozione del Modello manca o è incerta, va verificata per prima, indipendentemente dal punteggio.</p>
  </>;
}

function RiskResult({data}: {data: FormData}) {
  const sector = String(data.get("sector"));
  const priorities = sectors[sector];
  return <>
    <p className="rubric">{sector}</p>
    <h2>Esposizione per area</h2>
    <p>Ogni percentuale indica quante delle tre situazioni ha selezionato. Non misura la probabilità di un reato o di una sanzione. Lo 0% non esclude il rischio.</p>
    {exposure(data).map(({key,count,percent}) => <div className="risk-line" key={key}>
      <strong>{areas[key][0]}</strong><span>{count} su 3 · {percent}%</span>
      <progress value={percent} max={100} aria-label={areas[key][0]} />
    </div>)}
    {!!priorities.length && <><h3>Da verificare comunque nel suo settore</h3>
      <ul>{priorities.map(key => <li key={key}>{areas[key][0]}</li>)}</ul></>}
    <Invitation data={data} category="risk" />
    <Consequences />
  </>;
}

function showSection(section: HTMLElement | null) {
  section?.focus({preventScroll: true});
  section?.scrollIntoView({block: "start"});
}

function Questionnaire({model, submissions}: {model: boolean; submissions: MutableRefObject<Set<string>>}) {
  const path = model ? "model" : "risk";
  const [statsNote, setStatsNote] = useState("");
  const [result, setResult] = useState<FormData>();
  const [missing, setMissing] = useState<number>();
  const [count, setCount] = useState(0);

  const output = useRef<HTMLElement>(null);
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (result) showSection(output.current);
  }, [result]);

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const gap = model ? questions.findIndex((_,i) => !data.has("q"+i)) : -1;
    if ((model && gap >= 0) || (!model && !data.get("sector"))) {
      setMissing(model ? gap : -1);
      const field = e.currentTarget.querySelector<HTMLElement>(model ? `[name="q${gap}"]` : "select");
      field?.focus({preventScroll: true});
      field?.closest("fieldset, .sector")?.scrollIntoView({block: "start"});
      return;
    }
    setResult(data);
    if (!submissions.current.has(path) && data.has("includeStats")) {
      submissions.current.add(path);
      const payload = model
        ? {answers: questions.map((_, i) => choices.findIndex(text => text === data.get("q"+i)))}
        : {risk: true};
      void fetch("/api/assessment", {
        method: "POST", credentials: "omit", referrerPolicy: "no-referrer", redirect: "error",
        headers: {"Content-Type": "application/json"},
        body: JSON.stringify({id: crypto.randomUUID(), ...payload})
      }).then(response => {
        if (!response.ok) setStatsNote(response.status === 429
          ? "Limite di compilazioni raggiunto. Il risultato resta disponibile senza contribuire alle statistiche."
          : "Conteggio statistico non confermato. Il risultato resta disponibile.");
      }).catch(() => setStatsNote("Conteggio statistico non confermato. Il risultato resta disponibile."));
    }
  }
  return <form ref={form} autoComplete="off" noValidate onSubmit={submit}
    onChange={e => {
      if ((e.target as HTMLInputElement).name === "includeStats") return;
      setResult(undefined);
      setMissing(undefined);
      setCount(e.currentTarget.querySelectorAll("fieldset input:checked").length);
    }}
    onReset={() => {setCount(0);setResult(undefined);setMissing(undefined);form.current?.querySelector<HTMLElement>("input,select")?.focus();}}>
    <div className="guide">
      <h2>{model ? "Il Modello è applicato nella pratica?" : "Dove si concentra l’esposizione?"}</h2>
      <p>{model ? "Scelga una risposta per ogni domanda. Se un dato manca, può indicare «Non so»." : "Indichi il settore e selezioni tutte le situazioni che riguardano l’impresa. Può lasciare vuote le aree che non la riguardano."}</p>
      <p className="fine" role="status">{model ? count + " di 10 risposte" : count + " di 27 situazioni selezionate"}</p>
    </div>
    <div className="questions">
      {!model && <label className="sector">Settore dell’impresa
        <select name="sector" defaultValue="" required aria-invalid={missing === -1}>
          <option value="" disabled>Selezioni il settore</option>
          {Object.keys(sectors).map(name => <option key={name}>{name}</option>)}
        </select>
        {missing === -1 && <span role="alert">Selezioni un settore per proseguire.</span>}
      </label>}
      {(model ? questions : keys.map(key => areas[key])).map((item,i) => <fieldset key={item[0]}>
        <legend><span>{String(i+1).padStart(2,"0")}</span>{model ? item[1] : item[0]}</legend>
        {missing === i && <p role="alert">Risponda alla domanda {i+1} per vedere il risultato.</p>}
        <div className={model ? "answers" : "checks"}>
          {(model ? choices : item.slice(1)).map(text => <label key={text}>
            <input type={model ? "radio" : "checkbox"} name={model ? "q"+i : keys[i]} value={text} required={model} />
            {text}
          </label>)}
        </div>
      </fieldset>)}
      {!submissions.current.has(path) && <label className="fine stats-choice">
        <input type="checkbox" name="includeStats" />
        <span>Contribuisco alle statistiche interne dello Studio (facoltativo). {model
          ? "Invio al server le dieci risposte senza recapiti. Per ogni domanda e fascia di esito si conservano solo i conteggi."
          : "Al calcolo viene conteggiata solo la compilazione, senza settore né risposte."}</span>
      </label>}
      <div className="actions">
        <button type="submit">{model ? "Calcola il punteggio" : "Calcola l’esposizione"} <ArrowRight aria-hidden /></button>
        <button type="reset">Azzera risposte</button>
      </div>
      {result && <section className="outcome" ref={output} tabIndex={-1} aria-label="Risultato della simulazione">
        {model ? <ModelResult data={result} /> : <RiskResult data={result} />}
        {statsNote && <p role="status" className="fine">{statsNote}</p>}
        <p className="fine">L’esito è orientativo. Non costituisce un parere legale, una mappatura completa dei rischi o una certificazione di idoneità del Modello.</p>
      </section>}
    </div>
  </form>;
}

export default function Assessment() {
  const [mode, setMode] = useState<"model" | "risk">();
  const submissions = useRef(new Set<string>());
  const panel = useRef<HTMLDivElement>(null);
  useEffect(() => { if (mode) showSection(panel.current); }, [mode]);
  const title = "Autovalutazione 231";
  return <article className="assessment measure page-body">
    <SEO title={title} path={assessment} description="Verifichi i controlli del Modello 231 con dieci domande o esplori nove aree di rischio per la sua impresa. Risultato orientativo nel browser."
      jsonLd={{"@context":"https://schema.org","@type":"WebPage",name:title,url:BASE_URL+assessment,inLanguage:"it"}} />
    <nav className="trail" aria-label="Percorso"><Link to="/">Home</Link> / <Link to={compliance}>Modello 231 e OdV</Link> / Autovalutazione</nav>
    <header>
      <div><p className="rubric">D.Lgs. 231/2001</p><h1>Autovalutazione <em>231</em></h1></div>
      <p>Quali controlli meritano un esame più attento? Scelga il percorso in base alla situazione della sua impresa.</p>
    </header>
    <h2>La sua impresa ha già adottato un Modello 231?</h2>
    <div className="routes231">
      {(["model","risk"] as const).map((id,i) => <button key={id} type="button" aria-pressed={mode===id} aria-controls="percorso"
        onClick={()=>{if(mode===id) showSection(panel.current); else setMode(id);}}>
        <span>{i ? "No, voglio capire i rischi" : "Sì, voglio verificare il Modello"}</span>
        <small>{i ? "9 aree di rischio · Analisi per settore" : "10 domande · Punteggio su 20"}</small>
        <ArrowRight aria-hidden />
      </button>)}
    </div>
    <p className="fine"><LockKeyhole aria-hidden /> Il calcolo avviene nel browser. Può scegliere separatamente se contribuire alle statistiche e se allegare le risposte alla richiesta di consulenza. Cambiando percorso si azzera il modulo.</p>
    <noscript>Per calcolare il risultato attivi JavaScript oppure <a href="/consulenza">contatti lo Studio</a>.</noscript>
    <div id="percorso" tabIndex={-1} ref={panel}>
      {mode && <Questionnaire submissions={submissions} key={mode} model={mode==="model"} />}
    </div>
    <p className="fine notice">Le simulazioni offrono un primo orientamento e non coprono tutti i reati presupposto. La conformità e l’efficacia del Modello richiedono una valutazione del caso concreto.</p>
  </article>;
}
