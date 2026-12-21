import { expect, it } from "vitest";
import { authorPath } from "@/lib/editorial";

it("links Sergio's full bylines to the existing team card", () => {
  for (const name of ["Avv. Sergio Cosentini", " Sergio Cosentini ", "SERGIO COSENTINI"]) {
    expect(authorPath(name)).toBe("/lo-studio#sergio-cosentini");
  }
});

it("leaves other, partial and joint bylines unlinked", () => {
  for (const name of ["", "Cosentini", "Studio Legale Cosentini", "Sergio Cosentini e altri", "Avv. Marco Cosentini"]) {
    expect(authorPath(name)).toBeUndefined();
  }
});
