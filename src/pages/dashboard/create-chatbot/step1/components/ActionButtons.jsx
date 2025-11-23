// src/pages/dashboard/create-chatbot/step1/components/ActionButtons.jsx

import React from "react";
import { Loader2, Sparkles, ArrowRight } from "lucide-react";
import { useNavigate } from "react-router-dom";

export default function ActionButtons({
  websiteData,
  isAnyActionDisabled,
  isSubmitting,
  isCrawling,
  canTrain,
  isTraining,
  trainingProgress,
  onTrain,
  onSubmit,
  onNext,
}) {
  const navigate = useNavigate();

  return (
    <div className={`w-full sm:w-auto flex flex-col-reverse sm:flex-row gap-3 mt-6 sm:mt-8`}>
      <button
        onClick={() => navigate("/chatbots")}
        disabled={isAnyActionDisabled}
        className="w-full sm:w-auto px-6 sm:px-8 py-2.5 sm:py-3 text-sm sm:text-base rounded-lg sm:rounded-xl bg-gray-100 text-gray-700 hover:bg-gray-200 active:bg-gray-300 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed font-medium shadow-sm hover:shadow"
      >
        Back
      </button>

      {canTrain ? (
        <button
          onClick={onTrain}
          disabled={isTraining}
          className={`w-full sm:w-auto px-6 sm:px-8 py-2.5 sm:py-3 text-sm sm:text-base rounded-lg sm:rounded-xl font-medium flex items-center justify-center gap-2 transition-all duration-200 shadow-md ${
            isTraining ? "bg-emerald-600/70 text-white cursor-wait" : "bg-gradient-to-r from-emerald-600 to-emerald-700 text-white"
          }`}
        >
          {isTraining ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span className="hidden sm:inline">Training... {Math.round(trainingProgress)}%</span>
            </>
          ) : (
            <>
              <Sparkles className="w-4 h-4" />
              <span className="hidden sm:inline">Train Model</span>
            </>
          )}
        </button>
      ) : !websiteData && (
        <button
          onClick={onSubmit}
          disabled={isSubmitting || isCrawling}
          className={`w-full sm:w-auto px-6 sm:px-8 py-2.5 sm:py-3 text-sm sm:text-base rounded-lg sm:rounded-xl font-medium ${
            !isSubmitting ? "bg-indigo-600 text-white" : "bg-gray-200 text-gray-400 cursor-not-allowed"
          }`}
        >
          {isSubmitting ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span className="hidden sm:inline">Starting...</span>
            </>
          ) : (
            <>
              <span className="hidden sm:inline">Add Website</span>
              <span className="ml-1">→</span>
            </>
          )}
        </button>
      )}

      <button
        onClick={onNext}
        disabled={isAnyActionDisabled}
        className="w-full sm:w-auto px-6 sm:px-8 py-2.5 sm:py-3 text-sm sm:text-base rounded-lg sm:rounded-xl bg-white border-2 border-indigo-600 text-indigo-600 hover:bg-indigo-50 active:bg-indigo-100 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed font-medium shadow-sm hover:shadow flex items-center justify-center gap-2"
      >
        <span>{websiteData ? "Next" : "Skip"}</span>
        <ArrowRight className="w-4 h-4" />
      </button>
    </div>
  );
}
