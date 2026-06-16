// src/features/chatbots/_shared/forms/Field.jsx
//
// Wraps a single form control with a label, an optional hint (e.g. a char
// counter), and a validation error. Use it like:
//
//   <Field label="Display name" hint={`${name.length}/20`} error={errors.display_name}>
//     <Input value={name} onChange={...} />
//   </Field>

import React from "react";
import { AlertCircle } from "lucide-react";

export default function Field({
  label,
  hint,
  error,
  helper,
  children,
  required,
  style,
}) {
  return (
    <div style={style}>
      {(label || hint) && (
        <div style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          marginBottom: 6,
          gap: 8,
        }}>
          {label && (
            <label style={{ fontSize: 13, fontWeight: 600, color: "var(--ink-700)" }}>
              {label}
              {required && <span style={{ color: "var(--red, #DC2626)", marginLeft: 3 }}>*</span>}
            </label>
          )}
          <span style={{
            fontSize: 11,
            color: error ? "var(--red, #DC2626)" : "var(--ink-400)",
            whiteSpace: "nowrap",
          }}>
            {error || hint}
          </span>
        </div>
      )}
      {children}
      {helper && !error && (
        <p style={{
          margin: "6px 0 0", fontSize: 12, color: "var(--ink-500)",
          lineHeight: 1.5,
        }}>
          {helper}
        </p>
      )}
      {error && (
        <div style={{
          marginTop: 6, fontSize: 12, color: "var(--red, #DC2626)",
          display: "flex", alignItems: "center", gap: 5,
        }}>
          <AlertCircle size={12} /> {error}
        </div>
      )}
    </div>
  );
}
