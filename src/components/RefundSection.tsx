import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BadgeCheck,
  Banknote,
  ClipboardCheck,
  FileText,
  Landmark,
  Loader2,
  RefreshCw,
  Send,
  Undo2,
} from 'lucide-react';
import { formatVnd } from '../data/abayData';
import type { CustomerProfile } from '../lib/customerAuth';
import {
  REFUND_STATUS_STYLE,
  RefundRequest,
  createRefundRequest,
  fetchMyBookings,
  fetchMyRefunds,
  subscribeRefunds,
} from '../lib/refundApi';
import type { BookingRecord } from '../types/flight';
import { statusInfo } from '../utils/bookingStatus';

interface RefundSectionProps {
  customer: CustomerProfile;
  hotline: string;
  /** Bookings made in this browser, shown even before the server lookup returns. */
  localBookings: BookingRecord[];
}

const REASONS = [
  'Thay đổi kế hoạch, không thể bay',
  'Chuyến bay bị hãng huỷ / đổi lịch',
  'Đặt nhầm thông tin hành khách / chuyến bay',
  'Thanh toán trùng / chuyển khoản thừa',
  'Lý do khác',
];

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

function maskAccount(acc: string): string {
  return acc.length <= 4 ? acc : `${'•'.repeat(Math.min(6, acc.length - 4))}${acc.slice(-4)}`;
}

