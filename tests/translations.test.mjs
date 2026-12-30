import test from "node:test";
import assert from "node:assert/strict";
import { messages } from "../src/i18n/messages.ts";
test("every line has Amharic and Afaan Oromoo text", () => {
  for (const [en, pair] of Object.entries(messages)) assert.ok(pair.length === 2 && pair.every((x) => x.trim()), en);
});
