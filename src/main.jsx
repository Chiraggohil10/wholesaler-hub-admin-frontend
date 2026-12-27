import { snapshotText } from "./product-options";
import React, { useEffect, useState, useMemo } from "react";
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
import "./design.css";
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
const pathNow = () => {
  const p =
    location.hash.slice(1) ||
    location.pathname.replace(/^\/admin\/?/, "").replace(/^\//, "") ||
    "overview";
  return /^orders\/[^/]+$/.test(p) ? p.replace("orders/", "orders/view/") : p;
};
const tab = () =>
  pages.some((p) => p[0] === pathNow().split("/")[0])
    ? pathNow().split("/")[0]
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
    [path, setPath] = useState(pathNow),
    [menu, setMenu] = useState(false);
  const [error, setError] = useState(""),
    [flash, setFlash] = useState(""),
    [del, setDel] = useState(null),
    [bal, setBal] = useState(0),
    [busy, setBusy] = useState(false),
    [localError, setLocalError] = useState(""),
    [q, setQ] = useState(""),
    [orderStatus, setOrderStatus] = useState("all"),
    [productCategory, setProductCategory] = useState("all"),
    [productStock, setProductStock] = useState("all"),
    [productVisibility, setProductVisibility] = useState("all");
  useEffect(() => {
    const p = data?.settings?.presentation;
    if (!p) return;
    const root = document.documentElement;
    for (const [k, v] of Object.entries({
      "--color-primary": p.primary,
      "--color-secondary": p.secondary || p.primary,
      "--color-accent": p.accent,
      "--color-surface": p.surface,
      "--color-bg": p.background || "#f6f7f9",
    }))
      root.style.setProperty(k, v);
    const c = p.primary
      .slice(1)
      .match(/../g)
      .map((x) => parseInt(x, 16) / 255)
      .map((x) => (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4));
    root.style.setProperty(
      "--on-primary",
      0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2] > 0.179
        ? "#17262f"
        : "#fff",
    );
  }, [data]);
  const signout = () => {
    sessionStorage.removeItem("studio-admin");
    setToken("");
    setData(null);
    location.hash = "overview";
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
    if (token) {
      reload().catch(failure);
      const timer = setInterval(() => {
        if (!document.hidden && !path.includes("/")) reload().catch(failure);
      }, 20000);
      return () => clearInterval(timer);
    }
  }, [token, path]);
  useEffect(() => {
    const fn = () => {
      setPage(tab());
      setPath(pathNow());
      setLocalError("");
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
      if (path.includes("/")) location.hash = page;
      setDel(null);
    } catch (e) {
      setLocalError(e.message);
    } finally {
      setBusy(false);
    }
  }
  const [routeKind, routeAction, recordId] = path.split("/");
  const editor = useMemo(() => {
    if (
      !data ||
      !["products", "categories", "branches", "settings"].includes(routeKind)
    )
      return null;
    if (routeAction === "new" && routeKind !== "settings")
      return { kind: routeKind, initial: emptyRecord(routeKind, data) };
    if (routeAction === "edit") {
      const initial =
        routeKind === "settings"
          ? data.settings
          : data[routeKind].find((r) => r.id === recordId);
      return initial ? { kind: routeKind, initial } : null;
    }
    return null;
  }, [data, path]);
  const order =
    routeKind === "orders" && routeAction === "view"
      ? data?.orders.find((o) => o.id === recordId)
      : null;
  const cust =
    routeKind === "customers" && routeAction === "edit"
      ? data?.customers.find((c) => c.id === recordId)
      : null;
  useEffect(() => {
    if (cust) setBal(cust.balance / 100);
  }, [cust?.id, cust?.balance]);
  const edit = (e) => {
    location.hash =
      e.kind + (e.initial.revision ? "/edit/" + e.initial.id : "/new");
  };
  const closePage = () => {
    location.hash = page;
  };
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
  const filteredProducts = search(data.products).filter(
    (p) =>
      (productCategory === "all" ||
        p.categoryId === productCategory ||
        p.subcategoryId === productCategory) &&
      (productStock === "all" ||
        pieceCount(p) > 0 === (productStock === "in")) &&
      (productVisibility === "all" ||
        p.active === (productVisibility === "visible")),
  );
  const filteredOrders = data.orders.filter(
    (o) =>
      (orderStatus === "all" || o.status === orderStatus) &&
      [
        o.id,
        o.bill.orderNumber,
        o.bill.name,
        o.bill.branch.name,
        o.status,
        o.customer?.email,
        o.customer?.company,
        o.channel,
        o.bill.purchaseRef,
      ]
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
    location.hash = "orders/view/" + o.id;
  };
  function exportOrders(orders) {
    const escape = (v) =>
      '"' +
      String(v ?? "")
        .replace(/^[=+@-]/, "'$&")
        .replaceAll('"', '""') +
      '"';
    const rows = [
      [
        "Order",
        "Customer",
        "Business",
        "Phone",
        "City",
        "Branch",
        "Status",
        "Amount",
      ],
      ...orders.map((o) => [
        o.bill.orderNumber || o.id,
        o.bill.name,
        o.customer?.company,
        o.customer?.phone,
        o.customer?.city,
        o.bill.branch.name,
        o.status,
        o.bill.payable / 100,
      ]),
    ];
    const url = URL.createObjectURL(
      new Blob(
        ["\ufeff" + rows.map((r) => r.map(escape).join(",")).join("\r\n")],
        { type: "text/csv;charset=utf-8" },
      ),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = "wholesale-orders.csv";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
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
                  <small>
                    #{o.id.slice(0, 8).toUpperCase()} · {o.bill.stamp}
                  </small>
                  <small>{o.channel || "whatsapp"}</small>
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
        <b>No order requests yet</b>Authenticated website and WhatsApp order
        requests appear here.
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
            <small>Wholesale management</small>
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
          {editor || order || cust ? (
            <>
              {editor && (
                <Editor
                  {...editor}
                  data={data}
                  token={token}
                  key={path}
                  close={closePage}
                  onSave={async () => {
                    await reload();
                    setFlash("Changes saved");
                  }}
                />
              )}{" "}
              {order && (
                <section className="editor-page">
                  <div className="editor-top">
                    <button className="textbtn" onClick={closePage}>
                      ← Back to orders
                    </button>
                    <h1>Order #{order.id.slice(0, 8).toUpperCase()}</h1>
                    <span className="badge">{order.status}</span>
                  </div>
                  <div className="pad stack">
                    <div>
                      <h3>{order.bill.name}</h3>
                      <p>{order.bill.orderNumber || order.id.slice(0, 8)}</p>
                      {order.bill.purchaseRef && (
                        <p>PO reference: {order.bill.purchaseRef}</p>
                      )}
                      {order.bill.note && <p>Order note: {order.bill.note}</p>}
                      <p>
                        {order.customer?.email || ""}{" "}
                        {order.customer?.phone || ""}{" "}
                        {order.customer?.company || ""}
                      </p>
                      <small>Channel: {order.channel || "whatsapp"}</small>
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
                    <div className="order-stage">
                      <h3>Pickup workflow</h3>
                      <div className="stage-track">
                        {[
                          "Requested",
                          "Confirmed",
                          "Ready for pickup",
                          "Completed",
                        ].map((status, i) => (
                          <div
                            key={status}
                            className={
                              [
                                "Requested",
                                "Confirmed",
                                "Ready for pickup",
                                "Completed",
                              ].indexOf(order.status) >= i
                                ? "complete"
                                : ""
                            }
                          >
                            <span>{i + 1}</span>
                            <b>{status}</b>
                          </div>
                        ))}
                      </div>
                    </div>
                    {order.status === "Requested" && (
                      <p className="muted">
                        Confirming the order reserves stock immediately. Once
                        packed, mark it ready for pickup.
                      </p>
                    )}
                    {order.status === "Confirmed" && (
                      <p className="muted">
                        Prepare the order, then mark it ready for the customer
                        to collect.
                      </p>
                    )}
                    {order.status === "Ready for pickup" && (
                      <p className="muted">
                        Mark completed only once the customer has collected the
                        goods.
                      </p>
                    )}
                    <div className="row">
                      {(
                        {
                          Requested: ["Confirmed", "Cancelled"],
                          Confirmed: ["Ready for pickup", "Cancelled"],
                          "Ready for pickup": ["Completed", "Cancelled"],
                        }[order.status] || []
                      ).map((status) => (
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
                          {
                            {
                              Confirmed: "Confirm order",
                              "Ready for pickup": "Mark ready for pickup",
                              Completed: "Mark collected",
                              Cancelled: "Cancel order",
                            }[status]
                          }
                        </button>
                      ))}
                    </div>
                    {order.status === "Ready for pickup" &&
                      order.customer?.phone && (
                        <a
                          className="btn secondary fit"
                          href={
                            "https://wa.me/" +
                            (order.customer.phone.replace(/[^0-9]/g, "")
                              .length === 10
                              ? "91"
                              : "") +
                            order.customer.phone.replace(/[^0-9]/g, "") +
                            "?text=" +
                            encodeURIComponent(
                              "Your order #" +
                                order.id.slice(0, 8).toUpperCase() +
                                " is ready for pickup at " +
                                order.bill.branch.name +
                                ".",
                            )
                          }
                          target="_blank"
                          rel="noreferrer"
                        >
                          Notify customer on WhatsApp
                        </a>
                      )}
                  </div>
                </section>
              )}
              {cust && (
                <section className="editor-page">
                  <div className="editor-top">
                    <button className="textbtn" onClick={closePage}>
                      ← Back to customers
                    </button>
                    <h1>Customer details</h1>
                  </div>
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
                      {cust.name} · {cust.email} · {cust.company} · {cust.phone}{" "}
                      · {cust.city} {cust.state}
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
                  <div className="pad stack">
                    <h2>Customer order history</h2>
                    {orderList(data.orders.filter((o) => o.owner === cust.id))}
                  </div>
                </section>
              )}
            </>
          ) : (
            <>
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
                      [
                        MapPin,
                        "Order branches",
                        data.branches.length,
                        "branches",
                      ],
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
                  {page === "products" && (
                    <div className="order-filters">
                      <select
                        aria-label="Filter by category"
                        value={productCategory}
                        onChange={(e) => setProductCategory(e.target.value)}
                      >
                        <option value="all">All categories</option>
                        {data.categories.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name}
                          </option>
                        ))}
                      </select>
                      <select
                        aria-label="Filter by stock"
                        value={productStock}
                        onChange={(e) => setProductStock(e.target.value)}
                      >
                        <option value="all">All stock</option>
                        <option value="in">In stock</option>
                        <option value="out">Out of stock</option>
                      </select>
                      <select
                        aria-label="Filter by visibility"
                        value={productVisibility}
                        onChange={(e) => setProductVisibility(e.target.value)}
                      >
                        <option value="all">All visibility</option>
                        <option value="visible">Visible</option>
                        <option value="hidden">Hidden</option>
                      </select>
                    </div>
                  )}
                </div>
              )}
              {page === "products" && (
                <section className="panel product-admin-list">
                  <div className="admin-product-row admin-product-labels">
                    <span>Product / SKU</span>
                    <span>Category</span>
                    <span>Quantity / stock</span>
                    <span>Visibility</span>
                    <span>Actions</span>
                  </div>
                  {filteredProducts.map((r) => (
                    <article className="admin-product-row" key={r.id}>
                      <div className="admin-product-title">
                        <img src={media(r.images[0])} alt="" />
                        <div>
                          <b>{r.name}</b>
                          <small>{r.sku}</small>
                        </div>
                      </div>
                      <span>
                        {
                          data.categories.find((c) => c.id === r.categoryId)
                            ?.name
                        }
                      </span>
                      <span>
                        <b>{pieceCount(r)}</b> pcs{" "}
                        <small>
                          {pieceCount(r) ? "In stock" : "Out of stock"}
                        </small>
                      </span>
                      <button
                        className="btn secondary fit"
                        disabled={busy}
                        onClick={() =>
                          action(
                            () =>
                              request("/admin/records/products/" + r.id, {
                                method: "PUT",
                                token,
                                body: { ...r, active: !r.active },
                              }),
                            "Product visibility updated",
                          )
                        }
                      >
                        {r.active ? "Visible" : "Hidden"}
                      </button>
                      <div className="row">
                        <button
                          className="icon"
                          aria-label={"Edit " + r.name}
                          onClick={() => edit({ kind: "products", initial: r })}
                        >
                          <Pencil size={16} />
                        </button>
                        <button
                          className="icon"
                          aria-label={"Delete " + r.name}
                          onClick={() => setDel({ kind: "products", r })}
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </article>
                  ))}
                  {!filteredProducts.length && (
                    <p className="empty">No matching products.</p>
                  )}
                </section>
              )}
              {["categories", "branches"].includes(page) && (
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
                                data.categories.find(
                                  (c) => c.id === r.categoryId,
                                )?.name,
                                pieceCount(r) + " pcs",
                                r.active ? "Visible" : "Hidden",
                              ].join(" · ")
                            : page === "branches"
                              ? r.address + " · +" + r.whatsapp
                              : data.products.filter(
                                  (p) => p.categoryId === r.id,
                                ).length +
                                " products" +
                                (r.active === false
                                  ? " · Hidden"
                                  : " · Visible")}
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
              {page === "orders" && (
                <>
                  <div className="panel toolbar">
                    <label className="search">
                      <Search size={17} />
                      <input
                        value={q}
                        placeholder="Search order number, customer, branch or status"
                        onChange={(e) => setQ(e.target.value)}
                      />
                    </label>
                    <button
                      className="btn secondary"
                      onClick={() => exportOrders(filteredOrders)}
                    >
                      Export CSV
                    </button>
                    <select
                      aria-label="Order status"
                      value={orderStatus}
                      onChange={(e) => setOrderStatus(e.target.value)}
                    >
                      {[
                        "all",
                        "Requested",
                        "Confirmed",
                        "Ready for pickup",
                        "Completed",
                        "Cancelled",
                      ].map((s) => (
                        <option key={s} value={s}>
                          {s === "all" ? "All statuses" : s}
                        </option>
                      ))}
                    </select>
                  </div>
                  {orderList(filteredOrders)}
                </>
              )}
              {page === "customers" && (
                <div className="panel record-list">
                  {search(data.customers).map((c) => (
                    <article key={c.id}>
                      <div className="record-copy">
                        <b>{c.name}</b>
                        <small>
                          {c.email} {c.phone || ""} {c.company || ""}
                          <br />
                          {c.city} {c.state} · {c.approval || "Approved"} ·{" "}
                          {data.orders.filter((o) => o.owner === c.id).length}{" "}
                          orders
                        </small>
                      </div>
                      <b>{rupees(c.balance / 100)}</b>
                      <button
                        className="btn secondary"
                        onClick={() =>
                          action(
                            () =>
                              request(
                                "/admin/customers/" + c.id + "/approval",
                                {
                                  method: "PUT",
                                  token,
                                  body: {
                                    approval:
                                      c.approval === "Blocked"
                                        ? "Approved"
                                        : "Blocked",
                                  },
                                },
                              ),
                            "Customer updated",
                          )
                        }
                      >
                        {c.approval === "Blocked" ? "Approve" : "Block"}
                      </button>
                      <button
                        className="textbtn"
                        onClick={() => {
                          setLocalError("");
                          location.hash = "customers/edit/" + c.id;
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
                      {site.sections.length} content sections ·{" "}
                      {site.links.length} external links
                    </small>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </main>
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
      {flash && (
        <div className="flash" role="status">
          {flash}
        </div>
      )}
    </div>
  );
}
createRoot(document.getElementById("root")).render(<App />);
