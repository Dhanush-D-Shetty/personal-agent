# Personal Local AI Desktop Assistant

A secure, sandboxed personal AI desktop assistant built with Vue 3, TypeScript, Tailwind CSS, Node.js sidecar core, and Tauri desktop integration.

---

## Architecture Overview

```
PersonalAssistant UI (Vue 3 / Pinia / Desktop Companion)
        ↓
    AIProvider Interface (Vendor-Agnostic)
        ↓
   ProviderFactory
        ↓
 Google Gemini API (v1beta / gemini-3.6-flash)
```

---

## Desktop AI Companion

The application includes a floating **Desktop AI Companion** orb:
- **Shared Agent Runtime:** Shares 100% of the active Pinia conversation state, WebSocket connection, and Gemini AI session (no duplicate agents or extra sessions created).
- **Interactive AI Orb:** Displays animated status halos (`idle`, `listening`, `thinking`, `speaking`, `executing`).
- **Drag & Position Memory:** Positionable anywhere on screen with automatic `localStorage` persistence and multi-monitor screen boundary clamping.
- **Mini Panel:** Clicking the orb opens a lightweight placeholder conversation panel (`CompanionMiniPanel.vue`) for quick prompts and voice triggers.
- **Settings Toggle:** Toggle ON/OFF via Assistant Settings (`Show Desktop Companion`).

---

## Folder Structure

```
personal-agent/
├── src/                       # Vue 3 Frontend UI
│   ├── assets/                # CSS and Tailwind styles
│   ├── components/            # Reusable UI Components
│   │   ├── DesktopCompanion.vue # Floating AI Orb Widget
│   │   ├── CompanionMiniPanel.vue # Lightweight Companion Chat Panel
│   │   ├── ChatWindow.vue     # Main Multi-Turn Chat Conversation Window
│   │   ├── MessageInput.vue   # Prompt Input & Explicit Copy Actions
│   │   ├── VoiceButton.vue    # STT Microphone Control
│   │   ├── TextGeneratorBox.vue # Copy & Cleanup Utility Box
│   │   ├── StatusIndicator.vue # Header Connection & Stop Speaking Badge
│   │   ├── ActivityPanel.vue  # Real-time Tool & Event Stream
│   │   ├── ApprovalDialog.vue # High-Risk Permission Approval Dialog
│   │   └── SettingsPanel.vue  # Assistant Settings Modal
│   ├── services/              # Web Speech API (STT / TTS) Service
│   ├── store/                 # Pinia Persistent State Store (agentStore.ts)
│   ├── types/                 # TypeScript Definitions
│   ├── App.vue                # Main Application Frame
│   └── main.ts                # Vue Entry Point
├── src-agent/                 # Node.js Agent Core Sidecar
│   ├── src/
│   │   ├── config/            # Environment settings
│   │   ├── providers/         # Vendor-agnostic LLM Providers (GeminiProvider)
│   │   ├── tools/             # BaseTool security class & sandbox definitions
│   │   ├── utils/             # Logger & ErrorHandler utilities
│   │   └── index.ts           # WebSocket Server & Multi-turn Session Core
├── src-tauri/                 # Tauri Rust Desktop App Configuration
│   ├── src/main.rs            # Rust desktop entry point
│   ├── tauri.conf.json        # Frameless, transparent multi-window config
│   └── Cargo.toml             # Rust package manifest
├── package.json               # Root scripts & dependencies
└── README.md
```

---

## Setup & Running Locally

### Prerequisites
- **Node.js**: v16.20+ or v18+
- **npm**: v8+
- *(Optional for native desktop compilation)*: **Rust / Cargo** (https://rustup.rs/) and Visual Studio C++ Build Tools.

### Installation

```bash
npm install
```

### Running Development Server

To run the complete Personal Assistant, open two terminal windows (or use terminal tabs):

1. **Start the Agent Sidecar Backend (Terminal 1):**
```bash
npm run sidecar
```
*Compiles `src-agent` and starts the WebSocket server on `ws://127.0.0.1:8080`.*

2. **Start the Vue 3 Frontend (Terminal 2):**
```bash
npm run dev
```

The application will be accessible at `http://localhost:1420`.

### Running Type Checks

```bash
npm run typecheck
```

### Running Linter

```bash
npm run lint
```

---

## Environment Variables

Copy `.env.example` to `.env`:

| Variable | Default | Description |
| :--- | :--- | :--- |
| `VITE_APP_TITLE` | `Personal AI Assistant` | App header title |
| `VITE_AGENT_WS_URL` | `ws://127.0.0.1:8080` | Sidecar WebSocket bridge URL |
| `GEMINI_API_KEY` | *(Your Key)* | Google AI Studio Gemini API Key |
| `AI_PROVIDER` | `gemini` | Selected AI Provider |
| `AGENT_PORT` | `8080` | Port for Node sidecar runtime |
| `LOG_LEVEL` | `info` | System log verbosity |
| `ALLOWED_WORKSPACE` | `c:/git/workspace` | Restricted workspace root directory |
