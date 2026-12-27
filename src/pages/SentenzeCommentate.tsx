import type { SentenceCard } from "@/lib/editorial";
import SEO from "@/components/SEO";
import PublicationList from "@/components/PublicationList";
import { usePublicPage } from "@/hooks/usePublicPage";

export default function SentenzeCommentate() {
  const { data, isLoading, isError } = usePublicPage<SentenceCard[]>();
  return (
    <div className="archive measure page-body">
      <SEO
        title="Sentenze Commentate"
        description="Sentenze commentate dallo Studio Legale Cosentini. Consulta le decisioni, leggi le analisi e approfondisci i temi giuridici trattati."
        path="/sentenze-commentate"
      />
      <h1>Sentenze commentate</h1>
      <p>Raccolta di sentenze rilevanti con analisi e commento a cura dello Studio.</p>
      <PublicationList entries={data ?? []} loading={isLoading} failed={isError} section="sentenze" />
    </div>
  );
}
