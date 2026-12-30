import test from "node:test";
import assert from "node:assert/strict";
import { Application, Contact, Registration } from "../src/lib/validation.ts";
const person = { email: "a@x.test", password: "long-password-1", full_name: "Test Person", phone: "+251900000000", date_of_birth: "1990-01-01", consent: "on",
  gender: "", address: "", city: "", region: "", occupation: "", emergency_name: "", emergency_phone: "" };
const ok = (schema, value) => schema.safeParse(value).success;
test("registration rules", () => {
  assert.ok(ok(Registration, person));
  for (const bad of [{ password: "short" }, { phone: "abc" }, { consent: undefined }, { email: "no" }]) assert.ok(!ok(Registration, { ...person, ...bad }));
});
test("contact rules", () => {
  const c = { name: "Test", email: "a@x.test", phone: "", subject: "Hello", message: "A long enough message" };
  assert.ok(ok(Contact, c));
  assert.ok(!ok(Contact, { ...c, message: "short" }));
});
test("nobody can apply to be super administrator", () => {
  assert.ok(!ok(Application, { email: "a@x.test", password: "long-password-1", full_name: "Test", staff_role: "super_admin" }));
});
test("registration may use a phone without email", () => assert.ok(ok(Registration, { ...person, email: "" })));
