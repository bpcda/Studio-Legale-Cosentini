import test from "node:test";
import assert from "node:assert/strict";
import { publicationId } from "../src/lib/publication.js";
import { cleanBody } from "./content.js";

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
