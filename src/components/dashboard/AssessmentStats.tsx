import { useQuery } from "@tanstack/react-query";
import { account } from "@/lib/appwrite";

import { rankTopics, type Topic } from "@/lib/assessment";

const labels = {
  adoption: "Adozione da verificare",
  weak: "Presidio debole",
  improve: "Presidio da rafforzare",
  structured: "Presidio strutturato",
};
type Counts = Record<keyof typeof labels | "risk", number> & { topics: Topic[] };

const countLabels = ["Sì", "In parte", "No", "Non so", "Totale"];

function Topics({ topics }: { topics: Topic[] }) {
  const { rows, comparable } = rankTopics(topics);
  if (!rows.some(row => row.total)) return <p>Ancora nessun dato per domanda.</p>;
  return <section className="mt-8 space-y-3">
    <h3 className="text-xl font-semibold">Quali controlli meritano attenzione?</h3>
    <p>{comparable
      ? "Domande ordinate dalla media più bassa. A parità di media viene prima quella con più «No»."
      : "Domande in ordine di compilazione. La classifica si attiva con almeno 10 risposte per domanda e campioni della stessa dimensione."}</p>
    <p className="text-sm">«Sì» vale 2 punti, «In parte» 1. «No» e «Non so» valgono 0. Un «Non so» indica incertezza sulla risposta. Verifichi il dato prima di concludere che manchi un controllo.</p>
    <div role="region" aria-label="Risultati per domanda" tabIndex={0} className="overflow-x-auto">
      <table className="topic-table w-full text-right text-sm tabular-nums">
        <caption className="text-left py-3">Conteggi per risposta e media su 2 punti</caption>
        <thead><tr className="border-b bg-muted">
          {["Ambito","Media", ...countLabels].map((name,i) =>
            <th scope="col" key={name} className={"p-3 whitespace-nowrap " + (!i ? "text-left" : "")}>{name}</th>)}
        </tr></thead>
        <tbody>{rows.map(row => <tr key={row.label} className="border-b">
          <th scope="row" className="p-3 text-left min-w-40 font-medium">{row.label}</th>
          <td data-label="Media" className="p-3 font-semibold">{row.total ? row.mean.toFixed(2).replace(".", ",") : "—"}</td>
          {[row.yes,row.partial,row.no,row.unknown,row.total].map((n,i) => <td key={i} data-label={countLabels[i]} className="p-3">{n}</td>)}
        </tr>)}</tbody>
      </table>
    </div>
    <p className="text-sm">Il dettaglio parte dall’attivazione del conteggio per domanda. Le risposte volontarie suggeriscono temi da approfondire con le imprese. Da sole non misurano la domanda di mercato.</p>
  </section>;
}

export default function AssessmentStats() {
  const { data, isPending, refetch } = useQuery({
    queryKey: ["assessment-stats"],
    gcTime: 0,
    retry: false,
    queryFn: async (): Promise<Counts> => {
      const { jwt } = await account.createJWT();
      const response = await fetch("/api/assessment", {
        headers: { Authorization: "Bearer " + jwt }, credentials: "omit", redirect: "error",
      });
      if (!response.ok) throw Error();
      return response.json();
    },
  });
  const total = data ? data.adoption + data.weak + data.improve + data.structured : 0;
  const review = total - (data?.structured ?? 0);
  return <section className="min-w-0 space-y-4 rounded-lg border p-4 sm:p-6">
    <h2 className="text-xl font-semibold">Autovalutazione 231</h2>
    <p>Compilazioni che hanno aderito alle statistiche. La stessa persona può partecipare più volte. Gli esiti sono indicativi.</p>
    <div role="status">
      {isPending ? "Caricamento…" : !data ? "Statistiche non disponibili. Verifichi i permessi di amministratore e la configurazione del server." :
        <>
          <h3 className="font-semibold">Verifica del Modello</h3>
          <p className="text-lg my-2">{total
            ? `${review} su ${total} con adozione da verificare o presidi da rafforzare (${Math.round(100 * review / total)}%)`
            : "Nessuna compilazione registrata."}</p>
          <dl>{Object.entries(labels).map(([key, label]) =>
            <div className="flex justify-between gap-3 border-b py-2" key={key}>
              <dt>{label}</dt><dd>{data[key as keyof typeof labels]}</dd>
            </div>)}</dl>
          <Topics topics={data.topics} />
          <h3 className="font-semibold mt-6">Esposizione ai rischi</h3>
          <p>Compilazioni totali · {data.risk}</p>
          <p>Questo percorso non assegna un giudizio di conformità.</p>
        </>}
    </div>
    <button className="underline" onClick={() => refetch()}>Aggiorna statistiche</button>
  </section>;
}
