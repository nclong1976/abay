import type { Session } from '@supabase/supabase-js';
import { supabase } from './supabase';

/** Phones are mapped to an internal email so Supabase Auth can store the password. */
const PHONE_EMAIL_DOMAIN = 'khachhang.abay365.com';

export interface CustomerProfile {
  userId: string;
  fullName: string;
  phone: string;
  address: string;
  bankAccount: string;
  bankName: string;
}

export interface RegisterInput {
  fullName: string;
  phone: string;
  address: string;
  bankAccount: string;
  bankName: string;
  password: string;
}

export const VN_BANKS = [
  'Vietcombank',
  'VietinBank',
  'BIDV',
  'Agribank',
  'Techcombank',
  'MB Bank',
  'ACB',
  'VPBank',
  'TPBank',
  'Sacombank',
  'HDBank',
  'VIB',
  'SHB',
  'SeABank',
  'OCB',
  'MSB',
  'Eximbank',
  'LPBank',
  'Nam A Bank',
  'Bac A Bank',
  'ABBANK',
  'BaoViet Bank',
  'PVcomBank',
  'Kienlongbank',
  'VietABank',
  'Saigonbank',
  'NCB',
  'Cake by VPBank',
  'Timo',
  'Ngân hàng khác',
];

/** "+84 912 345 678" / "84912345678" / "0912.345.678" → "0912345678" */
export function normalizePhone(raw: string): string {
  let d = raw.replace(/\D/g, '');
  if (d.startsWith('84') && d.length >= 11) d = `0${d.slice(2)}`;
  return d;
}

export function isValidVnPhone(phone: string): boolean {
  return /^0[35789]\d{8}$/.test(phone);
}

function phoneToEmail(phone: string): string {
  return `${phone}@${PHONE_EMAIL_DOMAIN}`;
}

export function isCustomerSession(session: Session | null): boolean {
  return Boolean(session?.user.email?.endsWith(`@${PHONE_EMAIL_DOMAIN}`));
}

interface ProfileRow {
  user_id: string;
  full_name: string;
  phone: string;
  address: string;
  bank_account: string;
  bank_name: string;
}

function mapProfile(r: ProfileRow): CustomerProfile {
  return {
    userId: r.user_id,
    fullName: r.full_name,
    phone: r.phone,
    address: r.address,
    bankAccount: r.bank_account,
    bankName: r.bank_name,
  };
}

export async function fetchCustomerProfile(userId: string): Promise<CustomerProfile | null> {
  const { data, error } = await supabase
    .from('customer_profiles')
    .select('user_id, full_name, phone, address, bank_account, bank_name')
    .eq('user_id', userId)
    .maybeSingle();
  if (error || !data) return null;
  return mapProfile(data as ProfileRow);
}

function translateAuthError(message: string): string {
  const m = message.toLowerCase();
  if (m.includes('invalid login credentials')) return 'Số điện thoại hoặc mật khẩu không đúng.';
  if (m.includes('already registered') || m.includes('already exists') || m.includes('duplicate'))
    return 'Số điện thoại này đã được đăng ký. Vui lòng đăng nhập.';
  if (m.includes('email not confirmed'))
    return 'Tài khoản chưa được kích hoạt. Quản trị viên cần tắt "Confirm email" trong Supabase.';
  if (m.includes('password') && (m.includes('least') || m.includes('weak')))
    return 'Mật khẩu quá yếu, vui lòng dùng ít nhất 6 ký tự.';
  if (m.includes('rate limit') || m.includes('too many'))
    return 'Bạn thao tác quá nhanh, vui lòng thử lại sau ít phút.';
  if (m.includes('database error')) return 'Thông tin đăng ký không hợp lệ, vui lòng kiểm tra lại.';
  if (m.includes('fetch')) return 'Không kết nối được máy chủ, vui lòng kiểm tra mạng.';
  return message;
}

/** Drops an anonymous (chat) session so the new account does not inherit it. */
async function clearAnonymousSession() {
  const { data } = await supabase.auth.getSession();
  if (data.session && !isCustomerSession(data.session)) {
    await supabase.auth.signOut({ scope: 'local' });
  }
}

export async function loginWithPhone(rawPhone: string, password: string): Promise<CustomerProfile> {
  const phone = normalizePhone(rawPhone);
  if (!isValidVnPhone(phone)) throw new Error('Số điện thoại không hợp lệ.');
  if (!password) throw new Error('Vui lòng nhập mật khẩu.');
  await clearAnonymousSession();
  const { data, error } = await supabase.auth.signInWithPassword({
    email: phoneToEmail(phone),
    password,
  });
  if (error || !data.user) throw new Error(translateAuthError(error?.message ?? 'Đăng nhập thất bại.'));
  const profile = await fetchCustomerProfile(data.user.id);
  if (!profile) {
    await supabase.auth.signOut({ scope: 'local' });
    throw new Error('Không tìm thấy hồ sơ khách hàng của tài khoản này.');
  }
  return profile;
}

