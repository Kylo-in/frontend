// src/utils/apiErrorHandler.js



/**
 * Custom error class for chatbot not found scenarios
 */
export class ChatbotNotFoundError extends Error {
  constructor(chatbotId, message = 'Chatbot not found') {
    super(message);
    this.name = 'ChatbotNotFoundError';
    this.chatbotId = chatbotId;
    this.statusCode = 404;
  }
}

/**
 * Check if an error is a 404 Not Found error
 */
export const is404Error = (error) => {
  return (
    error?.response?.status === 404 ||
    error?.statusCode === 404 ||
    error instanceof ChatbotNotFoundError
  );
};

/**
 * Check if an error is a chatbot not found error
 */
export const isChatbotNotFoundError = (error) => {
  if (error instanceof ChatbotNotFoundError) {
    return true;
  }
  
  // Check for 404 with chatbot-related endpoints
  if (error?.response?.status === 404) {
    const url = error?.config?.url || error?.response?.config?.url || '';
    return url.includes('/chatbot');
  }
  
  return false;
};

/**
 * Handle API errors and convert to appropriate error types
 */
export const handleApiError = (error, chatbotId = null) => {
  console.error('API Error:', error);

  // Check if it's a 404 error related to chatbot
  if (error?.response?.status === 404 && chatbotId) {
    throw new ChatbotNotFoundError(chatbotId);
  }

  // Re-throw the original error
  throw error;
};

/**
 * Wrapper for chatbot API calls with error handling
 */
export const withChatbotErrorHandling = async (apiCall, chatbotId) => {
  try {
    return await apiCall();
  } catch (error) {
    return handleApiError(error, chatbotId);
  }
};