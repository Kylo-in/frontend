// src/pages/dashboard/create-chatbot/step2/components/TrainingRequired.jsx

import React from 'react';

const TrainingRequired = ({ chatbotId }) => {
  return (
    <div className="flex items-center justify-center h-screen bg-gray-50 p-4">
      <div className="max-w-md w-full bg-white rounded-xl shadow-lg p-8 text-center">
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Training Required</h2>
        <p className="text-gray-600 mb-6">
          Please train your chatbot model first before enabling the widget. 
          Go to your chatbot dashboard and click &quot;Train Model&quot; to generate embeddings.
        </p>
        <button
          onClick={() => (window.location.href = `/dashboard/chatbot/${chatbotId}`)}
          className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
        >
          Go to Dashboard
        </button>
      </div>
    </div>
  );
};

export default TrainingRequired;
