
// ==========================================================
// File: src/pages/dashboard/index.jsx (UPDATED)
// ==========================================================
import React, { useState, useEffect } from "react";
import {
  Plus,
  BarChart3,
  Zap,
  Crown,
  X,
  ExternalLink,
  Play,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { fetchChatbots, createChatbot } from "../../api/chatbotAPI";
import { useAuth } from "../../context/AuthContext";

export default function Chatbots() {
  const navigate = useNavigate();
  const { user } = useAuth();

  const [chatbots, setChatbots] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);
  const [isCreating, setIsCreating] = useState(false);

  // ----------------------------
  // 🧩 Fetch chatbots from backend
  // ----------------------------
  useEffect(() => {
    const loadChatbots = async () => {
      try {
        const data = await fetchChatbots();
        setChatbots(data);
      } catch (err) {
        console.error("❌ Failed to fetch chatbots:", err);
        setError("Failed to load chatbots. Please try again later.");
      } finally {
        setLoading(false);
      }
    };

    loadChatbots();
  }, []);

  // ----------------------------
  // 💎 Plan Logic (based on backend beta limit = 20)
  // ----------------------------
  const userPlan = {
    name: "Free",
    chatbotsUsed: chatbots.length,
    chatbotsLimit: 20,
  };

  const chatbotsRemaining = userPlan.chatbotsLimit - userPlan.chatbotsUsed;
  const canCreateChatbot = chatbotsRemaining > 0;

  // ----------------------------
  // 🚀 Create Chatbot (then redirect to add website)
  // ----------------------------
  const handleCreateChatbot = async () => {
    if (!canCreateChatbot) {
      setShowUpgradeModal(true);
      return;
    }

    setIsCreating(true);
    try {
      const newChatbot = await createChatbot({
        name: `Chatbot ${chatbots.length + 1}`,
        description: "New chatbot",
        system_prompt: "You are a helpful AI assistant. Answer questions based on the provided context.",
        temperature: 0.7,
        model: "gpt-3.5-turbo",
      });

      console.log("✅ Chatbot created:", newChatbot);

      // ✅ Redirect to website setup step
      navigate(`/chatbots/${newChatbot.id}/website`);
    } catch (err) {
      console.error("❌ Failed to create chatbot:", err);
      setError(err.response?.data?.detail || "Failed to create chatbot");
    } finally {
      setIsCreating(false);
    }
  };

  // ----------------------------
  // 🌀 Loading & Error States
  // ----------------------------
  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center text-gray-600">
        <div className="text-center">
          <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-indigo-600 border-r-transparent mb-3"></div>
          <p>Loading your chatbots...</p>
        </div>
      </div>
    );
  }

  // ----------------------------
  // 💻 UI Rendering
  // ----------------------------
  return (
    <div className="w-full max-w-7xl mx-auto">
      {/* === Page Header === */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-6">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">Chatbots</h1>
          <p className="text-sm text-gray-500 mt-1">
            Manage and monitor your AI assistants
          </p>
        </div>
        <div className="relative mt-3 sm:mt-0">
          <input
            type="text"
            placeholder="Search your chatbots..."
            className="w-full sm:w-80 px-4 py-2.5 bg-white border border-gray-200 rounded-xl text-sm text-gray-700 placeholder:text-gray-400 focus:ring-2 focus:ring-indigo-500 focus:outline-none transition-all"
          />
        </div>
      </div>

      {/* === Error Message === */}
      {error && (
        <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-xl text-red-700 text-sm">
          {error}
        </div>
      )}

      {/* === Plan Banner === */}
      <div
        className={`mb-6 rounded-2xl p-4 border-2 ${
          chatbotsRemaining === 0
            ? "bg-gradient-to-r from-red-50 to-orange-50 border-red-200"
            : chatbotsRemaining <= 3
            ? "bg-gradient-to-r from-yellow-50 to-orange-50 border-yellow-200"
            : "bg-gradient-to-r from-indigo-50 to-blue-50 border-indigo-200"
        }`}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div
              className={`w-10 h-10 rounded-full flex items-center justify-center ${
                chatbotsRemaining === 0 ? "bg-red-100" : "bg-indigo-100"
              }`}
            >
              <Crown
                className={`w-5 h-5 ${
                  chatbotsRemaining === 0 ? "text-red-600" : "text-indigo-600"
                }`}
              />
            </div>
            <div>
              <p className="text-sm font-semibold text-gray-900">
                {userPlan.name} Plan • {chatbotsRemaining} chatbot
                {chatbotsRemaining !== 1 ? "s" : ""} remaining
              </p>
              <p className="text-xs text-gray-600 mt-0.5">
                {userPlan.chatbotsUsed} of {userPlan.chatbotsLimit} chatbots used
              </p>
            </div>
          </div>

          <div className="hidden sm:flex items-center gap-4">
            <div className="w-48 h-2 bg-white rounded-full overflow-hidden">
              <div
                className={`h-full transition-all duration-500 ${
                  chatbotsRemaining === 0
                    ? "bg-gradient-to-r from-red-500 to-orange-500"
                    : "bg-gradient-to-r from-indigo-500 to-blue-500"
                }`}
                style={{
                  width: `${
                    (userPlan.chatbotsUsed / userPlan.chatbotsLimit) * 100
                  }%`,
                }}
              />
            </div>
            <button
              onClick={() => setShowUpgradeModal(true)}
              className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-indigo-600 to-blue-600 text-white text-sm font-medium rounded-lg hover:from-indigo-700 hover:to-blue-700 transition-all shadow-md hover:shadow-lg"
            >
              <Zap className="w-4 h-4" />
              Upgrade
            </button>
          </div>
        </div>
      </div>

      {/* === Chatbots Grid === */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 mb-10">
        {/* Create Chatbot Card */}
        <div
          onClick={handleCreateChatbot}
          className={`cursor-pointer flex flex-col items-center justify-center border-2 border-dashed rounded-2xl h-[280px] transition-all duration-300 group ${
            canCreateChatbot && !isCreating
              ? "border-indigo-300 hover:border-indigo-500 bg-gradient-to-br from-indigo-50/50 to-white hover:from-indigo-50 hover:to-white"
              : "border-gray-300 bg-gray-50 opacity-60 cursor-not-allowed"
          }`}
        >
          <div className="flex flex-col items-center justify-center space-y-3">
            <div
              className={`w-14 h-14 rounded-full flex items-center justify-center transition-all duration-300 shadow-lg ${
                canCreateChatbot && !isCreating
                  ? "bg-gradient-to-br from-indigo-500 to-indigo-600 group-hover:from-indigo-600 group-hover:to-indigo-700 shadow-indigo-500/30 group-hover:shadow-xl group-hover:shadow-indigo-500/40 group-hover:scale-110"
                  : "bg-gray-400 shadow-gray-400/20"
              }`}
            >
              {isCreating ? (
                <div className="w-7 h-7 border-4 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <Plus className="w-7 h-7 text-white" />
              )}
            </div>
            <div className="text-center px-4">
              <p
                className={`text-sm font-semibold transition-colors duration-300 ${
                  canCreateChatbot && !isCreating
                    ? "text-gray-900 group-hover:text-indigo-600"
                    : "text-gray-500"
                }`}
              >
                {isCreating
                  ? "Creating Chatbot..."
                  : canCreateChatbot
                  ? "Create New Chatbot"
                  : "Upgrade to Create More"}
              </p>
              <p className="text-xs text-gray-500 mt-1">
                {canCreateChatbot
                  ? `${chatbotsRemaining} slot${
                      chatbotsRemaining !== 1 ? "s" : ""
                    } available`
                  : "Limit reached"}
              </p>
            </div>
          </div>
        </div>

        {/* Existing Chatbots */}
        {chatbots.map((bot) => (
          <div
            key={bot.id}
            className="relative bg-white rounded-2xl shadow-sm border border-gray-100 p-5 hover:shadow-lg hover:border-indigo-200 transition-all duration-300 group cursor-pointer h-[280px] flex flex-col"
            onClick={() => navigate(`/chatbots/${bot.id}`)}
          >
            <div className="mb-4">
              <div className="flex items-start justify-between mb-1">
                <h3 className="text-base font-semibold text-gray-900 group-hover:text-indigo-600 transition-colors">
                  {bot.name}
                </h3>
                <span className="flex items-center gap-1 text-xs font-semibold px-2 py-1 rounded-full bg-green-100 text-green-700">
                  Active
                </span>
              </div>
              <p className="text-xs text-gray-500 line-clamp-2">
                {bot.description || "No description"}
              </p>
            </div>

            <div className="h-24 flex items-end gap-1 mb-4 bg-gradient-to-t from-indigo-50/50 to-transparent rounded-lg p-2">
              <div className="w-full bg-gradient-to-t from-indigo-400 to-indigo-500 rounded-t-md h-20"></div>
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-gray-100 mt-auto">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-indigo-100 flex items-center justify-center">
                  <BarChart3 className="w-4 h-4 text-indigo-600" />
                </div>
                <div>
                  <p className="text-xs text-gray-500">Knowledge Sources</p>
                  <p className="text-sm font-semibold text-gray-900">
                    {bot.source_count || 0}
                  </p>
                </div>
              </div>
              <button className="text-xs font-medium text-indigo-600 hover:text-indigo-700 hover:underline transition-colors">
                View Details →
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* === Get Started Section === */}
      <div className="mt-8">
        <h2 className="text-xl font-semibold text-gray-900 mb-6">Get Started</h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm hover:shadow-md transition-all">
            <div className="flex items-start gap-4 mb-4">
              <div className="w-12 h-12 rounded-full bg-gradient-to-br from-yellow-400 to-orange-400 flex items-center justify-center text-white font-bold text-lg shadow-lg">
                A
              </div>
              <div>
                <h3 className="font-semibold text-gray-900">
                  How to build your chatbot
                </h3>
                <p className="text-sm text-gray-600 mt-2 leading-relaxed">
                  Step-by-step video guide to get started quickly.
                </p>
              </div>
            </div>
            <button className="flex items-center gap-2 text-sm font-medium text-yellow-600 hover:text-yellow-700 hover:gap-3 transition-all">
              <Play className="w-4 h-4" /> Watch Video
            </button>
          </div>

          <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm hover:shadow-md transition-all">
            <div className="flex items-start gap-4 mb-4">
              <div className="w-12 h-12 rounded-full bg-gradient-to-br from-green-500 to-emerald-500 flex items-center justify-center text-white font-bold text-lg shadow-lg">
                B
              </div>
              <div>
                <h3 className="font-semibold text-gray-900">
                  Learn chatbot basics in minutes
                </h3>
                <p className="text-sm text-gray-600 mt-2 leading-relaxed">
                  Understand essential chatbot features and best practices.
                </p>
              </div>
            </div>
            <button className="text-sm font-medium text-green-600 hover:text-green-700 hover:underline transition-all">
              Start Lesson →
            </button>
          </div>

          <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm hover:shadow-md transition-all">
            <div className="flex items-start gap-4 mb-4">
              <div className="w-12 h-12 rounded-full bg-gradient-to-br from-blue-500 to-indigo-500 flex items-center justify-center text-white font-bold text-lg shadow-lg">
                C
              </div>
              <div>
                <h3 className="font-semibold text-gray-900">Help Center</h3>
                <p className="text-sm text-gray-600 mt-2 leading-relaxed">
                  Visit our Help Center to learn more about chatbot setup and
                  customization.
                </p>
              </div>
            </div>
            <button className="flex items-center gap-2 text-sm font-medium text-blue-600 hover:text-blue-700 hover:gap-3 transition-all">
              <ExternalLink className="w-4 h-4" /> Explore
            </button>
          </div>
        </div>
      </div>

      {/* === Upgrade Modal === */}
      {showUpgradeModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto shadow-2xl">
            <div className="sticky top-0 bg-white border-b border-gray-100 p-6 flex items-center justify-between">
              <div>
                <h2 className="text-2xl font-semibold text-gray-900">
                  Upgrade Your Plan
                </h2>
                <p className="text-sm text-gray-600 mt-1">
                  Unlock more chatbots and premium features
                </p>
              </div>
              <button
                onClick={() => setShowUpgradeModal(false)}
                className="w-10 h-10 rounded-full hover:bg-gray-100 flex items-center justify-center transition-colors"
              >
                <X className="w-5 h-5 text-gray-500" />
              </button>
            </div>

            <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="rounded-2xl p-6 border-2 border-indigo-500 bg-gradient-to-br from-indigo-50 to-white shadow-lg relative">
                <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                  <span className="bg-gradient-to-r from-indigo-600 to-blue-600 text-white text-xs font-semibold px-3 py-1 rounded-full shadow-lg">
                    Most Popular
                  </span>
                </div>
                <h3 className="text-xl font-bold text-gray-900 mb-2 text-center">
                  Pro
                </h3>
                <p className="text-gray-600 text-center mb-6">
                  50 chatbots • 100,000 messages/month
                </p>
                <button className="w-full py-3 bg-gradient-to-r from-indigo-600 to-blue-600 text-white rounded-lg font-semibold hover:from-indigo-700 hover:to-blue-700 transition-all">
                  Upgrade to Pro
                </button>
              </div>

              <div className="rounded-2xl p-6 border-2 border-gray-200 bg-white hover:border-gray-300 transition">
                <h3 className="text-xl font-bold text-gray-900 mb-2 text-center">
                  Enterprise
                </h3>
                <p className="text-gray-600 text-center mb-6">
                  Unlimited chatbots • Dedicated support
                </p>
                <button className="w-full py-3 bg-gray-900 text-white rounded-lg font-semibold hover:bg-gray-800 transition-all">
                  Upgrade to Enterprise
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
