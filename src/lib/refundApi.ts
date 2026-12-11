import { supabase } from './supabase';
import { mapBooking, BookingRow } from './adminApi';
import type { BookingRecord } from '../types/flight';

export type RefundStatus = 'Chờ xử lý' | 'Đang xử lý' | 'Đã hoàn tiền' | 'Từ chối';

export const REFUND_STATUSES: RefundStatus[] = ['Chờ xử lý', 'Đang xử lý', 'Đã hoàn tiền', 'Từ chối'];

export const REFUND_STATUS_STYLE: Record<RefundStatus, string> = {
  'Chờ xử lý': 'bg-amber-50 text-amber-800 border-amber-200',
  'Đang xử lý': 'bg-blue-50 text-[#0c4da2] border-blue-200',
  'Đã hoàn tiền': 'bg-emerald-50 text-emerald-800 border-emerald-200',
  'Từ chối': 'bg-red-50 text-red-700 border-red-200',
};

export interface RefundRequest {
  id: number;
  userId: string;
  bookingCode: string;
  bookingTotal: number;
  reason: string;
  customerName: string;
  customerPhone: string;
  bankAccount: string;
  bankName: string;
  status: RefundStatus;
  refundAmount: number | null;
  adminNote: string;
  createdAt: string;
  updatedAt: string;
}

interface RefundRow {
  id: number;
  user_id: string;
  booking_code: string;
  booking_total: number | string;
  reason: string;
  customer_name: string;
  customer_phone: string;
  bank_account: string;
  bank_name: string;
  status: RefundStatus;
  refund_amount: number | string | null;
  admin_note: string | null;
  created_at: string;
  updated_at: string;
}

function mapRefund(r: RefundRow): RefundRequest {
  return {
    id: r.id,
    userId: r.user_id,
    bookingCode: r.booking_code,
    bookingTotal: Number(r.booking_total) || 0,
    reason: r.reason,
    customerName: r.customer_name,
    customerPhone: r.customer_phone,
    bankAccount: r.bank_account,
    bankName: r.bank_name,
    status: r.status,
    refundAmount: r.refund_amount == null ? null : Number(r.refund_amount),
    adminNote: r.admin_note ?? '',
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}

function friendly(message: string): string {
  if (/refund_requests_open_booking_idx|duplicate key/i.test(message))
    return 'Đơn hàng này đã có yêu cầu hoàn tiền đang được xử lý.';
  if (/refund_requests|schema cache|does not exist/i.test(message))
    return 'Chức năng hoàn tiền chưa được cài đặt trên máy chủ (migration 202612060002).';
  if (/row-level security/i.test(message))
    return 'Tài khoản không được phép gửi yêu cầu (có thể đang bị đóng băng).';
  return message;
}

/* ---------- Customer ---------- */
/** Orders placed while signed in to this account, plus older ones placed with its phone. */
export async function fetchMyBookings(userId: string, phone: string): Promise<BookingRecord[]> {
  const [own, byPhone] = await Promise.all([
    supabase
      .from('bookings')
      .select('*')
      .eq('customer_user_id', userId)
      .order('created_at', { ascending: false })
      .limit(100),
    supabase.rpc('lookup_bookings', { q: phone }),
  ]);
  const rows = [
    ...(Array.isArray(own.data) ? (own.data as BookingRow[]) : []),
    ...(Array.isArray(byPhone.data) ? (byPhone.data as BookingRow[]) : []),
  ];
  const map = new Map<string, BookingRecord>();
  for (const r of rows) map.set(r.booking_code, mapBooking(r));
  return [...map.values()].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

/** Pushes new orders and status changes of the customer's own orders. */
export function subscribeMyBookings(userId: string, onChange: () => void): () => void {
  const channel = supabase
    .channel(`my-bookings-${userId}-${Math.random().toString(36).slice(2)}`)
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'bookings', filter: `customer_user_id=eq.${userId}` },
      () => onChange()
    )
    .subscribe();
  return () => {
    void supabase.removeChannel(channel);
  };
}

export async function fetchMyRefunds(userId: string): Promise<RefundRequest[]> {
  const { data, error } = await supabase
    .from('refund_requests')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });
  if (error) throw new Error(friendly(error.message));
  return ((data ?? []) as RefundRow[]).map(mapRefund);
}

export async function createRefundRequest(
  userId: string,
  bookingCode: string,
  reason: string
): Promise<RefundRequest> {
  const code = bookingCode.trim().toUpperCase();
  if (!/^ABAY\d{6}$/.test(code)) throw new Error('Mã đơn hàng không hợp lệ (dạng ABAY123456).');
  if (reason.trim().length < 5) throw new Error('Vui lòng nêu lý do hoàn tiền (ít nhất 5 ký tự).');
  // Amount, name and bank details are filled in by the database from the booking / profile.
  const { data, error } = await supabase
    .from('refund_requests')
    .insert({
      user_id: userId,
      booking_code: code,
      reason: reason.trim().slice(0, 1000),
      customer_name: '-',
      customer_phone: '-',
      bank_account: '-',
      bank_name: '-',
    })
    .select('*')
    .single();
  if (error || !data) throw new Error(friendly(error?.message ?? 'Không gửi được yêu cầu.'));
  return mapRefund(data as RefundRow);
}

export function subscribeRefunds(
  filter: string | null,
  onChange: (r: RefundRequest) => void
): () => void {
  const channel = supabase
    .channel(`refunds-${filter ?? 'all'}-${Math.random().toString(36).slice(2)}`)
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'refund_requests',
        ...(filter ? { filter: `user_id=eq.${filter}` } : {}),
      },
      (payload) => {
        if (payload.new && (payload.new as RefundRow).id) onChange(mapRefund(payload.new as RefundRow));
      }
    )
    .subscribe();
  return () => {
    void supabase.removeChannel(channel);
  };
}

/* ---------- Admin ---------- */
export async function fetchAllRefunds(): Promise<RefundRequest[]> {
  const { data, error } = await supabase
    .from('refund_requests')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(1000);
  if (error) throw new Error(friendly(error.message));
  return ((data ?? []) as RefundRow[]).map(mapRefund);
}

export async function updateRefund(
  id: number,
  patch: { status: RefundStatus; refundAmount: number | null; adminNote: string }
): Promise<RefundRequest> {
  const { data, error } = await supabase
    .from('refund_requests')
    .update({
      status: patch.status,
      refund_amount: patch.refundAmount,
      admin_note: patch.adminNote.trim() || null,
    })
    .eq('id', id)
    .select('*')
    .single();
  if (error || !data) throw new Error(friendly(error?.message ?? 'Không lưu được.'));
  return mapRefund(data as RefundRow);
}
