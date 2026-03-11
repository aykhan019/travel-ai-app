/**
 * Gemini AI service — powers "Milo" the travel assistant.
 * Set GEMINI_API_KEY in .env to enable.
 */
import {GEMINI_API_KEY, GEMINI_MODEL} from '../config/constants';
import type {LngLat} from '../models/Location';

export type MiloAction = 'none' | 'find_food' | 'find_hotel' | 'find_museum' | 'reroute';

export interface MiloResponse {
  text: string;
  action: MiloAction;
  suggestions?: {name: string; coordinates?: LngLat}[];
}

const SYSTEM_PROMPT = `You are Milo, a friendly and knowledgeable AI travel assistant inside the Travide app.
You help users discover places, plan routes, and find restaurants, hotels, and museums.
Keep responses concise (2-3 sentences). Be warm and enthusiastic.
When suggesting specific places, include their names.

Respond in JSON: {"text": "...", "action": "none|find_food|find_hotel|find_museum|reroute", "suggestions": [{"name": "..."}]}`;

export async function askMilo(
  userMessage: string,
  context?: {location?: LngLat; city?: string},
): Promise<MiloResponse> {
  if (!GEMINI_API_KEY) {
    return {
      text: "I'm not connected yet — please set GEMINI_API_KEY in your .env file to chat with me!",
      action: 'none',
    };
  }

  const locationHint = context?.location
    ? `User is near [${context.location[0].toFixed(4)}, ${context.location[1].toFixed(4)}]`
    : '';
  const cityHint = context?.city ? `in ${context.city}` : '';

  const body = {
    contents: [
      {
        role: 'user',
        parts: [
          {text: `${SYSTEM_PROMPT}\n\n${locationHint} ${cityHint}\n\nUser: ${userMessage}`},
        ],
      },
    ],
    generationConfig: {
      temperature: 0.7,
      maxOutputTokens: 512,
      responseMimeType: 'application/json',
    },
  };

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${GEMINI_API_KEY}`;

  const res = await fetch(url, {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const errBody = await res.text();
    console.error('[Milo] Gemini error body:', errBody);
    throw new Error(`Gemini request failed: ${res.status} — ${errBody}`);
  }

  const data: any = await res.json();
  const raw = data.candidates?.[0]?.content?.parts?.[0]?.text || '{}';

  try {
    const parsed = JSON.parse(raw);
    return {
      text: parsed.text || "Hmm, I couldn't quite get that. Try again?",
      action: parsed.action || 'none',
      suggestions: parsed.suggestions,
    };
  } catch {
    return {text: raw, action: 'none'};
  }
}
