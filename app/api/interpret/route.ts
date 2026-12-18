import { activeProvider, isProvider } from '@/lib/ai/providers';
import { formatInterpretation, interpretChart } from '@/lib/ziwei/interpret-chart';

export const runtime = 'nodejs';
const SYSTEM_INSTRUCTION = `Bạn là trợ lý giải thích lá số Tử Vi để tham khảo và tìm hiểu văn hóa.
Luôn trả lời bằng tiếng Việt, dùng tên cung, sao và địa chi tiếng Việt như trong dữ liệu; không dùng chữ Hán hoặc mã nội bộ. Chỉ phân tích theo dữ liệu lá số được cung cấp; nếu thiếu dữ liệu, hãy nói rõ. Không bịa nguồn, trích dẫn hay lời của tác giả.
Tránh khẳng định chắc chắn về tương lai, bệnh tật, tử vong, đầu tư hoặc các quyết định quan trọng. Không chẩn đoán hay thay thế tư vấn y tế, tài chính, pháp lý.`;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function error(message: string, status: number): Response {
  return Response.json({ error: message }, { status, headers: { 'Cache-Control': 'no-store' } });
}

export async function POST(request: Request): Promise<Response> {
  if (request.headers.get('origin') !== new URL(request.url).origin
    || !request.headers.get('content-type')?.toLowerCase().startsWith('application/json')) {
    return error('Yêu cầu không cùng nguồn hoặc không phải JSON.', 403);
  }
  let provider;
  try {
    provider = await activeProvider();
  } catch {
    console.error('Không thể đọc cấu hình AI.');
    return error('Không thể đọc cấu hình AI. Vui lòng kiểm tra trang cài đặt.', 500);
  }
  if (!provider) return error('Chưa cấu hình AI. Vui lòng mở trang Cài đặt AI.', 503);
  if (!isProvider(provider)) return error('Cấu hình AI không hợp lệ. Vui lòng kiểm tra trang cài đặt.', 500);

  const raw = await request.text();
  if (raw.length > 128_000) return error('Dữ liệu gửi lên quá lớn.', 413);
  let input: unknown;
  try {
    input = JSON.parse(raw);
  } catch {
    return error('Dữ liệu yêu cầu không phải JSON hợp lệ.', 400);
  }
  if (!isRecord(input) || !isRecord(input.chart) || !isRecord(input.chart.birthInfo)
    || !Array.isArray(input.chart.palaces) || input.chart.palaces.length !== 12
    || !Array.isArray(input.messages) || input.messages.length === 0) {
    return error('Lá số hoặc hội thoại không hợp lệ.', 400);
  }
  const messages = input.messages.slice(-12);
  if (!messages.every(message => isRecord(message)
    && (message.role === 'user' || message.role === 'assistant')
    && typeof message.content === 'string' && message.content.length > 0 && message.content.length <= 8_000)
    || messages[messages.length - 1].role !== 'user') {
    return error('Nội dung hội thoại không hợp lệ hoặc quá dài.', 400);
  }

  const chart = input.chart;
  const chartForAi = interpretChart(chart);
  const conversation = messages.map(message => ({
    role: message.role,
    content: message.content,
  }));
  const prompt = `Dữ liệu lá số:\n${JSON.stringify(chartForAi)}\n\nHội thoại cần trả lời lượt cuối:\n${JSON.stringify(conversation)}`;
  const baseUrl = provider.baseUrl.replace(/\/+$/, '');
  const gemini = provider.format === 'gemini';
  let response: Response;
  try {
    response = await fetch(gemini ? `${baseUrl}/models/${encodeURIComponent(provider.model)}:generateContent` : `${baseUrl}/chat/completions`, {
      method: 'POST',
      headers: gemini
        ? { 'Content-Type': 'application/json', 'x-goog-api-key': provider.apiKey }
        : { 'Content-Type': 'application/json', Authorization: `Bearer ${provider.apiKey}` },
      body: JSON.stringify(gemini ? {
        systemInstruction: { parts: [{ text: SYSTEM_INSTRUCTION }] },
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: { maxOutputTokens: 4096 },
      } : {
        model: provider.model,
        messages: [{ role: 'system', content: SYSTEM_INSTRUCTION }, { role: 'user', content: prompt }],
        stream: false,
      }),
      cache: 'no-store',
      redirect: 'error',
      signal: AbortSignal.any([request.signal, AbortSignal.timeout(90_000)]),
    });
  } catch (cause) {
    console.error('Không thể kết nối AI:', cause instanceof Error ? cause.name : 'unknown error');
    return error('Không thể kết nối dịch vụ AI hoặc yêu cầu đã hết thời gian. Vui lòng kiểm tra Base URL.', 502);
  }

  if (!response.ok) {
    console.error(`Dịch vụ AI trả về HTTP ${response.status}`);
    if (response.status === 401 || response.status === 403) return error('Dịch vụ AI từ chối API key hoặc quyền truy cập model. Hãy kiểm tra cấu hình.', 502);
    if (response.status === 429) return error('Dịch vụ AI đã hết hạn mức hoặc đang giới hạn yêu cầu. Hãy kiểm tra hạn mức và thử lại sau.', 502);
    if (response.status === 404) return error('Không tìm thấy Base URL hoặc model đã cấu hình.', 502);
    if (response.status === 503) return error('Dịch vụ AI tạm thời không khả dụng (HTTP 503). Vui lòng thử lại sau.', 502);
    return error(`Dịch vụ AI không thể xử lý yêu cầu (HTTP ${response.status}). Hãy kiểm tra cấu hình.`, 502);
  }
  let result: unknown;
  try {
    result = await response.json();
  } catch {
    console.error('Dịch vụ AI trả về JSON không hợp lệ');
    return error('Dịch vụ AI trả về dữ liệu không hợp lệ.', 502);
  }
  const candidate = isRecord(result) && Array.isArray(result.candidates) ? result.candidates[0] : undefined;
  const content = isRecord(candidate) && isRecord(candidate.content) ? candidate.content : undefined;
  const parts: unknown[] = content && Array.isArray(content.parts) ? content.parts : [];
  const choice = isRecord(result) && Array.isArray(result.choices) ? result.choices[0] : undefined;
  const message = isRecord(choice) && isRecord(choice.message) ? choice.message : undefined;
  const text = gemini
    ? parts.filter(isRecord).filter(part => part.thought !== true && typeof part.text === 'string').map(part => part.text).join('')
    : message && typeof message.content === 'string' ? message.content : '';
  if (!text.trim()) return error('Dịch vụ AI không trả về nội dung. Yêu cầu có thể đã bị chặn hoặc vượt giới hạn.', 502);
  if ((gemini && isRecord(candidate) && candidate.finishReason && candidate.finishReason !== 'STOP')
    || (!gemini && isRecord(choice) && choice.finish_reason && choice.finish_reason !== 'stop')) {
    return error('Dịch vụ AI không hoàn tất câu trả lời. Hãy thử lại hoặc chọn model khác.', 502);
  }
  const displayText = formatInterpretation(text);
  return new Response(`data: ${JSON.stringify({ delta: { text: displayText } })}\n\ndata: [DONE]\n\n`, {
    headers: { 'Content-Type': 'text/event-stream; charset=utf-8', 'Cache-Control': 'no-store' },
  });
}
