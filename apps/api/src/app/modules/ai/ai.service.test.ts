import prisma from '../../shared/prisma';
import { assertWorkspaceMember } from '../../shared/authorization';
import { AppError } from '../../shared/AppError';
import { AiService, parseInsight } from './ai.service';

jest.mock('../../shared/prisma', () => ({
  __esModule: true,
  default: {
    workspace: { findUnique: jest.fn() },
    project: { findMany: jest.fn() },
    goal: { findMany: jest.fn() },
    actionItem: { findMany: jest.fn() },
    activity: { findMany: jest.fn() },
  },
}));

jest.mock('../../shared/authorization', () => ({
  assertWorkspaceMember: jest.fn(),
}));

const mockAssertMember = assertWorkspaceMember as jest.Mock;
const originalEnv = { ...process.env };
const originalFetch = global.fetch;

describe('AiService.generateWorkspaceSummary', () => {
  beforeEach(() => {
    process.env = {
      ...originalEnv,
      AI_PROVIDER: 'pollinations',
      AI_MODEL: 'openai-fast',
    };
    mockAssertMember.mockResolvedValue({
      userId: 'u1',
      workspaceId: 'ws1',
      role: 'MEMBER',
    });
    (prisma.workspace.findUnique as jest.Mock).mockResolvedValue({
      name: 'Engineering',
      description: 'Core product team',
    });
    (prisma.project.findMany as jest.Mock).mockResolvedValue([
      { name: 'Website', key: 'WEB', status: 'ACTIVE', deadline: null },
    ]);
    (prisma.goal.findMany as jest.Mock).mockResolvedValue([
      { title: 'Launch v2', status: 'IN_PROGRESS', dueDate: null, milestones: [] },
    ]);
    (prisma.actionItem.findMany as jest.Mock).mockResolvedValue([
      {
        title: 'Fix login bug',
        status: 'IN_PROGRESS',
        priority: 'HIGH',
        dueDate: new Date(Date.now() - 86_400_000),
        assignee: { name: 'Ada' },
        project: { name: 'Website' },
      },
      {
        title: 'Write docs',
        status: 'DONE',
        priority: 'LOW',
        dueDate: null,
        assignee: { name: 'Sam' },
        project: { name: 'Website' },
      },
    ]);
    (prisma.activity.findMany as jest.Mock).mockResolvedValue([
      { content: 'Ada updated Fix login bug', createdAt: new Date() },
    ]);
  });

  afterEach(() => {
    process.env = { ...originalEnv };
    global.fetch = originalFetch;
  });

  it('rejects non-members before loading workspace data', async () => {
    const fetchMock = jest.fn();
    global.fetch = fetchMock as unknown as typeof fetch;
    mockAssertMember.mockRejectedValue(AppError.forbidden('You are not a member of this workspace'));

    await expect(AiService.generateWorkspaceSummary('outsider', 'ws1')).rejects.toMatchObject({
      statusCode: 403,
    });
    expect(prisma.workspace.findUnique).not.toHaveBeenCalled();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('sends scoped workspace context to the provider and returns structured insights', async () => {
    const providerPayload = {
      headline: 'Delivery is moving, but one task is overdue',
      summary: 'Two tasks are tracked in Engineering; one is complete and one is overdue.',
      risks: ['Fix login bug is overdue and high priority.'],
      recommendations: ['Prioritize the overdue login bug.'],
    };

    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        choices: [{ message: { content: JSON.stringify(providerPayload) } }],
      }),
    }) as unknown as typeof fetch;

    const result = await AiService.generateWorkspaceSummary('u1', 'ws1');

    expect(result).toMatchObject(providerPayload);
    expect(result.generatedAt).toEqual(expect.any(String));
    expect(mockAssertMember).toHaveBeenCalledWith('u1', 'ws1');

    const [url, init] = (global.fetch as jest.Mock).mock.calls[0];
    expect(url).toBe('https://text.pollinations.ai/openai');
    expect(init.method).toBe('POST');
    const body = JSON.parse(init.body);
    const prompt = body.messages.map((message: any) => message.content).join('\n');
    expect(prompt).toContain('Engineering');
    expect(prompt).toContain('Fix login bug');
    expect(prompt).toContain('Launch v2');
  });

  it('returns a bad gateway error when the provider fails', async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: false,
      status: 503,
    }) as unknown as typeof fetch;

    await expect(AiService.generateWorkspaceSummary('u1', 'ws1')).rejects.toMatchObject({
      statusCode: 502,
    });
  });
});

describe('parseInsight', () => {
  it('parses JSON wrapped in markdown fences', () => {
    const parsed = parseInsight(
      '```json\n{"headline":"H","summary":"S","risks":["R1"],"recommendations":["A1"]}\n```'
    );

    expect(parsed).toEqual({
      headline: 'H',
      summary: 'S',
      risks: ['R1'],
      recommendations: ['A1'],
    });
  });

  it('falls back to raw text when the model does not return JSON', () => {
    const parsed = parseInsight('The team is on track overall.');

    expect(parsed).toEqual({
      headline: 'AI Workspace Summary',
      summary: 'The team is on track overall.',
      risks: [],
      recommendations: [],
    });
  });
});
