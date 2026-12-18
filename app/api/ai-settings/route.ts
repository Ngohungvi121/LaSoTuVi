import { randomUUID } from 'node:crypto';
import { isProvider, publicStore, readProviders, updateProviders } from '@/lib/ai/providers';

export const runtime = 'nodejs';
const failure = (message: string, status: number) => Response.json({ error: message }, { status, headers: { 'Cache-Control': 'no-store' } });
function authorized(request: Request, mutation: boolean): boolean {
  const url = new URL(request.url);
  return ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)
    && (!mutation || (request.headers.get('origin') === url.origin && request.headers.get('content-type')?.toLowerCase().startsWith('application/json') === true));
}

export async function GET(request: Request): Promise<Response> {
  if (!authorized(request, false)) return failure('Cài đặt chỉ dành cho máy cục bộ.', 403);
  try {
    return Response.json(publicStore(await readProviders()), { headers: { 'Cache-Control': 'no-store' } });
  } catch {
    console.error('Không thể đọc cấu hình AI.');
    return failure('Không thể đọc cấu hình AI trên máy.', 500);
  }
}

export async function POST(request: Request): Promise<Response> {
  if (!authorized(request, true)) return failure('Yêu cầu không hợp lệ hoặc không cùng nguồn.', 403);
  let body: unknown;
  try {
    const text = await request.text();
    if (text.length > 20_000) return failure('Dữ liệu quá lớn.', 413);
    body = JSON.parse(text);
  } catch {
    return failure('Dữ liệu không hợp lệ.', 400);
  }
  if (!body || typeof body !== 'object' || !('action' in body)) return failure('Thiếu thao tác.', 400);
  const data = body as Record<string, unknown>;
  try {
    const store = await updateProviders(current => {
      if (data.action === 'save') {
        const old = typeof data.id === 'string' ? current.providers.find(p => p.id === data.id) : undefined;
        if (data.id && !old) throw new Error('Không tìm thấy cấu hình.');
        const provider = {
          id: old?.id ?? randomUUID(),
          name: typeof data.name === 'string' ? data.name.trim() : '',
          format: data.format,
          baseUrl: typeof data.baseUrl === 'string' ? data.baseUrl.trim().replace(/\/+$/, '') : '',
          model: typeof data.model === 'string' ? data.model.trim() : '',
          apiKey: typeof data.apiKey === 'string' && data.apiKey.trim() ? data.apiKey.trim() : old?.apiKey ?? '',
        };
        if (!isProvider(provider)) throw new Error('Vui lòng kiểm tra tên, định dạng, URL, model và API key.');
        const providers = old ? current.providers.map(p => p.id === old.id ? provider : p) : [...current.providers, provider];
        return { providers, activeId: current.activeId ?? provider.id };
      }
      if (data.action === 'activate-env') {
        if (!process.env.GEMINI_API_KEY?.trim()) throw new Error('Chưa có Gemini API key trong .env.local.');
        return { ...current, activeId: null };
      }
      if ((data.action === 'activate' || data.action === 'delete') && typeof data.id === 'string') {
        if (!current.providers.some(p => p.id === data.id)) throw new Error('Không tìm thấy cấu hình.');
        if (data.action === 'activate') return { ...current, activeId: data.id };
        const providers = current.providers.filter(p => p.id !== data.id);
        return { providers, activeId: current.activeId === data.id ? providers[0]?.id ?? null : current.activeId };
      }
      throw new Error('Thao tác không hợp lệ.');
    });
    return Response.json(publicStore(store), { headers: { 'Cache-Control': 'no-store' } });
  } catch (cause) {
    if (cause instanceof Error && ['Không tìm thấy cấu hình.', 'Vui lòng kiểm tra tên, định dạng, URL, model và API key.', 'Thao tác không hợp lệ.', 'Chưa có Gemini API key trong .env.local.'].includes(cause.message)) return failure(cause.message, 400);
    console.error('Không thể lưu cấu hình AI.');
    return failure('Không thể lưu cấu hình AI trên máy.', 500);
  }
}
