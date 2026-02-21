// src/pages/dashboard/profile/sections/NotificationsSection.jsx
import React, { useState } from "react";
import kyloAPI from "../../../../api/axiosClient";
import ContentSection from "../components/ContentSection";
import ToggleRow from "../components/ToggleRow";

const NOTIFICATION_FIELDS = [
  {
    field: "notif_security_alerts",
    label: "Security Alerts",
    description: "Login attempts, password changes, and suspicious activity.",
    defaultValue: true,
  },
  {
    field: "notif_product_updates",
    label: "Product Updates",
    description: "New features, improvements, and release notes.",
    defaultValue: true,
  },
  {
    field: "notif_weekly_digest",
    label: "Weekly Digest",
    description: "A weekly summary of your chatbot performance.",
    defaultValue: true,
  },
  {
    field: "notif_marketing",
    label: "Marketing & Offers",
    description: "Tips, promotions, and news from Kylo.",
    defaultValue: false,
  },
];

export default function NotificationsSection({ user, updateUser }) {
  // Track which field is currently saving
  const [savingField, setSavingField] = useState(null);

  const handleToggle = async (field, value) => {
    setSavingField(field);
    try {
      await kyloAPI.patch("/users/me/notifications/", { [field]: value });
      updateUser({ [field]: value });
    } catch (err) {
      console.error(`Failed to update ${field}:`, err);
    } finally {
      setSavingField(null);
    }
  };

  return (
    <>
      <div className="mb-5">
        <h2 className="text-lg font-semibold text-gray-900">Notifications</h2>
        <p className="text-sm text-gray-400 mt-0.5">Choose what you hear from us and when</p>
      </div>

      <ContentSection
        title="Email Notifications"
        subtitle="Sent to your registered email address"
      >
        {NOTIFICATION_FIELDS.map(({ field, label, description, defaultValue }) => (
          <ToggleRow
            key={field}
            label={label}
            description={description}
            enabled={user?.[field] ?? defaultValue}
            onChange={(val) => handleToggle(field, val)}
            saving={savingField === field}
          />
        ))}
      </ContentSection>
    </>
  );
}