import { authorPath } from "@/lib/editorial";

export default function Byline({ name }: { name: string | null }) {
  if (!name) return null;
  const href = authorPath(name);
  return (
    <span className="italic">
      · di {href ? <a href={href} rel="author" className="underline underline-offset-4 hover:text-foreground">{name}</a> : name}
    </span>
  );
}
