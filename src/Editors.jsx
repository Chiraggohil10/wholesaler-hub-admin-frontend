import React, { useState } from "react";
import { Plus, Trash2, Upload, Save } from "lucide-react";
import { Dialog, media, request } from "./core";
export const uid = () => crypto.randomUUID();
export function Field({
  label,
  value,
  onChange,
  type = "text",
  required = true,
  disabled = false,
  ...props
}) {
  const options = {
    value: value ?? "",
    required,
    disabled,
    onChange: (e) =>
      onChange(
        type === "number"
          ? e.target.value === ""
            ? ""
            : Number(e.target.value)
          : e.target.value,
      ),
    ...props,
  };
  return (
    <label className="field">
      {label}
      {type === "textarea" ? (
        <textarea {...options} />
      ) : (
        <input type={type} {...options} />
      )}
    </label>
  );
}
function Images({ value, onChange, token, multiple = true }) {
  const [busy, setBusy] = useState(false),
    [err, setErr] = useState("");
  async function choose(e) {
    const files = [...e.target.files];
    e.target.value = "";
    if (!files.length) return;
    setBusy(true);
    setErr("");
    try {
      if (multiple && files.length + value.length > 8)
        throw Error("Use up to eight photos.");
      const next = [];
      for (const f of files) {
        const data = new FormData();
        data.set("image", f);
        next.push(
          (
            await request("/admin/upload", {
              method: "POST",
              token,
              body: data,
            })
          ).url,
        );
      }
      onChange(multiple ? [...value, ...next] : next);
    } catch (e) {
      setErr(e.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="stack">
      <div className="image-list">
        {value.map((p, i) => (
          <div key={p + i}>
            <img src={media(p)} alt={"Photo " + (i + 1)} />
            {multiple && (
              <button
                type="button"
                aria-label={"Remove image " + (i + 1)}
                onClick={() => onChange(value.filter((_, j) => j !== i))}
              >
                <Trash2 size={14} />
              </button>
            )}
          </div>
        ))}
      </div>
      <label className="upload">
        <Upload size={17} />
        {busy
          ? "Uploading…"
          : multiple
            ? "Upload product photos"
            : "Choose image"}
        <input
          disabled={busy}
          type="file"
          accept="image/png,image/jpeg,image/webp,image/avif"
          multiple={multiple}
          onChange={choose}
        />
      </label>
      {err && <p className="notice">{err}</p>}
    </div>
  );
}
const blankVariant = () => ({
  id: uid(),
  size: "",
  colour: "",
  price: "",
  stock: 0,
});
export function emptyRecord(kind, data) {
  if (kind === "products")
    return {
      id: uid(),
      name: "",
      categoryId: data.categories[0]?.id || "",
      sku: "",
      fabric: "",
      description: "",
      video: "",
      images: [],
      active: true,
      variants: [blankVariant()],
    };
  if (kind === "categories") return { id: uid(), name: "" };
  return { id: uid(), name: "", address: "", hours: "", whatsapp: "", map: "" };
}
export function Editor({ kind, initial, data, token, close, onSave }) {
  const [form, set] = useState(() => structuredClone(initial)),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  const update = (key, value) => set((prev) => ({ ...prev, [key]: value }));
  const field = (key, label, type = "text", required = true) => (
    <Field
      key={key}
      label={label}
      value={form[key]}
      type={type}
      required={required}
      onChange={(v) => update(key, v)}
    />
  );
  const rowEdit = (key, i, field, value) =>
    set((old) => ({
      ...old,
      [key]: old[key].map((r, j) => (i === j ? { ...r, [field]: value } : r)),
    }));
  const remove = (key, i) =>
    update(
      key,
      form[key].filter((_, j) => j !== i),
    );
  async function save(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await request("/admin/records/" + kind + "/" + form.id, {
        method: "PUT",
        body: form,
        token,
      });
      await onSave();
      close();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  const label = {
    products: "product",
    categories: "category",
    branches: "branch",
    settings: "storefront",
  }[kind];
  return (
    <Dialog
      wide={kind === "products" || kind === "settings"}
      title={(initial.revision ? "Edit " : "Add ") + label}
      onClose={close}
    >
      <form className="pad stack" onSubmit={save}>
        {kind !== "settings" && field("name", "Name")}
        {kind === "branches" && (
          <>
            {field("address", "Address")}
            {field("hours", "Opening hours")}
            {field("whatsapp", "WhatsApp number with country code")}
            <small>Use digits only, for example 919876543210.</small>
            {field("map", "Map link", "url", false)}
          </>
        )}
        {kind === "products" && (
          <>
            <div className="form-grid">
              {field("sku", "SKU")}
              <label className="field">
                Category
                <select
                  aria-label="Category"
                  value={form.categoryId}
                  required
                  onChange={(e) => update("categoryId", e.target.value)}
                >
                  <option value="">Choose category</option>
                  {data.categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </label>
              {field("fabric", "Fabric")}
              {field("video", "Product video URL", "url", false)}
            </div>
            {field("description", "Description", "textarea", false)}
            <h3>Product photos</h3>
            <Images
              value={form.images}
              onChange={(v) => update("images", v)}
              token={token}
            />
            <h3>Sizes, colours and wholesale rates</h3>
            {form.variants.map((v, i) => (
              <div className="variant-input" key={v.id}>
                {[
                  ["size", "Size", "text"],
                  ["colour", "Colour", "text"],
                  ["price", "Price ₹", "number"],
                  ["stock", "Opening stock", "number"],
                ].map(([k, label, type]) => (
                  <Field
                    key={k}
                    label={
                      k === "stock" &&
                      initial.variants.some((x) => x.id === v.id) &&
                      initial.revision
                        ? "Stock"
                        : label
                    }
                    type={type}
                    value={v[k]}
                    disabled={
                      k === "stock" &&
                      !!initial.revision &&
                      initial.variants.some((x) => x.id === v.id)
                    }
                    {...(type === "number"
                      ? {
                          min: k === "price" ? 0.01 : 0,
                          step: k === "price" ? "0.01" : "1",
                        }
                      : {})}
                    onChange={(x) => rowEdit("variants", i, k, x)}
                  />
                ))}
                <button
                  type="button"
                  className="icon"
                  disabled={form.variants.length === 1}
                  aria-label="Remove variant"
                  onClick={() => remove("variants", i)}
                >
                  <Trash2 size={16} />
                </button>
              </div>
            ))}
            <button
              className="btn secondary fit"
              type="button"
              onClick={() =>
                update("variants", [...form.variants, blankVariant()])
              }
            >
              <Plus size={15} /> Add variant
            </button>
            <label className="check">
              <input
                type="checkbox"
                checked={form.active}
                onChange={(e) => update("active", e.target.checked)}
              />{" "}
              Visible in storefront
            </label>
          </>
        )}
        {kind === "settings" && (
          <>
            <h3>Brand and navigation</h3>
            <Images
              multiple={false}
              value={form.logo ? [form.logo] : []}
              onChange={(v) => update("logo", v[0] || "")}
              token={token}
            />
            <div className="form-grid">
              {[
                ["name", "Business and bill name"],
                ["tagline", "Brand tagline"],
                ["announcement", "Announcement strip"],
                ["location", "Location label"],
                ["catalogueLabel", "Catalogue navigation label"],
                ["studioLabel", "Studio navigation label"],
                ["branchesLabel", "Branches navigation label"],
              ].map(([k, l]) => field(k, l))}
            </div>
            <h3>Homepage campaign</h3>
            <div className="form-grid">
              {[
                ["heroKicker", "Campaign label"],
                ["heroTitle", "Headline"],
                ["heroAccent", "Italic headline"],
                ["heroButton", "Shop button"],
              ].map(([k, l]) => field(k, l))}
            </div>
            {field("heroBody", "Campaign description", "textarea", false)}
            <Images
              multiple={false}
              value={[form.heroImage]}
              onChange={(v) => update("heroImage", v[0])}
              token={token}
            />
            <div className="form-grid">
              {field("collectionTitle", "Catalogue title")}
              {field("collectionIntro", "Catalogue introduction")}
              {field("aboutTitle", "Studio heading")}
              {field("footer", "Footer text")}
            </div>
            {field("about", "Studio description", "textarea", false)}
            <h3>Studio sections, guides and policies</h3>
            {form.sections.map((r, i) => (
              <div className="edit-block" key={i}>
                <Field
                  label="Section title"
                  value={r.title}
                  onChange={(v) => rowEdit("sections", i, "title", v)}
                />
                <Field
                  label="Content"
                  type="textarea"
                  value={r.body}
                  onChange={(v) => rowEdit("sections", i, "body", v)}
                />
                <button
                  type="button"
                  className="textbtn"
                  onClick={() => remove("sections", i)}
                >
                  Remove section
                </button>
              </div>
            ))}
            <button
              type="button"
              className="btn secondary fit"
              onClick={() =>
                update("sections", [...form.sections, { title: "", body: "" }])
              }
            >
              Add section
            </button>
            <h3>Social and external links</h3>
            {form.links.map((r, i) => (
              <div className="edit-block" key={i}>
                <Field
                  label="Link label"
                  value={r.label}
                  onChange={(v) => rowEdit("links", i, "label", v)}
                />
                <Field
                  label="Link URL"
                  type="url"
                  value={r.url}
                  onChange={(v) => rowEdit("links", i, "url", v)}
                />
                <button
                  type="button"
                  className="textbtn"
                  onClick={() => remove("links", i)}
                >
                  Remove link
                </button>
              </div>
            ))}
            <button
              type="button"
              className="btn secondary fit"
              onClick={() =>
                update("links", [...form.links, { label: "", url: "" }])
              }
            >
              Add link
            </button>
          </>
        )}
        {error && (
          <p role="alert" className="notice">
            {error}
          </p>
        )}
        <div className="form-actions">
          <button type="button" className="btn secondary" onClick={close}>
            Cancel
          </button>
          <button disabled={busy} className="btn">
            <Save size={16} />
            {busy ? "Saving…" : "Save changes"}
          </button>
        </div>
      </form>
    </Dialog>
  );
}
