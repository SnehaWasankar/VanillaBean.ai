// Content script for ChatGPT DOM manipulation
// Updated & fixed implementation for current ChatGPT UI

// Constants
const CHATGPT_SELECTORS = {
  INPUT: ['#prompt-textarea', 'textarea', '[contenteditable="true"]'],
  SEND_BUTTON: ['button[data-testid="send-button"]', 'button[aria-label*="Send"]', 'button[type="submit"]'],
  STOP_BUTTON: 'button[aria-label*="Stop"]',
  ASSISTANT_MESSAGE: ['[data-message-author-role="assistant"]', '[data-testid="conversation-turn"]']
};

const TIMEOUTS = {
  DEBUG_DELAY: 2000,
  REACT_UPDATE_DELAY: 1000,
  GENERATION_START_DELAY: 2000,
  POLLING_INTERVAL: 1000,
  GENERATION_CHECK_DELAY: 1500,
  RESPONSE_EXTRACTION_DELAY: 1000,
  DEFAULT_RESPONSE_TIMEOUT: 120000
};

const MIN_RESPONSE_LENGTH = 20;
const MAX_DEBUG_ELEMENTS = 3;
const MAX_DEBUG_TEXT_LENGTH = 100;

const MESSAGE_ACTIONS = {
  SEND_TO_CHATGPT: 'sendToChatGPT',
  CHECK_CHATGPT_TAB: 'checkChatGPTTab',
  CHATGPT_INJECTOR_READY: 'chatGPTInjectorReady'
};

const ERROR_MESSAGES = {
  INPUT_NOT_FOUND: 'ChatGPT input not found',
  SEND_BUTTON_NOT_FOUND: 'Send button not found',
  SEND_BUTTON_DISABLED: 'Send button is disabled',
  NO_MESSAGE_PROVIDED: 'No message provided',
  TIMEOUT_WAITING_RESPONSE: 'Timeout waiting for response',
  UNKNOWN_ACTION: 'Unknown action'
};

console.log('ChatGPT injector loaded on:', window.location.href);

// Flag to indicate script is ready
window.chatGPTInjectorReady = true;

/**
 * Debug current page structure
 */
function debugPageStructure() {
  console.log('=== DEBUGGING PAGE STRUCTURE ===');

  const selectors = [
    ...CHATGPT_SELECTORS.INPUT,
    ...CHATGPT_SELECTORS.ASSISTANT_MESSAGE,
    ...CHATGPT_SELECTORS.SEND_BUTTON,
    CHATGPT_SELECTORS.STOP_BUTTON
  ];

  selectors.forEach(selector => {
    try {
      const elements = document.querySelectorAll(selector);

      console.log(`${selector}: ${elements.length} elements`);

      elements.forEach((el, idx) => {
        if (idx < MAX_DEBUG_ELEMENTS) {
          console.log(
            `[${idx}]`,
            el.tagName,
            el.textContent?.substring(0, MAX_DEBUG_TEXT_LENGTH)
          );
        }
      });

    } catch (e) {
      console.error(`Error checking selector ${selector}:`, e);
    }
  });

  console.log('=== END DEBUG ===');
}

setTimeout(debugPageStructure, TIMEOUTS.DEBUG_DELAY);

/**
 * Find ChatGPT input element
 * @returns {HTMLElement|null} The input element or null if not found
 */
function findChatInput() {
  for (const selector of CHATGPT_SELECTORS.INPUT) {
    const el = document.querySelector(selector);

    if (el) {
      console.log('Found input:', selector);
      return el;
    }
  }

  return null;
}

/**
 * Find send button element
 * @returns {HTMLElement|null} The send button element or null if not found
 */
function findSendButton() {
  for (const selector of CHATGPT_SELECTORS.SEND_BUTTON) {
    const el = document.querySelector(selector);

    if (el && !el.disabled) {
      console.log('Found send button:', selector);
      return el;
    }
  }

  return null;
}

/**
 * Check if ChatGPT is currently generating a response
 * @returns {boolean} True if generating, false otherwise
 */
function isGenerating() {
  const stopButton = document.querySelector(CHATGPT_SELECTORS.STOP_BUTTON);
  return !!stopButton;
}

/**
 * Get the latest assistant response from the page
 * @returns {string|null} The response text or null if not found
 */
function getLatestResponse() {
  for (const selector of CHATGPT_SELECTORS.ASSISTANT_MESSAGE) {
    const messages = document.querySelectorAll(selector);

    if (messages.length > 0) {
      const lastMessage = messages[messages.length - 1];
      const text = lastMessage.innerText || lastMessage.textContent || '';
      const cleaned = text.trim();

      if (cleaned.length > MIN_RESPONSE_LENGTH) {
        console.log(`Found response (${cleaned.length} chars)`);
        return cleaned;
      }
    }
  }

  return null;
}

