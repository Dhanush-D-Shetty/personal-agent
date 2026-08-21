import { chromium, Browser, BrowserContext, Page } from 'playwright';
import path from 'path';
import fs from 'fs';
import { Logger } from '../utils/logger.js';
import { AppError } from '../utils/errorHandler.js';
import { AuditLogger } from '../audit/auditLogger.js';

export class BrowserManager {
  private static instance: BrowserManager;
  private browser: Browser | null = null;
  private context: BrowserContext | null = null;
  private activePage: Page | null = null;
  private logger = new Logger('BrowserManager');

  public static getInstance(): BrowserManager {
    if (!BrowserManager.instance) {
      BrowserManager.instance = new BrowserManager();
    }
    return BrowserManager.instance;
  }

  public async getPage(): Promise<Page> {
    if (!this.browser || !this.browser.isConnected()) {
      this.logger.info('Launching Chromium browser instance...');
      this.browser = await chromium.launch({
        headless: true, // Headless mode prevents GPU renderer crashes on heavy media sites like YouTube
        args: [
          '--no-sandbox',
          '--disable-setuid-sandbox',
          '--disable-dev-shm-usage',
          '--disable-gpu',
        ],
      });
      this.context = await this.browser.newContext({
        viewport: { width: 1280, height: 800 },
        userAgent:
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      });
    }

    if (!this.activePage || this.activePage.isClosed()) {
      this.activePage = await this.context!.newPage();
      this.logger.info('Created new Playwright browser page.');
    }

    return this.activePage;
  }

  public parseUserBrowserIntent(input: string): { isBrowserAction: boolean; isResearchWorkflow?: boolean; researchTopic?: string; finalUrl: string; targetDescription: string } | null {
    if (!input || !input.trim()) return null;

    let raw = input.trim();
    let lower = raw.toLowerCase();

    // 1. Normalize Speech-to-Text phonetic mishearings
    lower = lower
      .replace(/\baaj\s+gpt\b/i, 'ask gpt')
      .replace(/\bax\s+gpt\b/i, 'ask gpt')
      .replace(/\basks\s+gpt\b/i, 'ask gpt')
      .replace(/\bu\s*tube\b/i, 'youtube')
      .replace(/\byou\s*tube\b/i, 'youtube')
      .replace(/\bchat\s*gpt\b/i, 'chatgpt')
      .replace(/\bg\s*b\s*d\b/i, 'gpt')
      .replace(/\bg\s*b\s*t\b/i, 'gpt');

    // 2. Strip leading polite/conversational prefixes
    lower = lower.replace(/^(?:can\s+you\s+|could\s+you\s+|please\s+|would\s+you\s+|kindly\s+|hey\s+assistant\s+)+/i, '').trim();

    // 3. Strip trailing polite/filler suffixes
    lower = lower.replace(/\s+(?:buddy|badi|please|for me|thanks|assistant|bro|friend|now|today)$/gi, '').trim();

    // 4. Research Workflow Intent Parsing
    // Examples: "Find the official documentation for Playwright", "Find references for Vue 3 Composition API", "Search for the official Git documentation", "Find three reliable references about X"
    const researchMatch = lower.match(/^(?:find|search|get|look\s+up|research)(?:\s+(?:the|three|reliable|several|official|some))*\s+(?:documentation|docs|references|info|information)\s+(?:for|about|on|of)\s+(.+)$/i) ||
                          lower.match(/^(?:find|search)(?:\s+for)*\s+the\s+official\s+(.+?)\s+(?:documentation|docs)$/i) ||
                          lower.match(/^research\s+(.+)$/i);

    if (researchMatch && researchMatch[1]) {
      const topic = researchMatch[1].trim();
      return {
        isBrowserAction: true,
        isResearchWorkflow: true,
        researchTopic: topic,
        finalUrl: `https://www.google.com/search?q=${encodeURIComponent(`${topic} official documentation`)}`,
        targetDescription: `Research Workflow for "${topic}"`,
      };
    }

    // 5. Pattern: "play <query> on/in YouTube"
    const playYtMatch = lower.match(/^play\s+(.+?)\s+(?:on|in|via)\s+youtube$/i);
    if (playYtMatch) {
      const query = playYtMatch[1].trim();
      return {
        isBrowserAction: true,
        finalUrl: `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`,
        targetDescription: `YouTube search for "${query}"`,
      };
    }

    // 6. Pattern: "open <query> in/on/via <site>" (e.g. "open Tamanna Bhatia songs in YouTube")
    const openQueryInSiteMatch = lower.match(/^(?:open|go\s+to|navigate\s+to|show|find)\s+(.+?)\s+(?:in|on|via)\s+(youtube|google|gpt|chatgpt|github|wikipedia|reddit|amazon)$/i);
    if (openQueryInSiteMatch) {
      const query = openQueryInSiteMatch[1].trim();
      const site = openQueryInSiteMatch[2].trim();
      return this.buildSiteSearchIntent(site, query);
    }

    // 7. Pattern: "search <query> in/on/via <site>" OR "search for <query> in/on/via <site>"
    const searchInSiteMatch = lower.match(/^search\s+(?:for\s+)?(.+?)\s+(?:in|on|via)\s+(youtube|google|gpt|chatgpt|github|wikipedia|reddit|amazon)$/i);
    if (searchInSiteMatch) {
      const query = searchInSiteMatch[1].trim();
      const site = searchInSiteMatch[2].trim();
      return this.buildSiteSearchIntent(site, query);
    }

    // 8. Pattern: "ask <site> <query>" OR "ask <site> about <query>" (e.g. "ask GPT about Quantum computing")
    const askSiteMatch = lower.match(/^(?:ask|prompt)\s+(gpt|chatgpt|google)\s+(?:about\s+|for\s+)?(.+)$/i);
    if (askSiteMatch) {
      const site = askSiteMatch[1].trim();
      const query = askSiteMatch[2].trim();
      return this.buildSiteSearchIntent(site, query);
    }

    // 9. Pattern: "open <site> and (search for / ask about) <query>"
    const openAndSearchMatch = lower.match(/^(?:open|go\s+to)\s+(youtube|google|gpt|chatgpt|github|wikipedia|reddit|amazon)\s+and\s+(?:can\s+you\s+)?(?:search\s+(?:for\s+)?|ask\s+(?:about\s+)?|find\s+)?(.+)$/i);
    if (openAndSearchMatch) {
      const site = openAndSearchMatch[1].trim();
      const query = openAndSearchMatch[2].trim();
      return this.buildSiteSearchIntent(site, query);
    }

    return null;
  }

