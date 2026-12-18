'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import type { ProviderFormat, PublicProvider } from '@/lib/ai/providers';

type Settings = { activeId: string | null; providers: PublicProvider[]; envGeminiAvailable: boolean };
type Form = { id: string; name: string; format: ProviderFormat; baseUrl: string; model: string; apiKey: string };
const empty: Form = { id: '', name: '', format: 'gemini', baseUrl: 'https://generativelanguage.googleapis.com/v1beta', model: 'gemini-3.8-flash', apiKey: '' };
const input = 'w-full rounded-lg border px-3 py-2 text-sm outline-none';
const inputStyle = { background: 'var(--bg-0)', borderColor: 'var(--bdr-med)', color: 'var(--tx-0)' };

export default function SettingsPage() {
  const [settings, setSettings] = useState<Settings | null>(null);
  const [form, setForm] = useState<Form | null>(null);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    fetch('/api/ai-settings', { cache: 'no-store' }).then(async response => {
      const body = await response.json();
      if (!response.ok) throw new Error(body.error || 'Không thể tải cài đặt.');
      setSettings(body);
    }).catch(() => setMessage('Không thể tải cài đặt AI. Vui lòng kiểm tra máy chủ.'));
  }, []);

  const select = (provider: PublicProvider) => {
    setForm({ id: provider.id, name: provider.name, format: provider.format, baseUrl: provider.baseUrl, model: provider.model, apiKey: '' });
    setMessage('');
  };
  const action = async (data: object) => {
    setBusy(true);
    setMessage('');
    try {
      const response = await fetch('/api/ai-settings', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error || 'Không thể lưu cài đặt.');
      setSettings(body);
      if ('action' in data && data.action === 'save') {
        const saved = body.providers.find((p: PublicProvider) => p.id === form?.id)
          ?? body.providers[body.providers.length - 1];
        if (saved) select(saved);
      }
      if ('action' in data && data.action === 'delete') setForm(null);
      setMessage('Đã lưu cài đặt.');
    } catch (cause) {
      setMessage(cause instanceof Error ? cause.message : 'Không thể lưu cài đặt.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="mx-auto max-w-5xl px-5 py-10">
      <Link href="/chart" className="text-sm" style={{ color: 'var(--ac)' }}>← Quay lại lập lá số</Link>
      <h1 className="mt-5 text-2xl font-semibold">Cài đặt AI</h1>
      <p className="mt-2 text-sm" style={{ color: 'var(--tx-2)' }}>Quản lý các nhà cung cấp và chọn một cấu hình để luận giải.</p>
      <p className="mt-3 text-xs" style={{ color: 'var(--tx-2)' }}>API key được lưu chưa mã hóa trong tệp riêng trên máy chủ cục bộ. Chỉ dùng trên máy cá nhân; không triển khai công khai khi chưa bổ sung xác thực và bảo mật.</p>
      <div className="mt-6 grid gap-4 md:grid-cols-[230px_minmax(0,1fr)]">
        <aside className="rounded-xl border p-3" style={{ background: 'var(--bg-card)', borderColor: 'var(--bdr-med)' }}>
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold">Nhà cung cấp</h2>
            <button type="button" disabled={busy || (form !== null && !form.id)} aria-expanded={form !== null && !form.id} aria-controls="provider-editor"
              onClick={() => { setForm({ ...empty }); setMessage(''); }} className="rounded-lg border px-2 py-1 text-xs disabled:opacity-50" style={{ borderColor: 'var(--bdr-med)' }}>+ Thêm</button>
          </div>
          {settings?.providers.map(provider => (
            <button type="button" key={provider.id} onClick={() => select(provider)} className="mt-2 flex w-full items-center justify-between rounded-lg px-2 py-2 text-left text-sm"
              style={{ background: form?.id === provider.id ? 'var(--ac-bg)' : 'transparent', color: 'var(--tx-0)' }}>
              <span className="break-all">{provider.name}</span>
              <span className="ml-2 text-xs" style={{ color: provider.id === settings.activeId ? 'var(--ac)' : 'var(--tx-3)' }}>{provider.id === settings.activeId ? 'Đang dùng' : '○'}</span>
            </button>
          ))}
          {settings?.envGeminiAvailable && (
            <button type="button" disabled={busy || !settings.activeId} onClick={() => void action({ action: 'activate-env' })}
              className="mt-3 flex w-full items-center justify-between rounded-lg px-2 py-2 text-left text-xs" style={{ color: 'var(--tx-2)' }}>
              <span>Gemini (.env.local)</span><span style={{ color: 'var(--ac)' }}>{settings.activeId ? 'Chọn' : 'Đang dùng'}</span>
            </button>
          )}
          {settings?.providers.length === 0 && <p className="mt-3 text-xs" style={{ color: 'var(--tx-3)' }}>Chưa có cấu hình lưu tại đây.</p>}
        </aside>
        {form ? <form id="provider-editor" className="space-y-4 rounded-xl border p-5" style={{ background: 'var(--bg-card)', borderColor: 'var(--bdr-med)' }}
          onSubmit={event => { event.preventDefault(); void action({ action: 'save', ...form }); }}>
          <h2 className="text-lg font-semibold">{form.id ? 'Chỉnh sửa nhà cung cấp' : 'Thêm nhà cung cấp'}</h2>
          <label className="block text-xs" style={{ color: 'var(--tx-2)' }}>Tên cấu hình
            <input autoFocus={!form.id} required maxLength={100} value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} className={`${input} mt-1`} style={inputStyle} placeholder="Ví dụ: Gemini cá nhân" />
          </label>
          <label className="block text-xs" style={{ color: 'var(--tx-2)' }}>Định dạng API
            <select value={form.format} onChange={e => {
              const format = e.target.value as ProviderFormat;
              setForm({ ...form, format, baseUrl: format === 'gemini' ? empty.baseUrl : 'https://api.openai.com/v1', model: format === 'gemini' ? empty.model : '' });
            }} className={`${input} mt-1`} style={inputStyle}>
              <option value="gemini">Google Gemini (generateContent)</option>
              <option value="openai">OpenAI-compatible (Chat Completions)</option>
            </select>
          </label>
          <label className="block text-xs" style={{ color: 'var(--tx-2)' }}>Base URL
            <input required type="url" maxLength={500} value={form.baseUrl} onChange={e => setForm({ ...form, baseUrl: e.target.value })} className={`${input} mt-1`} style={inputStyle} />
            <span className="mt-1 block">Nhập URL gốc gồm phiên bản API; không thêm {form.format === 'gemini' ? '/models/…' : '/chat/completions'}. HTTPS bắt buộc, trừ localhost.</span>
          </label>
          <label className="block text-xs" style={{ color: 'var(--tx-2)' }}>Model
            <input required maxLength={200} value={form.model} onChange={e => setForm({ ...form, model: e.target.value })} className={`${input} mt-1`} style={inputStyle} placeholder="Tên model của nhà cung cấp" />
          </label>
          <label className="block text-xs" style={{ color: 'var(--tx-2)' }}>API key
            <input type="password" autoComplete="new-password" required={!form.id} value={form.apiKey} onChange={e => setForm({ ...form, apiKey: e.target.value })} className={`${input} mt-1`} style={inputStyle} placeholder={form.id ? 'Để trống để giữ key hiện tại' : 'Nhập API key'} />
          </label>
          <div className="flex flex-wrap gap-2">
            <button type="submit" disabled={busy || !settings} className="rounded-lg px-4 py-2 text-sm font-semibold" style={{ background: 'var(--ac)', color: 'var(--bg-inv)' }}>Lưu cấu hình</button>
            {form.id && settings?.activeId !== form.id && <button type="button" disabled={busy} onClick={() => void action({ action: 'activate', id: form.id })} className="rounded-lg border px-4 py-2 text-sm" style={{ borderColor: 'var(--bdr-med)' }}>Chọn sử dụng</button>}
            {form.id && <button type="button" disabled={busy} onClick={() => { if (window.confirm('Xóa cấu hình và API key đã lưu?')) void action({ action: 'delete', id: form.id }); }} className="rounded-lg border px-4 py-2 text-sm" style={{ borderColor: 'var(--bdr-med)' }}>Xóa</button>}
          </div>
        </form> : <div id="provider-editor" className="rounded-xl border p-5 text-sm" style={{ background: 'var(--bg-card)', borderColor: 'var(--bdr-med)', color: 'var(--tx-2)' }}>
          Chọn nhà cung cấp đã lưu hoặc nhấn <strong>+ Thêm</strong> để mở biểu mẫu.
        </div>}
      </div>
      {message && <p role="status" className="mt-4 text-sm" style={{ color: 'var(--ac)' }}>{message}</p>}
    </main>
  );
}
