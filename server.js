import express from "express";
import { MongoClient, ObjectId } from "mongodb";
import { validate } from "./tickets.js";

const demo = process.argv.includes("--demo");
const rows = new Map();
let collection;
if (!demo) {
  const client = new MongoClient(
    process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/deskflow",
    { serverSelectionTimeoutMS: 5000 },
  );
  try {
    await client.connect();
    collection = client.db().collection("tickets");
  } catch {
    console.error(
      "Cannot connect to MongoDB. Start the service or check MONGODB_URI.",
    );
    process.exit(1);
  }
}
const app = express();
app.use(express.json({ limit: "32kb" }));
app.use(express.static("dist"));
app.get("/api/tickets", async (req, res) => {
  const tickets = demo
    ? [...rows.values()].sort((a, b) => b.updated.localeCompare(a.updated))
    : await collection.find().sort({ updated: -1 }).toArray();
  res.json({ tickets, demo });
});
app.param("id", async (req, res, next, id) => {
  if (!ObjectId.isValid(id))
    return res.status(400).json({ error: "Invalid ticket ID" });
  req.ticket = demo
    ? rows.get(id)
    : await collection.findOne({ _id: new ObjectId(id) });
  if (!req.ticket)
    return res
      .status(404)
      .json({ error: "Ticket no longer exists. Refresh the queue." });
  next();
});
function check(req, res, next) {
  try {
    req.data = validate(req.body, req.ticket);
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }
  next();
}
app.post("/api/tickets", check, async (req, res) => {
  const ticket = { ...req.data, _id: new ObjectId() };
  if (demo) rows.set(String(ticket._id), ticket);
  else await collection.insertOne(ticket);
  res.status(201).json(ticket);
});
function conflict(res) {
  return res
    .status(409)
    .json({ error: "Ticket changed. Close and refresh before retrying." });
}
app.put("/api/tickets/:id", check, async (req, res) => {
  const { _id, version } = req.ticket;
  if (req.body.version !== version) return conflict(res);
  const ticket = { ...req.data, _id };
  if (demo) rows.set(String(_id), ticket);
  else if (
    !(await collection.replaceOne({ _id, version }, ticket)).matchedCount
  )
    return conflict(res);
  res.json(ticket);
});
app.delete("/api/tickets/:id", async (req, res) => {
  const { _id, version } = req.ticket;
  if (req.body?.version !== version) return conflict(res);
  if (demo) rows.delete(String(_id));
  else if (!(await collection.deleteOne({ _id, version })).deletedCount)
    return conflict(res);
  res.sendStatus(204);
});
app.use((err, req, res, next) => {
  if (err.status === 400 || err.status === 413)
    return res
      .status(err.status)
      .json({ error: "Check request format and size." });
  res.status(500).json({ error: "Storage unavailable. Please retry." });
});
app.listen(process.env.PORT || 3000, "127.0.0.1", () =>
  console.log("Deskflow http://127.0.0.1:" + (process.env.PORT || 3000)),
);
