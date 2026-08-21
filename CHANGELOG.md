# Changelog

All notable changes to this project will be documented in this file.

## [0.1.0] - 2026-08-17

### Added
- Initial project foundation setup based on `ARCHITECTURE.md`.
- Vue 3 + TypeScript + Vite + Tailwind CSS frontend architecture.
- Modular component structure: `AssistantChat`, `TranscriptionBox`, `StatusBadge`, `LogsViewer`.
- Pinia state management store (`agentStore`).
- Node.js Agent Core sidecar structure (`src-agent/`) with `Logger`, `ErrorHandler`, and `BaseTool` sandbox abstract class.
- Tauri application configuration skeleton (`src-tauri/`).
- Code quality tooling: ESLint, Prettier, TypeScript configs.
- Environment setup (`.env`, `.env.example`, `.gitignore`).
