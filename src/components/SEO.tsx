import { officeAddress } from "@/lib/office";
import { authorPath } from "@/lib/editorial";
import { Helmet } from "react-helmet-async";

const SITE_NAME = "Studio Legale Cosentini";
export const BASE_URL = "https://www.cosentini.it";
const DEFAULT_DESCRIPTION =
  "Studio Legale Cosentini a Napoli. Consulenza sui Modelli 231 e assistenza in diritto amministrativo e civile, recupero crediti, trust e wealth management.";

function personSchema(person: { name: string; image?: string }) {
  const path = authorPath(person.name);
  const url = path ? BASE_URL + path : undefined;
  return { "@type": "Person", "@id": url, url, ...person };
}

interface SEOProps {
  title?: string;
  description?: string;
  path?: string;
  type?: "website" | "article" | "profile";
  image?: string;
  articleDate?: string;
  articleModified?: string;
  people?: { name: string; jobTitle?: string; image?: string }[];
  articleAuthor?: string;
  noindex?: boolean;
  jsonLd?: Record<string, unknown> | Record<string, unknown>[];
}

const SEO = ({
  title,
  description = DEFAULT_DESCRIPTION,
  path = "/",
  type = "website",
  image,
  articleDate,
  articleAuthor,
  articleModified,
  people,
  noindex = false,
  jsonLd,
}: SEOProps) => {
  const fullTitle = title ? `${title} | ${SITE_NAME}` : `${SITE_NAME} — Avvocati a Napoli`;
  const url = `${BASE_URL}${path}`;

  const organizationLd = {
    "@context": "https://schema.org",
    "@type": "LegalService",
    name: SITE_NAME,
    url: BASE_URL,
    description: DEFAULT_DESCRIPTION,
    member: people?.map(person => personSchema({
      ...person, image: person.image ? new URL(person.image, BASE_URL).href : undefined,
    })),
    address: {
      "@type": "PostalAddress",
      ...officeAddress,
    },
    telephone: "+390817511775",
    email: "avvocato@cosentini.it",
    slogan: "Rem tene, verba sequentur",
    serviceType: [
      "Modelli organizzativi 231",
      "Diritto Civile",
      "Diritto Amministrativo",
      "Recupero Crediti",
      "Trust",
      "Wealth Management",
    ],
  };

  const defaultJsonLd = type === "article" && articleDate
    ? {
        "@context": "https://schema.org",
        "@type": "Article",
        headline: title,
        description,
        mainEntityOfPage: url,
        dateModified: articleModified && Date.parse(articleModified) >= Date.parse(articleDate) ? articleModified : undefined,
        datePublished: articleDate,
        ...(articleAuthor && { author: personSchema({ name: articleAuthor }) }),
        publisher: { "@type": "Organization", name: SITE_NAME },
        url,
      }
    : organizationLd;

  const ldData = jsonLd || defaultJsonLd;
  const ldArray = Array.isArray(ldData) ? ldData : [ldData];

  return (
    <Helmet>
      <title>{fullTitle}</title>
      <meta name="description" content={description} />
      {!noindex && <link rel="canonical" href={url} />}

      {noindex && <meta name="robots" content="noindex, nofollow" />}

      {/* Open Graph */}
      <meta property="og:title" content={fullTitle} />
      <meta property="og:description" content={description} />
      <meta property="og:type" content={type} />
      <meta property="og:url" content={url} />
      <meta property="og:site_name" content={SITE_NAME} />
      <meta property="og:locale" content="it_IT" />

      {image && <meta property="og:image" content={new URL(image, BASE_URL).href} />}
      {image && <meta name="twitter:image" content={new URL(image, BASE_URL).href} />}
      {/* Twitter */}
      <meta name="twitter:card" content="summary" />
      <meta name="twitter:title" content={fullTitle} />
      <meta name="twitter:description" content={description} />

      {/* Article-specific */}
      {type === "article" && articleDate && (
        <meta property="article:published_time" content={articleDate} />
      )}
      {type === "article" && articleAuthor && (
        <meta property="article:author" content={articleAuthor} />
      )}

      {/* JSON-LD */}
      {!noindex && ldArray.map((ld, i) => (
        <script key={i} type="application/ld+json">
          {JSON.stringify(ld).replace(/</g, "\\u003c")}
        </script>
      ))}
    </Helmet>
  );
};

export default SEO;
