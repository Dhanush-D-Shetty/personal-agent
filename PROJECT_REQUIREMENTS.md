# Project Requirements & Architectural Blueprint
## Local Personal AI Desktop Assistant

This document outlines the architectural analysis, system requirements, security considerations, and developmental plan for building a local personal AI desktop assistant. 

---

## 1. Executive Summary & Core Principle
The goal is to build a highly secure, local, modular, and extensible personal AI desktop assistant. 

**Core Architectural Principle:**
* **Mediated Tool Execution Sandbox:** The AI agent **must not** have direct, unrestricted access to the host operating system. It interacts with the local environment exclusively through a wrapper that logs activity and prompts for user confirmation before executing risky operations.

---

## 2. Requirements Analysis

### A. Functional Requirements
1. **Startup & Lifecycle:**
   - Automatically launch on system boot.
   - Run unobtrusively in the background (e.g., system tray integration).
2. **User Notifications & Greetings:**
   - Proactively greet the user once the system is fully loaded and ready.
3. **Multimodal Input:**
   - Accept typed text commands via a GUI.
   - Accept spoken voice commands (Speech-to-Text).
4. **Natural Interaction:**
   - Maintain conversation history/context for natural turn-taking.
5. **Speech Transcription UI:**
   - Real-time or near-real-time transcription of voice input into a dedicated copyable text container in the UI.
6. **Browser Integration (Sandboxed):**
   - Open specific URLs in the default web browser (`browser.open`).
   - Query search engines (`browser.search`).
   - Scrape and parse text content from web pages (`browser.read`) to supply context to the LLM.
7. **Research & Citation:**
   - Provide explicit references, sources, and URLs when performing web-based research.
8. **Git Repositories Integration (Sandboxed):**
   - Query repository status (`git.status`).
   - Check current active branch (`git.currentBranch`).
   - Switch branches safely (`git.checkout`).
9. **Safety Interlocks:**
   - Automatically classify operations by risk level (e.g., Safe vs. Dangerous).
   - Require explicit GUI confirmation (e.g., modal or prompt) before executing risky tools (e.g., writing files, checking out files that overwrite changes, opening unknown applications).
10. **Visual Execution Status:**
    - Show real-time visual feedback of what action/tool the AI is running (e.g., "AI is searching Google...", "AI is reading git status...").
11. **Audit Logging:**
    - Maintain a local, chronological activity log of all executed commands, tools triggered, user confirmations, and system outputs.
12. **Context Persistence (Memory):**
    - Store and retrieve non-sensitive user preferences and project-specific paths/configurations across sessions.
13. **Agent Loop (Multi-Step Execution):**
    - Execute complex tasks that require chains of tool calls (e.g., "Find the latest release notes, summarize them, and checkout the new branch to check compatibility").

### B. Non-Functional Requirements
1. **Performance & Latency:**
   - Voice transcription should have sub-second latency.
   - Local LLM inference should be optimized for laptop hardware (GPU acceleration via WebGPU, Metal, or CUDA if available).
2. **Privacy & Offline Capability:**
   - Core operations (except web browsing/searching) must be fully functional offline.
   - No user data, transcriptions, or project structures should leak to external telemetry/servers without explicit consent.
3. **Maintainability & Extensibility:**
   - Adding new tools should be as simple as adding a new class or file conforming to a standard `Tool` interface.
4. **Observability:**
   - The system status (LLM connection, microphone status, workspace path) must be visible at a glance.
5. **Portability:**
   - Design with cross-platform compatibility in mind (Windows, macOS, Linux), initially optimizing for Windows.

---

## 3. Security Risk Assessment & Mitigation