/**
 * Send a message to ChatGPT via DOM manipulation
 * @param {string} message - The message to send
 * @throws {Error} If input or send button not found
 */
async function sendMessageToChatGPT(message) {
  console.log('Sending message...');
  console.log('Message length:', message.length);

  const input = findChatInput();

  if (!input) {
    throw new Error(ERROR_MESSAGES.INPUT_NOT_FOUND);
  }

  input.focus();

  // Handle TEXTAREA
  if (input.tagName === 'TEXTAREA') {
    const nativeSetter = Object.getOwnPropertyDescriptor(
      window.HTMLTextAreaElement.prototype,
      'value'
    ).set;

    nativeSetter.call(input, message);

    input.dispatchEvent(
      new InputEvent('input', {
        bubbles: true,
        inputType: 'insertText',
        data: message
      })
    );
  }
  // Handle contenteditable
  else {
    input.innerHTML = '';
    input.textContent = message;

    input.dispatchEvent(
      new InputEvent('input', {
        bubbles: true,
        inputType: 'insertText',
        data: message
      })
    );
  }

  console.log('Message inserted into input');

  // Wait for React/UI updates
  await new Promise(resolve => setTimeout(resolve, TIMEOUTS.REACT_UPDATE_DELAY));

  const sendButton = findSendButton();

  if (!sendButton) {
    throw new Error(ERROR_MESSAGES.SEND_BUTTON_NOT_FOUND);
  }

  if (sendButton.disabled) {
    throw new Error(ERROR_MESSAGES.SEND_BUTTON_DISABLED);
  }

  console.log('Clicking send button...');
  sendButton.click();

  console.log('Message sent');

  // Wait for generation to begin
  await new Promise(resolve => setTimeout(resolve, TIMEOUTS.GENERATION_START_DELAY));
}

/**
 * Wait for ChatGPT response to complete
 * @param {number} timeout - Maximum time to wait in milliseconds
 * @returns {Promise<string>} The response text
 * @throws {Error} If timeout is reached
 */
async function waitForResponse(timeout = TIMEOUTS.DEFAULT_RESPONSE_TIMEOUT) {
  console.log('Waiting for ChatGPT response...');

  const start = Date.now();
  let foundGeneration = false;

  while (Date.now() - start < timeout) {
    // Detect generation started
    if (isGenerating()) {
      foundGeneration = true;
      console.log('ChatGPT generating...');
      await new Promise(resolve => setTimeout(resolve, TIMEOUTS.GENERATION_CHECK_DELAY));
      continue;
    }

    // Once generation has completed
    if (foundGeneration) {
      console.log('Generation finished');
      await new Promise(resolve => setTimeout(resolve, TIMEOUTS.RESPONSE_EXTRACTION_DELAY));

      const response = getLatestResponse();

      if (response) {
        return response;
      }
    }

    await new Promise(resolve => setTimeout(resolve, TIMEOUTS.POLLING_INTERVAL));
  }

  throw new Error(ERROR_MESSAGES.TIMEOUT_WAITING_RESPONSE);
}

/**
 * Main message listener for chrome runtime messages
 * @param {Object} request - The message request
 * @param {Object} sender - The sender of the message
 * @param {Function} sendResponse - Callback to send response
 * @returns {boolean} True to indicate async response
 */
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  console.log('Received message:', request);

  (async () => {
    try {
      if (request.action === MESSAGE_ACTIONS.SEND_TO_CHATGPT) {
        if (!request.message) {
          throw new Error(ERROR_MESSAGES.NO_MESSAGE_PROVIDED);
        }

        await sendMessageToChatGPT(request.message);
        const response = await waitForResponse();

        console.log('Final response received');

        sendResponse({
          success: true,
          response
        });

        return;
      }

      if (request.action === MESSAGE_ACTIONS.CHECK_CHATGPT_TAB) {
        sendResponse({
          success: true,
          ready: true,
          url: window.location.href
        });

        return;
      }

      sendResponse({
        success: false,
        error: ERROR_MESSAGES.UNKNOWN_ACTION
      });

    } catch (error) {
      console.error('Extension error:', error);

      sendResponse({
        success: false,
        error: error.message || 'Unknown error'
      });
    }
  })();

  // Required for async sendResponse
  return true;
});

/**
 * Notify extension that content script is ready
 */
try {
  chrome.runtime.sendMessage({
    action: MESSAGE_ACTIONS.CHATGPT_INJECTOR_READY
  });

  console.log('Ready message sent to extension');
} catch (e) {
  console.warn('Could not notify extension:', e);
}