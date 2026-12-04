import { supabase } from './supabase';
import { DEFAULT_SITE_CONFIG } from '../data/abayData';
import type {
  BookingRecord,
  ChatMessage,
  ChatThread,
  SiteConfig,
} from '../types/flight';

/* ---------- Row types (Supabase tables) ---------- */
export interface BookingRow {
  booking_code: string;
  status: string;
  contact_name: string;
  contact_phone: string;
  contact_email: string | null;
  payload: Record<string, unknown> | null;
  created_at: string;
}

export interface ThreadRow {
  session_id: string;
  customer_name: string | null;
  customer_phone: string | null;
  status: string;
  unread_by_admin: number;
  last_activity_at: string;
  created_at: string;
  owner_user_id?: string | null;
}

export interface MessageRow {
  id: string;
  session_id: string;
  sender: 'customer' | 'admin';
  sender_name: string;
  text: string | null;
  image_url: string | null;
  created_at: string;
  owner_user_id?: string | null;
}

/* ---------- Mappers ---------- */
export function mapBooking(row: BookingRow): BookingRecord {
  const payload = (row.payload ?? {}) as Partial<BookingRecord>;
  return {
    ...(payload as BookingRecord),
    bookingCode: row.booking_code,
    status: row.status as BookingRecord['status'],
    contactName: row.contact_name,
    contactPhone: row.contact_phone,
    contactEmail: row.contact_email ?? '',
    createdAt: row.created_at,
    passengers: payload.passengers ?? [],
    totalAmount: payload.totalAmount ?? 0,
  };
}

export function mapMessage(row: MessageRow): ChatMessage {
  return {
    id: row.id,
    sessionId: row.session_id,
    sender: row.sender,
    senderName: row.sender_name,
    text: row.text ?? '',
    imageDataUrl: row.image_url ?? undefined,
    timestamp: row.created_at,
  };
}

export function mapThread(row: ThreadRow, messages: ChatMessage[] = []): ChatThread {
  return {
    sessionId: row.session_id,
    customerName: row.customer_name ?? 'Khách hàng',
    customerPhone: row.customer_phone ?? '',
    status: row.status === 'resolved' ? 'resolved' : 'open',
    unreadByAdmin: row.unread_by_admin ?? 0,
    createdAt: row.created_at,
    lastActivityAt: row.last_activity_at,
    messages,
  };
}

export function mergeSiteConfig(value: unknown): SiteConfig {
  const v = (value ?? {}) as Partial<SiteConfig>;
  return {
    ...DEFAULT_SITE_CONFIG,
    ...v,
    bankAccounts:
      Array.isArray(v.bankAccounts) && v.bankAccounts.length > 0
        ? v.bankAccounts
        : DEFAULT_SITE_CONFIG.bankAccounts,
    latestCheapTickets: Array.isArray(v.latestCheapTickets)
      ? v.latestCheapTickets
      : DEFAULT_SITE_CONFIG.latestCheapTickets,
    promoBanners: Array.isArray(v.promoBanners)
      ? v.promoBanners
      : DEFAULT_SITE_CONFIG.promoBanners,
  };
}

/* ---------- Auth ---------- */
export async function checkIsAdmin(): Promise<boolean> {
  const { data, error } = await supabase.rpc('is_admin');
  if (error) throw error;
  return data === true;
}

export async function adminSignIn(email: string, password: string): Promise<void> {
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    if (/invalid login credentials/i.test(error.message)) {
      throw new Error('Email hoặc mật khẩu không đúng.');
    }
    if (/email not confirmed/i.test(error.message)) {
      throw new Error('Email chưa được xác nhận trong Supabase (Authentication → Users).');
    }
    throw new Error(error.message);
  }
  let ok = false;
  try {
    ok = await checkIsAdmin();
  } catch (err) {
    await supabase.auth.signOut();
    const msg = err instanceof Error ? err.message : String(err);
    throw new Error(
      `Không kiểm tra được quyền quản trị (${msg}). Hãy chạy các file SQL trong thư mục supabase/migrations.`
    );
  }
  if (!ok) {
    await supabase.auth.signOut();
    throw new Error(
      'Tài khoản này chưa được cấp quyền quản trị. Hãy thêm email vào bảng public.admin_users (xem SUPABASE_SETUP.md).'
    );
  }
}

