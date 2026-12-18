import { randomUUID } from 'node:crypto';
import { readFile, writeFile, rename, unlink } from 'node:fs/promises';
import path from 'node:path';

export type ProviderFormat = 'gemini' | 'openai';
export interface Provider {
  id: string;
  name: string;
  format: ProviderFormat;
  baseUrl: string;
  model: string;
  apiKey: string;
}
export type PublicProvider = Omit<Provider, 'apiKey'> & { hasKey: boolean };
export interface ProviderStore { activeId: string | null; providers: Provider[] }

const filePath = () => path.join(process.cwd(), '.ai-providers.local.json');

export function validBaseUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return !url.username && !url.password && !url.search && !url.hash
      && (url.protocol === 'https:' || (url.protocol === 'http:' && ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)));
  } catch {
    return false;
  }
}

export function isProvider(value: unknown): value is Provider {
  if (!value || typeof value !== 'object') return false;
  const p = value as Record<string, unknown>;
  return typeof p.id === 'string' && /^[a-zA-Z0-9-]{1,80}$/.test(p.id)
    && typeof p.name === 'string' && p.name.trim().length > 0 && p.name.length <= 100
    && (p.format === 'gemini' || p.format === 'openai')
    && typeof p.baseUrl === 'string' && p.baseUrl.length <= 500 && validBaseUrl(p.baseUrl)
    && typeof p.model === 'string' && p.model.trim().length > 0 && p.model.length <= 200
    && (p.format !== 'gemini' || /^[a-zA-Z0-9._-]+$/.test(p.model))
    && typeof p.apiKey === 'string' && p.apiKey.length > 0 && p.apiKey.length <= 4096
    && !/[\r\n]/.test(p.apiKey);
}

export async function readProviders(): Promise<ProviderStore> {
  let raw: string;
  try {
    raw = await readFile(filePath(), 'utf8');
  } catch (cause) {
    if (cause && typeof cause === 'object' && 'code' in cause && cause.code === 'ENOENT') return { activeId: null, providers: [] };
    throw cause;
  }
  const value: unknown = JSON.parse(raw);
  if (!value || typeof value !== 'object' || !('providers' in value) || !Array.isArray(value.providers)
    || !value.providers.every(isProvider) || !('activeId' in value)
    || !(value.activeId === null || typeof value.activeId === 'string')
    || (value.activeId !== null && !value.providers.some(p => p.id === value.activeId))) {
    throw new Error('Tệp cấu hình AI không hợp lệ.');
  }
  return { activeId: value.activeId, providers: value.providers };
}

let writeQueue: Promise<void> = Promise.resolve();
export function updateProviders(update: (store: ProviderStore) => ProviderStore): Promise<ProviderStore> {
  const operation = writeQueue.then(async () => {
    const store = update(await readProviders());
    const temp = `${filePath()}.${randomUUID()}.tmp`;
    try {
      await writeFile(temp, JSON.stringify(store, null, 2), { mode: 0o600, flag: 'wx' });
      await rename(temp, filePath());
    } finally {
      await unlink(temp).catch((cause: NodeJS.ErrnoException) => {
        if (cause.code !== 'ENOENT') console.error('Không thể dọn tệp cấu hình tạm:', cause.code);
      });
    }
    return store;
  });
  writeQueue = operation.then(() => undefined, () => undefined);
  return operation;
}

export function publicStore(store: ProviderStore) {
  return {
    activeId: store.activeId,
    providers: store.providers.map(({ apiKey, ...provider }) => ({ ...provider, hasKey: !!apiKey })),
    envGeminiAvailable: !!process.env.GEMINI_API_KEY?.trim(),
  };
}

export async function activeProvider(): Promise<Provider | null> {
  const store = await readProviders();
  if (store.activeId) return store.providers.find(provider => provider.id === store.activeId) ?? null;
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  return apiKey ? {
    id: 'env-gemini', name: 'Gemini (.env.local)', format: 'gemini',
    baseUrl: 'https://generativelanguage.googleapis.com/v1beta',
    model: process.env.GEMINI_MODEL?.trim() || 'gemini-3.8-flash', apiKey,
  } : null;
}
