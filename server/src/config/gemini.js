import { GoogleGenAI } from '@google/genai';
import env from './env.js';
import AppError from '../utils/AppError.js';

export const DEFAULT_GEMINI_FALLBACK_MODELS = [
  'gemini-3.5-flash-lite',
  'gemini-3.5-flash',
];

export function isUsableApiKey(apiKey) {
  const trimmed = String(apiKey || '').trim();
  return Boolean(trimmed) && !trimmed.startsWith('replace-with-');
}

function isRetryableModelError(error) {
  const status = error?.status || error?.statusCode;
  if (status === 404 || status === 503) return true;
  const msg = String(error?.message || '');
  return msg.includes('"code":404') || msg.includes('"code":503') || msg.includes('UNAVAILABLE');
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
    cachedClient = new GoogleGenAI({ apiKey: String(apiKey).trim() });
    return cachedClient;
  }

  async function callSingleModel({
    client,
    targetModel,
    systemInstruction,
    prompt,
    temperature,
    maxOutputTokens,
    requestTimeoutMs,
  }) {
    const controller = new AbortController();
    let timerId = null;

    const timeoutPromise = new Promise((_, reject) => {
      timerId = setTimeout(() => {
        controller.abort();
        reject(new AppError('Gemini AI request timed out.', 504, 'AI_TIMEOUT'));
      }, requestTimeoutMs);
    });

    const sdkPromise = client.models.generateContent({
      model: targetModel,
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
      return { text, model: targetModel };
    } finally {
      if (timerId) clearTimeout(timerId);
    }
  }

  const normalizedModel =
    !sdkClient && model === 'gemini-flash-latest' ? 'gemini-3.5-flash-lite' : model;

  async function generateText({
    systemInstruction,
    prompt,
    temperature = 0.3,
    maxOutputTokens = 160,
    requestTimeoutMs = timeoutMs,
  }) {
    const client = getClient();
    const candidates = sdkClient
      ? [normalizedModel]
      : Array.from(new Set([normalizedModel, ...DEFAULT_GEMINI_FALLBACK_MODELS].filter(Boolean)));

    let lastError = null;
    for (let i = 0; i < candidates.length; i += 1) {
      const targetModel = candidates[i];
      try {
        return await callSingleModel({
          client,
          targetModel,
          systemInstruction,
          prompt,
          temperature,
          maxOutputTokens,
          requestTimeoutMs,
        });
      } catch (error) {
        lastError = error;
        if (i < candidates.length - 1 && isRetryableModelError(error)) {
          continue;
        }
        throw error;
      }
    }

    throw lastError;
  }

  return {
    model: normalizedModel,
    isConfigured: () => Boolean(cachedClient) || isUsableApiKey(apiKey),
    generateText,
  };
}

export default createGeminiClient;
