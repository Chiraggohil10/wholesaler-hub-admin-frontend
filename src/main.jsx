import { snapshotText } from "./product-options";
import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  LayoutDashboard,
  Package,
  Tags,
  Boxes,
  MapPin,
  PanelTop,
  ClipboardList,
  Users,
  LogOut,
  Menu,
  Plus,
  Pencil,
  Trash2,
  Search,
  ArrowRight,
  RefreshCw,
} from "lucide-react";
import { Dialog, media, request, rupees } from "./core";
import { Editor, emptyRecord, Field } from "./Editors";
import Inventory from "./Inventory";
import "./base.css";
import "./admin.css";
const pages = [
  ["overview", "Overview", LayoutDashboard],
  ["products", "Products", Package],
  ["categories", "Categories", Tags],
  ["inventory", "Inventory", Boxes],
  ["orders", "Orders", ClipboardList],
  ["customers", "Customers", Users],
  ["branches", "Branches", MapPin],
  ["settings", "Storefront content", PanelTop],
];
const tab = () =>
  pages.some((p) => p[0] === location.hash.slice(1))
    ? location.hash.slice(1)
    : "overview";
const pieceCount = (p) => p.variants.reduce((n, v) => n + v.stock, 0);
function Login({ onLogin }) {
  const [password, set] = useState(""),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      onLogin(
        (await request("/auth/admin", { method: "POST", body: { password } }))
          .token,
      );
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="login-page">
      <div className="login-art">
        <img src="/mark.svg" alt="" />
        <div className="eyebrow">Wholesale studio</div>
        <h1>
          Studio
          <br />
          <em>workspace.</em>
        </h1>
      </div>
      <form className="login-form stack" onSubmit={submit}>
        <div className="eyebrow">Administration</div>
        <h2>Welcome back</h2>
        <p className="muted">Sign in to manage your wholesale store.</p>
        <Field
          label="Admin password"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={set}
        />
        {error && <p className="notice">{error}</p>}
        <button className="btn" disabled={busy}>
          {busy ? "Signing in…" : "Sign in"}
          <ArrowRight size={16} />
        </button>
      </form>
    </main>
  );
}
function App() {
  const [token, setToken] = useState(
      sessionStorage.getItem("studio-admin") || "",
    ),
    [data, setData] = useState(null),
    [page, setPage] = useState(tab),
    [menu, setMenu] = useState(false);
  const [error, setError] = useState(""),
    [flash, setFlash] = useState(""),
    [editor, edit] = useState(null),
    [del, setDel] = useState(null),
    [order, setOrder] = useState(null),
    [cust, setCust] = useState(null),
    [bal, setBal] = useState(0),
    [busy, setBusy] = useState(false),
    [localError, setLocalError] = useState(""),
    [q, setQ] = useState("");
  const signout = () => {
    sessionStorage.removeItem("studio-admin");
    setToken("");
    setData(null);
    edit(null);
    setOrder(null);
    setCust(null);
    setDel(null);
  };
  async function reload() {
    const state = await request("/admin/state", { token });
    setData(state);
    setError("");
  }
  function failure(e) {
    if (e.status === 401) signout();
    else setError(e.message);
  }
  useEffect(() => {
    if (token) reload().catch(failure);
  }, [token]);
  useEffect(() => {
    const fn = () => {
      setPage(tab());
      setMenu(false);
      setQ("");
      window.scrollTo(0, 0);
    };
    window.addEventListener("hashchange", fn);
    return () => window.removeEventListener("hashchange", fn);
  }, []);
  useEffect(() => {
    if (flash) {
      const id = setTimeout(() => setFlash(""), 2400);
      return () => clearTimeout(id);
    }
  }, [flash]);
  async function action(fn, message) {
    setBusy(true);
    setLocalError("");
    try {
      await fn();
      await reload();
      setFlash(message);
      setOrder(null);
      setCust(null);
      setDel(null);
    } catch (e) {
      setLocalError(e.message);
    } finally {
      setBusy(false);
    }
  }
  if (!token)
    return (
      <Login
        onLogin={(t) => {
          sessionStorage.setItem("studio-admin", t);
          setToken(t);
        }}
      />
    );
  if (!data)
    return (
      <main className="loading">
        <h1>Studio workspace</h1>
        <p>{error || "Loading your store…"}</p>
        {error && (
          <button className="btn" onClick={() => reload().catch(failure)}>
            Retry
          </button>
        )}
      </main>
    );
  const nav = (id) => {
    setMenu(false);
    location.hash = id;
  };
  const site = data.settings,
    search = (list) =>
      list.filter((r) =>
        [r.name, r.sku, r.email, r.address]
          .filter(Boolean)
          .join(" ")
          .toLowerCase()
          .includes(q.toLowerCase()),
      );
  const totalPieces = data.products.reduce((n, p) => n + pieceCount(p), 0),
    pending = data.orders.filter((o) => o.status === "Requested").length;
  const title = pages.find((p) => p[0] === page)?.[1];
  const openOrder = (o) => {
    setLocalError("");
    setOrder(o);
  };
  function orderList(orders) {
    return orders.length ? (
      <div className="panel table-wrap">
        <table>
          <thead>
            <tr>
              <th>Customer</th>
              <th>Branch</th>
              <th>Payable</th>
              <th>Status</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {orders.map((o) => (
              <tr key={o.id}>
                <td>
                  <strong>{o.bill.name}</strong>
                  <small>{o.bill.stamp}</small>
                </td>
                <td>{o.bill.branch.name}</td>
                <td>{rupees(o.bill.payable / 100)}</td>
                <td>
                  <span
                    className={
                      "badge " + (o.status === "Requested" ? "warn" : "")
                    }
                  >
                    {o.status}
                  </span>
                </td>
                <td>
                  <button className="textbtn" onClick={() => openOrder(o)}>
                    View
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    ) : (
      <p className="empty">
        <b>No order requests yet</b>WhatsApp checkout requests appear here.
      </p>
    );
  }
  return (
    <div className="console">
      <aside className={"sidebar " + (menu ? "open" : "")}>
        <div className="brand">
          <img src={site.logo ? media(site.logo) : "/mark.svg"} alt="" />
          <span>
            <strong>{site.name}</strong>
            <small>Studio admin</small>
          </span>
        </div>
        <nav>
          {pages.map(([id, label, Icon]) => (
            <a
              key={id}
              className={page === id ? "sel" : ""}
              href={"#" + id}
              onClick={() => setMenu(false)}
            >
              <Icon size={18} />
              {label}
            </a>
          ))}
        </nav>
        <button
          className="logout"
          onClick={async () => {
            try {
              await request("/auth/logout", { method: "POST", token });
            } finally {
              signout();
            }
          }}
        >
          <LogOut size={17} /> Sign out
        </button>
      </aside>
      {menu && (
        <button
          className="veil"
          aria-label="Close navigation"
          onClick={() => setMenu(false)}
        />
      )}
      <main className="workspace">
        <header className="admin-bar">
          <div className="row">
            <button
              className="icon mobile"
              aria-label="Navigation"
              onClick={() => setMenu(!menu)}
            >
              <Menu />
            </button>
            <span>
              Wholesale Hub <b>/</b> {title}
            </span>
          </div>
          <button
            className="icon"
            aria-label="Refresh data"
            onClick={() => reload().catch(failure)}
          >
            <RefreshCw size={17} />
          </button>
        </header>
        <div className="work-body">
          <div className="page-title">
            <div>
              <div className="eyebrow">{site.tagline}</div>
              <h1>{title}</h1>
            </div>
            {["products", "categories", "branches"].includes(page) && (
              <button
                className="btn"
                onClick={() =>
                  edit({ kind: page, initial: emptyRecord(page, data) })
                }
              >
                <Plus size={16} /> Add{" "}
                {
                  {
                    products: "product",
                    categories: "category",
                    branches: "branch",
                  }[page]
                }
              </button>
            )}
            {page === "settings" && (
              <button
                className="btn"
                onClick={() => edit({ kind: "settings", initial: site })}
              >
                <Pencil size={15} /> Edit content
              </button>
            )}
          </div>
          {error && <p className="notice">{error}</p>}
          {page === "overview" && (
            <>
              <div className="metrics">
                {[
                  [
                    Package,
                    "Catalogue styles",
                    data.products.length,
                    "products",
                  ],
                  [Boxes, "Pieces in stock", totalPieces, "inventory"],
                  [ClipboardList, "Pending requests", pending, "orders"],
                  [MapPin, "Order branches", data.branches.length, "branches"],
                ].map(([Icon, label, num, to]) => (
                  <button key={to} onClick={() => nav(to)}>
                    <Icon size={19} />
                    <strong>{num}</strong>
                    <span>{label}</span>
                  </button>
                ))}
              </div>
              <div className="spread sub">
                <h2>Latest orders</h2>
                <button className="textbtn" onClick={() => nav("orders")}>
                  All orders <ArrowRight size={14} />
                </button>
              </div>
              {orderList(data.orders.slice(0, 5))}
              <div className="spread sub">
                <h2>Catalogue styles</h2>
                <button className="textbtn" onClick={() => nav("products")}>
                  Manage styles <ArrowRight size={14} />
                </button>
              </div>
              <div className="mini-grid">
                {data.products.slice(0, 4).map((p) => (
                  <button
                    key={p.id}
                    onClick={() => edit({ kind: "products", initial: p })}
                  >
                    <img src={media(p.images[0])} alt="" />
                    <b>{p.name}</b>
                    <small>{pieceCount(p)} pieces</small>
                  </button>
                ))}
              </div>
            </>
          )}
          {["products", "categories", "branches", "customers"].includes(
            page,
          ) && (
            <div className="panel toolbar">
              <label className="search">
                <Search size={17} />
                <input
                  value={q}
                  placeholder={"Search " + page}
                  onChange={(e) => setQ(e.target.value)}
                />
              </label>
            </div>
          )}
          {["products", "categories", "branches"].includes(page) && (
            <div className="panel record-list">
              {search(data[page]).map((r) => (
                <article key={r.id}>
                  {page === "products" ? (
                    <img src={media(r.images[0])} alt="" />
                  ) : (
                    <div className="record-symbol">
                      {page === "branches" ? (
                        <MapPin size={20} />
                      ) : (
                        <Tags size={20} />
                      )}
                    </div>
                  )}
                  <div className="record-copy">
                    <b>{r.name}</b>
                    <small>
                      {page === "products"
                        ? [
                            r.sku,
                            data.categories.find((c) => c.id === r.categoryId)
                              ?.name,
                            pieceCount(r) + " pcs",
                            r.active ? "Visible" : "Hidden",
                          ].join(" · ")
                        : page === "branches"
                          ? r.address + " · +" + r.whatsapp
                          : data.products.filter((p) => p.categoryId === r.id)
                              .length + " catalogue styles"}
                    </small>
                  </div>
                  <button
                    className="icon"
                    aria-label={"Edit " + r.name}
                    onClick={() => edit({ kind: page, initial: r })}
                  >
                    <Pencil size={16} />
                  </button>
                  <button
                    className="icon"
                    aria-label={"Delete " + r.name}
                    onClick={() => {
                      setLocalError("");
                      setDel({ kind: page, r });
                    }}
                  >
                    <Trash2 size={16} />
                  </button>
                </article>
              ))}
              {!search(data[page]).length && (
                <p className="empty">No matching records.</p>
              )}
            </div>
          )}
          {page === "inventory" && (
            <Inventory {...{ data, token, reload, notify: setFlash }} />
          )}
          {page === "orders" && orderList(data.orders)}
          {page === "customers" && (
            <div className="panel record-list">
              {search(data.customers).map((c) => (
                <article key={c.id}>
                  <div className="record-copy">
                    <b>{c.name}</b>
                    <small>{c.email}</small>
                  </div>
                  <b>{rupees(c.balance / 100)}</b>
                  <button
                    className="textbtn"
                    onClick={() => {
                      setLocalError("");
                      setCust(c);
                      setBal(c.balance / 100);
                    }}
                  >
                    Edit balance
                  </button>
                </article>
              ))}
              {!search(data.customers).length && (
                <p className="empty">No matching customers.</p>
              )}
            </div>
          )}
          {page === "settings" && (
            <div className="cms-preview">
              <img src={media(site.heroImage)} alt="Homepage campaign" />
              <div>
                <div className="eyebrow">Homepage campaign</div>
                <h2>
                  {site.heroTitle} <em>{site.heroAccent}</em>
                </h2>
                <p>{site.heroBody}</p>
                <hr />
                <h3>{site.aboutTitle}</h3>
                <p>{site.about}</p>
                <small>
                  {site.sections.length} content sections · {site.links.length}{" "}
                  external links
                </small>
              </div>
            </div>
          )}
        </div>
      </main>
      {editor && (
        <Editor
          {...editor}
          data={data}
          token={token}
          close={() => edit(null)}
          onSave={async () => {
            await reload();
            setFlash("Changes saved");
          }}
        />
      )}
      {del && (
        <Dialog title="Delete record" onClose={() => setDel(null)}>
          <div className="pad stack">
            <p>
              Delete <b>{del.r.name}</b> from the store?
            </p>
            {localError && <p className="notice">{localError}</p>}
            <div className="row">
              <button className="btn secondary" onClick={() => setDel(null)}>
                Keep record
              </button>
              <button
                className="btn"
                disabled={busy}
                onClick={() =>
                  action(
                    () =>
                      request("/admin/records/" + del.kind + "/" + del.r.id, {
                        method: "DELETE",
                        token,
                        body: { revision: del.r.revision },
                      }),
                    "Record deleted",
                  )
                }
              >
                Delete
              </button>
            </div>
          </div>
        </Dialog>
      )}
      {order && (
        <Dialog title="Order request" onClose={() => setOrder(null)}>
          <div className="pad stack">
            <div>
              <h3>{order.bill.name}</h3>
              <small>
                {order.bill.branch.name} · {order.bill.stamp}
              </small>
            </div>
            {order.bill.lines.map((l) => (
              <div
                className="spread order-item"
                key={l.productId + l.variantId}
              >
                <div>
                  <b>{l.name}</b>
                  <small>
                    {snapshotText(l) || "Standard"} · {l.qty} ×{" "}
                    {rupees(l.rate / 100)}
                  </small>
                </div>
                {rupees(l.total / 100)}
              </div>
            ))}
            <p>
              Bill total {rupees(order.bill.total / 100)} · Old balance{" "}
              {rupees(order.bill.balance / 100)}
            </p>
            <b>Net payable {rupees(order.bill.payable / 100)}</b>
            {localError && <p className="notice">{localError}</p>}
            {order.status === "Requested" ? (
              <>
                <small>
                  Confirm after the customer contacts the branch. Confirmation
                  deducts stock.
                </small>
                <div className="row">
                  {["Confirmed", "Cancelled"].map((status) => (
                    <button
                      className={
                        "btn " + (status === "Cancelled" ? "secondary" : "")
                      }
                      disabled={busy}
                      key={status}
                      onClick={() =>
                        action(
                          () =>
                            request("/admin/orders/" + order.id, {
                              method: "PUT",
                              token,
                              body: { status },
                            }),
                          "Order updated",
                        )
                      }
                    >
                      {status === "Confirmed"
                        ? "Confirm order"
                        : "Cancel request"}
                    </button>
                  ))}
                </div>
              </>
            ) : (
              <span>{order.status}</span>
            )}
          </div>
        </Dialog>
      )}
      {cust && (
        <Dialog title="Customer balance" onClose={() => setCust(null)}>
          <form
            className="pad stack"
            onSubmit={(e) => {
              e.preventDefault();
              action(
                () =>
                  request("/admin/customers/" + cust.id + "/balance", {
                    method: "PUT",
                    token,
                    body: {
                      balance: Math.round(bal * 100),
                      previous: cust.balance,
                    },
                  }),
                "Balance updated",
              );
            }}
          >
            <p>
              {cust.name} · {cust.email}
            </p>
            <Field
              label="Old balance (₹)"
              type="number"
              min={0}
              step="0.01"
              value={bal}
              onChange={setBal}
            />
            {localError && <p className="notice">{localError}</p>}
            <button disabled={busy} className="btn">
              Save balance
            </button>
          </form>
        </Dialog>
      )}
      {flash && (
        <div className="flash" role="status">
          {flash}
        </div>
      )}
    </div>
  );
}
createRoot(document.getElementById("root")).render(<App />);
