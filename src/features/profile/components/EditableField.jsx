// src/features/profile/components/EditableField.jsx
import React, { useState, useRef } from "react";
import { Check, X } from "lucide-react";

/**
 * Field row used inside ContentSection. Layout:
 *   [icon] [LABEL (caps) + value]                 [Edit / Add]
 *
 * `icon` is optional. When provided it renders in a 36px theme-aware tile
 * to the left of the label/value column (matching the new design).
 */
export default function EditableField({
  label, value, type = "text", placeholder, onSave, disabled = false,
  icon: Icon,
  trailing,                              // optional element rendered to the right (e.g. a Verified pill)
  hideEditAction = false,                // pin the row read-only even when an onSave exists
}) {
  const [editing, setEditing]   = useState(false);
  const [localVal, setLocalVal] = useState(value || "");
  const [saving, setSaving]     = useState(false);
  const [saved, setSaved]       = useState(false);
  const [error, setError]       = useState("");
  const inputRef = useRef(null);

  const startEdit = () => {
    if (disabled) return;
    setEditing(true);
    setError("");
    setTimeout(() => inputRef.current?.focus(), 50);
  };

  const cancel = () => {
    setLocalVal(value || "");
    setEditing(false);
    setError("");
  };

  const save = async () => {
    if (!localVal.trim()) {
      setError("This field cannot be empty.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      if (onSave) await onSave(localVal.trim());
      setSaved(true);
      setEditing(false);
      setTimeout(() => setSaved(false), 2500);
    } catch (err) {
      setError(err?.response?.data?.detail || "Failed to save. Try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex items-center gap-3 py-4 border-b border-[var(--hairline)] last:border-0">
      {Icon && (
        <span className="w-9 h-9 rounded-lg bg-[var(--surface-sunk)] border border-[var(--hairline)] flex items-center justify-center text-[var(--ink-500)] shrink-0">
          <Icon className="w-4 h-4" />
        </span>
      )}

      <div className="flex-1 min-w-0">
        <p className="text-[10.5px] font-semibold text-[var(--ink-400)] uppercase tracking-widest">
          {label}
        </p>
        {editing ? (
          <>
            <input
              ref={inputRef}
              type={type}
              value={localVal}
              onChange={(e) => setLocalVal(e.target.value)}
              placeholder={placeholder}
              disabled={saving}
              onKeyDown={(e) => {
                if (e.key === "Enter") save();
                if (e.key === "Escape") cancel();
              }}
              className="w-full mt-1 text-[14px] text-[var(--ink-900)] border-b-2 border-[var(--accent)] bg-transparent focus:outline-none py-0.5"
            />
            {error && (
              <p className="text-xs text-[var(--red)] mt-1">{error}</p>
            )}
          </>
        ) : (
          <p className="text-[14px] font-medium text-[var(--ink-900)] truncate mt-0.5">
            {value
              ? value
              : <span className="text-[var(--ink-400)] italic font-normal">{placeholder || "Not set"}</span>
            }
          </p>
        )}
      </div>

      {/* Right cluster: trailing badge + edit/save controls */}
      <div className="flex items-center gap-2 shrink-0">
        {!editing && trailing}
        {saved && !editing && (
          <span className="flex items-center gap-1 text-xs text-[var(--green)] font-semibold">
            <Check className="w-3.5 h-3.5" /> Saved
          </span>
        )}
        {editing ? (
          <>
            <button
              onClick={cancel}
              className="p-1.5 rounded-lg text-[var(--ink-400)] hover:bg-[var(--surface-sunk)] transition"
            >
              <X className="w-4 h-4" />
            </button>
            <button
              onClick={save}
              disabled={saving}
              className="px-4 py-1.5 bg-[var(--accent)] text-white text-xs font-semibold rounded-lg hover:opacity-90 transition disabled:opacity-50"
            >
              {saving ? "Saving..." : "Save"}
            </button>
          </>
        ) : (
          !disabled && !hideEditAction && onSave && (
            <button
              onClick={startEdit}
              className="text-xs font-semibold text-[var(--accent)] bg-[var(--accent-50)] hover:opacity-80 px-3 py-1.5 rounded-lg transition"
            >
              {value ? "Edit" : "Add"}
            </button>
          )
        )}
      </div>
    </div>
  );
}
