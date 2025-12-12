// src/pages/dashboard/create-chatbot/step1/components/WebsiteInput.jsx

import React from "react";
import { Check, AlertCircle, Loader2 } from "lucide-react";

export default function WebsiteInput({
  url,
  setUrl,
  onChange,
  isValidUrl,
  loading,
  error,
  disabled,
}) {
  // onChange is optional; also we provide setUrl fallback
  const handleChange = (e) => {
    onChange ? onChange(e) : setUrl(e.target.value);
  };

  return (
    <div className="relative w-full">
      {/* Input Container */}
      <div className="relative group">
        <input
          type="text"
          placeholder="Enter your website URL (e.g., example.com)"
          value={url}
          onChange={handleChange}
          disabled={disabled}
          className={`w-full px-4 sm:px-5 py-3 sm:py-3.5 pr-12 sm:pr-14 rounded-lg sm:rounded-xl border text-sm sm:text-base text-gray-800 transition-all duration-300 ${
            error
              ? "border-red-300 focus:border-red-500 focus:ring-red-100 bg-red-50/30"
              : isValidUrl
              ? "border-green-300 focus:border-green-500 focus:ring-green-100 bg-green-50/30"
              : "border-gray-200 focus:border-[#0D7FFF] focus:ring-blue-100 bg-white hover:border-gray-300"
          } focus:ring-4 outline-none shadow-sm hover:shadow-md focus:shadow-lg ${
            disabled ? "opacity-60 cursor-not-allowed" : ""
          }`}
        />

        {/* Status Icons */}
        <div className="absolute right-3 sm:right-4 top-1/2 -translate-y-1/2 flex items-center gap-2">
          {isValidUrl && !disabled && (
            <div className="bg-green-500 rounded-full p-1 animate-in zoom-in duration-300">
              <Check className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-white" />
            </div>
          )}
          {loading && <Loader2 className="text-[#0D7FFF] animate-spin w-4 h-4 sm:w-5 sm:h-5" />}
          {error && <AlertCircle className="text-red-500 w-4 h-4 sm:w-5 sm:h-5 animate-in zoom-in duration-300" />}
        </div>
      </div>

      {/* Error Message - Fixed Responsive Layout */}
      {error && (
        <div className="mt-3 animate-in slide-in-from-top-2 duration-300">
          <div className="bg-red-50 border border-red-100 rounded-lg p-3 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-red-500 flex-shrink-0 mt-0.5" />
            <p className="text-xs sm:text-sm text-red-600 leading-relaxed break-words flex-1 min-w-0">
              {error}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}