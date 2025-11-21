// ==========================================================
// File: src/pages/chatbot/CrawlingProgress.jsx (NEW)
// ==========================================================
import React, { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Globe, CheckCircle, XCircle, Loader2, FileText } from "lucide-react";
import { getKnowledgeSourceProgress, getCrawledPages } from "../../../api/chatbotAPI";

export default function CrawlingProgress() {
  const { chatbotId, sourceId } = useParams();
  const navigate = useNavigate();

  const [progress, setProgress] = useState(null);
  const [pages, setPages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Poll progress every 2 seconds
  useEffect(() => {
    const fetchProgress = async () => {
      try {
        const data = await getKnowledgeSourceProgress(sourceId);
        setProgress(data);

        // If crawling is complete, stop polling
        if (data.is_indexed && !data.is_processing) {
          clearInterval(intervalId);
        }
      } catch (err) {
        console.error("❌ Failed to fetch progress:", err);
        setError("Failed to load crawling progress");
      } finally {
        setLoading(false);
      }
    };

    const fetchPages = async () => {
      try {
        const data = await getCrawledPages(sourceId);
        setPages(data);
      } catch (err) {
        console.error("❌ Failed to fetch crawled pages:", err);
      }
    };

    fetchProgress();
    fetchPages();

    const intervalId = setInterval(() => {
      fetchProgress();
      fetchPages();
    }, 2000);

    return () => clearInterval(intervalId);
  }, [sourceId]);

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-indigo-600" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center h-screen">
        <XCircle className="w-12 h-12 text-red-500 mb-3" />
        <p className="text-red-600 mb-4">{error}</p>
        <button
          onClick={() => navigate(`/chatbots/${chatbotId}`)}
          className="px-6 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700"
        >
          Back to Chatbot
        </button>
      </div>
    );
  }

  const isComplete = progress?.is_indexed && !progress?.is_processing;

  return (
    <div className="w-full max-w-5xl mx-auto p-6">
      {/* Header */}
      <div className="text-center mb-8">
        <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-indigo-100 mb-3">
          <Globe className="w-7 h-7 text-indigo-600" />
        </div>
        <h1 className="text-2xl font-semibold text-gray-900 mb-1">
          {isComplete ? "Crawling Complete!" : "Crawling Website..."}
        </h1>
        <p className="text-gray-600 text-sm">{progress?.title || "Processing your website"}</p>
      </div>

      {/* Progress Bar */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 mb-6">
        <div className="flex items-center justify-between mb-3">
          <span className="text-sm font-medium text-gray-700">Progress</span>
          <span className="text-sm font-semibold text-indigo-600">
            {progress?.progress_percentage || 0}%
          </span>
        </div>
        <div className="w-full h-3 bg-gray-200 rounded-full overflow-hidden">
          <div
            className={`h-full transition-all duration-500 ${
              isComplete
                ? "bg-gradient-to-r from-green-500 to-emerald-500"
                : "bg-gradient-to-r from-indigo-500 to-blue-500"
            }`}
            style={{ width: `${progress?.progress_percentage || 0}%` }}
          />
        </div>
        <p className="text-xs text-gray-500 mt-2">
          {isComplete ? "All pages crawled successfully" : "Discovering and crawling pages..."}
        </p>
      </div>

      {/* Crawled Pages List */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
          <FileText className="w-5 h-5 text-indigo-600" />
          Crawled Pages ({pages.length})
        </h2>

        {pages.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            <Loader2 className="w-6 h-6 animate-spin mx-auto mb-2" />
            <p className="text-sm">Discovering pages...</p>
          </div>
        ) : (
          <div className="space-y-3 max-h-96 overflow-y-auto">
            {pages.map((page) => (
              <div
                key={page.id}
                className="flex items-start gap-3 p-3 rounded-lg border border-gray-100 hover:bg-gray-50 transition"
              >
                <CheckCircle className="w-5 h-5 text-green-500 flex-shrink-0 mt-0.5" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-900 truncate">
                    {page.title || "Untitled Page"}
                  </p>
                  <p className="text-xs text-gray-500 truncate">{page.url}</p>
                  <p className="text-xs text-gray-400 mt-1">
                    {page.word_count} words • Depth {page.depth}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Action Buttons */}
      <div className="flex justify-center gap-4 mt-8">
        {isComplete ? (
          <>
            <button
              onClick={() => navigate("/chatbots")}
              className="px-8 py-3 bg-gray-200 text-gray-700 rounded-xl font-medium hover:bg-gray-300 transition"
            >
              Back to Chatbots
            </button>
            <button
              onClick={() => navigate(`/chatbots/${chatbotId}`)}
              className="px-8 py-3 bg-gradient-to-r from-indigo-600 to-blue-600 text-white rounded-xl font-medium hover:from-indigo-700 hover:to-blue-700 transition"
            >
              Go to Chatbot →
            </button>
          </>
        ) : (
          <button
            disabled
            className="px-8 py-3 bg-gray-200 text-gray-400 rounded-xl font-medium cursor-not-allowed"
          >
            Please wait...
          </button>
        )}
      </div>
    </div>
  );
}