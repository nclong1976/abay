import type { RealtimeChannel } from '@supabase/supabase-js';
import { supabase } from './supabase';
import {
  BookingRow,
  MessageRow,
  mapBooking,
  mapMessage,
  mergeSiteConfig,
} from './adminApi';
import type { BookingRecord, ChatMessage, SiteConfig } from '../types/flight';

/* ---------- Site config ---------- */
export async function fetchSiteConfig(): Promise<SiteConfig | null> {
  const { data, error } = await supabase
    .from('site_config')
    .select('value')
    .eq('id', 'main')
    .maybeSingle();
  if (error || !data) return null;
  const value = data.value as Partial<SiteConfig> | null;
  if (!value || Object.keys(value).length === 0) return null;
  return mergeSiteConfig(value);
}

export function subscribeSiteConfig(onChange: (cfg: SiteConfig) => void): () => void {
  const channel = supabase
    .channel('public-site-config')
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'site_config', filter: 'id=eq.main' },
      (payload) => {
        const row = payload.new as { value?: unknown } | undefined;
        if (row?.value) onChange(mergeSiteConfig(row.value));
      }
    )
    .subscribe();
  return () => {
    void supabase.removeChannel(channel);
  };
}

/* ---------- Bookings ---------- */
export function newBookingCode(): string {
  return `ABAY${Math.floor(100000 + Math.random() * 900000)}`;
}

export async function createBooking(
  payload: Omit<BookingRecord, 'bookingCode' | 'createdAt' | 'status'>,
  preferredCode?: string
): Promise<BookingRecord> {
  const contactName = payload.contactName.trim().slice(0, 80);
  const contactPhone = payload.contactPhone.trim().slice(0, 25);
  if (!contactName || contactPhone.replace(/\D/g, '').length < 9) {
    throw new Error('Thông tin liên hệ không hợp lệ.');
  }
  if (!payload.outboundFlight || !(payload.totalAmount > 0)) {
    throw new Error('Thông tin chuyến bay không hợp lệ.');
  }

  for (let attempt = 0; attempt < 3; attempt++) {
    // The customer already sees preferredCode as the transfer content; only replace it on a clash.
    const bookingCode =
      attempt === 0 && preferredCode && /^ABAY\d{6}$/.test(preferredCode)
        ? preferredCode
        : newBookingCode();
    const createdAt = new Date().toISOString();
    const record: BookingRecord = {
      ...payload,
      contactName,
      contactPhone,
      passengers: (payload.passengers ?? []).slice(0, 20),
      totalAmount: Math.round(payload.totalAmount),
      bookingCode,
      createdAt,
      status: 'Chờ thanh toán',
    };
    // Visitors may insert but not read bookings (RLS), so no .select() here.
    const { error } = await supabase.from('bookings').insert({
      booking_code: bookingCode,
      status: record.status,
      contact_name: contactName,
      contact_phone: contactPhone,
      contact_email: payload.contactEmail || null,
      payload: record,
      created_at: createdAt,
    });
    if (!error) return record;
    if (error.code !== '23505') throw new Error(error.message); // 23505 = duplicate code
  }
  throw new Error('Không tạo được mã đơn hàng, vui lòng thử lại.');
}

export async function lookupBookings(q: string): Promise<BookingRecord[]> {
  const { data, error } = await supabase.rpc('lookup_bookings', { q });
  if (error || !Array.isArray(data)) return [];
  return (data as BookingRow[]).map(mapBooking);
}

/* ---------- Chat (customer side) ---------- */
let anonSignIn: Promise<string> | null = null;

/** Ensures the visitor has a Supabase (anonymous) session and returns its user id. */
export async function ensureCustomerUser(): Promise<string> {
  const { data } = await supabase.auth.getSession();
  if (data.session) return data.session.user.id;
  if (!anonSignIn) {
    anonSignIn = supabase.auth.signInAnonymously().then(({ data: d, error }) => {
      anonSignIn = null;
      if (error || !d.user) {
        throw new Error(
          error?.message ?? 'Không tạo được phiên chat (hãy bật Anonymous sign-ins trong Supabase).'
        );
      }
      return d.user.id;
    });
  }
  return anonSignIn;
}

