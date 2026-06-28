// src/features/profile/sections/NotificationsSection.jsx
import React, { useState } from "react";
import kyloAPI from "@/services/apiClient";
import { toast } from "@/lib/toast";
import ContentSection from "../components/ContentSection";
import ToggleRow from "../components/ToggleRow";

// Notifications are grouped into three cards in the new design.
// All toggles map 1:1 to boolean fields on the user model and persist via
// PATCH /users/me/notifications/. The labels here describe what each field
// means in user-facing terms while keeping the existing field names so the
// PATCH stays compatible with the API.
//
// The `localOnly` escape hatch below (localStorage-backed) is kept for any
// FUTURE toggle that ships in the UI before its backend field exists — no
// row uses it today.

const GROUPS = [
  {
    title:    "Conversations",
    subtitle: "Stay on top of customers who need a human.",
    rows: [
      {
        field:        "notif_security_alerts",
        label:        "Human handoff requested",
        description:  "When an agent escalates a conversation to you.",
        defaultValue: true,
      },
      {
        field:        "notif_weekly_digest",
        label:        "Knowledge gaps",
        description:  "Weekly digest of questions your agents could not answer.",
        defaultValue: true,
      },
    ],
  },
  {
    title: "Reports & product",
    rows: [
      {
        field:        "notif_marketing",
        label:        "Weekly performance summary",
        description:  "Conversations, resolution rate and savings every Monday.",
        defaultValue: true,
      },
      {
        field:        "notif_product_updates",
        label:        "Product updates",
        description:  "New features and improvements from the Kylo team.",
        defaultValue: false,
      },
    ],
  },
  {
    title: "Billing",
    rows: [
      {
        field:        "notif_billing_alerts",
        label:        "Invoices & payment alerts",
        description:  "GST invoices, renewals and failed payments.",
        defaultValue: true,
      },
    ],
  },
];

const LOCAL_STORAGE_PREFIX = "kylo.notif.";

export default function NotificationsSection({ user, updateUser }) {
  const [savingField, setSavingField] = useState(null);

  // Local-state for fields not yet on the backend.
  const [localPrefs, setLocalPrefs] = useState(() => {
    if (typeof window === "undefined") return {};
    const out = {};
    GROUPS.forEach((g) => g.rows.forEach((r) => {
      if (!r.localOnly) return;
      try {
        const raw = localStorage.getItem(LOCAL_STORAGE_PREFIX + r.field);
        if (raw === "true" || raw === "false") out[r.field] = raw === "true";
      } catch { /* ignore */ }
    }));
    return out;
  });

  const handleToggle = async (row, value) => {
    if (row.localOnly) {
      setLocalPrefs((prev) => ({ ...prev, [row.field]: value }));
      try { localStorage.setItem(LOCAL_STORAGE_PREFIX + row.field, String(value)); } catch { /* ignore */ }
      return;
    }
    setSavingField(row.field);
    try {
      await kyloAPI.patch("/users/me/notifications/", { [row.field]: value });
      updateUser({ [row.field]: value });
    } catch (err) {
      console.error(`Failed to update ${row.field}:`, err);
      toast.error("Could not save preference. Please try again.");
    } finally {
      setSavingField(null);
    }
  };

  const valueFor = (row) => {
    if (row.localOnly) return localPrefs[row.field] ?? row.defaultValue;
    return user?.[row.field] ?? row.defaultValue;
  };

  return (
    <>
      {GROUPS.map((group) => (
        <ContentSection
          key={group.title}
          title={group.title}
          subtitle={group.subtitle}
        >
          {group.rows.map((row) => (
            <ToggleRow
              key={row.field}
              label={row.label}
              description={row.description}
              enabled={valueFor(row)}
              onChange={(val) => handleToggle(row, val)}
              saving={savingField === row.field}
            />
          ))}
        </ContentSection>
      ))}
    </>
  );
}
