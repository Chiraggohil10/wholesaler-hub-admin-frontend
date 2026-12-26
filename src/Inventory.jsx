import React, { useState } from "react";
import { ArrowDownUp, Search } from "lucide-react";
import { Dialog, request, media } from "./core";
import { Field } from "./Editors";
import { variantText, snapshotText } from "./product-options";
export default function Inventory({ data, token, reload, notify }) {
  const [q, setQ] = useState(""),
    [status, setStatus] = useState("all"),
    [editing, edit] = useState(null),
    [mode, setMode] = useState("increase"),
    [qty, setQty] = useState(1),
    [reason, setReason] = useState(""),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  const rows = data.products
    .flatMap((p) => p.variants.map((v) => ({ p, v })))
    .filter(
      ({ p, v }) =>
        (p.name + " " + p.sku + " " + variantText(p, v))
          .toLowerCase()
          .includes(q.toLowerCase()) &&
        (status === "all" ||
          (status === "out" ? v.stock === 0 : v.stock > 0 && v.stock <= 5)),
    );
  async function save(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const { p, v } = editing;
      await request("/admin/stock", {
        method: "POST",
        token,
        body: {
          productId: p.id,
          variantId: v.id,
          revision: p.revision,
          mode,
          quantity: Number(qty),
          reason,
        },
      });
      await reload();
      edit(null);
      notify("Stock updated");
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  if (editing)
    return (
      <section className="editor-page">
        <div className="editor-top">
          <button className="textbtn" onClick={() => edit(null)}>
            ← Back to inventory
          </button>
          <h1>Adjust stock</h1>
        </div>
        <form className="editor-form stack" onSubmit={save}>
          <h3>{editing.p.name}</h3>
          <p className="muted">
            {variantText(editing.p, editing.v) || "Standard"} ·{" "}
            {editing.v.stock} pieces available
          </p>
          <label className="field">
            Adjustment
            <select
              aria-label="Adjustment"
              value={mode}
              onChange={(e) => setMode(e.target.value)}
            >
              <option value="increase">Increase stock</option>
              <option value="decrease">Decrease stock</option>
              <option value="out">Mark out of stock</option>
            </select>
          </label>
          {mode !== "out" && (
            <Field
              label="Pieces"
              type="number"
              min={1}
              max={mode === "decrease" ? editing.v.stock : 1000000}
              value={qty}
              onChange={setQty}
            />
          )}
          <Field
            label="Reason (optional)"
            required={false}
            value={reason}
            onChange={setReason}
          />
          {error && <p className="notice">{error}</p>}
          <button className="btn" disabled={busy}>
            Apply adjustment
          </button>
        </form>
      </section>
    );
  return (
    <>
      <div className="panel toolbar">
        <label className="search">
          <Search size={17} />
          <input
            placeholder="Search name, SKU, size or colour"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </label>
        <select
          className="control narrow"
          aria-label="Stock status"
          value={status}
          onChange={(e) => setStatus(e.target.value)}
        >
          <option value="all">All stock</option>
          <option value="out">Out of stock</option>
          <option value="low">Low stock (1–5)</option>
        </select>
      </div>
      <div className="panel table-wrap">
        <table>
          <thead>
            <tr>
              <th>Style / SKU</th>
              <th>Variant options</th>
              <th>Pieces</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {rows.map(({ p, v }) => (
              <tr key={p.id + v.id}>
                <td>
                  <strong>{p.name}</strong>
                  <small>{p.sku}</small>
                </td>
                <td>{variantText(p, v) || "Standard"}</td>
                <td>
                  <span className={"badge " + (!v.stock ? "warn" : "")}>
                    {v.stock}
                  </span>
                </td>
                <td>
                  <button
                    className="textbtn"
                    onClick={() => {
                      edit({ p, v });
                      setMode("increase");
                      setQty(1);
                      setReason("");
                      setError("");
                    }}
                  >
                    <ArrowDownUp size={15} /> Adjust
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!rows.length && <p className="empty">No matching stock.</p>}
      </div>
      <h2 className="sub">Recent movements</h2>
      <div className="panel table-wrap">
        {data.movements.length ? (
          <table>
            <thead>
              <tr>
                <th>When</th>
                <th>Style</th>
                <th>Change</th>
                <th>Reason</th>
              </tr>
            </thead>
            <tbody>
              {data.movements.map((m, i) => (
                <tr key={i}>
                  <td>{new Date(m.time).toLocaleString("en-IN")}</td>
                  <td>
                    {m.product}
                    <small>{snapshotText(m) || "Standard"}</small>
                  </td>
                  <td>
                    {m.delta > 0 ? "+" : ""}
                    {m.delta}
                  </td>
                  <td>{m.reason}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p className="empty">Stock adjustments will appear here.</p>
        )}
      </div>
    </>
  );
}
