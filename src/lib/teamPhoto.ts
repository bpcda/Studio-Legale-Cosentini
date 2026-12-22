// Canonical file names for the Team bucket. Keep the original bytes and EXIF orientation.
export function teamPhoto(file: File): File {
  const name = file.name.trim();
  const suffix = name.split(".").pop()?.toLowerCase();
  const type = file.type.toLowerCase();
  const extension = type === "image/jpeg" || type === "image/jpg" ? "jpg"
    : type === "image/png" ? "png"
    : type === "image/webp" ? "webp"
    : !type && suffix === "jpeg" ? "jpg"
    : !type && ["jpg", "png", "webp"].includes(suffix ?? "") ? suffix : undefined;
  if (!extension) throw new Error("Seleziona una foto JPEG, PNG o WebP.");
  const base = name.replace(/\.[^.]*$/, "") || "foto";
  return new File([file], base + "." + extension, {
    type: extension === "jpg" ? "image/jpeg" : "image/" + extension,
    lastModified: file.lastModified,
  });
}
