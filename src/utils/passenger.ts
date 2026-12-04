import type { PassengerDetail } from '../types/flight';

/** Human label for a stored baggage id ('none', '20kg', '1pc', or legacy '20'). */
export function baggageLabel(id?: string): string {
  if (!id) return 'Chưa chọn';
  if (id === 'none') return 'Không mua thêm';
  const pieces = /^(\d+)pc$/.exec(id);
  if (pieces) return `${pieces[1]} kiện 23kg ký gửi`;
  const kg = /^(\d+)(?:kg)?$/.exec(id);
  if (kg) return `${kg[1]}kg ký gửi`;
  return id;
}

/** Label plus fee, e.g. "20kg ký gửi (216.000 đ)". */
export function baggageWithFee(id?: string, fee?: number): string {
  const label = baggageLabel(id);
  if (!id || id === 'none') return label;
  return fee && fee > 0 ? `${label} (${fee.toLocaleString('vi-VN')} đ)` : `${label} (ABAY báo giá)`;
}

/** "2015-03-09" → "09/03/2015" */
export function formatDob(iso?: string): string {
  if (!iso) return '';
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  return m ? `${m[3]}/${m[2]}/${m[1]}` : iso;
}

/** Whole years between `dobIso` and `onIso` (both YYYY-MM-DD). */
function ageOn(dobIso: string, onIso: string): number {
  const [by, bm, bd] = dobIso.split('-').map(Number);
  const [y, m, d] = onIso.split('-').map(Number);
  let age = y - by;
  if (m < bm || (m === bm && d < bd)) age--;
  return age;
}

/**
 * Checks a passenger's date of birth against the passenger type, using age on the
 * departure date: adults 12+, children 2–11, infants under 2.
 * Returns an error message, or '' when valid.
 */
export function validateDob(
  dobIso: string,
  type: PassengerDetail['type'],
  departIso: string,
  label: string
): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dobIso)) return `Vui lòng nhập ngày sinh cho ${label}.`;
  const today = new Date().toISOString().slice(0, 10);
  if (dobIso > today) return `Ngày sinh của ${label} không được sau ngày hôm nay.`;
  if (dobIso < '1900-01-01') return `Ngày sinh của ${label} không hợp lệ.`;
  const ref = /^\d{4}-\d{2}-\d{2}$/.test(departIso) ? departIso : today;
  const age = ageOn(dobIso, ref);
  if (type === 'Người lớn' && age < 12)
    return `${label} là Người lớn nên phải từ 12 tuổi trở lên vào ngày bay.`;
  if (type === 'Trẻ em' && (age < 2 || age >= 12))
    return `${label} là Trẻ em nên phải từ 2 đến dưới 12 tuổi vào ngày bay.`;
  if (type === 'Em bé' && age >= 2)
    return `${label} là Em bé nên phải dưới 2 tuổi vào ngày bay.`;
  return '';
}

/** One-line summary used in chat messages and lists. */
export function describePassenger(p: PassengerDetail): string {
  const parts = [`${p.fullName} (${p.type})`];
  if (p.dateOfBirth) parts.push(`NS: ${formatDob(p.dateOfBirth)}`);
  if (p.baggage) parts.push(`Hành lý${p.baggageReturn ? ' đi' : ''}: ${baggageWithFee(p.baggage, p.baggageFee)}`);
  if (p.baggageReturn) parts.push(`Hành lý về: ${baggageWithFee(p.baggageReturn, p.baggageReturnFee)}`);
  return parts.join(' - ');
}
