// src/pages/dashboard/create-chatbot/step2/components/WidgetPreview.jsx
import React, { useState, useEffect, useRef } from 'react';
import { ExternalLink, Globe } from 'lucide-react';
import CustomizePanel from './CustomizePanel';

const WidgetPreview = ({ config, onConfigChange, onSave, saving }) => {
  const [scriptLoaded, setScriptLoaded] = useState(false);
  const [error, setError] = useState(null);
  const [isPanelOpen, setIsPanelOpen] = useState(false);
  const iframeRef = useRef(null);
  const scriptLoadedRef = useRef(false);

  useEffect(() => {
    setScriptLoaded(false);
    setError(null);
    scriptLoadedRef.current = false;

    if (!config.token) {
      setError('No chatbot token provided');
      return;
    }

    const widgetJsUrl =
      config.widgetUrl ||
      `${window.location.origin}/widget/v1/widget.js`;

    const websiteUrl = config.websiteUrl;
    
    const iframeContent = websiteUrl
      ? `
      <!doctype html>
      <html lang="en">
        <head>
          <meta charset="UTF-8" />
          <meta name="viewport" content="width=device-width, initial-scale=1.0" />
          <title>Widget Preview</title>
          <style>
            * {
              margin: 0;
              padding: 0;
              box-sizing: border-box;
            }
            html, body {
              width: 100%;
              height: 100%;
              overflow: hidden;
            }
            #website-frame {
              width: 100%;
              height: 100%;
              border: none;
              display: block;
            }
          </style>
        </head>
        <body>
          <iframe 
            id="website-frame" 
            src="${websiteUrl}"
            sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox"
          ></iframe>

          <script>
            (function(w,d,s,o,f,js,fjs){
              w['KyloWidget']=o;
              w[o]=w[o]||function(){ (w[o].q=w[o].q||[]).push(arguments) };
              js = d.createElement(s);
              fjs = d.getElementsByTagName(s)[0];
              js.id = o;
              js.src = '${widgetJsUrl}';
              js.async = 1;
              js.onload = function() {
                window.parent.postMessage({ type: 'kylo-script-loaded' }, '*');
              };
              js.onerror = function() {
                window.parent.postMessage({ type: 'kylo-script-error' }, '*');
              };
              fjs.parentNode.insertBefore(js, fjs);
            }(window, document, 'script', 'kylo'));

            kylo('init', {
              token: '${config.token}'
            });
          </script>
        </body>
      </html>
    `
      : `
      <!doctype html>
      <html lang="en">
        <head>
          <meta charset="UTF-8" />
          <meta name="viewport" content="width=device-width, initial-scale=1.0" />
          <title>Widget Preview</title>
          <style>
            * {
              margin: 0;
              padding: 0;
              box-sizing: border-box;
            }
            html, body {
              width: 100%;
              height: 100%;
              overflow: hidden;
            }
            body {
              background: linear-gradient(135deg, #f5f7fa 0%, #e4e9f2 100%);
              position: relative;
              display: flex;
              align-items: center;
              justify-content: center;
            }
            body::before {
              content: '';
              position: absolute;
              top: 40px;
              left: 40px;
              width: 128px;
              height: 128px;
              background: rgba(59, 130, 246, 0.1);
              border-radius: 50%;
              filter: blur(50px);
            }
            body::after {
              content: '';
              position: absolute;
              bottom: 40px;
              right: 40px;
              width: 160px;
              height: 160px;
              background: rgba(168, 85, 247, 0.1);
              border-radius: 50%;
              filter: blur(50px);
            }
            .content {
              position: relative;
              z-index: 1;
              display: flex;
              flex-direction: column;
              align-items: center;
              gap: 12px;
              padding: 32px;
              max-width: 28rem;
            }
            .skeleton {
              background: rgba(255, 255, 255, 0.5);
              border-radius: 8px;
              animation: pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite;
              width: 100%;
            }
            .skeleton-1 { height: 32px; }
            .skeleton-2 { height: 24px; width: 75%; }
            .skeleton-3 { height: 24px; width: 66.666667%; }
            @keyframes pulse {
              0%, 100% { opacity: 1; }
              50% { opacity: 0.5; }
            }
            .label {
              color: #9ca3af;
              font-size: 14px;
              margin-top: 32px;
            }
          </style>
        </head>
        <body>
          <div class="content">
            <div class="skeleton skeleton-1"></div>
            <div class="skeleton skeleton-2"></div>
            <div class="skeleton skeleton-3"></div>
            <p class="label">Your website content</p>
          </div>

          <script>
            (function(w,d,s,o,f,js,fjs){
              w['KyloWidget']=o;
              w[o]=w[o]||function(){ (w[o].q=w[o].q||[]).push(arguments) };
              js = d.createElement(s);
              fjs = d.getElementsByTagName(s)[0];
              js.id = o;
              js.src = '${widgetJsUrl}';
              js.async = 1;
              js.onload = function() {
                window.parent.postMessage({ type: 'kylo-script-loaded' }, '*');
              };
              js.onerror = function() {
                window.parent.postMessage({ type: 'kylo-script-error' }, '*');
              };
              fjs.parentNode.insertBefore(js, fjs);
            }(window, document, 'script', 'kylo'));

            kylo('init', {
              token: '${config.token}'
            });
          </script>
        </body>
      </html>
    `;

    const iframe = iframeRef.current;
    if (iframe) {
      iframe.srcdoc = iframeContent;
    }
  }, [config.token, config.widgetUrl, config.websiteUrl]);

  useEffect(() => {
    const handleMessage = event => {
      if (event.data?.type === 'kylo-script-loaded') {
        if (!scriptLoadedRef.current) {
          scriptLoadedRef.current = true;
          setScriptLoaded(true);
          setError(null);
        }
      } else if (event.data?.type === 'kylo-script-error') {
        setError('Failed to load widget script');
        setScriptLoaded(false);
      }
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, []);

  const websiteUrl = config.websiteUrl;

  return (
    <div className="bg-gray-50 rounded-2xl border border-gray-200 p-4 lg:p-5">
      <div className="flex items-center justify-between mb-3">
        <div>
          <h3 className="text-sm font-semibold text-gray-900">Live Preview</h3>
          <p className="text-xs text-gray-500 flex items-center gap-1">
            {websiteUrl ? (
              <>
                <Globe className="w-3 h-3" />
                {websiteUrl}
              </>
            ) : (
              'Real embedded chatbot widget'
            )}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {websiteUrl && (
            <button
              onClick={() => window.open(websiteUrl, '_blank')}
              className="flex items-center gap-1 px-2 py-1 text-xs font-medium text-blue-700 bg-blue-50 rounded hover:bg-blue-100 transition-colors"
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

      {/* Preview Container with proper stacking context */}
      <div className="relative bg-white rounded-xl border border-gray-200 overflow-visible" style={{ height: '600px' }}>
        {/* Iframe */}
        <div className="absolute inset-0 overflow-hidden rounded-xl">
          <iframe
            ref={iframeRef}
            title="Widget Preview"
            className="w-full h-full border-0 block"
            sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox"
          />
        </div>

        {/* Customize Panel - Positioned inside with proper z-index */}
        <div 
          className="absolute left-4 top-4"
          style={{ 
            zIndex: 99999,
            maxHeight: 'calc(100% - 2rem)',
            overflowY: 'auto'
          }}
        >
          <CustomizePanel
            config={config}
            onConfigChange={onConfigChange}
            onSave={onSave}
            saving={saving}
            isOpen={isPanelOpen}
            onToggle={() => setIsPanelOpen(prev => !prev)}
          />
        </div>
      </div>

      {!websiteUrl && (
        <div className="mt-3 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
          <p className="text-xs text-yellow-800">
            <strong>Note:</strong> No website URL configured. Add a base_url to see your actual website with the widget overlay.
          </p>
        </div>
        )}
    </div>
  );
};

export default WidgetPreview;