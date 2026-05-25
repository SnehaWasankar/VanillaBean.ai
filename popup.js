// Constants
const STORAGE_KEYS = {
  CANDIDATE_PROFILE: 'candidateProfile',
  JOB_DESCRIPTION: 'jobDescription',
  CHAT_HISTORY: 'chatHistory'
};

const CHATGPT_URLS = [
  'https://chatgpt.com/*',
  'https://chat.openai.com/*'
];

const WELCOME_MESSAGE = 'Hello! Welcome to VanillaBean.ai. I\'ll help you with job applications. Open ChatGPT in a tab (chatgpt.com), set up your candidate profile in Settings, then paste a job description above. Ask me anything about the job!';

const CLEAR_CONFIRM_MESSAGE = 'Are you sure you want to clear the conversation history?';
const CLEARED_MESSAGE = 'Conversation cleared. How can I help you with your job application?';

const BUTTON_STATES = {
  SAVING: 'Saved!',
  LOADING: '...'
};

const SAVE_FEEDBACK_DURATION = 2000;

// Load settings from chrome.storage
/**
 * Load user settings from chrome.storage
 */
function loadSettings() {
  chrome.storage.local.get(
    [STORAGE_KEYS.CANDIDATE_PROFILE, STORAGE_KEYS.JOB_DESCRIPTION, STORAGE_KEYS.CHAT_HISTORY],
    (result) => {
      if (result[STORAGE_KEYS.CANDIDATE_PROFILE]) {
        document.getElementById('candidateProfile').value = result[STORAGE_KEYS.CANDIDATE_PROFILE];
      }
      if (result[STORAGE_KEYS.JOB_DESCRIPTION]) {
        document.getElementById('jobDescription').value = result[STORAGE_KEYS.JOB_DESCRIPTION];
      }
      if (result[STORAGE_KEYS.CHAT_HISTORY] && result[STORAGE_KEYS.CHAT_HISTORY].length > 0) {
        result[STORAGE_KEYS.CHAT_HISTORY].forEach(msg => {
          addMessageToDOM(msg.role, msg.content, false);
        });
      } else {
        addMessageToDOM('assistant', WELCOME_MESSAGE, false);
      }
    }
  );
}

/**
 * Save user settings to chrome.storage
 */
function saveSettings() {
  const candidateProfile = document.getElementById('candidateProfile').value.trim();
  const jobDescription = document.getElementById('jobDescription').value.trim();

  chrome.storage.local.set(
    { [STORAGE_KEYS.CANDIDATE_PROFILE]: candidateProfile, [STORAGE_KEYS.JOB_DESCRIPTION]: jobDescription },
    () => {
      const btn = document.getElementById('saveSettings');
      const originalText = btn.textContent;
      btn.textContent = BUTTON_STATES.SAVING;
      btn.style.background = 'linear-gradient(135deg, #34a853 0%, #28a745 100%)';
      btn.style.transform = 'scale(1.05)';
      setTimeout(() => {
        btn.textContent = originalText;
        btn.style.background = '';
        btn.style.transform = '';
        // Close the settings panel after saving
        toggleSettings();
      }, SAVE_FEEDBACK_DURATION);
    }
  );
}

// Save job description when changed
document.getElementById('jobDescription').addEventListener('input', () => {
  const jobDescription = document.getElementById('jobDescription').value.trim();
  chrome.storage.local.set({ [STORAGE_KEYS.JOB_DESCRIPTION]: jobDescription });
});

/**
 * Toggle the visibility of the settings panel
 */
function toggleSettings() {
  const panel = document.getElementById('settingsPanel');
  const toggleBtn = document.getElementById('toggleSettings');
  const isHidden = panel.classList.toggle('hidden');
  toggleBtn.setAttribute('aria-expanded', !isHidden);
}

/**
 * Add a message to the chat DOM only (for loading history)
 * @param {string} role - The role of the message sender ('user' or 'assistant')
 * @param {string} content - The message content
 * @param {boolean} scroll - Whether to scroll to the bottom
 */
function addMessageToDOM(role, content, scroll = true) {
  const chatMessages = document.getElementById('chatMessages');
  const messageDiv = document.createElement('div');
  messageDiv.className = `message ${role}`;
  messageDiv.innerHTML = `
    <div class="message-label">${role === 'user' ? 'You' : 'Assistant'}</div>
    <div>${content}</div>
  `;
  chatMessages.appendChild(messageDiv);
  if (scroll) {
    chatMessages.scrollTop = chatMessages.scrollHeight;
  }
}

/**
 * Show typing indicator in the chat
 */
function showTypingIndicator() {
  const chatMessages = document.getElementById('chatMessages');
  const typingDiv = document.createElement('div');
  typingDiv.className = 'typing-indicator';
  typingDiv.id = 'typingIndicator';
  typingDiv.innerHTML = `
    <span></span>
    <span></span>
    <span></span>
  `;
  chatMessages.appendChild(typingDiv);
  chatMessages.scrollTop = chatMessages.scrollHeight;
}

