import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  ClipboardList,
  Copy,
  Landmark,
  Loader2,
  MapPin,
  Pencil,
  Phone,
  RefreshCw,
  Search,
  User,
  Users,
  X,
} from 'lucide-react';
import { formatVnd } from '../data/abayData';
import {
  AdminCustomer,
  VN_BANKS,
  fetchAllCustomers,
  normalizePhone,
  updateCustomerProfile,
} from '../lib/customerAuth';
import type { BookingRecord } from '../types/flight';

interface AdminCustomersProps {
  bookings: BookingRecord[];
}

function formatDate(iso: string): string {
  try {
    return new Date(iso).toLocaleString('vi-VN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

function stripAccents(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase();
}

export const AdminCustomers: React.FC<AdminCustomersProps> = ({ bookings }) => {
  const [customers, setCustomers] = useState<AdminCustomer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [copied, setCopied] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setCustomers(await fetchAllCustomers());
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Không tải được danh sách khách hàng.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  /** Orders grouped by the contact phone they were placed with. */
  const bookingsByPhone = useMemo(() => {
    const map = new Map<string, BookingRecord[]>();
    for (const b of bookings) {
      const key = normalizePhone(b.contactPhone || '');
      if (!key) continue;
      const list = map.get(key) ?? [];
      list.push(b);
      map.set(key, list);
    }
    return map;
  }, [bookings]);

  const filtered = useMemo(() => {
    const q = stripAccents(search.trim());
    const qDigits = search.replace(/\D/g, '');
    if (!q) return customers;
    return customers.filter(
      (c) =>
        stripAccents(c.fullName).includes(q) ||
        stripAccents(c.address).includes(q) ||
        stripAccents(c.bankName).includes(q) ||
        (qDigits.length >= 3 && (c.phone.includes(qDigits) || c.bankAccount.includes(qDigits)))
    );
  }, [customers, search]);

  const selected = customers.find((c) => c.userId === selectedId) ?? null;

  const newToday = useMemo(() => {
    const today = new Date().toDateString();
    return customers.filter((c) => new Date(c.createdAt).toDateString() === today).length;
  }, [customers]);

  const copy = (text: string, key: string) => {
    void navigator.clipboard?.writeText(text).then(() => {
      setCopied(key);
      window.setTimeout(() => setCopied(''), 1500);
    });
  };

  return (
    <div className="p-5 space-y-4">
      {/* Summary */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        <StatCard label="Tổng khách hàng" value={customers.length} />
        <StatCard label="Đăng ký hôm nay" value={newToday} />
        <StatCard
          label="Khách đã đặt vé"
          value={customers.filter((c) => bookingsByPhone.has(c.phone)).length}
          className="col-span-2 sm:col-span-1"
        />
      </div>

      {/* Toolbar */}
      <div className="bg-white border border-slate-200 rounded-lg p-4 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm theo tên, số điện thoại, địa chỉ, ngân hàng hoặc số tài khoản..."
            className="w-full pl-9 pr-3 py-2 text-xs border border-slate-300 rounded focus:outline-none focus:border-[#0c4da2]"
          />
        </div>
        <button
          type="button"
          onClick={() => void load()}
          disabled={loading}
          className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded border border-slate-300 bg-white hover:bg-slate-50 disabled:opacity-60 cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          Làm mới
        </button>
      </div>

      {error && (
        <div className="text-xs font-semibold text-red-600 bg-red-50 border border-red-200 rounded px-3 py-2">
          {error}
        </div>
      )}

      {loading && customers.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-lg py-12 grid place-items-center text-[#0c4da2]">
          <Loader2 className="w-6 h-6 animate-spin" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-lg px-4 py-10 text-center text-xs text-slate-500">
          <Users className="w-8 h-8 mx-auto mb-2 text-slate-300" />
          {customers.length === 0
            ? 'Chưa có khách hàng nào đăng ký tài khoản.'
            : 'Không có khách hàng nào khớp với từ khoá tìm kiếm.'}
        </div>
      ) : (
        <>
          {/* Phone layout */}
          <div className="md:hidden space-y-3">
            {filtered.map((c) => (
              <button
                key={c.userId}
                type="button"
                onClick={() => setSelectedId(c.userId)}
                className="w-full text-left bg-white border border-slate-200 rounded-lg p-3.5 text-xs space-y-1.5 cursor-pointer hover:border-[#0c4da2]"
              >
                <div className="flex items-start justify-between gap-2">
                  <strong className="text-sm text-slate-800">{c.fullName}</strong>
                  <OrderBadge count={bookingsByPhone.get(c.phone)?.length ?? 0} />
                </div>
                <div className="font-tabular text-[#0c4da2] font-semibold">{c.phone}</div>
                <div className="text-slate-500 truncate">{c.address}</div>
                <div className="text-slate-600">
                  {c.bankName} · <span className="font-tabular">{c.bankAccount}</span>
                </div>
              </button>
            ))}
          </div>

          {/* Desktop table */}
          <div className="hidden md:block bg-white border border-slate-200 rounded-lg overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#f4f7fb] border-b border-slate-200 text-slate-600 uppercase text-[11px]">
                  <th className="px-4 py-3 font-bold">Khách hàng</th>
                  <th className="px-4 py-3 font-bold">Địa chỉ</th>
                  <th className="px-4 py-3 font-bold">Tài khoản ngân hàng</th>
                  <th className="px-4 py-3 font-bold">Đơn hàng</th>
                  <th className="px-4 py-3 font-bold">Ngày đăng ký</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((c) => (
                  <tr key={c.userId} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      <div className="font-bold text-slate-800">{c.fullName}</div>
                      <a href={`tel:${c.phone}`} className="font-tabular text-[#0c4da2] hover:underline">
                        {c.phone}
                      </a>
                    </td>
                    <td className="px-4 py-3 text-slate-600 max-w-[240px]">{c.address}</td>
                    <td className="px-4 py-3">
                      <div className="font-semibold text-slate-700">{c.bankName}</div>
                      <button
                        type="button"
                        onClick={() => copy(c.bankAccount, `acc-${c.userId}`)}
                        className="inline-flex items-center gap-1 font-tabular text-slate-600 hover:text-[#0c4da2] cursor-pointer"
                        title="Sao chép số tài khoản"
                      >
                        {c.bankAccount}
                        {copied === `acc-${c.userId}` ? (
                          <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                        ) : (
                          <Copy className="w-3 h-3 opacity-60" />
                        )}
                      </button>
                    </td>
                    <td className="px-4 py-3">
                      <OrderBadge count={bookingsByPhone.get(c.phone)?.length ?? 0} />
                    </td>
                    <td className="px-4 py-3 text-slate-500 font-tabular whitespace-nowrap">
                      {formatDate(c.createdAt)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => setSelectedId(c.userId)}
                        className="px-3 py-1.5 rounded bg-[#0c4da2] hover:bg-[#0a418a] text-white font-semibold cursor-pointer whitespace-nowrap"
                      >
                        Chi tiết
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {selected && (
        <CustomerDetailModal
          customer={selected}
          bookings={bookingsByPhone.get(selected.phone) ?? []}
          onClose={() => setSelectedId(null)}
          onSaved={(updated) =>
            setCustomers((prev) => prev.map((c) => (c.userId === updated.userId ? updated : c)))
          }
        />
      )}
    </div>
  );
};

const StatCard: React.FC<{ label: string; value: number; className?: string }> = ({
  label,
  value,
  className = '',
}) => (
  <div className={`bg-white border border-slate-200 rounded-lg px-4 py-3 ${className}`}>
    <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wide">{label}</div>
    <div className="text-2xl font-extrabold text-[#0c4da2] font-tabular">{value}</div>
  </div>
);

const OrderBadge: React.FC<{ count: number }> = ({ count }) => (
  <span
    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold whitespace-nowrap ${
      count > 0 ? 'bg-orange-50 text-[#e84e0f] border border-orange-200' : 'bg-slate-100 text-slate-500'
    }`}
  >
    <ClipboardList className="w-3 h-3" />
    {count} đơn
  </span>
);

const CustomerDetailModal: React.FC<{
  customer: AdminCustomer;
  bookings: BookingRecord[];
  onClose: () => void;
  onSaved: (c: AdminCustomer) => void;
}> = ({ customer, bookings, onClose, onSaved }) => {
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState(customer);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => setForm(customer), [customer]);

  const save = async () => {
    setError('');
    setSaving(true);
    try {
      const updated = await updateCustomerProfile(customer.userId, {
        fullName: form.fullName,
        address: form.address,
        bankAccount: form.bankAccount,
        bankName: form.bankName,
      });
      onSaved(updated);
      setEditing(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Không lưu được thay đổi.');
    } finally {
      setSaving(false);
    }
  };

  const input =
    'w-full border border-slate-300 rounded px-3 py-2 text-xs focus:outline-none focus:border-[#0c4da2]';
  const bankOptions = VN_BANKS.includes(form.bankName) ? VN_BANKS : [form.bankName, ...VN_BANKS];

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-end sm:items-center justify-center p-0 sm:p-4" onClick={onClose}>
      <div
        className="bg-white w-full sm:max-w-lg max-h-[92vh] overflow-y-auto rounded-t-2xl sm:rounded-xl shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 bg-white border-b border-slate-200 px-5 py-3.5 flex items-center justify-between">
          <h3 className="font-extrabold text-slate-800">Thông tin khách hàng</h3>
          <button type="button" onClick={onClose} className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer" aria-label="Đóng">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4 text-xs">
          {editing ? (
            <div className="space-y-3">
              <label className="block space-y-1">
                <span className="font-semibold text-slate-700">Họ và tên</span>
                <input className={input} value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} />
              </label>
              <label className="block space-y-1">
                <span className="font-semibold text-slate-700">Số điện thoại (không đổi được)</span>
                <input className={`${input} bg-slate-100 text-slate-500`} value={form.phone} disabled />
              </label>
              <label className="block space-y-1">
                <span className="font-semibold text-slate-700">Địa chỉ</span>
                <input className={input} value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
              </label>
              <div className="grid grid-cols-2 gap-3">
                <label className="block space-y-1">
                  <span className="font-semibold text-slate-700">Số tài khoản</span>
                  <input
                    className={`${input} font-tabular`}
                    inputMode="numeric"
                    value={form.bankAccount}
                    onChange={(e) => setForm({ ...form, bankAccount: e.target.value.replace(/\D/g, '') })}
                  />
                </label>
                <label className="block space-y-1">
                  <span className="font-semibold text-slate-700">Ngân hàng</span>
                  <select className={`${input} bg-white`} value={form.bankName} onChange={(e) => setForm({ ...form, bankName: e.target.value })}>
                    {bankOptions.map((b) => (
                      <option key={b} value={b}>
                        {b}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              {error && <div className="text-red-600 font-semibold bg-red-50 border border-red-200 rounded px-3 py-2">{error}</div>}
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setForm(customer);
                    setEditing(false);
                    setError('');
                  }}
                  className="px-4 py-2 rounded border border-slate-300 font-semibold cursor-pointer"
                >
                  Huỷ
                </button>
                <button
                  type="button"
                  onClick={() => void save()}
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded bg-[#0c4da2] text-white font-semibold disabled:opacity-60 cursor-pointer"
                >
                  {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  Lưu thay đổi
                </button>
              </div>
            </div>
          ) : (
            <>
              <dl className="space-y-2.5">
                <InfoRow icon={<User className="w-4 h-4" />} label="Họ và tên" value={customer.fullName} />
                <InfoRow
                  icon={<Phone className="w-4 h-4" />}
                  label="Số điện thoại (đăng nhập)"
                  value={<a href={`tel:${customer.phone}`} className="text-[#0c4da2] font-tabular hover:underline">{customer.phone}</a>}
                />
                <InfoRow icon={<MapPin className="w-4 h-4" />} label="Địa chỉ" value={customer.address} />
                <InfoRow
                  icon={<Landmark className="w-4 h-4" />}
                  label="Tài khoản ngân hàng"
                  value={
                    <>
                      <span className="font-tabular">{customer.bankAccount}</span> · {customer.bankName}
                    </>
                  }
                />
              </dl>
              <div className="flex items-center justify-between text-[11px] text-slate-400">
                <span>Đăng ký lúc {formatDate(customer.createdAt)}</span>
                <button
                  type="button"
                  onClick={() => setEditing(true)}
                  className="inline-flex items-center gap-1 text-[#0c4da2] font-semibold hover:underline cursor-pointer"
                >
                  <Pencil className="w-3.5 h-3.5" /> Sửa thông tin
                </button>
              </div>
            </>
          )}

          <div className="border-t border-slate-200 pt-4">
            <h4 className="font-bold text-slate-800 mb-2">Đơn hàng đặt bằng số {customer.phone} ({bookings.length})</h4>
            {bookings.length === 0 ? (
              <p className="text-slate-500">Khách chưa có đơn đặt vé nào.</p>
            ) : (
              <ul className="space-y-2">
                {bookings.map((b) => (
                  <li key={b.bookingCode} className="border border-slate-200 rounded-lg px-3 py-2 flex items-center justify-between gap-2">
                    <div>
                      <div className="font-mono font-bold text-[#0c4da2]">#{b.bookingCode}</div>
                      <div className="text-slate-500">
                        {b.search?.fromCode} → {b.search?.toCode} · {formatDate(b.createdAt)}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-bold text-[#e84e0f] font-tabular">{formatVnd(b.totalAmount)}</div>
                      <div className="text-slate-500">{b.status}</div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

const InfoRow: React.FC<{ icon: React.ReactNode; label: string; value: React.ReactNode }> = ({
  icon,
  label,
  value,
}) => (
  <div className="flex gap-3">
    <span className="mt-0.5 text-slate-400 shrink-0">{icon}</span>
    <div>
      <dt className="text-[11px] text-slate-500">{label}</dt>
      <dd className="font-semibold text-slate-800">{value}</dd>
    </div>
  </div>
);
