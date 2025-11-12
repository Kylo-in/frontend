// ==========================================================
// File: src/routes/ChatbotExistsRoute.jsx
// ==========================================================
import React, { useEffect, useState } from "react";
import { useParams, Navigate, Outlet } from "react-router-dom";
import { getChatbotById } from "../api/chatbotAPI";
import { Loader2 } from "lucide-react";

export default function ChatbotExistsRoute() {
  const { chatbotId } = useParams();
  const [loading, setLoading] = useState(true);
  const [exists, setExists] = useState(null);

  useEffect(() => {
    async function checkChatbot() {
      try {
        await getChatbotById(chatbotId); // ✅ Simple endpoint that returns 200 if chatbot exists
        setExists(true);
      } catch (err) {
        if (err.response?.status === 404) setExists(false);
        else console.error("Error verifying chatbot existence:", err);
      } finally {
        setLoading(false);
      }
    }

    if (chatbotId) checkChatbot();
  }, [chatbotId]);

  if (loading)
    return (
      <div className="flex h-screen items-center justify-center text-gray-500">
        <Loader2 className="w-6 h-6 mr-2 animate-spin" /> Loading chatbot...
      </div>
    );

  if (!exists)
    return (
      <div className="flex flex-col items-center justify-center h-screen text-center">
        <h1 className="text-2xl font-semibold text-gray-800 mb-2">404 - Not Found</h1>
        <p className="text-gray-600 mb-6">
          This chatbot does not exist or has been deleted.
        </p>
        <a
          href="/chatbots"
          className="px-6 py-3 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 transition"
        >
          Back to Dashboard
        </a>
      </div>
    );

  return <Outlet />;
}
