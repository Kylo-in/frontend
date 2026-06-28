// src/features/leads/LeadsPage.jsx
//
// Entry point for /leads. Gates on whether the account has any chatbots:
//   • no chatbots  → first-run empty state ("No leads yet")
//   • ≥1 chatbot   → the full leads table
//
// The dashboard currently renders the designed mockup; swap its MOCK_LEADS /
// MOCK_STATS fixtures for live leadsService data when the backend is ready.

import React, { useEffect, useState } from "react";
import { fetchChatbots } from "../../services/chatbotService";
import LeadsDashboard, { LeadsEmpty } from "./LeadsDashboard";

export default function LeadsPage() {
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

  return hasBots ? <LeadsDashboard /> : <LeadsEmpty />;
}
