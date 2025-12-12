// src/components/errors/ChatbotNotFound.jsx

import React from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertCircle, Home, ArrowLeft } from 'lucide-react';

const ChatbotNotFound = ({ chatbotId }) => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white shadow-2xl rounded-2xl p-8 text-center border border-gray-200">
        {/* Error Icon */}
        <div className="w-20 h-20 mx-auto mb-6 rounded-full bg-red-100 flex items-center justify-center">
          <AlertCircle className="w-10 h-10 text-red-600" />
        </div>

        {/* Error Message */}
        <h1 className="text-2xl font-bold text-gray-900 mb-3">
          Chatbot Not Found
        </h1>
        <p className="text-gray-600 mb-6 text-sm leading-relaxed">
          The chatbot you're looking for doesn't exist or may have been deleted.
        </p>

        {/* Chatbot ID Display (if available) */}
        {chatbotId && (
          <div className="mb-6 p-3 bg-gray-50 rounded-lg border border-gray-200">
            <p className="text-xs text-gray-500 mb-1">Chatbot ID</p>
            <code className="text-sm text-gray-700 font-mono break-all">
              {chatbotId}
            </code>
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row gap-3">
          <button
            onClick={() => navigate(-1)}
            className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 border border-gray-300 text-gray-700 rounded-xl font-medium hover:bg-gray-50 transition-all"
          >
            <ArrowLeft className="w-4 h-4" />
            Go Back
          </button>
          <button
            onClick={() => navigate('/chatbots')}
            className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white rounded-xl font-medium transition-all shadow-lg"
          >
            <Home className="w-4 h-4" />
            All Chatbots
          </button>
        </div>

        {/* Help Text */}
        <p className="mt-6 text-xs text-gray-500">
          Need help? Contact support or check your chatbot list.
        </p>
      </div>
    </div>
  );
};

export default ChatbotNotFound;