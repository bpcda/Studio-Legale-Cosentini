import { Link } from "react-router-dom";
import type { Article, Sentence } from "@/lib/editorial";
import { assessment, compliance, procurement, showProfiles } from "@/lib/pages";

export default function ReadingLinks({ entry }: { entry: Article | Sentence }) {
  const subject = [entry.title, ...entry.tags].join(" ");
  return (
    <aside className="more-links">
      {entry.related.length > 0 && <h2>{"content" in entry ? "Altri articoli" : "Altre sentenze commentate"}</h2>}
      {entry.related.map(item => <Link key={item.path} to={item.path}>{item.title}</Link>)}
      {showProfiles && /\b(231|OdV)\b/i.test(subject) &&
        <><Link to={compliance}>Modello 231 e Organismo di Vigilanza</Link>
          <Link to={assessment}>Autovalutazione 231 per le imprese</Link></>}
      {showProfiles && /appalti|gara pubblica|\bTAR\b|Consiglio di Stato/i.test(subject) &&
        <Link to={procurement}>Diritto amministrativo e appalti pubblici</Link>}
      <Link to="/consulenza">Richiedi una consulenza su questo tema</Link>
    </aside>
  );
}
