import { showProfiles, profile } from "./pages";

interface Entry {
  id: string;
  title: string;
  tags: string[];
  author_name: string | null;
  date: string;
  created_at: string;
  updated_at: string;
}

export type ArticleCard = Entry & { excerpt: string | null } & (
  | { external_url: string; slug?: never }
  | { external_url?: never; slug: string }
);

interface Reading {
  minutes: number;
  related: { title: string; path: string }[];
}

export interface Article extends Entry, Reading {
  slug: string;
  description: string;
  content: string;
}

export interface SentenceCard extends Entry {
  slug: string;
  comment: string;
  pdf_url: string | null;
}

export interface Sentence extends SentenceCard, Reading {
  description: string;
}

// Only match the verified bylines, never a partial name or a list of authors.
export function authorAnchor(name: string) {
  return /^(?:avv\.\s+)?sergio\s+cosentini$/i.test(name.trim()) ? "sergio-cosentini" : undefined;
}

export function authorPath(name: string) {
  const anchor = authorAnchor(name);
  if (!anchor) return undefined;
  return showProfiles ? profile : `/lo-studio#${anchor}`;
}
