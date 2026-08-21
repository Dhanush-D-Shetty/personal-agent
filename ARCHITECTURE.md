# System Architecture: Local Personal AI Desktop Assistant

This document details the software architecture, process boundaries, security models, data schemas, and folder structures for the local personal AI desktop assistant.

---

## 1. Technology Stack Evaluation

Before finalizing the architecture, we evaluated the suitability of the proposed stack:

| Technology | Recommended? | Technical Justification & Trade-offs |
| :--- | :--- | :--- |
| **Vue 3 + Tailwind CSS** | **Yes** | Excellent for building a responsive, highly dynamic, premium desktop UI. Vue 3's Composition API + Vite ensures sub-second reload times during development. |
| **Tauri** | **Yes** | Uses the system's native webview instead of embedding Chromium, reducing memory footprint (~150MB+ saved compared to Electron). Written in Rust, providing robust native system access (system tray, autostart, window APIs). |
| **Node.js** | **Yes** | Required for running the OpenAI Agents SDK and Playwright. Since Tauri runs a Rust backend, Node.js will run as an autonomous **Sidecar Process** managed by Tauri. |
| **OpenAI Agents SDK** | **Yes** | Provides high-level abstractions for Agent loops, thread/session history management, and clean tool calling. |
| **Playwright** | **Yes** | Crucial for robust browser automation. Unlike standard HTTP fetch requests, Playwright handles SPA rendering, executes JS, and allows headful interaction (letting the user see the browser window if they command it). |
| **SQLite** | **Yes** | The standard for local relational data. It is lightweight, file-based, and will hold audit logs, system configurations, and semantic memories (vector/key-value). |
| **Git CLI** | **Yes** | Interacting with the system Git CLI via Node's `child_process` (wrapped in `simple-git`) is lightweight and matches developers' local environments. |

---

## 2. Process Boundaries & Architecture

A primary requirement is that the AI agent **must not** have unrestricted system access. To enforce this, the application is divided across two main runtime environments with a secure communication bridge.

```mermaid
graph TD
    subgraph UI_Process ["Tauri GUI Process (Vue 3 / Webview)"]
        UI[Vue 3 Chat UI] <--> Store[Pinia State]
        UI -->|Record Voice| Audio[Web Audio API / Native Mic]
    end

    subgraph Host_Process ["Tauri Core (Rust Runtime)"]
        Host[Tauri Main Runtime] -->|Spawns & Monitors| Sidecar[Node.js Sidecar Process]
        Host <-->|Secure IPC| UI
        Host -.->|Handles Native OS APIs| OS[OS Autostart/SysTray]
    end

    subgraph Agent_Process ["Agent Runtime (Node.js Sidecar)"]
        Server[Express / WebSocket Server] <--> Orchestrator[OpenAI Agent Engine]
        Orchestrator <--> AgentLoop[Agent Step Loop]
        AgentLoop <--> Sandbox[Tool Sandbox Manager]
        
        subgraph Tool_Execution_Layer
            Sandbox --> Playwright[Playwright Browser]
            Sandbox --> Git[Git CLI / simple-git]
            Sandbox --> SQLite[SQLite db: Memory/Logs]
        end
    end

    %% Communication Bridges
    UI <-->|WebSocket: Events & Stream| Server
    Sidecar -.->|Stdin/Stdout| Host
```

### Process Selection: Inside Tauri vs. Separate Local Process
> [!IMPORTANT]
> The AI agent and tool execution layer **should run as a separate local Node.js process (Sidecar)** managed by the Tauri host.
> 
> *Reasoning:* A Tauri frontend is sandboxed inside a system Webview and lacks native Node.js API access (meaning Playwright, full SQLite native drivers, and Node-based SDKs cannot run directly within the browser context). By launching a separate local Node.js process, we isolate system-level actions (Git, Playwright) to a dedicated worker, communicating with the UI via secure local WebSockets.

---

## 3. Communication Architecture

### A. Tauri Host <-> Node.js Sidecar
Tauri manages the lifecycle of the Node.js process using the Tauri Sidecar API.
- **Lifecycle:** When Tauri starts, it launches the Node.js executable. When Tauri exits, it terminates the Node.js process.
- **Inter-process Communication:** Secure loopback WebSocket (`ws://127.0.0.1:<port>`). During startup, Tauri generates a random cryptographically secure token (JWT) and passes it to the Node.js process via command-line arguments. The Node.js server rejects any WebSocket connection that fails to provide this token.

### B. Agent <-> Tools
The OpenAI Agents SDK provides structured tool calling.
1. The Agent evaluates the user input and decides to trigger a tool.
2. The agent returns a `tool_call` object containing `tool_name` and `arguments` (JSON).
3. The Orchestrator intercepts this call and passes it to the **Tool Sandbox Manager**.
4. The Sandbox evaluates the tool's risk level. If user confirmation is required, the loop halts and sends an approval request event to the UI.
5. Once approved, the Sandbox runs the code, captures stdout/errors, and returns the result to the Agent.

