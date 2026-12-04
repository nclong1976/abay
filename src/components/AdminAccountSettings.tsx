import React, { useEffect, useState } from 'react';
import { CheckCircle2, Eye, EyeOff, KeyRound } from 'lucide-react';
import { changeOwnPassword, getCurrentAdminEmail } from '../lib/adminApi';

const MIN_LENGTH = 8;

export const AdminAccountSettings: React.FC = () => {
  const [email, setEmail] = useState('');
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    void getCurrentAdminEmail().then((e) => setEmail(e ?? ''));
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    if (!current) return setError('Vui lòng nhập mật khẩu hiện tại.');
    if (next.length < MIN_LENGTH) return setError(`Mật khẩu mới phải có ít nhất ${MIN_LENGTH} ký tự.`);
    if (!/[A-Za-z]/.test(next) || !/[0-9]/.test(next))
      return setError('Mật khẩu mới nên có cả chữ và số.');
    if (next === current) return setError('Mật khẩu mới phải khác mật khẩu hiện tại.');
    if (next !== confirm) return setError('Xác nhận mật khẩu mới không khớp.');

    setSubmitting(true);
    try {
      await changeOwnPassword(current, next);
      setSuccess('Đã đổi mật khẩu thành công. Lần đăng nhập sau hãy dùng mật khẩu mới.');
      setCurrent('');
      setNext('');
      setConfirm('');
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setSubmitting(false);
    }
  };

  const inputType = show ? 'text' : 'password';
  const inputCls =
    'w-full border border-slate-300 rounded px-3 py-2 text-xs focus:outline-none focus:border-[#0c4da2]';

  return (
    <div className="p-5 max-w-lg">
      <form onSubmit={handleSubmit} className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
        <div className="flex items-center gap-2">
          <KeyRound className="w-5 h-5 text-[#0c4da2]" />
          <h3 className="font-extrabold text-slate-900 text-sm">Đổi mật khẩu đăng nhập</h3>
        </div>

        <div className="text-xs text-slate-600">
          Tài khoản: <strong className="text-slate-900">{email || '—'}</strong>
        </div>

        <div className="space-y-3 text-xs">
          <label className="block">
            <span className="block font-semibold text-slate-600 mb-1">Mật khẩu hiện tại *</span>
            <input
              type={inputType}
              autoComplete="current-password"
              value={current}
              onChange={(e) => setCurrent(e.target.value)}
              className={inputCls}
              required
            />
          </label>
          <label className="block">
            <span className="block font-semibold text-slate-600 mb-1">Mật khẩu mới *</span>
            <input
              type={inputType}
              autoComplete="new-password"
              value={next}
              onChange={(e) => setNext(e.target.value)}
              className={inputCls}
              required
            />
            <span className="block text-[11px] text-slate-500 mt-1">
              Ít nhất {MIN_LENGTH} ký tự, gồm cả chữ và số.
            </span>
          </label>
          <label className="block">
            <span className="block font-semibold text-slate-600 mb-1">Nhập lại mật khẩu mới *</span>
            <input
              type={inputType}
              autoComplete="new-password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              className={inputCls}
              required
            />
          </label>
          <button
            type="button"
            onClick={() => setShow((s) => !s)}
            className="inline-flex items-center gap-1.5 text-[#0c4da2] font-semibold cursor-pointer"
          >
            {show ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
            {show ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
          </button>
        </div>

        {error && (
          <div className="text-xs text-red-700 font-semibold bg-red-50 border border-red-200 rounded px-3 py-2">
            {error}
          </div>
        )}
        {success && (
          <div className="flex items-center gap-2 text-xs text-emerald-800 font-semibold bg-emerald-50 border border-emerald-200 rounded px-3 py-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            {success}
          </div>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="w-full px-4 py-2.5 rounded bg-[#0c4da2] hover:bg-[#0a3f86] disabled:opacity-60 text-white font-bold text-xs cursor-pointer"
        >
          {submitting ? 'Đang đổi mật khẩu...' : 'Đổi mật khẩu'}
        </button>
      </form>
    </div>
  );
};
