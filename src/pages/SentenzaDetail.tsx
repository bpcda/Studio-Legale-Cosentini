import ReadingLinks from "@/components/ReadingLinks";
import Byline from "@/components/Byline";
import type { Sentence } from "@/lib/editorial";
import { Link } from "react-router-dom";
import { usePublicPage } from "@/hooks/usePublicPage";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { ArrowLeft, Download, Calendar, FileText } from "lucide-react";
import SEO from "@/components/SEO";

const SentenzaDetail = () => {
  const { data: sentence, isLoading: loading } = usePublicPage<Sentence>();

  if (loading) {
    return (
      <div className="page-body">
        <div className="max-w-6xl mx-auto px-6 py-12 space-y-6">
          <Skeleton className="h-8 w-2/3" />
          <Skeleton className="h-4 w-1/4" />
          <Skeleton className="h-[70vh] w-full" />
        </div>
      </div>
    );
  }

  if (!sentence) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center gap-4">
        <FileText className="h-16 w-16 text-muted-foreground/40" />
        <SEO title="Pagina non trovata" noindex />
        <p className="text-muted-foreground">Sentenza non trovata.</p>
        <Link to="/sentenze-commentate" className="text-link"><ArrowLeft aria-hidden /> Torna alle sentenze</Link>
      </div>
    );
  }

  return (
    <div className="page-body">
      <SEO
        title={sentence.title}
        description={sentence.description}
        articleModified={sentence.updated_at}
        path={`/sentenze-commentate/${sentence.slug}`}
        type="article"
        articleDate={sentence.created_at}
        articleAuthor={sentence.author_name || undefined}
      />

      <div className="reading measure">
        <Link className="text-link back" to="/sentenze-commentate"><ArrowLeft aria-hidden /> Tutte le sentenze</Link>
        <div className="mb-8">
          <h1 className="text-2xl sm:text-3xl font-semibold text-foreground tracking-tight leading-tight">
            {sentence.title}
          </h1>
          <div className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground mt-5">
            <div className="flex items-center gap-1.5">
              <Calendar className="h-4 w-4" />
              {new Date(sentence.created_at).toLocaleDateString("it-IT", { timeZone: "Europe/Rome",
                day: "2-digit",
                month: "long",
                year: "numeric",
              })}
            </div>
            <span>{sentence.minutes} min di lettura</span>
            <Byline name={sentence.author_name} />
          </div>

          {sentence.tags?.length > 0 && (
            <div className="flex flex-wrap gap-1.5 mt-4">
              {sentence.tags.map((tag) => (
                <Badge key={tag} variant="secondary" className="text-xs">
                  {tag}
                </Badge>
              ))}
            </div>
          )}
        </div>

        <div className="mb-8">
          <h2 className="text-lg font-medium text-foreground mb-3">Commento</h2>
          <div
            className="prose max-w-none text-foreground leading-relaxed"
            dangerouslySetInnerHTML={{ __html: sentence.comment }}
          />
        </div>

        {sentence.pdf_url && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-medium text-foreground">Documento</h2>
              <a href={sentence.pdf_url} target="_blank" rel="noopener noreferrer" download className="text-link">
                <Download aria-hidden /> Scarica PDF
              </a>
            </div>
            <div className="rounded-lg border border-border overflow-hidden bg-muted/30">
              <iframe
                src={`${sentence.pdf_url}#toolbar=1&navpanes=1&scrollbar=1`}
                className="w-full h-[75vh] min-h-[500px]"
                title={sentence.title}
              />
            </div>
          </div>
        )}
        <ReadingLinks entry={sentence} />
      </div>
    </div>
  );
};

export default SentenzaDetail;
