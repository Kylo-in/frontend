// src/pages/dashboard/create-chatbot/Step3Customize.jsx

import React from "react";
import { Sliders } from "lucide-react";
import { useNavigate } from "react-router-dom";

export default function Step3Customize() {
  const navigate = useNavigate();

  const handleFinish = () => {
    // Later this can redirect to chatbot dashboard or settings page
    navigate("/chatbots");
  };

  return (
    <div className="w-full max-w-3xl mx-auto text-center">
      <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-indigo-100 mb-3">
        <Sliders className="w-7 h-7 text-indigo-600" />
      </div>
      <h1 className="text-2xl font-semibold text-gray-900 mb-1">
        Customize Chatbot
      </h1>
      <p className="text-gray-600 max-w-md mx-auto text-sm mb-8">
        Configure your chatbot’s tone, personality, colors, and behavior before
        deploying it.
      </p>

      <div className="bg-gray-50 rounded-xl p-8 border border-gray-100 mb-8">
        <p className="text-gray-500 text-sm">
          🔧 Chatbot customization UI coming soon...
        </p>
      </div>

      <div className="flex justify-center gap-4">
        <button
          onClick={() => navigate("/create-chatbot/upload")}
          className="px-8 py-3 rounded-xl border-2 border-gray-300 text-gray-700 font-medium hover:bg-gray-50 hover:border-gray-400 transition-all"
        >
          Back
        </button>
        <button
          onClick={handleFinish}
          className="px-10 py-3 rounded-xl font-medium bg-indigo-600 text-white hover:bg-indigo-700 hover:scale-[1.02] transition-all"
        >
          Finish ✅
        </button>
      </div>
    </div>
  );
}
