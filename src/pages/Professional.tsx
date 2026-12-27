import { Link } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";
import SEO, { BASE_URL } from "@/components/SEO";
import { usePublicPage } from "@/hooks/usePublicPage";
import { assessment, profile, procurement, compliance, review } from "@/lib/pages";
import { archivePath } from "@/lib/archive";

const pages = {
  [profile]: {
    heading: "Avv. Sergio Cosentini",
    description: "Sergio Cosentini, avvocato a Napoli. Modelli 231, Organismi di Vigilanza, diritto amministrativo e appalti pubblici.",
    intro: "Avvocato cassazionista a Napoli, Sergio Cosentini si occupa di responsabilità degli enti ai sensi del D.Lgs. 231/2001, di Organismi di Vigilanza e di appalti pubblici.",
    sections: [
      ["Modello 231 e Organismo di Vigilanza", "Assiste imprese private e società a partecipazione pubblica nella predisposizione e nella revisione dei modelli organizzativi. Esamina le attività a rischio e i controlli aziendali, cura i flussi informativi verso l’Organismo di Vigilanza (OdV) e la formazione dei responsabili aziendali.",
        "Ha presieduto Organismi di Vigilanza collegiali e ne ha fatto parte come componente. Ha svolto anche incarichi di OdV monocratico."],
      ["Diritto amministrativo e appalti pubblici", "Assiste enti e imprese nelle procedure di gara e nel contenzioso davanti ai TAR e al Consiglio di Stato. Ha ricevuto due incarichi nei Collegi consultivi tecnici, come presidente nel settore ferroviario e come componente in quello stradale."],
      ["Formazione e iscrizione all’Albo", "Si è laureato in Giurisprudenza all’Università degli Studi di Napoli Federico II il 1° dicembre 1999. È iscritto all’Albo degli Avvocati di Napoli dal 20 gennaio 2004, al n. 19942. Dal 2016 è abilitato al patrocinio davanti alle magistrature superiori."],
    ],
  },
  [compliance]: {
    heading: "Modello 231 e Organismo di Vigilanza",
    description: "Consulenza per imprese e società partecipate sulla predisposizione e revisione del Modello 231, sui controlli e sui flussi informativi verso l’OdV.",
    intro: "Quando cambia l’organizzazione di un’impresa, i controlli previsti dal Modello 231 corrispondono ancora alle attività svolte? Quali informazioni arrivano all’Organismo di Vigilanza (OdV)?",
    sections: [
      ["Attività a rischio e controlli aziendali", "Lo Studio affianca imprese private e società partecipate nella predisposizione e nella revisione dei modelli di organizzazione, gestione e controllo ai sensi del D.Lgs. 231/2001."],
      ["Come si svolge la consulenza", "L’esame parte dalle attività esposte al rischio di reato. Insieme ai responsabili aziendali si verificano i controlli e i flussi informativi verso l’OdV. L’assistenza comprende anche la formazione del personale."],
      ["Il primo contatto", "Indichi se la richiesta riguarda un nuovo modello, l’aggiornamento di quello esistente, il supporto a un OdV già costituito o una proposta di incarico nell’Organismo."],
    ],
  },
  [procurement]: {
    heading: "Diritto amministrativo e appalti pubblici",
    description: "Assistenza a enti e imprese nelle gare pubbliche, nella finanza di progetto e nel contenzioso davanti ai TAR e al Consiglio di Stato.",
    intro: "La questione riguarda una procedura di gara, l’esecuzione di un contratto pubblico o un giudizio amministrativo?",
    sections: [
      ["Gare e contenzioso", "Lo Studio assiste enti e imprese nelle procedure di gara e nel contenzioso davanti ai TAR e al Consiglio di Stato. L’esperienza comprende commissioni per l’affidamento di lavori, servizi e forniture."],
      ["Finanza di progetto", "Nelle operazioni di finanza di progetto lo Studio ha affiancato enti locali e responsabili del procedimento nella valutazione delle proposte di partenariato pubblico-privato e nell’esame della documentazione di gara."],
      ["Il primo colloquio", "Indichi la fase della procedura e l’atto o la questione su cui desidera assistenza. Per le proposte di incarico in un Collegio consultivo tecnico, specifichi l’opera interessata."],
    ],
  },
};

export default function Professional({ path }: { path: string }) {
  const { heading, description, intro, sections } = pages[path];
  const person = path === profile;
  const { data } = usePublicPage<{ photo?: string; hasArchive: boolean; readings: { path: string; title: string }[] }>();
  const { photo, readings } = data ?? {};
  const url = BASE_URL + path;
  const parent = person ? { title: "Lo Studio", path: "/lo-studio" } : { title: "Competenze", path: "/#servizi" };
  const trail = [{ title: "Home", path: "/" }, parent, { title: heading, path }];
  const firm = { "@id": BASE_URL + "/#studio", "@type": "LegalService", name: "Studio Legale Cosentini", url: BASE_URL + "/" };
  const entity = person
    ? { "@type": "Person", name: "Sergio Cosentini", jobTitle: "Avvocato", worksFor: firm, image: photo }
    : { "@type": "Service", name: heading, provider: firm };
  return (
    <article className="professional measure page-body">
      <SEO title={heading} path={path} description={description} type={person ? "profile" : "website"}
        image={photo}
        jsonLd={{
          "@context": "https://schema.org",
          "@graph": [
            { ...entity, "@id": url, url, description },
            { "@type": "BreadcrumbList", itemListElement: trail.map((item, i) => ({
              "@type": "ListItem", position: i + 1, name: item.title, item: BASE_URL + item.path,
            })) },
          ],
        }}
      />
      <nav className="trail" aria-label="Percorso">
        <Link to="/">Home</Link> / <a href={parent.path}>{parent.title}</a> / <span aria-current="page">{heading}</span>
      </nav>
      {review && <p className="draft-note">Bozza · Da approvare da Sergio Cosentini</p>}
      <div className="professional-grid">
        <header>
          {person && photo && <img className="portrait-main mx-auto mb-6 w-full object-contain"
            src={photo} alt="Avv. Sergio Cosentini" />}
          <h1>{heading}</h1>
          {path === compliance && <Link to={assessment} className="text-link">Autovalutazione 231 <ArrowUpRight aria-hidden /></Link>}
          <Link to="/consulenza" className="text-link">Richiedi una consulenza <ArrowUpRight aria-hidden /></Link>
        </header>
        <div>
          <p className="lead">{intro}</p>
          {sections.map(([title, ...paragraphs]) => (
            <section key={title}>
              <h2>{title}</h2>
              {paragraphs.map(text => <p key={text}>{text}</p>)}
            </section>
          ))}
          <aside className="more-links">
            {data?.hasArchive && <Link to={archivePath}>Attestati e pubblicazioni</Link>}
            <h2>{person ? "Competenze" : "Professionista"}</h2>
            {person ? [compliance, procurement].map(to => <Link key={to} to={to}>{pages[to].heading}</Link>)
              : <Link to={profile}>Avv. Sergio Cosentini</Link>}
            {!!readings?.length && <h2>Approfondimenti</h2>}
            {readings?.map(item => <Link key={item.path} to={item.path}>{item.title}</Link>)}
            <Link to="/articoli">Archivio degli articoli</Link>
          </aside>
        </div>
      </div>
    </article>
  );
}