/**
 * Hide typing indicator from the chat
 */
function hideTypingIndicator() {
  const typingIndicator = document.getElementById('typingIndicator');
  if (typingIndicator) {
    typingIndicator.remove();
  }
}

/**
 * Add a message to chat and save to storage
 * @param {string} role - The role of the message sender
 * @param {string} content - The message content
 */
function addMessage(role, content) {
  addMessageToDOM(role, content);

  // Save to storage
  chrome.storage.local.get([STORAGE_KEYS.CHAT_HISTORY], (result) => {
    const chatHistory = result[STORAGE_KEYS.CHAT_HISTORY] || [];
    chatHistory.push({ role, content });
    chrome.storage.local.set({ [STORAGE_KEYS.CHAT_HISTORY]: chatHistory });
  });
}

/**
 * Find the ChatGPT tab
 * @returns {Promise<chrome.tabs.Tab|null>} The ChatGPT tab or null if not found
 */
async function findChatGPTTab() {
  const tabs = await chrome.tabs.query({ url: CHATGPT_URLS });
  return tabs.length > 0 ? tabs[0] : null;
}

/**
 * Check if the content script is ready in the ChatGPT tab
 * @param {number} tabId - The ID of the tab to check
 * @returns {Promise<boolean>} True if ready, false otherwise
 */
async function checkContentScriptReady(tabId) {
  try {
    const response = await chrome.tabs.sendMessage(tabId, { action: 'checkChatGPTTab' });
    return response && response.success;
  } catch (error) {
    console.error('Content script not ready:', error);
    return false;
  }
}

/**
 * Call ChatGPT via DOM manipulation
 * @param {string} userMessage - The user's message
 * @returns {Promise<string>} The ChatGPT response
 */
async function callChatGPT(userMessage) {
  const candidateProfile = document.getElementById('candidateProfile').value.trim();
  const jobDescription = document.getElementById('jobDescription').value.trim();

  if (!candidateProfile && !jobDescription) {
    return 'Please provide your candidate profile in Settings and/or paste a job description above.';
  }

  // Build the full message with context
  const fullMessage = `I need help with a job application. Here's the context:

CANDIDATE PROFILE:
${candidateProfile || 'Not provided'}

JOB DESCRIPTION:
${jobDescription || 'Not provided'}

My question: ${userMessage}`;

  // Find ChatGPT tab
  const chatGPTTab = await findChatGPTTab();
  if (!chatGPTTab) {
    return 'Please open ChatGPT in a tab (chatgpt.com or chat.openai.com) and try again.';
  }

  console.log('Found ChatGPT tab:', chatGPTTab.id, 'URL:', chatGPTTab.url);

  // Check if content script is ready
  const isReady = await checkContentScriptReady(chatGPTTab.id);
  if (!isReady) {
    return 'Error: Content script not loaded in ChatGPT tab. Please refresh the ChatGPT page and try again.';
  }

  try {
    // Send message to ChatGPT tab
    const response = await chrome.tabs.sendMessage(chatGPTTab.id, {
      action: 'sendToChatGPT',
      message: fullMessage
    });

    if (response.success) {
      return response.response;
    } else {
      return `Error: ${response.error}`;
    }
  } catch (error) {
    console.error('Error sending message to ChatGPT:', error);
    return `Error: Could not communicate with ChatGPT tab. ${error.message}`;
  }
}

/**
 * Send a chat message to ChatGPT
 */
async function sendChatMessage() {
  const chatInput = document.getElementById('chatInput');
  const sendBtn = document.getElementById('sendBtn');
  const message = chatInput.value.trim();

  if (!message) return;

  // Add user message to chat
  addMessage('user', message);
  chatInput.value = '';

  // Disable send button while loading
  sendBtn.disabled = true;
  sendBtn.textContent = BUTTON_STATES.LOADING;

  // Show typing indicator
  showTypingIndicator();

  // Get response from ChatGPT
  const response = await callChatGPT(message);

  // Hide typing indicator
  hideTypingIndicator();

  addMessage('assistant', response);

  // Re-enable send button
  sendBtn.disabled = false;
  sendBtn.textContent = 'Send';
}

// Settings functionality
document.getElementById('toggleSettings').addEventListener('click', toggleSettings);
document.getElementById('saveSettings').addEventListener('click', saveSettings);

// Chat functionality
document.getElementById('sendBtn').addEventListener('click', sendChatMessage);
document.getElementById('chatInput').addEventListener('keypress', (e) => {
  if (e.key === 'Enter') {
    sendChatMessage();
  }
});

// Clear conversation
document.getElementById('clearConversation').addEventListener('click', () => {
  if (confirm(CLEAR_CONFIRM_MESSAGE)) {
    chrome.storage.local.set({ [STORAGE_KEYS.CHAT_HISTORY]: [] }, () => {
      const chatMessages = document.getElementById('chatMessages');
      chatMessages.innerHTML = '';
      addMessageToDOM('assistant', CLEARED_MESSAGE);
    });
  }
});

// Load settings on popup open
loadSettings();
