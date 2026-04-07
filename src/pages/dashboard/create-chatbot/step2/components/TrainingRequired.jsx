// src/pages/dashboard/create-chatbot/step2/components/TrainingRequired.jsx

import React from 'react';
import { AlertCircle } from 'lucide-react';

const TrainingRequired = ({ chatbotId }) => {
  return (
    <div className="flex items-center justify-center h-screen bg-gray-50 p-4">
      <div className="max-w-md w-full bg-white rounded-xl shadow-lg p-8 text-center">
        <AlertCircle className="w-16 h-16 text-amber-500 mx-auto mb-4" />
          <h2 className="text-xl font-bold text-gray-900 mb-2">Training Required</h2>
          <p className="text-gray-600 mb-6 text-sm">Complete training before embedding your chatbot</p>
          <button 
            onClick={() => window.history.back()}
            className="w-full px-4 py-2.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white rounded-xl font-medium transition-all shadow-lg"
          >
            Go Back
          </button>
      </div>
    </div>
  );
};

export default TrainingRequired;