---

## 4. Folder Structure

The project is structured to enforce isolation between the Tauri native host, the Vue 3 frontend, and the Node.js Agent runtime.

```
personal-agent/
├── src-tauri/                 # Tauri Rust Configuration & System Integration
│   ├── src/
│   │   └── main.rs            # Main launcher, tray setup, autostart, sidecar spawning
│   └── tauri.conf.json        # Tauri permissions and sidecar definition
├── src/                       # Frontend Application (Vue 3 / TypeScript)
│   ├── assets/                # Styling and static images
│   ├── components/            # UI components (Chat, TranscriptionBox, LogsViewer)
│   ├── composables/           # Shared UI logic (useSpeech, useAgentWS)
│   ├── store/                 # State management (Pinia)
│   ├── App.vue                # Main UI frame
│   └── main.ts                # Vue entry point
├── src-agent/                 # Agent Runtime & Tool System (Node.js / TypeScript)
│   ├── src/
│   │   ├── config/            # Application settings & environment loaders
│   │   ├── db/                # SQLite connection and migration scripts
│   │   ├── tools/             # Concrete tool implementations
│   │   │   ├── base.tool.ts   # Abstract Base Tool Class
│   │   │   ├── browser.ts     # Playwright tools (open, search, read)
│   │   │   ├── git.ts         # Git CLI tools (status, checkout)
│   │   │   └── system.ts      # Open Application tools
│   │   ├── orchestrator/      # Agent Orchestrator & Loop Core
│   │   ├── services/          # Memory (SQLite), Speech Engine, WebSocket server
│   │   └── index.ts           # Main entry point (starts server, connects SQLite)
│   ├── tsconfig.json
│   └── package.json
└── package.json               # Root monorepo workspace configuration
```

---

## 5. Security & Permission Model

### A. Risk Classification
Tools are statically classified into three risk levels:

| Risk Level | Description | Action Required |
| :--- | :--- | :--- |
| **LOW** | Read-only actions that do not modify state or execute unknown commands. | Execute immediately, log event. |
| **MEDIUM** | State-altering actions restricted to sandboxed directories, or opening non-interactive browser windows. | Auto-execute if matching a persistent user rule, otherwise ask. |
| **HIGH** | Out-of-bounds file modifications, git checkouts with file overwrites, opening system applications, or writing files. | **Always halt loop and prompt for GUI confirmation.** |

### B. Tool Interface (`base.tool.ts`)
All tools extend the abstract `BaseTool` class:

```typescript
import { RiskLevel, ToolParameterSchema } from './types';

export abstract class BaseTool {
  public abstract readonly name: string;
  public abstract readonly description: string;
  public abstract readonly riskLevel: RiskLevel;
  public abstract readonly parameters: ToolParameterSchema;

  /**
   * Performs basic validation (e.g. workspace constraint) before running the tool logic.
   */
  public async run(args: any, context: ToolContext): Promise<ToolResult> {
    try {
      this.validateArguments(args);
      await this.enforceSandboxSecurity(args, context);
      return await this.execute(args, context);
    } catch (error: any) {
      return {
        success: false,
        output: `Validation/Security Error: ${error.message}`,
      };
    }
  }

  protected abstract execute(args: any, context: ToolContext): Promise<ToolResult>;

  private validateArguments(args: any): void {
    // Schema validation using JSON Schema validator (e.g., Ajv)
  }

  private async enforceSandboxSecurity(args: any, context: ToolContext): Promise<void> {
    // If the tool accesses local files, verify target path resolves inside context.allowedWorkspace
  }
}
```

### C. Security Boundaries
1. **Workspace Boundary:** The agent runtime keeps an active `allowedWorkspace` path (configured in the SQLite database). Any tool trying to access directories outside this root folder is immediately rejected.
2. **Launch Allowlist:** `system.openApplication` validates the target executable against a hardcoded list of verified applications (e.g. `code.exe`, `chrome.exe`, `git-bash.exe`).
3. **Write Isolation:** The AI cannot write files in arbitrary directories. It is restricted to standard markdown files inside the designated workspace.

---

## 6. Communication & Event Model

The WebSocket connection uses structured JSON frames to communicate in real-time.

### Event Schema
```typescript
interface EventFrame<T = any> {
  event: string;        // e.g. "agent:status", "agent:stream", "approval:request", "approval:response"
  payload: T;
  timestamp: string;
}
```

### Sequence Flow: High-Risk Tool Execution

