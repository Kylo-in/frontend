// src/pages/dashboard/create-chatbot/step1/components/TrainingProgress.jsx

import React from "react";
import { Loader2, Sparkles } from "lucide-react";

export default function TrainingProgress({ progress = 0, message = "", pagesCount = 0 }) {
  return (
    <div className="w-full mt-4 animate-in fade-in duration-300">
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-emerald-600 animate-pulse" />
          <span className="text-sm font-medium text-gray-700">{message || "Training in progress..."}</span>
        </div>
        <span className="text-sm font-semibold text-emerald-600">{Math.round(progress)}%</span>
      </div>
      <div className="w-full bg-gray-200 rounded-full h-2.5 overflow-hidden">
        <div
          className="bg-gradient-to-r from-emerald-500 to-emerald-600 h-2.5 rounded-full transition-all duration-500 ease-out relative overflow-hidden"
          style={{ width: `${progress}%` }}
        >
          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/30 to-transparent animate-shimmer" />
        </div>
      </div>
      <p className="text-xs text-gray-500 mt-2 flex items-center gap-1">
        <Loader2 className="w-3 h-3 animate-spin" />
        Processing {pagesCount} pages — this may take a few minutes
      </p>
    </div>
  );
}
