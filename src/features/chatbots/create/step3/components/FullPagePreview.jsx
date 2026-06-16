// src/features/chatbots/create/step3/components/FullPagePreview.jsx

import React from 'react';
import { ExternalLink, Eye, MessageCircle } from 'lucide-react';

const FullPagePreview = ({ websiteUrl, config, embedToken }) => {
  const vertical = config.position.includes('bottom') ? 'bottom' : 'top';
  const horizontal = config.position.includes('right') ? 'right' : 'left';

  return (
    <div className="max-w-5xl mx-auto">
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h3 className="text-lg font-semibold text-gray-900">
              Full Page Preview
            </h3>
            <p className="text-sm text-gray-600 mt-1">Viewing: {websiteUrl}</p>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => window.open(websiteUrl, '_blank')}
              className="flex items-center gap-2 px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors"
            >
              <ExternalLink className="w-4 h-4" />
              Open Website
            </button>
            <button
              onClick={() =>
                window.open(`/widget/preview/${embedToken}`, '_blank')
              }
              className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              <Eye className="w-4 h-4" />
              Widget Demo
            </button>
          </div>
        </div>

        <div className="relative">
          <iframe
            src={websiteUrl}
            className="w-full rounded-lg border border-gray-300"
            style={{ height: '700px' }}
            title="Website Preview"
            sandbox="allow-scripts allow-same-origin"
          />

          <div
            className="absolute pointer-events-none"
            style={{
              [vertical]: '20px',
              [horizontal]: '20px',
            }}
          >
            <div
              className="w-14 h-14 rounded-full shadow-2xl flex items-center justify-center"
              style={{ backgroundColor: config.button_color }}
            >
              <MessageCircle className="w-7 h-7 text-white" strokeWidth={2} />
            </div>
          </div>
        </div>

        <div className="mt-4 p-4 bg-blue-50 border border-blue-200 rounded-lg">
          <p className="text-sm text-blue-800">
            <strong>Note:</strong> This preview shows your actual website with a simulated widget overlay. 
            The widget button position and color match your settings. Click &quot;Widget Demo&quot; to test 
            the interactive chatbot functionality.
          </p>
        </div>
      </div>
    </div>
  );
};

export default FullPagePreview;
