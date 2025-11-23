// src/pages/dashboard/create-chatbot/step1/components/CrawlStatusCard.jsx

import React from "react";
import { Loader2, Globe } from "lucide-react";

export default function CrawlStatusCard({
  status = "pending",
  queuedMessage = "Your crawl job has been queued and will start shortly.",
}) {
  const isBusy = ["pending", "processing", "in_progress"].includes(status);

  return (
    <div className="w-full mt-4 animate-in fade-in duration-300">
      <div className={`rounded-lg p-4 ${isBusy ? "bg-blue-50 border-blue-100" : "bg-gray-50 border-gray-100"} border`}>
        <div className="flex items-start gap-3">
          <div className="flex-shrink-0">
            {isBusy ? (
              <Loader2 className="w-6 h-6 text-blue-600 animate-spin" />
            ) : (
              <Globe className="w-6 h-6 text-gray-600" />
            )}
          </div>

          <div className="flex-1">
            <h4 className={`text-sm font-medium ${isBusy ? "text-blue-900" : "text-gray-900"} mb-1`}>
              {isBusy ? "Preparing to crawl your website" : "Crawl status"}
            </h4>

            <p className={`text-xs leading-relaxed ${isBusy ? "text-blue-700" : "text-gray-700"}`}>
              {isBusy
                ? queuedMessage + " Once started, you'll see pages appearing below in real-time."
                : "Your crawl is idle. You can start or update a crawl by adding your website."}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
