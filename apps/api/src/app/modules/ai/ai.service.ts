const generateTaskDetails = async (payload: {
  title: string;
  projectName?: string;
  dueDate?: string | null;
}) => {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured on the server.');
  }

  const prompt = `You are a senior SaaS project manager. Given a task title, generate:
1. A concise, actionable task description (2-3 sentences + 3 short bullet-point acceptance criteria).
2. The most appropriate priority from exactly: LOW, MEDIUM, HIGH, URGENT.

Task Title: "${payload.title}"
Project: "${payload.projectName || 'General Project'}"
Deadline: "${payload.dueDate || 'Not specified'}"

Respond ONLY with valid JSON in this exact shape:
{"description": "...", "priority": "MEDIUM"}`;

  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(apiKey)}`;

  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: 0.4,
        responseMimeType: 'application/json',
      },
    }),
  });

  if (!response.ok) {
    const errText = await response.text();
    console.error('[AiService] Gemini API error:', response.status, errText);
    if (response.status === 402) {
      throw new Error(
        'Gemini API credits are depleted (402). Create a Free-tier key in a new AI Studio project or add billing at aistudio.google.com/projects.'
      );
    }
    if (response.status === 429) {
      throw new Error('Gemini API rate limit reached (429). Please wait a moment and try again.');
    }
    if (response.status === 400 || response.status === 401 || response.status === 403) {
      throw new Error(
        'Gemini API key was rejected. Please use a valid AI Studio key from aistudio.google.com/apikey.'
      );
    }
    throw new Error('AI service is temporarily unavailable. Please try again.');
  }

  const data: any = await response.json();
  const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';

  try {
    const cleaned = rawText.replace(/```json|```/g, '').trim();
    const parsed = JSON.parse(cleaned);
    const validPriorities = ['LOW', 'MEDIUM', 'HIGH', 'URGENT'];
    const priority = validPriorities.includes(String(parsed.priority).toUpperCase())
      ? String(parsed.priority).toUpperCase()
      : 'MEDIUM';

    return {
      description: String(parsed.description || '').trim(),
      priority,
    };
  } catch (parseErr) {
    return {
      description: rawText.trim() || `Complete "${payload.title}" according to team standards.`,
      priority: 'MEDIUM',
    };
  }
};

export const AiService = {
  generateTaskDetails,
};
