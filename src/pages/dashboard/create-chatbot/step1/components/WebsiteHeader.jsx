// src/pages/dashboard/create-chatbot/step1/components/WebsiteHeader.jsx

import React from "react";
import { Globe } from "lucide-react";

export default function WebsiteHeader({ isConfigured }) {
  return (
    <div
      className={`w-full transition-all duration-500 ease-out ${
        isConfigured
          ? "flex flex-col sm:flex-row items-start sm:items-center gap-3 mb-6"
          : "flex flex-col items-center text-center mb-8"
      }`}
    >
      <div
        className={`bg-gradient-to-br from-indigo-100 to-indigo-50 flex items-center justify-center rounded-xl shadow-sm transition-all duration-500 ease-out ${
          isConfigured
            ? "w-10 h-10 sm:w-12 sm:h-12"
            : "w-16 h-16 sm:w-20 sm:h-20 mb-4"
        }`}
      >
        <Globe
          className={`text-indigo-600 transition-all duration-500 ease-out ${
            isConfigured ? "w-5 h-5 sm:w-6 sm:h-6" : "w-8 h-8 sm:w-10 sm:h-10"
          }`}
        />
      </div>

      <div className={`${isConfigured ? "flex-1" : ""}`}>
        {!isConfigured && (
          <h2 className="text-xl sm:text-2xl font-semibold text-gray-900 tracking-tight mb-3">
            Manage Chatbot Website
          </h2>
        )}

        <p
          className={`text-gray-600 text-sm sm:text-base leading-relaxed ${
            isConfigured
              ? "font-medium text-gray-700"
              : "max-w-sm mx-auto"
          }`}
        >
          {isConfigured
            ? "Website connected — manage and update below."
            : "Add your website to let your chatbot learn from your content."}
        </p>
      </div>
    </div>
  );
}