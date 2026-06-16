// src/components/ui/WelcomeModal.jsx
import React from "react";
import { Sparkles, ArrowRight } from "lucide-react";

export default function WelcomeModal({ onClose, user }) {
  // Handle backdrop click
  const handleBackdropClick = (e) => {
    // Only close if clicking the backdrop itself, not the modal content
    if (e.target === e.currentTarget) {
      onClose();
    }
  };

  return (
    <div 
      className="fixed inset-0 flex items-center justify-center bg-black/40 backdrop-blur-sm z-50"
      onClick={handleBackdropClick}
    >
      <div className="bg-white rounded-2xl p-8 text-center shadow-2xl max-w-md mx-4 animate-[fadeIn_0.3s_ease-out]">
        <div className="mb-6">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-linear-to-br from-blue-500 to-indigo-600 rounded-full mb-4">
            <Sparkles className="w-8 h-8 text-white" />
          </div>
          <h2 className="text-3xl font-bold text-gray-900 mb-2">
            Welcome to Kylo
          </h2>
          {user?.full_name && (
            <p className="text-lg text-gray-600">
              Hi <span className="font-semibold text-gray-900">{user.full_name}</span>!
            </p>
          )}
        </div>
        
        <p className="text-gray-600 mb-8 leading-relaxed">
          We're excited to have you! Explore your dashboard, set up your chatbot, 
          or start customizing your workspace.
        </p>
        
        <button
          onClick={onClose}
          className="w-full bg-linear-to-r from-blue-600 to-indigo-600 text-white font-semibold py-3.5 px-6 rounded-xl shadow-lg hover:shadow-xl focus:outline-none focus:ring-4 focus:ring-blue-500/50 transition-all duration-200 hover:scale-[1.02] active:scale-[0.98] flex items-center justify-center gap-2"
        >
          <span>Let's Go</span>
          <ArrowRight className="w-4 h-4" strokeWidth={2.5} />
        </button>
      </div>
    </div>
  );
}