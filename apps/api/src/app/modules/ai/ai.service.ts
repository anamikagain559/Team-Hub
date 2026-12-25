import prisma from '../../shared/prisma';
import { assertWorkspaceMember } from '../../shared/authorization';
import { AppError } from '../../shared/AppError';

export interface AiInsight {
  headline: string;
  summary: string;
  risks: string[];
  recommendations: string[];
}

interface ChatMessage {
  role: 'system' | 'user';
  content: string;
}

type AiProvider = 'gemini' | 'openai' | 'pollinations';

const getTimeoutMs = () => Number(process.env.AI_TIMEOUT_MS) || 30000;

const resolveProvider = (): AiProvider => {
  const configured = (process.env.AI_PROVIDER || '').toLowerCase();
  if (configured === 'gemini' || configured === 'openai' || configured === 'pollinations') {
    return configured;
  }
  if (process.env.GEMINI_API_KEY) return 'gemini';
  if (process.env.OPENAI_API_KEY) return 'openai';
  // Keyless demo provider so the feature works out of the box.
  return 'pollinations';
};

const buildWorkspaceContext = async (workspaceId: string) => {
  const now = new Date();

  const [workspace, projects, goals, tasks, activities] = await Promise.all([
    prisma.workspace.findUnique({
      where: { id: workspaceId },
      select: { name: true, description: true },
    }),
    prisma.project.findMany({
      where: { workspaceId },
      select: { name: true, key: true, status: true, deadline: true },
      orderBy: { updatedAt: 'desc' },
      take: 20,
    }),
    prisma.goal.findMany({
      where: { workspaceId },
      select: {
        title: true,
        status: true,
        dueDate: true,
        milestones: { select: { title: true, progress: true } },
      },
      orderBy: { updatedAt: 'desc' },
      take: 20,
    }),
    prisma.actionItem.findMany({
      where: { workspaceId },
      select: {
        title: true,
        status: true,
        priority: true,
        dueDate: true,
        assignee: { select: { name: true } },
        project: { select: { name: true } },
      },
      orderBy: { updatedAt: 'desc' },
      take: 100,
    }),
    prisma.activity.findMany({
      where: { workspaceId },
      select: { content: true, createdAt: true },
      orderBy: { createdAt: 'desc' },
      take: 8,
    }),
  ]);

  if (!workspace) {
    throw AppError.notFound('Workspace not found');
  }

  const doneStatuses = new Set(['DONE', 'COMPLETED']);
  const completedTasks = tasks.filter((task) => doneStatuses.has(task.status)).length;
  const openTasks = tasks.filter((task) => !doneStatuses.has(task.status));
  const overdueTasks = openTasks.filter(
    (task) => task.dueDate && task.dueDate.getTime() < now.getTime()
  );

  return {
    workspaceName: workspace.name,
    workspaceDescription: workspace.description,
    generatedAt: now.toISOString(),
    metrics: {
      totalTasks: tasks.length,
      completedTasks,
      openTasks: openTasks.length,
      overdueTasks: overdueTasks.length,
      totalProjects: projects.length,
      totalGoals: goals.length,
    },
    projects: projects.map((project) => ({
      name: project.name,
      key: project.key,
      status: project.status,
      deadline: project.deadline?.toISOString() ?? null,
    })),
    goals: goals.map((goal) => ({
      title: goal.title,
      status: goal.status,
      dueDate: goal.dueDate?.toISOString() ?? null,
      milestones: goal.milestones.map((milestone) => ({
        title: milestone.title,
        progress: milestone.progress,
      })),
    })),
    tasks: tasks.map((task) => ({
      title: task.title,
      status: task.status,
      priority: task.priority,
      dueDate: task.dueDate?.toISOString() ?? null,
      assignee: task.assignee?.name ?? 'Unassigned',
      project: task.project?.name ?? 'General',
    })),
    recentActivity: activities.map((activity) => ({
      content: activity.content,
      at: activity.createdAt.toISOString(),
    })),
  };
};

const buildMessages = (context: Awaited<ReturnType<typeof buildWorkspaceContext>>): ChatMessage[] => [
  {
    role: 'system',
    content:
      'You are TeamHub AI, a concise project-delivery copilot. ' +
      'Analyze the workspace data and return ONLY valid JSON with exactly this shape: ' +
      '{"headline":"string","summary":"string","risks":["string"],"recommendations":["string"]}. ' +
      'Base every statement strictly on the provided data. Do not invent numbers, people, or deadlines. ' +
      'Keep summary to 2-3 sentences, with 2-4 short risks and 2-4 short actionable recommendations.',
  },
  {
    role: 'user',
    content: `Workspace data:\n${JSON.stringify(context)}\n\nGenerate the workspace insights JSON now.`,
  },
];