/**
 * Makes sure a chat thread exists for this session and belongs to the current visitor.
 * Returns the session id actually in use (a new one is created if the old one belongs
 * to someone else, e.g. after the browser lost its Supabase session).
 */
export async function ensureThread(
  sessionId: string,
  customerName: string,
  customerPhone: string,
  createSessionId: () => string
): Promise<string> {
  const uid = await ensureCustomerUser();
  let sid = sessionId;
  for (let attempt = 0; attempt < 2; attempt++) {
    const { data: existing } = await supabase
      .from('chat_threads')
      .select('session_id')
      .eq('session_id', sid)
      .maybeSingle();
    if (existing) {
      await supabase
        .from('chat_threads')
        .update({ customer_name: customerName || 'Khách hàng', customer_phone: customerPhone })
        .eq('session_id', sid);
      return sid;
    }
    const { error } = await supabase.from('chat_threads').insert({
      session_id: sid,
      owner_user_id: uid,
      customer_name: customerName || 'Khách hàng',
      customer_phone: customerPhone,
    });
    if (!error) return sid;
    // Row exists but is not ours (invisible through RLS) → start a fresh session id.
    sid = createSessionId();
  }
  throw new Error('Không tạo được cuộc hội thoại.');
}

export async function fetchMessages(sessionId: string): Promise<ChatMessage[]> {
  const { data, error } = await supabase
    .from('chat_messages')
    .select('*')
    .eq('session_id', sessionId)
    .order('created_at', { ascending: true })
    .limit(500);
  if (error || !data) return [];
  return (data as MessageRow[]).map(mapMessage);
}

export async function sendCustomerMessage(
  sessionId: string,
  id: string,
  senderName: string,
  text: string,
  imageDataUrl?: string
): Promise<ChatMessage> {
  const uid = await ensureCustomerUser();
  const row = {
    id,
    session_id: sessionId,
    owner_user_id: uid,
    sender: 'customer' as const,
    sender_name: senderName || 'Khách hàng',
    text: text || null,
    image_url: imageDataUrl ?? null,
    created_at: new Date().toISOString(),
  };
  const { error } = await supabase.from('chat_messages').insert(row);
  if (error && error.code !== '23505') throw new Error(error.message);
  return mapMessage(row);
}

export function subscribeMessages(
  sessionId: string,
  onMessage: (m: ChatMessage) => void,
  onStatus: (connected: boolean) => void
): () => void {
  const channel = supabase
    .channel(`chat-${sessionId}`)
    .on(
      'postgres_changes',
      {
        event: 'INSERT',
        schema: 'public',
        table: 'chat_messages',
        filter: `session_id=eq.${sessionId}`,
      },
      (payload) => onMessage(mapMessage(payload.new as MessageRow))
    )
    .subscribe((status) => onStatus(status === 'SUBSCRIBED'));
  return () => {
    void supabase.removeChannel(channel);
  };
}

/* ---------- Presence (who is online) ---------- */
export const PRESENCE_CHANNEL = 'abay-presence';

export interface PresenceState {
  role: 'admin' | 'customer';
  sessionId?: string;
}

export function joinPresence(
  me: PresenceState,
  onSync: (states: PresenceState[]) => void
): () => void {
  const channel: RealtimeChannel = supabase.channel(PRESENCE_CHANNEL, {
    config: { presence: { key: me.sessionId ?? `admin_${Math.random().toString(36).slice(2)}` } },
  });
  channel
    .on('presence', { event: 'sync' }, () => {
      const all = Object.values(channel.presenceState<PresenceState>()).flat();
      onSync(all);
    })
    .subscribe(async (status) => {
      if (status === 'SUBSCRIBED') await channel.track(me);
    });
  return () => {
    void supabase.removeChannel(channel);
  };
}
