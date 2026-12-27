import { PresentationEditor, SectionsEditor, Check } from "./StoreSettings";
import React, { useState } from "react";
import { Plus, Trash2, Upload, Save, ArrowLeft } from "lucide-react";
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

function translationSources(form, kind) {
  const list = [];
  const add = (label, value) => {
    if (
      typeof value === "string" &&
      value.trim() &&
      !list.some((x) => x.source === value)
    )
      list.push({ label, source: value });
  };
  if (kind === "settings") {
    for (const k of [
      "name",
      "tagline",
      "announcement",
      "location",
      "catalogueLabel",
      "studioLabel",
      "branchesLabel",
      "heroKicker",
      "heroTitle",
      "heroAccent",
      "heroBody",
      "heroButton",
      "collectionTitle",
      "collectionIntro",
      "aboutTitle",
      "about",
      "footer",
    ])
      add(k, form[k]);
    (form.trustBadges || []).forEach((x) => add("Trust badge", x));
    (form.heroSlides || []).forEach((x) => add("Banner label", x.label));
    form.sections.forEach((r, i) => {
      add("Section " + (i + 1) + " title", r.title);
      add("Section " + (i + 1) + " content", r.body);
      (r.cards || []).forEach((c, j) => {
        add("Card " + (j + 1) + " title", c.title);
        add("Card " + (j + 1) + " content", c.body);
        (c.items || []).forEach((x) => add("Card list item", x));
      });
    });
    form.links.forEach((l) => add("Link label", l.label));
  } else {
    add("Name", form.name);
    if (kind === "branches") {
      add("Address", form.address);
      add("Hours", form.hours);
      add("Branch designation", form.designation);
    }
    if (kind === "products") {
      add("Fabric", form.fabric);
      add("Description", form.description);
      form.optionFields.forEach((f) => add("Option field", f.label));
      form.variants.forEach((v) =>
        v.options.forEach((o) => add("Option value", o.value)),
      );
      (form.marketplaceLinks || []).forEach((l) =>
        add("Marketplace label", l.label),
      );
      form.specifications.forEach((f) => {
        add("Information field", f.label);
        add("Information value", f.value);
      });
    }
  }
  return list;
}
function TranslationEditor({ form, kind, update }) {
  const [lang, setLang] = useState("gu");
  const sources = translationSources(form, kind);
  const translations = form.translations || { gu: [], hi: [] };
  const entries = translations[lang] || [];
  function change(source, text) {
    update("translations", {
      ...translations,
      [lang]: [
        ...entries.filter((x) => x.source !== source),
        ...(text.trim() ? [{ source, text }] : []),
      ],
    });
  }
  return (
    <details className="translation-editor">
      <summary>
        Gujarati & Hindi translations{" "}
        <span>
          {
            entries.filter((x) => sources.some((s) => s.source === x.source))
              .length
          }
          /{sources.length}
        </span>
      </summary>
      <p className="muted">
        English is the source and bill language. Select a language and translate
        the fields below. Missing translations fall back to English or the
        built-in glossary.
      </p>
      <div className="row">
        <button
          type="button"
          className={"btn " + (lang === "gu" ? "" : "secondary")}
          onClick={() => setLang("gu")}
        >
          ગુજરાતી
        </button>
        <button
          type="button"
          className={"btn " + (lang === "hi" ? "" : "secondary")}
          onClick={() => setLang("hi")}
        >
          हिन्दी
        </button>
      </div>
      {sources.map(({ label, source }) => (
        <div className="translation-item" key={source}>
          <small>{label}</small>
          <p>{source}</p>
          <Field
            label={lang === "gu" ? "ગુજરાતી" : "हिन्दी"}
            type={source.length > 80 ? "textarea" : "text"}
            required={false}
            maxLength={2400}
            value={entries.find((x) => x.source === source)?.text || ""}
            onChange={(text) => change(source, text)}
          />
        </div>
      ))}
    </details>
  );
}

