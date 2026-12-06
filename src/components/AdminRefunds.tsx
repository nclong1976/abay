import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Copy, Loader2, RefreshCw, Search, Undo2 } from 'lucide-react';
import { formatVnd } from '../data/abayData';
import {
  REFUND_STATUSES,
  REFUND_STATUS_STYLE,
  RefundRequest,
  RefundStatus,
  fetchAllRefunds,
  subscribeRefunds,
  updateRefund,
} from '../lib/refundApi';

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

export const AdminRefunds: React.FC<{ onPendingCount?: (n: number) => void }> = ({ onPendingCount }) => {
  const [refunds, setRefunds] = useState<RefundRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<RefundStatus | 'ALL'>('ALL');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setRefunds(await fetchAllRefunds());
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Không tải được yêu cầu hoàn tiền.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
    return subscribeRefunds(null, (r) =>
      setRefunds((prev) => {
        const i = prev.findIndex((x) => x.id === r.id);
        if (i === -1) return [r, ...prev];
        const next = [...prev];
        next[i] = r;
        return next;
      })
    );
  }, [load]);

  const pending = refunds.filter((r) => r.status === 'Chờ xử lý').length;
  useEffect(() => onPendingCount?.(pending), [pending, onPendingCount]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return refunds.filter(
      (r) =>
        (statusFilter === 'ALL' || r.status === statusFilter) &&
        (!q ||
          r.bookingCode.toLowerCase().includes(q) ||
          r.customerName.toLowerCase().includes(q) ||
          r.customerPhone.includes(q))
    );
  }, [refunds, search, statusFilter]);

  const totalRefunded = refunds
    .filter((r) => r.status === 'Đã hoàn tiền')
    .reduce((sum, r) => sum + (r.refundAmount ?? 0), 0);

  return (
    <div className="p-5 space-y-4">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
        {[
          { label: 'Chờ xử lý', value: String(pending) },
          { label: 'Đang xử lý', value: String(refunds.filter((r) => r.status === 'Đang xử lý').length) },
          { label: 'Đã hoàn tiền', value: String(refunds.filter((r) => r.status === 'Đã hoàn tiền').length) },
          { label: 'Tổng tiền đã hoàn', value: formatVnd(totalRefunded) },
        ].map((s) => (
          <div key={s.label} className="bg-white border border-slate-200 rounded-lg px-4 py-3">
            <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wide">{s.label}</div>
            <div className="text-xl font-extrabold text-[#0c4da2] font-tabular">{s.value}</div>
          </div>
        ))}
      </div>

      <div className="bg-white border border-slate-200 rounded-lg p-4 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm mã đơn, tên hoặc SĐT khách..."
            className="w-full pl-9 pr-3 py-2 text-xs border border-slate-300 rounded focus:outline-none focus:border-[#0c4da2]"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as RefundStatus | 'ALL')}
          className="text-xs border border-slate-300 rounded px-3 py-2 bg-white font-medium"
        >
          <option value="ALL">Tất cả trạng thái</option>
          {REFUND_STATUSES.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
        <button
          type="button"
          onClick={() => void load()}
          className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded border border-slate-300 bg-white hover:bg-slate-50 cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} /> Làm mới
        </button>
      </div>

      {error && (
        <div className="text-xs font-semibold text-red-600 bg-red-50 border border-red-200 rounded px-3 py-2">{error}</div>
      )}

      {loading && refunds.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-lg py-12 grid place-items-center text-[#0c4da2]">
          <Loader2 className="w-6 h-6 animate-spin" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-lg px-4 py-10 text-center text-xs text-slate-500">
          <Undo2 className="w-8 h-8 mx-auto mb-2 text-slate-300" />
          Chưa có yêu cầu hoàn tiền nào.
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-3">
          {filtered.map((r) => (
            <RefundCard
              key={`${r.id}-${r.updatedAt}`}
              refund={r}
              onSaved={(u) => setRefunds((prev) => prev.map((x) => (x.id === u.id ? u : x)))}
            />
          ))}
        </div>
      )}
    </div>
  );
};