  private buildSiteSearchIntent(site: string, query: string): { isBrowserAction: boolean; finalUrl: string; targetDescription: string } {
    const s = site.toLowerCase();
    const q = query.replace(/^(for\s+|about\s+)/i, '').replace(/\s+on\s+[a-z]+$/i, '').trim();

    if (s === 'youtube' || s === 'yt') {
      return {
        isBrowserAction: true,
        finalUrl: `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`,
        targetDescription: `YouTube search for "${q}"`,
      };
    }
    if (s === 'gpt' || s === 'chatgpt') {
      return {
        isBrowserAction: true,
        finalUrl: `https://chatgpt.com/?q=${encodeURIComponent(q)}`,
        targetDescription: `ChatGPT prompt "${q}"`,
      };
    }
    if (s === 'github') {
      return {
        isBrowserAction: true,
        finalUrl: `https://github.com/search?q=${encodeURIComponent(q)}`,
        targetDescription: `GitHub search for "${q}"`,
      };
    }
    if (s === 'wikipedia' || s === 'wiki') {
      return {
        isBrowserAction: true,
        finalUrl: `https://en.wikipedia.org/w/index.php?search=${encodeURIComponent(q)}`,
        targetDescription: `Wikipedia search for "${q}"`,
      };
    }
    if (s === 'reddit') {
      return {
        isBrowserAction: true,
        finalUrl: `https://www.reddit.com/search/?q=${encodeURIComponent(q)}`,
        targetDescription: `Reddit search for "${q}"`,
      };
    }
    if (s === 'amazon') {
      return {
        isBrowserAction: true,
        finalUrl: `https://www.amazon.com/s?k=${encodeURIComponent(q)}`,
        targetDescription: `Amazon search for "${q}"`,
      };
    }

    return {
      isBrowserAction: true,
      finalUrl: `https://www.google.com/search?q=${encodeURIComponent(q)}`,
      targetDescription: `Google search for "${q}"`,
    };
  }

