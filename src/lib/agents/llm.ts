/**
 * DeepSeek 官方 API —— deepseek-chat 当前指向 DeepSeek-V4-Flash
 * 所有 Agent 共享，确保模型、超时、JSON 解析一致
 */

const MODEL   = 'deepseek-chat'; // DeepSeek 官方：deepseek-chat = V4 Flash
const BASE_URL = process.env.SILICONFLOW_BASE_URL ?? 'https://api.deepseek.com/v1';

export interface LLMMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface LLMOptions {
  temperature?: number;
  maxTokens?:   number;
  timeoutMs?:   number;
}

/**
 * 基础 chat 调用，返回纯文本
 */
export async function llmChat(
  messages: LLMMessage[],
  opts: LLMOptions = {}
): Promise<string> {
  const apiKey = process.env.SILICONFLOW_API_KEY;
  if (!apiKey) throw new Error('Missing SILICONFLOW_API_KEY');

  const res = await fetch(`${BASE_URL}/chat/completions`, {
    method:  'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
    body: JSON.stringify({
      model:       MODEL,
      messages,
      temperature: opts.temperature ?? 0.5,
      max_tokens:  opts.maxTokens   ?? 1500,
    }),
    signal: AbortSignal.timeout(opts.timeoutMs ?? 50_000),
  });

  if (!res.ok) {
    const body = await res.text().catch(() => '');
    throw new Error(`LLM API ${res.status}: ${body.slice(0, 200)}`);
  }

  const data = await res.json();
  return (data.choices?.[0]?.message?.content as string) ?? '';
}

/**
 * JSON 模式调用：自动清理 markdown 代码块、提取 JSON
 */
export async function llmJSON<T>(
  messages: LLMMessage[],
  opts: LLMOptions = {}
): Promise<T> {
  const raw = await llmChat(messages, { ...opts, temperature: opts.temperature ?? 0.3 });
  return parseJSON<T>(raw);
}

/**
 * 并发调用多个 LLM 请求（带并发限制）
 */
export async function llmConcurrent<T>(
  tasks: Array<() => Promise<T>>,
  concurrency = 3
): Promise<T[]> {
  const results: T[] = [];
  for (let i = 0; i < tasks.length; i += concurrency) {
    const batch  = tasks.slice(i, i + concurrency);
    const settled = await Promise.allSettled(batch.map(fn => fn()));
    for (const r of settled) {
      if (r.status === 'fulfilled') results.push(r.value);
      else console.error('[llmConcurrent] task failed:', r.reason);
    }
  }
  return results;
}

function parseJSON<T>(raw: string): T {
  const cleaned = raw.replace(/^```[\w]*\n?/m, '').replace(/```\s*$/m, '').trim();
  const match   = cleaned.match(/[\[{][\s\S]*[\]}]/);
  if (!match) throw new Error(`No JSON found in LLM output: ${cleaned.slice(0, 100)}`);
  return JSON.parse(match[0]) as T;
}
