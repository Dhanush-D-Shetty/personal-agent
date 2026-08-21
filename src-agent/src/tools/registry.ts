import { Tool } from './base.tool.js';
import { ToolNotFoundError } from './errors.js';
import { Logger } from '../utils/logger.js';

export class ToolRegistry {
  private static instance: ToolRegistry;
  private tools: Map<string, Tool> = new Map();
  private logger = new Logger('ToolRegistry');

  public static getInstance(): ToolRegistry {
    if (!ToolRegistry.instance) {
      ToolRegistry.instance = new ToolRegistry();
    }
    return ToolRegistry.instance;
  }

  public register(tool: Tool): void {
    if (this.tools.has(tool.name)) {
      this.logger.warn(`Overwriting previously registered tool "${tool.name}".`);
    }
    this.tools.set(tool.name, tool);
    this.logger.info(`Registered tool "${tool.name}" [RiskLevel: ${tool.riskLevel}]`);
  }

  public get(name: string): Tool {
    const tool = this.tools.get(name);
    if (!tool) {
      throw new ToolNotFoundError(name);
    }
    return tool;
  }

  public has(name: string): boolean {
    return this.tools.has(name);
  }

  public listTools(): Tool[] {
    return Array.from(this.tools.values());
  }

  public clear(): void {
    this.tools.clear();
  }

  public getToolDefinitions() {
    return this.listTools().map((tool) => ({
      name: tool.name,
      description: tool.description,
      parameters: tool.parameters,
    }));
  }
}
