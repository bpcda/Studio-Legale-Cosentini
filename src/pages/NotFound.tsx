import { useLocation } from "react-router-dom";
import { Brand } from "@/components/SiteLayout";
import SEO from "@/components/SEO";

export default function NotFound() {
  const { pathname } = useLocation();
  return (
    <main className="studio-site page-body min-h-screen flex flex-col items-center justify-center gap-8 p-8 text-center">
      <SEO
        title="Pagina non trovata"
        description="La pagina che stai cercando non esiste o è stata spostata. Torna alla home dello Studio Legale Cosentini."
        path={pathname}
        noindex
      />
      <Brand />
      <p className="rubric">Errore 404</p>
      <h1>Pagina non trovata</h1>
      <a href="/" className="underline underline-offset-4">Torna alla homepage</a>
    </main>
  );
}
