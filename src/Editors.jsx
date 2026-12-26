import React, { useState } from "react";
import { Plus, Trash2, Upload, Save } from "lucide-react";
import { Dialog, media, request } from "./core";
import { fieldsFor, optionValue } from "./product-options";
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
const defaultFields = [
  { id: "size", label: "Size" },
  { id: "colour", label: "Colour" },
];
const blankVariant = (fields) => ({
  id: uid(),
  options: fields.map((field) => ({ fieldId: field.id, value: "" })),
  price: "",
  stock: 0,
});
function prepareRecord(record, kind) {
  if (kind !== "products") return structuredClone(record);
  const fields = fieldsFor(record);
  return structuredClone({
    ...record,
    optionFields: fields,
    specifications: record.specifications ?? [],
    variants: record.variants.map((variant) => ({
      ...variant,
      options: fields.map((field) => ({
        fieldId: field.id,
        value: optionValue(variant, field.id),
      })),
    })),
  });
}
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
      optionFields: defaultFields,
      specifications: [],
      variants: [blankVariant(defaultFields)],
    };
  if (kind === "categories") return { id: uid(), name: "" };
  return { id: uid(), name: "", address: "", hours: "", whatsapp: "", map: "" };
}
export function Editor({ kind, initial, data, token, close, onSave }) {
  const [form, set] = useState(() => prepareRecord(initial, kind)),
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
  function addOptionField() {
    const id = uid();
    set((old) => ({
      ...old,
      optionFields: [...old.optionFields, { id, label: "" }],
      variants: old.variants.map((v) => ({
        ...v,
        options: [...v.options, { fieldId: id, value: "" }],
      })),
    }));
  }
  function removeOptionField(id) {
    set((old) => ({
      ...old,
      optionFields: old.optionFields.filter((f) => f.id !== id),
      variants: old.variants.map((v) => ({
        ...v,
        options: v.options.filter((o) => o.fieldId !== id),
      })),
    }));
  }
  function editOption(variantId, fieldId, value) {
    set((old) => ({
      ...old,
      variants: old.variants.map((v) =>
        v.id === variantId
          ? {
              ...v,
              options: v.options.map((o) =>
                o.fieldId === fieldId ? { ...o, value } : o,
              ),
            }
          : v,
      ),
    }));
  }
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
              {field("fabric", "Fabric (optional)", "text", false)}
              {field("video", "Product video URL", "url", false)}
            </div>
            {field("description", "Description", "textarea", false)}
            <h3>Product photos</h3>
            <Images
              value={form.images}
              onChange={(v) => update("images", v)}
              token={token}
            />
            <h3>Product information fields</h3>
            <small>
              Add information such as material, wash care, brand or country of
              origin. These appear on the product detail page.
            </small>
            {form.specifications.map((spec, i) => (
              <div className="option-editor-row" key={i}>
                <Field
                  label="Field name"
                  value={spec.label}
                  onChange={(v) => rowEdit("specifications", i, "label", v)}
                />
                <Field
                  label="Field value"
                  value={spec.value}
                  onChange={(v) => rowEdit("specifications", i, "value", v)}
                />
                <button
                  type="button"
                  className="icon"
                  aria-label="Remove information field"
                  onClick={() => remove("specifications", i)}
                >
                  <Trash2 size={16} />
                </button>
              </div>
            ))}
            <button
              type="button"
              className="btn secondary fit"
              disabled={form.specifications.length >= 40}
              onClick={() =>
                update("specifications", [
                  ...form.specifications,
                  { label: "", value: "" },
                ])
              }
            >
              <Plus size={15} /> Add information field
            </button>
            <h3>Variant option fields</h3>
            <small>
              Choose the fields customers select when ordering. Add, rename or
              remove fields, then enter each sellable combination below.
            </small>
            {form.optionFields.map((field, i) => (
              <div className="option-name-row" key={field.id}>
                <Field
                  label="Option field name"
                  value={field.label}
                  maxLength={120}
                  onChange={(v) => rowEdit("optionFields", i, "label", v)}
                />
                <button
                  type="button"
                  className="icon"
                  aria-label={"Remove option " + (field.label || "field")}
                  onClick={() => removeOptionField(field.id)}
                >
                  <Trash2 size={16} />
                </button>
              </div>
            ))}
            <button
              type="button"
              className="btn secondary fit"
              disabled={form.optionFields.length >= 10}
              onClick={addOptionField}
            >
              <Plus size={15} /> Add option field
            </button>
            <h3>Variant prices and stock</h3>
            {!form.optionFields.length && (
              <small>
                A product with no option fields has one price and stock
                quantity.
              </small>
            )}
            {form.variants.map((v, i) => {
              const existing =
                !!initial.revision &&
                initial.variants.some((x) => x.id === v.id);
              return (
                <div className="variant-editor" key={v.id}>
                  <div className="spread">
                    <strong>
                      {form.optionFields.length
                        ? "Variant " + (i + 1)
                        : "Product price and stock"}
                    </strong>
                    <button
                      type="button"
                      className="icon"
                      disabled={
                        form.variants.length === 1 || (existing && v.stock > 0)
                      }
                      aria-label="Remove variant"
                      onClick={() => remove("variants", i)}
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                  <div className="form-grid">
                    {form.optionFields.map((field) => (
                      <Field
                        key={field.id}
                        label={field.label || "Option value"}
                        maxLength={120}
                        value={optionValue(v, field.id)}
                        onChange={(value) => editOption(v.id, field.id, value)}
                      />
                    ))}
                    <Field
                      label="Price ₹"
                      type="number"
                      value={v.price}
                      min={0.01}
                      step="0.01"
                      onChange={(value) =>
                        rowEdit("variants", i, "price", value)
                      }
                    />
                    <Field
                      label={existing ? "Stock" : "Opening stock"}
                      type="number"
                      value={v.stock}
                      min={0}
                      step="1"
                      disabled={existing}
                      onChange={(value) =>
                        rowEdit("variants", i, "stock", value)
                      }
                    />
                  </div>
                </div>
              );
            })}
            <button
              className="btn secondary fit"
              type="button"
              disabled={
                form.variants.length >= 300 || !form.optionFields.length
              }
              onClick={() =>
                update("variants", [
                  ...form.variants,
                  blankVariant(form.optionFields),
                ])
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
