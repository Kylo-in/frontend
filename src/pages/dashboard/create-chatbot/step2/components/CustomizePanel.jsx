import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';

const CustomizePanel = ({ config = {}, onConfigChange, onPreviewChange, onSave, saving, isOpen, onToggle }) => {
  console.log('🔄 CustomizePanel render', { isOpen, 'config.bot_name': config.bot_name });
  
  const [expandedSection, setExpandedSection] = useState('appearance');
  
  // Local state for text inputs - completely isolated from props during typing
  const [localText, setLocalText] = useState({
    bot_name: config.bot_name || '',
    welcome_message: config.welcome_message || '',
    placeholder: config.placeholder || '',
  });
  
  // Track which text fields are currently being edited
  const isEditingRef = useRef({
    bot_name: false,
    welcome_message: false,
    placeholder: false,
  });
  
  // Store last known prop values for comparison
  const lastPropsRef = useRef({
    bot_name: config.bot_name || '',
    welcome_message: config.welcome_message || '',
    placeholder: config.placeholder || '',
  });
  
  // Debounce timers for preview updates
  const debounceTimersRef = useRef({});
  const PREVIEW_DEBOUNCE = 200;
  
  // Initialize local state with prop values
  useEffect(() => {
    setLocalText({
      bot_name: config.bot_name || '',
      welcome_message: config.welcome_message || '',
      placeholder: config.placeholder || '',
    });
    
    lastPropsRef.current = {
      bot_name: config.bot_name || '',
      welcome_message: config.welcome_message || '',
      placeholder: config.placeholder || '',
    };
  }, []); // Run once on mount
  
  // Sync local state when props change (only when not editing)
  useEffect(() => {
    const textFields = ['bot_name', 'welcome_message', 'placeholder'];
    
    textFields.forEach(field => {
      const propValue = config[field] || '';
      const isEditing = isEditingRef.current[field];
      const lastPropValue = lastPropsRef.current[field];
      
      // Only update if prop changed AND we're not currently editing
      if (propValue !== lastPropValue && !isEditing) {
        console.log(`📥 Syncing ${field} from props: "${lastPropValue}" → "${propValue}"`);
        setLocalText(prev => ({ ...prev, [field]: propValue }));
        lastPropsRef.current[field] = propValue;
      }
    });
  }, [config.bot_name, config.welcome_message, config.placeholder]);
  
  // Cleanup timers on unmount
  useEffect(() => {
    return () => {
      Object.values(debounceTimersRef.current).forEach(timer => {
        if (timer) clearTimeout(timer);
      });
    };
  }, []);
  
  const handleTextChange = useCallback((field, value) => {
    console.log(`✍️ Text change: ${field} = "${value}"`);
    
    // Mark as editing
    isEditingRef.current[field] = true;
    
    // Update local state immediately
    setLocalText(prev => ({ ...prev, [field]: value }));
    
    // Debounce preview update
    if (debounceTimersRef.current[field]) {
      clearTimeout(debounceTimersRef.current[field]);
    }
    
    debounceTimersRef.current[field] = setTimeout(() => {
      console.log(`📤 Sending preview update: ${field} = "${value}"`);
      if (onPreviewChange) {
        onPreviewChange(field, value);
      }
      debounceTimersRef.current[field] = null;
    }, PREVIEW_DEBOUNCE);
  }, [onPreviewChange]);
  
  const handleFocus = useCallback((field) => {
    console.log(`🎯 Focus: ${field}`);
    isEditingRef.current[field] = true;
  }, []);
  
  const handleBlur = useCallback((field) => {
    // Small delay to allow click events to fire
    setTimeout(() => {
      console.log(`👋 Blur: ${field}`);
      isEditingRef.current[field] = false;
    }, 150);
  }, []);
  
  const handleSave = useCallback(() => {
    console.log('💾 Save clicked');
    
    // Update parent with text values
    if (onConfigChange) {
      Object.entries(localText).forEach(([field, value]) => {
        const trimmedValue = (value || '').trim();
        const propValue = config[field] || '';
        
        if (trimmedValue !== propValue) {
          console.log(`💾 Saving ${field}: "${propValue}" → "${trimmedValue}"`);
          onConfigChange(field, trimmedValue);
        }
      });
    }
    
    // Save to database
    if (onSave) {
      onSave();
    }
  }, [localText, config, onConfigChange, onSave]);
  
  const toggleSection = useCallback((section) => {
    setExpandedSection(prev => (prev === section ? null : section));
  }, []);
  
  // Memoized Section component
  const Section = useMemo(() => {
    const SectionComponent = React.memo(({ id, icon: Icon, title, children }) => {
      const isExpanded = expandedSection === id;
      
      return (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 transition-all duration-300">
          <button
            type="button"
            onClick={() => toggleSection(id)}
            className="w-full px-6 py-4 flex items-center justify-between hover:bg-gray-50 transition-colors"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center">
                {Icon ? <Icon className="w-5 h-5 text-white" /> : null}
              </div>
              <span className="text-lg font-semibold text-gray-900">{title}</span>
            </div>
            <svg
              className={`w-5 h-5 text-gray-400 transition-transform duration-300 ${isExpanded ? 'rotate-180' : ''}`}
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
            </svg>
          </button>
          {isExpanded && <div className="px-6 pb-6 space-y-6 animate-fadeIn">{children}</div>}
        </div>
      );
    });
    
    SectionComponent.displayName = 'Section';
    return SectionComponent;
  }, [expandedSection, toggleSection]);
  
  // Memoized icon components
  const AvatarIcon = useMemo(() => () => (
    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
    </svg>
  ), []);
  
  const AppearanceIcon = useMemo(() => () => (
    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21a4 4 0 01-4-4V5a2 2 0 012-2h4a2 2 0 012 2v12a4 4 0 01-4 4zm0 0h12a2 2 0 002-2v-4a2 2 0 00-2-2h-2.343M11 7.343l1.657-1.657a2 2 0 012.828 0l2.829 2.829a2 2 0 010 2.828l-8.486 8.485M7 17h.01" />
    </svg>
  ), []);
  
  const PositionIcon = useMemo(() => () => (
    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 5a1 1 0 011-1h14a1 1 0 011 1v2a1 1 0 01-1 1H5a1 1 0 01-1-1V5zM4 13a1 1 0 011-1h6a1 1 0 011 1v6a1 1 0 01-1 1H5a1 1 0 01-1-1v-6zM16 13a1 1 0 011-1h2a1 1 0 011 1v6a1 1 0 01-1 1h-2a1 1 0 01-1-1v-6z" />
    </svg>
  ), []);
  
  const MessagesIcon = useMemo(() => () => (
    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
    </svg>
  ), []);
  
  // Closed state
  if (!isOpen) {
    return (
      <button
        type="button"
        onClick={onToggle}
        className="bg-white border-2 border-gray-300 rounded-2xl shadow-lg px-4 py-3 flex items-center gap-3 hover:bg-gray-50 hover:shadow-xl hover:border-blue-400 transition-all duration-200"
      >
        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center">
          <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21a4 4 0 01-4-4V5a2 2 0 012-2h4a2 2 0 012 2v12a4 4 0 01-4 4zm0 0h12a2 2 0 002-2v-4a2 2 0 00-2-2h-2.343M11 7.343l1.657-1.657a2 2 0 012.828 0l2.829 2.829a2 2 0 010 2.828l-8.486 8.485M7 17h.01" />
          </svg>
        </div>
        <div className="flex flex-col items-start">
          <span className="text-sm font-semibold text-gray-900">Customize</span>
          <span className="text-xs text-gray-500">Widget settings</span>
        </div>
        <svg className="w-5 h-5 text-gray-400 ml-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
        </svg>
      </button>
    );
  }
  
  // Open state
  return (
    <div className="bg-white rounded-2xl shadow-2xl border border-gray-200 w-96 max-h-[580px] flex flex-col overflow-hidden">
      {/* Header */}
      <div className="px-6 pt-6 pb-4 border-b border-gray-100 flex items-center justify-between bg-gradient-to-r from-blue-50 to-purple-50 flex-shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center">
            <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21a4 4 0 01-4-4V5a2 2 0 012-2h4a2 2 0 012 2v12a4 4 0 01-4 4zm0 0h12a2 2 0 002-2v-4a2 2 0 00-2-2h-2.343M11 7.343l1.657-1.657a2 2 0 012.828 0l2.829 2.829a2 2 0 010 2.828l-8.486 8.485M7 17h.01" />
            </svg>
          </div>
          <div>
            <h3 className="text-lg font-semibold text-gray-900">Customize Widget</h3>
            <p className="text-xs text-gray-500">Match your brand perfectly</p>
          </div>
        </div>
        <button
          type="button"
          onClick={onToggle}
          className="p-2 rounded-full hover:bg-white/50 transition-colors"
          aria-label="Close"
        >
          <svg className="w-5 h-5 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
        </button>
      </div>
      
      {/* Scrollable content */}
      <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
        <style>{`
          .flex-1.overflow-y-auto::-webkit-scrollbar { width: 6px; }
          .flex-1.overflow-y-auto::-webkit-scrollbar-thumb { background-color: #CBD5E1; border-radius: 3px; }
          @keyframes fadeIn {
            from { opacity: 0; transform: translateY(-8px); }
            to { opacity: 1; transform: translateY(0); }
          }
          .animate-fadeIn {
            animation: fadeIn 0.2s ease-out;
          }
        `}</style>
        
        {/* Avatar Section */}
        <Section id="avatar" title="Avatar" icon={AvatarIcon}>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-3">Choose Your Bot Avatar</label>
            <div className="grid grid-cols-4 gap-3">
              {['👩‍💼', '👨‍💼', '🤖', '👨‍🎓', '👩‍🔬', '💬', '🎯', '⭐'].map((emoji, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => onConfigChange && onConfigChange('bot_avatar', emoji)}
                  className={`aspect-square rounded-xl border-2 transition-all duration-200 hover:scale-105 flex items-center justify-center text-3xl ${
                    config.bot_avatar === emoji ? 'border-blue-600 bg-blue-50 shadow-md' : 'border-gray-200 bg-white'
                  }`}
                >
                  {emoji}
                </button>
              ))}
            </div>
            <div className="mt-4 p-3 bg-gray-50 rounded-lg border border-gray-200">
              <label className="block text-xs font-medium text-gray-700 mb-2">Or use a custom image URL</label>
              <input
                type="text"
                value={config.bot_avatar || ''}
                onChange={(e) => onConfigChange && onConfigChange('bot_avatar', e.target.value)}
                className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg"
                placeholder="https://..."
              />
            </div>
          </div>
        </Section>
        
        {/* Appearance Section */}
        <Section id="appearance" title="Appearance" icon={AppearanceIcon}>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-3">Theme Mode</label>
            <div className="grid grid-cols-2 gap-3">
              {['light', 'dark'].map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => onConfigChange && onConfigChange('theme', t)}
                  className={`relative h-15 rounded-xl border-2 transition-all duration-200 overflow-hidden ${
                    config.theme === t ? 'border-blue-600 shadow-md' : 'border-gray-200'
                  }`}
                >
                  <div
                    className={`absolute inset-0 ${
                      t === 'dark' ? 'bg-gradient-to-br from-gray-800 to-gray-900' : 'bg-gradient-to-br from-white to-gray-50'
                    }`}
                  />
                  <div className="relative h-full flex flex-col items-center justify-center py-6">
                    <span className={`text-sm font-medium ${t === 'dark' ? 'text-white' : 'text-gray-900'}`}>
                      {t.charAt(0).toUpperCase() + t.slice(1)}
                    </span>
                  </div>
                </button>
              ))}
            </div>
            
            <div className="space-y-4 mt-6">
              <h4 className="text-sm font-medium text-gray-900">Brand Colors</h4>
              {[
                { key: 'primary_color', label: 'Primary Color' },
                { key: 'button_color', label: 'Button Color' },
                { key: 'header_text_color', label: 'Header Text' },
              ].map((item) => (
                <div key={item.key} className="p-4 bg-gray-50 rounded-xl border border-gray-200">
                  <div className="flex items-center justify-between mb-2">
                    <label className="block text-sm font-medium text-gray-900">{item.label}</label>
                    <input
                      type="color"
                      value={config[item.key] || '#0066FF'}
                      onChange={(e) => onConfigChange && onConfigChange(item.key, e.target.value)}
                      className="h-12 w-12 rounded-lg border-2 cursor-pointer"
                    />
                  </div>
                  <input
                    type="text"
                    value={config[item.key] || ''}
                    onChange={(e) => onConfigChange && onConfigChange(item.key, e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg font-mono"
                    placeholder="#0066FF"
                  />
                </div>
              ))}
            </div>
          </div>
        </Section>
        
        {/* Position Section */}
        <Section id="position" title="Position & Layout" icon={PositionIcon}>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-3">Widget Position</label>
            <div className="grid grid-cols-2 gap-3">
              {[
                { value: 'bottom-right', label: 'Bottom Right', icon: '↘️' },
                { value: 'bottom-left', label: 'Bottom Left', icon: '↙️' },
              ].map((pos) => (
                <button
                  key={pos.value}
                  type="button"
                  onClick={() => onConfigChange && onConfigChange('position', pos.value)}
                  className={`px-4 py-2 rounded-xl border-2 transition-colors ${
                    config.position === pos.value ? 'border-blue-600 bg-blue-50' : 'border-gray-200 bg-white hover:bg-gray-50'
                  }`}
                >
                  <div className="text-2xl mb-1">{pos.icon}</div>
                  <div className={`text-sm font-medium ${
                    config.position === pos.value ? 'text-blue-700' : 'text-gray-700'
                  }`}>
                    {pos.label}
                  </div>
                </button>
              ))}
            </div>
          </div>
        </Section>
        
        {/* Messages Section - Text Inputs */}
        <Section id="messages" title="Messages & Text" icon={MessagesIcon}>
          <div className="space-y-6">
            {/* Bot Name */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Bot Name</label>
              <input
                type="text"
                value={localText.bot_name}
                onFocus={() => handleFocus('bot_name')}
                onBlur={() => handleBlur('bot_name')}
                onChange={(e) => handleTextChange('bot_name', e.target.value)}
                className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all"
                placeholder="AI Assistant"
              />
              <p className="mt-2 text-xs text-gray-400">Preview updates as you type</p>
            </div>
            
            {/* Welcome Message */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Welcome Message</label>
              <textarea
                value={localText.welcome_message}
                onFocus={() => handleFocus('welcome_message')}
                onBlur={() => handleBlur('welcome_message')}
                onChange={(e) => handleTextChange('welcome_message', e.target.value)}
                rows={3}
                className="w-full px-4 py-3 border border-gray-300 rounded-xl resize-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all"
                placeholder="Hi! How can I help you today?"
              />
              <div className="mt-2 flex justify-between">
                <p className="text-xs text-gray-400">Preview updates as you type</p>
                <p className="text-xs text-gray-500">{localText.welcome_message.length} characters</p>
              </div>
            </div>
            
            {/* Input Placeholder */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Input Placeholder</label>
              <input
                type="text"
                value={localText.placeholder}
                onFocus={() => handleFocus('placeholder')}
                onBlur={() => handleBlur('placeholder')}
                onChange={(e) => handleTextChange('placeholder', e.target.value)}
                className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all"
                placeholder="Type your message..."
              />
              <p className="mt-2 text-xs text-gray-400">Preview updates as you type</p>
            </div>
            
            {/* Show Branding Toggle */}
            <div className="flex items-center justify-between p-4 bg-gray-50 rounded-xl border border-gray-200">
              <div>
                <div className="text-sm font-medium text-gray-900">Show Branding</div>
                <p className="text-xs text-gray-500 mt-1">Display "Powered by Kylo" badge</p>
              </div>
              <button
                type="button"
                onClick={() => onConfigChange && onConfigChange('show_branding', !config.show_branding)}
                className={`relative inline-flex h-7 w-12 items-center rounded-full transition-colors ${
                  config.show_branding ? 'bg-blue-600' : 'bg-gray-300'
                }`}
              >
                <span
                  className={`inline-block h-5 w-5 transform rounded-full bg-white transition-transform shadow-sm ${
                    config.show_branding ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>
          </div>
        </Section>
      </div>
      
      {/* Save Button */}
      <div className="px-6 py-4 border-t border-gray-100 bg-white flex-shrink-0">
        <button
          type="button"
          onClick={handleSave}
          disabled={saving}
          className="w-full py-3.5 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-2xl font-semibold disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 hover:opacity-90 transition-opacity"
        >
          {saving ? (
            <>
              <svg className="w-5 h-5 animate-spin" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
              </svg>
              Saving Changes...
            </>
          ) : (
            <>
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" />
              </svg>
              Save to Database
            </>
          )}
        </button>
      </div>
    </div>
  );
};

export default React.memo(CustomizePanel);