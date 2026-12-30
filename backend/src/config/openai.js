import OpenAI from 'openai'
import { ApiError } from '../services/api-error.js'
import { env } from './env.js'

let client

export function getOpenAIClient() {
  if (!env.openAiApiKey?.trim()) {
    throw new ApiError(503, 'OpenAI is not configured. Set OPENAI_API_KEY in backend/.env before making AI requests.', 'AI_CONFIGURATION_ERROR')
  }
  client ??= new OpenAI({ apiKey: env.openAiApiKey })
  return client
}

export function getOpenAIModel() {
  if (!env.openAiModel?.trim()) {
    throw new ApiError(503, 'OpenAI model is not configured. Set OPENAI_MODEL in backend/.env before making AI requests.', 'AI_CONFIGURATION_ERROR')
  }
  return env.openAiModel
}
