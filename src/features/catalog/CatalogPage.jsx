// src/features/catalog/CatalogPage.jsx
//
// Workspace ▸ Catalog — items the agents can suggest in chat ("Suggest from
// catalog" skill). UI-ONLY for now: all state is local mock data from
// catalogData.js; CSV import is fully wired (parse → map → bulk upsert).
// The AI import button remains a visual stub.
//
// Three tabs:
//   Items       — table scoped to the schema + live widget preview
//   Fields      — the schema builder (template presets, type badges, toggles)
//   Card layout — fixed-anatomy slot mapper + live card preview

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Package, Plus, Upload, Sparkles, Search, MoreHorizontal, Pencil, Trash2,
  X, ChevronRight, ChevronLeft, ChevronDown, ArrowLeft, ArrowRight, Info, Bot,
  FileSpreadsheet, CheckCircle2, AlertTriangle, Users, Check,
} from "lucide-react";
import {
  PiBuildingsFill, PiDiamondFill, PiCarProfileFill, PiGraduationCapFill,
  PiAirplaneTiltFill, PiWrenchFill, PiForkKnifeFill, PiPackageFill,
  PiKeyFill, PiSlidersHorizontalFill,
} from "react-icons/pi";
import { toast } from "@/lib/toast";
import { confirm } from "@/lib/confirm";
import WidgetFrame from "@/components/ui/WidgetFrame";
import * as catalogApi from "@/services/catalogService";
import {
  TEMPLATES, FIELD_TYPE_META, CARD_SLOTS, formatValue,
} from "./catalogData";

// ── Tiny atoms ────────────────────────────────────────────────────────────

function TypeBadge({ type }) {
  const m = FIELD_TYPE_META[type] || FIELD_TYPE_META.text;
  return (
    <span style={{
      display: "inline-block", padding: "2px 9px", borderRadius: 999,
      fontSize: 11, fontWeight: 700, color: m.color, background: m.tint,
    }}>
      {m.label}
    </span>
  );
}

function Chip({ children, tone = "accent", title }) {
  const tones = {
    accent: { color: "var(--accent-600, var(--accent))", bg: "var(--accent-50)" },
    muted:  { color: "var(--ink-500)", bg: "var(--surface-sunk)" },
    warn:   { color: "#92400e", bg: "#fef3c7" },
  };
  const t = tones[tone];
  return (
    <span title={title} style={{
      display: "inline-block", padding: "2.5px 9px", borderRadius: 7,
      fontSize: 11, fontWeight: 700, color: t.color, background: t.bg,
      whiteSpace: "nowrap",
    }}>
      {children}
    </span>
  );
}

function Switch({ on, onChange, ariaLabel, size = "md" }) {
  const w = size === "sm" ? 32 : 38, h = size === "sm" ? 19 : 22, k = h - 4;
  return (
    <button
      type="button" role="switch" aria-checked={on} aria-label={ariaLabel}
      onClick={() => onChange(!on)}
      style={{
        width: w, height: h, borderRadius: 999, border: "none", padding: 0,
        background: on ? "var(--accent)" : "var(--hairline-2, #CBD5E1)",
        position: "relative", flexShrink: 0, cursor: "pointer",
        transition: "background 130ms ease",
      }}
    >
      <span style={{
        position: "absolute", top: 2, left: on ? w - k - 2 : 2, width: k, height: k,
        borderRadius: "50%", background: "#fff", transition: "left 130ms ease",
        boxShadow: "0 1px 2px rgba(0,0,0,0.25)",
      }} />
    </button>
  );
}