export async function getCurrentAdminEmail(): Promise<string | null> {
  const { data } = await supabase.auth.getUser();
  return data.user?.email ?? null;
}

/** Changes the signed-in admin's own password after re-checking the current one. */
export async function changeOwnPassword(currentPassword: string, newPassword: string): Promise<void> {
  const { data } = await supabase.auth.getUser();
  const email = data.user?.email;
  if (!email) throw new Error('Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại.');

  const check = await supabase.auth.signInWithPassword({ email, password: currentPassword });
  if (check.error) {
    if (/invalid login credentials/i.test(check.error.message)) {
      throw new Error('Mật khẩu hiện tại không đúng.');
    }
    throw new Error(check.error.message);
  }

  const { error } = await supabase.auth.updateUser({ password: newPassword });
  if (error) {
    const code = (error as { code?: string }).code ?? '';
    if (code === 'same_password' || /different from the old/i.test(error.message)) {
      throw new Error('Mật khẩu mới phải khác mật khẩu hiện tại.');
    }
    if (code === 'weak_password' || /weak|at least/i.test(error.message)) {
      throw new Error('Mật khẩu mới chưa đủ mạnh theo yêu cầu của Supabase, hãy dùng mật khẩu dài hơn.');
    }
    if (code === 'reauthentication_needed' || /reauthenticat/i.test(error.message)) {
      throw new Error(
        'Supabase đang bật "Secure password change" nên cần xác thực lại qua email. Hãy tắt tuỳ chọn này trong Authentication → Providers → Email, hoặc đổi mật khẩu qua email.'
      );
    }
    throw new Error(error.message);
  }
}

export async function adminSignOut(): Promise<void> {
  await supabase.auth.signOut();
}

/* ---------- Dashboard ---------- */
export async function loadDashboard(): Promise<{
  siteConfig: SiteConfig;
  bookings: BookingRecord[];
  threads: ChatThread[];
}> {
  const [cfgRes, bookingsRes, threadsRes, messagesRes] = await Promise.all([
    supabase.from('site_config').select('value').eq('id', 'main').maybeSingle(),
    supabase
      .from('bookings')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(500),
    supabase
      .from('chat_threads')
      .select('*')
      .order('last_activity_at', { ascending: false })
      .limit(200),
    supabase
      .from('chat_messages')
      .select('*')
      .order('created_at', { ascending: true })
      .limit(5000),
  ]);

  for (const r of [cfgRes, bookingsRes, threadsRes, messagesRes]) {
    if (r.error) throw r.error;
  }

  const bySession = new Map<string, ChatMessage[]>();
  for (const row of (messagesRes.data ?? []) as MessageRow[]) {
    const list = bySession.get(row.session_id) ?? [];
    list.push(mapMessage(row));
    bySession.set(row.session_id, list);
  }

  return {
    siteConfig: mergeSiteConfig(cfgRes.data?.value),
    bookings: ((bookingsRes.data ?? []) as BookingRow[]).map(mapBooking),
    threads: ((threadsRes.data ?? []) as ThreadRow[]).map((t) =>
      mapThread(t, bySession.get(t.session_id) ?? [])
    ),
  };
}

/* ---------- Chat ---------- */
export async function markThreadRead(sessionId: string): Promise<void> {
  await supabase
    .from('chat_threads')
    .update({ unread_by_admin: 0 })
    .eq('session_id', sessionId);
}

