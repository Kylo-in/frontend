// src/pages/dashboard/create-chatbot/step2/Step2Customize.jsx

import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useParams } from 'react-router-dom';
import {
  getChatbotById,
  getChatbotWebsite,
  getEmbedConfig,
  updateWidgetConfig,
} from '../../../../api/chatbotAPI';
import { useChatbotErrorHandler } from '../../../../hooks/useChatbotErrorHandler';

import WidgetLoading from './components/WidgetLoading';
import TrainingRequired from './components/TrainingRequired';
import WidgetHeader from './components/WidgetHeader';
import WidgetPreview from './components/WidgetPreview';

const Step2Customize = () => {
  const { chatbotId } = useParams();
  const { handleError } = useChatbotErrorHandler();
  
  const [chatbot, setChatbot] = useState(null);
  const [websiteData, setWebsiteData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [embedEnabled, setEmbedEnabled] = useState(true);
  const [embedToken, setEmbedToken] = useState(null);
  const [error, setError] = useState(null);
  
  const apiBase = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000/api/v1";
  const cleanBase = apiBase.replace(/\/$/, "");
  const widgetJsUrl = `${cleanBase}/chatbots/widget/v1/widget.js`;
  
  const [config, setConfig] = useState({
    position: 'bottom-right',
    primary_color: '#0066FF',
    button_color: '#0066FF',
    header_text_color: '#FFFFFF',
    welcome_message: 'Hi! How can I help you today?',
    placeholder: 'Type your message...',
    bot_name: 'AI Assistant',
    bot_avatar: '',
    show_branding: true,
    theme: 'light',
  });

  // Track initialization to prevent config override after save
  const hasInitializedRef = useRef(false);
  const isSavingRef = useRef(false);

  useEffect(() => {
    const fetchData = async () => {
      if (!chatbotId) {
        setError('No chatbot ID provided');
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setError(null);

        // Use Promise.all for parallel requests
        const [chatbotData, websiteResponse, embedData] = await Promise.all([
          getChatbotById(chatbotId),
          getChatbotWebsite(chatbotId),
          getEmbedConfig(chatbotId)
        ]);

        // Merge chatbot data
        const mergedChatbot = {
          ...chatbotData,
          embed_token: embedData.chatbot.embed_token,
          is_embed_enabled: embedData.chatbot.is_embed_enabled,
        };

        setChatbot(mergedChatbot);
        setEmbedEnabled(embedData.chatbot.is_embed_enabled);
        setEmbedToken(embedData.chatbot.embed_token);

        // Process website data
        if (Array.isArray(websiteResponse) && websiteResponse.length > 0) {
          const website = websiteResponse[0];
          setWebsiteData(website);

          if (website.has_embeddings) {
            setChatbot(prev => ({ ...prev, has_embeddings: true }));
          }
        }

        // Load configuration only on initial mount, never override user changes
        if (!hasInitializedRef.current) {
          const loadedConfig = embedData.configuration || chatbotData.widget_config || {};
          setConfig(prev => ({ ...prev, ...loadedConfig }));
          hasInitializedRef.current = true;
        }
      } catch (error) {
        console.error('Failed to fetch chatbot data:', error);
        
        // Check if it's a 404 error
        if (!handleError(error)) {
          setError(error.message || 'Failed to load chatbot data');
        }
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [chatbotId, handleError]);

  /**
   * Handle config changes - optimized to prevent unnecessary re-renders
   * Skip updates during save operation to prevent race conditions
   */
  const handleConfigChange = (key, value) => {
    // Skip update during save operation
    if (isSavingRef.current) {
      return;
    }
    
    setConfig(prev => {
      // Only update if value actually changed
      if (prev[key] === value) {
        return prev;
      }
      
      return { ...prev, [key]: value };
    });
  };

  /**
   * Handle save with proper error handling and feedback
   */
  const handleSave = async () => {
    if (!chatbotId) {
      console.error('Cannot save: No chatbot ID');
      return;
    }

    setSaving(true);
    isSavingRef.current = true;

    try {
      await updateWidgetConfig(chatbotId, config);
      console.log('✅ Successfully saved widget config');
      setError(null);
    } catch (error) {
      console.error('❌ Failed to save config:', error);
      
      // Check if it's a 404 error
      if (!handleError(error)) {
        setError('Failed to save configuration. Please try again.');
      }
    } finally {
      setSaving(false);
      isSavingRef.current = false;
    }
  };

  // Memoize preview config to prevent unnecessary re-renders
  const previewConfig = useMemo(() => ({
    ...config,
    token: embedToken,
    widgetUrl: widgetJsUrl,
    websiteUrl: websiteData?.base_url || chatbot?.base_url,
  }), [config, embedToken, widgetJsUrl, websiteData, chatbot]);

  // Conditional returns after all hooks
  if (loading) {
    return <WidgetLoading />;
  }

  if (error && !chatbot) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-center">
          <p className="text-red-600 mb-4">{error}</p>
          <button 
            onClick={() => window.location.reload()} 
            className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  if (!chatbot?.has_embeddings && !websiteData?.has_embeddings) {
    return <TrainingRequired chatbotId={chatbotId} />;
  }

  return (
    <div className="bg-gray-50 min-h-screen">
      <WidgetHeader
        chatbot={chatbot}
        websiteData={websiteData}
        embedEnabled={embedEnabled}
        onToggleEmbed={() => setEmbedEnabled(prev => !prev)}
      />

      {error && (
        <div className="mx-4 mt-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-800 text-sm">
          {error}
        </div>
      )}

      <div className="w-full p-4">
        <WidgetPreview 
          config={previewConfig}
          onConfigChange={handleConfigChange}
          onSave={handleSave}
          saving={saving}
        />
      </div>
    </div>
  );
};

export default Step2Customize;