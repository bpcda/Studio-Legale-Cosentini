import { Link } from "react-router-dom";
import { ArrowUpRight, Download, ExternalLink } from "lucide-react";
import Byline from "./Byline";
import type { ArticleCard, SentenceCard } from "@/lib/editorial";

const dateFormat = new Intl.DateTimeFormat("it-IT", {
  timeZone: "Europe/Rome", day: "numeric", month: "long", year: "numeric",
});

function excerpt(html: string, limit: number) {
  const words = html.replace(/<[^>]*>/g, " ").split(/\s+/).filter(Boolean);
  return words.slice(0, limit).join(" ") + (words.length > limit ? "…" : "");
}

interface Props {
  entries: (ArticleCard | SentenceCard)[];
  loading: boolean;
  failed: boolean;
  section: "home" | "articoli" | "sentenze";
}

export default function PublicationList({ entries, loading, failed, section }: Props) {
  if (loading) return <p role="status">Caricamento…</p>;
  if (!entries.length) {
    if (failed) return <p role="alert">Pubblicazioni non disponibili. Riprova tra poco.</p>;
    return <p>{section === "sentenze" ? "Nessuna sentenza pubblicata al momento." : "Nessun articolo pubblicato al momento."}</p>;
  }
  const compact = section === "home";
  const Heading = compact ? "h3" : "h2";
  return (
    <div className="publications">
      {entries.map(entry => {
        const sentence = "comment" in entry;
        const external = !sentence && entry.external_url;
        const date = sentence ? entry.created_at : entry.date;
        const text = sentence ? entry.comment : entry.excerpt;
        const link = sentence ? "/sentenze-commentate/" : "/articoli/";
        return (
          <article key={entry.id}>
            <time dateTime={date}>{dateFormat.format(new Date(date))}</time>
            <div>
              <Heading>
                {external ? (
                  <a href={external} target="_blank" rel="noopener noreferrer">
                    {entry.title} <ExternalLink aria-hidden />
                  </a>
                ) : (
                  <Link to={link + entry.slug}>{entry.title} <ArrowUpRight aria-hidden /></Link>
                )}
              </Heading>
              {!compact && entry.author_name && <p className="writer"><Byline name={entry.author_name} /></p>}
              {text && <p>{excerpt(text, compact ? 28 : 50)}</p>}
              {external && <span className="source">Articolo esterno</span>}
              {!compact && !!entry.tags?.length && (
                <ul aria-label="Argomenti">{entry.tags.map(tag => <li key={tag}>{tag}</li>)}</ul>
              )}
              {sentence && entry.pdf_url && (
                <a className="text-link" href={entry.pdf_url} target="_blank" rel="noopener noreferrer" download>
                  <Download aria-hidden /> Scarica PDF
                </a>
              )}
            </div>
          </article>
        );
      })}
    </div>
  );
}
