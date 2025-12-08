// src/pages/dashboard/create-chatbot/step2/components/CustomizePanel.jsx

import React, { useState } from "react";
import {
  Layout,
  Palette,
  MessageSquare,
  Loader2,
  Sparkles,
  User,
  ChevronDown,
  ChevronUp,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

const CustomizePanel = ({ config, onConfigChange, onSave, saving, isOpen, onToggle }) => {
  const [expandedSection, setExpandedSection] = useState("appearance");

  const toggleSection = (section) => {
    setExpandedSection((prev) => (prev === section ? null : section));
  };

  const Section = ({ id, icon: Icon, title, children }) => {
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
              <Icon className="w-5 h-5 text-white" />
            </div>
            <span className="text-lg font-semibold text-gray-900">
              {title}
            </span>
          </div>
          {isExpanded ? (
            <ChevronUp className="w-5 h-5 text-gray-400" />
          ) : (
            <ChevronDown className="w-5 h-5 text-gray-400" />
          )}
        </button>

        {isExpanded && (
          <div className="px-6 pb-6 space-y-6">
            {children}
          </div>
        )}
      </div>
    );
  };

  const avatarOptions = [
    { emoji: "👩‍💼", label: "Professional Woman" },
    { emoji: "👨‍💼", label: "Professional Man" },
    { emoji: "🤖", label: "Robot" },
    { emoji: "👨‍🎓", label: "Student" },
    { emoji: "👩‍🔬", label: "Scientist" },
    { emoji: "💬", label: "Chat Bubble" },
    { emoji: "🎯", label: "Target" },
    { emoji: "⭐", label: "Star" },
  ];

  if (!isOpen) {
    return (
      <button
        type="button"
        onClick={onToggle}
        className="bg-white border-2 border-gray-300 rounded-2xl shadow-lg px-4 py-3 flex items-center gap-3 hover:bg-gray-50 hover:shadow-xl hover:border-blue-400 transition-all duration-200"
      >
        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center">
          <Palette className="w-5 h-5 text-white" />
        </div>
        <div className="flex flex-col items-start">
          <span className="text-sm font-semibold text-gray-900">Customize</span>
          <span className="text-xs text-gray-500">Widget settings</span>
        </div>
        <ChevronRight className="w-5 h-5 text-gray-400 ml-2" />
      </button>
    );
  }

  return (
    <div className="bg-white rounded-2xl shadow-2xl border border-gray-200 w-96 max-h-[580px] flex flex-col overflow-hidden">
      {/* Header */}
      <div className="px-6 pt-6 pb-4 border-b border-gray-100 flex items-center justify-between bg-gradient-to-r from-blue-50 to-purple-50 flex-shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center">
            <Palette className="w-5 h-5 text-white" />
          </div>
          <div>
            <h3 className="text-lg font-semibold text-gray-900">
              Customize Widget
            </h3>
            <p className="text-xs text-gray-500">
              Match your brand perfectly
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onToggle}
          className="p-2 rounded-full hover:bg-white/50 transition-colors"
          aria-label="Close customization"
        >
          <ChevronLeft className="w-5 h-5 text-gray-500" />
        </button>
      </div>

      {/* Scrollable content with custom scrollbar styling */}
      <div 
        className="flex-1 overflow-y-auto px-6 py-4 space-y-4"
        style={{
          scrollbarWidth: 'thin',
          scrollbarColor: '#CBD5E1 transparent'
        }}
      >
        <style jsx>{`
          div::-webkit-scrollbar {
            width: 6px;
          }
          div::-webkit-scrollbar-track {
            background: transparent;
          }
          div::-webkit-scrollbar-thumb {
            background-color: #CBD5E1;
            border-radius: 3px;
          }
          div::-webkit-scrollbar-thumb:hover {
            background-color: #94A3B8;
          }
        `}</style>

        {/* Avatar Section */}
        <Section id="avatar" icon={User} title="Avatar">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-3">
              Choose Your Bot Avatar
            </label>
            <div className="grid grid-cols-4 gap-3">
              {avatarOptions.map((avatar, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => onConfigChange("bot_avatar", avatar.emoji)}
                  className={`aspect-square rounded-xl border-2 transition-all duration-200 hover:scale-105 flex items-center justify-center text-3xl ${
                    config.bot_avatar === avatar.emoji
                      ? "border-blue-600 bg-blue-50 shadow-md"
                      : "border-gray-200 hover:border-gray-300 bg-white"
                  }`}
                  title={avatar.label}
                >
                  {avatar.emoji}
                </button>
              ))}
            </div>
            <div className="mt-4 p-3 bg-gray-50 rounded-lg border border-gray-200">
              <label className="block text-xs font-medium text-gray-700 mb-2">
                Or use a custom image URL
              </label>
              <input
                type="text"
                value={config.bot_avatar || ""}
                onChange={(e) =>
                  onConfigChange("bot_avatar", e.target.value)
                }
                className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="https://example.com/avatar.png"
              />
            </div>
          </div>
        </Section>

        {/* Appearance Section */}
        <Section id="appearance" icon={Palette} title="Appearance">
          {/* Theme */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-3">
              Theme Mode
            </label>
            <div className="grid grid-cols-2 gap-3">
              {[
                { value: "light", label: "Light", gradient: "from-white to-gray-50" },
                { value: "dark", label: "Dark", gradient: "from-gray-800 to-gray-900" },
              ].map((theme) => (
                <button
                  key={theme.value}
                  type="button"
                  onClick={() => onConfigChange("theme", theme.value)}
                  className={`relative h-24 rounded-xl border-2 transition-all duration-200 overflow-hidden ${
                    config.theme === theme.value
                      ? "border-blue-600 shadow-md"
                      : "border-gray-200 hover:border-gray-300"
                  }`}
                >
                  <div
                    className={`absolute inset-0 bg-gradient-to-br ${theme.gradient}`}
                  />
                  <div className="relative h-full flex flex-col items-center justify-center">
                    <span
                      className={`text-sm font-medium ${
                        theme.value === "dark"
                          ? "text-white"
                          : "text-gray-900"
                      }`}
                    >
                      {theme.label}
                    </span>
                    {config.theme === theme.value && (
                      <div className="absolute top-2 right-2 w-5 h-5 bg-blue-600 rounded-full flex items-center justify-center">
                        <svg
                          className="w-3 h-3 text-white"
                          fill="currentColor"
                          viewBox="0 0 20 20"
                        >
                          <path
                            fillRule="evenodd"
                            d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                            clipRule="evenodd"
                          />
                        </svg>
                      </div>
                    )}
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Colors */}
          <div className="space-y-4">
            <h4 className="text-sm font-medium text-gray-900">
              Brand Colors
            </h4>
            {[
              {
                key: "primary_color",
                label: "Primary Color",
                description: "Main theme color",
              },
              {
                key: "button_color",
                label: "Button Color",
                description: "Chat bubble button",
              },
              {
                key: "header_text_color",
                label: "Header Text",
                description: "Text on colored backgrounds",
              },
            ].map((item) => (
              <div
                key={item.key}
                className="p-4 bg-gray-50 rounded-xl border border-gray-200"
              >
                <div className="flex items-center justify-between mb-2">
                  <div>
                    <label className="block text-sm font-medium text-gray-900">
                      {item.label}
                    </label>
                    <p className="text-xs text-gray-500">
                      {item.description}
                    </p>
                  </div>
                  <input
                    type="color"
                    value={config[item.key] || "#0066FF"}
                    onChange={(e) =>
                      onConfigChange(item.key, e.target.value)
                    }
                    className="h-12 w-12 rounded-lg border-2 border-gray-300 cursor-pointer"
                  />
                </div>
                <input
                  type="text"
                  value={config[item.key] || ""}
                  onChange={(e) =>
                    onConfigChange(item.key, e.target.value)
                  }
                  className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent font-mono"
                  placeholder="#0066FF"
                />
              </div>
            ))}
          </div>
        </Section>

        {/* Position Section */}
        <Section id="position" icon={Layout} title="Position & Layout">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-3">
              Widget Position
            </label>
            <div className="grid grid-cols-2 gap-3">
              {[
                { value: "bottom-right", label: "Bottom Right", icon: "↘️" },
                { value: "bottom-left", label: "Bottom Left", icon: "↙️" },
                { value: "top-right", label: "Top Right", icon: "↗️" },
                { value: "top-left", label: "Top Left", icon: "↖️" },
              ].map((pos) => (
                <button
                  key={pos.value}
                  type="button"
                  onClick={() => onConfigChange("position", pos.value)}
                  className={`px-4 py-4 rounded-xl border-2 transition-all duration-200 ${
                    config.position === pos.value
                      ? "border-blue-600 bg-blue-50 shadow-md"
                      : "border-gray-200 hover:border-gray-300 bg-white"
                  }`}
                >
                  <div className="text-2xl mb-1">{pos.icon}</div>
                  <div
                    className={`text-sm font-medium ${
                      config.position === pos.value
                        ? "text-blue-700"
                        : "text-gray-700"
                    }`}
                  >
                    {pos.label}
                  </div>
                </button>
              ))}
            </div>
          </div>
        </Section>

        {/* Messages Section */}
        <Section id="messages" icon={MessageSquare} title="Messages & Text">
          <div className="space-y-4">
            {/* Bot Name */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Bot Name
              </label>
              <input
                type="text"
                value={config.bot_name || ""}
                onChange={(e) =>
                  onConfigChange("bot_name", e.target.value)
                }
                className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="AI Assistant"
              />
            </div>

            {/* Welcome Message */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Welcome Message
              </label>
              <textarea
                value={config.welcome_message || ""}
                onChange={(e) =>
                  onConfigChange("welcome_message", e.target.value)
                }
                rows={4}
                className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                placeholder="Hi! How can I help you today?"
              />
              <p className="mt-1 text-xs text-gray-500">
                {(config.welcome_message || "").length} characters
              </p>
            </div>

            {/* Placeholder */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Input Placeholder
              </label>
              <input
                type="text"
                value={config.placeholder || ""}
                onChange={(e) =>
                  onConfigChange("placeholder", e.target.value)
                }
                className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="Type your message..."
              />
            </div>

            {/* Branding Toggle */}
            <div className="flex items-center justify-between p-4 bg-gray-50 rounded-xl border border-gray-200">
              <div>
                <label className="text-sm font-medium text-gray-900">
                  Show Branding
                </label>
                <p className="text-xs text-gray-500 mt-1">
                  Display &quot;Powered by Kylo&quot; badge
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  onConfigChange("show_branding", !config.show_branding)
                }
                className={`relative inline-flex h-7 w-12 items-center rounded-full transition-colors ${
                  config.show_branding ? "bg-blue-600" : "bg-gray-300"
                }`}
              >
                <span
                  className={`inline-block h-5 w-5 transform rounded-full bg-white transition-transform shadow-sm ${
                    config.show_branding ? "translate-x-6" : "translate-x-1"
                  }`}
                />
              </button>
            </div>
          </div>
        </Section>
      </div>

      {/* Save Button at bottom */}
      <div className="px-6 py-4 border-t border-gray-100 bg-white flex-shrink-0">
        <button
          type="button"
          onClick={onSave}
          disabled={saving}
          className="w-full py-3.5 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-2xl hover:from-blue-700 hover:to-purple-700 transition-all duration-200 font-semibold disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 shadow-lg hover:shadow-xl"
        >
          {saving ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin" />
              Saving Changes...
            </>
          ) : (
            <>
              <Sparkles className="w-5 h-5" />
              Save Changes
            </>
          )}
        </button>
      </div>
    </div>
  );
};

export default CustomizePanel;