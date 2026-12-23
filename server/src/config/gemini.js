import { GoogleGenAI } from '@google/genai';
import env from './env.js';
import AppError from '../utils/AppError.js';

export function isUsableApiKey(apiKey) {
  const trimmed = String(apiKey || '').trim();
  return Boolean(trimmed) && !trimmed.startsWith('replace-with-');
}

export function createGeminiClient({
  apiKey = env.geminiApiKey,
  model = env.geminiModel,
  timeoutMs = env.aiTimeoutMs,
  sdkClient = null,
} = {}) {
  let cachedClient = sdkClient;

  function getClient() {
    if (cachedClient) return cachedClient;
    if (!isUsableApiKey(apiKey)) {
      throw new AppError('Gemini API key is not configured.', 503, 'AI_NOT_CONFIGURED');
    }
    cachedClient = new GoogleGenAI({ apiKey });
    return cachedClient;
  }

  async function generateText({
    systemInstruction,
    prompt,
    temperature = 0.3,
    maxOutputTokens = 160,
    requestTimeoutMs = timeoutMs,
  }) {
    const client = getClient();
    const controller = new AbortController();
    let timerId = null;

    const timeoutPromise = new Promise((_, reject) => {
      timerId = setTimeout(() => {
        controller.abort();
        reject(new AppError('Gemini AI request timed out.', 504, 'AI_TIMEOUT'));
      }, requestTimeoutMs);
    });

    const sdkPromise = client.models.generateContent({
      model,
      contents: prompt,
      config: {
        systemInstruction,
        temperature,
        maxOutputTokens,
        abortSignal: controller.signal,
      },
    });

    try {
      const response = await Promise.race([sdkPromise, timeoutPromise]);
      const text = typeof response?.text === 'string' ? response.text.trim() : '';
      if (!text) {
        throw new AppError('Gemini AI returned an empty response.', 502, 'AI_EMPTY_RESPONSE');
      }
      return { text, model };
    } finally {
      if (timerId) clearTimeout(timerId);
    }
  }

  return {
    model,
    isConfigured: () => Boolean(cachedClient) || isUsableApiKey(apiKey),
    generateText,
  };
}

export default createGeminiClient;