export async function setThreadStatus(
  sessionId: string,
  status: 'open' | 'resolved'
): Promise<ThreadRow | null> {
  const { data, error } = await supabase
    .from('chat_threads')
    .update({ status, unread_by_admin: 0 })
    .eq('session_id', sessionId)
    .select()
    .maybeSingle();
  if (error) throw error;
  return data as ThreadRow | null;
}

export async function sendAdminMessage(
  sessionId: string,
  text: string,
  imageDataUrl?: string
): Promise<void> {
  // The customer can only read messages that carry their owner_user_id.
  const { data: thread } = await supabase
    .from('chat_threads')
    .select('owner_user_id')
    .eq('session_id', sessionId)
    .maybeSingle();

  const now = new Date().toISOString();
  const { error } = await supabase.from('chat_messages').insert({
    id: `a_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    session_id: sessionId,
    sender: 'admin',
    sender_name: 'Nhân viên ABAY',
    text: text || null,
    image_url: imageDataUrl ?? null,
    created_at: now,
    owner_user_id: (thread as { owner_user_id?: string | null } | null)?.owner_user_id ?? null,
  });
  if (error) throw error;

  await supabase
    .from('chat_threads')
    .update({ last_activity_at: now })
    .eq('session_id', sessionId);
}

/* ---------- Bookings ---------- */
const STATUS_CHAT_MESSAGES: Partial<Record<BookingRecord['status'], (code: string) => string>> = {
  'Đã xác nhận': (code) =>
    `ABAY xin thông báo: thanh toán cho đơn vé #${code} đã được xác nhận THÀNH CÔNG.\nVé điện tử đang được xuất và sẽ gửi tới Quý khách trong thời gian sớm nhất. Quý khách có thể theo dõi trạng thái tại mục "Xem lại đơn hàng" trên trang chủ.\nTrân trọng cảm ơn Quý khách đã tin tưởng ABAY!`,
  'Đã xuất vé': (code) =>
    `ABAY xin thông báo: đơn vé #${code} đã được XUẤT VÉ thành công.\nQuý khách vui lòng kiểm tra email / tin nhắn để nhận vé điện tử và có mặt tại sân bay trước giờ khởi hành ít nhất 90 phút (nội địa) hoặc 3 tiếng (quốc tế). Chúc Quý khách có chuyến bay tốt đẹp!`,
  'Đã hủy': (code) =>
    `ABAY xin thông báo: đơn vé #${code} đã được huỷ. Nếu Quý khách cần hỗ trợ thêm, vui lòng nhắn tin tại đây hoặc gọi hotline ABAY.`,
};

/**
 * Tells the customer in their live chat that their order status changed. The thread is
 * the one where the payment request for this booking was sent (message id pay_<code>).
 */
export async function notifyCustomerOfStatus(
  bookingCode: string,
  status: BookingRecord['status']
): Promise<boolean> {
  const build = STATUS_CHAT_MESSAGES[status];
  if (!build) return false;
  const { data } = await supabase
    .from('chat_messages')
    .select('session_id')
    .eq('id', `pay_${bookingCode}`)
    .maybeSingle();
  const sessionId = (data as { session_id?: string } | null)?.session_id;
  if (!sessionId) return false;
  await sendAdminMessage(sessionId, build(bookingCode));
  return true;
}

export async function updateBookingStatus(
  bookingCode: string,
  status: BookingRecord['status']
): Promise<BookingRecord | null> {
  const { data, error } = await supabase
    .from('bookings')
    .update({ status })
    .eq('booking_code', bookingCode)
    .select()
    .maybeSingle();
  if (error) throw error;
  return data ? mapBooking(data as BookingRow) : null;
}

/* ---------- Site config ---------- */
export async function saveSiteConfig(cfg: SiteConfig): Promise<SiteConfig> {
  const { data, error } = await supabase
    .from('site_config')
    .upsert({ id: 'main', value: cfg, updated_at: new Date().toISOString() })
    .select('value')
    .single();
  if (error) throw error;
  return mergeSiteConfig(data?.value);
}
