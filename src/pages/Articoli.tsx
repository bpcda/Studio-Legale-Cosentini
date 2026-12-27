import type { ArticleCard } from "@/lib/editorial";
import SEO from "@/components/SEO";
import PublicationList from "@/components/PublicationList";
import { usePublicPage } from "@/hooks/usePublicPage";

export default function Articoli() {
  const { data, isLoading, isError } = usePublicPage<ArticleCard[]>();
  return (
    <div className="archive measure page-body">
      <SEO
        title="Articoli e Pubblicazioni"
        description="Articoli dello Studio Legale Cosentini sui Modelli 231, il ruolo dell’Organismo di Vigilanza e la responsabilità degli enti."
        path="/articoli"
      />
      <h1>Articoli e approfondimenti</h1>
      <p>Pubblicazioni, analisi e contributi a cura dello Studio.</p>
      <PublicationList entries={data ?? []} loading={isLoading} failed={isError} section="articoli" />
    </div>
  );
}
