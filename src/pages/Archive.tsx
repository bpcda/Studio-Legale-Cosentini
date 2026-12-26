import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, FileText } from "lucide-react";
import SEO, { BASE_URL } from "@/components/SEO";
import { archivePath, categories, type RecordEntry } from "@/lib/archive";
import { profile } from "@/lib/pages";
import { usePublicPage } from "@/hooks/usePublicPage";
import { getFileUrl } from "@/lib/appwrite";

function imageUrl(entry: RecordEntry) {
  return entry.fileId && entry.format !== "pdf" ? getFileUrl("archive", entry.fileId) : undefined;
}

export default function Archive() {
  const {data = [], isLoading, isError} = usePublicPage<RecordEntry[]>();
  const [filter, select] = useState("Tutti");
  const items = data.filter(item => filter === "Tutti" || item.category === filter);
  const pictures = categories.map(category => data.find(item => item.category === category && imageUrl(item)))
    .filter((entry): entry is RecordEntry => !!entry).slice(0, 2);
  return <article className="measure page-body dossier">
    <SEO title="Attestati e pubblicazioni di Sergio Cosentini" path={archivePath}
      description="Formazione e pubblicazioni dell’avv. Sergio Cosentini. Consulta i riferimenti bibliografici e i documenti disponibili per anno e argomento."
      noindex={!data.length}
      jsonLd={{"@context":"https://schema.org","@type":"CollectionPage",name:"Attestati e pubblicazioni",
        url:BASE_URL + archivePath, about:{"@type":"Person",name:"Sergio Cosentini",url:BASE_URL + profile},
        mainEntity:{"@type":"ItemList",itemListElement:data.map((item,i)=>({"@type":"ListItem",position:i+1,name:item.title}))}}} />
    <nav className="trail" aria-label="Percorso"><Link to="/">Home</Link> / <Link to={profile}>Avv. Sergio Cosentini</Link> / Archivio</nav>
    <header>
      <div><p className="rubric">Avv. Sergio Cosentini</p>
        <h1>Attestati <em>e pubblicazioni</em></h1>
        <Link className="text-link" to={profile}>Profilo professionale <ArrowUpRight aria-hidden /></Link>
      </div>
      {!!pictures.length && <div className="papers" aria-hidden="true">
        {pictures.map(item => <img key={item.$id} src={imageUrl(item)} alt="" />)}
      </div>}
    </header>
    {isLoading ? <p role="status">Caricamento…</p> : isError ? <p role="alert">Archivio temporaneamente non disponibile.</p> :
    !data.length ? <p>Nessun documento pubblicato.</p> : <>
      <div className="catalog" role="group" aria-label="Filtra per categoria">
        {["Tutti", ...categories.filter(c => data.some(item => item.category === c))].map(c =>
          <button key={c} aria-pressed={filter === c} onClick={() => select(c)}>{c}</button>)}
        <span role="status">{items.length} {items.length === 1 ? "documento" : "documenti"}</span>
      </div>
      {items.map(item => {
        const image = imageUrl(item);
        const file = item.fileId && getFileUrl("archive",item.fileId);
        return <section key={item.$id}>
          <div className="volume">{item.year}</div>
          <div className="record">
            <span>{item.category}</span>
            <h2>{item.title}</h2>
            <p>{item.source}</p>
            {item.detail && <p>{item.detail}</p>}
            {item.link && <a className="text-link" href={item.link} target="_blank" rel="noreferrer">Vai alla fonte <ArrowUpRight aria-hidden /></a>}
          </div>
          {file && <a className="original" href={file} target="_blank" rel="noreferrer" aria-label={"Apri in una nuova scheda · " + item.title}>
            {image ? <img src={image} alt="" loading="lazy" /> : <FileText aria-hidden />}
            <span>Apri {image ? "scansione" : "PDF"} <ArrowUpRight aria-hidden /></span>
          </a>}
        </section>;
      })}
    </>}
    <Link className="text-link" to="/articoli">Leggi gli articoli dello Studio <ArrowUpRight aria-hidden /></Link>
  </article>;
}
