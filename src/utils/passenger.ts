import type { PassengerDetail } from '../types/flight';

export type BaggageOptionId = 'none' | '15' | '20' | '25' | '30' | '40';

export const BAGGAGE_OPTIONS: Array<{ id: BaggageOptionId; label: string }> = [
  { id: 'none', label: 'Chỉ hành lý xách tay (theo tiêu chuẩn hãng)' },
  { id: '15', label: 'Thêm 15kg hành lý ký gửi' },
  { id: '20', label: 'Thêm 20kg hành lý ký gửi' },
  { id: '25', label: 'Thêm 25kg hành lý ký gửi' },
  { id: '30', label: 'Thêm 30kg hành lý ký gửi' },
  { id: '40', label: 'Thêm 40kg hành lý ký gửi' },
];

export function baggageLabel(id?: string): string {
  if (!id) return 'Chưa chọn';
  if (id === 'none') return 'Chỉ xách tay';
  return `${id}kg ký gửi`;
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
  if (p.baggage) parts.push(`Hành lý: ${baggageLabel(p.baggage)}`);
  return parts.join(' - ');
}