```mermaid
sequenceDiagram
    participant UI as Vue UI (Webview)
    participant AG as Agent Orchestrator (Node)
    participant TS as Tool Sandbox (Node)
    participant DB as SQLite DB
    
    AG->>AG: Reason: "Need to switch branch"
    AG->>TS: Invoke: git.checkout(branch="main")
    Note over TS: Tool risk classification: HIGH
    TS->>UI: WebSocket Send: "approval:request" (tool="git.checkout", args={branch: "main"})
    UI->>UI: Show popup confirmation dialog
    UI-->>TS: WebSocket Response: "approval:response" (approved=true)
    TS->>TS: Execute git command locally
    TS->>DB: Log execution history in Audit Log
    TS-->>AG: Return execution output (success: true)
    AG->>UI: WebSocket Send: "agent:stream" ("I have successfully switched to the main branch.")
```

---

## 7. Memory & Data Layer (SQLite Schema)

SQLite runs in the Node.js Agent process. It contains three main tables: configuration settings, memory key-value stores, and audit logs.

```sql
-- 1. Configuration Table (System and Agent preferences)
CREATE TABLE IF NOT EXISTS system_config (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 2. Long-term memory store for user preferences and project configurations
CREATE TABLE IF NOT EXISTS agent_memory (
    id TEXT PRIMARY KEY,
    memory_key TEXT NOT NULL,
    memory_value TEXT NOT NULL,
    context_tag TEXT, -- e.g., "project-preference", "personal-info"
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 3. Immutable audit logs for agent operations
CREATE TABLE IF NOT EXISTS audit_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
    agent_session_id TEXT NOT NULL,
    tool_name TEXT NOT NULL,
    arguments TEXT NOT NULL, -- JSON string
    risk_level TEXT NOT NULL,
    user_approved INTEGER NOT NULL, -- 0 for no (rejected/low risk auto), 1 for yes
    status TEXT NOT NULL, -- "SUCCESS", "FAILED", "BLOCKED", "REJECTED"
    output_summary TEXT -- Truncated tool response or error message
);
```

---

## 8. Voice Input & Output System

### Voice Input (Speech-to-Text)
To maintain a high performance, local-first model, audio capture and transcription follows a two-tier approach:
1. **Audio Capture:** Captured in the Vue 3 frontend using the native Web Audio API (MediaRecorder) to stream chunked raw audio via WebSocket to the Node.js process.
2. **Transcription Engine:**
   - **Local Inference:** Node.js sidecar routes the raw audio buffer to a local Whisper instance via `@xenova/transformers` (local WebGPU/CPU Whisper model) or local Whisper.cpp process.
   - **API Fallback:** If local hardware is constrained, the Node.js process wraps the audio and sends it to the OpenAI Whisper API.

### Voice Output (Text-to-Speech)
- The Vue 3 UI uses the browser's native **Web Speech API (`speechSynthesis`)** for lightweight, instant local voice greetings and responses.
- This requires zero dependencies, zero local models to load into VRAM, and runs entirely offline.

---

## 9. Error Handling, Logging, & Configurations

### Error Handling Strategy
- **Orchestrator Level:** If the LLM produces a malformed tool call, the Orchestrator catches the parsing error and passes the raw error back to the LLM (e.g. *"Error: Invalid arguments JSON. Please try again with valid properties..."*).
- **Tool Level:** All tools must wrap execution in `try-catch` blocks. The tool must never throw an unhandled exception to the main Node process; it must return a `ToolResult` where `success = false` and `output = error.message`.

### Logging Strategy
- **Standard Output:** The sidecar logs system events, warnings, and system metrics to `stdout`/`stderr`.
- **System Logger:** Node.js writes detailed runtime trace files to the user's AppData directory (`%APPDATA%/personal-agent/logs/`).
- **Audit Logs:** Immutable actions (actions executed by the agent) are written to the SQLite `audit_logs` table.

### Configuration Management
- **Environment Settings:** Local API keys are read from an encrypted `.env` file at the root of the workspace directory.
- **Dynamic Config:** User choices (Workspace Paths, Default LLM Model, Speech Mode on/off) are updated in the SQLite `system_config` table and loaded on startup.

---

## 10. Verification & Test Plan

1. **Unit Testing:**
   - Test that `allowedWorkspace` path checking correctly flags path traversal attempts (e.g. `git.status` for `C:\Windows`).
   - Mock LLM responses to verify the parser handles malformed tool JSON without breaking the loop.
2. **Integration Verification:**
   - Launch Tauri and confirm the Node.js process starts and establishes the WebSocket handshake.
   - Test Playwright navigation in headless mode and check if text content is correctly fetched and injected into the LLM context.
3. **Manual Verification:**
   - Switch branch via voice command and verify the system halts, presents the confirmation dialog in Vue 3, logs the event in SQLite upon approval, and updates the branch state correctly.