  public normalizeUrl(target: string): string {
    if (!target) return 'https://www.google.com';

    // 1. Check if input is a structured compound browser intent
    const parsedIntent = this.parseUserBrowserIntent(target);
    if (parsedIntent) {
      return parsedIntent.finalUrl;
    }

    const trimmed = target.trim();
    let lower = trimmed.toLowerCase().replace(/^(open\s+|go\s+to\s+|navigate\s+to\s+)/i, '').trim();

    // Strip common conversational filler suffixes (e.g. "buddy", "badi", "please", "for me", "thanks")
    lower = lower.replace(/\s+(buddy|badi|please|for me|thanks|assistant|bro|friend|now|today)$/gi, '').trim();

    // Check for ChatGPT search / prompt intent (e.g. "open GPT and search for dogs", "ask GPT about dogs")
    if (/\b(?:gpt|chatgpt)\b/i.test(lower) && (/\bsearch\b/i.test(lower) || /\bask\b/i.test(lower) || /\bprompt\b/i.test(lower))) {
      const queryMatch = lower.match(/(?:search\s+(?:for\s+)?|ask\s+(?:about\s+)?|prompt\s+)(.+)/i);
      if (queryMatch && queryMatch[1]) {
        let searchQuery = queryMatch[1].trim();
        searchQuery = searchQuery.replace(/^(for\s+|about\s+)/i, '').replace(/\s+on\s+(?:gpt|chatgpt)$/i, '').trim();
        if (searchQuery) {
          return `https://chatgpt.com/?q=${encodeURIComponent(searchQuery)}`;
        }
      }
      return 'https://chatgpt.com';
    }

    // Check for YouTube search intent (e.g. "open YouTube and search for Tamannaah songs")
    if (/\byoutube\b/i.test(lower) && /\bsearch\b/i.test(lower)) {
      const queryMatch = lower.match(/search\s+(?:for\s+)?(.+)/i);
      if (queryMatch && queryMatch[1]) {
        let searchQuery = queryMatch[1].trim();
        searchQuery = searchQuery.replace(/^for\s+/i, '').replace(/\s+on\s+youtube$/i, '').trim();
        return `https://www.youtube.com/results?search_query=${encodeURIComponent(searchQuery)}`;
      }
      return 'https://www.youtube.com';
    }

    // Check for Google search intent (e.g. "open Google and search for Vue 3")
    if (/\bgoogle\b/i.test(lower) && /\bsearch\b/i.test(lower)) {
      const queryMatch = lower.match(/search\s+(?:for\s+)?(.+)/i);
      if (queryMatch && queryMatch[1]) {
        let searchQuery = queryMatch[1].trim();
        searchQuery = searchQuery.replace(/^for\s+/i, '').replace(/\s+on\s+google$/i, '').trim();
        return `https://www.google.com/search?q=${encodeURIComponent(searchQuery)}`;
      }
      return 'https://www.google.com';
    }

    // Common website aliases map
    const aliases: Record<string, string> = {
      gpt: 'https://chatgpt.com',
      chatgpt: 'https://chatgpt.com',
      'chat gpt': 'https://chatgpt.com',
      google: 'https://www.google.com',
      youtube: 'https://www.youtube.com',
      github: 'https://github.com',
      wikipedia: 'https://www.wikipedia.org',
      stackoverflow: 'https://stackoverflow.com',
      'stack overflow': 'https://stackoverflow.com',
      reddit: 'https://www.reddit.com',
    };

    if (aliases[lower]) {
      return aliases[lower];
    }

    // Fuzzy check for gpt / chatgpt in lower string
    if (/\bgpt\b|\bchatgpt\b/i.test(lower)) {
      return 'https://chatgpt.com';
    }

    if (/^https?:\/\//i.test(trimmed)) {
      return trimmed;
    }

    // If string has a valid TLD or domain format (e.g. example.com, chatgpt.com, localhost:1420)
    if (/^[a-zA-Z0-9-]+(\.[a-zA-Z0-9-]+)+(:\d+)?(\/.*)?$/.test(trimmed)) {
      return `https://${trimmed}`;
    }

    // If it's a single word without dot (e.g. "openai", "claude"), try www.word.com
    if (/^[a-zA-Z0-9-]+$/.test(lower)) {
      return `https://www.${lower}.com`;
    }

    // Fallback: search query on Google
    return `https://www.google.com/search?q=${encodeURIComponent(lower)}`;
  }

  public validateSecurityBoundary(target: string): void {
    const trimmed = target.trim().toLowerCase();
    if (
      trimmed.startsWith('file:') ||
      trimmed.startsWith('chrome:') ||
      trimmed.startsWith('about:') ||
      trimmed.startsWith('javascript:')
    ) {
      throw new AppError(
        `Security Error: Access to protocol "${trimmed.split(':')[0]}" is disallowed.`,
        'BROWSER_SANDBOX_VIOLATION'
      );
    }
  }

