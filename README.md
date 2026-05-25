# VanillaBean.ai Chrome Extension

A Chrome extension that provides ChatGPT-powered assistance for job applications through DOM manipulation.

## Features

- **ChatGPT Integration**: Get personalized advice about job applications by interacting with ChatGPT directly
- **Context-Aware Responses**: ChatGPT answers based on your candidate profile and the job description
- **Persistent Settings**: Your candidate profile and job descriptions are saved locally in Chrome storage
- **Modern UI**: Clean, gradient-based design with smooth animations
- **Accessibility**: ARIA labels and keyboard navigation support

## Installation

1. Open Chrome and go to `chrome://extensions/`
2. Enable "Developer mode" in the top right corner
3. Click "Load unpacked"
4. Select this folder (`/Users/agodghate/sg/pre_fill`)

## Usage

### ChatGPT Assistant
1. Open ChatGPT in a browser tab (chatgpt.com or chat.openai.com)
2. Click the extension icon in your browser toolbar
3. Click "Settings" to open the settings panel
4. Paste your candidate profile/resume details in the "Candidate Profile" field
5. Click "Save Settings"
6. Paste the job description in the "Job Description" field
7. Ask questions in the chat box (e.g., "Am I a good fit for this role?", "What skills should I highlight?", "Help me write a cover letter")
8. The extension will send your question to ChatGPT with context from your profile and the job description
9. ChatGPT's response will appear in the chat interface

## Requirements

- Chrome browser with Manifest V3 support
- ChatGPT account (free or paid)

## Technical Details

- **Manifest Version**: 3
- **Architecture**: Content script injection for DOM manipulation
- **Storage**: Chrome Storage API for persistent data
- **Security**: Content Security Policy (CSP) enabled
- **Accessibility**: ARIA labels and roles for screen readers

### Project Structure

```
pre_fill/
├── manifest.json          # Extension manifest
├── background.js          # Service worker for side panel management
├── popup.html            # Side panel UI
├── popup.js              # Side panel logic
├── content.js            # Content script for form detection
├── chatgpt-injector.js   # Content script for ChatGPT DOM manipulation
└── README.md             # This file
```

### Key Components

- **background.js**: Service worker that handles extension lifecycle and side panel opening
- **popup.js**: Main logic for the side panel UI, including settings management and chat functionality
- **chatgpt-injector.js**: Content script that manipulates ChatGPT's DOM to send messages and retrieve responses
- **content.js**: Content script for detecting form fields on web pages

## Privacy

- Your candidate profile and job descriptions are stored locally in Chrome's storage
- The extension communicates directly with ChatGPT through DOM manipulation (no API keys required)
- No data is collected or stored by the extension developer
- All interactions happen between your browser and ChatGPT

## Development

This project follows industry best practices:

- **Constants**: Magic numbers and strings are defined as constants
- **JSDoc**: Functions are documented with JSDoc comments
- **Error Handling**: Proper try-catch blocks and error messages
- **Accessibility**: ARIA labels and semantic HTML
- **Security**: Content Security Policy implemented
- **Code Organization**: Separation of concerns across files
