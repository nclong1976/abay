import type { BookingRecord } from '../types/flight';

export type BookingStatus = BookingRecord['status'];

/** Values stored in the database never change; only the wording shown to people does. */
export const BOOKING_STATUS_INFO: Record<
  BookingStatus,
  { label: string; adminLabel: string; customerNote: string; badge: string }
> = {
  'Chờ thanh toán': {
    label: 'Chờ thanh toán',
    adminLabel: 'Chờ thanh toán',
    customerNote:
      'ABAY đang chờ nhận chuyển khoản. Sau khi chuyển, Quý khách vui lòng gửi ảnh hoá đơn vào khung chat để được kiểm duyệt.',
    badge: 'bg-amber-50 text-amber-800 border-amber-200',
  },
  'Đã xác nhận': {
    label: 'Đã thanh toán thành công',
    adminLabel: 'Đã thanh toán (đã duyệt)',
    customerNote:
      'ABAY đã xác nhận thanh toán của Quý khách. Vé điện tử đang được xuất và sẽ gửi tới Quý khách trong thời gian sớm nhất.',
    badge: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  },
  'Đã xuất vé': {
    label: 'Đã xuất vé',
    adminLabel: 'Đã xuất vé',
    customerNote:
      'Vé điện tử đã được xuất. Quý khách vui lòng kiểm tra email / tin nhắn từ ABAY và có mặt tại sân bay trước giờ khởi hành.',
    badge: 'bg-blue-50 text-[#0c4da2] border-blue-200',
  },
  'Đã hủy': {
    label: 'Đã huỷ',
    adminLabel: 'Đã huỷ',
    customerNote: 'Đơn hàng đã được huỷ. Nếu cần hỗ trợ, Quý khách vui lòng liên hệ hotline ABAY.',
    badge: 'bg-red-50 text-red-700 border-red-200',
  },
};

export const BOOKING_STATUSES = Object.keys(BOOKING_STATUS_INFO) as BookingStatus[];

/** Progress steps shown to customers (a cancelled order shows its own state instead). */
export const BOOKING_STEPS: Array<{ status: BookingStatus; label: string }> = [
  { status: 'Chờ thanh toán', label: 'Đặt chỗ' },
  { status: 'Đã xác nhận', label: 'Đã thanh toán' },
  { status: 'Đã xuất vé', label: 'Đã xuất vé' },
];

export function statusInfo(status: string) {
  return BOOKING_STATUS_INFO[status as BookingStatus] ?? BOOKING_STATUS_INFO['Chờ thanh toán'];
}
