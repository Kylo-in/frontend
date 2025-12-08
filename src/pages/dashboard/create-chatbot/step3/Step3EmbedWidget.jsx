// src/pages/dashboard/create-chatbot/step3/Step3EmbedWidget.jsx

import React, { useState, useEffect } from 'react';
import { Settings, Code, Copy, Check, AlertCircle, Loader2 } from 'lucide-react';

const Step3EmbedWidget = () => {
  const [chatbot, setChatbot] = useState(null);
  const [loading, setLoading] = useState(true);
  const [copiedHtml, setCopiedHtml] = useState(false);
  const [copiedReact, setCopiedReact] = useState(false);

  useEffect(() => {
    // Mock API – replace with real fetch
    setTimeout(() => {
      setChatbot({
        id: 'chatbot-123',
        name: 'Customer Support Bot',
        embed_token: 'demo_token_abc123xyz',
        has_embeddings: true,
      });
      setLoading(false);
    }, 1000);
  }, []);

  const getBaseUrl = () => {
    if (typeof window === 'undefined') return '';
    return window.location.origin;
  };

  const getEmbedCode = () => {
    const baseUrl = getBaseUrl();
    return `<!-- Kylo AI Chatbot Widget -->
<script>
  (function(w,d,s,o,f,js,fjs){
    w['KyloWidget']=o;w[o]=w[o]||function(){(w[o].q=w[o].q||[]).push(arguments)};
    js=d.createElement(s);fjs=d.getElementsByTagName(s)[0];
    js.id=o;js.src=f;js.async=1;fjs.parentNode.insertBefore(js,fjs);
  }(window,document,'script','kylo','${baseUrl}/widget/v1/widget.js'));
  
  kylo('init', {
    token: '${chatbot?.embed_token || 'YOUR_TOKEN_HERE'}'
  });
</script>
<!-- End Kylo Widget -->`;
  };

  const getReactCode = () => {
    const baseUrl = getBaseUrl();
    return `// React/Next.js Integration
import { useEffect } from 'react';

export default function ChatWidget() {
  useEffect(() => {
    const script = document.createElement('script');
    script.src = '${baseUrl}/widget/v1/widget.js';
    script.async = true;
    script.onload = () => {
      window.kylo('init', {
        token: '${chatbot?.embed_token || 'YOUR_TOKEN_HERE'}'
      });
    };
    document.body.appendChild(script);
    return () => document.body.removeChild(script);
  }, []);
  
  return null;
}`;
  };

  const handleCopy = (value, type) => {
    navigator.clipboard.writeText(value);
    if (type === 'html') {
      setCopiedHtml(true);
      setTimeout(() => setCopiedHtml(false), 2000);
    } else {
      setCopiedReact(true);
      setTimeout(() => setCopiedReact(false), 2000);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen bg-gray-50">
        <div className="text-center">
          <Loader2 className="w-8 h-8 animate-spin text-blue-600 mx-auto mb-4" />
          <p className="text-gray-600">Loading embed code...</p>
        </div>
      </div>
    );
  }

  if (!chatbot?.has_embeddings) {
    return (
      <div className="flex items-center justify-center h-screen bg-gray-50 p-4">
        <div className="max-w-md w-full bg-white rounded-xl shadow-lg p-8 text-center">
          <AlertCircle className="w-16 h-16 text-yellow-500 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-gray-900 mb-2">
            Training Required
          </h2>
          <p className="text-gray-600 mb-6">
            Please train your chatbot model first before using the embed widget.
          </p>
          <button className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors">
            Go to Dashboard
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">
                Embed Widget
              </h1>
              <p className="text-gray-600 mt-1">{chatbot?.name}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {/* HTML Embed */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-900">
              HTML Embed Code
            </h3>
            <button
              onClick={() => handleCopy(getEmbedCode(), 'html')}
              className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              {copiedHtml ? (
                <Check className="w-4 h-4" />
              ) : (
                <Copy className="w-4 h-4" />
              )}
              {copiedHtml ? 'Copied!' : 'Copy Code'}
            </button>
          </div>
          <pre className="bg-gray-900 text-green-400 p-4 rounded-lg overflow-x-auto text-sm">
            <code>{getEmbedCode()}</code>
          </pre>
          <p className="text-sm text-gray-600 mt-4">
            Copy and paste this code before the closing{' '}
            <code className="bg-gray-100 px-1 py-0.5 rounded">
              &lt;/body&gt;
            </code>{' '}
            tag of your website.
          </p>
        </div>

        {/* React/Next.js */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-900">
              React/Next.js Integration
            </h3>
            <button
              onClick={() => handleCopy(getReactCode(), 'react')}
              className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              {copiedReact ? (
                <Check className="w-4 h-4" />
              ) : (
                <Copy className="w-4 h-4" />
              )}
              {copiedReact ? 'Copied!' : 'Copy Code'}
            </button>
          </div>
          <pre className="bg-gray-900 text-green-400 p-4 rounded-lg overflow-x-auto text-sm">
            <code>{getReactCode()}</code>
          </pre>
          <p className="text-sm text-gray-600 mt-4">
            Create a component and import it in your layout or main app file.
          </p>
        </div>

        {/* Info box */}
        <div className="bg-blue-50 border border-blue-200 rounded-xl p-6">
          <div className="flex gap-4">
            <div className="flex-shrink-0">
              <Settings className="w-6 h-6 text-blue-600" />
            </div>
            <div>
              <h4 className="font-semibold text-blue-900 mb-2">
                Security & Settings
              </h4>
              <ul className="space-y-2 text-sm text-blue-800">
                <li>• Your embed token is unique and secure</li>
                <li>• You can regenerate the token anytime from settings</li>
                <li>• The widget respects your customization settings automatically</li>
                <li>• All conversations are stored securely in your dashboard</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Step3EmbedWidget;
