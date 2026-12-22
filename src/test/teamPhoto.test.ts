import { expect, it } from "vitest";
import { teamPhoto } from "@/lib/teamPhoto";

it.each(["foto.JPEG", "foto.jpeg", "foto.JPG", "foto.jpg", "foto"])("uploads %s as jpg without recompression", async name => {
  const bytes = new Uint8Array([255, 216, 255, 224, 255, 217]);
  const result = teamPhoto(new File([bytes], name, { type: "image/jpeg" }));
  expect(result.name).toBe("foto.jpg");
  expect(result.type).toBe("image/jpeg");
  expect(new Uint8Array(await new Promise<ArrayBuffer>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as ArrayBuffer);
    reader.onerror = reject;
    reader.readAsArrayBuffer(result);
  }))).toEqual(bytes);
});
