import React from "react";
import {
  Plus,
  Trash2,
  ChevronUp,
  ChevronDown,
  Eye,
  Palette,
  LayoutTemplate,
} from "lucide-react";
import { Field } from "./Editors";
export const defaults = {
  primary: "#183C48",
  accent: "#B56C46",
  surface: "#F6F5F1",
  showHero: true,
  showAnnouncement: true,
  showBranchBar: true,
  showAbout: true,
  showPriceList: true,
  showWishlist: true,
  showBillPdf: true,
  orderMode: "whatsapp",
  defaultLanguage: "gu",
  minimumOrderValue: 0,
  showQuickOrder: true,
  showStockQuantity: true,
  showPrices: true,
  showPricesOnlyAfterLogin: false,
  showStockStatus: true,
  enableCartAndCheckout: true,
  enableMeeshoFlipkartLinks: true,
  secondary: "#294952",
  background: "#FFFFFF",
  defaultWhatsAppNumber: "",
};
const presets = [
  ["Ocean", "#183C48", "#B56C46", "#F6F5F1"],
  ["Burgundy", "#7A1F2E", "#C98A3A", "#F7E8E2"],
  ["Forest", "#245543", "#D0A15B", "#EFF4EF"],
  ["Indigo", "#354D84", "#E6A449", "#F1F3FA"],
  ["Charcoal", "#292E36", "#B78955", "#F6F4F0"],
];
export function Check({ label, checked, onChange, description }) {
  return (
    <label className="toggle-row">
      <span>
        <b>{label}</b>
        {description && <small>{description}</small>}
      </span>
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
      />
      <i />
    </label>
  );
}
export function PresentationEditor({ value, onChange }) {
  const x = { ...defaults, ...value },
    update = (k, v) => onChange({ ...x, [k]: v });
  return (
    <div className="stack">
      <section className="settings-block">
        <h3>
          <Palette size={19} /> Theme & colours
        </h3>
        <p className="muted">
          Choose a preset or set custom brand colours. Changes are previewed
          here and applied to the entire storefront when saved.
        </p>
        <div className="theme-presets">
          {presets.map(([name, primary, accent, surface]) => (
            <button
              type="button"
              key={name}
              className={x.primary === primary ? "selected" : ""}
              onClick={() => onChange({ ...x, primary, accent, surface })}
            >
              <span style={{ background: primary }} />
              <span style={{ background: accent }} />
              <span style={{ background: surface }} />
              <b>{name}</b>
            </button>
          ))}
        </div>
        <div className="form-grid color-grid">
          {[
            ["primary", "Primary"],
            ["secondary", "Secondary"],
            ["background", "Page background"],
            ["accent", "Accent"],
            ["surface", "Surface"],
          ].map(([k, label]) => (
            <label className="field" key={k}>
              {label}
              <div className="color-control">
                <input
                  type="color"
                  value={x[k]}
                  onChange={(e) => update(k, e.target.value.toUpperCase())}
                />
                <input
                  aria-label={label + " hex"}
                  type="text"
                  pattern="#[0-9a-fA-F]{6}"
                  maxLength={7}
                  value={x[k]}
                  onChange={(e) => update(k, e.target.value)}
                />
              </div>
            </label>
          ))}
        </div>
        <div className="theme-preview" style={{ background: x.surface }}>
          <div style={{ background: x.primary }} className="preview-bar">
            <i style={{ background: x.accent }} />
          </div>
          <h3>Storefront preview</h3>
          <p>Product catalogue · wholesale pricing</p>
          <span style={{ background: x.primary }} className="preview-button">
            Shop collection
          </span>
          <span className="preview-accent" style={{ background: x.accent }} />
        </div>
      </section>
      <section className="settings-block">
        <h3>
          <LayoutTemplate size={19} /> Storefront modules
        </h3>
        <div className="form-grid">
          <label className="field">
            Default language
            <select
              value={x.defaultLanguage}
              onChange={(e) => update("defaultLanguage", e.target.value)}
            >
              <option value="gu">ગુજરાતી</option>
              <option value="en">English</option>
              <option value="hi">हिन्दी</option>
            </select>
          </label>
          <label className="field">
            Order method
            <select
              value={x.orderMode}
              onChange={(e) => update("orderMode", e.target.value)}
            >
              <option value="whatsapp">WhatsApp only (save order first)</option>
              <option value="website">Website order request only</option>
              <option value="both">Both website and WhatsApp</option>
            </select>
          </label>
        </div>
        <Field
          label="Minimum order value (₹, 0 = no limit)"
          type="number"
          min={0}
          max={10000000}
          step="0.01"
          value={x.minimumOrderValue ?? 0}
          onChange={(v) => update("minimumOrderValue", v === "" ? 0 : v)}
        />
        <Field
          label="Default WhatsApp number (international digits, optional; overrides branch)"
          required={false}
          value={x.defaultWhatsAppNumber}
          onChange={(v) => update("defaultWhatsAppNumber", v)}
        />
        <div className="toggle-grid">
          {[
            ["showPrices", "Show wholesale prices & MRP"],
            ["showPricesOnlyAfterLogin", "Require login to view prices"],
            ["showStockStatus", "Show stock availability"],
            ["enableCartAndCheckout", "Enable cart and checkout"],
            ["enableMeeshoFlipkartLinks", "Show marketplace links"],
            ["showHero", "Homepage hero"],
            ["showAnnouncement", "Announcement strip"],
            ["showBranchBar", "Branch selector in header"],
            ["showAbout", "Homepage about block"],
            ["showPriceList", "Catalogue price list PDF"],
            ["showQuickOrder", "Bulk quick order page"],
            ["showStockQuantity", "Show exact stock quantities"],
            ["showWishlist", "Wishlist / saved products"],
            ["showBillPdf", "Order label PDF"],
          ].map(([k, label]) => (
            <Check
              key={k}
              label={label}
              checked={x[k]}
              onChange={(v) => update(k, v)}
            />
          ))}
        </div>
      </section>
    </div>
  );
}
export function SectionsEditor({ sections, onChange }) {
  const change = (i, key, value) =>
    onChange(sections.map((r, j) => (i === j ? { ...r, [key]: value } : r)));
  const move = (i, delta) => {
    const list = [...sections];
    [list[i], list[i + delta]] = [list[i + delta], list[i]];
    onChange(list);
  };
  return (
    <div className="stack">
      {sections.map((r, i) => (
        <details key={r.key || i} className="settings-block cms-editor-section">
          <summary>
            <span>
              <b>{r.title || "New content section"}</b>
              <small>
                {r.enabled === false ? "Hidden" : "Visible"} ·{" "}
                {(r.cards || []).length} cards
              </small>
            </span>
            <span className="badge">{r.key || "custom"}</span>
          </summary>
          <div className="stack cms-editor-body">
            <div className="form-grid">
              <Field
                label="Section title"
                value={r.title}
                onChange={(v) => change(i, "title", v)}
              />
              <Field
                label="Content"
                type="textarea"
                required={false}
                value={r.body}
                onChange={(v) => change(i, "body", v)}
              />
            </div>
            <div className="toggle-grid">
              <Check
                label="Section visible"
                checked={r.enabled !== false}
                onChange={(v) => change(i, "enabled", v)}
              />
              <Check
                label="Show on homepage"
                checked={
                  r.showInHome ??
                  ![
                    "privacy",
                    "terms",
                    "faq",
                    "contact",
                    "size-guide",
                  ].includes(r.key)
                }
                onChange={(v) => change(i, "showInHome", v)}
              />
              <Check
                label="Show in navigation"
                checked={
                  r.showInNav ??
                  [
                    "manufacturing",
                    "range",
                    "seller-services",
                    "sell-online",
                    "social",
                  ].includes(r.key)
                }
                onChange={(v) => change(i, "showInNav", v)}
              />
              <Check
                label="Display prices"
                checked={r.showPrices !== false}
                onChange={(v) => change(i, "showPrices", v)}
              />
            </div>
            <div className="spread">
              <h3>Content cards</h3>
              <button
                type="button"
                className="btn secondary"
                onClick={() =>
                  change(i, "cards", [
                    ...(r.cards || []),
                    { title: "", body: "", items: [], enabled: true },
                  ])
                }
              >
                <Plus size={15} /> Add card
              </button>
            </div>
            {(r.cards || []).map((c, j) => {
              const set = (k, v) =>
                change(
                  i,
                  "cards",
                  r.cards.map((x, n) => (n === j ? { ...x, [k]: v } : x)),
                );
              return (
                <div key={j} className="nested-card">
                  <Check
                    label="Card visible"
                    checked={c.enabled !== false}
                    onChange={(v) => set("enabled", v)}
                  />
                  <div className="form-grid">
                    <Field
                      label="Card title"
                      value={c.title}
                      onChange={(v) => set("title", v)}
                    />
                    <Field
                      label="Price (optional)"
                      type="number"
                      min={0}
                      required={false}
                      value={c.price ?? ""}
                      onChange={(v) => set("price", v === "" ? undefined : v)}
                    />
                  </div>
                  <Field
                    label="Description"
                    type="textarea"
                    required={false}
                    value={c.body}
                    onChange={(v) => set("body", v)}
                  />
                  <Field
                    label="List items (one per line)"
                    type="textarea"
                    required={false}
                    value={(c.items || []).join("\n")}
                    onChange={(v) => set("items", v.split("\n"))}
                  />
                  <Field
                    label="Link URL (optional)"
                    type="url"
                    required={false}
                    value={c.url || ""}
                    onChange={(v) => set("url", v)}
                  />
                  <button
                    className="textbtn danger"
                    type="button"
                    onClick={() =>
                      change(
                        i,
                        "cards",
                        r.cards.filter((_, n) => n !== j),
                      )
                    }
                  >
                    <Trash2 size={15} /> Remove card
                  </button>
                </div>
              );
            })}
            <div className="row">
              <button
                type="button"
                className="btn secondary"
                disabled={i === 0}
                onClick={() => move(i, -1)}
              >
                <ChevronUp size={16} /> Move up
              </button>
              <button
                type="button"
                className="btn secondary"
                disabled={i === sections.length - 1}
                onClick={() => move(i, 1)}
              >
                <ChevronDown size={16} /> Move down
              </button>
              <button
                type="button"
                className="textbtn danger"
                onClick={() => onChange(sections.filter((_, n) => n !== i))}
              >
                Remove section
              </button>
            </div>
          </div>
        </details>
      ))}
      <button
        type="button"
        className="btn secondary fit"
        onClick={() =>
          onChange([
            ...sections,
            {
              key: crypto.randomUUID(),
              title: "",
              body: "",
              cards: [],
              enabled: true,
              showInHome: true,
              showInNav: true,
              showPrices: true,
            },
          ])
        }
      >
        <Plus size={16} /> Add custom section
      </button>
    </div>
  );
}
