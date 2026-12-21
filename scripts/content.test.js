import test from "node:test";
import assert from "node:assert/strict";
import { assignSlug, cleanBody } from "./content.js";

test("preserves slugs across title edits and resolves collisions", () => {
  const registry = {};
  assert.equal(assignSlug(registry, "1", "L’attività 231"), "l-attivita-231");
  assert.equal(assignSlug(registry, "1", "Titolo nuovo"), "l-attivita-231");
  assert.equal(assignSlug(registry, "2", "L'attività 231"), "l-attivita-231-2");
  assert.throws(() => assignSlug(registry, "3", "…"));
});

test("sanitizes rich text, keeps formatting and reserves the page H1", () => {
  const { text, html } = cleanBody('<h1>Test</h1><p style="text-align: justify;position:fixed">A &amp; B</p><a href="javascript:void(0)" onclick="x()">link</a><script>alert()</script>');
  assert.equal(text, "Test A & B link");
  assert.match(html, /<h2>Test<\/h2>/);
  assert.match(html, /text-align: justify/);
  assert.doesNotMatch(html, /script|onclick|fixed|alert/);
  assert.equal(cleanBody("<p>&nbsp;</p>").text, "");
});
