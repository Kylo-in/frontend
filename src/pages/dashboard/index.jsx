import React, { useState } from "react";
import { Plus, BarChart3, ExternalLink, Play, TrendingUp, TrendingDown, Zap, Crown, X } from "lucide-react";
import { useNavigate } from "react-router-dom";

export default function Chatbots() {
  const navigate = useNavigate();
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);

  // User plan configuration
  const userPlan = {
    name: "Free",
    chatbotsUsed: 4,
    chatbotsLimit: 5,
    features: ["Basic analytics", "1,000 messages/month", "Email support"]
  };

  const chatbots = [
    { 
      id: 1, 
      name: "MomStylee Bot", 
      domain: "momstylee.com", 
      users: 342, 
      growth: 12,
      chartData: [25, 45, 65, 40, 55]
    },
    { 
      id: 2, 
      name: "StarEstate Bot", 
      domain: "starestate.com", 
      users: 129, 
      growth: -3,
      chartData: [60, 50, 40, 35, 30]
    },
    { 
      id: 3, 
      name: "TechSupport AI", 
      domain: "techhelp.io", 
      users: 567, 
      growth: 18,
      chartData: [30, 40, 55, 65, 75]
    },
    { 
      id: 4, 
      name: "FitnessPal Bot", 
      domain: "fitnesspal.com", 
      users: 234, 
      growth: 8,
      chartData: [35, 45, 40, 50, 60]
    },
  ];

  const plans = [
    {
      name: "Pro",
      price: "$29",
      period: "/month",
      chatbots: "20 chatbots",
      messages: "50,000 messages/month",
      features: ["Advanced analytics", "Priority support", "Custom branding", "API access"],
      popular: true
    },
    {
      name: "Enterprise",
      price: "$99",
      period: "/month",
      chatbots: "Unlimited chatbots",
      messages: "Unlimited messages",
      features: ["Everything in Pro", "Dedicated support", "SLA guarantee", "White-label options"],
      popular: false
    }
  ];

  const chatbotsRemaining = userPlan.chatbotsLimit - userPlan.chatbotsUsed;
  const canCreateChatbot = chatbotsRemaining > 0;

  const handleCreateChatbot = () => {
    if (!canCreateChatbot) {
      setShowUpgradeModal(true);
    } else {
      navigate("/create-chatbot");
    }
  };

  return (
    <div className="w-full max-w-7xl mx-auto">
      {/* === Page Header === */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-6">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">Chatbots</h1>
          <p className="text-sm text-gray-500 mt-1">Manage and monitor your AI assistants</p>
        </div>
        <div className="relative mt-3 sm:mt-0">
          <input
            type="text"
            placeholder="Search your chatbots..."
            className="w-full sm:w-80 px-4 py-2.5 bg-white border border-gray-200 rounded-xl text-sm text-gray-700 placeholder:text-gray-400 focus:ring-2 focus:ring-indigo-500 focus:outline-none transition-all"
          />
        </div>
      </div>

      {/* === Plan Usage Banner === */}
      <div className={`mb-6 rounded-2xl p-4 border-2 ${
        chatbotsRemaining === 0 
          ? "bg-gradient-to-r from-red-50 to-orange-50 border-red-200" 
          : chatbotsRemaining <= 1
          ? "bg-gradient-to-r from-yellow-50 to-orange-50 border-yellow-200"
          : "bg-gradient-to-r from-indigo-50 to-blue-50 border-indigo-200"
      }`}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
              chatbotsRemaining === 0 ? "bg-red-100" : "bg-indigo-100"
            }`}>
              <Crown className={`w-5 h-5 ${chatbotsRemaining === 0 ? "text-red-600" : "text-indigo-600"}`} />
            </div>
            <div>
              <p className="text-sm font-semibold text-gray-900">
                {userPlan.name} Plan • {chatbotsRemaining} chatbot{chatbotsRemaining !== 1 ? 's' : ''} remaining
              </p>
              <p className="text-xs text-gray-600 mt-0.5">
                {userPlan.chatbotsUsed} of {userPlan.chatbotsLimit} chatbots used
              </p>
            </div>
          </div>
          
          {/* Progress Bar */}
          <div className="hidden sm:flex items-center gap-4">
            <div className="w-48 h-2 bg-white rounded-full overflow-hidden">
              <div 
                className={`h-full transition-all duration-500 ${
                  chatbotsRemaining === 0 
                    ? "bg-gradient-to-r from-red-500 to-orange-500" 
                    : "bg-gradient-to-r from-indigo-500 to-blue-500"
                }`}
                style={{ width: `${(userPlan.chatbotsUsed / userPlan.chatbotsLimit) * 100}%` }}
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

        {/* Mobile Progress & Button */}
        <div className="sm:hidden mt-3 space-y-3">
          <div className="w-full h-2 bg-white rounded-full overflow-hidden">
            <div 
              className={`h-full transition-all duration-500 ${
                chatbotsRemaining === 0 
                  ? "bg-gradient-to-r from-red-500 to-orange-500" 
                  : "bg-gradient-to-r from-indigo-500 to-blue-500"
              }`}
              style={{ width: `${(userPlan.chatbotsUsed / userPlan.chatbotsLimit) * 100}%` }}
            />
          </div>
          <button 
            onClick={() => setShowUpgradeModal(true)}
            className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-gradient-to-r from-indigo-600 to-blue-600 text-white text-sm font-medium rounded-lg hover:from-indigo-700 hover:to-blue-700 transition-all"
          >
            <Zap className="w-4 h-4" />
            Upgrade Plan
          </button>
        </div>
      </div>

      {/* === Chatbot Cards Grid === */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 mb-10">
        {/* === Add Chatbot Card === */}
        <div
          onClick={handleCreateChatbot}
          className={`cursor-pointer flex flex-col items-center justify-center border-2 border-dashed rounded-2xl h-[280px] transition-all duration-300 group ${
            canCreateChatbot
              ? "border-indigo-300 hover:border-indigo-500 bg-gradient-to-br from-indigo-50/50 to-white hover:from-indigo-50 hover:to-white"
              : "border-gray-300 bg-gray-50 opacity-60 cursor-not-allowed"
          }`}
        >
          <div className="flex flex-col items-center justify-center space-y-3">
            <div className={`w-14 h-14 rounded-full flex items-center justify-center transition-all duration-300 shadow-lg ${
              canCreateChatbot
                ? "bg-gradient-to-br from-indigo-500 to-indigo-600 group-hover:from-indigo-600 group-hover:to-indigo-700 shadow-indigo-500/30 group-hover:shadow-xl group-hover:shadow-indigo-500/40 group-hover:scale-110"
                : "bg-gray-400 shadow-gray-400/20"
            }`}>
              <Plus className="w-7 h-7 text-white" />
            </div>
            <div className="text-center px-4">
              <p className={`text-sm font-semibold transition-colors duration-300 ${
                canCreateChatbot
                  ? "text-gray-900 group-hover:text-indigo-600"
                  : "text-gray-500"
              }`}>
                {canCreateChatbot ? "Create New Chatbot" : "Upgrade to Create More"}
              </p>
              <p className="text-xs text-gray-500 mt-1">
                {canCreateChatbot 
                  ? `${chatbotsRemaining} slot${chatbotsRemaining !== 1 ? 's' : ''} available` 
                  : "Limit reached"
                }
              </p>
            </div>
          </div>
        </div>

        {/* === Existing Chatbots === */}
        {chatbots.map((bot) => (
          <div
            key={bot.id}
            className="relative bg-white rounded-2xl shadow-sm border border-gray-100 p-5 hover:shadow-lg hover:border-indigo-200 transition-all duration-300 group cursor-pointer h-[280px] flex flex-col"
          >
            {/* Header */}
            <div className="mb-4">
              <div className="flex items-start justify-between mb-1">
                <h3 className="text-base font-semibold text-gray-900 group-hover:text-indigo-600 transition-colors">
                  {bot.name}
                </h3>
                <span
                  className={`flex items-center gap-1 text-xs font-semibold px-2 py-1 rounded-full ${
                    bot.growth >= 0 
                      ? "bg-green-100 text-green-700" 
                      : "bg-red-100 text-red-600"
                  }`}
                >
                  {bot.growth >= 0 ? (
                    <TrendingUp className="w-3 h-3" />
                  ) : (
                    <TrendingDown className="w-3 h-3" />
                  )}
                  {bot.growth >= 0 ? `+${bot.growth}%` : `${bot.growth}%`}
                </span>
              </div>
              <p className="text-xs text-gray-500 flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-green-500"></span>
                {bot.domain}
              </p>
            </div>

            {/* Chart Visualization */}
            <div className="h-24 flex items-end gap-1 mb-4 bg-gradient-to-t from-indigo-50/50 to-transparent rounded-lg p-2">
              {bot.chartData.map((height, idx) => (
                <div 
                  key={idx}
                  className="flex-1 bg-gradient-to-t from-indigo-400 to-indigo-500 rounded-t-md transition-all duration-300 hover:from-indigo-500 hover:to-indigo-600"
                  style={{ height: `${height}%` }}
                ></div>
              ))}
            </div>

            {/* Stats Footer */}
            <div className="flex items-center justify-between pt-3 border-t border-gray-100 mt-auto">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-indigo-100 flex items-center justify-center">
                  <BarChart3 className="w-4 h-4 text-indigo-600" />
                </div>
                <div>
                  <p className="text-xs text-gray-500">Total Users</p>
                  <p className="text-sm font-semibold text-gray-900">{bot.users}</p>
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
          {/* Card 1 */}
          <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm hover:shadow-md hover:border-yellow-200 transition-all duration-300 group">
            <div className="flex items-start gap-4 mb-4">
              <div className="w-12 h-12 rounded-full bg-gradient-to-br from-yellow-400 to-orange-400 flex items-center justify-center text-white font-bold text-lg shadow-lg flex-shrink-0">
                A
              </div>
              <div>
                <h3 className="font-semibold text-gray-900 group-hover:text-yellow-600 transition-colors">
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

          {/* Card 2 */}
          <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm hover:shadow-md hover:border-green-200 transition-all duration-300 group">
            <div className="flex items-start gap-4 mb-4">
              <div className="w-12 h-12 rounded-full bg-gradient-to-br from-green-500 to-emerald-500 flex items-center justify-center text-white font-bold text-lg shadow-lg flex-shrink-0">
                B
              </div>
              <div>
                <h3 className="font-semibold text-gray-900 group-hover:text-green-600 transition-colors">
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

          {/* Card 3 */}
          <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm hover:shadow-md hover:border-blue-200 transition-all duration-300 group">
            <div className="flex items-start gap-4 mb-4">
              <div className="w-12 h-12 rounded-full bg-gradient-to-br from-blue-500 to-indigo-500 flex items-center justify-center text-white font-bold text-lg shadow-lg flex-shrink-0">
                C
              </div>
              <div>
                <h3 className="font-semibold text-gray-900 group-hover:text-blue-600 transition-colors">
                  Help Center
                </h3>
                <p className="text-sm text-gray-600 mt-2 leading-relaxed">
                  Visit our Help Center to learn more about chatbot setup and customization.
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
            {/* Modal Header */}
            <div className="sticky top-0 bg-white border-b border-gray-100 p-6 flex items-center justify-between">
              <div>
                <h2 className="text-2xl font-semibold text-gray-900">Upgrade Your Plan</h2>
                <p className="text-sm text-gray-600 mt-1">Unlock more chatbots and premium features</p>
              </div>
              <button 
                onClick={() => setShowUpgradeModal(false)}
                className="w-10 h-10 rounded-full hover:bg-gray-100 flex items-center justify-center transition-colors"
              >
                <X className="w-5 h-5 text-gray-500" />
              </button>
            </div>

            {/* Plans Grid */}
            <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
              {plans.map((plan) => (
                <div
                  key={plan.name}
                  className={`relative rounded-2xl p-6 border-2 transition-all ${
                    plan.popular
                      ? "border-indigo-500 bg-gradient-to-br from-indigo-50 to-white shadow-lg"
                      : "border-gray-200 bg-white hover:border-gray-300"
                  }`}
                >
                  {plan.popular && (
                    <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                      <span className="bg-gradient-to-r from-indigo-600 to-blue-600 text-white text-xs font-semibold px-3 py-1 rounded-full shadow-lg">
                        Most Popular
                      </span>
                    </div>
                  )}

                  <div className="text-center mb-6">
                    <h3 className="text-xl font-bold text-gray-900 mb-2">{plan.name}</h3>
                    <div className="flex items-baseline justify-center gap-1">
                      <span className="text-4xl font-bold text-gray-900">{plan.price}</span>
                      <span className="text-gray-500">{plan.period}</span>
                    </div>
                  </div>

                  <div className="space-y-3 mb-6">
                    <div className="flex items-center gap-2 text-sm">
                      <div className="w-5 h-5 rounded-full bg-green-100 flex items-center justify-center flex-shrink-0">
                        <span className="text-green-600 text-xs">✓</span>
                      </div>
                      <span className="font-semibold text-gray-900">{plan.chatbots}</span>
                    </div>
                    <div className="flex items-center gap-2 text-sm">
                      <div className="w-5 h-5 rounded-full bg-green-100 flex items-center justify-center flex-shrink-0">
                        <span className="text-green-600 text-xs">✓</span>
                      </div>
                      <span className="text-gray-700">{plan.messages}</span>
                    </div>
                    {plan.features.map((feature, idx) => (
                      <div key={idx} className="flex items-center gap-2 text-sm">
                        <div className="w-5 h-5 rounded-full bg-green-100 flex items-center justify-center flex-shrink-0">
                          <span className="text-green-600 text-xs">✓</span>
                        </div>
                        <span className="text-gray-700">{feature}</span>
                      </div>
                    ))}
                  </div>

                  <button
                    className={`w-full py-3 rounded-lg font-semibold transition-all ${
                      plan.popular
                        ? "bg-gradient-to-r from-indigo-600 to-blue-600 text-white hover:from-indigo-700 hover:to-blue-700 shadow-lg hover:shadow-xl"
                        : "bg-gray-900 text-white hover:bg-gray-800"
                    }`}
                  >
                    Upgrade to {plan.name}
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}