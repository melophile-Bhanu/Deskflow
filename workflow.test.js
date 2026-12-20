import test from "node:test";
import assert from "node:assert/strict";
import { validate } from "./tickets.js";
const sample = {
  title: "VPN unavailable",
  description: "Client disconnects",
  requester: "Test",
  category: "Network",
  priority: "High",
  status: "Open",
};
test("rejects blank subjects and unknown priorities", () => {
  assert.throws(() => validate({ ...sample, title: " " }), /title/);
  assert.throws(() => validate({ ...sample, priority: "Extreme" }), /priority/);
});
test("resolution requires an owner and a note", () => {
  const first = validate(sample);
  const final = { ...sample, status: "Resolved" };
  assert.throws(() => validate(final, first), /technician/);
  assert.throws(() => validate({ ...final, owner: "A" }, first), /fix/);
});
test(
  "live API workflow",
  { skip: !process.argv.includes("--live") },
  async () => {
    const url = "http://127.0.0.1:3000/api/tickets";
    async function request(method, path, body, status) {
      const r = await fetch(url + path, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      assert.equal(r.status, status);
      if (status !== 204) return r.json();
    }
    await request("POST", "", {}, 400);
    const first = await request("POST", "", sample, 201);
    const path = "/" + first._id;
    const active = await request(
      "PUT",
      path,
      { ...first, status: "In progress", owner: "Alex" },
      200,
    );
    await request("PUT", path, first, 409);
    const fixed = await request(
      "PUT",
      path,
      { ...active, status: "Resolved", resolution: "Updated client" },
      200,
    );
    const list = await request("GET", "", undefined, 200);
    assert.deepEqual(
      list.tickets.find((t) => t._id === first._id),
      fixed,
    );
    assert.equal(fixed.history.length, 3);
    await request("DELETE", path, fixed, 204);
    await request("DELETE", path, fixed, 404);
  },
);