export const RefundSection: React.FC<RefundSectionProps> = ({ customer, hotline, localBookings }) => {
  const [serverBookings, setServerBookings] = useState<BookingRecord[]>([]);
  const [refunds, setRefunds] = useState<RefundRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [bookingCode, setBookingCode] = useState('');
  const [reasonType, setReasonType] = useState(REASONS[0]);
  const [detail, setDetail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    const [b, r] = await Promise.allSettled([
      fetchMyBookings(customer.phone),
      fetchMyRefunds(customer.userId),
    ]);
    if (b.status === 'fulfilled') setServerBookings(b.value);
    if (r.status === 'fulfilled') setRefunds(r.value);
    else setLoadError(r.reason instanceof Error ? r.reason.message : 'Không tải được yêu cầu hoàn tiền.');
    setLoading(false);
  }, [customer.phone, customer.userId]);

  useEffect(() => {
    void load();
    return subscribeRefunds(customer.userId, (r) =>
      setRefunds((prev) => {
        const i = prev.findIndex((x) => x.id === r.id);
        if (i === -1) return [r, ...prev];
        const next = [...prev];
        next[i] = r;
        return next;
      })
    );
  }, [customer.userId, load]);

  const bookings = useMemo(() => {
    const map = new Map<string, BookingRecord>();
    for (const b of [...localBookings, ...serverBookings]) map.set(b.bookingCode, { ...map.get(b.bookingCode), ...b });
    return [...map.values()].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [localBookings, serverBookings]);

  const openCodes = useMemo(
    () => new Set(refunds.filter((r) => r.status === 'Chờ xử lý' || r.status === 'Đang xử lý').map((r) => r.bookingCode)),
    [refunds]
  );

  const selectedBooking = bookings.find((b) => b.bookingCode === bookingCode.trim().toUpperCase());

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    const code = bookingCode.trim().toUpperCase();
    if (!code) return setError('Vui lòng chọn hoặc nhập mã đơn hàng cần hoàn tiền.');
    if (openCodes.has(code)) return setError('Đơn hàng này đã có yêu cầu hoàn tiền đang được xử lý.');
    if (reasonType === 'Lý do khác' && detail.trim().length < 5)
      return setError('Vui lòng mô tả lý do hoàn tiền.');
    const reason = detail.trim() ? `${reasonType}. ${detail.trim()}` : reasonType;
    setSubmitting(true);
    try {
      const created = await createRefundRequest(customer.userId, code, reason);
      setRefunds((prev) => [created, ...prev.filter((r) => r.id !== created.id)]);
      setSuccess(`Đã gửi yêu cầu hoàn tiền cho đơn #${created.bookingCode}. ABAY sẽ xử lý trong 1–3 ngày làm việc.`);
      setBookingCode('');
      setDetail('');
      setReasonType(REASONS[0]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không gửi được yêu cầu.');
    } finally {
      setSubmitting(false);
    }
  };

  const field =
    'w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm bg-white focus:outline-none focus:border-[#0c4da2] focus:ring-2 focus:ring-[#0c4da2]/15';

  return (
    <section id="refund-section" className="max-w-[1040px] mx-auto px-4 py-6 bg-white border-t border-slate-200">
      <div className="flex flex-wrap items-end justify-between gap-2 border-b-2 border-[#0c4da2]/20 pb-2.5 mb-5">
        <div>
          <h3 className="text-lg sm:text-xl font-bold text-[#0c4da2] flex items-center gap-2">
            <Undo2 className="w-5 h-5" /> Hoàn tiền vé máy bay
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Gửi yêu cầu hoàn tiền trực tuyến, tiền được chuyển về tài khoản ngân hàng đã đăng ký.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void load()}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0c4da2] hover:text-[#e84e0f] cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} /> Làm mới
        </button>
      </div>

      {/* Steps */}
      <ol className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-6">
        {[
          { icon: <FileText className="w-5 h-5" />, title: 'Gửi yêu cầu', text: 'Chọn đơn hàng và lý do hoàn tiền' },
          { icon: <ClipboardCheck className="w-5 h-5" />, title: 'ABAY kiểm tra', text: 'Đối chiếu điều kiện vé với hãng bay' },
          { icon: <BadgeCheck className="w-5 h-5" />, title: 'Xác nhận số tiền', text: 'Thông báo số tiền hoàn sau phí (nếu có)' },
          { icon: <Banknote className="w-5 h-5" />, title: 'Nhận tiền', text: 'Chuyển khoản về tài khoản của bạn' },
        ].map((s, i) => (
          <li key={s.title} className="relative rounded-lg border border-slate-200 bg-[#fcfdff] p-3">
            <span className="absolute top-2 right-3 text-2xl font-extrabold text-slate-100 font-tabular">{i + 1}</span>
            <span className="grid place-items-center w-9 h-9 rounded-full bg-[#0c4da2]/10 text-[#0c4da2]">{s.icon}</span>
            <div className="mt-2 text-sm font-bold text-slate-800">{s.title}</div>
            <div className="text-xs text-slate-500">{s.text}</div>
          </li>
        ))}
      </ol>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Form */}
        <form onSubmit={handleSubmit} className="border border-slate-200 rounded-lg p-5 space-y-4" noValidate>
          <h4 className="font-bold text-slate-800">Tạo yêu cầu hoàn tiền</h4>

          <label className="block space-y-1">
            <span className="text-xs font-semibold text-slate-700">
              Đơn hàng cần hoàn tiền <span className="text-[#e84e0f]">*</span>
            </span>
            {bookings.length > 0 ? (
              <select value={bookingCode} onChange={(e) => setBookingCode(e.target.value)} className={`${field} cursor-pointer`}>
                <option value="">— Chọn đơn hàng của bạn —</option>
                {bookings.map((b) => (
                  <option key={b.bookingCode} value={b.bookingCode} disabled={openCodes.has(b.bookingCode)}>
                    #{b.bookingCode} · {b.search?.fromCode}→{b.search?.toCode} · {formatVnd(b.totalAmount)}
                    {openCodes.has(b.bookingCode) ? ' (đang hoàn tiền)' : ''}
                  </option>
                ))}
              </select>
            ) : (
              <input
                type="text"
                value={bookingCode}
                onChange={(e) => setBookingCode(e.target.value.toUpperCase())}
                placeholder="Nhập mã đơn, VD: ABAY123456"
                className={`${field} font-mono`}
              />
            )}
            <span className="block text-[11px] text-slate-400">
              Chỉ các đơn đặt bằng số điện thoại {customer.phone} mới được hoàn tiền về tài khoản này.
            </span>
          </label>

          {selectedBooking && (
            <div className="rounded-lg bg-slate-50 border border-slate-200 px-3 py-2.5 text-xs grid grid-cols-2 gap-y-1">
              <span className="text-slate-500">Hành trình</span>
              <span className="text-right font-semibold">
                {selectedBooking.search?.fromCity} → {selectedBooking.search?.toCity}
              </span>
              <span className="text-slate-500">Ngày đặt</span>
              <span className="text-right">{formatDate(selectedBooking.createdAt)}</span>
              <span className="text-slate-500">Trạng thái</span>
              <span className="text-right">{statusInfo(selectedBooking.status).label}</span>
              <span className="text-slate-500">Tổng tiền đơn</span>
              <span className="text-right font-bold text-[#e84e0f] font-tabular">{formatVnd(selectedBooking.totalAmount)}</span>
            </div>
          )}

          <label className="block space-y-1">
            <span className="text-xs font-semibold text-slate-700">
              Lý do hoàn tiền <span className="text-[#e84e0f]">*</span>
            </span>
            <select value={reasonType} onChange={(e) => setReasonType(e.target.value)} className={`${field} cursor-pointer`}>
              {REASONS.map((r) => (
                <option key={r}>{r}</option>
              ))}
            </select>
          </label>

          <label className="block space-y-1">
            <span className="text-xs font-semibold text-slate-700">Mô tả thêm</span>
            <textarea
              value={detail}
              onChange={(e) => setDetail(e.target.value)}
              rows={3}
              maxLength={800}
              placeholder="Thông tin giúp ABAY xử lý nhanh hơn (không bắt buộc)"
              className={`${field} resize-none`}
            />
          </label>

          <div className="rounded-lg border border-dashed border-[#0c4da2]/40 bg-blue-50/40 px-3 py-2.5 flex items-center gap-3 text-xs">
            <Landmark className="w-5 h-5 text-[#0c4da2] shrink-0" />
            <div>
              <div className="text-slate-500">Tiền hoàn về tài khoản</div>
              <div className="font-semibold text-slate-800">
                {customer.bankName} · <span className="font-tabular">{maskAccount(customer.bankAccount)}</span> ·{' '}
                {customer.fullName}
              </div>
            </div>
          </div>

          {error && (
            <div role="alert" className="text-xs font-semibold text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
              {error}
            </div>
          )}
          {success && (
            <div className="text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2">
              {success}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-gradient-to-b from-[#f26a2e] to-[#e84e0f] text-white font-bold py-2.5 text-sm disabled:opacity-60 cursor-pointer"
          >
            {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
            Gửi yêu cầu hoàn tiền
          </button>
        </form>

        {/* My requests + policy */}
        <div className="space-y-4">
          <div className="border border-slate-200 rounded-lg p-5">
            <h4 className="font-bold text-slate-800 mb-3">Yêu cầu hoàn tiền của tôi ({refunds.length})</h4>
            {loadError ? (
              <p className="text-xs text-red-600">{loadError}</p>
            ) : loading && refunds.length === 0 ? (
              <div className="py-6 grid place-items-center text-[#0c4da2]">
                <Loader2 className="w-5 h-5 animate-spin" />
              </div>
            ) : refunds.length === 0 ? (
              <p className="text-xs text-slate-500">Bạn chưa có yêu cầu hoàn tiền nào.</p>
            ) : (
              <ul className="space-y-2.5 max-h-[360px] overflow-y-auto pr-1">
                {refunds.map((r) => (
                  <li key={r.id} className="rounded-lg border border-slate-200 p-3 text-xs space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono font-bold text-[#0c4da2]">#{r.bookingCode}</span>
                      <span className={`px-2 py-0.5 rounded-full border text-[11px] font-bold ${REFUND_STATUS_STYLE[r.status]}`}>
                        {r.status}
                      </span>
                    </div>
                    <div className="text-slate-600">{r.reason}</div>
                    <div className="flex flex-wrap justify-between gap-x-3 text-slate-500">
                      <span>Gửi lúc {formatDate(r.createdAt)}</span>
                      <span>
                        Giá trị đơn: <strong className="font-tabular text-slate-700">{formatVnd(r.bookingTotal)}</strong>
                      </span>
                    </div>
                    {r.refundAmount != null && (
                      <div className="text-emerald-700 font-semibold">
                        Số tiền hoàn: <span className="font-tabular">{formatVnd(r.refundAmount)}</span>
                      </div>
                    )}
                    {r.adminNote && (
                      <div className="rounded bg-slate-50 border border-slate-200 px-2 py-1.5 text-slate-600">
                        <strong>ABAY phản hồi:</strong> {r.adminNote}
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="border border-slate-200 rounded-lg p-5 bg-[#fffaf6] text-xs text-slate-600 space-y-1.5">
            <h4 className="font-bold text-slate-800 text-sm mb-1">Lưu ý về hoàn tiền</h4>
            <p>• Số tiền hoàn phụ thuộc điều kiện hạng vé của từng hãng; phí hoàn (nếu có) sẽ được thông báo trước.</p>
            <p>• Đơn chưa thanh toán không phát sinh tiền hoàn; ABAY sẽ huỷ đơn theo yêu cầu.</p>
            <p>• Thời gian xử lý 1–3 ngày làm việc, tiền về tài khoản trong 1–7 ngày tuỳ hãng bay.</p>
            <p>
              • Cần hỗ trợ gấp, vui lòng gọi{' '}
              <a href={`tel:${hotline.replace(/\s+/g, '')}`} className="font-bold text-[#e84e0f]">
                {hotline}
              </a>
              .
            </p>
          </div>
        </div>
      </div>
    </section>
  );
};
