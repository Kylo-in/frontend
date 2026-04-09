// src/pages/dashboard/create-chatbot/step2/components/WidgetLoading.jsx

import React from 'react';
import { Loader2 } from 'lucide-react';

const WidgetLoading = () => {
  return (
    <div className="flex items-center justify-center h-screen bg-gray-50">
      <div className="text-center">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600 mx-auto mb-4" />
        <p className="text-gray-600">Loading widget settings...</p>
      </div>
    </div>
  );
};

export default WidgetLoading;
