// src/pages/dashboard/profile/components/EditableField.jsx
import React, { useState, useRef } from "react";
import { Check, X } from "lucide-react";

export default function EditableField({ label, value, type = "text", placeholder, onSave, disabled = false }) {
  const [editing, setEditing] = useState(false);
  const [localVal, setLocalVal] = useState(value || "");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");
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
    <div className="flex items-start justify-between py-4 border-b border-gray-50 last:border-0">
      <div className="flex-1 min-w-0 mr-4">
        <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-widest mb-1">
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
              className="w-full text-sm text-gray-900 border-b-2 border-[#0D7FFF] bg-transparent focus:outline-none py-0.5"
            />
            {error && (
              <p className="text-xs text-red-500 mt-1">{error}</p>
            )}
          </>
        ) : (
          <p className="text-sm font-medium text-gray-900 truncate">
            {value
              ? value
              : <span className="text-gray-300 italic font-normal">Not set</span>
            }
          </p>
        )}
      </div>

      <div className="flex items-center gap-2 flex-shrink-0 mt-1">
        {saved && !editing && (
          <span className="flex items-center gap-1 text-xs text-emerald-600 font-semibold">
            <Check className="w-3.5 h-3.5" /> Saved
          </span>
        )}
        {editing ? (
          <>
            <button
              onClick={cancel}
              className="p-1.5 rounded-lg text-gray-400 hover:bg-gray-100 transition"
            >
              <X className="w-4 h-4" />
            </button>
            <button
              onClick={save}
              disabled={saving}
              className="px-4 py-1.5 bg-[#0D7FFF] text-white text-xs font-semibold rounded-lg hover:bg-blue-600 transition disabled:opacity-50"
            >
              {saving ? "Saving..." : "Save"}
            </button>
          </>
        ) : (
          !disabled && (
            <button
              onClick={startEdit}
              className="text-xs font-semibold text-[#0D7FFF] bg-blue-50 hover:bg-blue-100 px-3 py-1.5 rounded-lg transition"
            >
              {value ? "Edit" : "Add"}
            </button>
          )
        )}
      </div>
    </div>
  );
}