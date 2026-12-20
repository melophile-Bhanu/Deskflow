import React, { useEffect, useState, useRef } from "react";
import { createRoot } from "react-dom/client";
import { categories, priorities, statuses } from "./tickets";
import "./style.css";

const blank = {
  title: "",
  requester: "",
  description: "",
  owner: "",
  resolution: "",
  status: "Open",
  category: "Network",
  priority: "Medium",
};
async function api(path = "", method = "GET", body) {
  const response = await fetch("/api/tickets" + path, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (response.status === 204) return;
  const data = await response.json();
  if (!response.ok) throw Error(data.error);
  return data;
}
const time = (value) =>
  new Date(value).toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  });
const options = (list) =>
  list.map((item) => <option key={item}>{item}</option>);

function Editor({ ticket, close, refresh }) {
  const dialog = useRef(null);
  const [form, set] = useState(ticket);
  const [error, warn] = useState("");
  const [busy, lock] = useState(false);
  const editing = !!form._id;
  useEffect(() => {
    dialog.current.showModal();
  }, []);
  function field(name) {
    return {
      value: form[name],
      onChange: (e) => set({ ...form, [name]: e.target.value }),
    };
  }
  async function save(remove = false) {
    if (remove && !confirm("Permanently delete this ticket and its history?"))
      return;
    lock(true);
    try {
      await api(
        editing ? "/" + form._id : "",
        remove ? "DELETE" : editing ? "PUT" : "POST",
        { ...form, history: undefined },
      );
      close();
      refresh(true);
    } catch (e) {
      warn(e.message);
      lock(false);
    }
  }
  return (
    <dialog ref={dialog} onCancel={close} aria-label="Ticket editor">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          save();
        }}
      >
        <section>
          <h2>{editing ? "Ticket #" + form._id.slice(-6) : "New ticket"}</h2>
          <button type="button" onClick={close}>
            Close
          </button>
        </section>
        <label>
          Subject
          <input required maxLength={100} {...field("title")} />
        </label>
        <section>
          <label>
            Requester
            <input required maxLength={60} {...field("requester")} />
          </label>
          <label>
            Assigned technician
            <input maxLength={60} {...field("owner")} />
          </label>
        </section>
        <label>
          Description
          <textarea required maxLength={1500} {...field("description")} />
        </label>
        <section>
          <label>
            Category
            <select {...field("category")}>{options(categories)}</select>
          </label>
          <label>
            Priority
            <select {...field("priority")}>{options(priorities)}</select>
          </label>
          {editing && (
            <label>
              Status<select {...field("status")}>{options(statuses)}</select>
            </label>
          )}
        </section>
        {editing && (
          <>
            <label>
              Resolution note
              <textarea maxLength={500} {...field("resolution")} />
            </label>
            <details>
              <summary>Activity history ({form.history.length})</summary>
              {form.history.map((h, i) => (
                <p key={i}>
                  {time(h.at)} · {h.status} · {h.owner || "Unassigned"}{" "}
                  {h.resolution}
                </p>
              ))}
            </details>
          </>
        )}
        {error && <p role="alert">{error}</p>}
        <section>
          {editing && (
            <button
              disabled={busy}
              type="button"
              className="danger"
              onClick={() => save(true)}
            >
              Delete
            </button>
          )}
          <button disabled={busy} className="primary">
            {editing ? "Save changes" : "Create ticket"}
          </button>
        </section>
      </form>
    </dialog>
  );
}

function App() {
  const [data, set] = useState({ tickets: [] });
  const [error, warn] = useState("");
  const [editor, edit] = useState(null);
  const [query, search] = useState("");
  const [status, filter] = useState("All tickets");
  const [priority, choose] = useState("All priorities");
  async function refresh(reset = false) {
    try {
      set(await api());
      warn("");
      if (reset) {
        filter("All tickets");
        choose("All priorities");
        search("");
      }
    } catch (e) {
      warn(e.message);
    }
  }
  useEffect(() => {
    refresh();
  }, []);
  const matches = (t, s) => s === "All tickets" || t.status === s;
  const visible = data.tickets.filter(
    (t) =>
      matches(t, status) &&
      (priority === "All priorities" || priority === t.priority) &&
      [t.title, t.requester, t.owner, t.category, t._id]
        .join(" ")
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  );
  return (
    <>
      <header>
        <section>
          <strong>
            <b>◩</b> Deskflow
          </strong>
          <span>
            IT support {data.demo ? " / Temporary demo" : " / Service desk"}
          </span>
        </section>
      </header>
      <main>
        <section>
          <h1>Ticket queue</h1>
          <button className="primary" onClick={() => edit(blank)}>
            ＋ New ticket
          </button>
        </section>
        <nav>
          {["All tickets", ...statuses].map((s, i) => (
            <button
              key={s}
              aria-pressed={status === s}
              onClick={() => filter(s)}
            >
              <i className={"s" + i} />
              {s}
              <strong>
                {data.tickets.filter((t) => matches(t, s)).length}
              </strong>
            </button>
          ))}
        </nav>
        <article>
          <section>
            <input
              type="search"
              aria-label="Search"
              placeholder="Search tickets, people or categories"
              value={query}
              onChange={(e) => search(e.target.value)}
            />
            <select
              aria-label="Priority filter"
              value={priority}
              onChange={(e) => choose(e.target.value)}
            >
              {options(["All priorities", ...priorities])}
            </select>
            <button onClick={() => refresh()}>Refresh</button>
          </section>
          {error && <p role="alert">{error}</p>}
          <div className="row headings">
            <span>Ticket / Requester</span>
            <span>Priority</span>
            <span>Status</span>
            <span>Technician</span>
            <span>Updated</span>
          </div>
          {visible.map((t) => (
            <button className="row" key={t._id} onClick={() => edit(t)}>
              <span>
                <strong>{t.title}</strong>
                <small>
                  #{t._id.slice(-6)} · {t.category} · {t.requester}
                </small>
              </span>
              <span className={t.priority}>{t.priority}</span>
              <span>
                <i className={"s" + (1 + statuses.indexOf(t.status))} />
                {t.status}
              </span>
              <span>{t.owner || "Unassigned"}</span>
              <span>{time(t.updated)}</span>
            </button>
          ))}
          {!visible.length && !error && (
            <center>
              {data.tickets.length
                ? "No matches. Try another filter."
                : "Your queue is empty. Create a ticket to get started."}
            </center>
          )}
        </article>
        {editor && (
          <Editor ticket={editor} close={() => edit(null)} refresh={refresh} />
        )}
      </main>
    </>
  );
}
createRoot(document.getElementById("root")).render(<App />);