const RefundCard: React.FC<{ refund: RefundRequest; onSaved: (r: RefundRequest) => void }> = ({
  refund: r,
  onSaved,
}) => {
  const [status, setStatus] = useState<RefundStatus>(r.status);
  const [amount, setAmount] = useState(r.refundAmount != null ? String(r.refundAmount) : String(r.bookingTotal || ''));
  const [note, setNote] = useState(r.adminNote);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);

  const dirty =
    status !== r.status ||
    note !== r.adminNote ||
    (amount.trim() === '' ? null : Number(amount)) !== r.refundAmount;

  const save = async () => {
    setError('');
    const amt = amount.trim() === '' ? null : Number(amount.replace(/\D/g, ''));
    if (status === 'Đã hoàn tiền' && !(amt && amt > 0)) return setError('Nhập số tiền đã hoàn.');
    if (status === 'Từ chối' && note.trim().length < 3) return setError('Nhập lý do từ chối để khách được biết.');
    setBusy(true);
    try {
      onSaved(await updateRefund(r.id, { status, refundAmount: amt, adminNote: note }));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Không lưu được.');
    } finally {
      setBusy(false);
    }
  };

  const field = 'w-full border border-slate-300 rounded px-2.5 py-1.5 text-xs bg-white focus:outline-none focus:border-[#0c4da2]';

  return (
    <div className="bg-white border border-slate-200 rounded-lg p-4 text-xs space-y-3">
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="font-mono font-bold text-[#0c4da2] text-sm">#{r.bookingCode}</div>
          <div className="text-slate-400">Gửi lúc {formatDate(r.createdAt)}</div>
        </div>
        <span className={`px-2 py-0.5 rounded-full border text-[11px] font-bold ${REFUND_STATUS_STYLE[r.status]}`}>
          {r.status}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <div className="text-slate-500">Khách hàng</div>
          <div className="font-semibold text-slate-800">{r.customerName}</div>
          <a href={`tel:${r.customerPhone}`} className="font-tabular text-[#0c4da2]">
            {r.customerPhone}
          </a>
        </div>
        <div>
          <div className="text-slate-500">Hoàn về tài khoản</div>
          <div className="font-semibold text-slate-800">{r.bankName}</div>
          <button
            type="button"
            onClick={() =>
              void navigator.clipboard?.writeText(r.bankAccount).then(() => {
                setCopied(true);
                window.setTimeout(() => setCopied(false), 1500);
              })
            }
            className="inline-flex items-center gap-1 font-tabular text-slate-700 hover:text-[#0c4da2] cursor-pointer"
          >
            {r.bankAccount}
            {copied ? <CheckCircle2 className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3 opacity-60" />}
          </button>
        </div>
      </div>

      <div className="rounded bg-slate-50 border border-slate-200 px-3 py-2">
        <div className="text-slate-500">Lý do · Giá trị đơn {formatVnd(r.bookingTotal)}</div>
        <div className="text-slate-800">{r.reason}</div>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <label className="space-y-1">
          <span className="text-slate-500 font-semibold">Trạng thái</span>
          <select value={status} onChange={(e) => setStatus(e.target.value as RefundStatus)} className={field}>
            {REFUND_STATUSES.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>
        <label className="space-y-1">
          <span className="text-slate-500 font-semibold">Số tiền hoàn (đ)</span>
          <input
            inputMode="numeric"
            value={amount}
            onChange={(e) => setAmount(e.target.value.replace(/\D/g, ''))}
            className={`${field} font-tabular`}
          />
        </label>
      </div>
      <label className="block space-y-1">
        <span className="text-slate-500 font-semibold">Phản hồi cho khách</span>
        <textarea
          rows={2}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="VD: Đã trừ phí hoàn 300.000đ theo điều kiện vé của hãng."
          className={`${field} resize-none`}
        />
      </label>

      {error && <div className="text-red-600 font-semibold">{error}</div>}

      <div className="flex justify-end">
        <button
          type="button"
          disabled={!dirty || busy}
          onClick={() => void save()}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded bg-[#0c4da2] hover:bg-[#0a418a] text-white font-semibold disabled:opacity-50 cursor-pointer"
        >
          {busy && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
          Lưu & thông báo khách
        </button>
      </div>
    </div>
  );
};
