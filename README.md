# Personal Local AI Desktop Assistant

A secure, sandboxed personal AI desktop assistant built with Vue 3, TypeScript, Tailwind CSS, Node.js sidecar core, and Tauri desktop integration.

---

## Folder Structure

```
personal-agent/
├── src/                       # Vue 3 Frontend UI
│   ├── assets/                # CSS and Tailwind styles
│   ├── components/            # UI components (AssistantChat, TranscriptionBox, StatusBadge, LogsViewer)
│   ├── composables/           # Shared interaction logic (useAgent)
│   ├── store/                 # State management (Pinia)
│   ├── types/                 # TypeScript interfaces
│   ├── App.vue                # Main layout frame
│   └── main.ts                # Vue entry point
├── src-agent/                 # Node.js Agent Core Sidecar
│   ├── src/
│   │   ├── config/            # Environment settings
│   │   ├── tools/             # BaseTool security class & sandbox definitions
│   │   ├── utils/             # Logger & ErrorHandler utilities
│   │   └── index.ts           # Sidecar bootstrap script
├── src-tauri/                 # Tauri Rust Desktop App Configuration
│   ├── src/main.rs            # Rust desktop entry point
│   ├── tauri.conf.json        # Window & security config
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

### Running Development Server (Vue 3 + Vite Frontend)

To launch the web interface in development mode:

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
| `AGENT_PORT` | `8080` | Port for Node sidecar runtime |
| `LOG_LEVEL` | `info` | System log verbosity |
| `ALLOWED_WORKSPACE` | `c:/git/workspace` | Restricted workspace root directory |
