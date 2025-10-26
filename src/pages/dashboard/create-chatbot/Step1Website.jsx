import React, { useState } from "react";
import { Globe, Check, AlertCircle } from "lucide-react";
import { useNavigate } from "react-router-dom";

export default function Step1Website() {
  const navigate = useNavigate();
  const [url, setUrl] = useState("");
  const [error, setError] = useState("");
  const [isValidUrl, setIsValidUrl] = useState(false);

  const validateUrl = (input) => {
    const pattern = /^(https?:\/\/)?([\da-z.-]+)\.([a-z.]{2,6})([/\w .-]*)*\/?$/;
    return pattern.test(input);
  };

  const handleChange = (e) => {
    const value = e.target.value;
    setUrl(value);
    setError("");

    if (value.trim()) {
      const valid = validateUrl(value);
      setIsValidUrl(valid);
      if (!valid) setError("Please enter a valid URL");
    } else {
      setIsValidUrl(false);
    }
  };

  const handleContinue = () => {
    if (!isValidUrl) {
      setError("Please enter a valid URL before continuing");
      return;
    }
    navigate("/create-chatbot/upload");
  };

  return (
    <div className="w-full max-w-3xl mx-auto">
      <div className="text-center mb-8">
        <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-indigo-100 mb-3">
          <Globe className="w-7 h-7 text-indigo-600" />
        </div>
        <h1 className="text-2xl font-semibold text-gray-900 mb-1">Website</h1>
        <p className="text-gray-600 max-w-md mx-auto text-sm">
          Enter your website link to let the chatbot scan and learn from it.
        </p>
      </div>

      <div className="mb-6">
        <div className="relative">
          <input
            type="text"
            placeholder="Enter your website URL"
            value={url}
            onChange={handleChange}
            className={`w-full px-5 py-4 rounded-xl border-2 transition-all text-gray-800 text-base ${
              error
                ? "border-red-300 focus:ring-4 focus:ring-red-100 focus:border-red-500"
                : isValidUrl
                ? "border-green-300 focus:ring-4 focus:ring-green-100 focus:border-green-500"
                : "border-gray-200 focus:ring-4 focus:ring-indigo-100 focus:border-indigo-500"
            }`}
          />
          {isValidUrl && (
            <div className="absolute right-4 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-green-500 flex items-center justify-center">
              <Check className="w-4 h-4 text-white" />
            </div>
          )}
          {error && (
            <AlertCircle className="absolute right-4 top-1/2 -translate-y-1/2 w-6 h-6 text-red-500" />
          )}
        </div>
        {error && (
          <p className="mt-2 text-sm text-red-600 flex items-center gap-1.5">
            <AlertCircle className="w-4 h-4" />
            {error}
          </p>
        )}
      </div>

      <div className="bg-gray-50 rounded-xl p-4 mb-8 border border-gray-100 text-center">
        <p className="text-xs text-gray-600 leading-relaxed">
          By submitting, you confirm you have the rights to share this content.
        </p>
      </div>

      <div className="flex justify-center">
        <button
          onClick={handleContinue}
          disabled={!isValidUrl}
          className={`px-10 py-3 rounded-xl font-medium transition-all ${
            isValidUrl
              ? "bg-indigo-600 text-white hover:bg-indigo-700 hover:scale-[1.02]"
              : "bg-gray-200 text-gray-400 cursor-not-allowed"
          }`}
        >
          Continue →
        </button>
      </div>
    </div>
  );
}
