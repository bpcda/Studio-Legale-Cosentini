import logo from "@/assets/logo-cosentini.png";
import portrait from "@/assets/sergio-napoli.webp";
import { officeAddress } from "@/lib/office";
import { authorPath } from "@/lib/editorial";
import { Helmet } from "react-helmet-async";

const SITE_NAME = "Studio Legale Cosentini";
export const BASE_URL = "https://www.cosentini.it";
const DEFAULT_DESCRIPTION =
  "Studio Legale Cosentini a Napoli. Consulenza sui Modelli 231 e assistenza in diritto amministrativo e civile, recupero crediti, trust e wealth management.";

// Only exact editorial titles match. An editor's change immediately takes precedence.
const shortTitles = new Map<string, string>(
[
  [
    "La responsabilità amministrativa ex D.Lgs. 231/2001 nel trasporto merci su strada: profili di rischio, modelli organizzativi e centralità di un OdV competente e proattivo",
    "D.Lgs. 231 e trasporto merci su strada: il ruolo dell’OdV"
  ],
  [
    "Il divieto di riposo settimanale regolare in cabina tra diritto dell’Unione e responsabilità da reato degli enti: profili applicativi in chiave D.Lgs. 231/2001",
    "Riposo settimanale in cabina tra diritto UE e D.Lgs. 231"
  ],
  [
    "Riforma del D.Lgs. 231/2001: più garanzie per l’ente, ma anche una nuova responsabilità sostanziale per l’Organismo di Vigilanza",
    "Riforma 231 e responsabilità dell’Organismo di Vigilanza"
  ],
  [
    "La responsabilità 231 nel trasporto merci su strada: quando il rischio è strutturale e l’Organismo di Vigilanza fa la differenza",
    "Trasporto merci e rischio strutturale nella responsabilità 231"
  ],
  [
    "Modello 231 e reati tributari: tre controlli tra fornitori, fatture e pagamenti",
    "Modello 231 e reati tributari: tre controlli"
  ],
  [
    "Cass. pen., Sez. IV, 25 febbraio 2026, n. 7563: quando il “piccolo contesto” agricolo smaschera il Modello 231 solo cartolare",
    "Modello 231 in agricoltura: Cassazione n. 7563/2026"
  ],
  [
    "Le misure cautelari reali: sequestro preventivo e periculum in mora",
    "Sequestro preventivo e periculum in mora"
  ]
]);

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
  const display = title && (shortTitles.get(title) || title);
  const fullTitle = !display ? `${SITE_NAME} — Avvocati a Napoli`
    : display.length > 33 ? display : `${display} | ${SITE_NAME}`;
  const custom = image && /^https:\/\//i.test(image) ? image : undefined;
  const social = new URL(custom || portrait, BASE_URL).href;
  const alt = "Avv. Sergio Cosentini";
  const url = `${BASE_URL}${path}`;

  const organizationLd = {
    "@context": "https://schema.org",
    "@type": "LegalService",
    "@id": BASE_URL + "/#studio",
    logo: new URL(logo, BASE_URL).href,
    image: new URL(portrait, BASE_URL).href,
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
    hasOfferCatalog: path === "/" ? {
      "@type": "OfferCatalog",
      name: "Competenze",
      itemListElement: [
        "Modello 231 e Organismo di Vigilanza", "Diritto amministrativo e appalti pubblici",
        "Diritto civile", "Recupero crediti", "Trust & Wealth Management",
        "Custodia e amministrazione giudiziaria",
      ].map(name => ({
        "@type": "Offer",
        itemOffered: { "@type": "Service", name, serviceType: name },
      })),
    } : undefined,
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
        publisher: organizationLd,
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

      <meta property="og:image" content={social} />
      <meta property="og:image:alt" content={alt} />
      {!custom && <meta property="og:image:width" content="1672" />}
      {!custom && <meta property="og:image:height" content="941" />}
      <meta name="twitter:image" content={social} />
      <meta name="twitter:image:alt" content={alt} />
      {/* Twitter */}
      <meta name="twitter:card" content={custom ? "summary" : "summary_large_image"} />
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