function Seg({ options, value, onChange }) {
  return (
    <div style={{
      display: "inline-flex", padding: 3, borderRadius: 9, gap: 2,
      background: "var(--surface-sunk)", flexShrink: 0,
    }}>
      {options.map((o) => {
        const on = value === o.value;
        return (
          <button
            key={o.value} type="button" aria-pressed={on}
            onClick={() => onChange(o.value)}
            style={{
              padding: "5px 12px", borderRadius: 7, border: "none", cursor: "pointer",
              fontSize: 12, fontWeight: 700, fontFamily: "inherit",
              background: on ? "var(--surface)" : "transparent",
              color: on ? "var(--ink-900)" : "var(--ink-500)",
              boxShadow: on ? "0 1px 2px rgba(0,0,0,0.08)" : "none",
              transition: "background 120ms ease, color 120ms ease",
            }}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

function Thumb({ item, titleField, size = 40, radius = 9 }) {
  const initial = (item.values[titleField?.id] || "?").trim().charAt(0).toUpperCase();
  return (
    <span style={{
      width: size, height: size, borderRadius: radius, flexShrink: 0,
      background: item.color, color: "#fff", display: "flex",
      alignItems: "center", justifyContent: "center",
      fontSize: size * 0.42, fontWeight: 800,
    }}>
      {initial}
    </span>
  );
}

// Row overflow menu (⋮ → Edit / Delete) with outside-click close.
function RowMenu({ onEdit, onDelete }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return;
    const onDoc = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, [open]);
  const itemStyle = (danger) => ({
    display: "flex", alignItems: "center", gap: 8, width: "100%",
    padding: "8px 12px", border: "none", background: "transparent",
    fontSize: 13, fontWeight: 600, fontFamily: "inherit", cursor: "pointer",
    color: danger ? "var(--red)" : "var(--ink-800)", textAlign: "left",
  });
  return (
    <span ref={ref} style={{ position: "relative", display: "inline-block" }}>
      <button
        type="button" aria-label="Item actions" onClick={() => setOpen((v) => !v)}
        style={{
          border: "none", background: "transparent", cursor: "pointer",
          padding: 6, borderRadius: 7, color: "var(--ink-400)", lineHeight: 0,
        }}
      >
        <MoreHorizontal size={16} />
      </button>
      {open && (
        <div style={{
          position: "absolute", right: 0, top: "calc(100% + 4px)", zIndex: 20,
          minWidth: 140, background: "var(--surface)", borderRadius: 10,
          border: "1px solid var(--hairline)", boxShadow: "0 10px 30px rgba(0,0,0,0.12)",
          overflow: "hidden",
        }}>
          <button type="button" style={itemStyle(false)} onClick={() => { setOpen(false); onEdit(); }}>
            <Pencil size={13} /> Edit
          </button>
          <button type="button" style={itemStyle(true)} onClick={() => { setOpen(false); onDelete(); }}>
            <Trash2 size={13} /> Delete
          </button>
        </div>
      )}
    </span>
  );
}

// ── Card preview (used by Card layout tab + widget preview) ──────────────

function CardPreview({ item, fields, slots, linkLabel, showSlotLabels = false, width = 240 }) {
  const byId = useMemo(() => Object.fromEntries(fields.map((f) => [f.id, f])), [fields]);
  const val = (slotId) => {
    const fid = slots[slotId];
    if (!fid || !byId[fid]) return null;
    const v = item.values[fid];
    return v == null || v === "" ? null : { field: byId[fid], v };
  };
  const title = val("title"), subtitle = val("subtitle"), price = val("price");
  const chips = ["chip1", "chip2", "chip3"].map(val).filter(Boolean);
  const link = val("link");
  const image = val("image");
  const imageUrl = typeof image?.v === "string" && /^https?:\/\//i.test(image.v.trim())
    ? image.v.trim() : null;
  const [imgBroken, setImgBroken] = useState(false);
  const slotTag = (label) => showSlotLabels && (
    <span style={{
      fontSize: 9, fontWeight: 700, padding: "1px 6px", borderRadius: 5,
      background: "rgba(17,24,39,0.65)", color: "#fff", marginLeft: 6,
      verticalAlign: "middle", whiteSpace: "nowrap",
    }}>
      {label}
    </span>
  );

  return (
    <div style={{
      width, flexShrink: 0, background: "var(--surface)", borderRadius: 14,
      border: "1px solid var(--hairline)", overflow: "hidden",
      boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
    }}>
      {/* Image slot — real URL when the item has one, tinted fallback otherwise */}
      <div style={{
        aspectRatio: "16/9", background: `linear-gradient(135deg, ${item.color}, ${item.color}CC)`,
        display: "flex", alignItems: "center", justifyContent: "center", position: "relative",
        overflow: "hidden",
      }}>
        {imageUrl && !imgBroken ? (
          <img
            src={imageUrl} alt={String(title?.v || "")} loading="lazy"
            onError={() => setImgBroken(true)}
            style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }}
          />
        ) : (
          <span style={{ fontSize: 34, fontWeight: 800, color: "rgba(255,255,255,0.85)" }}>
            {(title?.v || "?").toString().trim().charAt(0).toUpperCase()}
          </span>
        )}
        {showSlotLabels && (
          <span style={{
            position: "absolute", left: 8, bottom: 8, fontSize: 9, fontWeight: 700,
            padding: "2px 7px", borderRadius: 5, background: "rgba(17,24,39,0.65)", color: "#fff",
          }}>
            image slot
          </span>
        )}
      </div>
      <div style={{ padding: "10px 12px 12px" }}>
        <div style={{ fontSize: 13.5, fontWeight: 800, color: "var(--ink-900)", lineHeight: 1.3 }}>
          {title ? formatValue(title.field, title.v) : <span style={{ color: "var(--ink-300)" }}>Title</span>}
          {slotTag("title")}
        </div>
        {subtitle && (
          <div style={{ fontSize: 11.5, color: "var(--ink-500)", marginTop: 1 }}>
            {formatValue(subtitle.field, subtitle.v)}
            {slotTag("subtitle")}
          </div>
        )}
        {price && (
          <div style={{ fontSize: 13, fontWeight: 800, color: "var(--ink-900)", marginTop: 7 }}>
            {formatValue(price.field, price.v)}
          </div>
        )}
        {chips.length > 0 && (
          <div style={{ display: "flex", flexWrap: "wrap", gap: 4, marginTop: 8 }}>
            {chips.flatMap(({ field, v }) =>
              (Array.isArray(v) ? v : [v]).map((c, i) => (
                <Chip key={`${field.id}-${i}`} tone={field.type === "choice" ? "accent" : "muted"}>
                  {field.type === "choice" ? c : `${field.name} ${c}`}
                </Chip>
              )),
            )}
          </div>
        )}
        <div style={{ display: "flex", gap: 6, marginTop: 10 }}>
          <button type="button" style={{
            flex: 1, padding: "6px 0", borderRadius: 8, cursor: "pointer",
            border: "1px solid var(--hairline-2)", background: "var(--surface)",
            fontSize: 11.5, fontWeight: 700, color: "var(--ink-800)", fontFamily: "inherit",
            opacity: link ? 1 : 0.5,
          }}>
            {linkLabel}
          </button>
          <button type="button" style={{
            flex: 1, padding: "6px 0", borderRadius: 8, cursor: "pointer",
            border: "none", background: "var(--accent-50)", fontFamily: "inherit",
            fontSize: 11.5, fontWeight: 700, color: "var(--accent-600, var(--accent))",
          }}>
            Tell me more
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Modals & drawers ──────────────────────────────────────────────────────

const overlayStyle = {
  position: "fixed", inset: 0, zIndex: 50, background: "rgba(17,24,39,0.5)",
  display: "flex", alignItems: "center", justifyContent: "center", padding: "1rem",
};
const modalStyle = (maxWidth = 480) => ({
  background: "var(--surface)", borderRadius: 18, width: "100%", maxWidth,
  border: "1px solid var(--hairline)", maxHeight: "88vh", overflowY: "auto",
  padding: 24, boxShadow: "0 25px 50px -12px rgba(0,0,0,0.35)",
});
const inputStyle = {
  width: "100%", boxSizing: "border-box", padding: "9px 11px",
  border: "1px solid var(--hairline-2)", borderRadius: 9, fontSize: 13,
  color: "var(--ink-800)", background: "var(--surface)", outline: "none",
  fontFamily: "inherit",
};
const fieldLabel = {
  display: "block", fontSize: 12, fontWeight: 600, color: "var(--ink-700)", marginBottom: 5,
};
const primaryBtn = {
  display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 7,
  padding: "9px 16px", borderRadius: 10, border: "none", cursor: "pointer",
  fontSize: 13.5, fontWeight: 700, fontFamily: "inherit",
  background: "var(--accent)", color: "#fff",
};
const secondaryBtn = {
  ...primaryBtn, background: "var(--surface)", color: "var(--ink-800)",
  border: "1px solid var(--hairline-2)",
};

function useEsc(onClose) {
  useEffect(() => {
    const onKey = (e) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
}

function ModalHeader({ icon: Icon, title, sub, onClose }) {
  return (
    <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 12 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
        <div style={{
          width: 40, height: 40, borderRadius: 10, background: "var(--accent-50)",
          display: "grid", placeItems: "center", flexShrink: 0,
        }}>
          <Icon size={20} style={{ color: "var(--accent-600, var(--accent))" }} />
        </div>
        <div>
          <div style={{ fontSize: 16, fontWeight: 800, color: "var(--ink-900)" }}>{title}</div>
          {sub && <div style={{ fontSize: 12.5, color: "var(--ink-500)" }}>{sub}</div>}
        </div>
      </div>
      <button
        type="button" onClick={onClose} aria-label="Close"
        style={{
          border: "none", background: "transparent", cursor: "pointer",
          padding: 6, borderRadius: 8, color: "var(--ink-500)", lineHeight: 0,
        }}
      >
        <X size={18} />
      </button>
    </div>
  );
}

// Add / edit item — right-side drawer, form generated from the schema.
function ItemDrawer({ item, fields, titleFieldId, sampleItem, onSave, onClose }) {
  useEsc(onClose);
  const isEdit = !!item;
  const [values, setValues] = useState(() => {
    const v = {};
    fields.forEach((f) => {
      const cur = item?.values?.[f.id];
      if (f.type === "range") v[f.id] = cur ? { ...cur } : { min: "", max: "" };
      else if (f.type === "choice") v[f.id] = cur ? [...cur] : [];
      else v[f.id] = cur ?? "";
    });
    return v;
  });
  const set = (id, v) => setValues((s) => ({ ...s, [id]: v }));

  // Placeholders come from the schema (field desc) or an existing item's
  // value — never hardcoded, so they match whatever vertical this catalog is.
  const example = (f, part) => {
    const v = sampleItem?.values?.[f.id];
    if (f.type === "range") return v?.[part] ? `e.g. ${v[part]}` : part === "min" ? "Min" : "Max";
    if (v) return `e.g. ${v}`;
    return f.desc || f.name;
  };

  const save = () => {
    if (!String(values[titleFieldId] || "").trim()) {
      const titleName = fields.find((f) => f.id === titleFieldId)?.name || "Name";
      toast.error(`${titleName} is required.`);
      return;
    }
    onSave(values);
  };

  return (
    <div style={{ position: "fixed", inset: 0, zIndex: 50 }}>
      <div onMouseDown={onClose} style={{ position: "absolute", inset: 0, background: "rgba(17,24,39,0.5)" }} />
      <div
        role="dialog" aria-modal="true" aria-label={isEdit ? "Edit item" : "Add item"}
        style={{
          position: "absolute", top: 0, right: 0, bottom: 0, width: "100%", maxWidth: 420,
          background: "var(--surface)", borderLeft: "1px solid var(--hairline)",
          boxShadow: "-20px 0 50px rgba(0,0,0,0.18)", display: "flex", flexDirection: "column",
        }}
      >
        <div style={{ padding: "18px 20px", borderBottom: "1px solid var(--hairline)" }}>
          <ModalHeader
            icon={Package}
            title={isEdit ? "Edit item" : "Add item"}
            sub="Fields come from your catalog schema"
            onClose={onClose}
          />
        </div>
        <div style={{ flex: 1, overflowY: "auto", padding: 20, display: "flex", flexDirection: "column", gap: 14 }}>
          {fields.map((f) => (
            <div key={f.id}>
              <label style={fieldLabel}>
                {f.name}{" "}
                <span style={{ marginLeft: 4 }}><TypeBadge type={f.type} /></span>
              </label>
              {f.type === "range" ? (
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                  <input
                    style={inputStyle} placeholder={example(f, "min")} value={values[f.id].min}
                    onChange={(e) => set(f.id, { ...values[f.id], min: e.target.value })}
                  />
                  <input
                    style={inputStyle} placeholder={example(f, "max")} value={values[f.id].max}
                    onChange={(e) => set(f.id, { ...values[f.id], max: e.target.value })}
                  />
                </div>
              ) : f.type === "choice" ? (
                <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                  {(f.options || []).map((opt) => {
                    const on = values[f.id].includes(opt);
                    return (
                      <button
                        key={opt} type="button" aria-pressed={on}
                        onClick={() => set(f.id, on ? values[f.id].filter((x) => x !== opt) : [...values[f.id], opt])}
                        style={{
                          padding: "5px 12px", borderRadius: 999, cursor: "pointer",
                          fontSize: 12, fontWeight: 700, fontFamily: "inherit",
                          border: `1px solid ${on ? "transparent" : "var(--hairline-2)"}`,
                          background: on ? "var(--accent)" : "var(--surface)",
                          color: on ? "#fff" : "var(--ink-500)",
                        }}
                      >
                        {opt}
                      </button>
                    );
                  })}
                  {(!f.options || f.options.length === 0) && (
                    <input
                      style={inputStyle} placeholder="Comma-separated values"
                      value={values[f.id].join(", ")}
                      onChange={(e) => set(f.id, e.target.value.split(",").map((s) => s.trim()).filter(Boolean))}
                    />
                  )}
                </div>
              ) : (
                <input
                  style={inputStyle}
                  placeholder={f.type === "image" || f.type === "link" ? "https://…" : example(f)}
                  value={values[f.id]}
                  onChange={(e) => set(f.id, e.target.value)}
                />
              )}
            </div>
          ))}
        </div>
        <div style={{ padding: 16, borderTop: "1px solid var(--hairline)", display: "flex", gap: 8 }}>
          <button type="button" style={{ ...secondaryBtn, flex: 1 }} onClick={onClose}>Cancel</button>
          <button type="button" style={{ ...primaryBtn, flex: 1 }} onClick={save}>
            {isEdit ? "Save changes" : "Add item"}
          </button>
        </div>
      </div>
    </div>
  );
}

// Add / edit a schema field — the piece that makes Custom catalogs real.
// Any vertical can build its schema here: name + one of five types, options
// for choice fields, and the two toggles that drive everything else.
// Common range-field units for the picker. `position` is where the symbol
// sits relative to the number (₹18,500 vs 12 g). Free-text entry stays
// available for anything not listed.
const UNIT_PRESETS = [
  { symbol: "₹",    label: "₹ — Indian Rupee",   position: "prefix" },
  { symbol: "$",    label: "$ — US Dollar",       position: "prefix" },
  { symbol: "€",    label: "€ — Euro",            position: "prefix" },
  { symbol: "£",    label: "£ — British Pound",   position: "prefix" },
  { symbol: "AED",  label: "AED — UAE Dirham",    position: "prefix" },
  { symbol: "g",    label: "g — gram",            position: "suffix" },
  { symbol: "kg",   label: "kg — kilogram",       position: "suffix" },
  { symbol: "ct",   label: "ct — carat",          position: "suffix" },
  { symbol: "ml",   label: "ml — millilitre",     position: "suffix" },
  { symbol: "L",    label: "L — litre",           position: "suffix" },
  { symbol: "cm",   label: "cm — centimetre",     position: "suffix" },
  { symbol: "m",    label: "m — metre",           position: "suffix" },
  { symbol: "km",   label: "km — kilometre",      position: "suffix" },
  { symbol: "sqft", label: "sqft — square feet",  position: "suffix" },
  { symbol: "sqm",  label: "sqm — square metre",  position: "suffix" },
  { symbol: "acre", label: "acre",                position: "suffix" },
  { symbol: "hrs",  label: "hrs — hours",         position: "suffix" },
  { symbol: "days", label: "days",                position: "suffix" },
  { symbol: "/mo",  label: "/mo — per month",     position: "suffix" },
  { symbol: "/yr",  label: "/yr — per year",      position: "suffix" },
];
const UNIT_GROUPS = [
  ["Currency", ["₹", "$", "€", "£", "AED"]],
  ["Weight & volume", ["g", "kg", "ct", "ml", "L"]],
  ["Size & area", ["cm", "m", "km", "sqft", "sqm", "acre"]],
  ["Time", ["hrs", "days", "/mo", "/yr"]],
];

// Styled dropdown for units — native <select optgroup> renders as a cramped
// browser popup that clashes with the modal, so this mirrors the app's own
// popover pattern (RowMenu): grouped rows, hover states, check on selection.
function UnitPicker({ value, onPick }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return;
    const onDoc = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, [open]);
  const current = UNIT_PRESETS.find((u) => u.symbol === value);
  return (
    <span ref={ref} style={{ position: "relative", display: "inline-block" }}>
      <button
        type="button" onClick={() => setOpen((v) => !v)} aria-haspopup="listbox" aria-expanded={open}
        style={{
          ...inputStyle, width: 168, padding: "8px 10px", cursor: "pointer",
          display: "flex", alignItems: "center", gap: 8, textAlign: "left",
          color: current ? "var(--ink-900)" : "var(--ink-400)",
        }}
      >
        <span style={{ flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
          {current ? current.label : "Pick a unit…"}
        </span>
        <ChevronDown size={14} style={{ flexShrink: 0, color: "var(--ink-400)" }} />
      </button>
      {open && (
        <div role="listbox" style={{
          position: "absolute", left: 0, top: "calc(100% + 5px)", zIndex: 40,
          width: 230, maxHeight: 264, overflowY: "auto",
          background: "var(--surface)", borderRadius: 12,
          border: "1px solid var(--hairline)", boxShadow: "0 12px 32px rgba(0,0,0,0.14)",
          padding: 5,
        }}>
          {UNIT_GROUPS.map(([group, syms]) => (
            <div key={group}>
              <div style={{
                padding: "7px 9px 4px", fontSize: 10.5, fontWeight: 800,
                letterSpacing: "0.07em", textTransform: "uppercase", color: "var(--ink-400)",
              }}>
                {group}
              </div>
              {syms.map((s) => {
                const u = UNIT_PRESETS.find((x) => x.symbol === s);
                const on = value === s;
                return (
                  <button
                    key={s} type="button" role="option" aria-selected={on}
                    onClick={() => { onPick(u); setOpen(false); }}
                    onMouseEnter={(e) => { e.currentTarget.style.background = "var(--surface-sunk)"; }}
                    onMouseLeave={(e) => { e.currentTarget.style.background = on ? "var(--accent-50)" : "transparent"; }}
                    style={{
                      display: "flex", alignItems: "center", gap: 9, width: "100%",
                      padding: "7px 9px", border: "none", borderRadius: 8, cursor: "pointer",
                      background: on ? "var(--accent-50)" : "transparent",
                      fontFamily: "inherit", textAlign: "left",
                    }}
                  >
                    <span style={{
                      minWidth: 34, textAlign: "center", fontSize: 11.5, fontWeight: 800,
                      padding: "2px 6px", borderRadius: 6,
                      background: on ? "var(--accent)" : "var(--surface-sunk)",
                      color: on ? "#fff" : "var(--ink-700)",
                      border: on ? "none" : "1px solid var(--hairline)",
                    }}>
                      {u.symbol}
                    </span>
                    <span style={{ flex: 1, fontSize: 12.5, fontWeight: 600, color: "var(--ink-800)" }}>
                      {u.label.split("— ")[1] || u.label}
                    </span>
                    {on && <Check size={13} style={{ color: "var(--accent)", flexShrink: 0 }} />}
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      )}
    </span>
  );
}

function FieldModal({ field, onSave, onClose }) {
  useEsc(onClose);
  const isEdit = !!field;
  const [f, setF] = useState(() => ({
    name: field?.name || "",
    desc: field?.desc || "",
    type: field?.type || "text",
    options: (field?.options || []).join(", "),
    filterable: field?.filterable ?? false,
    showOnCard: field?.showOnCard ?? true,
    unitSymbol: field?.unit?.symbol || "",
    unitPosition: field?.unit?.position || "prefix",
  }));
  const set = (patch) => setF((s) => ({ ...s, ...patch }));

  const TYPE_HELP = {
    text:   "Free text — names, descriptions, dates.",
    range:  "Min / max pair — price, weight, size. Agents can filter “under X”.",
    choice: "Fixed set of values shown as chips — category, metal, BHK.",
    image:  "Image URL rendered on the card.",
    link:   "URL behind the card's button.",
  };

  const save = () => {
    if (!f.name.trim()) { toast.error("Field name is required."); return; }
    const options = f.type === "choice"
      ? f.options.split(",").map((s) => s.trim()).filter(Boolean)
      : undefined;
    if (f.type === "choice" && (!options || options.length === 0)) {
      toast.error("Add at least one choice option.");
      return;
    }
    onSave({
      name: f.name.trim(),
      desc: f.desc.trim() || TYPE_HELP[f.type].split("—")[0].trim(),
      type: f.type,
      ...(options ? { options } : {}),
      filterable: f.filterable,
      showOnCard: f.showOnCard,
      unit: f.type === "range" && f.unitSymbol.trim()
        ? { symbol: f.unitSymbol.trim().slice(0, 8), position: f.unitPosition }
        : {},
    });
  };

  return (
    <div style={overlayStyle} onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div role="dialog" aria-modal="true" style={modalStyle(440)}>
        <ModalHeader
          icon={Plus} title={isEdit ? "Edit field" : "Add field"}
          sub="Fields drive the item form, cards and qualifying questions"
          onClose={onClose}
        />

        <div style={{ display: "flex", flexDirection: "column", gap: 14, marginTop: 16 }}>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
            <div>
              <label style={fieldLabel}>Field name</label>
              <input
                style={inputStyle} placeholder="e.g. Colour, Size, Brand" autoFocus
                value={f.name} onChange={(e) => set({ name: e.target.value })}
              />
            </div>
            <div>
              <label style={fieldLabel}>Description <span style={{ color: "var(--ink-400)", fontWeight: 500 }}>(optional)</span></label>
              <input
                style={inputStyle} placeholder="Shown as a hint"
                value={f.desc} onChange={(e) => set({ desc: e.target.value })}
              />
            </div>
          </div>

          <div>
            <label style={fieldLabel}>Type</label>
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
              {Object.keys(FIELD_TYPE_META).map((t) => {
                const m = FIELD_TYPE_META[t];
                const on = f.type === t;
                return (
                  <button
                    key={t} type="button" aria-pressed={on}
                    onClick={() => set({ type: t })}
                    style={{
                      padding: "6px 14px", borderRadius: 999, cursor: "pointer",
                      fontSize: 12.5, fontWeight: 700, fontFamily: "inherit",
                      border: `1.5px solid ${on ? m.color : "var(--hairline-2)"}`,
                      background: on ? m.tint : "var(--surface)",
                      color: on ? m.color : "var(--ink-500)",
                      transition: "all 120ms ease",
                    }}
                  >
                    {m.label}
                  </button>
                );
              })}
            </div>
            <div style={{ fontSize: 12, color: "var(--ink-400)", marginTop: 6 }}>
              {TYPE_HELP[f.type]}
            </div>
          </div>

          {f.type === "choice" && (
            <div>
              <label style={fieldLabel}>Options</label>
              <input
                style={inputStyle} placeholder="Comma-separated — Gold, Silver, Diamond"
                value={f.options} onChange={(e) => set({ options: e.target.value })}
              />
              {f.options.trim() && (
                <div style={{ display: "flex", flexWrap: "wrap", gap: 4, marginTop: 8 }}>
                  {f.options.split(",").map((s) => s.trim()).filter(Boolean).map((o) => (
                    <Chip key={o}>{o}</Chip>
                  ))}
                </div>
              )}
            </div>
          )}

          {f.type === "range" && (
            <div>
              <label style={fieldLabel}>
                Unit <span style={{ color: "var(--ink-400)", fontWeight: 500 }}>(optional)</span>
              </label>
              <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                <UnitPicker
                  value={f.unitSymbol}
                  onPick={(u) => set({ unitSymbol: u.symbol, unitPosition: u.position })}
                />
                <input
                  style={{ ...inputStyle, width: 90 }} placeholder="or type…"
                  maxLength={8}
                  value={f.unitSymbol} onChange={(e) => set({ unitSymbol: e.target.value })}
                />
                <Seg
                  value={f.unitPosition} onChange={(v) => set({ unitPosition: v })}
                  options={[
                    { value: "prefix", label: "Before" },
                    { value: "suffix", label: "After" },
                  ]}
                />
              </div>
              <div style={{ fontSize: 12, color: "var(--ink-400)", marginTop: 6 }}>
                {f.unitSymbol.trim()
                  ? <>Numbers display as <strong>{f.unitPosition === "suffix" ? `18,500 ${f.unitSymbol.trim()}` : `${f.unitSymbol.trim()}18,500`}</strong> on cards and in chat.</>
                  : "Shown with values on cards and in chat — e.g. ₹18,500 instead of 18500."}
              </div>
            </div>
          )}

          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {[
              { key: "filterable", label: "Agent can filter", hint: "Becomes a qualifying question in the skill" },
              { key: "showOnCard", label: "Show on card", hint: "Eligible for a card slot in Card layout" },
            ].map(({ key, label, hint }) => (
              <div key={key} style={{
                display: "flex", alignItems: "center", gap: 12, padding: "10px 12px",
                borderRadius: 11, background: "var(--surface-sunk)", border: "1px solid var(--hairline)",
              }}>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 13, fontWeight: 700, color: "var(--ink-900)" }}>{label}</div>
                  <div style={{ fontSize: 11.5, color: "var(--ink-500)" }}>{hint}</div>
                </div>
                <Switch on={f[key]} size="sm" onChange={(v) => set({ [key]: v })} ariaLabel={label} />
              </div>
            ))}
          </div>
        </div>

        <div style={{ display: "flex", gap: 8, marginTop: 20 }}>
          <button type="button" style={{ ...secondaryBtn, flex: 1 }} onClick={onClose}>Cancel</button>
          <button type="button" style={{ ...primaryBtn, flex: 1 }} onClick={save}>
            {isEdit ? "Save field" : "Add field"}
          </button>
        </div>
      </div>
    </div>
  );
}

function DeleteItemModal({ name, onCancel, onConfirm }) {
  useEsc(onCancel);
  return (
    <div style={overlayStyle} onMouseDown={(e) => { if (e.target === e.currentTarget) onCancel(); }}>
      <div role="dialog" aria-modal="true" style={modalStyle(400)}>
        <ModalHeader icon={Trash2} title="Delete item?" sub="This can't be undone." onClose={onCancel} />
        <p style={{ fontSize: 13.5, color: "var(--ink-600)", margin: "14px 0 18px", lineHeight: 1.5 }}>
          <strong style={{ color: "var(--ink-900)" }}>{name}</strong> will stop appearing in
          every agent's suggestions immediately.
        </p>
        <div style={{ display: "flex", gap: 8 }}>
          <button type="button" style={{ ...secondaryBtn, flex: 1 }} onClick={onCancel}>Cancel</button>
          <button
            type="button" onClick={onConfirm}
            style={{ ...primaryBtn, flex: 1, background: "var(--red, #dc2626)" }}
          >
            Delete
          </button>
        </div>
      </div>
    </div>
  );
}

// ── CSV import — real 3-step flow (parse → map → preview → bulk upsert) ────

// Quote-aware CSV parser. Returns array of rows (array of strings).
function parseCsv(text) {
  const rows = [];
  let row = [], cell = "", inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inQuotes) {
      if (c === '"') {
        if (text[i + 1] === '"') { cell += '"'; i++; }
        else inQuotes = false;
      } else cell += c;
    } else if (c === '"') {
      inQuotes = true;
    } else if (c === ",") {
      row.push(cell); cell = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(cell); cell = "";
      if (row.length > 1 || row[0] !== "") rows.push(row);
      row = [];
    } else cell += c;
  }
  row.push(cell);
  if (row.length > 1 || row[0] !== "") rows.push(row);
  return rows;
}

const normToken = (s) => String(s || "").toLowerCase().replace(/[^a-z0-9]/g, "");

// Auto-guess a mapping target for a CSV header. Targets: "sku", field id,
// or "<id>::min" / "<id>::max" for range halves.
function guessTarget(header, fields) {
  const h = normToken(header);
  if (!h) return "";
  if (["sku", "id", "slug", "code"].includes(h)) return "sku";
  for (const f of fields) {
    const keys = [normToken(f.id), normToken(f.name)];
    if (f.type === "range") {
      if (keys.some((k) => h === `${k}min` || h === `min${k}`)) return `${f.id}::min`;
      if (keys.some((k) => h === `${k}max` || h === `max${k}`)) return `${f.id}::max`;
    }
    if (keys.includes(h)) return f.id;
  }
  // Loose contains-match as a fallback.
  for (const f of fields) {
    const keys = [normToken(f.id), normToken(f.name)].filter(Boolean);
    if (keys.some((k) => h.includes(k) || k.includes(h))) return f.id;
  }
  return "";
}

// Shape one raw cell into the field-type value the API expects.
function shapeValue(field, raw) {
  const v = String(raw ?? "").trim();
  if (!v) return undefined;
  if (field.type === "choice") {
    // "3, 4 & 5 BHK" → ["3 BHK","4 BHK","5 BHK"]; otherwise split on ,;|
    if (/bhk/i.test(v)) {
      const nums = v.match(/\d+(?:\.\d+)?/g);
      if (nums?.length) return nums.map((n) => `${n} BHK`);
    }
    return v.split(/[,;|]/).map((x) => x.trim()).filter(Boolean);
  }
  if (field.type === "range") {
    if (!/\d/.test(v)) return undefined;             // "Price on request" → skip
    const parts = v.split(/\s*(?:–|—|-|\bto\b)\s*/i).map((x) => x.trim()).filter(Boolean);
    return { min: parts[0] || "", max: parts[1] || "" };
  }
  return v;                                          // text / image / link
}

// Build API rows from parsed CSV + mapping. Returns {rows, skipped}.
function buildImportRows(headers, dataRows, mapping, fields) {
  const byId = Object.fromEntries(fields.map((f) => [f.id, f]));
  const rows = [];
  let skipped = 0;
  for (const raw of dataRows) {
    const values = {};
    let sku = "";
    headers.forEach((_, col) => {
      const target = mapping[col];
      if (!target) return;
      const cell = raw[col];
      if (target === "sku") { sku = String(cell ?? "").trim(); return; }
      const [id, half] = target.split("::");
      const field = byId[id];
      if (!field) return;
      if (half) {
        const v = String(cell ?? "").trim();
        if (!v || !/\d/.test(v)) return;
        values[id] = { ...(values[id] || { min: "", max: "" }), [half]: v };
      } else {
        const v = shapeValue(field, cell);
        if (v !== undefined) values[id] = v;
      }
    });
    if (Object.keys(values).length === 0) { skipped++; continue; }
    rows.push({ sku, values });
  }
  return { rows, skipped };
}

function ImportCsvModal({ catalog, onDone, onClose }) {
  useEsc(onClose);
  const { fields } = catalog;
  const [step, setStep] = useState(0);
  const [fileName, setFileName] = useState("");
  const [headers, setHeaders] = useState([]);
  const [dataRows, setDataRows] = useState([]);
  const [mapping, setMapping] = useState({});     // colIndex -> target
  const [busy, setBusy] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const fileRef = useRef(null);
  const steps = ["Upload", "Map columns", "Preview"];

  const loadFile = (file) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const parsed = parseCsv(String(reader.result || ""));
      if (parsed.length < 2) { toast.error("That CSV has no data rows."); return; }
      const hdrs = parsed[0].map((h) => h.trim());
      setFileName(file.name);
      setHeaders(hdrs);
      setDataRows(parsed.slice(1));
      const guessed = {};
      hdrs.forEach((h, i) => { guessed[i] = guessTarget(h, fields); });
      setMapping(guessed);
      setStep(1);
    };
    reader.readAsText(file);
  };

  // Dummy cell per field type so users see the expected format.
  const sampleCell = (f, n) => {
    switch (f.type) {
      case "range":  return n === 1 ? "40L - 60L" : "55L - 90L";
      case "choice": return (f.options?.slice(0, n) || []).join(" | ") || "Option A | Option B";
      case "image":  return `https://example.com/photo-${n}.jpg`;
      case "link":   return `https://example.com/item-${n}`;
      default:       return `Sample ${f.name.toLowerCase()} ${n}`;
    }
  };
  const csvEscape = (v) => (/[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);

  const downloadTemplate = () => {
    const cols = ["sku", ...fields.map((f) => f.name)];
    const lines = [
      cols.map(csvEscape).join(","),
      ...[1, 2].map((n) =>
        [`ITEM-00${n}`, ...fields.map((f) => csvEscape(sampleCell(f, n)))].join(",")
      ),
    ];
    const blob = new Blob([lines.join("\n") + "\n"], { type: "text/csv" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `${catalog.name.replace(/\s+/g, "-").toLowerCase()}-template.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const preview = useMemo(() => {
    if (step < 2) return null;
    return buildImportRows(headers, dataRows, mapping, fields);
  }, [step, headers, dataRows, mapping, fields]);

  const mappedCount = Object.values(mapping).filter(Boolean).length;

  const confirm = async () => {
    if (!preview?.rows.length) return;
    setBusy(true);
    try {
      // Chunk large files; the endpoint caps at 2000 rows per request.
      let created = 0, updated = 0, skippedApi = 0, fresh = null;
      for (let i = 0; i < preview.rows.length; i += 500) {
        const r = await catalogApi.importItems(catalog.id, preview.rows.slice(i, i + 500));
        created += r.created; updated += r.updated; skippedApi += r.skipped;
        fresh = r.catalog;
      }
      const bits = [`${created} added`];
      if (updated) bits.push(`${updated} updated`);
      const skippedTotal = skippedApi + preview.skipped;
      if (skippedTotal) bits.push(`${skippedTotal} skipped`);
      toast.success(`Import complete — ${bits.join(", ")}.`);
      if (fresh) onDone(fresh);
      onClose();
    } catch (e) {
      apiError(e, "Import failed — nothing was saved.");
    } finally {
      setBusy(false);
    }
  };

  // Mapping targets for the dropdowns.
  const targets = [
    { value: "", label: "— skip —" },
    { value: "sku", label: "SKU (upsert key)" },
    ...fields.flatMap((f) => (
      f.type === "range"
        ? [
            { value: f.id, label: `${f.name} (min – max)` },
            { value: `${f.id}::min`, label: `${f.name} (min)` },
            { value: `${f.id}::max`, label: `${f.name} (max)` },
          ]
        : [{ value: f.id, label: f.name }]
    )),
  ];

  return (
    <div style={overlayStyle} onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div role="dialog" aria-modal="true" style={modalStyle(560)}>
        <ModalHeader icon={FileSpreadsheet} title="Import CSV" sub="Upload → map → preview → confirm" onClose={onClose} />

        {/* Stepper */}
        <div style={{ display: "flex", alignItems: "center", gap: 6, margin: "18px 0" }}>
          {steps.map((s, i) => (
            <React.Fragment key={s}>
              <span style={{
                display: "inline-flex", alignItems: "center", gap: 6,
                fontSize: 12, fontWeight: 700,
                color: i <= step ? "var(--accent-600, var(--accent))" : "var(--ink-400)",
              }}>
                <span style={{
                  width: 20, height: 20, borderRadius: "50%", display: "grid", placeItems: "center",
                  fontSize: 11, background: i <= step ? "var(--accent)" : "var(--surface-sunk)",
                  color: i <= step ? "#fff" : "var(--ink-500)",
                }}>
                  {i + 1}
                </span>
                {s}
              </span>
              {i < steps.length - 1 && <ChevronRight size={14} style={{ color: "var(--ink-300)" }} />}
            </React.Fragment>
          ))}
        </div>

        {step === 0 && (
          <div
            onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
            onDragLeave={() => setDragOver(false)}
            onDrop={(e) => { e.preventDefault(); setDragOver(false); loadFile(e.dataTransfer.files?.[0]); }}
            style={{
              border: `2px dashed ${dragOver ? "var(--accent)" : "var(--hairline-2)"}`,
              borderRadius: 14, padding: "36px 20px",
              textAlign: "center", color: "var(--ink-500)", fontSize: 13,
              background: dragOver ? "var(--accent-50)" : "transparent",
              transition: "border-color .15s, background .15s",
            }}
          >
            <input
              ref={fileRef} type="file" accept=".csv,text/csv" style={{ display: "none" }}
              onChange={(e) => { loadFile(e.target.files?.[0]); e.target.value = ""; }}
            />
            <Upload size={22} style={{ color: "var(--ink-400)", marginBottom: 8 }} />
            <div style={{ fontWeight: 700, color: "var(--ink-800)", marginBottom: 3 }}>
              Drop your CSV here
            </div>
            <div>
              or <button type="button" style={{
                border: "none", background: "none", color: "var(--accent)", fontWeight: 700,
                cursor: "pointer", fontSize: 13, fontFamily: "inherit", padding: 0,
              }} onClick={() => fileRef.current?.click()}>browse files</button>
              {" "}·{" "}
              <button type="button" style={{
                border: "none", background: "none", color: "var(--accent)", fontWeight: 700,
                cursor: "pointer", fontSize: 13, fontFamily: "inherit", padding: 0,
              }} onClick={downloadTemplate}>download template</button>
            </div>
            <div style={{ marginTop: 10, fontSize: 12, color: "var(--ink-400)" }}>
              First row must be headers. Columns are auto-matched to your fields — you can adjust next.
            </div>
          </div>
        )}

        {step === 1 && (
          <div style={{ fontSize: 13, color: "var(--ink-600)" }}>
            <div style={{ fontSize: 12, color: "var(--ink-400)", marginBottom: 8 }}>
              <strong style={{ color: "var(--ink-700)" }}>{fileName}</strong> · {dataRows.length} rows · map each column to a field
            </div>
            <div style={{ maxHeight: 320, overflowY: "auto", paddingRight: 4 }}>
              {headers.map((h, i) => (
                <div key={i} style={{
                  display: "flex", alignItems: "center", gap: 8, padding: "7px 10px",
                  borderRadius: 9, background: "var(--surface-sunk)", marginBottom: 6,
                }}>
                  <span style={{
                    flex: "0 0 40%", fontWeight: 700, color: "var(--ink-800)",
                    overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
                  }} title={h}>
                    {h || `Column ${i + 1}`}
                  </span>
                  <ChevronRight size={13} style={{ color: "var(--ink-300)", flexShrink: 0 }} />
                  <select
                    value={mapping[i] || ""}
                    onChange={(e) => setMapping((m) => ({ ...m, [i]: e.target.value }))}
                    style={{ ...inputStyle, flex: 1, padding: "6px 9px", fontSize: 12.5 }}
                  >
                    {targets.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
                  </select>
                </div>
              ))}
            </div>
          </div>
        )}

        {step === 2 && preview && (
          <div style={{ fontSize: 13, color: "var(--ink-600)" }}>
            <div style={{
              display: "flex", alignItems: "center", gap: 8, padding: "10px 12px",
              borderRadius: 9, background: "rgba(22,163,74,0.08)", marginBottom: 6,
              color: "var(--ink-800)", fontWeight: 600,
            }}>
              <CheckCircle2 size={15} style={{ color: "var(--green, #16a34a)" }} />
              {preview.rows.length} rows ready to import
            </div>
            {preview.skipped > 0 && (
              <div style={{
                display: "flex", alignItems: "center", gap: 8, padding: "10px 12px",
                borderRadius: 9, background: "rgba(217,119,6,0.08)", marginBottom: 6,
                color: "var(--ink-800)", fontWeight: 600,
              }}>
                <AlertTriangle size={15} style={{ color: "var(--amber, #d97706)" }} />
                {preview.skipped} rows skipped — no mappable values
              </div>
            )}
            {preview.rows[0] && (
              <div style={{
                padding: "10px 12px", borderRadius: 9, background: "var(--surface-sunk)",
                fontSize: 12, lineHeight: 1.6, maxHeight: 150, overflowY: "auto",
              }}>
                <div style={{ fontWeight: 700, color: "var(--ink-700)", marginBottom: 3 }}>First row preview</div>
                {Object.entries(preview.rows[0].values).map(([k, v]) => {
                  const f = fields.find((x) => x.id === k);
                  const text = Array.isArray(v) ? v.join(", ")
                    : (v && typeof v === "object") ? `${v.min || "—"} – ${v.max || "—"}` : String(v);
                  return (
                    <div key={k} style={{ display: "flex", gap: 6 }}>
                      <span style={{ color: "var(--ink-400)", flexShrink: 0 }}>{f?.name || k}:</span>
                      <span style={{ color: "var(--ink-800)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{text}</span>
                    </div>
                  );
                })}
              </div>
            )}
            <div style={{ marginTop: 8, fontSize: 12, color: "var(--ink-400)" }}>
              Rows with a matching SKU update the existing item; the rest are added.
            </div>
          </div>
        )}

        <div style={{ display: "flex", gap: 8, marginTop: 20 }}>
          {step > 0 && (
            <button type="button" style={secondaryBtn} disabled={busy} onClick={() => setStep(step - 1)}>Back</button>
          )}
          {step === 1 && (
            <button
              type="button" style={{ ...primaryBtn, flex: 1 }}
              disabled={mappedCount === 0}
              onClick={() => setStep(2)}
            >
              Continue
            </button>
          )}
          {step === 2 && (
            <button
              type="button" style={{ ...primaryBtn, flex: 1, opacity: busy ? 0.7 : 1 }}
              disabled={busy || !preview?.rows.length}
              onClick={confirm}
            >
              {busy ? "Importing…" : `Confirm import (${preview?.rows.length ?? 0})`}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function AiImportModal({ onClose }) {
  useEsc(onClose);
  return (
    <div style={overlayStyle} onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div role="dialog" aria-modal="true" style={modalStyle(460)}>
        <ModalHeader
          icon={Sparkles} title="AI import"
          sub="Paste a listings page — we extract the items" onClose={onClose}
        />
        <div style={{ marginTop: 16 }}>
          <label style={fieldLabel}>Page URL</label>
          <input style={inputStyle} placeholder="https://yoursite.com/projects" />
          <div style={{
            display: "flex", gap: 8, marginTop: 12, padding: "10px 12px", borderRadius: 10,
            background: "var(--accent-50)", fontSize: 12.5, color: "var(--ink-600)", lineHeight: 1.5,
          }}>
            <Info size={14} style={{ color: "var(--accent-600, var(--accent))", flexShrink: 0, marginTop: 2 }} />
            We crawl the page, extract items into your fields, and show the same
            mapping preview as a CSV import. Nothing is saved until you confirm.
          </div>
        </div>
        <button
          type="button" style={{ ...primaryBtn, width: "100%", marginTop: 18 }}
          onClick={() => { toast.success("AI import is UI-only for now."); onClose(); }}
        >
          <Sparkles size={14} /> Extract items
        </button>
      </div>
    </div>
  );
}

// ── Tabs ──────────────────────────────────────────────────────────────────

const th = {
  textAlign: "left", padding: "10px 14px", fontSize: 11, fontWeight: 700,
  letterSpacing: "0.07em", textTransform: "uppercase", color: "var(--ink-400)",
  borderBottom: "1px solid var(--hairline)", whiteSpace: "nowrap",
};
const td = {
  padding: "12px 14px", fontSize: 13.5, color: "var(--ink-700)",
  borderBottom: "1px solid var(--hairline)", verticalAlign: "middle",
};

// Items table — every row renders as its own card (borderSpacing "0 10px"
// on the table + card chrome on the cells).

// Builds a realistic sample exchange from the user's OWN data: picks the most
// common value of the first filterable choice field, asks for it, and answers
// with the items that actually match. No hardcoded copy that can drift from
// the catalog (e.g. "Bangalore" while the items are in Noida).
function buildPreviewChat(tpl, fields, items) {
  const noun = tpl.itemNoun;
  const active = items.filter((i) => i.active);

  for (const f of fields) {
    if (!f.filterable || f.type !== "choice") continue;
    const counts = {};
    active.forEach((it) => {
      const v = it.values[f.id];
      (Array.isArray(v) ? v : v ? [v] : []).forEach((x) => { counts[x] = (counts[x] || 0) + 1; });
    });
    const best = Object.entries(counts).sort((a, b) => b[1] - a[1])[0];
    if (!best) continue;
    const value = best[0];
    const matches = active.filter((it) => {
      const v = it.values[f.id];
      return (Array.isArray(v) ? v : [v]).includes(value);
    }).slice(0, 3);
    return {
      question: `Do you have any ${value} ${noun[1]}?`,
      answer: `Yes! Here ${matches.length === 1 ? "is" : "are"} ${matches.length} ${matches.length === 1 ? noun[0] : noun[1]} matching “${value}”:`,
      items: matches,
    };
  }

  const some = active.slice(0, 3);
  return {
    question: `What ${noun[1]} do you have?`,
    answer: `Here ${some.length === 1 ? "is" : "are"} ${some.length} ${some.length === 1 ? noun[0] : noun[1]} from our catalog:`,
    items: some,
  };
}

function ItemsTab({ tpl, fields, items, slots, onToggleActive, onEdit, onDelete, onAdd, onBulkDelete }) {
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState("all");
  const [selectedIds, setSelectedIds] = useState(() => new Set());

  const byId = useMemo(() => Object.fromEntries(fields.map((f) => [f.id, f])), [fields]);
  const titleField = byId[slots.title] || fields.find((f) => f.type === "text");
  const subtitleField = byId[slots.subtitle];

  // Table columns derive from the schema — anything shown-on-card that isn't
  // already in the identity column or an image/link. Proves the design is
  // vertical-agnostic: switch template and the table follows.
  // Fields shown on each item card — anything shown-on-card that isn't
  // already in the identity line or an image/link. Card rows wrap, so no
  // column-count cap is needed anymore.
  const columns = fields.filter(
    (f) => f.showOnCard && !["image", "link"].includes(f.type) &&
      f.id !== titleField?.id && f.id !== subtitleField?.id,
  );

  const visible = items.filter((it) => {
    if (filter === "active" && !it.active) return false;
    if (filter === "hidden" && it.active) return false;
    const hay = Object.values(it.values).map((v) => JSON.stringify(v)).join(" ").toLowerCase();
    return hay.includes(q.toLowerCase());
  });

  // Bulk selection (respects the current search/filter — "select all" picks
  // every VISIBLE item, so it can clear the whole filtered set in one go even
  // though rows are windowed below).
  const allVisibleSelected = visible.length > 0 && visible.every((it) => selectedIds.has(it.id));
  const toggleOne = (id) => setSelectedIds((prev) => {
    const next = new Set(prev);
    if (next.has(id)) next.delete(id); else next.add(id);
    return next;
  });
  const toggleAllVisible = () =>
    setSelectedIds(allVisibleSelected ? new Set() : new Set(visible.map((it) => it.id)));
  // Drop selection when the item set changes (e.g. after a delete).
  useEffect(() => { setSelectedIds(new Set()); }, [items.length]);

  // Windowed rendering — big imports (100+) shouldn't render every row.
  const PAGE_SIZE = 60;
  const [shown, setShown] = useState(PAGE_SIZE);
  useEffect(() => { setShown(PAGE_SIZE); }, [q, filter]);
  const paged = visible.slice(0, shown);

  const previewChat = useMemo(() => buildPreviewChat(tpl, fields, items), [tpl, fields, items]);

  if (items.length === 0) {
    return (
      <div style={{
        border: "1px dashed var(--hairline-2)", borderRadius: 16, padding: "56px 24px",
        textAlign: "center", background: "var(--surface)",
      }}>
        <div style={{
          width: 56, height: 56, borderRadius: 16, background: "var(--accent-50)",
          display: "grid", placeItems: "center", margin: "0 auto 14px",
        }}>
          <Package size={26} style={{ color: "var(--accent-600, var(--accent))" }} />
        </div>
        <div style={{ fontSize: 16, fontWeight: 800, color: "var(--ink-900)", marginBottom: 4 }}>
          Add your {tpl.itemNoun[1]} once, every agent can suggest them
        </div>
        <div style={{ fontSize: 13, color: "var(--ink-500)", marginBottom: 18 }}>
          Import from your website or a CSV — or add items manually.
        </div>
        <button type="button" style={primaryBtn} onClick={onAdd}>
          <Plus size={15} /> Add manually
        </button>
      </div>
    );
  }

  return (
    // Two columns: items on the left (search pinned, table scrolls), the
    // widget preview pinned in the right rail. The grid fills the tab body's
    // height so only the table ever scrolls — never the page.
    <div style={{
      display: "grid", gridTemplateColumns: "minmax(0, 1fr) 400px",
      gap: 24, alignItems: "stretch", height: "100%", minHeight: 0,
    }}>
    <div style={{ minWidth: 0, display: "flex", flexDirection: "column", minHeight: 0 }}>
      {/* Search + filter */}
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 14, flexWrap: "wrap" }}>
        <div style={{ position: "relative", flex: "1 1 240px", maxWidth: 320 }}>
          <Search size={14} style={{
            position: "absolute", left: 11, top: "50%", transform: "translateY(-50%)",
            color: "var(--ink-400)",
          }} />
          <input
            value={q} onChange={(e) => setQ(e.target.value)}
            placeholder={`Search ${tpl.itemNoun[1]}…`}
            style={{ ...inputStyle, paddingLeft: 32 }}
          />
        </div>
        <Seg
          value={filter} onChange={setFilter}
          options={[
            { value: "all", label: "All" },
            { value: "active", label: "Active" },
            { value: "hidden", label: "Hidden" },
          ]}
        />
        <label style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 12.5, fontWeight: 600, color: "var(--ink-600)", cursor: "pointer", userSelect: "none" }}>
          <input
            type="checkbox" checked={allVisibleSelected} onChange={toggleAllVisible}
            aria-label="Select all items"
            style={{ width: 15, height: 15, cursor: "pointer", accentColor: "var(--accent)" }}
          />
          Select all{(q || filter !== "all") ? " (filtered)" : ""}
        </label>
        {selectedIds.size > 0 && (
          <div style={{ display: "inline-flex", alignItems: "center", gap: 8, marginLeft: "auto" }}>
            <span style={{ fontSize: 12.5, color: "var(--ink-500)" }}>{selectedIds.size} selected</span>
            <button
              type="button" onClick={() => onBulkDelete(Array.from(selectedIds))}
              style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "8px 13px", borderRadius: 9, border: "1px solid #FECACA", background: "#FEF2F2", color: "#B91C1C", fontSize: 12.5, fontWeight: 700, cursor: "pointer" }}
            >
              <Trash2 size={13} /> Delete {selectedIds.size}
            </button>
            <button
              type="button" onClick={() => setSelectedIds(new Set())}
              style={{ padding: "8px 11px", borderRadius: 9, border: "1px solid var(--hairline-2)", background: "var(--surface)", color: "var(--ink-600)", fontSize: 12.5, fontWeight: 600, cursor: "pointer" }}
            >
              Clear
            </button>
          </div>
        )}
      </div>

      {/* Item cards — everything wraps, nothing scrolls horizontally.
          Line 1: identity · price · status · menu. Line 2: the remaining
          fields as labeled groups that wrap onto as many lines as needed.
          This is the ONE scroll region of the page: header, tabs, search
          and the preview rail all stay put. */}
      <div style={{ overflowY: "auto", flex: 1, minHeight: 0, paddingBottom: 32, display: "flex", flexDirection: "column", gap: 10 }}>
        {paged.map((it) => {
          const priceField = columns.find((c) => c.type === "range");
          const detailFields = columns.filter((c) => c.id !== priceField?.id);
          return (
            <div key={it.id} style={{
              border: selectedIds.has(it.id) ? "1px solid var(--accent)" : "1px solid var(--hairline)",
              borderRadius: 13,
              background: selectedIds.has(it.id) ? "var(--accent-50)" : "var(--surface)",
              padding: "12px 16px",
            }}>
              {/* Line 1 — identity + price + controls */}
              <div style={{ display: "flex", alignItems: "center", gap: 11 }}>
                <input
                  type="checkbox" checked={selectedIds.has(it.id)} onChange={() => toggleOne(it.id)}
                  aria-label="Select item"
                  style={{ width: 15, height: 15, cursor: "pointer", flexShrink: 0, accentColor: "var(--accent)" }}
                />
                <Thumb item={it} titleField={titleField} />
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div style={{
                    fontWeight: 700, color: "var(--ink-900)", fontSize: 13.5,
                    whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis",
                  }}>
                    {it.values[titleField?.id] || "—"}
                  </div>
                  {subtitleField && (
                    <div style={{ fontSize: 12, color: "var(--ink-500)" }}>
                      {it.values[subtitleField.id] || ""}
                    </div>
                  )}
                </div>
                {priceField && it.values[priceField.id] && (
                  <div style={{ fontWeight: 700, fontSize: 13.5, color: "var(--ink-900)", whiteSpace: "nowrap", flexShrink: 0 }}>
                    {formatValue(priceField, it.values[priceField.id])}
                  </div>
                )}
                <Switch
                  on={it.active} size="sm"
                  onChange={(v) => onToggleActive(it.id, v)}
                  ariaLabel={`${it.values[titleField?.id]} active`}
                />
                <RowMenu onEdit={() => onEdit(it)} onDelete={() => onDelete(it)} />
              </div>

              {/* Line 2 — remaining fields, labeled, wrapping freely */}
              {detailFields.some((c) => {
                const v = it.values[c.id];
                return Array.isArray(v) ? v.length : v;
              }) && (
                <div style={{
                  display: "flex", flexWrap: "wrap", alignItems: "center",
                  gap: "6px 18px", marginTop: 9, paddingLeft: 47,
                }}>
                  {detailFields.map((c) => {
                    const raw = it.values[c.id];
                    const vals = Array.isArray(raw) ? raw : raw ? [raw] : [];
                    if (!vals.length) return null;
                    return (
                      <span key={c.id} style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                        <span style={{
                          fontSize: 10.5, fontWeight: 700, letterSpacing: "0.06em",
                          textTransform: "uppercase", color: "var(--ink-400)",
                        }}>
                          {c.name}
                        </span>
                        {c.type === "choice" ? (
                          <span style={{ display: "inline-flex", flexWrap: "wrap", gap: 4 }}>
                            {vals.map((v) => {
                              const stale = Array.isArray(c.options) && c.options.length > 0 && !c.options.includes(v);
                              return (
                                <Chip key={v} tone={stale ? "warn" : "accent"}
                                  title={stale ? `"${v}" is no longer an option on ${c.name} — filters will never match it` : undefined}>
                                  {v}{stale ? " · option removed" : ""}
                                </Chip>
                              );
                            })}
                          </span>
                        ) : (
                          <span style={{ fontSize: 12.5, fontWeight: 600, color: "var(--ink-700)" }}>
                            {formatValue(c, raw)}
                          </span>
                        )}
                      </span>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
        {visible.length === 0 && (
          <div style={{
            border: "1px solid var(--hairline)", borderRadius: 13, background: "var(--surface)",
            padding: "28px 16px", textAlign: "center", color: "var(--ink-400)", fontSize: 13,
          }}>
            No {tpl.itemNoun[1]} match your search.
          </div>
        )}
      </div>
      {visible.length > shown && (
        <button
          onClick={() => setShown((s) => s + PAGE_SIZE)}
          style={{
            display: "block", width: "100%", padding: "11px 0", cursor: "pointer",
            border: "1px solid var(--hairline)", borderRadius: 12, marginTop: 2,
            background: "var(--surface)", color: "var(--accent-600, var(--accent))",
            fontSize: 13, fontWeight: 700, fontFamily: "inherit",
          }}
        >
          Show {Math.min(PAGE_SIZE, visible.length - shown)} more · {visible.length - shown} remaining
        </button>
      )}
    </div>{/* end left column */}

    {/* Right rail — widget preview. The page no longer scrolls (the item
        table scrolls internally), so the rail is simply pinned; it scrolls
        itself only if the viewport is shorter than the preview. */}
    <div style={{ minHeight: 0, overflowY: "auto", paddingBottom: 24 }}>
      <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", marginBottom: 4 }}>
        <div>
          <div style={{ fontSize: 15, fontWeight: 800, color: "var(--ink-900)" }}>Widget preview</div>
          <div style={{ fontSize: 12.5, color: "var(--ink-500)" }}>
            What visitors see in the chat widget
          </div>
        </div>
        <Chip tone="muted">Preview only</Chip>
      </div>

      <div style={{
        marginTop: 10, borderRadius: 16, border: "1px solid var(--hairline)",
        background: "var(--surface-sunk)", padding: "18px 14px",
        display: "flex", justifyContent: "center",
      }}>
        {/* Static widget frame (shared chrome) with a sample exchange built
            from the user's own items. Height is capped to the viewport so the
            whole widget always fits on screen; its thread scrolls internally. */}
        <WidgetFrame height="clamp(340px, calc(100vh - 210px), 620px)">
          <WidgetFrame.UserMessage>{previewChat.question}</WidgetFrame.UserMessage>
          <WidgetFrame.BotMessage>{previewChat.answer}</WidgetFrame.BotMessage>

          {/* Item cards — the user's actual catalog items */}
          <div style={{ display: "flex", gap: 10, overflowX: "auto", paddingBottom: 4, paddingLeft: 42 }}>
            {previewChat.items.map((it) => (
              <CardPreview key={it.id} item={it} fields={fields} slots={slots} linkLabel={tpl.linkLabel} width={220} />
            ))}
          </div>
        </WidgetFrame>
      </div>
    </div>
    </div>
  );
}

function FieldsTab({ templateId, onTemplateChange, fields, onFieldPatch, onFieldDelete, onFieldAdd, onFieldEdit }) {
  return (
    <>
      {/* Template quickstart strip */}
      <div style={{
        display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap",
        padding: "12px 14px", borderRadius: 12, marginBottom: 16,
        background: "var(--surface)", border: "1px solid var(--hairline)",
      }}>
        <span style={{ fontSize: 13, fontWeight: 700, color: "var(--ink-800)" }}>Template:</span>
        <Seg
          value={templateId} onChange={onTemplateChange}
          options={Object.values(TEMPLATES).map((t) => ({ value: t.id, label: t.label }))}
        />
        <span style={{ fontSize: 12.5, color: "var(--ink-400)" }}>
          Templates pre-fill fields below — editing is always free.
        </span>
      </div>

      {/* Field table */}
      <div style={{
        border: "1px solid var(--hairline)", borderRadius: 14, overflow: "hidden",
        background: "var(--surface)",
      }}>
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead>
            <tr>
              <th style={th}>Field name</th>
              <th style={{ ...th, width: 90 }}>Type</th>
              <th style={{ ...th, width: 130 }}>Agent can filter</th>
              <th style={{ ...th, width: 120 }}>Show on card</th>
              <th style={{ ...th, width: 46 }} aria-label="Delete" />
            </tr>
          </thead>
          <tbody>
            {fields.map((f) => (
              <tr key={f.id}>
                <td style={td}>
                  <span style={{ display: "block", fontWeight: 700, color: "var(--ink-900)" }}>{f.name}</span>
                  <span style={{ display: "block", fontSize: 12, color: "var(--ink-500)" }}>{f.desc}</span>
                </td>
                <td style={td}><TypeBadge type={f.type} /></td>
                <td style={td}>
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
                    <Switch
                      on={f.filterable} size="sm"
                      onChange={(v) => onFieldPatch(f.id, { filterable: v })}
                      ariaLabel={`${f.name} filterable`}
                    />
                    <span style={{ fontSize: 12, fontWeight: 600, color: f.filterable ? "var(--accent-600, var(--accent))" : "var(--ink-400)" }}>
                      {f.filterable ? "On" : "Off"}
                    </span>
                  </span>
                </td>
                <td style={td}>
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
                    <Switch
                      on={f.showOnCard} size="sm"
                      onChange={(v) => onFieldPatch(f.id, { showOnCard: v })}
                      ariaLabel={`${f.name} on card`}
                    />
                    <span style={{ fontSize: 12, fontWeight: 600, color: f.showOnCard ? "var(--accent-600, var(--accent))" : "var(--ink-400)" }}>
                      {f.showOnCard ? "On" : "Off"}
                    </span>
                  </span>
                </td>
                <td style={{ ...td, textAlign: "right", whiteSpace: "nowrap" }}>
                  <button
                    type="button" aria-label={`Edit ${f.name}`}
                    onClick={() => onFieldEdit(f)}
                    style={{
                      border: "none", background: "transparent", cursor: "pointer",
                      padding: 6, borderRadius: 7, color: "var(--ink-400)", lineHeight: 0,
                    }}
                  >
                    <Pencil size={14} />
                  </button>
                  <button
                    type="button" aria-label={`Delete ${f.name}`}
                    onClick={() => onFieldDelete(f)}
                    style={{
                      border: "none", background: "transparent", cursor: "pointer",
                      padding: 6, borderRadius: 7, color: "var(--ink-300)", lineHeight: 0,
                    }}
                  >
                    <Trash2 size={14} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <div style={{ padding: "10px 14px", borderTop: "1px solid var(--hairline)" }}>
          <button type="button" style={{ ...secondaryBtn, padding: "7px 14px", fontSize: 12.5 }} onClick={onFieldAdd}>
            <Plus size={14} /> Add field
          </button>
        </div>
      </div>

      {/* CSV inference note */}
      <div style={{
        display: "flex", gap: 8, marginTop: 14, padding: "11px 14px", borderRadius: 11,
        background: "var(--accent-50)", fontSize: 12.5, color: "var(--ink-600)", lineHeight: 1.55,
      }}>
        <Info size={14} style={{ color: "var(--accent-600, var(--accent))", flexShrink: 0, marginTop: 2 }} />
        <span>
          Importing a CSV auto-infers types — numbers become{" "}
          <strong style={{ color: FIELD_TYPE_META.range.color }}>range</strong>, repeated values become{" "}
          <strong style={{ color: FIELD_TYPE_META.choice.color }}>choice</strong>, URLs become{" "}
          <strong style={{ color: FIELD_TYPE_META.image.color }}>image</strong> or{" "}
          <strong style={{ color: FIELD_TYPE_META.link.color }}>link</strong>.
          You review and confirm in the mapping step.
        </span>
      </div>
    </>
  );
}

function CardLayoutTab({ tpl, fields, slots, onSlotChange, sampleItem }) {
  const byId = useMemo(() => Object.fromEntries(fields.map((f) => [f.id, f])), [fields]);
  return (
    <div style={{ display: "flex", gap: 24, alignItems: "flex-start", flexWrap: "wrap" }}>
      {/* Slot mapper */}
      <div style={{ flex: "1 1 420px", minWidth: 320 }}>
        <div style={{ fontSize: 15, fontWeight: 800, color: "var(--ink-900)", marginBottom: 2 }}>
          Map fields to card slots
        </div>
        <div style={{ fontSize: 12.5, color: "var(--ink-500)", marginBottom: 14 }}>
          Fixed anatomy — map your fields to slots. Cards stay consistent across every vertical.
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {CARD_SLOTS.map((slot) => {
            const eligible = fields.filter((f) => slot.accepts.includes(f.type));
            const current = slots[slot.id] || "";
            const curField = byId[current];
            // Same field mapped into multiple slots is almost always an
            // accident (e.g. the title repeated as chips) — flag it.
            const duplicated = current &&
              Object.entries(slots).some(([k, v]) => k !== slot.id && v === current);
            return (
              <div key={slot.id} style={{
                display: "flex", alignItems: "center", gap: 12, padding: "11px 14px",
                borderRadius: 12, background: "var(--surface)", border: "1px solid var(--hairline)",
              }}>
                <div style={{ width: 120, flexShrink: 0 }}>
                  <div style={{ fontSize: 13, fontWeight: 700, color: "var(--ink-900)" }}>{slot.label}</div>
                  <div style={{ fontSize: 11, color: "var(--ink-400)" }}>{slot.hint}</div>
                </div>
                {curField && <TypeBadge type={curField.type} />}
                <select
                  value={current}
                  onChange={(e) => onSlotChange(slot.id, e.target.value || null)}
                  style={{
                    ...inputStyle, flex: 1, padding: "7px 10px",
                    ...(duplicated ? { borderColor: "var(--amber)" } : {}),
                  }}
                >
                  <option value="">— empty —</option>
                  {eligible.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
                </select>
                {duplicated && (
                  <span title={`"${curField?.name}" is mapped to more than one slot — it will repeat on the card`}
                    style={{ fontSize: 11, fontWeight: 700, color: "var(--amber)", flexShrink: 0 }}>
                    duplicate
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Live preview */}
      <div style={{ flex: "0 1 300px" }}>
        <div style={{ fontSize: 13, fontWeight: 800, color: "var(--ink-900)", marginBottom: 10 }}>
          Live preview
        </div>
        {sampleItem ? (
          <CardPreview
            item={sampleItem} fields={fields} slots={slots}
            linkLabel={tpl.linkLabel} showSlotLabels width={260}
          />
        ) : (
          <div style={{
            border: "1px dashed var(--hairline-2)", borderRadius: 14, padding: 24,
            fontSize: 12.5, color: "var(--ink-400)", textAlign: "center", width: 260, boxSizing: "border-box",
          }}>
            Add an item to see the live card preview.
          </div>
        )}
        <div style={{
          marginTop: 12, padding: "10px 12px", borderRadius: 10, width: 260, boxSizing: "border-box",
          background: "var(--surface-sunk)", fontSize: 11.5, color: "var(--ink-500)", lineHeight: 1.5,
        }}>
          Slot labels (title, subtitle…) are editor-only. The widget renders clean cards with no labels.
        </div>
      </div>
    </div>
  );
}

// ── Page — catalog LIST, detail view, and new-catalog modal ───────────────
// Wired to /api/v1/catalog/. Mutations call the API first, then patch local
// state from the server response; errors surface as toasts.

const apiError = (e, fallback) =>
  toast.error(e?.response?.data?.detail || fallback);

// Per-template icon + tint for the picker grid. UI-only concern — lives here,
// not in catalogData.js (icons are React components). Filled Phosphor icons
// (react-icons/pi) — solid glyphs read better in tinted squares than the
// app's default stroke-style lucide set.
const TEMPLATE_META = {
  real_estate: { icon: PiBuildingsFill,         color: "#2563EB", tint: "rgba(37,99,235,0.10)" },
  jewellery:   { icon: PiDiamondFill,           color: "#DB2777", tint: "rgba(219,39,119,0.10)" },
  automobiles: { icon: PiCarProfileFill,        color: "#475569", tint: "rgba(71,85,105,0.10)" },
  courses:     { icon: PiGraduationCapFill,     color: "#0D9488", tint: "rgba(13,148,136,0.10)" },
  travel:      { icon: PiAirplaneTiltFill,      color: "#0284C7", tint: "rgba(2,132,199,0.10)" },
  services:    { icon: PiWrenchFill,            color: "#D97706", tint: "rgba(217,119,6,0.12)" },
  restaurant:  { icon: PiForkKnifeFill,         color: "#EA580C", tint: "rgba(234,88,12,0.10)" },
  products:    { icon: PiPackageFill,           color: "#7C3AED", tint: "rgba(124,58,237,0.10)" },
  rentals:     { icon: PiKeyFill,               color: "#16A34A", tint: "rgba(22,163,74,0.10)" },
  custom:      { icon: PiSlidersHorizontalFill, color: "#64748B", tint: "rgba(100,116,139,0.10)" },
};

function TemplateCard({ t, on, onSelect }) {
  const meta = TEMPLATE_META[t.id] || TEMPLATE_META.custom;
  const Icon = meta.icon;
  const summary = t.id === "custom"
    ? "Start minimal, add fields"
    : t.fields.filter((f) => f.filterable).map((f) => f.name).slice(0, 3).join(", ");
  return (
    <button
      type="button" aria-pressed={on} onClick={onSelect}
      style={{
        position: "relative", display: "flex", alignItems: "center", gap: 11,
        padding: "13px 13px", borderRadius: 12, cursor: "pointer",
        textAlign: "left", fontFamily: "inherit", minWidth: 0,
        border: `1.5px solid ${on ? "var(--accent)" : "var(--hairline)"}`,
        background: on ? "var(--accent-50)" : "var(--surface)",
        boxShadow: on ? "0 0 0 3px var(--accent-100, rgba(0,102,255,0.12))" : "none",
        transition: "all 120ms ease",
      }}
    >
      <span style={{
        width: 38, height: 38, borderRadius: 11, flexShrink: 0,
        background: meta.tint, display: "grid", placeItems: "center",
      }}>
        <Icon size={19} style={{ color: meta.color }} />
      </span>
      <span style={{ flex: 1, minWidth: 0 }}>
        <span style={{
          display: "block", fontSize: 13.5, fontWeight: 700, color: "var(--ink-900)",
          whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis",
        }}>
          {t.label}
        </span>
        <span style={{
          display: "block", fontSize: 11.5, color: "var(--ink-500)", marginTop: 1,
          whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis",
        }}>
          {summary}
        </span>
      </span>
      {on && (
        <span style={{
          position: "absolute", top: -7, right: -7, width: 20, height: 20,
          borderRadius: "50%", background: "var(--accent)",
          border: "2px solid var(--surface)",
          display: "grid", placeItems: "center",
        }}>
          <Check size={11} color="#fff" strokeWidth={3} />
        </span>
      )}
    </button>
  );
}

function NewCatalogModal({ busy, onCreate, onClose }) {
  useEsc(onClose);
  const [name, setName] = useState("");
  const [templateId, setTemplateId] = useState("real_estate");

  const create = () => {
    if (!name.trim()) { toast.error("Catalog name is required."); return; }
    onCreate(name.trim(), templateId);
  };

  return (
    <div style={overlayStyle} onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div role="dialog" aria-modal="true" style={modalStyle(560)}>
        <ModalHeader
          icon={Package} title="New catalog"
          sub="Pick a template — fields stay fully editable" onClose={onClose}
        />
        <div style={{ marginTop: 16 }}>
          <label style={fieldLabel}>Catalog name</label>
          <input
            style={inputStyle} autoFocus placeholder="e.g. Summer Collection"
            value={name} onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") create(); }}
          />
        </div>
        <div style={{ marginTop: 14 }}>
          <label style={fieldLabel}>Choose a template</label>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
            {Object.values(TEMPLATES).map((t) => (
              <TemplateCard
                key={t.id} t={t} on={templateId === t.id}
                onSelect={() => setTemplateId(t.id)}
              />
            ))}
          </div>
        </div>
        <div style={{ display: "flex", gap: 8, marginTop: 20 }}>
          <button type="button" style={{ ...secondaryBtn, flex: 1 }} onClick={onClose} disabled={busy}>Cancel</button>
          <button type="button" style={{ ...primaryBtn, flex: 1, opacity: busy ? 0.6 : 1 }} onClick={create} disabled={busy}>
            {busy ? "Creating…" : "Create catalog"}
          </button>
        </div>
      </div>
    </div>
  );
}

function CatalogAvatars({ catalog }) {
  // Overlapping colored initials of the first items — a quick visual of
  // what's inside without opening the catalog.
  const titleKey = (catalog.slots || {}).title;
  const items = catalog.items || [];
  const shown = items.slice(0, 4);
  const extra = items.length - shown.length;
  if (!items.length) {
    return <span style={{ fontSize: 12, color: "var(--ink-400)" }}>No items yet</span>;
  }
  const circle = {
    width: 24, height: 24, borderRadius: "50%", flexShrink: 0,
    display: "grid", placeItems: "center",
    fontSize: 10.5, fontWeight: 800, color: "#fff",
    border: "2px solid var(--surface)", marginLeft: -6,
  };
  return (
    <span style={{ display: "flex", alignItems: "center", paddingLeft: 6 }}>
      {shown.map((it) => {
        const title = String((it.values || {})[titleKey] || it.sku || "?").trim();
        return (
          <span key={it.id} title={title} style={{ ...circle, background: it.color || "#6366F1" }}>
            {title.charAt(0).toUpperCase()}
          </span>
        );
      })}
      {extra > 0 && (
        <span style={{ ...circle, background: "var(--surface-sunk)", color: "var(--ink-500)" }}>
          +{extra}
        </span>
      )}
    </span>
  );
}

const LIST_PAGE_SIZE = 6;

function CatalogList({ catalogs, onOpen, onNew, onDelete }) {
  const [q, setQ] = useState("");
  const [tplFilter, setTplFilter] = useState("all");
  const [page, setPage] = useState(0);
  useEffect(() => { setPage(0); }, [q, tplFilter]);

  const filtered = catalogs.filter((c) => {
    if (tplFilter !== "all" && c.templateId !== tplFilter) return false;
    return c.name.toLowerCase().includes(q.trim().toLowerCase());
  });
  const pages = Math.max(1, Math.ceil(filtered.length / LIST_PAGE_SIZE));
  const safePage = Math.min(page, pages - 1);
  const start = safePage * LIST_PAGE_SIZE;
  const paged = filtered.slice(start, start + LIST_PAGE_SIZE);

  return (
    <div style={{ maxWidth: 1280, margin: "0 auto", padding: "24px 28px 48px" }}>
      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 16, marginBottom: 20 }}>
        <div>
          <h1 style={{ fontSize: 26, fontWeight: 700, color: "var(--ink-900)", margin: 0 }}>Catalog</h1>
          <p style={{ fontSize: 13.5, color: "var(--ink-500)", margin: "4px 0 0" }}>
            Product lines your agents can suggest in chat — one catalog per vertical
          </p>
        </div>
        <button type="button" style={primaryBtn} onClick={onNew}>
          <Plus size={15} /> New catalog
        </button>
      </div>

      {catalogs.length > 0 && (
        <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 16, flexWrap: "wrap" }}>
          <div style={{ position: "relative", flex: "1 1 240px", maxWidth: 320 }}>
            <Search size={14} style={{
              position: "absolute", left: 11, top: "50%", transform: "translateY(-50%)",
              color: "var(--ink-400)",
            }} />
            <input
              value={q} onChange={(e) => setQ(e.target.value)}
              placeholder="Search catalogs…"
              style={{ ...inputStyle, paddingLeft: 32 }}
            />
          </div>
          <Seg
            value={tplFilter} onChange={setTplFilter}
            options={[
              { value: "all", label: "All" },
              { value: "real_estate", label: "Real estate" },
              { value: "jewellery", label: "Jewellery" },
              { value: "custom", label: "Custom" },
            ]}
          />
          <span style={{ marginLeft: "auto", fontSize: 12.5, color: "var(--ink-400)" }}>
            {filtered.length} catalog{filtered.length === 1 ? "" : "s"}
          </span>
        </div>
      )}

      {catalogs.length === 0 ? (
        <div style={{
          border: "1px dashed var(--hairline-2)", borderRadius: 16, padding: "56px 24px",
          textAlign: "center", background: "var(--surface)",
        }}>
          <div style={{
            width: 56, height: 56, borderRadius: 16, background: "var(--accent-50)",
            display: "grid", placeItems: "center", margin: "0 auto 14px",
          }}>
            <Package size={26} style={{ color: "var(--accent-600, var(--accent))" }} />
          </div>
          <div style={{ fontSize: 16, fontWeight: 800, color: "var(--ink-900)", marginBottom: 4 }}>
            Add your items once, every agent can suggest them
          </div>
          <div style={{ fontSize: 13, color: "var(--ink-500)", marginBottom: 18 }}>
            Create a catalog from a template, then import items via CSV, AI or manually.
          </div>
          <button type="button" style={primaryBtn} onClick={onNew}>
            <Plus size={15} /> Create your first catalog
          </button>
        </div>
      ) : (
        <>
          <div style={{
            display: "grid", gap: 14,
            gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))",
          }}>
            {paged.map((c) => {
              const tpl = TEMPLATES[c.templateId] || TEMPLATES.custom;
              const active = c.items.filter((i) => i.active).length;
              return (
                <div
                  key={c.id} role="button" tabIndex={0}
                  onClick={() => onOpen(c.id)}
                  onKeyDown={(e) => { if (e.key === "Enter") onOpen(c.id); }}
                  style={{
                    display: "flex", flexDirection: "column", gap: 14, padding: 16,
                    background: "var(--surface)", border: "1px solid var(--hairline)",
                    borderRadius: 14, cursor: "pointer",
                    boxShadow: "0 1px 3px rgba(0,0,0,0.04)",
                    transition: "border-color 140ms ease, box-shadow 140ms ease",
                  }}
                >
                  {/* Header: icon tile · name + template · delete */}
                  <div style={{ display: "flex", alignItems: "flex-start", gap: 12 }}>
                    <div style={{
                      width: 40, height: 40, borderRadius: 10, background: "var(--accent-50)",
                      display: "grid", placeItems: "center", flexShrink: 0,
                    }}>
                      <Package size={19} style={{ color: "var(--accent-600, var(--accent))" }} />
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{
                        fontSize: 15, fontWeight: 800, color: "var(--ink-900)",
                        overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
                      }}>
                        {c.name}
                      </div>
                      <div style={{ fontSize: 12.5, color: "var(--ink-500)", marginTop: 2 }}>
                        {tpl.label} template
                      </div>
                    </div>
                    <button
                      type="button" aria-label={`Delete ${c.name}`}
                      onClick={(e) => { e.stopPropagation(); onDelete(c); }}
                      style={{
                        border: "none", background: "transparent", cursor: "pointer",
                        padding: 6, borderRadius: 7, color: "var(--ink-300)", lineHeight: 0, flexShrink: 0,
                      }}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>

                  {/* Items: avatar stack · counts */}
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
                    <CatalogAvatars catalog={c} />
                    <span style={{ fontSize: 12.5, color: "var(--ink-500)", whiteSpace: "nowrap" }}>
                      <strong style={{ color: "var(--ink-900)" }}>{c.items.length}</strong> items
                      {" · "}
                      <span style={{ color: "var(--green, #16a34a)", fontWeight: 600 }}>{active} active</span>
                    </span>
                  </div>

                  {/* Footer: agents · open */}
                  <div style={{
                    display: "flex", alignItems: "center", justifyContent: "space-between",
                    paddingTop: 12, borderTop: "1px solid var(--hairline)",
                  }}>
                    <span style={{
                      display: "inline-flex", alignItems: "center", gap: 6,
                      fontSize: 12.5, color: "var(--ink-500)",
                    }}>
                      <Users size={13} />
                      {c.usedBy > 0 ? `${c.usedBy} agent${c.usedBy === 1 ? "" : "s"}` : "Not in use"}
                    </span>
                    <span style={{
                      display: "inline-flex", alignItems: "center", gap: 5,
                      fontSize: 12.5, fontWeight: 700, color: "var(--accent-600, var(--accent))",
                    }}>
                      Open <ArrowRight size={13} />
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          {filtered.length === 0 && (
            <div style={{
              border: "1px dashed var(--hairline-2)", borderRadius: 14, padding: "36px 20px",
              textAlign: "center", fontSize: 13, color: "var(--ink-400)", background: "var(--surface)",
            }}>
              No catalogs match your search.
            </div>
          )}

          {filtered.length > LIST_PAGE_SIZE && (
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginTop: 20 }}>
              <span style={{ fontSize: 12.5, color: "var(--ink-400)" }}>
                Showing {start + 1}–{Math.min(start + LIST_PAGE_SIZE, filtered.length)} of {filtered.length}
              </span>
              <span style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <button
                  type="button" aria-label="Previous page" disabled={safePage === 0}
                  onClick={() => setPage(safePage - 1)}
                  style={{ ...pageBtn, opacity: safePage === 0 ? 0.4 : 1 }}
                >
                  <ChevronLeft size={14} />
                </button>
                {Array.from({ length: pages }, (_, i) => (
                  <button
                    key={i} type="button" onClick={() => setPage(i)}
                    aria-label={`Page ${i + 1}`}
                    style={{
                      ...pageBtn,
                      ...(i === safePage
                        ? { background: "var(--accent)", color: "#fff", borderColor: "var(--accent)" }
                        : {}),
                    }}
                  >
                    {i + 1}
                  </button>
                ))}
                <button
                  type="button" aria-label="Next page" disabled={safePage >= pages - 1}
                  onClick={() => setPage(safePage + 1)}
                  style={{ ...pageBtn, opacity: safePage >= pages - 1 ? 0.4 : 1 }}
                >
                  <ChevronRight size={14} />
                </button>
              </span>
            </div>
          )}
        </>
      )}
    </div>
  );
}

const pageBtn = {
  width: 30, height: 30, borderRadius: 9, cursor: "pointer",
  display: "grid", placeItems: "center",
  border: "1px solid var(--hairline)", background: "var(--surface)",
  fontSize: 12.5, fontWeight: 700, color: "var(--ink-700, var(--ink-500))",
  fontFamily: "inherit", lineHeight: 0,
};

const TABS = [
  { id: "items", label: "Items" },
  { id: "fields", label: "Fields" },
  { id: "layout", label: "Card layout" },
];

const ITEM_PALETTE = ["#6366F1", "#3B82F6", "#22C55E", "#8B5CF6", "#EC4899", "#F59E0B", "#14B8A6"];

function CatalogDetail({ catalog, onReplace, onLocal, onBack }) {
  const tpl = TEMPLATES[catalog.templateId] || TEMPLATES.custom;
  const { fields, items, slots } = catalog;

  const [tab, setTab] = useState("items");
  const [drawer, setDrawer] = useState(null);         // null | { item? }
  const [deleting, setDeleting] = useState(null);     // item
  const [bulkDeleting, setBulkDeleting] = useState(null); // string[] of ids | null
  const [csvOpen, setCsvOpen] = useState(false);
  const [aiOpen, setAiOpen] = useState(false);
  const [fieldModal, setFieldModal] = useState(null); // null | {} | { field }

  const activeCount = items.filter((i) => i.active).length;

  const switchTemplate = async (nextId) => {
    if (nextId === catalog.templateId) return;
    const ok = await confirm({
      title: "Switch template?",
      message: "This resets fields and card layout, and deletes all items in this catalog.",
      confirmLabel: "Switch template",
    });
    if (!ok) return;
    try {
      const fresh = await catalogApi.switchTemplate(catalog.id, nextId);
      onReplace(fresh);
    } catch (e) { apiError(e, "Couldn't switch template."); }
  };

  const patchFieldLocal = (id, patch) =>
    onLocal((c) => ({ ...c, fields: c.fields.map((f) => (f.id === id ? { ...f, ...patch } : f)) }));

  const toggleField = async (f, patch) => {
    patchFieldLocal(f.id, patch);   // optimistic — it's a toggle
    try {
      await catalogApi.patchField(catalog.id, f.id, patch);
    } catch (e) {
      patchFieldLocal(f.id, { filterable: f.filterable, showOnCard: f.showOnCard });
      apiError(e, "Couldn't update the field.");
    }
  };

  const deleteFieldGo = async (f) => {
    if (!(await confirm({
      title: `Remove the "${f.name}" field?`,
      message: "Item values for it will be hidden.",
      confirmLabel: "Remove field",
    }))) return;
    try {
      await catalogApi.deleteField(catalog.id, f.id);
      onLocal((c) => ({
        ...c,
        fields: c.fields.filter((x) => x.id !== f.id),
        slots: Object.fromEntries(
          Object.entries(c.slots).map(([k, v]) => [k, v === f.id ? null : v]),
        ),
      }));
    } catch (e) { apiError(e, "Couldn't delete the field."); }
  };

  const saveField = async (def) => {
    try {
      if (fieldModal?.field) {
        const updated = await catalogApi.patchField(catalog.id, fieldModal.field.id, def);
        onLocal((c) => ({ ...c, fields: c.fields.map((f) => (f.id === updated.id ? updated : f)) }));
        toast.success(`Field "${updated.name}" updated.`);
      } else {
        const created = await catalogApi.createField(catalog.id, def);
        onLocal((c) => ({ ...c, fields: [...c.fields, created] }));
        toast.success(`Field "${created.name}" added — it now appears in the item form${created.filterable ? " and as a qualifying question" : ""}.`);
      }
      setFieldModal(null);
    } catch (e) { apiError(e, "Couldn't save the field."); }
  };

  const changeSlot = async (slotId, fieldId) => {
    const next = { ...slots, [slotId]: fieldId };
    onLocal((c) => ({ ...c, slots: next }));   // optimistic
    try {
      await catalogApi.updateSlots(catalog.id, next);
    } catch (e) {
      onLocal((c) => ({ ...c, slots }));
      apiError(e, "Couldn't update the card layout.");
    }
  };

  const toggleItem = async (item, active) => {
    onLocal((c) => ({ ...c, items: c.items.map((i) => (i.id === item.id ? { ...i, active } : i)) }));
    try {
      await catalogApi.patchItem(catalog.id, item.id, { active });
    } catch (e) {
      onLocal((c) => ({ ...c, items: c.items.map((i) => (i.id === item.id ? { ...i, active: item.active } : i)) }));
      apiError(e, "Couldn't update the item.");
    }
  };

  const saveItem = async (values) => {
    try {
      if (drawer?.item) {
        const updated = await catalogApi.patchItem(catalog.id, drawer.item.id, { values });
        onLocal((c) => ({ ...c, items: c.items.map((i) => (i.id === updated.id ? updated : i)) }));
        toast.success("Item updated.");
      } else {
        const created = await catalogApi.createItem(catalog.id, {
          values, color: ITEM_PALETTE[items.length % ITEM_PALETTE.length],
        });
        onLocal((c) => ({ ...c, items: [...c.items, created] }));
        toast.success("Item added.");
      }
      setDrawer(null);
    } catch (e) { apiError(e, "Couldn't save the item."); }
  };

  const deleteItemGo = async () => {
    try {
      await catalogApi.deleteItem(catalog.id, deleting.id);
      onLocal((c) => ({ ...c, items: c.items.filter((i) => i.id !== deleting.id) }));
      setDeleting(null);
      toast.success("Item deleted.");
    } catch (e) { apiError(e, "Couldn't delete the item."); }
  };

  const bulkDeleteGo = async () => {
    const ids = bulkDeleting || [];
    if (!ids.length) { setBulkDeleting(null); return; }
    try {
      // One request; if the whole (unfiltered) catalog is selected, use the
      // cheaper all=true path.
      const all = ids.length === items.length;
      await catalogApi.bulkDeleteItems(catalog.id, all ? { all: true } : { ids });
      const gone = new Set(ids);
      onLocal((c) => ({ ...c, items: c.items.filter((i) => !gone.has(i.id)) }));
      setBulkDeleting(null);
      toast.success(`${ids.length} item${ids.length === 1 ? "" : "s"} deleted.`);
    } catch (e) { apiError(e, "Couldn't delete the items."); }
  };

  return (
    // Full-height column: back link + header + tabs stay pinned, the active
    // tab's body (flex:1 below) owns whatever scrolling it needs.
    <div style={{
      maxWidth: 1280, margin: "0 auto", padding: "18px 28px 0", width: "100%",
      height: "100%", display: "flex", flexDirection: "column", boxSizing: "border-box",
    }}>
      {/* Back to list */}
      <button
        type="button" onClick={onBack}
        style={{
          display: "inline-flex", alignItems: "center", gap: 5, marginBottom: 10,
          border: "none", background: "transparent", cursor: "pointer", padding: "4px 0",
          fontSize: 12.5, fontWeight: 700, color: "var(--ink-500)", fontFamily: "inherit",
        }}
      >
        <ArrowLeft size={14} /> All catalogs
      </button>

      {/* Header */}
      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 16, marginBottom: 18, flexWrap: "wrap" }}>
        <div style={{ display: "flex", alignItems: "flex-start", gap: 14 }}>
          <div style={{
            width: 46, height: 46, borderRadius: 13, background: "var(--accent-50)",
            display: "grid", placeItems: "center", flexShrink: 0, marginTop: 2,
          }}>
            <Package size={22} style={{ color: "var(--accent-600, var(--accent))" }} />
          </div>
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
              <h1 style={{ fontSize: 26, fontWeight: 700, color: "var(--ink-900)", margin: 0 }}>
                {catalog.name}
              </h1>
              <Chip>{`${tpl.label} template`}</Chip>
            </div>
            <p style={{
              fontSize: 13, color: "var(--ink-500)", margin: "5px 0 0",
              display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap",
            }}>
              <span><strong style={{ color: "var(--ink-800)" }}>{items.length}</strong> {tpl.itemNoun[items.length === 1 ? 0 : 1]}</span>
              <span>·</span>
              <span style={{ color: "var(--green, #16a34a)", fontWeight: 600 }}>{activeCount} active</span>
              <span>·</span>
              <span>{items.length - activeCount} hidden</span>
              <span style={{ display: "inline-flex", alignItems: "center", gap: 5, marginLeft: 6 }}>
                <Users size={13} />
                {catalog.usedBy > 0
                  ? `Used by ${catalog.usedBy} agent${catalog.usedBy === 1 ? "" : "s"}`
                  : "Not in use"}
              </span>
            </p>
          </div>
        </div>
        <div style={{ display: "flex", gap: 8, flexShrink: 0 }}>
          <button type="button" style={secondaryBtn} onClick={() => setAiOpen(true)}>
            <Sparkles size={14} /> AI import
          </button>
          <button type="button" style={secondaryBtn} onClick={() => setCsvOpen(true)}>
            <Upload size={14} /> CSV
          </button>
          <button type="button" style={primaryBtn} onClick={() => setDrawer({})}>
            <Plus size={15} /> Add item
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div style={{ marginBottom: 18 }}>
        <Seg options={TABS.map((t) => ({ value: t.id, label: t.label }))} value={tab} onChange={setTab} />
      </div>

      {/* Tab body — fills the remaining height. Items manages its own two-
          column scroll (list scrolls, preview pinned); the other tabs simply
          scroll vertically here. */}
      <div style={{
        flex: 1, minHeight: 0,
        overflowY: tab === "items" ? "hidden" : "auto",
        paddingBottom: tab === "items" ? 0 : 48,
      }}>
        {tab === "items" && (
          <ItemsTab
            tpl={tpl} fields={fields} items={items} slots={slots}
            onToggleActive={(id, v) => {
              const item = items.find((i) => i.id === id);
              if (item) toggleItem(item, v);
            }}
            onEdit={(item) => setDrawer({ item })}
            onDelete={(item) => setDeleting(item)}
            onBulkDelete={(ids) => setBulkDeleting(ids)}
            onAdd={() => setDrawer({})}
          />
        )}
        {tab === "fields" && (
          <FieldsTab
            templateId={catalog.templateId} onTemplateChange={switchTemplate}
            fields={fields}
            onFieldPatch={(id, patch) => {
              const f = fields.find((x) => x.id === id);
              if (f) toggleField(f, patch);
            }}
            onFieldDelete={deleteFieldGo}
            onFieldAdd={() => setFieldModal({})}
            onFieldEdit={(field) => setFieldModal({ field })}
          />
        )}
        {tab === "layout" && (
          <CardLayoutTab
            tpl={tpl} fields={fields} slots={slots}
            onSlotChange={changeSlot}
            sampleItem={items.find((i) => i.active) || items[0] || null}
          />
        )}
      </div>

      {drawer && (
        <ItemDrawer
          item={drawer.item || null} fields={fields}
          titleFieldId={slots.title || fields.find((f) => f.type === "text")?.id}
          sampleItem={items[0] || null}
          onSave={saveItem} onClose={() => setDrawer(null)}
        />
      )}
      {deleting && (
        <DeleteItemModal
          name={deleting.values[slots.title] || "This item"}
          onCancel={() => setDeleting(null)}
          onConfirm={deleteItemGo}
        />
      )}
      {bulkDeleting && bulkDeleting.length > 0 && (
        <DeleteItemModal
          name={`${bulkDeleting.length} selected item${bulkDeleting.length === 1 ? "" : "s"}`}
          onCancel={() => setBulkDeleting(null)}
          onConfirm={bulkDeleteGo}
        />
      )}
      {csvOpen && (
        <ImportCsvModal
          catalog={catalog}
          onDone={(fresh) => onReplace({ ...fresh, usedBy: catalog.usedBy })}
          onClose={() => setCsvOpen(false)}
        />
      )}
      {aiOpen && <AiImportModal onClose={() => setAiOpen(false)} />}
      {fieldModal && (
        <FieldModal
          field={fieldModal.field || null}
          onSave={saveField}
          onClose={() => setFieldModal(null)}
        />
      )}
    </div>
  );
}

function PageSkeleton() {
  const block = (h, w = "100%") => (
    <div style={{
      height: h, width: w, borderRadius: 12,
      background: "linear-gradient(90deg,var(--surface-sunk) 0%,var(--hairline) 50%,var(--surface-sunk) 100%)",
      backgroundSize: "200% 100%",
      animation: "cat-shimmer 1.4s ease-in-out infinite",
    }} />
  );
  return (
    <div style={{ maxWidth: 1280, margin: "0 auto", padding: "24px 28px" }}>
      <style>{`@keyframes cat-shimmer { 0% { background-position: 200% 0; } 100% { background-position: -200% 0; } }`}</style>
      <div style={{ marginBottom: 18 }}>{block(30, 260)}</div>
      <div style={{ display: "grid", gap: 14, gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))" }}>
        {[0, 1, 2].map((i) => <div key={i}>{block(120)}</div>)}
      </div>
    </div>
  );
}

export default function CatalogPage() {
  const [catalogs, setCatalogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedId, setSelectedId] = useState(null);   // null → list view
  const [newOpen, setNewOpen] = useState(false);
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const data = await catalogApi.listCatalogs();
        if (alive) setCatalogs(data);
      } catch (e) {
        if (alive) apiError(e, "Couldn't load your catalogs.");
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => { alive = false; };
  }, []);

  const selected = catalogs.find((c) => c.id === selectedId) || null;

  // onReplace: swap in a full server payload. onLocal: apply a local updater
  // (used after a mutation already confirmed by the API).
  const replaceCatalog = (fresh) =>
    setCatalogs((cs) => cs.map((c) => (c.id === fresh.id ? fresh : c)));
  const updateLocal = (fn) =>
    setCatalogs((cs) => cs.map((c) => (c.id === selectedId ? fn(c) : c)));

  const createCatalogGo = async (name, templateId) => {
    setCreating(true);
    try {
      const c = await catalogApi.createCatalog(name, templateId);
      setCatalogs((cs) => [...cs, c]);
      setNewOpen(false);
      setSelectedId(c.id);
      toast.success(`Catalog "${c.name}" created.`);
    } catch (e) {
      apiError(e, "Couldn't create the catalog.");
    } finally {
      setCreating(false);
    }
  };

  const deleteCatalogGo = async (c) => {
    const message = c.usedBy > 0
      ? `It's used by ${c.usedBy} agent${c.usedBy === 1 ? "" : "s"} — they will stop suggesting these items.`
      : "This can't be undone.";
    if (!(await confirm({
      title: `Delete "${c.name}"?`,
      message,
      confirmLabel: "Delete",
    }))) return;
    try {
      await catalogApi.deleteCatalog(c.id);
      setCatalogs((cs) => cs.filter((x) => x.id !== c.id));
      toast.success(`Catalog "${c.name}" deleted.`);
    } catch (e) {
      apiError(e, "Couldn't delete the catalog.");
    }
  };

  return (
    <div style={{
      // Detail view pins its header + preview rail and scrolls only the item
      // list internally, so the page itself must not scroll there. The list
      // view keeps normal page scrolling.
      height: "100%", overflowY: selected ? "hidden" : "auto", background: "var(--bg)",
      color: "var(--ink-800)", fontFamily: "var(--font-sans, system-ui, sans-serif)",
    }}>
      {loading ? (
        <PageSkeleton />
      ) : selected ? (
        <CatalogDetail
          catalog={selected}
          onReplace={replaceCatalog}
          onLocal={updateLocal}
          onBack={() => setSelectedId(null)}
        />
      ) : (
        <CatalogList
          catalogs={catalogs}
          onOpen={setSelectedId}
          onNew={() => setNewOpen(true)}
          onDelete={deleteCatalogGo}
        />
      )}
      {newOpen && (
        <NewCatalogModal
          busy={creating}
          onCreate={createCatalogGo}
          onClose={() => !creating && setNewOpen(false)}
        />
      )}
    </div>
  );
}
