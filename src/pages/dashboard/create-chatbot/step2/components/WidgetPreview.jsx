import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { ExternalLink, Globe } from 'lucide-react';
import CustomizePanel from './CustomizePanel';

const makeIframeHtml = ({ widgetJsUrl, token, websiteUrl }) => {
  const scriptUrl = widgetJsUrl || '';
  const tokenEscaped = (token || '').replace(/'/g, "\\'");

  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Widget Preview</title>
    <style>html,body{height:100%;margin:0}#website-frame{width:100%;height:100%;border:0;display:block}</style>
  </head>
  <body>
    ${websiteUrl ? `<iframe id="website-frame" src="${websiteUrl}" sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox"></iframe>` : `<div style="height:100%;display:flex;align-items:center;justify-content:center;background:linear-gradient(135deg,#f5f7fa,#e4e9f2)"><div style="padding:32px;max-width:28rem;text-align:center;"><div style="height:32px;background:rgba(255,255,255,0.5);border-radius:8px;margin-bottom:12px;"></div><div style="height:24px;background:rgba(255,255,255,0.5);border-radius:8px;width:75%;margin:0 auto 12px;"></div><div style="height:24px;background:rgba(255,255,255,0.5);border-radius:8px;width:66%;margin:0 auto;"></div><p style="color:#9ca3af;margin-top:24px;">Your website content</p></div></div>`}

    <script>
      (function(){
        const DASHBOARD_SOURCE = 'kylo-dashboard';
        window.addEventListener('message', (event) => {
          if (!event.data || typeof event.data !== 'object') return;

          if (event.data.type === 'kylo_update_config' && event.data.source !== DASHBOARD_SOURCE) {
            try {
              const widgetIframe = document.getElementById('kylo-chatbot-iframe');
              if (widgetIframe && widgetIframe.contentWindow) {
                widgetIframe.contentWindow.postMessage(Object.assign({}, event.data, { forwardedFrom: DASHBOARD_SOURCE }), '*');
              }
            } catch (e) {}

            window.postMessage(Object.assign({}, event.data, { forwardedFrom: DASHBOARD_SOURCE }), '*');
          }
        });

        (function(w,d,s,o,js,fjs){
          w['KyloWidget']=o; w[o]=w[o]||function(){ (w[o].q=w[o].q||[]).push(arguments) };
          js = d.createElement(s);
          fjs = d.getElementsByTagName(s)[0];
          js.id = o; js.src = '${scriptUrl}'; js.async = 1;
          js.onload = function(){ window.parent.postMessage({ type: 'kylo-script-loaded' }, '*'); };
          js.onerror = function(){ window.parent.postMessage({ type: 'kylo-script-error' }, '*'); };
          fjs && fjs.parentNode.insertBefore(js, fjs);
        }(window, document, 'script', 'kylo'));

        var initTimer = setInterval(function(){
          if (typeof kylo === 'function'){
            try { kylo('init', { token: '${tokenEscaped}' }); } catch(e){}
            clearInterval(initTimer);
          }
        }, 250);
      })();
    </script>
  </body>
</html>`;
};

const WidgetPreview = ({ 
  config = {}, 
  onConfigChange, 
  onSave, 
  saving,
  availableAvatars = [],
  loadingAvatars = false,
  currentAvatarId = null
}) => {
  const iframeRef = useRef(null);
  const panelWrapperRef = useRef(null);
  const [scriptLoaded, setScriptLoaded] = useState(false);
  const [error, setError] = useState(null);
  const [isPanelOpen, setIsPanelOpen] = useState(false);

  const handleTogglePanel = useCallback(() => {
    setIsPanelOpen(prev => !prev);
  }, []);

  const iframeHtml = useMemo(() => 
    makeIframeHtml({ 
      widgetJsUrl: config.widgetUrl, 
      token: config.token, 
      websiteUrl: config.websiteUrl 
    }), 
    [config.widgetUrl, config.token, config.websiteUrl]
  );

  // Position panel opposite side of widget
  useEffect(() => {
    const wrapper = panelWrapperRef.current;
    if (!wrapper) return;
    
    const position = config.position || 'bottom-right';
    if (position.includes('left')) {
      wrapper.style.right = '1rem';
      wrapper.style.left = '';
    } else {
      wrapper.style.left = '1rem';
      wrapper.style.right = '';
    }
  }, [config.position]);

  // Update iframe srcdoc
  useEffect(() => {
    const iframe = iframeRef.current;
    if (!iframe) return;
    
    try {
      iframe.srcdoc = iframeHtml;
      setScriptLoaded(false);
      setError(null);
    } catch (e) {
      console.error('Failed to set srcdoc', e);
      setError('Failed to render preview');
    }
  }, [iframeHtml]);

  // Listen for widget script load messages
  useEffect(() => {
    const handleMessage = (event) => {
      if (!event.data || typeof event.data !== 'object') return;
      
      if (event.data.type === 'kylo-script-loaded') {
        setScriptLoaded(true);
        setError(null);
      }
      
      if (event.data.type === 'kylo-script-error') {
        setError('Failed to load widget script');
        setScriptLoaded(false);
      }
    };
    
    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, []);

  // Send config updates to widget
  const sendConfigToWidget = useCallback((customizableConfig) => {
    const payload = {
      type: 'kylo_update_config',
      config: customizableConfig,
      source: 'kylo-dashboard'
    };

    const iframe = iframeRef.current;
    
    console.log('📡 Sending config to widget:', customizableConfig);
    
    try {
      if (iframe && iframe.contentWindow) {
        iframe.contentWindow.postMessage(payload, '*');
      }
    } catch (e) {
      console.warn('postMessage to iframe failed', e);
    }
    
    try {
      window.postMessage(payload, '*');
    } catch (e) {
      console.warn('window.postMessage failed', e);
    }
  }, []);

  // Handle preview changes (real-time updates)
  const handlePreviewChange = useCallback((key, value) => {
    console.log(`📡 Preview change: ${key} =`, value);
    
    const customizableConfig = {
      bot_avatar: config.bot_avatar,
      bot_name: config.bot_name,
      secondary_color: config.secondary_color || config.primary_color,
      header_text_color: config.header_text_color,
      placeholder: config.placeholder,
      position: config.position,
      primary_color: config.primary_color,
      show_branding: config.show_branding,
      theme: config.theme,
      welcome_message: config.welcome_message,
      avatar_id: config.avatar_id,
    };

    if (key) {
      customizableConfig[key] = value;
    }

    sendConfigToWidget(customizableConfig);
  }, [config, sendConfigToWidget]);

  // Sync full config when it changes
  useEffect(() => {
    if (!scriptLoaded) return;

    const customizableConfig = {
      bot_avatar: config.bot_avatar,
      bot_name: config.bot_name,
      secondary_color: config.secondary_color || config.primary_color,
      header_text_color: config.header_text_color,
      placeholder: config.placeholder,
      position: config.position,
      primary_color: config.primary_color,
      show_branding: config.show_branding,
      theme: config.theme,
      welcome_message: config.welcome_message,
      avatar_id: config.avatar_id,
    };

    sendConfigToWidget(customizableConfig);
  }, [
    scriptLoaded,
    config.bot_avatar,
    config.bot_name,
    config.secondary_color,
    config.header_text_color,
    config.placeholder,
    config.position,
    config.primary_color,
    config.show_branding,
    config.theme,
    config.welcome_message,
    config.avatar_id,
    sendConfigToWidget
  ]);

  const stableConfig = useMemo(() => ({
    bot_avatar: config.bot_avatar,
    bot_name: config.bot_name,
    secondary_color: config.secondary_color || config.primary_color,
    header_text_color: config.header_text_color,
    placeholder: config.placeholder,
    position: config.position,
    primary_color: config.primary_color,
    show_branding: config.show_branding,
    theme: config.theme,
    welcome_message: config.welcome_message,
    avatar_id: config.avatar_id,
  }), [
    config.bot_avatar,
    config.bot_name,
    config.secondary_color,
    config.header_text_color,
    config.placeholder,
    config.position,
    config.primary_color,
    config.show_branding,
    config.theme,
    config.welcome_message,
    config.avatar_id,
  ]);

  return (
    <div className="bg-gray-50 rounded-2xl border border-gray-200 p-4 lg:p-5">
      <div className="flex items-center justify-between mb-3">
        <div>
          <h3 className="text-sm font-semibold text-gray-900">Live Preview</h3>
          <p className="text-xs text-gray-500 flex items-center gap-1">
            {config.websiteUrl ? (
              <>
                <Globe className="w-3 h-3" />
                {config.websiteUrl}
              </>
            ) : (
              '✨ Real-time preview - changes apply instantly'
            )}
          </p>
        </div>
        
        <div className="flex items-center gap-2">
          {config.websiteUrl && (
            <button
              onClick={() => window.open(config.websiteUrl, '_blank')}
              className="flex items-center gap-1 px-2 py-1 text-xs font-medium text-blue-700 bg-blue-50 rounded"
              title="Open website in new tab"
            >
              <ExternalLink className="w-3 h-3" />
              Visit
            </button>
          )}
          
          {scriptLoaded && !error && (
            <span className="px-2 py-0.5 text-xs font-medium text-green-700 bg-green-50 rounded">
              ✓ Widget Loaded
            </span>
          )}
          
          {error && (
            <span className="px-2 py-0.5 text-xs font-medium text-red-700 bg-red-50 rounded">
              {error}
            </span>
          )}
        </div>
      </div>

      <div className="relative bg-white rounded-xl border border-gray-200 overflow-visible" style={{ height: '600px' }}>
        <div className="absolute inset-0 overflow-hidden rounded-xl">
          <iframe
            ref={iframeRef}
            title="Widget Preview"
            className="w-full h-full border-0 block"
            sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox"
          />
        </div>

        <div
          ref={panelWrapperRef}
          className="absolute"
          style={{
            zIndex: 99999,
            top: '1rem',
            transition: 'left 220ms ease, right 220ms ease',
            pointerEvents: 'auto'
          }}
        >
          <CustomizePanel
            config={stableConfig}
            onConfigChange={onConfigChange}
            onPreviewChange={handlePreviewChange}
            onSave={onSave}
            saving={saving}
            isOpen={isPanelOpen}
            onToggle={handleTogglePanel}
            availableAvatars={availableAvatars}
            loadingAvatars={loadingAvatars}
            currentAvatarId={currentAvatarId}
          />
        </div>
      </div>

      {!config.websiteUrl && (
        <div className="mt-3 p-3 bg-blue-50 border border-blue-200 rounded-lg">
          <p className="text-xs text-blue-800">
            <strong>💡 Live Preview:</strong> Changes here only preview the widget. Click &quot;Save to Database&quot; to persist changes.
          </p>
        </div>
      )}
    </div>
  );
};

export default React.memo(WidgetPreview);