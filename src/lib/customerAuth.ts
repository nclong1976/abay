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
  isFrozen: boolean;
  frozenReason: string;
  /** When the account was registered (ISO). */
  createdAt?: string;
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
  is_frozen?: boolean | null;
  frozen_reason?: string | null;
  created_at?: string;
}

function mapProfile(r: ProfileRow): CustomerProfile {
  return {
    userId: r.user_id,
    fullName: r.full_name,
    phone: r.phone,
    address: r.address,
    bankAccount: r.bank_account,
    bankName: r.bank_name,
    isFrozen: Boolean(r.is_frozen),
    frozenReason: r.frozen_reason ?? '',
    createdAt: r.created_at,
  };
}

export const FROZEN_MESSAGE =
  'Tài khoản của Quý khách đang bị đóng băng. Vui lòng liên hệ tổng đài ABAY để được hỗ trợ.';

export async function fetchCustomerProfile(userId: string): Promise<CustomerProfile | null> {
  const { data, error } = await supabase
    .from('customer_profiles')
    .select('*')
    .eq('user_id', userId)
    .maybeSingle();
  if (error || !data) return null;
  return mapProfile(data as ProfileRow);
}

function translateAuthError(message: string): string {
  const m = message.toLowerCase();
  if (m.includes('banned')) return FROZEN_MESSAGE;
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
  if (!m.trim() || m === '{}' || m.includes('unexpected') || m.includes('internal server'))
    return 'Hệ thống đăng nhập đang gặp sự cố, vui lòng thử lại sau hoặc gọi tổng đài ABAY.';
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
  if (profile.isFrozen) {
    await supabase.auth.signOut({ scope: 'local' });
    throw new Error(FROZEN_MESSAGE);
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
  frozenAt: string;
}

type AdminRow = ProfileRow & { created_at: string; frozen_at?: string | null };

function mapAdminCustomer(r: AdminRow): AdminCustomer {
  return { ...mapProfile(r), createdAt: r.created_at, frozenAt: r.frozen_at ?? '' };
}

function needsMigration(message: string, what: string): Error {
  if (/function .* does not exist|could not find the function|schema cache|does not exist/i.test(message))
    return new Error(`Chưa cài đặt ${what}: hãy chạy migration 202612060002_customer_admin_refunds.sql trên Supabase.`);
  return new Error(message);
}

/** Every registered customer (admins only, enforced by RLS). */
export async function fetchAllCustomers(): Promise<AdminCustomer[]> {
  const { data, error } = await supabase
    .from('customer_profiles')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(2000);
  if (error) {
    if (error.code === '42P01' || error.message.includes('customer_profiles'))
      throw new Error('Chưa có bảng customer_profiles: hãy chạy migration 202612060001_customer_accounts.sql.');
    throw new Error(error.message);
  }
  return ((data ?? []) as AdminRow[]).map(mapAdminCustomer);
}

export interface CustomerEdit {
  fullName: string;
  phone: string;
  address: string;
  bankAccount: string;
  bankName: string;
}

export function validateCustomerEdit(e: CustomerEdit): string | null {
  if (e.fullName.trim().length < 2) return 'Vui lòng nhập họ và tên.';
  if (!isValidVnPhone(normalizePhone(e.phone))) return 'Số điện thoại không hợp lệ.';
  if (e.address.trim().length < 5) return 'Vui lòng nhập địa chỉ đầy đủ.';
  if (!/^\d{6,20}$/.test(e.bankAccount.replace(/\s/g, ''))) return 'Số tài khoản chỉ gồm 6–20 chữ số.';
  if (!e.bankName.trim()) return 'Vui lòng chọn ngân hàng.';
  return null;
}

/** Admin edits every field, phone (= login) included. */
export async function adminUpdateCustomer(userId: string, edit: CustomerEdit): Promise<AdminCustomer> {
  const invalid = validateCustomerEdit(edit);
  if (invalid) throw new Error(invalid);
  const { data, error } = await supabase.rpc('admin_update_customer', {
    p_user_id: userId,
    p_full_name: edit.fullName.trim(),
    p_phone: normalizePhone(edit.phone),
    p_address: edit.address.trim(),
    p_bank_account: edit.bankAccount.replace(/\s/g, ''),
    p_bank_name: edit.bankName.trim(),
  });
  if (error || !data) throw needsMigration(error?.message ?? 'Không lưu được thay đổi.', 'chức năng sửa khách hàng');
  return mapAdminCustomer(data as AdminRow);
}

export async function adminSetCustomerPassword(userId: string, password: string): Promise<void> {
  if (password.length < 6) throw new Error('Mật khẩu phải có ít nhất 6 ký tự.');
  const { error } = await supabase.rpc('admin_set_customer_password', {
    p_user_id: userId,
    p_password: password,
  });
  if (error) throw needsMigration(error.message, 'chức năng đặt lại mật khẩu');
}

export async function adminSetCustomerFrozen(
  userId: string,
  frozen: boolean,
  reason = ''
): Promise<AdminCustomer> {
  const { data, error } = await supabase.rpc('admin_set_customer_frozen', {
    p_user_id: userId,
    p_frozen: frozen,
    p_reason: reason.trim() || null,
  });
  if (error || !data) throw needsMigration(error?.message ?? 'Không cập nhật được tài khoản.', 'chức năng đóng băng');
  return mapAdminCustomer(data as AdminRow);
}

/** Calls onChange whenever the signed-in customer's own profile row changes. */
export function subscribeOwnProfile(userId: string, onChange: (p: CustomerProfile) => void): () => void {
  const channel = supabase
    .channel(`customer-profile-${userId}`)
    .on(
      'postgres_changes',
      { event: 'UPDATE', schema: 'public', table: 'customer_profiles', filter: `user_id=eq.${userId}` },
      (payload) => onChange(mapProfile(payload.new as ProfileRow))
    )
    .subscribe();
  return () => {
    void supabase.removeChannel(channel);
  };
}

/* ---------- Customer: own profile ---------- */
export type OwnProfileEdit = Pick<CustomerProfile, 'fullName' | 'address' | 'bankAccount' | 'bankName'>;

/** The customer edits their own details. The phone (login) can only be changed by ABAY. */
export async function updateOwnProfile(userId: string, edit: OwnProfileEdit): Promise<CustomerProfile> {
  const fullName = edit.fullName.trim();
  const address = edit.address.trim();
  const bankAccount = edit.bankAccount.replace(/\s/g, '');
  const bankName = edit.bankName.trim();
  if (fullName.length < 2) throw new Error('Vui lòng nhập họ và tên.');
  if (address.length < 5) throw new Error('Vui lòng nhập địa chỉ đầy đủ.');
  if (!/^\d{6,20}$/.test(bankAccount)) throw new Error('Số tài khoản chỉ gồm 6–20 chữ số.');
  if (!bankName) throw new Error('Vui lòng chọn ngân hàng.');
  const { data, error } = await supabase
    .from('customer_profiles')
    .update({ full_name: fullName.slice(0, 80), address: address.slice(0, 200), bank_account: bankAccount, bank_name: bankName })
    .eq('user_id', userId)
    .select('*')
    .single();
  if (error || !data) throw new Error(error?.message ?? 'Không lưu được thông tin, vui lòng thử lại.');
  return mapProfile(data as ProfileRow);
}

/** Changes the password after checking the current one. */
export async function changeOwnPassword(phone: string, current: string, next: string): Promise<void> {
  if (!current) throw new Error('Vui lòng nhập mật khẩu hiện tại.');
  if (next.length < 6) throw new Error('Mật khẩu mới phải có ít nhất 6 ký tự.');
  if (next === current) throw new Error('Mật khẩu mới phải khác mật khẩu hiện tại.');
  const check = await supabase.auth.signInWithPassword({ email: phoneToEmail(phone), password: current });
  if (check.error) {
    throw new Error(
      check.error.message.toLowerCase().includes('invalid login credentials')
        ? 'Mật khẩu hiện tại không đúng.'
        : translateAuthError(check.error.message)
    );
  }
  const { error } = await supabase.auth.updateUser({ password: next });
  if (error) throw new Error(translateAuthError(error.message));
}
