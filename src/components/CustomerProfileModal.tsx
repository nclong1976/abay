import React, { useEffect, useState } from 'react';
import {
  CalendarDays,
  CheckCircle2,
  CreditCard,
  Eye,
  EyeOff,
  KeyRound,
  Landmark,
  Loader2,
  LogOut,
  MapPin,
  Pencil,
  Phone,
  ShieldCheck,
  Ticket,
  Undo2,
  User,
  X,
} from 'lucide-react';
import {
  CustomerProfile,
  VN_BANKS,
  changeOwnPassword,
  updateOwnProfile,
} from '../lib/customerAuth';

interface CustomerProfileModalProps {
  isOpen: boolean;
  customer: CustomerProfile;
  hotline: string;
  bookingCount: number;
  onClose: () => void;
  onUpdated: (p: CustomerProfile) => void;
  onLogout: () => void;
  onOpenBookings: () => void;
  onGoToRefunds: () => void;
}

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  const last = parts[parts.length - 1][0] ?? '';
  const first = parts.length > 1 ? parts[0][0] : '';
  return (first + last).toUpperCase();
}

function formatDate(iso?: string): string {
  if (!iso) return '—';
  try {
    return new Date(iso).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });
  } catch {
    return iso;
  }
}

function formatPhone(p: string): string {
  return p.length === 10 ? `${p.slice(0, 4)} ${p.slice(4, 7)} ${p.slice(7)}` : p;
}

const inputCls =
  'w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-800 focus:outline-none focus:border-[#0c4da2] focus:ring-2 focus:ring-[#0c4da2]/15';