export function Editor({ kind, initial, data, token, close, onSave }) {
  const [form, set] = useState(() => prepareRecord(initial, kind)),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [settingsTab, setSettingsTab] = useState("brand");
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
        body: {
          ...form,
          ...(kind === "products"
            ? {
                mrp: form.mrp || undefined,
                subcategoryId: form.subcategoryId || undefined,
              }
            : {}),
          ...(kind === "categories"
            ? { parentId: form.parentId || undefined }
            : {}),
          ...(kind === "settings"
            ? {
                heroSlides: form.heroSlides?.map((x) => ({
                  ...x,
                  label: x.label || undefined,
                })),
                trustBadges: form.trustBadges,
              }
            : {}),
          translations: Object.fromEntries(
            ["gu", "hi"].map((lang) => [
              lang,
              (form.translations?.[lang] || []).filter((x) =>
                translationSources(form, kind).some(
                  (s) => s.source === x.source,
                ),
              ),
            ]),
          ),
        },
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
    <section className="editor-page">
      <div className="editor-top">
        <button type="button" className="textbtn" onClick={close}>
          <ArrowLeft size={16} /> Back to{" "}
          {kind === "settings" ? "storefront" : kind}
        </button>
        <h1>{(initial.revision ? "Edit " : "Add ") + label}</h1>
        <p className="muted">
          Changes are applied to the storefront when saved.
        </p>
      </div>
      {kind === "settings" && (
        <nav className="settings-tabs" aria-label="Storefront settings">
          {[
            ["brand", "Brand & homepage"],
            ["appearance", "Theme & features"],
            ["pages", "Content & services"],
            ["contact", "Contact & branches"],
            ["links", "Social links"],
            ["translations", "Translations"],
          ].map(([id, label]) => (
            <button
              type="button"
              key={id}
              className={settingsTab === id ? "active" : ""}
              onClick={() => setSettingsTab(id)}
            >
              {label}
            </button>
          ))}
        </nav>
      )}
      <form className="editor-form stack" onSubmit={save}>
        {kind !== "settings" && field("name", "Name")}
        {kind === "categories" && (
          <>
            <Check
              label="Category visible"
              checked={form.active !== false}
              onChange={(v) => update("active", v)}
            />
            <label className="field">
              Parent category (optional)
              <select
                value={form.parentId || ""}
                onChange={(e) => update("parentId", e.target.value)}
              >
                <option value="">Top-level category</option>
                {data.categories
                  .filter((c) => c.id !== form.id && !c.parentId)
                  .map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
              </select>
            </label>
            <h3>Category image (optional)</h3>
            <Images
              multiple={false}
              value={form.image ? [form.image] : []}
              onChange={(v) => update("image", v[0] || "")}
              token={token}
            />
            {form.image && (
              <button
                type="button"
                className="textbtn"
                onClick={() => update("image", "")}
              >
                Remove image
              </button>
            )}
          </>
        )}
        {kind === "branches" && (
          <>
            {field("address", "Address")}
            {field("hours", "Opening hours")}
            {field("designation", "Branch designation", "text", false)}
            <div className="form-grid">
              <Field
                label="Review snapshot rating (optional)"
                type="number"
                min={0}
                max={5}
                step="0.1"
                required={false}
                value={form.rating ?? ""}
                onChange={(v) => update("rating", v === "" ? undefined : v)}
              />
              <Field
                label="Review count (optional)"
                type="number"
                min={0}
                step="1"
                required={false}
                value={form.reviewCount ?? ""}
                onChange={(v) =>
                  update("reviewCount", v === "" ? undefined : v)
                }
              />
            </div>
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
              <label className="field">
                Sub-category (optional)
                <select
                  value={form.subcategoryId || ""}
                  onChange={(e) => update("subcategoryId", e.target.value)}
                >
                  <option value="">None</option>
                  {data.categories
                    .filter((c) => c.parentId === form.categoryId)
                    .map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                </select>
              </label>
              <Field
                label="MRP (optional)"
                type="number"
                min={0.01}
                step={0.01}
                required={false}
                value={form.mrp ?? ""}
                onChange={(v) => update("mrp", v)}
              />
              {field("fabric", "Fabric (optional)", "text", false)}
              {field("video", "Product video URL", "url", false)}
            </div>
            {field("description", "Description", "textarea", false)}
            <div className="form-grid">
              <Field
                label="Minimum order quantity"
                type="number"
                min={1}
                max={10000}
                value={form.minimumQuantity ?? 1}
                onChange={(v) => update("minimumQuantity", v)}
              />
              <Field
                label="Quantity increment"
                type="number"
                min={1}
                max={10000}
                value={form.quantityStep ?? 1}
                onChange={(v) => update("quantityStep", v)}
              />
            </div>
            <h3>Marketplace links (optional)</h3>
            {(form.marketplaceLinks || []).map((l, i) => (
              <div className="form-grid" key={i}>
                <Field
                  label="Marketplace name"
                  value={l.label}
                  onChange={(v) => rowEdit("marketplaceLinks", i, "label", v)}
                />
                <Field
                  label="Listing URL"
                  type="url"
                  value={l.url}
                  onChange={(v) => rowEdit("marketplaceLinks", i, "url", v)}
                />
                <button
                  type="button"
                  className="textbtn"
                  onClick={() => remove("marketplaceLinks", i)}
                >
                  Remove link
                </button>
              </div>
            ))}
            <button
              type="button"
              className="btn secondary fit"
              disabled={(form.marketplaceLinks || []).length >= 5}
              onClick={() =>
                update("marketplaceLinks", [
                  ...(form.marketplaceLinks || []),
                  { label: "", url: "" },
                ])
              }
            >
              Add marketplace link
            </button>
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
                  <details className="tier-editor" open={!!v.tiers?.length}>
                    <summary>
                      Quantity price slabs ({(v.tiers || []).length})
                    </summary>
                    <p className="muted">
                      Set the unit rate for larger quantities of this variant.
                      Rates must stay the same or decrease as quantity
                      increases.
                    </p>
                    {(v.tiers || []).map((tier, j) => (
                      <div className="tier-row" key={j}>
                        <Field
                          label="Minimum pieces"
                          type="number"
                          min={2}
                          max={10000}
                          value={tier.minQty}
                          onChange={(value) =>
                            rowEdit(
                              "variants",
                              i,
                              "tiers",
                              v.tiers.map((x, n) =>
                                n === j ? { ...x, minQty: value } : x,
                              ),
                            )
                          }
                        />
                        <Field
                          label="Unit price ₹"
                          type="number"
                          min={0.01}
                          step="0.01"
                          value={tier.price}
                          onChange={(value) =>
                            rowEdit(
                              "variants",
                              i,
                              "tiers",
                              v.tiers.map((x, n) =>
                                n === j ? { ...x, price: value } : x,
                              ),
                            )
                          }
                        />
                        <button
                          className="icon"
                          type="button"
                          aria-label="Remove slab"
                          onClick={() =>
                            rowEdit(
                              "variants",
                              i,
                              "tiers",
                              v.tiers.filter((_, n) => n !== j),
                            )
                          }
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    ))}
                    <button
                      type="button"
                      className="btn secondary fit"
                      disabled={(v.tiers || []).length >= 8}
                      onClick={() =>
                        rowEdit("variants", i, "tiers", [
                          ...(v.tiers || []),
                          {
                            minQty: (v.tiers?.at(-1)?.minQty || 1) + 5,
                            price: v.tiers?.at(-1)?.price || v.price || 1,
                          },
                        ])
                      }
                    >
                      <Plus size={15} /> Add price slab
                    </button>
                  </details>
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
        {kind === "settings" && settingsTab === "brand" && (
          <>
            <h3>Brand and navigation</h3>
            <Images
              multiple={false}
              value={form.logo ? [form.logo] : []}
              onChange={(v) => update("logo", v[0] || "")}
              token={token}
            />
            {form.logo && (
              <button
                type="button"
                className="textbtn"
                onClick={() => update("logo", "")}
              >
                Remove logo
              </button>
            )}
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
            <h3>Favicon (optional)</h3>
            <Images
              multiple={false}
              value={form.favicon ? [form.favicon] : []}
              onChange={(v) => update("favicon", v[0] || "")}
              token={token}
            />
            {form.favicon && (
              <button
                type="button"
                className="textbtn"
                onClick={() => update("favicon", "")}
              >
                Remove favicon
              </button>
            )}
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
          </>
        )}
        {kind === "settings" && settingsTab === "appearance" && (
          <PresentationEditor
            value={form.presentation}
            onChange={(v) => update("presentation", v)}
          />
        )}
        {kind === "settings" && settingsTab === "pages" && (
          <SectionsEditor
            sections={form.sections}
            onChange={(v) => update("sections", v)}
          />
        )}
        {kind === "settings" && settingsTab === "contact" && (
          <>
            <h3>Store contact</h3>
            {field("supportPhone", "Support phone", "tel", false)}
            {field("supportEmail", "Support email", "email", false)}
            {field("address", "Store address", "textarea", false)}
            {field("map", "Google Maps link", "url", false)}
            <a className="btn secondary fit" href="#branches">
              Manage branches
            </a>
          </>
        )}
        {kind === "settings" && settingsTab === "links" && (
          <>
            <h3>Social and external links</h3>
            {form.links.map((r, i) => (
              <div className="edit-block" key={i}>
                <Check
                  label="Link visible"
                  checked={r.enabled !== false}
                  onChange={(v) => rowEdit("links", i, "enabled", v)}
                />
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
        {(kind !== "settings" || settingsTab === "translations") && (
          <TranslationEditor form={form} kind={kind} update={update} />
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
    </section>
  );
}
