import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useParams } from 'react-router-dom';
import {
  getChatbotById,
  getChatbotWebsite,
  getEmbedConfig,
  updateWidgetConfig,
} from '../../../../api/chatbotAPI';

import WidgetLoading from './components/WidgetLoading';
import TrainingRequired from './components/TrainingRequired';
import WidgetHeader from './components/WidgetHeader';
import WidgetPreview from './components/WidgetPreview';

const Step2Customize = () => {
  console.log('🔄 Step2Customize render');
  
  const { chatbotId } = useParams();
  const [chatbot, setChatbot] = useState(null);
  const [websiteData, setWebsiteData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [embedEnabled, setEmbedEnabled] = useState(true);
  const [embedToken, setEmbedToken] = useState(null);
  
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

  // Track if config update is from save operation
  const isSavingRef = useRef(false);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);

        const chatbotData = await getChatbotById(chatbotId);
        const websiteResponse = await getChatbotWebsite(chatbotId);
        const embedData = await getEmbedConfig(chatbotId);

        const mergedChatbot = {
          ...chatbotData,
          embed_token: embedData.chatbot.embed_token,
          is_embed_enabled: embedData.chatbot.is_embed_enabled,
        };

        setChatbot(mergedChatbot);
        setEmbedEnabled(embedData.chatbot.is_embed_enabled);
        setEmbedToken(embedData.chatbot.embed_token);

        if (Array.isArray(websiteResponse) && websiteResponse.length > 0) {
          const website = websiteResponse[0];
          setWebsiteData(website);

          if (website.has_embeddings) {
            setChatbot(prev => ({ ...prev, has_embeddings: true }));
          }
        }

        if (embedData.configuration) {
          setConfig(prev => ({ ...prev, ...embedData.configuration }));
        } else if (chatbotData.widget_config) {
          setConfig(prev => ({ ...prev, ...chatbotData.widget_config }));
        }
      } catch (error) {
        console.error('Failed to fetch chatbot data:', error);
      } finally {
        setLoading(false);
      }
    };

    if (chatbotId) {
      fetchData();
    }
  }, [chatbotId]);

  /**
   * Handle config changes for ALL fields
   * BUT uses a callback pattern to avoid re-renders during typing
   */
  const handleConfigChange = (key, value) => {
    console.log(`🔧 handleConfigChange called: ${key} =`, value);
    
    setConfig(prev => {
      // Create new object only if value actually changed
      if (prev[key] === value) {
        console.log(`⏭️ Skipping update - value unchanged for ${key}`);
        return prev;
      }
      
      console.log(`✅ Updating config.${key}:`, prev[key], '→', value);
      return { ...prev, [key]: value };
    });
  };

  /**
   * Handle save - updates ALL fields including text fields
   */
  const handleSave = async () => {
    setSaving(true);
    isSavingRef.current = true;

    try {
      await updateWidgetConfig(chatbotId, config);
      console.log('✅ Saved widget config:', config);
    } catch (error) {
      console.error('Failed to save config:', error);
    } finally {
      setSaving(false);
      isSavingRef.current = false;
    }
  };

  // MOVE useMemo HERE - before any conditional returns!
  const previewConfig = useMemo(() => ({
    ...config,
    token: embedToken,
    widgetUrl: widgetJsUrl,
    websiteUrl: websiteData?.base_url || chatbot?.base_url,
  }), [config, embedToken, widgetJsUrl, websiteData, chatbot]);

  // Conditional returns AFTER all hooks
  if (loading) return <WidgetLoading />;

  if (!chatbot?.has_embeddings && !websiteData?.has_embeddings) {
    return <TrainingRequired chatbotId={chatbotId} />;
  }

  return (
    <div className="bg-gray-50">
      <WidgetHeader
        chatbot={chatbot}
        websiteData={websiteData}
        embedEnabled={embedEnabled}
        onToggleEmbed={() => setEmbedEnabled(prev => !prev)}
      />

      <div className="w-full">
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