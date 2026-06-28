// src/features/chatbots/create/step3/components/CustomizePanel.jsx
import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import {
  ChevronDown, ChevronRight, ChevronLeft,
  Palette, LayoutGrid, MessageSquare, MapPin,
  CheckCircle2, AlertCircle, Loader2, Sparkles, Check,
} from 'lucide-react';

const CustomizePanel = ({
  config = {},
  onConfigChange,
  onPreviewChange,
  onSave,
  saving,
  isOpen,
  onToggle,
  // When true, the panel's bottom Save button is hidden — the parent owns
  // saving (debounced autosave) and surfaces the status via the page-level
  // SavedIndicator. Used by the Appearance tab to match the rest of the
  // edit suite's no-manual-save pattern.
  autosave = false,
  // Avatar props are part of the public contract but the avatar UI hasn't been
  // wired up in this panel yet — prefix with _ so lint accepts them.
  availableAvatars: _availableAvatars = [],
  loadingAvatars: _loadingAvatars   = false,
  currentAvatarId: _currentAvatarId = null,
}) => {
  const [expandedSection, setExpandedSection] = useState('avatar');
  const [_imageErrors, setImageErrors] = useState(new Set());
  const [saveStatus, setSaveStatus] = useState(null); // 'success' or 'error'
  const [hasChanges, setHasChanges] = useState(false);
  
  const [localText, setLocalText] = useState({
    bot_name:         config.bot_name         || '',
    welcome_message:  config.welcome_message  || '',
    placeholder:      config.placeholder      || '',
    proactive_message: config.proactive_message || '',
  });

  // Store initial config to compare against
  const initialConfigRef = useRef({
    bot_name:         config.bot_name         || '',
    welcome_message:  config.welcome_message  || '',
    placeholder:      config.placeholder      || '',
    proactive_message: config.proactive_message || '',
    primary_color:   config.primary_color    || '#2563eb',
    secondary_color: config.secondary_color  || '#2563eb',
    position:        config.position         || 'bottom-right',
    avatar_id:       config.avatar_id        || null,
    bot_avatar:      config.bot_avatar       || '',
  });

  const isEditingRef = useRef({
    bot_name:          false,
    welcome_message:   false,
    placeholder:       false,
    proactive_message: false,
  });

  const lastPropsRef = useRef({
    bot_name:          config.bot_name          || '',
    welcome_message:   config.welcome_message   || '',
    placeholder:       config.placeholder       || '',
    proactive_message: config.proactive_message || '',
  });
  
  const debounceTimersRef = useRef({});
  const PREVIEW_DEBOUNCE = 200;
  
  // Initialize local text state
  useEffect(() => {
    setLocalText({
      bot_name: config.bot_name || '',
      welcome_message: config.welcome_message || '',
      placeholder: config.placeholder || '',
      proactive_message: config.proactive_message || '',
    });

    lastPropsRef.current = {
      bot_name: config.bot_name || '',
      welcome_message: config.welcome_message || '',
      placeholder: config.placeholder || '',
      proactive_message: config.proactive_message || '',
    };

    // Update initial config when component mounts or config is loaded from DB
    initialConfigRef.current = {
      bot_name: config.bot_name || '',
      welcome_message: config.welcome_message || '',
      placeholder: config.placeholder || '',
      proactive_message: config.proactive_message || '',
      primary_color: config.primary_color || '#2563eb',
      secondary_color: config.secondary_color || '#2563eb',
      position: config.position || 'bottom-right',
      avatar_id: config.avatar_id || null,
      bot_avatar: config.bot_avatar || '',
    };
  }, []);
  
  // Sync props to local state when not editing
  useEffect(() => {
    const textFields = ['bot_name', 'welcome_message', 'placeholder', 'proactive_message'];

    textFields.forEach(field => {
      const propValue = config[field] || '';
      const isEditing = isEditingRef.current[field];
      const lastPropValue = lastPropsRef.current[field];

      if (propValue !== lastPropValue && !isEditing) {
        setLocalText(prev => ({ ...prev, [field]: propValue }));
        lastPropsRef.current[field] = propValue;
      }
    });
  }, [config.bot_name, config.welcome_message, config.placeholder, config.proactive_message]);
  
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
      proactive_message: localText.proactive_message || '',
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
      currentConfig.proactive_message !== initial.proactive_message ||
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
  
  const _handleImageError = useCallback((avatarId) => {
    setImageErrors(prev => new Set([...prev, avatarId]));
  }, []);

  const _handleImageLoad = useCallback((avatarId) => {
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

    // Build overrides from local text state (React state hasn't flushed yet)
    const overrides = {};
    Object.entries(localText).forEach(([field, value]) => {
      const trimmedValue = (value || '').trim();
      const propValue = config[field] || '';

      if (trimmedValue !== propValue) {
        overrides[field] = trimmedValue;
        if (onConfigChange) onConfigChange(field, trimmedValue);
      }
    });

    // Call the save function — pass overrides so parent can include them
    if (onSave) {
      try {
        await onSave(overrides);
        setSaveStatus('success');
        
        // Update initial config after successful save
        initialConfigRef.current = {
          bot_name: localText.bot_name || '',
          welcome_message: localText.welcome_message || '',
          placeholder: localText.placeholder || '',
          proactive_message: localText.proactive_message || '',
          primary_color: config.primary_color || '#2563eb',
          secondary_color: config.secondary_color || '#2563eb',
          position: config.position || 'bottom-right',
          avatar_id: config.avatar_id || null,
          bot_avatar: config.bot_avatar || '',
        };
        
        setHasChanges(false);
        
        // Auto-dismiss success message after 3 seconds
        setTimeout(() => setSaveStatus(null), 3000);
      } catch (_error) {
        setSaveStatus('error');
        // Auto-dismiss error message after 5 seconds
        setTimeout(() => setSaveStatus(null), 5000);
      }
    }
  }, [localText, config, onConfigChange, onSave]);
  
  const toggleSection = useCallback((section) => {
    setExpandedSection(prev => (prev === section ? null : section));
  }, []);
  
  const _handleAvatarSelect = useCallback((avatar) => {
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
              <div className="w-10 h-10 rounded-xl bg-linear-to-br from-blue-500 to-purple-600 flex items-center justify-center">
                {Icon ? <Icon className="w-5 h-5 text-white" /> : null}
              </div>
              <span className="text-lg font-semibold text-gray-900">{title}</span>
            </div>
            <ChevronDown
              className={`w-5 h-5 text-gray-400 transition-transform duration-300 ${isExpanded ? 'rotate-180' : ''}`}
              strokeWidth={2}
            />
          </button>
          {isExpanded && <div className="px-6 pb-6 space-y-6 animate-fadeIn">{children}</div>}
        </div>
      );
    });
    
    SectionComponent.displayName = 'Section';
    return SectionComponent;
  }, [expandedSection, toggleSection]);
  
  // Section header icons — straight lucide aliases. Kept as locally-named
  // bindings so the JSX downstream (`<Section icon={AvatarIcon}>` etc.)
  // doesn't change shape.
  const AvatarIcon     = Palette;       // (used in collapsed-state badge too)
  const AppearanceIcon = Palette;
  const PositionIcon   = LayoutGrid;
  const MessagesIcon   = MessageSquare;
  
  // Collapsed state - show button to open panel
  if (!isOpen) {
    return (
      <button
        type="button"
        onClick={onToggle}
        style={{ backgroundColor: '#ffffff' }}
        className="bg-white border border-gray-200 rounded-2xl shadow-2xl px-4 py-3 flex items-center gap-3 hover:bg-gray-50 hover:shadow-2xl transition-all duration-200"
      >
        <div className="w-10 h-10 rounded-xl bg-linear-to-br from-blue-500 to-purple-600 flex items-center justify-center">
          <Palette className="w-5 h-5 text-white" strokeWidth={2} />
        </div>
        <div className="flex flex-col items-start">
          <span className="text-sm font-semibold text-gray-900">Customize</span>
          <span className="text-xs text-gray-500">Widget settings</span>
        </div>
        <ChevronRight className="w-5 h-5 text-gray-400 ml-2" strokeWidth={2} />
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
      <div className="px-6 pt-6 pb-4 border-b border-gray-100 flex items-center justify-between bg-linear-to-r from-blue-50 to-purple-50 flex-shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-linear-to-br from-blue-500 to-purple-600 flex items-center justify-center">
            <Palette className="w-5 h-5 text-white" strokeWidth={2} />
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
          <ChevronLeft className="w-5 h-5 text-gray-500" strokeWidth={2} />
        </button>
      </div>
      
      {/* Scrollable content */}
      <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">

        {/* Avatar Section */}
        <Section id="avatar" title="Avatar" icon={AvatarIcon}>
          {_loadingAvatars ? (
            <p className="text-sm text-gray-500">Loading avatars…</p>
          ) : (_availableAvatars || []).length === 0 ? (
            <p className="text-sm text-gray-500">No avatars available yet.</p>
          ) : (
            <div className="grid grid-cols-5 gap-3">
              {_availableAvatars.map((av) => {
                const selected = config.avatar_id === av.id;
                const broken = _imageErrors.has(av.id);
                return (
                  <button
                    key={av.id}
                    type="button"
                    onClick={() => _handleAvatarSelect(av)}
                    title={av.name || 'Avatar'}
                    className={`relative aspect-square rounded-xl overflow-hidden border-2 transition-all ${
                      selected
                        ? 'border-blue-500 ring-2 ring-blue-200'
                        : 'border-gray-200 hover:border-gray-300'
                    }`}
                  >
                    {broken || !av.image_url ? (
                      <div className="w-full h-full flex items-center justify-center bg-gray-100 text-gray-400 text-[10px]">N/A</div>
                    ) : (
                      <img
                        src={av.image_url}
                        alt={av.name || 'Avatar'}
                        className="w-full h-full object-cover"
                        onError={() => _handleImageError(av.id)}
                        onLoad={() => _handleImageLoad(av.id)}
                      />
                    )}
                    {selected && (
                      <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-blue-500 flex items-center justify-center">
                        <Check className="w-3 h-3 text-white" strokeWidth={3} />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}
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
                placeholder="Enter agent name"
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
                    <MapPin className="w-4 h-4" strokeWidth={2} />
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
                Proactive Message
                <span className="text-xs text-gray-500 ml-1 font-normal">(Shown before user opens chat)</span>
              </label>
              <textarea
                value={localText.proactive_message}
                onChange={(e) => handleTextChange('proactive_message', e.target.value)}
                onFocus={() => handleFocus('proactive_message')}
                onBlur={() => handleBlur('proactive_message')}
                rows={2}
                className="w-full px-4 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all"
                placeholder="👋 Hi! Need help? I'm happy to answer any questions."
              />
              <p className="text-xs text-gray-500 mt-1">Pops up above the chat button after a few seconds</p>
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
      
      {/* Save Button Footer — hidden in autosave mode because the parent
          tab owns the save state and surfaces it via the page-level
          SavedIndicator. */}
      {!autosave && (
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
                <CheckCircle2 className="w-5 h-5 text-green-600 flex-shrink-0" strokeWidth={2} />
                <span className="text-sm font-medium text-green-800">Changes saved successfully!</span>
              </>
            ) : (
              <>
                <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0" strokeWidth={2} />
                <span className="text-sm font-medium text-red-800">Failed to save changes. Please try again.</span>
              </>
            )}
          </div>
        )}
        
        <button
          type="button"
          onClick={handleSave}
          disabled={saving || !hasChanges}
          className="w-full py-3.5 bg-linear-to-r from-blue-600 to-purple-600 text-white rounded-2xl font-semibold disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 hover:opacity-90 transition-opacity"
        >
          {saving ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin" strokeWidth={2} />
              Saving Changes...
            </>
          ) : !hasChanges ? (
            <>
              <Check className="w-5 h-5" strokeWidth={2} />
              No Changes
            </>
          ) : (
            <>
              <Sparkles className="w-5 h-5" strokeWidth={2} />
              Save to Database
            </>
          )}
        </button>
      </div>
      )}
    </div>
  );
};

export default React.memo(CustomizePanel);