const fetchWithTimeout = async (url: string, init: RequestInit): Promise<any> => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), getTimeoutMs());

  try {
    const response = await fetch(url, { ...init, signal: controller.signal });
    if (!response.ok) {
      console.error(`[AI] Provider responded with status ${response.status}`);
      throw AppError.badGateway('AI service is temporarily unavailable. Please try again.');
    }
    return await response.json();
  } catch (error) {
    if (error instanceof AppError) throw error;
    console.error('[AI] Provider request failed:', error instanceof Error ? error.message : error);
    throw AppError.badGateway('AI service is temporarily unavailable. Please try again.');
  } finally {
    clearTimeout(timer);
  }
};

const callOpenAiCompatible = async (
  url: string,
  apiKey: string | undefined,
  model: string,
  messages: ChatMessage[]
): Promise<string> => {
  if (!apiKey && !url.includes('pollinations.ai')) {
    throw AppError.badGateway('AI service is not configured. Please contact an administrator.');
  }

  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (apiKey) headers.Authorization = `Bearer ${apiKey}`;

  const data = await fetchWithTimeout(url, {
    method: 'POST',
    headers,
    body: JSON.stringify({ model, messages, temperature: 0.3 }),
  });

  const content = data?.choices?.[0]?.message?.content;
  if (typeof content !== 'string' || !content.trim()) {
    throw AppError.badGateway('AI service returned an empty response. Please try again.');
  }
  return content;
};

const callGemini = async (messages: ChatMessage[]): Promise<string> => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw AppError.badGateway('AI service is not configured. Please contact an administrator.');
  }

  const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
  const system = messages.find((message) => message.role === 'system')?.content || '';
  const user = messages.find((message) => message.role === 'user')?.content || '';

  const data = await fetchWithTimeout(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: system }] },
        contents: [{ role: 'user', parts: [{ text: user }] }],
        generationConfig: { temperature: 0.3, responseMimeType: 'application/json' },
      }),
    }
  );

  const content = data?.candidates?.[0]?.content?.parts
    ?.map((part: { text?: string }) => part.text || '')
    .join('');

  if (typeof content !== 'string' || !content.trim()) {
    throw AppError.badGateway('AI service returned an empty response. Please try again.');
  }
  return content;
};

const toStringList = (value: unknown): string[] => {
  if (!Array.isArray(value)) return [];
  return value
    .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
    .map((item) => item.trim())
    .slice(0, 6);
};

export const parseInsight = (raw: string): AiInsight => {
  let text = raw.trim();
  text = text.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim();

  const firstBrace = text.indexOf('{');
  const lastBrace = text.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    text = text.slice(firstBrace, lastBrace + 1);
  }

  try {
    const parsed = JSON.parse(text);
    const summary = typeof parsed.summary === 'string' ? parsed.summary.trim() : '';
    if (summary) {
      return {
        headline:
          typeof parsed.headline === 'string' && parsed.headline.trim()
            ? parsed.headline.trim()
            : 'AI Workspace Summary',
        summary,
        risks: toStringList(parsed.risks),
        recommendations: toStringList(parsed.recommendations),
      };
    }
  } catch {
    // Fall through to raw-text fallback below.
  }

  if (!raw.trim()) {
    throw AppError.badGateway('AI service returned an empty response. Please try again.');
  }

  return {
    headline: 'AI Workspace Summary',
    summary: raw.trim(),
    risks: [],
    recommendations: [],
  };
};

const generateWorkspaceSummary = async (
  userId: string,
  workspaceId: string
): Promise<AiInsight & { generatedAt: string }> => {
  await assertWorkspaceMember(userId, workspaceId);

  const context = await buildWorkspaceContext(workspaceId);
  const messages = buildMessages(context);
  const provider = resolveProvider();

  let raw: string;
  if (provider === 'gemini') {
    raw = await callGemini(messages);
  } else if (provider === 'openai') {
    const baseUrl = (process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1').replace(/\/$/, '');
    raw = await callOpenAiCompatible(
      `${baseUrl}/chat/completions`,
      process.env.OPENAI_API_KEY,
      process.env.OPENAI_MODEL || 'gpt-4o-mini',
      messages
    );
  } else {
    raw = await callOpenAiCompatible(
      process.env.POLLINATIONS_URL || 'https://text.pollinations.ai/openai',
      undefined,
      process.env.AI_MODEL || 'openai-fast',
      messages
    );
  }

  const insight = parseInsight(raw);
  return { ...insight, generatedAt: new Date().toISOString() };
};

export const AiService = {
  generateWorkspaceSummary,
  parseInsight,
};
