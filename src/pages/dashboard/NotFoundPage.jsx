// src/pages/NotFoundPage.jsx
import React from "react";
import { useNavigate } from "react-router-dom";

export default function NotFoundPage({ message = "The page you're looking for doesn't exist." }) {
  const navigate = useNavigate();

  return (
    <div className="flex flex-col items-center justify-center h-screen text-center">
      <h1 className="text-4xl font-bold text-gray-800 mb-4">404 - Not Found</h1>
      <p className="text-gray-600 mb-8">{message}</p>
      <button
        onClick={() => navigate("/chatbots")}
        className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
      >
        Back to Dashboard
      </button>
    </div>
  );
}
