// src/pages/dashboard/create-chatbot/step2/Step2Customize.jsx

import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useParams } from 'react-router-dom';
import {
  getChatbotById,
  getChatbotWebsite,
  getEmbedConfig,
  updateWidgetConfig,
  fetchAvailableAvatars,
  assignAvatarToChatbot,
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

  // Avatar state
  const [availableAvatars, setAvailableAvatars] = useState([]);
  const [loadingAvatars, setLoadingAvatars] = useState(true);
  const [currentAvatarId, setCurrentAvatarId] = useState(null);
  const [initialAvatarId, setInitialAvatarId] = useState(null);

  const apiBase = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000/api/v1";
  const cleanBase = apiBase.replace(/\/$/, "");
  const widgetJsUrl = `${cleanBase}/chatbots/widget/v1/widget.js`;

  // ✅ FIXED: Proper default config with secondary_color
  const [config, setConfig] = useState({
    position: 'bottom-right',
    primary_color: '#0066FF',
    secondary_color: '#0066FF',  // ✅ Must be present
    header_text_color: '#FFFFFF',
    welcome_message: 'Hi! How can I help you today?',
    placeholder: 'Type your message...',
    bot_name: 'AI Assistant',
    bot_avatar: '',
    show_branding: true,
    theme: 'light',
    avatar_id: null,
  });

  const hasInitializedRef = useRef(false);
  const isSavingRef = useRef(false);

  // Fetch available avatars
  useEffect(() => {
    const loadAvatars = async () => {
      try {
        setLoadingAvatars(true);
        const avatars = await fetchAvailableAvatars();
        setAvailableAvatars(avatars);
        console.log('✅ Loaded avatars:', avatars);
      } catch (error) {
        console.error('❌ Failed to fetch avatars:', error);
        setAvailableAvatars([]);
      } finally {
        setLoadingAvatars(false);
      }
    };

    loadAvatars();
  }, []);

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

        const [chatbotData, websiteResponse, embedData] = await Promise.all([
          getChatbotById(chatbotId),
          getChatbotWebsite(chatbotId),
          getEmbedConfig(chatbotId)
        ]);

        const mergedChatbot = {
          ...chatbotData,
          embed_token: embedData.chatbot.embed_token,
          is_embed_enabled: embedData.chatbot.is_embed_enabled,
        };

        setChatbot(mergedChatbot);
        setEmbedEnabled(embedData.chatbot.is_embed_enabled);
        setEmbedToken(embedData.chatbot.embed_token);

        // Extract and set both current and initial avatar ID
        if (chatbotData.avatar && chatbotData.avatar.id) {
          console.log('✅ Current avatar ID:', chatbotData.avatar.id);
          setCurrentAvatarId(chatbotData.avatar.id);
          setInitialAvatarId(chatbotData.avatar.id);
        }

        if (Array.isArray(websiteResponse) && websiteResponse.length > 0) {
          const website = websiteResponse[0];
          setWebsiteData(website);

          if (website.has_embeddings) {
            setChatbot(prev => ({ ...prev, has_embeddings: true }));
          }
        }

        if (!hasInitializedRef.current) {
          const loadedConfig = embedData.configuration || chatbotData.widget_config || {};

          console.log('🔍 Raw loaded config:', loadedConfig);

          // Set bot_avatar from chatbot's avatar if not in config
          if (!loadedConfig.bot_avatar && chatbotData.avatar_url) {
            loadedConfig.bot_avatar = chatbotData.avatar_url;
          }

          // Set avatar_id from chatbot data
          if (chatbotData.avatar && chatbotData.avatar.id) {
            loadedConfig.avatar_id = chatbotData.avatar.id;
          }

          // ✅ MIGRATION: Handle old button_color to new secondary_color
          if (loadedConfig.button_color && !loadedConfig.secondary_color) {
            loadedConfig.secondary_color = loadedConfig.button_color;
            delete loadedConfig.button_color;
            console.log('🔄 Migrated button_color to secondary_color:', loadedConfig.secondary_color);
          }

          // ✅ ENSURE secondary_color exists (fallback to primary_color)
          if (!loadedConfig.secondary_color && loadedConfig.primary_color) {
            loadedConfig.secondary_color = loadedConfig.primary_color;
            console.log('🔄 Set secondary_color from primary_color:', loadedConfig.secondary_color);
          }

          // ✅ Final fallback to default
          if (!loadedConfig.secondary_color) {
            loadedConfig.secondary_color = '#0066FF';
            console.log('🔄 Set secondary_color to default: #0066FF');
          }

          setConfig(prev => {
            const newConfig = { ...prev, ...loadedConfig };
            console.log('✅ Final initialized config:', newConfig);
            return newConfig;
          });

          hasInitializedRef.current = true;
        }
      } catch (error) {
        console.error('Failed to fetch chatbot data:', error);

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
   * Handle config changes
   * Handle avatar selection and update preview immediately
   */
  const handleConfigChange = (key, value) => {
    if (isSavingRef.current) {
      return;
    }

    console.log(`🔧 Config change: ${key} = ${value}`);

    // When avatar_id changes, also update bot_avatar URL for preview
    if (key === 'avatar_id') {
      setCurrentAvatarId(value);

      // Find the selected avatar and update bot_avatar URL
      const selectedAvatar = availableAvatars.find(a => a.id === value);
      if (selectedAvatar) {
        console.log('🖼️ Avatar selected, updating bot_avatar:', selectedAvatar.image_url);
        setConfig(prev => ({
          ...prev,
          avatar_id: value,
          bot_avatar: selectedAvatar.image_url,
        }));
        return;
      }
    }

    setConfig(prev => {
      if (prev[key] === value) {
        return prev;
      }

      const newConfig = { ...prev, [key]: value };
      console.log(`✅ Config updated - ${key}:`, value);
      return newConfig;
    });
  };

  /**
   * Handle save
   * Save avatar via separate API call + widget config
   */
  const handleSave = async () => {
    if (!chatbotId) {
      console.error('Cannot save: No chatbot ID');
      throw new Error('No chatbot ID available');
    }

    setSaving(true);
    isSavingRef.current = true;

    try {
      // Save avatar assignment if changed
      if (config.avatar_id && config.avatar_id !== initialAvatarId) {
        console.log('💾 Saving avatar assignment:', config.avatar_id);
        await assignAvatarToChatbot(chatbotId, config.avatar_id);
        setInitialAvatarId(config.avatar_id);
        console.log('✅ Avatar assigned successfully');
      }

      // ✅ FIXED: Ensure secondary_color is included in save
      const configToSave = {
        ...config,
        // Ensure secondary_color is always present
        secondary_color: config.secondary_color || config.primary_color || '#0066FF'
      };

      // ✅ CLEANUP: Remove old button_color if it exists
      if (configToSave.button_color) {
        delete configToSave.button_color;
      }

      console.log('💾 Saving widget config:', configToSave);

      const response = await updateWidgetConfig(chatbotId, configToSave);

      console.log('✅ Save response:', response);
      console.log('✅ Successfully saved all changes');
      setError(null);

      // ✅ Return success - important for feedback
      return response;

    } catch (error) {
      console.error('❌ Failed to save config:', error);
      console.error('❌ Error details:', error.response?.data);

      if (!handleError(error)) {
        setError('Failed to save configuration. Please try again.');
      }

      // ✅ Re-throw error so CustomizePanel catches it
      throw error;

    } finally {
      setSaving(false);
      isSavingRef.current = false;
    }
  };

  // Memoize preview config
  const previewConfig = useMemo(() => ({
    ...config,
    token: embedToken,
    widgetUrl: widgetJsUrl,
    websiteUrl: websiteData?.base_url || chatbot?.base_url,
  }), [config, embedToken, widgetJsUrl, websiteData, chatbot]);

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
          availableAvatars={availableAvatars}
          loadingAvatars={loadingAvatars}
          currentAvatarId={currentAvatarId}
        />
      </div>
    </div>
  );
};

export default Step2Customize;