| Threat / Risk | Impact | Mitigation Strategy |
| :--- | :--- | :--- |
| **Command Injection via LLM** (Prompt Injection) | High | The LLM must not construct raw shell commands. All inputs are parsed and passed as arguments to strictly typed APIs (e.g., using Node's `child_process.execFile` with an array of arguments, never `exec` with a raw string). |
| **Data Leakage (Sensitive Memory)** | Medium | Memory stores must strictly filter out credentials, keys, or passwords. Encrypt the local state file. |
| **Unbounded Local File Access** | High | Git tools must be strictly bound to a designated "Workspace" directory. The tool runner must validate that target paths lie within the allowed workspace boundary (no path traversal via `../../`). |
| **Malicious URL Access / Browser Hijacking** | Medium | Limit `browser.open` and `browser.read` to standard HTTP/HTTPS protocols. Implement a domain allowlist/denylist filter for autonomous reading. |
| **Accidental Code Loss (Git Operations)** | Medium | Prevent `git.checkout` if local files are uncommitted, unless the user explicitly bypasses the check via a confirmation modal. |
| **Microphone Eavesdropping** | Medium | Provide a visual indicator (red light/icon) when the microphone is listening, and implement a Push-to-Talk or easily accessible mute toggle. |

---

## 4. Architectural Challenges

1. **Local LLM Performance vs. Model Size:**
   - Laptops have constrained VRAM/RAM. Using a large model (e.g., 70B parameters) locally is too slow, while a small model (e.g., 8B/3B parameters) might fail at complex multi-step tool calls.
   *Resolution:* Design a dual-engine adapter supporting both a Local Engine (e.g., Ollama running Llama-3-8B/Phi-3) and a Remote API Engine (e.g., Anthropic Claude / OpenAI GPT-4o) with runtime switching.
2. **Reliable Tool Calling (Function Calling):**
   - Smaller local models are notorious for failing to output valid JSON for function calls.
   *Resolution:* Use structured outputs (schema enforcement) or strict JSON mode on the model provider, and implement robust regex-based repair fallbacks on the parser.
3. **The Agent Loop Halting Problem:**
   - An autonomous agent can enter an infinite loop of executing the same failed tool.
   *Resolution:* Implement a maximum step counter (e.g., limit to 5 steps per task) and require user intervention when the limit is reached.
4. **Cross-Process Communication (IPC):**
   - The desktop UI (Vue.js) and the system interface (Node/Rust) must communicate asynchronously with low latency.
   *Resolution:* Standard Electron IPC.

---

## 5. Major System Modules

* **Presentation Layer (GUI):** Built using **Vue 3**. Displays the chat history, speech transcription box (with copy-to-clipboard functionality), active agent status indicators, and permission/confirmation dialogs.
* **Desktop Host Wrapper:** Electron wrapper that manages window lifecycle, startup on boot, system tray, and native OS APIs. Serves as the IPC bridge between the GUI and the Agent Core.
* **Agent Orchestration Core:** Coordinates the main loop: **Reasoning -> Tool Selection -> Execution -> Observation**. Manages conversation memory (session context + long-term key-value storage).
* **Tool Execution Sandbox:** Contains concrete implementations of safety-scoped tools (`git`, `browser`, `system`). Wraps execution in safety checks (e.g., workspace directory checks).
* **Security & Permission Engine:** Evaluates risk levels for proposed tools (e.g., `git.status` = **LOW**, `git.checkout` = **HIGH**). Suspends agent execution and triggers a GUI confirmation prompt for High/Medium Risk operations.
* **Speech Processing Module:** Handles local audio recording and local/remote Speech-to-Text (STT) transcription.

---

## 6. Recommended Technology Stack

Given your background, we recommend using **Electron** with **Vue 3** and **TypeScript**.

* **Frontend:** Vue 3, Vite, Pinia (State Management), Tailwind CSS or Custom Vanilla CSS (Tailwind can be integrated easily with Vite).
* **Desktop Wrapper:** Electron (running Node.js 20+).
* **Agent Engine:** A custom, lightweight TypeScript-based Agent Loop for absolute control, transparency, and simplicity.
* **LLM Engine:**
  - *Remote / NIM:* NVIDIA NIM Free API (`meta/llama-3.1-8b-instruct` or `meta/llama-3.3-70b-instruct`).
  - *Local:* Ollama (serving Llama-3.1-8B-Instruct or Qwen-2.5-Coder-7B).
  - *Remote:* OpenAI API / Anthropic API (for fallback/advanced coding tasks).
* **Speech-to-Text:** Whisper API (Remote) or `@xenova/transformers` / local Whisper.node (Local).
* **Local Memory:** Lowdb (JSON database) for preferences, combined with simple semantic JSON files.

---

## 7. Proposed Architecture

### Core Interfaces

#### A. The Tool Interface
Every tool must implement a strict TypeScript interface:

```typescript
export type RiskLevel = 'LOW' | 'MEDIUM' | 'HIGH';

export interface ToolParameterSchema {
  type: string;
  properties: Record<string, any>;
  required: string[];
}

export interface Tool {
  name: string;
  description: string;
  parameters: ToolParameterSchema;
  riskLevel: RiskLevel;
  execute(args: any): Promise<any>;
}
```

#### B. The Agent Loop
The orchestrator maintains control of execution steps:

```typescript
while (agentActive && stepCount < maxSteps) {
  const llmResponse = await llm.generate(conversationHistory, toolsSchema);
  if (llmResponse.type === 'response') {
    return llmResponse.text; // Final answer
  } else if (llmResponse.type === 'tool_call') {
    const tool = tools.find(t => t.name === llmResponse.toolName);
    
    // 1. Audit Log the attempt
    auditLogger.log(`Agent requested tool: ${tool.name} with args: ${JSON.stringify(llmResponse.args)}`);

    // 2. Risk Level Evaluation
    if (tool.riskLevel === 'HIGH' || tool.riskLevel === 'MEDIUM') {
      const confirmed = await ipc.requestUserConfirmation(tool, llmResponse.args);
      if (!confirmed) {
        auditLogger.log(`Tool ${tool.name} rejected by user.`);
        conversationHistory.push({ role: 'tool', name: tool.name, content: 'Error: User rejected execution of this tool.' });
        continue;
      }
    }

    // 3. Execution
    try {
      const result = await tool.execute(llmResponse.args);
      conversationHistory.push({ role: 'tool', name: tool.name, content: JSON.stringify(result) });
    } catch (error) {
      conversationHistory.push({ role: 'tool', name: tool.name, content: `Error executing tool: ${error.message}` });
    }
  }
  stepCount++;
}
```

---

## 8. Development Phases

* **Phase 1: Foundation (Security & IPC Architecture)**
  - Establish the Electron + Vite + Vue 3 + TypeScript boilerplate.
  - Build the core directory sandbox checks and `AuditLogger` (writing to a secure local file).
  - Setup the IPC communication between the Vue renderer and the Node.js main process.

* **Phase 2: User Interface & LLM Integration**
  - Create the visual interface with a clean dark mode, visual action indicators, and the copyable speech text box.
  - Integrate the LLM client (supporting local Ollama and remote APIs) and the custom Agent Loop.

* **Phase 3: Tool Execution & Sandbox Implementation**
  - Implement the safe tools: `browser.open`, `browser.search`, `browser.read`, `git.status`, `git.currentBranch`, `git.checkout`, and `system.openApplication` (validated against a config allowlist).
  - Implement the UI Confirmation modal for Medium/High risk tasks.

* **Phase 4: Lifecycle, Persistence & Polish**
  - Auto-start configuration (writing to Windows Registry or Startup folder).
  - Greet-on-ready logic (utilizing the audio output of the OS or silent desktop notification).
  - Local context memory (storing project workspace paths).

---

## 9. Important Points to Consider (Gaps / Enhancements)

After reviewing your list of 17 requirements, here are critical items that were missing or require extra consideration:

1. **Workspace Boundary Definition:**
   - The system needs a concept of a "workspace path" (e.g. `c:/git/my-projects`). The `git` tools must throw an error if the agent attempts to target paths outside this folder. Without this, prompt injection could force the agent to run `git` commands in root folders or modify internal OS folders.
2. **Audio/Microphone Access Control:**
   - Speech-to-Text requires access to the microphone. The application needs a clear "Mute" toggle and "Active Listening" visual indicator so you know exactly when audio is being processed.
3. **Application Allowlist for `system.openApplication`:**
   - Allowing the AI to launch any application is dangerous. We must implement a configuration file containing an allowlist of permitted execution paths (e.g., VS Code, Chrome, Git Bash, Calculator) and refuse to launch anything else.
4. **Token Rate-Limiting & Cost Protection:**
   - If using remote APIs (Anthropic/OpenAI), an agent stuck in a loop can drain credit quickly. The loop must have a daily cost/token ceiling.
5. **Handling Git Detached HEAD / Merges:**
   - If the AI runs `git.checkout` and enters a detached HEAD state, or causes a merge conflict, it might get stuck. The system must recognize these states as high-risk and notify the user immediately rather than attempting to resolve it autonomously.
6. **Graceful Failures:**
   - What happens when Ollama is not running or the microphone is unplugged? The UI must show beautiful warning states indicating tool disconnection rather than crashing.

---

## 10. Next Steps

1. Review this requirements and architecture analysis.
2. Setup the workspace directories.
3. Create the implementation plan (`implementation_plan.md`) for Phase 1.
