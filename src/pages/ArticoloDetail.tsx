import ReadingLinks from "@/components/ReadingLinks";
import Byline from "@/components/Byline";
import type { Article } from "@/lib/editorial";
import { Link } from "react-router-dom";
import { usePublicPage } from "@/hooks/usePublicPage";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { ArrowLeft, Calendar, FileText } from "lucide-react";
import SEO from "@/components/SEO";

const ArticoloDetail = () => {
  const { data: article, isLoading: loading } = usePublicPage<Article>();

  if (loading) {
    return (
      <div className="page-body">
        <div className="max-w-4xl mx-auto px-6 py-12 space-y-6">
          <Skeleton className="h-8 w-2/3" />
          <Skeleton className="h-4 w-1/4" />
          <Skeleton className="h-[50vh] w-full" />
        </div>
      </div>
    );
  }

  if (!article) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center gap-4">
        <FileText className="h-16 w-16 text-muted-foreground/40" />
        <SEO title="Pagina non trovata" noindex />
        <p className="text-muted-foreground">Articolo non trovato.</p>
        <Link to="/articoli" className="text-link"><ArrowLeft aria-hidden /> Torna agli articoli</Link>
      </div>
    );
  }

  return (
    <div className="page-body">
      <SEO
        title={article.title}
        description={article.description}
        articleModified={article.updated_at}
        path={`/articoli/${article.slug}`}
        type="article"
        articleDate={article.date}
        articleAuthor={article.author_name || undefined}
      />

      <div className="reading measure">
        <Link className="text-link back" to="/articoli"><ArrowLeft aria-hidden /> Tutti gli articoli</Link>
        <div className="mb-8">
          <h1 className="text-2xl sm:text-3xl font-semibold text-foreground tracking-tight leading-tight" style={{ textWrap: "balance" }}>
            {article.title}
          </h1>
          <div className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground mt-5">
            <div className="flex items-center gap-1.5">
              <Calendar className="h-4 w-4" />
              {new Date(article.date).toLocaleDateString("it-IT", { timeZone: "Europe/Rome",
                day: "2-digit", month: "long", year: "numeric",
              })}
            </div>
            <span>{article.minutes} min di lettura</span>
            <Byline name={article.author_name} />
          </div>

          {article.tags?.length > 0 && (
            <div className="flex flex-wrap gap-1.5 mt-4">
              {article.tags.map((tag) => (
                <Badge key={tag} variant="secondary" className="text-xs">{tag}</Badge>
              ))}
            </div>
          )}
        </div>

        <div
          className="prose max-w-none text-foreground leading-relaxed"
          dangerouslySetInnerHTML={{ __html: article.content || "" }}
        />
        <ReadingLinks entry={article} />
      </div>
    </div>
  );
};

export default ArticoloDetail;