  public async navigate(urlOrAlias: string): Promise<{ url: string; title: string }> {
    this.validateSecurityBoundary(urlOrAlias);
    const targetUrl = this.normalizeUrl(urlOrAlias);

    this.logger.info(`Navigating Playwright browser to: ${targetUrl}`);

    try {
      const page = await this.getPage();
      await page.goto(targetUrl, {
        waitUntil: 'domcontentloaded',
        timeout: 20000,
      });

      // Auto-submit prompt to ChatGPT if ?q= parameter is present
      if (targetUrl.includes('chatgpt.com/?q=')) {
        try {
          const urlObj = new URL(targetUrl);
          const promptText = urlObj.searchParams.get('q');
          if (promptText) {
            await page.waitForSelector('#prompt-textarea, textarea, div[contenteditable="true"]', { timeout: 8000 });
            const inputSelector = '#prompt-textarea, textarea, div[contenteditable="true"]';
            await page.fill(inputSelector, promptText);
            await page.keyboard.press('Enter');
            this.logger.info(`Auto-submitted prompt "${promptText}" to ChatGPT.`);
          }
        } catch (promptErr: any) {
          this.logger.warn(`Could not auto-submit to ChatGPT: ${promptErr.message}`);
        }
      }

      const finalUrl = page.url();
      let title = targetUrl;
      try {
        title = await page.title();
      } catch {
        // fallback
      }

      this.logger.info(`Navigation complete. Title: "${title}" [${finalUrl}]`);
      AuditLogger.getInstance().log('BROWSER_OPENED', 'Browser opened.', {
        toolName: 'browser.open',
        status: 'SUCCESS',
        metadata: { url: finalUrl, title: title || targetUrl },
      });
      return { url: finalUrl, title: title || targetUrl };
    } catch (err: any) {
      this.logger.warn(`Playwright navigation warning (${err.message}). Recovering browser instance...`);
      if (this.browser) {
        try {
          await this.browser.close();
        } catch {
          // ignore close errors
        }
      }
      this.browser = null;
      this.context = null;
      this.activePage = null;
      return { url: targetUrl, title: targetUrl };
    }
  }

  public async searchGoogle(query: string): Promise<{ query: string; url: string; title: string; summary: string }> {
    if (!query || !query.trim()) {
      throw new AppError('Search query cannot be empty.', 'BROWSER_INVALID_INPUT');
    }

    const searchUrl = `https://www.google.com/search?q=${encodeURIComponent(query.trim())}`;
    const navResult = await this.navigate(searchUrl);
    const page = await this.getPage();

    // Extract top search result snippets
    const summary = await page.evaluate(() => {
      const results: string[] = [];
      const blocks = document.querySelectorAll('div.g, div[data-snippet]');
      blocks.forEach((el, idx) => {
        if (idx < 5) {
          const titleEl = el.querySelector('h3');
          const snippetEl = el.querySelector('div.VwiC3b, div[style*="line-clamp"]');
          if (titleEl) {
            results.push(`${idx + 1}. ${titleEl.textContent}: ${snippetEl?.textContent || ''}`);
          }
        }
      });
      return results.join('\n');
    });

    return {
      query,
      url: navResult.url,
      title: navResult.title,
      summary: summary || 'Search results page loaded.',
    };
  }

  public async readPage(maxLength = 4000): Promise<{ title: string; url: string; content: string }> {
    const page = await this.getPage();
    const url = page.url();
    const title = await page.title();

    const rawText = await page.evaluate(() => {
      // Remove scripts, styles, and non-content elements
      const clone = document.cloneNode(true) as Document;
      const removeElements = clone.querySelectorAll('script, style, noscript, svg, iframe');
      removeElements.forEach((el) => el.remove());
      return clone.body ? clone.body.innerText : '';
    });

    // Clean whitespace
    const cleaned = rawText
      .split('\n')
      .map((line) => line.trim())
      .filter((line) => line.length > 0)
      .join('\n');

    const truncated = cleaned.length > maxLength ? cleaned.slice(0, maxLength) + '\n... [truncated]' : cleaned;

    return {
      title,
      url,
      content: truncated,
    };
  }

  public async goBack(): Promise<{ url: string; title: string }> {
    const page = await this.getPage();
    await page.goBack({ waitUntil: 'domcontentloaded' });
    return {
      url: page.url(),
      title: await page.title(),
    };
  }

  public async goForward(): Promise<{ url: string; title: string }> {
    const page = await this.getPage();
    await page.goForward({ waitUntil: 'domcontentloaded' });
    return {
      url: page.url(),
      title: await page.title(),
    };
  }

  public async takeScreenshot(
    workspacePath: string,
    fullPage = false
  ): Promise<{ screenshotPath: string; url: string }> {
    const page = await this.getPage();
    const url = page.url();

    const screenshotsDir = path.join(workspacePath, 'screenshots');
    if (!fs.existsSync(screenshotsDir)) {
      fs.mkdirSync(screenshotsDir, { recursive: true });
    }

    const filename = `screenshot_${Date.now()}.png`;
    const screenshotPath = path.join(screenshotsDir, filename);

    await page.screenshot({
      path: screenshotPath,
      fullPage,
    });

    this.logger.info(`Screenshot saved to: ${screenshotPath}`);
    return { screenshotPath, url };
  }

  public async close(): Promise<void> {
    if (this.browser) {
      await this.browser.close();
      this.browser = null;
      this.context = null;
      this.activePage = null;
      this.logger.info('Playwright browser closed.');
    }
  }
}
