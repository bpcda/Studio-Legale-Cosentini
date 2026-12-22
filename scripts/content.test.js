import test from "node:test";
import assert from "node:assert/strict";
import { publicationId } from "../src/lib/publication.js";
import { cleanBody, headline } from "./content.js";

test("new IDs are descriptive, unique and fit Appwrite's 36 character limit", () => {
  const title = "L’attività 231 " + "x".repeat(90);
  const id = publicationId(title);
  assert.match(id, /^l-attivita-231-[a-f0-9]{10}$/);
  assert.ok(id.length <= 36);
  assert.notEqual(id, publicationId(title));
});

test("sanitizes rich text, keeps formatting and reserves the page H1", () => {
  const { text, html } = cleanBody('<h1>Test</h1><p style="text-align: justify;position:fixed">A &amp; B</p><a href="javascript:void(0)" onclick="x()">link</a><script>alert()</script>');
  assert.equal(text, "Test A & B link");
  assert.match(html, /<h2>Test<\/h2>/);
  assert.match(html, /text-align: justify/);
  assert.doesNotMatch(html, /script|onclick|fixed|alert/);
  assert.equal(cleanBody("<p>&nbsp;</p>").text, "");
});

test("uses reviewed sentence case without altering other titles or acronyms", () => {
  const title = "Cass. pen., Sez. IV, 25 febbraio 2026, n. 7563: quando il “piccolo contesto” agricolo smaschera il Modello 231 solo cartolare";
  assert.equal(headline(title.toUpperCase()), title);
  assert.equal(headline("TAR e OdV"), "TAR e OdV");
});

test("fills the missing H2 level only when the editor starts with H3", () => {
  assert.equal(cleanBody("<h3>A</h3><h4>B</h4>").html, "<h2>A</h2><h3>B</h3>");
  assert.equal(cleanBody("<h2>A</h2><h3>B</h3>").html, "<h2>A</h2><h3>B</h3>");
});
