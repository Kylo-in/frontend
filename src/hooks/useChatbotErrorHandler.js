// src/hooks/useChatbotErrorHandler.js

import { useContext, useCallback, useRef, useEffect } from 'react';
import { ChatbotContext } from '../components/layouts/CreateChatbotLayout';
import { isChatbotNotFoundError } from '../utils/apiErrorHandler';

/**
 * Custom hook for handling chatbot-related errors in step components
 * 
 * ✅ FIXED: Returns a stable memoized function that won't cause re-renders
 * 
 * @returns {Object} - { handleError: (error) => boolean }
 */
export const useChatbotErrorHandler = () => {
  const context = useContext(ChatbotContext);
  
  // ✅ Store context in ref to avoid including it in dependencies
  const contextRef = useRef(context);
  
  useEffect(() => {
    contextRef.current = context;
  }, [context]);
  
  /**
   * Handle chatbot errors, particularly 404 errors
   * 
   * @param {Error} error - The error to handle
   * @returns {boolean} - True if error was handled, false otherwise
   */
  const handleError = useCallback((error) => {
    if (isChatbotNotFoundError(error)) {
      contextRef.current?.setChatbotNotFound?.(true);
      return true; // Error was handled
    }
    return false; // Error not handled, caller should handle it
  }, []); // ✅ Empty deps - function is now stable

  return { handleError };
};