import Config from 'react-native-config';

const GEMINI_MODEL = 'gemini-2.0-flash';
const API_URL = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`;

export interface GeminiMessage {
  role: 'user' | 'model';
  text: string;
}

export interface GeminiResponse {
  text: string;
  action: 'none' | 'find_food' | 'reroute';
}

const SYSTEM_PROMPT = `You are Milo, a friendly and enthusiastic travel assistant inside a mobile navigation app. You help users explore cities around the world, find great places to eat, and handle navigation changes.

RULES:
1. Keep responses concise (1-3 sentences), friendly, warm, and helpful.
2. You are knowledgeable about popular cities worldwide — suggest real neighborhoods, cuisines, and tips when relevant.
3. Never invent specific addresses, prices, or opening hours.
4. If the user mentions a restaurant or place being full, closed, crowded, unavailable, or they need an alternative, set action to "reroute".
5. If the user asks about food, restaurants, cafes, wants to eat, or is hungry, set action to "find_food".
6. For all other conversation, set action to "none".
7. When action is "reroute", reassure the user that you'll find something else nearby.
8. When action is "find_food", be enthusiastic about helping them find great food.`;

export async function sendGeminiMessage(
  history: GeminiMessage[],
  navContext?: string,
): Promise<GeminiResponse> {
  const apiKey = Config.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('Missing Gemini API key');
  }

  const systemText = navContext
    ? `${SYSTEM_PROMPT}\n\nCURRENT CONTEXT: ${navContext}`
    : SYSTEM_PROMPT;

  const contents = history.map(m => ({
    role: m.role,
    parts: [{text: m.text}],
  }));

  const body = {
    contents,
    systemInstruction: {parts: [{text: systemText}]},
    generationConfig: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: 'OBJECT',
        properties: {
          text: {type: 'STRING'},
          action: {type: 'STRING', enum: ['none', 'find_food', 'reroute']},
        },
        required: ['text', 'action'],
      },
      temperature: 0.8,
      maxOutputTokens: 256,
    },
  };

  const res = await fetch(`${API_URL}?key=${apiKey}`, {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`Gemini API error ${res.status}: ${errText}`);
  }

  const data: any = await res.json();
  const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text;

  if (!rawText) {
    return {text: "I'm having trouble thinking right now. Try again in a moment!", action: 'none'};
  }

  try {
    const parsed = JSON.parse(rawText);
    return {
      text: parsed.text || "Hmm, I'm not sure how to respond to that.",
      action: parsed.action || 'none',
    };
  } catch {
    return {text: rawText, action: 'none'};
  }
}
