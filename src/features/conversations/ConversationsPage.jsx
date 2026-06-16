// src/features/conversations/ConversationsPage.jsx
//
// Entry point for /conversations. Gates on whether the account has any chatbots:
//   • no chatbots  → first-run empty state ("No conversations yet")
//   • ≥1 chatbot   → the full conversations inbox
//
// The inbox currently renders the designed mockup; swap its MOCK_CONVERSATIONS
// fixture for live conversationsService data when wiring for real.

import React, { useEffect, useState } from "react";
import { fetchChatbots } from "../../services/chatbotService";
import ConversationsInbox, { ConversationsEmpty } from "./ConversationsInbox";

export default function ConversationsPage() {
  const [hasBots, setHasBots] = useState(null); // null = loading

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await fetchChatbots();
        const list = Array.isArray(data) ? data : (data?.results || []);
        if (!cancelled) setHasBots(list.length > 0);
      } catch {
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

  return hasBots ? <ConversationsInbox /> : <ConversationsEmpty />;
}
