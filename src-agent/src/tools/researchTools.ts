import { BaseTool } from './base.tool.js';
import { ToolRiskLevel, ToolParameterSchema, ToolContext, ToolResult } from './types.js';
import { ResearchWorkflowEngine } from '../browser/researchWorkflow.js';

export class BrowserResearchTool extends BaseTool {
  public readonly name = 'browser.research';
  public readonly description = 'Performs automated multi-source web research, prioritizing official documentation and returning structured references.';
  public readonly riskLevel: ToolRiskLevel = 'READ_ONLY';
  public readonly parameters: ToolParameterSchema = {
    type: 'object',
    properties: {
      topic: {
        type: 'string',
        description: 'Research topic or query (e.g., Playwright official documentation, Vue 3 Composition API, Git docs)',
      },
      maxSources: {
        type: 'number',
        description: 'Maximum number of reference sources to read and summarize (default 3)',
      },
    },
    required: ['topic'],
  };

  public async execute(args: Record<string, unknown>, context: ToolContext): Promise<ToolResult> {
    const topic = (args.topic as string) || 'official documentation';
    const maxSources = typeof args.maxSources === 'number' ? args.maxSources : 3;

    const engine = ResearchWorkflowEngine.getInstance();
    const result = await engine.executeResearch(topic, maxSources);

    // Format Markdown output with clickable links and explanations
    let output = `### Research Results: ${result.topic}\n\n`;
    output += `${result.overallSummary}\n\n`;
    output += `#### References & Documentation:\n\n`;

    result.references.forEach((ref, index) => {
      const badge = ref.isOfficialDoc ? ' ⭐ **[Official Documentation]**' : '';
      output += `${index + 1}. **[${ref.title}](${ref.url})**${badge}\n`;
      output += `   - **Summary**: ${ref.summary}\n`;
      output += `   - **Why Relevant**: ${ref.relevanceExplanation}\n\n`;
    });

    return {
      success: true,
      output,
      metadata: {
        topic: result.topic,
        referenceCount: result.references.length,
        researchResultJson: JSON.stringify(result),
        workspace: context.allowedWorkspace,
      },
    };
  }
}
