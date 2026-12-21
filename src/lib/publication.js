// Appwrite custom document IDs are immutable and limited to 36 characters.
// The initial title and a random suffix become the permanent public slug.
export function titlePart(title) {
  return title.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase()
    .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

export function publicationId(title) {
  const words = titlePart(title) || "pubblicazione";
  const prefix = words.slice(0, 25);
  const part = words.length > 25 && words[25] !== "-" && prefix.includes("-")
    ? prefix.slice(0, prefix.lastIndexOf("-")) : prefix;
  const suffix = crypto.randomUUID().replaceAll("-", "").slice(0, 10);
  return part + "-" + suffix;
}
