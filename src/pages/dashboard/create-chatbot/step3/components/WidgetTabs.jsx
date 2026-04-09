// src/pages/dashboard/create-chatbot/step2/components/WidgetTabs.jsx

import React from 'react';
import { Eye, Palette } from 'lucide-react';

const tabs = [
  { id: 'customize', label: 'Customize', icon: Palette },
  { id: 'preview', label: 'Preview', icon: Eye },
];

const WidgetTabs = ({ activeTab, onChange }) => {
  return (
    <div className="bg-white border-b border-gray-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex gap-8">
          {tabs.map(tab => (
            <button
              key={tab.id}
              onClick={() => onChange(tab.id)}
              className={`flex items-center gap-2 px-4 py-4 border-b-2 font-medium transition-colors ${
                activeTab === tab.id
                  ? 'border-blue-600 text-blue-600'
                  : 'border-transparent text-gray-600 hover:text-gray-900'
              }`}
            >
              <tab.icon className="w-5 h-5" />
              {tab.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

export default WidgetTabs;
