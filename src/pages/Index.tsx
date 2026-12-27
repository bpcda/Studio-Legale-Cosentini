import { Link } from "react-router-dom";
import { ArrowRight, ArrowUpRight, Plus } from "lucide-react";
import SEO from "@/components/SEO";
import PublicationList from "@/components/PublicationList";
import { usePublicPage } from "@/hooks/usePublicPage";
import { authorPath } from "@/lib/editorial";
import { assessment, compliance, procurement, showProfiles } from "@/lib/pages";
import type { ArticleCard } from "@/lib/editorial";
import portraitSmall from "@/assets/sergio-napoli-1100.webp";
import portrait from "@/assets/sergio-napoli.webp";

const services = [
  {
    title: showProfiles ? "Modello 231 e Organismo di Vigilanza" : "Modello 231 e responsabilità sociale d’impresa",
    path: compliance,
    description: "Modelli organizzativi ai sensi del D.Lgs. 231/2001. Consulenza e assistenza nell'implementazione dei modelli di organizzazione, gestione e controllo.",
  },
  {
    title: showProfiles ? "Diritto amministrativo e appalti pubblici" : "Diritto amministrativo",
    path: procurement,
    description: showProfiles ? "Assistenza nelle procedure di gara e nel contenzioso davanti ai TAR e al Consiglio di Stato." : "Inadempimento contrattuale, vizio del bene o servizio fornito, ritardo nell'esecuzione delle prestazioni e tutela avanti ai tribunali amministrativi.",
  },
  {
    title: "Diritto civile",
    description: "Assistenza in tutti i settori istituzionali del diritto civile. Diritti reali, usucapioni, servitù, comunione e condominio, azioni a difesa della proprietà e del possesso.",
  },
  {
    title: "Recupero crediti",
    description: "Tutela contrattuale del credito, clausole contrattuali contro i rischi di mancato pagamento e diritto dell'esecuzione forzata.",
  },
  {
    title: "Trust & Wealth Management",
    description: "Ideazione, creazione e gestione di Trust. Consulenza strategica nella gestione e valorizzazione di asset immobiliari e patrimoniali.",
  },
  {
    title: "Custodia e amministrazione giudiziaria",
    description: "Servizi di custodia e amministrazione giudiziaria con competenza e affidabilità consolidate nel tempo.",
  },
];

function AppointmentLink() {
  return (
    <Link to="/consulenza" className="appointment">
      Richiedi una consulenza <ArrowUpRight aria-hidden />
    </Link>
  );
}

export default function Index() {
  const { data, isLoading, isError } = usePublicPage<ArticleCard[]>();

  return (
    <>
      <SEO path="/" />
      <section className="hero" aria-labelledby="name">
        <img className="portrait" src={portrait} srcSet={`${portraitSmall} 1100w, ${portrait} 1672w`}
          sizes="(max-width: 719px) clamp(800px, 240vw, 1155px), (max-width: 960px) 960px, 100vw"
          width="1672" height="941" alt="Avv. Sergio Cosentini" loading="eager" {...{ fetchpriority: "high" }} />
        <div className="measure">
          <p className="rubric">Napoli</p>
          <h1 id="name">Studio Legale <em>Cosentini</em></h1>
          <p className="motto" lang="la">Rem tene, verba sequentur</p>
          <div className="hero-links">
            <AppointmentLink />
            <Link to="/lo-studio" aria-label="Scopri lo Studio" className="text-link">Lo Studio <ArrowRight aria-hidden /></Link>
          </div>
        </div>
        <a className="signature" href={authorPath("Sergio Cosentini")}>Avv. Sergio Cosentini</a>
      </section>

      <section id="servizi" className="practices measure" aria-labelledby="aree">
        <div>
          <p className="rubric">Competenze</p>
          <h2 id="aree">Aree di attività</h2>
          <p className="intro">Una boutique legale italiana dedicata alla consulenza strategica per imprese, patrimoni e persone.</p>
          <p className="intro">Un’assistenza selettiva, costruita su una conoscenza approfondita di ciascuna materia. Lavoriamo accanto a imprenditori, istituzioni e famiglie con lo stesso rigore con cui un artigiano si dedica al proprio mestiere.</p>
        </div>
        <div>
          {services.map(({ title, description, path }, i) => (
            <details key={title}>
              <summary>
                <span aria-hidden>{String(i + 1).padStart(2, "0")}</span>
                {title}
                <Plus aria-hidden />
              </summary>
              <p>{description}
                {showProfiles && path && <Link className="text-link" to={path}>Approfondisci <ArrowRight aria-hidden /></Link>}
                {path === compliance && <Link className="text-link" to={assessment}>Autovalutazione 231 <ArrowRight aria-hidden /></Link>}
              </p>
            </details>
          ))}
        </div>
      </section>

      <section id="articoli" className="news">
        <div className="measure">
          <div className="news-heading">
            <div>
              <p className="rubric">Pubblicazioni</p>
              <h2>Articoli e approfondimenti</h2>
              <p className="intro">Aggiornamenti e analisi dal mondo del diritto a cura dell’<a className="author-link" href={authorPath("Sergio Cosentini")}>Avv. Sergio Cosentini</a>.</p>
            </div>
            <Link to="/articoli" className="text-link">Tutti gli articoli <ArrowRight aria-hidden /></Link>
          </div>
          <PublicationList entries={data ?? []} loading={isLoading} failed={isError} section="home" />
        </div>
      </section>

      <section id="contatti" className="contact">
        <div className="measure">
          <div>
            <p className="rubric">Contatti</p>
            <h2>Un primo incontro</h2>
            <p>Ogni mandato comincia con un ascolto attento. Vi invitiamo a fissare un primo incontro, in studio o da remoto.</p>
          </div>
          <AppointmentLink />
        </div>
      </section>
    </>
  );
}
