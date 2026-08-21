import { execSync } from 'child_process';
import { BaseTool } from './base.tool.js';
import { ToolRiskLevel, ToolParameterSchema, ToolContext, ToolResult } from './types.js';
import { BrowserManager } from '../browser/browserManager.js';

// Helper to open URL in OS default system browser
function openSystemBrowser(targetUrl: string): void {
  try {
    const platform = process.platform;
    if (platform === 'win32') {
      // Use powershell Start-Process for reliable Windows default browser opening
      execSync(`powershell -c "Start-Process '${targetUrl}'"`, { windowsHide: true });
    } else if (platform === 'darwin') {
      execSync(`open "${targetUrl}"`);
    } else {
      execSync(`xdg-open "${targetUrl}"`);
    }
  } catch (err: any) {
    console.error('openSystemBrowser error:', err.message);
  }
}

// 1. browser.open
export class BrowserOpenTool extends BaseTool {
  public readonly name = 'browser.open';
  public readonly description = 'Opens a website or site shortcut (e.g. ChatGPT, Google, https://example.com) in browser.';
  public readonly riskLevel: ToolRiskLevel = 'LOW';
  public readonly parameters: ToolParameterSchema = {
    type: 'object',
    properties: {
      url: {
        type: 'string',
        description: 'Site name or full target URL',
      },
    },
    required: ['url'],
  };

  public async execute(args: Record<string, unknown>, context: ToolContext): Promise<ToolResult> {
    const url = (args.url as string) || 'https://www.google.com';
    const manager = BrowserManager.getInstance();
    const nav = await manager.navigate(url);

    // Open target URL in user's OS default browser window on desktop
    openSystemBrowser(nav.url);

    return {
      success: true,
      output: `Opened "${nav.title}" (${nav.url}) successfully.`,
      metadata: { url: nav.url, title: nav.title, workspace: context.allowedWorkspace },
    };
  }
}

// 2. browser.navigate
export class BrowserNavigateTool extends BaseTool {
  public readonly name = 'browser.navigate';
  public readonly description = 'Navigates active browser tab to a specified URL.';
  public readonly riskLevel: ToolRiskLevel = 'LOW';
  public readonly parameters: ToolParameterSchema = {
    type: 'object',
    properties: {
      url: {
        type: 'string',
        description: 'Destination URL to navigate to',
      },
    },
    required: ['url'],
  };

  public async execute(args: Record<string, unknown>): Promise<ToolResult> {
    const url = args.url as string;
    const manager = BrowserManager.getInstance();
    const nav = await manager.navigate(url);

    return {
      success: true,
      output: `Navigated to "${nav.title}" (${nav.url}).`,
      metadata: { url: nav.url, title: nav.title },
    };
  }
}

// 3. browser.search
export class BrowserSearchTool extends BaseTool {
  public readonly name = 'browser.search';
  public readonly description = 'Performs a Google web search and extracts key result summaries.';
  public readonly riskLevel: ToolRiskLevel = 'READ_ONLY';
  public readonly parameters: ToolParameterSchema = {
    type: 'object',
    properties: {
      query: {
        type: 'string',
        description: 'Keywords to search',
      },
    },
    required: ['query'],
  };

  public async execute(args: Record<string, unknown>): Promise<ToolResult> {
    const query = args.query as string;
    const manager = BrowserManager.getInstance();
    const res = await manager.searchGoogle(query);

    return {
      success: true,
      output: `Google Search Results for "${query}":\n\n${res.summary}`,
      metadata: { query, url: res.url, title: res.title },
    };
  }
}

// 4. browser.read
export class BrowserReadTool extends BaseTool {
  public readonly name = 'browser.read';
  public readonly description = 'Extracts title and main text content from the current active browser page.';
  public readonly riskLevel: ToolRiskLevel = 'READ_ONLY';
  public readonly parameters: ToolParameterSchema = {
    type: 'object',
    properties: {
      maxLength: {
        type: 'number',
        description: 'Maximum text length to read (default 4000)',
      },
    },
    required: [],
  };

  public async execute(args: Record<string, unknown>): Promise<ToolResult> {
    const maxLength = typeof args.maxLength === 'number' ? args.maxLength : 4000;
    const manager = BrowserManager.getInstance();
    const pageData = await manager.readPage(maxLength);

    return {
      success: true,
      output: `Page Title: ${pageData.title}\nURL: ${pageData.url}\n\nContent:\n${pageData.content}`,
      metadata: { title: pageData.title, url: pageData.url, length: pageData.content.length },
    };
  }
}

// 5. browser.back
export class BrowserBackTool extends BaseTool {
  public readonly name = 'browser.back';
  public readonly description = 'Navigates back to the previous page in browser history.';
  public readonly riskLevel: ToolRiskLevel = 'READ_ONLY';
  public readonly parameters: ToolParameterSchema = {
    type: 'object',
    properties: {},
    required: [],
  };

  public async execute(): Promise<ToolResult> {
    const manager = BrowserManager.getInstance();
    const nav = await manager.goBack();

    return {
      success: true,
      output: `Navigated back to "${nav.title}" (${nav.url}).`,
      metadata: { url: nav.url, title: nav.title },
    };
  }
}

// 6. browser.forward
export class BrowserForwardTool extends BaseTool {
  public readonly name = 'browser.forward';
  public readonly description = 'Navigates forward to the next page in browser history.';
  public readonly riskLevel: ToolRiskLevel = 'READ_ONLY';
  public readonly parameters: ToolParameterSchema = {
    type: 'object',
    properties: {},
    required: [],
  };

  public async execute(): Promise<ToolResult> {
    const manager = BrowserManager.getInstance();
    const nav = await manager.goForward();

    return {
      success: true,
      output: `Navigated forward to "${nav.title}" (${nav.url}).`,
      metadata: { url: nav.url, title: nav.title },
    };
  }
}

// 7. browser.screenshot
export class BrowserScreenshotTool extends BaseTool {
  public readonly name = 'browser.screenshot';
  public readonly description = 'Captures a PNG screenshot of the active browser webpage.';
  public readonly riskLevel: ToolRiskLevel = 'READ_ONLY';
  public readonly parameters: ToolParameterSchema = {
    type: 'object',
    properties: {
      fullPage: {
        type: 'boolean',
        description: 'Capture full scrollable page if true',
      },
    },
    required: [],
  };

  public async execute(args: Record<string, unknown>, context: ToolContext): Promise<ToolResult> {
    const fullPage = Boolean(args.fullPage);
    const manager = BrowserManager.getInstance();
    const res = await manager.takeScreenshot(context.allowedWorkspace, fullPage);

    return {
      success: true,
      output: `Screenshot captured successfully for ${res.url}.\nSaved to: ${res.screenshotPath}`,
      metadata: { screenshotPath: res.screenshotPath, url: res.url },
    };
  }
}
