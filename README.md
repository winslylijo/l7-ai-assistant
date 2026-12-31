# L7 AI Assistant

A responsive AI chat workspace created as a portfolio project for **L-7 SOFTTECH Private Limited**. Built with React, Tailwind CSS, Vite and Node.js.

## Features

- Responsive dark cyan chat interface
- General, Business, Coding and Writing modes
- Conversation history stored in the browser, search and delete
- Copy AI responses and export conversations as text
- Server-side Gemini and local Ollama integrations
- Offline scripted demo mode for exploring the interface without a key

**Demo mode is not a language model.** Switch to Gemini or Ollama to receive real generated responses.

## Getting started

Requirements: Node.js 22 LTS or newer, npm, and an internet connection for installing dependencies.

```bash
npm install
npm run dev
```

Open http://localhost:5173 in your browser. If port 5173 is occupied, use the URL printed in your terminal.

## Enable real AI

Use a copy of the `.env.example` file. Keep the complete `.env` private; it is excluded by `.gitignore`.

```bash
cp .env.example .env
```

### Option A: Google Gemini

Create your own API key in [Google AI Studio](https://aistudio.google.com/). Edit `.env`:

```dotenv
AI_PROVIDER=gemini
GEMINI_API_KEY=YOUR_OWN_API_KEY
GEMINI_MODEL=
```

The backend tries to discover an available Gemini text model if the model is blank. If model discovery fails, set an available model ID for your account. Keep the key server-only. Gemini sends the chat conversation to Google's API; provider quotas, terms and pricing may apply. Live access is not included with this project.

### Option B: Local Ollama

Install [Ollama](https://ollama.com/) if it supports your device and choose a model that fits your RAM and CPU. Pull and run the model using the Ollama documentation. Make sure the local Ollama server is running at 127.0.0.1:11434.

```dotenv
AI_PROVIDER=ollama
OLLAMA_MODEL=YOUR_INSTALLED_MODEL_NAME
```

Restart the app after editing `.env`.

## Testing and production build

```bash
npm test
npm run build
npm start
```

The production server binds to 127.0.0.1 and serves http://localhost:4173 by default. This is a **local portfolio demo**, not an authenticated production SaaS. Before deploying publicly, implement access control, server rate limits, monitoring, a data/privacy policy and appropriate provider spending controls.

## Project structure

```text
l7-ai-assistant/
├── src/
│   ├── main.jsx        # React UI
│   └── styles.css      # Tailwind & responsive styling
├── server/
│   ├── api.mjs         # local API and provider adapters
│   └── start.mjs       # production static server
├── tests/
│   └── api.test.mjs    # API and mocked provider tests
├── vite.config.js
├── .env.example
└── package.json
```

## GitHub upload

Create a repository named `l7-ai-assistant`. From the project folder:

```bash
git init
git add .
git commit -m "Build L7 AI Assistant portfolio project"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/l7-ai-assistant.git
git push -u origin main
```

Create the remote without initializing an additional README. Verify `.env`, `node_modules`, and `dist` are excluded before uploading. Replace YOUR_USERNAME with your own GitHub username.

## API references

- [Gemini Generate Content](https://ai.google.dev/api/generate-content)
- [Ollama Chat API](https://docs.ollama.com/api/chat)

## About
L-7 SOFTTECH Private Limited — AI, SaaS & digital innovation.
