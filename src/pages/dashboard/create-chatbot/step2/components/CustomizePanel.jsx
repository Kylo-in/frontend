import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';

const CustomizePanel = ({ 
  config = {}, 
  onConfigChange, 
  onPreviewChange, 
  onSave, 
  saving, 
  isOpen, 
  onToggle,
  availableAvatars = [],
  loadingAvatars = false,
  currentAvatarId = null
}) => {
  const [expandedSection, setExpandedSection] = useState('avatar');
  const [imageErrors, setImageErrors] = useState(new Set());
  const [saveStatus, setSaveStatus] = useState(null); // 'success' or 'error'
  const [hasChanges, setHasChanges] = useState(false);
  
  const [localText, setLocalText] = useState({
    bot_name: config.bot_name || '',
    welcome_message: config.welcome_message || '',
    placeholder: config.placeholder || '',
  });
  
  // Store initial config to compare against
  const initialConfigRef = useRef({
    bot_name: config.bot_name || '',
    welcome_message: config.welcome_message || '',
    placeholder: config.placeholder || '',
    primary_color: config.primary_color || '#2563eb',
    secondary_color: config.secondary_color || '#2563eb',
    position: config.position || 'bottom-right',
    avatar_id: config.avatar_id || null,
    bot_avatar: config.bot_avatar || '',
  });
  
  const isEditingRef = useRef({
    bot_name: false,
    welcome_message: false,
    placeholder: false,
  });
  
  const lastPropsRef = useRef({
    bot_name: config.bot_name || '',
    welcome_message: config.welcome_message || '',
    placeholder: config.placeholder || '',
  });
  
  const debounceTimersRef = useRef({});
  const PREVIEW_DEBOUNCE = 200;
  
  // Initialize local text state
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
    
    // Update initial config when component mounts or config is loaded from DB
    initialConfigRef.current = {
      bot_name: config.bot_name || '',
      welcome_message: config.welcome_message || '',
      placeholder: config.placeholder || '',
      primary_color: config.primary_color || '#2563eb',
      secondary_color: config.secondary_color || '#2563eb',
      position: config.position || 'bottom-right',
      avatar_id: config.avatar_id || null,
      bot_avatar: config.bot_avatar || '',
    };
  }, []);
  
  // Sync props to local state when not editing
  useEffect(() => {
    const textFields = ['bot_name', 'welcome_message', 'placeholder'];
    
    textFields.forEach(field => {
      const propValue = config[field] || '';
      const isEditing = isEditingRef.current[field];
      const lastPropValue = lastPropsRef.current[field];
      
      if (propValue !== lastPropValue && !isEditing) {
        setLocalText(prev => ({ ...prev, [field]: propValue }));
        lastPropsRef.current[field] = propValue;
      }
    });
  }, [config.bot_name, config.welcome_message, config.placeholder]);
  
  // Cleanup debounce timers
  useEffect(() => {
    return () => {
      Object.values(debounceTimersRef.current).forEach(timer => {
        if (timer) clearTimeout(timer);
      });
    };
  }, []);
  
  // Check if there are unsaved changes
  const checkForChanges = useCallback(() => {
    const currentConfig = {
      bot_name: localText.bot_name || '',
      welcome_message: localText.welcome_message || '',
      placeholder: localText.placeholder || '',
      primary_color: config.primary_color || '#2563eb',
      secondary_color: config.secondary_color || '#2563eb',
      position: config.position || 'bottom-right',
      avatar_id: config.avatar_id || null,
      bot_avatar: config.bot_avatar || '',
    };
    
    const initial = initialConfigRef.current;
    
    const hasChanged = 
      currentConfig.bot_name !== initial.bot_name ||
      currentConfig.welcome_message !== initial.welcome_message ||
      currentConfig.placeholder !== initial.placeholder ||
      currentConfig.primary_color !== initial.primary_color ||
      currentConfig.secondary_color !== initial.secondary_color ||
      currentConfig.position !== initial.position ||
      currentConfig.avatar_id !== initial.avatar_id ||
      currentConfig.bot_avatar !== initial.bot_avatar;
    
    setHasChanges(hasChanged);
  }, [localText, config]);
  
  // Check for changes whenever relevant values change
  useEffect(() => {
    checkForChanges();
  }, [checkForChanges]);
  
  const handleImageError = useCallback((avatarId) => {
    setImageErrors(prev => new Set([...prev, avatarId]));
  }, []);
  
  const handleImageLoad = useCallback((avatarId) => {
    setImageErrors(prev => {
      const newSet = new Set(prev);
      newSet.delete(avatarId);
      return newSet;
    });
  }, []);
  
  const handleTextChange = useCallback((field, value) => {
    isEditingRef.current[field] = true;
    setLocalText(prev => ({ ...prev, [field]: value }));
    
    if (debounceTimersRef.current[field]) {
      clearTimeout(debounceTimersRef.current[field]);
    }
    
    debounceTimersRef.current[field] = setTimeout(() => {
      if (onPreviewChange) {
        onPreviewChange(field, value);
      }
      debounceTimersRef.current[field] = null;
    }, PREVIEW_DEBOUNCE);
  }, [onPreviewChange]);
  
  const handleFocus = useCallback((field) => {
    isEditingRef.current[field] = true;
  }, []);
  
  const handleBlur = useCallback((field) => {
    setTimeout(() => {
      isEditingRef.current[field] = false;
    }, 150);
  }, []);
  
  const handleSave = useCallback(async () => {
    setSaveStatus(null);
    
    // Apply local text changes to config
    if (onConfigChange) {
      Object.entries(localText).forEach(([field, value]) => {
        const trimmedValue = (value || '').trim();
        const propValue = config[field] || '';
        
        if (trimmedValue !== propValue) {
          onConfigChange(field, trimmedValue);
        }
      });
    }
    
    // Call the save function
    if (onSave) {
      try {
        await onSave();
        setSaveStatus('success');
        
        // Update initial config after successful save
        initialConfigRef.current = {
          bot_name: localText.bot_name || '',
          welcome_message: localText.welcome_message || '',
          placeholder: localText.placeholder || '',
          primary_color: config.primary_color || '#2563eb',
          secondary_color: config.secondary_color || '#2563eb',
          position: config.position || 'bottom-right',
          avatar_id: config.avatar_id || null,
          bot_avatar: config.bot_avatar || '',
        };
        
        setHasChanges(false);
        
        // Auto-dismiss success message after 3 seconds
        setTimeout(() => setSaveStatus(null), 3000);
      } catch (error) {
        setSaveStatus('error');
        // Auto-dismiss error message after 5 seconds
        setTimeout(() => setSaveStatus(null), 5000);
      }
    }
  }, [localText, config, onConfigChange, onSave]);
  
  const toggleSection = useCallback((section) => {
    setExpandedSection(prev => (prev === section ? null : section));
  }, []);
  
  const handleAvatarSelect = useCallback((avatar) => {
    if (onConfigChange) {
      onConfigChange('bot_avatar', avatar.image_url);
      onConfigChange('avatar_id', avatar.id);
      
      if (onPreviewChange) {
        onPreviewChange('bot_avatar', avatar.image_url);
      }
    }
  }, [onConfigChange, onPreviewChange]);
  
  const handleColorChange = useCallback((colorType, color) => {
    if (onConfigChange) {
      onConfigChange(colorType, color);
      if (onPreviewChange) {
        onPreviewChange(colorType, color);
      }
    }
  }, [onConfigChange, onPreviewChange]);
  
  // Collapsible Section Component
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
  
  // Section Icons
  const AvatarIcon = () => (
    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
    </svg>
  );
  
  const AppearanceIcon = () => (
    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21a4 4 0 01-4-4V5a2 2 0 012-2h4a2 2 0 012 2v12a4 4 0 01-4 4zm0 0h12a2 2 0 002-2v-4a2 2 0 00-2-2h-2.343M11 7.343l1.657-1.657a2 2 0 012.828 0l2.829 2.829a2 2 0 010 2.828l-8.486 8.485M7 17h.01" />
    </svg>
  );
  
  const PositionIcon = () => (
    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 5a1 1 0 011-1h14a1 1 0 011 1v2a1 1 0 01-1 1H5a1 1 0 01-1-1V5zM4 13a1 1 0 011-1h6a1 1 0 011 1v6a1 1 0 01-1 1H5a1 1 0 01-1-1v-6zM16 13a1 1 0 011-1h2a1 1 0 011 1v6a1 1 0 01-1 1h-2a1 1 0 01-1-1v-6z" />
    </svg>
  );
  
  const MessagesIcon = () => (
    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
    </svg>
  );
  
  // Collapsed state - show button to open panel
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
  
  // Expanded state - full panel
  return (
    <div className="bg-white rounded-2xl shadow-2xl border border-gray-200 w-96 max-h-[580px] flex flex-col overflow-hidden">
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
        
        {/* Avatar Section */}
        <Section id="avatar" title="Avatar" icon={AvatarIcon}>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-3">
              Choose Your Bot Avatar
            </label>
            
            {loadingAvatars ? (
              <div className="flex items-center justify-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                <span className="ml-3 text-sm text-gray-600">Loading avatars...</span>
              </div>
            ) : availableAvatars.length === 0 ? (
              <div className="text-center py-8 bg-gray-50 rounded-lg border border-gray-200">
                <p className="text-sm text-gray-600 mb-2">No avatars available</p>
                <p className="text-xs text-gray-500">Run: python manage.py create_default_avatars</p>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-3 gap-3">
                  {availableAvatars.map((avatar) => {
                    const isSelected = currentAvatarId === avatar.id;
                    const hasError = imageErrors.has(avatar.id);
                    
                    return (
                      <button
                        key={avatar.id}
                        type="button"
                        onClick={() => handleAvatarSelect(avatar)}
                        className={`relative aspect-square w-full rounded-xl border-2 transition-all duration-200 overflow-hidden ${
                          isSelected 
                            ? 'border-blue-600 bg-blue-50 shadow-lg scale-[1.02]' 
                            : 'border-gray-200 bg-white hover:border-blue-400 hover:shadow-md'
                        }`}
                        title={`${avatar.name} - Click to select`}
                      >
                        <div className="absolute inset-0 flex items-center justify-center">
                          {!hasError && avatar.image_url ? (
                            <img
                              src={avatar.image_url}
                              alt={avatar.name}
                              className="w-full h-full object-cover"
                              onError={() => handleImageError(avatar.id)}
                              onLoad={() => handleImageLoad(avatar.id)}
                            />
                          ) : (
                            <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-blue-50 to-purple-50 p-2">
                              <span className="text-3xl mb-1">🤖</span>
                              <span className="text-xs text-gray-600 text-center font-medium line-clamp-2">
                                {avatar.name}
                              </span>
                            </div>
                          )}
                        </div>
                        
                        {isSelected && (
                          <div className="absolute top-2 right-2 w-6 h-6 bg-blue-600 rounded-full flex items-center justify-center shadow-lg z-10">
                            <svg className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                            </svg>
                          </div>
                        )}
                        
                        <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/60 to-transparent opacity-0 hover:opacity-100 transition-opacity duration-200 p-2">
                          <p className="text-white text-xs font-medium text-center truncate">
                            {avatar.name}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
                
                {currentAvatarId && availableAvatars.find(a => a.id === currentAvatarId) && (
                  <div className="mt-3 p-3 bg-blue-50 rounded-lg border border-blue-200">
                    <div className="flex items-center gap-2">
                      <svg className="w-4 h-4 text-blue-600 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                      </svg>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs text-blue-800 font-medium">
                          <strong>Current:</strong>{' '}
                          {availableAvatars.find(a => a.id === currentAvatarId)?.name}
                        </p>
                        {availableAvatars.find(a => a.id === currentAvatarId)?.description && (
                          <p className="text-xs text-blue-700 mt-0.5 truncate">
                            {availableAvatars.find(a => a.id === currentAvatarId)?.description}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </Section>
        
        {/* Appearance Section */}
        <Section id="appearance" title="Appearance" icon={AppearanceIcon}>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Bot Name
              </label>
              <input
                type="text"
                value={localText.bot_name}
                onChange={(e) => handleTextChange('bot_name', e.target.value)}
                onFocus={() => handleFocus('bot_name')}
                onBlur={() => handleBlur('bot_name')}
                className="w-full px-4 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all"
                placeholder="Enter bot name"
              />
            </div>
            
            {/* Primary Color */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Primary Color
              </label>
              <div className="flex gap-2 mb-2">
                {['#2563eb', '#7c3aed', '#059669', '#dc2626'].map((color) => (
                  <button
                    key={color}
                    type="button"
                    className={`w-10 h-10 rounded-lg border-2 transition-all ${
                      config.primary_color === color 
                        ? 'border-gray-800 ring-2 ring-offset-1 ring-gray-400' 
                        : 'border-gray-200 hover:border-gray-400'
                    }`}
                    style={{ backgroundColor: color }}
                    onClick={() => handleColorChange('primary_color', color)}
                    title={color}
                  />
                ))}
                <input
                  type="color"
                  value={config.primary_color || '#2563eb'}
                  onChange={(e) => handleColorChange('primary_color', e.target.value)}
                  className="w-10 h-10 rounded-lg border-2 border-gray-200 cursor-pointer"
                  title="Custom color"
                />
              </div>
              <p className="text-xs text-gray-500">Header and main accent color</p>
            </div>
            
            {/* Secondary Color */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Secondary Color
                <span className="text-xs text-gray-500 ml-1 font-normal">(Button/Accent)</span>
              </label>
              <div className="flex gap-2 mb-2">
                {['#2563eb', '#7c3aed', '#059669', '#dc2626'].map((color) => (
                  <button
                    key={color}
                    type="button"
                    className={`w-10 h-10 rounded-lg border-2 transition-all ${
                      config.secondary_color === color 
                        ? 'border-gray-800 ring-2 ring-offset-1 ring-gray-400' 
                        : 'border-gray-200 hover:border-gray-400'
                    }`}
                    style={{ backgroundColor: color }}
                    onClick={() => handleColorChange('secondary_color', color)}
                    title={color}
                  />
                ))}
                <input
                  type="color"
                  value={config.secondary_color || config.primary_color || '#2563eb'}
                  onChange={(e) => handleColorChange('secondary_color', e.target.value)}
                  className="w-10 h-10 rounded-lg border-2 border-gray-200 cursor-pointer"
                  title="Custom color"
                />
              </div>
              <p className="text-xs text-gray-500">Chat button and interactive elements</p>
            </div>
          </div>
        </Section>
        
        {/* Position Section */}
        <Section id="position" title="Position" icon={PositionIcon}>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-3">
              Chat Widget Position
            </label>
            <div className="grid grid-cols-2 gap-3">
              {['bottom-right', 'bottom-left', 'top-right', 'top-left'].map((position) => (
                <button
                  key={position}
                  type="button"
                  className={`px-4 py-3 rounded-lg border ${
                    config.position === position 
                      ? 'border-blue-600 bg-blue-50 text-blue-700' 
                      : 'border-gray-200 hover:border-gray-300'
                  }`}
                  onClick={() => {
                    if (onConfigChange) {
                      onConfigChange('position', position);
                      if (onPreviewChange) onPreviewChange('position', position);
                    }
                  }}
                >
                  <div className="flex items-center justify-center gap-2">
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                    </svg>
                    <span className="text-sm font-medium capitalize">
                      {position.replace('-', ' ')}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </Section>
        
        {/* Messages Section */}
        <Section id="messages" title="Messages" icon={MessagesIcon}>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Welcome Message
              </label>
              <textarea
                value={localText.welcome_message}
                onChange={(e) => handleTextChange('welcome_message', e.target.value)}
                onFocus={() => handleFocus('welcome_message')}
                onBlur={() => handleBlur('welcome_message')}
                rows={3}
                className="w-full px-4 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all"
                placeholder="Enter welcome message"
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Input Placeholder
              </label>
              <input
                type="text"
                value={localText.placeholder}
                onChange={(e) => handleTextChange('placeholder', e.target.value)}
                onFocus={() => handleFocus('placeholder')}
                onBlur={() => handleBlur('placeholder')}
                className="w-full px-4 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all"
                placeholder="Type your message..."
              />
            </div>
          </div>
        </Section>
      </div>
      
      {/* Save Button Footer */}
      <div className="px-6 py-4 border-t border-gray-100 bg-white flex-shrink-0">
        {/* Success/Error Message */}
        {saveStatus && (
          <div className={`mb-3 p-3 rounded-xl flex items-center gap-2 animate-fadeIn ${
            saveStatus === 'success' 
              ? 'bg-green-50 border border-green-200' 
              : 'bg-red-50 border border-red-200'
          }`}>
            {saveStatus === 'success' ? (
              <>
                <svg className="w-5 h-5 text-green-600 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <span className="text-sm font-medium text-green-800">Changes saved successfully!</span>
              </>
            ) : (
              <>
                <svg className="w-5 h-5 text-red-600 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <span className="text-sm font-medium text-red-800">Failed to save changes. Please try again.</span>
              </>
            )}
          </div>
        )}
        
        <button
          type="button"
          onClick={handleSave}
          disabled={saving || !hasChanges}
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
          ) : !hasChanges ? (
            <>
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
              No Changes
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