export function validateRegister(input: RegisterInput): string | null {
  const phone = normalizePhone(input.phone);
  if (input.fullName.trim().length < 2) return 'Vui lòng nhập họ và tên.';
  if (!isValidVnPhone(phone)) return 'Số điện thoại không hợp lệ (10 số, bắt đầu bằng 03/05/07/08/09).';
  if (input.address.trim().length < 5) return 'Vui lòng nhập địa chỉ đầy đủ.';
  if (!/^\d{6,20}$/.test(input.bankAccount.replace(/\s/g, '')))
    return 'Số tài khoản ngân hàng chỉ gồm 6–20 chữ số.';
  if (!input.bankName.trim()) return 'Vui lòng chọn ngân hàng.';
  if (input.password.length < 6) return 'Mật khẩu phải có ít nhất 6 ký tự.';
  return null;
}

export async function registerCustomer(input: RegisterInput): Promise<CustomerProfile> {
  const invalid = validateRegister(input);
  if (invalid) throw new Error(invalid);
  const phone = normalizePhone(input.phone);

  const { data: taken } = await supabase.rpc('is_phone_registered', { p_phone: phone });
  if (taken === true) throw new Error('Số điện thoại này đã được đăng ký. Vui lòng đăng nhập.');

  await clearAnonymousSession();
  const { data, error } = await supabase.auth.signUp({
    email: phoneToEmail(phone),
    password: input.password,
    options: {
      data: {
        full_name: input.fullName.trim().slice(0, 80),
        phone,
        address: input.address.trim().slice(0, 200),
        bank_account: input.bankAccount.replace(/\s/g, ''),
        bank_name: input.bankName.trim(),
      },
    },
  });
  if (error) throw new Error(translateAuthError(error.message));
  // Supabase returns a fake user with no identities when the email already exists.
  if (data.user && data.user.identities && data.user.identities.length === 0) {
    throw new Error('Số điện thoại này đã được đăng ký. Vui lòng đăng nhập.');
  }
  if (!data.session) {
    // "Confirm email" is still on in Supabase; try signing in directly.
    return loginWithPhone(phone, input.password);
  }
  const profile = await fetchCustomerProfile(data.session.user.id);
  if (!profile) throw new Error('Đăng ký thành công nhưng chưa tải được hồ sơ, vui lòng đăng nhập lại.');
  return profile;
}

export async function logoutCustomer(): Promise<void> {
  await supabase.auth.signOut({ scope: 'local' });
}

/* ---------- Admin ---------- */
export interface AdminCustomer extends CustomerProfile {
  createdAt: string;
}

const ADMIN_COLUMNS = 'user_id, full_name, phone, address, bank_account, bank_name, created_at';

function mapAdminCustomer(r: ProfileRow & { created_at: string }): AdminCustomer {
  return { ...mapProfile(r), createdAt: r.created_at };
}

/** Every registered customer (admins only, enforced by RLS). */
export async function fetchAllCustomers(): Promise<AdminCustomer[]> {
  const { data, error } = await supabase
    .from('customer_profiles')
    .select(ADMIN_COLUMNS)
    .order('created_at', { ascending: false })
    .limit(2000);
  if (error) {
    if (error.code === '42P01' || error.message.includes('customer_profiles'))
      throw new Error('Chưa có bảng customer_profiles: hãy chạy migration 202612060001_customer_accounts.sql.');
    throw new Error(error.message);
  }
  return ((data ?? []) as Array<ProfileRow & { created_at: string }>).map(mapAdminCustomer);
}

export async function updateCustomerProfile(
  userId: string,
  patch: Pick<CustomerProfile, 'fullName' | 'address' | 'bankAccount' | 'bankName'>
): Promise<AdminCustomer> {
  const fullName = patch.fullName.trim();
  const address = patch.address.trim();
  const bankAccount = patch.bankAccount.replace(/\s/g, '');
  if (fullName.length < 2) throw new Error('Vui lòng nhập họ và tên.');
  if (address.length < 5) throw new Error('Vui lòng nhập địa chỉ đầy đủ.');
  if (!/^\d{6,20}$/.test(bankAccount)) throw new Error('Số tài khoản chỉ gồm 6–20 chữ số.');
  if (!patch.bankName.trim()) throw new Error('Vui lòng chọn ngân hàng.');
  const { data, error } = await supabase
    .from('customer_profiles')
    .update({ full_name: fullName, address, bank_account: bankAccount, bank_name: patch.bankName.trim() })
    .eq('user_id', userId)
    .select(ADMIN_COLUMNS)
    .single();
  if (error || !data) throw new Error(error?.message ?? 'Không lưu được thay đổi.');
  return mapAdminCustomer(data as ProfileRow & { created_at: string });
}
