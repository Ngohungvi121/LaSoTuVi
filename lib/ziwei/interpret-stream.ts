export async function readInterpretStream(response: Response, onText: (text: string) => void): Promise<void> {
  if (!response.ok) {
    if (response.headers.get('content-type')?.includes('application/json')) {
      const body: unknown = await response.json();
      if (typeof body === 'object' && body !== null && 'error' in body && typeof body.error === 'string') throw new Error(body.error);
    }
    throw new Error(`Không thể luận giải (HTTP ${response.status}).`);
  }
  if (!response.body) throw new Error('Không nhận được kết quả luận giải.');

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let text = '';
  let finished = false;
  while (!finished) {
    const chunk = await reader.read();
    buffer += decoder.decode(chunk.value, { stream: !chunk.done });
    const lines = buffer.split('\n');
    buffer = lines.pop() ?? '';
    for (const rawLine of lines) {
      const line = rawLine.replace(/\r$/, '');
      if (!line.startsWith('data: ')) continue;
      const data = line.slice(6);
      if (data === '[DONE]') {
        finished = true;
        break;
      }
      const event: unknown = JSON.parse(data);
      if (typeof event !== 'object' || event === null || !('delta' in event)
        || typeof event.delta !== 'object' || event.delta === null || !('text' in event.delta)
        || typeof event.delta.text !== 'string') throw new Error('Dữ liệu luận giải không hợp lệ.');
      text += event.delta.text;
      onText(text);
    }
    if (chunk.done) break;
  }
  if (!finished || !text.trim()) throw new Error('Kết quả luận giải chưa hoàn tất. Vui lòng thử lại.');
}
