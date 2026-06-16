// src/features/analytics/AnalyticsPage.jsx
//
// Entry point for /analytics. Gates on whether the account has any chatbots:
//   • no chatbots  → first-run empty state ("No analytics yet")
//   • ≥1 chatbot   → the full analytics dashboard
//
// The dashboard currently renders the designed mockup; swap its MOCK_* fixtures
// for live analyticsService data when the backend endpoints are ready.

import React, { useEffect, useState } from "react";
import { fetchChatbots } from "../../services/chatbotService";
import AnalyticsDashboard, { AnalyticsEmpty } from "./AnalyticsDashboard";

export default function AnalyticsPage() {
  const [hasBots, setHasBots] = useState(null); // null = loading

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await fetchChatbots();
        const list = Array.isArray(data) ? data : (data?.results || []);
        if (!cancelled) setHasBots(list.length > 0);
      } catch {
        // On failure, fall back to the empty state rather than a broken page.
        if (!cancelled) setHasBots(false);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  if (hasBots === null) {
    return (
      <div style={{ height: "100%", display: "grid", placeItems: "center", color: "var(--ink-400)", fontSize: 13, background: "var(--bg)" }}>
        Loading…
      </div>
    );
  }

  return hasBots ? <AnalyticsDashboard /> : <AnalyticsEmpty />;
}
