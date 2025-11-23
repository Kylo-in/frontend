// src/pages/dashboard/create-chatbot/step1/components/AlreadyTrainedCard.jsx
import React from "react";
import { CheckCircle2 } from "lucide-react";

export default function AlreadyTrainedCard({ embeddedPagesCount = 0 }) {
  return (
    <div className="w-full mt-4 animate-in fade-in duration-300">
      <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-4">
        <div className="flex items-start gap-3">
          <div className="flex-shrink-0">
            <CheckCircle2 className="w-6 h-6 text-emerald-600" />
          </div>

          <div className="flex-1">
            <h4 className="text-sm font-medium text-emerald-900 mb-1">
              Model Already Trained
            </h4>

            <p className="text-xs text-emerald-700 leading-relaxed">
              Your chatbot has been trained on{" "}
              <span className="font-semibold text-emerald-800">
                {embeddedPagesCount}
              </span>{" "}
              pages. The embeddings are ready and your chatbot can answer questions.
              Proceed to the next step to configure your chatbot.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
