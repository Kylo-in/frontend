// src/pages/dashboard/create-chatbot/step3/Step3EmbedWidget.jsx

import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { Code, Copy, Check, AlertCircle, Loader2, Sparkles, Rocket, Lock, Zap } from 'lucide-react';
import { getChatbotById, getEmbedConfig, getChatbotWebsite } from '../../../../api/chatbotAPI';
import { useChatbotErrorHandler } from '../../../../hooks/useChatbotErrorHandler';

const Step3EmbedWidget = () => {
  const { chatbotId } = useParams();
  const { handleError } = useChatbotErrorHandler();
  
  const [chatbot, setChatbot] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [copiedStates, setCopiedStates] = useState({});
  const [selectedPlatform, setSelectedPlatform] = useState('html');

  const apiBase = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000/api/v1";
  const cleanBase = apiBase.replace(/\/$/, "");
  const widgetJsUrl = `${cleanBase}/chatbots/widget/v1/widget.js`;

  useEffect(() => {
    const fetchData = async () => {
      if (!chatbotId) {
        setError('No chatbot ID provided');
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        
        const [chatbotData, embedData, websiteResponse] = await Promise.all([
          getChatbotById(chatbotId),
          getEmbedConfig(chatbotId),
          getChatbotWebsite(chatbotId).catch(() => null)
        ]);

        let hasEmbeddings = false;
        if (Array.isArray(websiteResponse) && websiteResponse.length > 0) {
          hasEmbeddings = websiteResponse[0].has_embeddings || false;
        }

        const mergedChatbot = {
          ...chatbotData,
          embed_token: embedData.chatbot.embed_token,
          is_embed_enabled: embedData.chatbot.is_embed_enabled,
          has_embeddings: hasEmbeddings || chatbotData.has_embeddings || false,
        };

        setChatbot(mergedChatbot);
        setError(null);
      } catch (err) {
        console.error('Failed to fetch chatbot data:', err);
        
        // Check if it's a 404 error
        if (!handleError(err)) {
          setError(err.message || 'Failed to load chatbot data');
        }
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [chatbotId, handleError]);

  const platforms = [
    {
      id: 'html',
      name: 'HTML',
      icon: '🌐',
      code: `<script>
  (function(w,d,s,o,f,js,fjs){
    w['KyloWidget']=o;w[o]=w[o]||function(){(w[o].q=w[o].q||[]).push(arguments)};
    js=d.createElement(s);fjs=d.getElementsByTagName(s)[0];
    js.id=o;js.src=f;js.async=1;fjs.parentNode.insertBefore(js,fjs);
  }(window,document,'script','kylo','${widgetJsUrl}'));
  kylo('init', { token: '${chatbot?.embed_token || 'YOUR_TOKEN'}' });
</script>`
    },
    {
      id: 'react',
      name: 'React',
      icon: '⚛️',
      code: `import { useEffect } from 'react';

export default function ChatWidget() {
  useEffect(() => {
    const script = document.createElement('script');
    script.src = '${widgetJsUrl}';
    script.async = true;
    script.onload = () => {
      window.kylo('init', { token: '${chatbot?.embed_token || 'YOUR_TOKEN'}' });
    };
    document.body.appendChild(script);
    return () => document.body.removeChild(script);
  }, []);
  return null;
}`
    },
    {
      id: 'vue',
      name: 'Vue',
      icon: '💚',
      code: `export default {
  mounted() {
    const script = document.createElement('script');
    script.src = '${widgetJsUrl}';
    script.async = true;
    script.onload = () => {
      window.kylo('init', { token: '${chatbot?.embed_token || 'YOUR_TOKEN'}' });
    };
    document.body.appendChild(script);
  }
}`
    },
    {
      id: 'angular',
      name: 'Angular',
      icon: '🅰️',
      code: `import { Component, OnInit } from '@angular/core';

@Component({ selector: 'app-root' })
export class AppComponent implements OnInit {
  ngOnInit() {
    const script = document.createElement('script');
    script.src = '${widgetJsUrl}';
    script.async = true;
    script.onload = () => {
      (window as any).kylo('init', { token: '${chatbot?.embed_token || 'YOUR_TOKEN'}' });
    };
    document.body.appendChild(script);
  }
}`
    },
    {
      id: 'wordpress',
      name: 'WordPress',
      icon: '📝',
      code: `<!-- Add to footer.php or use "Insert Headers and Footers" plugin -->
<script>
  (function(w,d,s,o,f,js,fjs){
    w['KyloWidget']=o;w[o]=w[o]||function(){(w[o].q=w[o].q||[]).push(arguments)};
    js=d.createElement(s);fjs=d.getElementsByTagName(s)[0];
    js.id=o;js.src=f;js.async=1;fjs.parentNode.insertBefore(js,fjs);
  }(window,document,'script','kylo','${widgetJsUrl}'));
  kylo('init', { token: '${chatbot?.embed_token || 'YOUR_TOKEN'}' });
</script>`
    }
  ];

  const handleCopy = (value, type) => {
    navigator.clipboard.writeText(value);
    setCopiedStates(prev => ({ ...prev, [type]: true }));
    setTimeout(() => setCopiedStates(prev => ({ ...prev, [type]: false })), 2000);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-12 h-12 animate-spin text-blue-600 mx-auto mb-4" />
          <p className="text-gray-600 font-medium">Loading embed configuration...</p>
        </div>
      </div>
    );
  }

  if (error || !chatbot) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white shadow-2xl rounded-2xl p-8 text-center border border-red-100">
          <AlertCircle className="w-16 h-16 text-red-500 mx-auto mb-4" />
          <h2 className="text-xl font-bold text-gray-900 mb-2">Error Loading Chatbot</h2>
          <p className="text-gray-600 mb-6 text-sm">{error || 'Unable to load configuration'}</p>
          <button 
            onClick={() => window.location.reload()}
            className="w-full px-4 py-2.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white rounded-xl font-medium transition-all shadow-lg"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  if (!chatbot?.has_embeddings) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white shadow-2xl rounded-2xl p-8 text-center border border-amber-100">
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
  }

  const selectedCode = platforms.find(p => p.id === selectedPlatform)?.code || '';

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50">
      {/* Compact Header */}
      <div className="bg-white/80 backdrop-blur-xl border-b border-gray-200 sticky top-0 z-10 shadow-sm">
        <div className="max-w-5xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 flex items-center justify-center shadow-lg">
              <Rocket className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-gray-900">Embed Widget</h1>
              <p className="text-xs text-gray-500">{chatbot?.name}</p>
            </div>
          </div>
          <div className="flex items-center gap-2 px-3 py-1.5 bg-emerald-50 border border-emerald-200 rounded-lg">
            <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse" />
            <span className="text-xs font-semibold text-emerald-700">Ready to Deploy</span>
          </div>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-6 py-8 space-y-6">
        {/* Secure Token */}
        <div className="bg-white shadow-lg border border-gray-200 rounded-xl p-5">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-8 h-8 rounded-lg bg-blue-100 flex items-center justify-center">
              <Lock className="w-4 h-4 text-blue-600" />
            </div>
            <h2 className="text-sm font-bold text-gray-900">Your Secure Token</h2>
          </div>
          <div className="flex items-center gap-2 p-3 bg-gray-50 border border-gray-200 rounded-lg hover:border-blue-300 transition-colors">
            <code className="flex-1 text-sm text-gray-700 font-mono break-all">{chatbot?.embed_token}</code>
            <button
              onClick={() => handleCopy(chatbot?.embed_token, 'token')}
              className="p-2 hover:bg-gray-200 rounded-lg transition-colors"
            >
              {copiedStates.token ? (
                <Check className="w-4 h-4 text-emerald-600" />
              ) : (
                <Copy className="w-4 h-4 text-gray-600" />
              )}
            </button>
          </div>
        </div>

        {/* Platform Selector & Code */}
        <div className="bg-white shadow-lg border border-gray-200 rounded-xl overflow-hidden">
          {/* Platform Tabs */}
          <div className="flex items-center gap-2 p-3 border-b border-gray-200 bg-gray-50 overflow-x-auto">
            {platforms.map(platform => (
              <button
                key={platform.id}
                onClick={() => setSelectedPlatform(platform.id)}
                className={`px-4 py-2 rounded-lg text-sm font-semibold transition-all flex items-center gap-2 whitespace-nowrap ${
                  selectedPlatform === platform.id
                    ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-lg'
                    : 'text-gray-600 hover:text-gray-900 hover:bg-white'
                }`}
              >
                <span className="text-base">{platform.icon}</span>
                <span>{platform.name}</span>
              </button>
            ))}
          </div>

          {/* Code Display */}
          <div className="relative">
            <div className="absolute top-4 right-4 z-10">
              <button
                onClick={() => handleCopy(selectedCode, selectedPlatform)}
                className={`px-4 py-2 rounded-lg font-semibold text-sm transition-all flex items-center gap-2 shadow-lg ${
                  copiedStates[selectedPlatform]
                    ? 'bg-emerald-500 text-white'
                    : 'bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white'
                }`}
              >
                {copiedStates[selectedPlatform] ? (
                  <>
                    <Check className="w-4 h-4" />
                    Copied!
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4" />
                    Copy Code
                  </>
                )}
              </button>
            </div>
            <pre className="p-6 pt-16 overflow-x-auto bg-gradient-to-br from-gray-900 to-gray-800">
              <code className="text-sm font-mono text-emerald-400 leading-relaxed">{selectedCode}</code>
            </pre>
          </div>
        </div>

        {/* Quick Info Grid */}
        <div className="grid md:grid-cols-3 gap-4">
          <div className="bg-white shadow-md border border-blue-100 rounded-xl p-5 hover:shadow-xl hover:border-blue-300 transition-all">
            <div className="w-10 h-10 rounded-xl bg-blue-100 flex items-center justify-center mb-3">
              <Zap className="w-5 h-5 text-blue-600" />
            </div>
            <h3 className="text-sm font-bold text-gray-900 mb-1">Lightning Fast</h3>
            <p className="text-xs text-gray-600">Async loading with zero performance impact</p>
          </div>
          
          <div className="bg-white shadow-md border border-purple-100 rounded-xl p-5 hover:shadow-xl hover:border-purple-300 transition-all">
            <div className="w-10 h-10 rounded-xl bg-purple-100 flex items-center justify-center mb-3">
              <Sparkles className="w-5 h-5 text-purple-600" />
            </div>
            <h3 className="text-sm font-bold text-gray-900 mb-1">Fully Responsive</h3>
            <p className="text-xs text-gray-600">Perfect experience on all devices</p>
          </div>
          
          <div className="bg-white shadow-md border border-emerald-100 rounded-xl p-5 hover:shadow-xl hover:border-emerald-300 transition-all">
            <div className="w-10 h-10 rounded-xl bg-emerald-100 flex items-center justify-center mb-3">
              <Lock className="w-5 h-5 text-emerald-600" />
            </div>
            <h3 className="text-sm font-bold text-gray-900 mb-1">Secure & Private</h3>
            <p className="text-xs text-gray-600">Encrypted, GDPR compliant</p>
          </div>
        </div>

        {/* Setup Steps */}
        <div className="bg-gradient-to-br from-blue-600 to-indigo-600 rounded-xl p-6 shadow-xl">
          <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
            <Code className="w-5 h-5" />
            Quick Setup Guide
          </h3>
          <div className="space-y-3">
            {[
              'Select your platform from the tabs above',
              'Copy the generated code snippet',
              'Paste before the closing </body> tag on your site'
            ].map((step, i) => (
              <div key={i} className="flex items-start gap-3">
                <div className="w-6 h-6 rounded-full bg-white/20 border-2 border-white/40 flex items-center justify-center flex-shrink-0 mt-0.5">
                  <span className="text-xs font-bold text-white">{i + 1}</span>
                </div>
                <p className="text-sm text-white/95">{step}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Step3EmbedWidget;