export const CustomerProfileModal: React.FC<CustomerProfileModalProps> = ({
  isOpen,
  customer,
  hotline,
  bookingCount,
  onClose,
  onUpdated,
  onLogout,
  onOpenBookings,
  onGoToRefunds,
}) => {
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState(customer);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    if (!editing) setForm(customer);
  }, [customer, editing]);

  useEffect(() => {
    if (!isOpen) {
      setEditing(false);
      setError('');
      setNotice('');
      return;
    }
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const save = async () => {
    setError('');
    setNotice('');
    setSaving(true);
    try {
      const updated = await updateOwnProfile(customer.userId, form);
      onUpdated({ ...customer, ...updated });
      setEditing(false);
      setNotice('Đã lưu thông tin cá nhân.');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Không lưu được thông tin.');
    } finally {
      setSaving(false);
    }
  };

  const bankOptions = VN_BANKS.includes(form.bankName) ? VN_BANKS : [form.bankName, ...VN_BANKS];
  const cleanTel = hotline.replace(/\s+/g, '');

  return (
    <div
      className="fixed inset-0 z-[60] bg-slate-900/55 flex items-end sm:items-center justify-center sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="profile-title"
    >
      <div
        className="bg-[#f4f6f9] w-full sm:max-w-2xl max-h-[94vh] overflow-y-auto rounded-t-2xl sm:rounded-2xl shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header card */}
        <div className="relative bg-gradient-to-br from-[#1662b8] via-[#0c4da2] to-[#0a3470] text-white px-5 pt-5 pb-6 sm:rounded-t-2xl rounded-t-2xl">
          <button
            type="button"
            onClick={onClose}
            className="absolute right-3 top-3 p-1.5 rounded-full hover:bg-white/15 cursor-pointer"
            aria-label="Đóng"
          >
            <X className="w-5 h-5" />
          </button>
          <div className="flex items-center gap-4">
            <div className="grid place-items-center w-16 h-16 rounded-full bg-white text-[#0c4da2] text-xl font-extrabold shadow-md shrink-0">
              {initials(customer.fullName)}
            </div>
            <div className="min-w-0">
              <p className="text-[11px] uppercase tracking-[0.18em] text-white/70 font-semibold">Thông tin cá nhân</p>
              <h2 id="profile-title" className="text-xl font-extrabold truncate">
                {customer.fullName}
              </h2>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-white/85 mt-0.5">
                <span className="inline-flex items-center gap-1 font-tabular">
                  <Phone className="w-3.5 h-3.5" /> {formatPhone(customer.phone)}
                </span>
                <span className="inline-flex items-center gap-1">
                  <CalendarDays className="w-3.5 h-3.5" /> Thành viên từ {formatDate(customer.createdAt)}
                </span>
              </div>
            </div>
          </div>
          <span className="absolute left-5 -bottom-3 inline-flex items-center gap-1 rounded-full bg-emerald-500 text-white text-[11px] font-bold px-2.5 py-1 shadow">
            <ShieldCheck className="w-3.5 h-3.5" /> Tài khoản đang hoạt động
          </span>
        </div>

        <div className="p-4 sm:p-5 pt-6 space-y-4">
          {/* Quick actions */}
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={onOpenBookings}
              className="flex items-center gap-3 rounded-xl bg-white border border-slate-200 p-3 text-left hover:border-[#0c4da2] cursor-pointer"
            >
              <span className="grid place-items-center w-9 h-9 rounded-full bg-orange-50 text-[#e84e0f]">
                <Ticket className="w-4.5 h-4.5" />
              </span>
              <span>
                <span className="block text-sm font-bold text-slate-800">Đơn đặt vé</span>
                <span className="block text-[11px] text-slate-500">{bookingCount} đơn trên thiết bị này</span>
              </span>
            </button>
            <button
              type="button"
              onClick={onGoToRefunds}
              className="flex items-center gap-3 rounded-xl bg-white border border-slate-200 p-3 text-left hover:border-[#0c4da2] cursor-pointer"
            >
              <span className="grid place-items-center w-9 h-9 rounded-full bg-blue-50 text-[#0c4da2]">
                <Undo2 className="w-4.5 h-4.5" />
              </span>
              <span>
                <span className="block text-sm font-bold text-slate-800">Hoàn tiền</span>
                <span className="block text-[11px] text-slate-500">Gửi & theo dõi yêu cầu</span>
              </span>
            </button>
          </div>

          {/* Personal details */}
          <section className="rounded-xl bg-white border border-slate-200">
            <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100">
              <h3 className="font-bold text-slate-800">Thông tin đã đăng ký</h3>
              {!editing && (
                <button
                  type="button"
                  onClick={() => {
                    setEditing(true);
                    setNotice('');
                  }}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#0c4da2] hover:underline cursor-pointer"
                >
                  <Pencil className="w-3.5 h-3.5" /> Chỉnh sửa
                </button>
              )}
            </div>

            {editing ? (
              <div className="p-4 space-y-3 text-xs">
                <label className="block space-y-1">
                  <span className="font-semibold text-slate-700">Họ và tên</span>
                  <input
                    className={inputCls}
                    value={form.fullName}
                    maxLength={80}
                    onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                  />
                </label>
                <label className="block space-y-1">
                  <span className="font-semibold text-slate-700">Số điện thoại đăng nhập</span>
                  <input className={`${inputCls} bg-slate-100 text-slate-500`} value={customer.phone} disabled />
                  <span className="block text-[11px] text-slate-500">
                    Muốn đổi số điện thoại, vui lòng gọi tổng đài{' '}
                    <a href={`tel:${cleanTel}`} className="font-semibold text-[#0c4da2]">
                      {hotline}
                    </a>
                    .
                  </span>
                </label>
                <label className="block space-y-1">
                  <span className="font-semibold text-slate-700">Địa chỉ</span>
                  <input
                    className={inputCls}
                    value={form.address}
                    maxLength={200}
                    onChange={(e) => setForm({ ...form, address: e.target.value })}
                  />
                </label>
                <div className="grid sm:grid-cols-2 gap-3">
                  <label className="block space-y-1">
                    <span className="font-semibold text-slate-700">Số tài khoản ngân hàng</span>
                    <input
                      className={`${inputCls} font-tabular`}
                      inputMode="numeric"
                      value={form.bankAccount}
                      maxLength={24}
                      onChange={(e) => setForm({ ...form, bankAccount: e.target.value.replace(/[^\d\s]/g, '') })}
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="font-semibold text-slate-700">Ngân hàng</span>
                    <select
                      className={`${inputCls} cursor-pointer`}
                      value={form.bankName}
                      onChange={(e) => setForm({ ...form, bankName: e.target.value })}
                    >
                      {bankOptions.map((b) => (
                        <option key={b}>{b}</option>
                      ))}
                    </select>
                  </label>
                </div>
                <p className="text-[11px] text-slate-500">
                  Tài khoản ngân hàng mới áp dụng cho các yêu cầu hoàn tiền gửi sau khi lưu.
                </p>
                {error && <Alert kind="error" text={error} />}
                <div className="flex justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setEditing(false);
                      setForm(customer);
                      setError('');
                    }}
                    className="px-4 py-2 rounded-lg border border-slate-300 font-semibold cursor-pointer"
                  >
                    Huỷ
                  </button>
                  <button
                    type="button"
                    onClick={() => void save()}
                    disabled={saving}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0c4da2] hover:bg-[#0a418a] text-white font-semibold disabled:opacity-60 cursor-pointer"
                  >
                    {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    Lưu thay đổi
                  </button>
                </div>
              </div>
            ) : (
              <dl className="divide-y divide-slate-100 text-sm">
                <Row icon={<User className="w-4 h-4" />} label="Họ và tên" value={customer.fullName} />
                <Row
                  icon={<Phone className="w-4 h-4" />}
                  label="Số điện thoại (đăng nhập)"
                  value={<span className="font-tabular">{formatPhone(customer.phone)}</span>}
                />
                <Row icon={<MapPin className="w-4 h-4" />} label="Địa chỉ" value={customer.address} />
                <Row icon={<Landmark className="w-4 h-4" />} label="Ngân hàng" value={customer.bankName} />
                <Row
                  icon={<CreditCard className="w-4 h-4" />}
                  label="Số tài khoản nhận hoàn tiền"
                  value={<span className="font-tabular tracking-wide">{customer.bankAccount}</span>}
                />
              </dl>
            )}
            {notice && !editing && (
              <div className="px-4 pb-3">
                <Alert kind="ok" text={notice} />
              </div>
            )}
          </section>

          <PasswordSection phone={customer.phone} />

          <div className="flex flex-wrap items-center justify-between gap-2 pb-2">
            <p className="text-[11px] text-slate-500">
              Cần hỗ trợ tài khoản? Gọi{' '}
              <a href={`tel:${cleanTel}`} className="font-semibold text-[#e84e0f]">
                {hotline}
              </a>
            </p>
            <button
              type="button"
              onClick={onLogout}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-red-200 bg-white text-red-600 text-sm font-semibold hover:bg-red-50 cursor-pointer"
            >
              <LogOut className="w-4 h-4" /> Đăng xuất
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

const Row: React.FC<{ icon: React.ReactNode; label: string; value: React.ReactNode }> = ({ icon, label, value }) => (
  <div className="flex items-start gap-3 px-4 py-3">
    <span className="mt-0.5 text-slate-400 shrink-0">{icon}</span>
    <div className="min-w-0">
      <dt className="text-[11px] text-slate-500">{label}</dt>
      <dd className="font-semibold text-slate-800 break-words">{value}</dd>
    </div>
  </div>
);

const Alert: React.FC<{ kind: 'ok' | 'error'; text: string }> = ({ kind, text }) => (
  <div
    role={kind === 'error' ? 'alert' : 'status'}
    className={`flex items-center gap-1.5 text-xs font-semibold rounded-lg px-3 py-2 border ${
      kind === 'ok' ? 'text-emerald-700 bg-emerald-50 border-emerald-200' : 'text-red-600 bg-red-50 border-red-200'
    }`}
  >
    {kind === 'ok' && <CheckCircle2 className="w-4 h-4" />}
    {text}
  </div>
);

const PasswordSection: React.FC<{ phone: string }> = ({ phone }) => {
  const [open, setOpen] = useState(false);
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState('');

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setDone('');
    if (next !== confirm) return setError('Mật khẩu mới nhập lại không khớp.');
    setBusy(true);
    try {
      await changeOwnPassword(phone, current, next);
      setDone('Đã đổi mật khẩu. Lần đăng nhập sau hãy dùng mật khẩu mới.');
      setCurrent('');
      setNext('');
      setConfirm('');
      setOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không đổi được mật khẩu.');
    } finally {
      setBusy(false);
    }
  };

  const type = show ? 'text' : 'password';

  return (
    <section className="rounded-xl bg-white border border-slate-200">
      <button
        type="button"
        onClick={() => {
          setOpen((v) => !v);
          setError('');
        }}
        className="w-full flex items-center justify-between px-4 py-3 cursor-pointer"
        aria-expanded={open}
      >
        <span className="inline-flex items-center gap-2 font-bold text-slate-800">
          <KeyRound className="w-4 h-4 text-[#0c4da2]" /> Đổi mật khẩu
        </span>
        <span className="text-xs font-semibold text-[#0c4da2]">{open ? 'Đóng' : 'Mở'}</span>
      </button>
      {open && (
        <form onSubmit={submit} className="px-4 pb-4 space-y-3 text-xs" noValidate>
          {/* Hidden username lets password managers update the saved login. */}
          <input type="text" name="username" autoComplete="username" value={phone} readOnly hidden />
          <label className="block space-y-1">
            <span className="font-semibold text-slate-700">Mật khẩu hiện tại</span>
            <input
              type={type}
              className={inputCls}
              autoComplete="current-password"
              value={current}
              onChange={(e) => setCurrent(e.target.value)}
            />
          </label>
          <div className="grid sm:grid-cols-2 gap-3">
            <label className="block space-y-1">
              <span className="font-semibold text-slate-700">Mật khẩu mới</span>
              <input
                type={type}
                className={inputCls}
                autoComplete="new-password"
                placeholder="Tối thiểu 6 ký tự"
                value={next}
                onChange={(e) => setNext(e.target.value)}
              />
            </label>
            <label className="block space-y-1">
              <span className="font-semibold text-slate-700">Nhập lại mật khẩu mới</span>
              <input
                type={type}
                className={inputCls}
                autoComplete="new-password"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
              />
            </label>
          </div>
          <label className="inline-flex items-center gap-1.5 text-slate-600 cursor-pointer select-none">
            <input type="checkbox" checked={show} onChange={(e) => setShow(e.target.checked)} className="accent-[#0c4da2]" />
            {show ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />} Hiện mật khẩu
          </label>
          {error && <Alert kind="error" text={error} />}
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={busy}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0c4da2] hover:bg-[#0a418a] text-white font-semibold disabled:opacity-60 cursor-pointer"
            >
              {busy && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              Cập nhật mật khẩu
            </button>
          </div>
        </form>
      )}
      {done && !open && (
        <div className="px-4 pb-3">
          <Alert kind="ok" text={done} />
        </div>
      )}
    </section>
  );
};
