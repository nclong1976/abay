import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import express, { type NextFunction, type Request, type Response } from 'express';
import { WebSocket, WebSocketServer } from 'ws';

interface ChatMessage {
  id: string;
  sessionId: string;
  sender: 'customer' | 'admin';
  senderName: string;
  text: string;
  imageDataUrl?: string;
  timestamp: string;
}

interface ChatThread {
  sessionId: string;
  customerName: string;
  customerPhone: string;
  status: 'open' | 'resolved';
  unreadByAdmin: number;
  createdAt: string;
  lastActivityAt: string;
  messages: ChatMessage[];
}

interface CheapTicketItem {
  id: string;
  fromCity: string;
  fromCode: string;
  toCity: string;
  toCode: string;
  departLabel: string;
  departDateIso: string;
  basePrice: number;
  airlineCode: 'VN' | 'VJ' | 'QH' | 'VU' | '9G' | 'BL';
  airlineName: string;
  airlineIcon: string;
}

interface PromoBannerItem {
  id: string;
  image: string;
  title: string;
  subtitle: string;
  airline: string;
  routeFrom: string;
  routeFromCode: string;
  routeTo: string;
  routeToCode: string;
  saleWindow: string;
  highlights: string[];
}

interface BankAccountItem {
  id: string;
  bank: string;
  branch: string;
  accountNumber: string;
  holder: string;
}

interface SiteConfig {
  hotline: string;
  workingHoursNotice: string;
  email: string;
  hanoiAddress: string;
  saigonAddress: string;
  bankAccounts: BankAccountItem[];
  latestCheapTickets: CheapTicketItem[];
  promoBanners: PromoBannerItem[];
}

interface BookingRecord {
  bookingCode: string;
  createdAt: string;
  status: 'Chờ thanh toán' | 'Đã xác nhận' | 'Đã xuất vé' | 'Đã hủy';
  search: Record<string, unknown>;
  outboundFlight: Record<string, unknown>;
  returnFlight?: Record<string, unknown> | null;
  contactName: string;
  contactPhone: string;
  contactEmail: string;
  passengers: Array<{ fullName: string; gender: string; type: string }>;
  paymentMethod: string;
  totalAmount: number;
}

interface PersistedState {
  adminAuth: { salt: string; hash: string } | null;
  siteConfig: SiteConfig;
  bookings: BookingRecord[];
  chatThreads: Record<string, ChatThread>;
}

const DEFAULT_PROMOS: PromoBannerItem[] = [
  {
    id: 'seoul-15',
    image: '/assets/aistudio/323_d8230743.png',
    title: '5 ngày vàng săn vé Seoul giảm đến 15% cùng Sun Phú Quốc Airways',
    subtitle: 'Áp dụng hành trình Tp. Hồ Chí Minh (SGN) - Seoul (ICN), hạng vé Economy Lite.',
    airline: 'Sun Phú Quốc Airways (SPA)',
    routeFrom: 'Tp Hồ Chí Minh',
    routeFromCode: 'SGN',
    routeTo: 'Seoul',
    routeToCode: 'ICN',
    saleWindow: 'Mở bán: 01/12 - 05/12/2026',
    highlights: [
      'Giảm trực tiếp 15% giá vé cơ bản trên hệ thống ABAY.vn',
      'Khởi hành từ Tp. Hồ Chí Minh đi Seoul (Incheon) bay thẳng tiện lợi',
      'Hỗ trợ xuất vé 24/7 và giữ chỗ thanh toán linh hoạt',
    ],
  },
  {
    id: 'mobile-3min',
    image: '/assets/aistudio/187_1fa9c79c.gif',
    title: 'Đặt vé máy bay tự động chỉ trong 3 phút tại ABAY.vn',
    subtitle: 'Giao diện đặt vé tối ưu trên cả máy tính và điện thoại, so sánh giá tức thì.',
    airline: 'Tất cả các hãng nội địa & quốc tế',
    routeFrom: 'Tp Hồ Chí Minh',
    routeFromCode: 'SGN',
    routeTo: 'Hà Nội',
    routeToCode: 'HAN',
    saleWindow: 'Phục vụ 0h - 24h mỗi ngày (không nghỉ)',
    highlights: [
      'So sánh đồng thời Vietnam Airlines, Vietjet Air, Bamboo, Vietravel & Sun Phú Quốc Airways',
      'Thanh toán nhanh qua QR Code, ZaloPay, OnePay, Payoo hoặc chuyển khoản',
      'Nhận mã đặt chỗ ngay lập tức qua SMS & Email',
    ],
  },
  {
    id: 'camau-vna',
    image: '/assets/aistudio/318_c98a79d7.jpg',
    title: 'Vietnam Airlines & VASCO mở lại đường bay TP. Hồ Chí Minh - Cà Mau',
    subtitle: 'Tần suất 02 chuyến/ngày kết nối trực tiếp từ 18/12/2026.',
    airline: 'Vietnam Airlines & VASCO',
    routeFrom: 'Tp Hồ Chí Minh',
    routeFromCode: 'SGN',
    routeTo: 'Cà Mau',
    routeToCode: 'CAH',
    saleWindow: 'Khai thác từ 18/12/2026 · 02 chuyến/ngày',
    highlights: [
      'Rút ngắn thời gian di chuyển từ TP.HCM về cực Nam Tổ quốc còn dưới 1 giờ bay',
      'Tiêu chuẩn dịch vụ 4 sao của Vietnam Airlines & VASCO',
      'Nhiều mức giá ưu đãi cho khách đặt sớm tại ABAY.vn',
    ],
  },
  {
    id: 'chongqing-90k',
    image: '/assets/aistudio/321_32005103.png',
    title: 'Vietravel Airlines mở bán vé đi Trùng Khánh chỉ từ 90.000 đ',
    subtitle: 'Khởi hành từ Hà Nội / Tp. Hồ Chí Minh khám phá Hồng Nhai Động.',
    airline: 'Vietravel Airlines',
    routeFrom: 'Hà Nội',
    routeFromCode: 'HAN',
    routeTo: 'Trùng Khánh',
    routeToCode: 'CKG',
    saleWindow: 'Mở bán: 01/12 - 10/12/2026',
    highlights: [
      'Giá vé cơ bản chỉ từ 90.000 đ/chiều (chưa gồm thuế phí)',
      'Áp dụng cho cả hai đầu khởi hành Hà Nội và TP. Hồ Chí Minh',
      'Đội ngũ tư vấn ABAY hỗ trợ thủ tục bay quốc tế 24/7',
    ],
  },
];

const DEFAULT_BANK_ACCOUNTS: BankAccountItem[] = [
  {
    id: 'bank-vcb',
    bank: 'Vietcombank (VCB)',
    branch: 'Sở Giao Dịch Hà Nội',
    accountNumber: '0011004068888',
    holder: 'CÔNG TY TNHH VÉ MÁY BAY TRỰC TUYẾN ABAY',
  },
  {
    id: 'bank-tcb',
    bank: 'Techcombank (TCB)',
    branch: 'Chi nhánh Bà Triệu',
    accountNumber: '19026868688888',
    holder: 'CÔNG TY TNHH VÉ MÁY BAY TRỰC TUYẾN ABAY',
  },
  {
    id: 'bank-bidv',
    bank: 'BIDV',
    branch: 'Chi nhánh Hai Bà Trưng',
    accountNumber: '12110000388888',
    holder: 'CÔNG TY TNHH VÉ MÁY BAY TRỰC TUYẾN ABAY',
  },
  {
    id: 'bank-mb',
    bank: 'MB Bank (Quân Đội)',
    branch: 'Chi nhánh Điện Biên Phủ',
    accountNumber: '0051109998888',
    holder: 'CÔNG TY TNHH VÉ MÁY BAY TRỰC TUYẾN ABAY',
  },
  {
    id: 'bank-vtb',
    bank: 'VietinBank',
    branch: 'Chi nhánh TP. Hà Nội',
    accountNumber: '112000123888',
    holder: 'CÔNG TY TNHH VÉ MÁY BAY TRỰC TUYẾN ABAY',
  },
  {
    id: 'bank-acb',
    bank: 'ACB',
    branch: 'Chi nhánh Tân Định TP.HCM',
    accountNumber: '158886868',
    holder: 'CÔNG TY TNHH VÉ MÁY BAY TRỰC TUYẾN ABAY',
  },
];

const DEFAULT_TICKETS: CheapTicketItem[] = [
  {
    id: 't1',
    fromCity: 'TP Hồ Chí Minh',
    fromCode: 'SGN',
    toCity: 'Hải Phòng',
    toCode: 'HPH',
    departLabel: '19/02',
    departDateIso: '2027-02-19',
    basePrice: 890000,
    airlineCode: 'VN',
    airlineName: 'Vietnam Airlines',
    airlineIcon: '/assets/aistudio/smVN_5734541d.gif',
  },
  {
    id: 't2',
    fromCity: 'TP Hồ Chí Minh',
    fromCode: 'SGN',
    toCity: 'Nha Trang',
    toCode: 'CXR',
    departLabel: '06/12',
    departDateIso: '2026-12-06',
    basePrice: 490000,
    airlineCode: 'VJ',
    airlineName: 'VietjetAir',
    airlineIcon: '/assets/aistudio/smVJ_eb0bcf58.gif',
  },
  {
    id: 't3',
    fromCity: 'Hà Nội',
    fromCode: 'HAN',
    toCity: 'TP Hồ Chí Minh',
    toCode: 'SGN',
    departLabel: '29/01',
    departDateIso: '2027-01-29',
    basePrice: 690000,
    airlineCode: 'VU',
    airlineName: 'Vietravel Airlines',
    airlineIcon: '/assets/aistudio/smVU_4b318b72.gif',
  },
  {
    id: 't4',
    fromCity: 'TP Hồ Chí Minh',
    fromCode: 'SGN',
    toCity: 'Phú Quốc',
    toCode: 'PQC',
    departLabel: '13/12',
    departDateIso: '2026-12-13',
    basePrice: 550000,
    airlineCode: '9G',
    airlineName: 'Sun Phú Quốc Airways',
    airlineIcon: '/assets/aistudio/sm9G_44ad61d2.gif',
  },
];

const LEGACY_DEMO_PRICE_MAP: Record<number, number> = {
  91000: 890000,
  90000: 490000,
  11000: 690000,
  59000: 550000,
};

const DEFAULT_CONFIG: SiteConfig = {
  hotline: '0989199990',
  workingHoursNotice: 'Giờ làm việc: từ 0h-24h, liên tục không nghỉ, kể cả chủ nhật, các ngày lễ tết',
  email: 'contact@abay.vn',
  hanoiAddress: '324 Phố Huế, P.Hai Bà Trưng, Hà Nội',
  saigonAddress: '52 Huỳnh Khương Ninh, P.Tân Định, Tp Hồ Chí Minh',
  bankAccounts: DEFAULT_BANK_ACCOUNTS,
  latestCheapTickets: DEFAULT_TICKETS,
  promoBanners: DEFAULT_PROMOS,
};

const DATA_DIR = path.resolve(process.cwd(), 'data');
const STATE_FILE = path.resolve(DATA_DIR, 'server-state.json');

function loadState(): PersistedState {
  try {
    if (fs.existsSync(STATE_FILE)) {
      const raw = fs.readFileSync(STATE_FILE, 'utf8');
      const parsed = JSON.parse(raw) as Partial<PersistedState>;
      const loadedTickets = parsed.siteConfig?.latestCheapTickets?.length
        ? parsed.siteConfig.latestCheapTickets.map((t) => ({
            ...t,
            basePrice: LEGACY_DEMO_PRICE_MAP[t.basePrice] ?? t.basePrice,
          }))
        : DEFAULT_TICKETS;
      return {
        adminAuth: parsed.adminAuth ?? null,
        siteConfig: {
          ...DEFAULT_CONFIG,
          ...(parsed.siteConfig ?? {}),
          hotline: parsed.siteConfig?.hotline || '0989199990',
          bankAccounts:
            parsed.siteConfig?.bankAccounts?.length
              ? parsed.siteConfig.bankAccounts
              : DEFAULT_BANK_ACCOUNTS,
          latestCheapTickets: loadedTickets,
          promoBanners:
            parsed.siteConfig?.promoBanners?.length
              ? parsed.siteConfig.promoBanners
              : DEFAULT_PROMOS,
        },
        bookings: Array.isArray(parsed.bookings) ? parsed.bookings : [],
        chatThreads: parsed.chatThreads ?? {},
      };
    }
  } catch {
    // fallback to clean initial state
  }
  return {
    adminAuth: null,
    siteConfig: DEFAULT_CONFIG,
    bookings: [],
    chatThreads: {},
  };
}

const state: PersistedState = loadState();

function persistState(): void {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(STATE_FILE, JSON.stringify(state, null, 2), 'utf8');
  } catch {
    // ignore disk persistence error
  }
}

const SESSION_SECRET =
  process.env.SESSION_SECRET && process.env.SESSION_SECRET.trim().length >= 16
    ? process.env.SESSION_SECRET.trim()
    : crypto.randomBytes(32).toString('hex');

function getEnvPasscode(): string {
  return (process.env.ADMIN_PASSCODE || '').trim();
}

function hashPasswordScrypt(password: string, salt: string): string {
  return crypto.scryptSync(password, salt, 64).toString('hex');
}

function timingSafeMatch(a: string, b: string): boolean {
  const hashA = crypto.createHash('sha256').update(a).digest();
  const hashB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

function verifyAdminPassword(candidate: string): boolean {
  const envCode = getEnvPasscode();
  if (envCode.length > 0) {
    return timingSafeMatch(candidate, envCode);
  }
  if (!state.adminAuth) return false;
  const candidateHash = hashPasswordScrypt(candidate, state.adminAuth.salt);
  return timingSafeMatch(candidateHash, state.adminAuth.hash);
}

function signAdminToken(): string {
  const payload = Buffer.from(
    JSON.stringify({
      role: 'admin',
      exp: Date.now() + 1000 * 60 * 60 * 12,
      nonce: crypto.randomBytes(8).toString('hex'),
    })
  ).toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payload)
    .digest('base64url');
  return `${payload}.${sig}`;
}

function verifyAdminToken(token: string | undefined | null): boolean {
  if (!token || typeof token !== 'string') return false;
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [payload, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payload)
    .digest('base64url');
  if (!timingSafeMatch(sig, expectedSig)) return false;
  try {
    const decoded = JSON.parse(
      Buffer.from(payload, 'base64url').toString('utf8')
    ) as { role?: string; exp?: number };
    return (
      decoded.role === 'admin' &&
      typeof decoded.exp === 'number' &&
      decoded.exp > Date.now()
    );
  } catch {
    return false;
  }
}

function extractBearerToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  return header.slice(7).trim();
}

function requireAdminAuth(req: Request, res: Response, next: NextFunction): void {
  const token = extractBearerToken(req);
  if (!verifyAdminToken(token)) {
    res.status(401).json({ error: 'Vui lòng đăng nhập tài khoản quản trị.' });
    return;
  }
  next();
}

function isValidSessionId(id: unknown): id is string {
  return typeof id === 'string' && /^[a-zA-Z0-9_-]{8,64}$/.test(id);
}

function sanitizeText(input: unknown, maxLen: number): string {
  if (typeof input !== 'string') return '';
  return input.trim().slice(0, maxLen);
}

function sanitizeImageDataUrl(input: unknown): string | undefined {
  if (typeof input !== 'string') return undefined;
  const trimmed = input.trim();
  if (trimmed.length === 0 || trimmed.length > 3_500_000) return undefined;
  if (!/^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(trimmed)) {
    return undefined;
  }
  return trimmed;
}

async function startServer(): Promise<void> {
  const app = express();
  app.use(express.json({ limit: '4mb' }));

  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/ws', maxPayload: 4 * 1024 * 1024 });

  const customerSockets = new Map<string, Set<WebSocket>>();
  const adminSockets = new Set<WebSocket>();
  const socketMeta = new WeakMap<
    WebSocket,
    { role: 'customer' | 'admin' | 'guest'; sessionId?: string }
  >();

  function sendJson(ws: WebSocket, data: unknown): void {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(data));
    }
  }

  function broadcastToAdmins(data: unknown): void {
    for (const client of adminSockets) {
      sendJson(client, data);
    }
  }

  function broadcastToSession(sessionId: string, data: unknown): void {
    const set = customerSockets.get(sessionId);
    if (!set) return;
    for (const client of set) {
      sendJson(client, data);
    }
  }

  function broadcastToAllCustomers(data: unknown): void {
    for (const set of customerSockets.values()) {
      for (const client of set) {
        sendJson(client, data);
      }
    }
  }

  function getOnlineSessionIds(): string[] {
    const ids: string[] = [];
    for (const [sid, set] of customerSockets.entries()) {
      if (set.size > 0) ids.push(sid);
    }
    return ids;
  }

  function getSortedThreads(): ChatThread[] {
    return Object.values(state.chatThreads).sort((a, b) =>
      b.lastActivityAt.localeCompare(a.lastActivityAt)
    );
  }

  wss.on('connection', (ws) => {
    socketMeta.set(ws, { role: 'guest' });

    ws.on('message', (raw) => {
      let msg: Record<string, unknown>;
      try {
        msg = JSON.parse(raw.toString()) as Record<string, unknown>;
      } catch {
        return;
      }

      const type = msg.type;

      if (type === 'customer:join') {
        const sessionId = msg.sessionId;
        if (!isValidSessionId(sessionId)) return;

        const prevMeta = socketMeta.get(ws);
        if (prevMeta?.sessionId && prevMeta.sessionId !== sessionId) {
          customerSockets.get(prevMeta.sessionId)?.delete(ws);
        }

        socketMeta.set(ws, { role: 'customer', sessionId });
        if (!customerSockets.has(sessionId)) {
          customerSockets.set(sessionId, new Set());
        }
        customerSockets.get(sessionId)!.add(ws);

        const customerName =
          sanitizeText(msg.customerName, 60) || 'Khách hàng';
        const customerPhone = sanitizeText(msg.customerPhone, 20) || '';

        const existing = state.chatThreads[sessionId];
        if (!existing) {
          const now = new Date().toISOString();
          state.chatThreads[sessionId] = {
            sessionId,
            customerName,
            customerPhone,
            status: 'open',
            unreadByAdmin: 0,
            createdAt: now,
            lastActivityAt: now,
            messages: [],
          };
          persistState();
        } else {
          if (customerName && customerName !== 'Khách hàng') {
            existing.customerName = customerName;
          }
          if (customerPhone) {
            existing.customerPhone = customerPhone;
          }
        }

        const thread = state.chatThreads[sessionId];
        sendJson(ws, {
          type: 'chat:init',
          thread,
          adminOnline: adminSockets.size > 0,
        });

        broadcastToAdmins({
          type: 'chat:presence',
          sessionId,
          customerOnline: true,
          thread,
        });
        return;
      }

      if (type === 'customer:message') {
        const meta = socketMeta.get(ws);
        const sessionId = msg.sessionId;
        if (
          !meta ||
          meta.role !== 'customer' ||
          !isValidSessionId(sessionId) ||
          meta.sessionId !== sessionId
        ) {
          return;
        }

        const text = sanitizeText(msg.text, 2000);
        const imageDataUrl = sanitizeImageDataUrl(msg.imageDataUrl);
        if (!text && !imageDataUrl) return;

        const clientMsgId = sanitizeText(msg.clientMsgId, 80);
        const thread = state.chatThreads[sessionId];
        if (!thread) return;

        if (clientMsgId && thread.messages.some((m) => m.id === clientMsgId)) {
          return;
        }

        const customerName =
          sanitizeText(msg.customerName, 60) || thread.customerName || 'Khách hàng';
        const customerPhone =
          sanitizeText(msg.customerPhone, 20) || thread.customerPhone;
        thread.customerName = customerName;
        if (customerPhone) thread.customerPhone = customerPhone;

        const now = new Date().toISOString();
        const chatMsg: ChatMessage = {
          id: clientMsgId || `msg_${crypto.randomUUID()}`,
          sessionId,
          sender: 'customer',
          senderName: customerName,
          text,
          ...(imageDataUrl ? { imageDataUrl } : {}),
          timestamp: now,
        };

        thread.messages.push(chatMsg);
        thread.lastActivityAt = now;
        thread.status = 'open';
        thread.unreadByAdmin += 1;
        persistState();

        const payload = {
          type: 'chat:message',
          message: chatMsg,
          thread,
        };
        broadcastToSession(sessionId, payload);
        broadcastToAdmins(payload);
        return;
      }

      if (type === 'admin:auth') {
        const token = typeof msg.token === 'string' ? msg.token : '';
        if (!verifyAdminToken(token)) {
          sendJson(ws, {
            type: 'admin:auth_error',
            error: 'Phiên quản trị không hợp lệ hoặc đã hết hạn.',
          });
          return;
        }

        socketMeta.set(ws, { role: 'admin' });
        adminSockets.add(ws);

        sendJson(ws, {
          type: 'admin:init',
          threads: getSortedThreads(),
          bookings: state.bookings,
          onlineSessionIds: getOnlineSessionIds(),
        });

        broadcastToAllCustomers({
          type: 'admin:presence',
          adminOnline: true,
        });
        return;
      }

      if (type === 'admin:message') {
        const meta = socketMeta.get(ws);
        if (!meta || meta.role !== 'admin') return;

        const sessionId = msg.sessionId;
        if (!isValidSessionId(sessionId)) return;
        const thread = state.chatThreads[sessionId];
        if (!thread) return;

        const text = sanitizeText(msg.text, 2000);
        const imageDataUrl = sanitizeImageDataUrl(msg.imageDataUrl);
        if (!text && !imageDataUrl) return;

        const clientMsgId = sanitizeText(msg.clientMsgId, 80);
        if (clientMsgId && thread.messages.some((m) => m.id === clientMsgId)) {
          return;
        }

        const now = new Date().toISOString();
        const chatMsg: ChatMessage = {
          id: clientMsgId || `msg_${crypto.randomUUID()}`,
          sessionId,
          sender: 'admin',
          senderName: 'Quản trị viên ABAY',
          text,
          ...(imageDataUrl ? { imageDataUrl } : {}),
          timestamp: now,
        };

        thread.messages.push(chatMsg);
        thread.lastActivityAt = now;
        thread.unreadByAdmin = 0;
        persistState();

        const payload = {
          type: 'chat:message',
          message: chatMsg,
          thread,
        };
        broadcastToSession(sessionId, payload);
        broadcastToAdmins(payload);
        return;
      }

      if (type === 'admin:mark_read') {
        const meta = socketMeta.get(ws);
        if (!meta || meta.role !== 'admin') return;
        const sessionId = msg.sessionId;
        if (!isValidSessionId(sessionId)) return;
        const thread = state.chatThreads[sessionId];
        if (!thread) return;
        thread.unreadByAdmin = 0;
        persistState();
        broadcastToAdmins({
          type: 'chat:thread_updated',
          thread,
        });
      }
    });

    ws.on('close', () => {
      const meta = socketMeta.get(ws);
      if (!meta) return;
      if (meta.role === 'admin') {
        adminSockets.delete(ws);
        if (adminSockets.size === 0) {
          broadcastToAllCustomers({
            type: 'admin:presence',
            adminOnline: false,
          });
        }
      } else if (meta.role === 'customer' && meta.sessionId) {
        const set = customerSockets.get(meta.sessionId);
        if (set) {
          set.delete(ws);
          if (set.size === 0) {
            customerSockets.delete(meta.sessionId);
            broadcastToAdmins({
              type: 'chat:presence',
              sessionId: meta.sessionId,
              customerOnline: false,
            });
          }
        }
      }
    });
  });

  // Public API routes
  app.get('/api/config', (_req, res) => {
    res.json(state.siteConfig);
  });

  app.get('/api/chat/history', (req, res) => {
    const sessionId = req.query.sessionId;
    if (!isValidSessionId(sessionId)) {
      res.status(400).json({ error: 'Mã phiên chat không hợp lệ.' });
      return;
    }
    res.json({
      thread: state.chatThreads[sessionId] ?? null,
      adminOnline: adminSockets.size > 0,
    });
  });

  app.post('/api/bookings', (req, res) => {
    const body = req.body as Partial<BookingRecord>;
    const contactName = sanitizeText(body.contactName, 80);
    const contactPhone = sanitizeText(body.contactPhone, 25);
    const contactEmail = sanitizeText(body.contactEmail, 100) || 'khachhang@abay.vn';
    const paymentMethod = sanitizeText(body.paymentMethod, 30) || 'qr';

    if (!contactName || contactPhone.replace(/\D/g, '').length < 9) {
      res.status(400).json({ error: 'Thông tin liên hệ không hợp lệ.' });
      return;
    }
    if (!body.outboundFlight || typeof body.totalAmount !== 'number' || body.totalAmount <= 0) {
      res.status(400).json({ error: 'Thông tin chuyến bay không hợp lệ.' });
      return;
    }

    const bookingCode = `ABAY${Math.floor(100000 + Math.random() * 900000)}`;
    const record: BookingRecord = {
      bookingCode,
      createdAt: new Date().toLocaleString('vi-VN'),
      status: 'Chờ thanh toán',
      search: (body.search as Record<string, unknown>) ?? {},
      outboundFlight: body.outboundFlight,
      returnFlight: body.returnFlight ?? null,
      contactName,
      contactPhone,
      contactEmail,
      passengers: Array.isArray(body.passengers) ? body.passengers.slice(0, 20) : [],
      paymentMethod,
      totalAmount: Math.round(body.totalAmount),
    };

    state.bookings.unshift(record);
    persistState();

    broadcastToAdmins({
      type: 'booking:created',
      booking: record,
    });

    res.status(201).json(record);
  });

  app.get('/api/bookings/lookup', (req, res) => {
    const q = sanitizeText(req.query.q, 60).toLowerCase();
    if (q.length < 4) {
      res.json([]);
      return;
    }
    const matches = state.bookings.filter(
      (b) =>
        b.bookingCode.toLowerCase() === q ||
        b.contactPhone.replace(/\s+/g, '').toLowerCase() === q.replace(/\s+/g, '')
    );
    res.json(matches);
  });

  // Admin Auth & Management Routes
  app.get('/api/admin/status', (req, res) => {
    const envConfigured = getEnvPasscode().length > 0;
    const requiresSetup = !envConfigured && state.adminAuth === null;
    const token = extractBearerToken(req);
    const authenticated = verifyAdminToken(token);
    res.json({ requiresSetup, authenticated });
  });

  app.post('/api/admin/setup', (req, res) => {
    if (getEnvPasscode().length > 0 || state.adminAuth !== null) {
      res.status(409).json({
        error: 'Mật khẩu quản trị đã được thiết lập. Vui lòng đăng nhập.',
      });
      return;
    }
    const password = typeof req.body?.password === 'string' ? req.body.password.trim() : '';
    if (password.length < 6 || password.length > 100) {
      res.status(400).json({
        error: 'Mật khẩu quản trị phải có độ dài từ 6 đến 100 ký tự.',
      });
      return;
    }

    const salt = crypto.randomBytes(16).toString('hex');
    const hash = hashPasswordScrypt(password, salt);
    state.adminAuth = { salt, hash };
    persistState();

    const token = signAdminToken();
    res.json({ token });
  });

  app.post('/api/admin/login', (req, res) => {
    const envConfigured = getEnvPasscode().length > 0;
    if (!envConfigured && state.adminAuth === null) {
      res.status(400).json({
        error: 'Chưa thiết lập mật khẩu quản trị lần đầu.',
      });
      return;
    }
    const password = typeof req.body?.password === 'string' ? req.body.password.trim() : '';
    if (!password || !verifyAdminPassword(password)) {
      res.status(401).json({ error: 'Mật khẩu quản trị không chính xác.' });
      return;
    }
    const token = signAdminToken();
    res.json({ token });
  });

  app.get('/api/admin/dashboard', requireAdminAuth, (_req, res) => {
    res.json({
      siteConfig: state.siteConfig,
      bookings: state.bookings,
      threads: getSortedThreads(),
      onlineSessionIds: getOnlineSessionIds(),
    });
  });

  app.put('/api/admin/config', requireAdminAuth, (req, res) => {
    const body = req.body as Partial<SiteConfig>;
    const nextHotline = sanitizeText(body.hotline, 30);
    const nextNotice = sanitizeText(body.workingHoursNotice, 240);
    const nextEmail = sanitizeText(body.email, 100);
    const nextHanoi = sanitizeText(body.hanoiAddress, 180);
    const nextSaigon = sanitizeText(body.saigonAddress, 180);

    if (nextHotline) state.siteConfig.hotline = nextHotline;
    if (nextNotice) state.siteConfig.workingHoursNotice = nextNotice;
    if (nextEmail) state.siteConfig.email = nextEmail;
    if (nextHanoi) state.siteConfig.hanoiAddress = nextHanoi;
    if (nextSaigon) state.siteConfig.saigonAddress = nextSaigon;
    if (Array.isArray(body.bankAccounts)) {
      state.siteConfig.bankAccounts = body.bankAccounts
        .slice(0, 12)
        .map((acc, idx) => ({
          id: sanitizeText(acc?.id, 40) || `bank_${idx + 1}`,
          bank: sanitizeText(acc?.bank, 80),
          branch: sanitizeText(acc?.branch, 100),
          accountNumber: sanitizeText(acc?.accountNumber, 40),
          holder: sanitizeText(acc?.holder, 120),
        }))
        .filter((acc) => acc.bank && acc.accountNumber);
    }
    if (Array.isArray(body.latestCheapTickets)) {
      state.siteConfig.latestCheapTickets = body.latestCheapTickets.slice(0, 12);
    }
    if (Array.isArray(body.promoBanners)) {
      state.siteConfig.promoBanners = body.promoBanners.slice(0, 8);
    }

    persistState();

    const updatePayload = {
      type: 'config:updated',
      siteConfig: state.siteConfig,
    };
    broadcastToAllCustomers(updatePayload);
    broadcastToAdmins(updatePayload);

    res.json(state.siteConfig);
  });

  app.patch('/api/admin/bookings/:code', requireAdminAuth, (req, res) => {
    const code = sanitizeText(req.params.code, 40);
    const nextStatus = sanitizeText(req.body?.status, 40) as BookingRecord['status'];
    const allowed: BookingRecord['status'][] = [
      'Chờ thanh toán',
      'Đã xác nhận',
      'Đã xuất vé',
      'Đã hủy',
    ];
    if (!allowed.includes(nextStatus)) {
      res.status(400).json({ error: 'Trạng thái đơn hàng không hợp lệ.' });
      return;
    }

    const found = state.bookings.find((b) => b.bookingCode === code);
    if (!found) {
      res.status(404).json({ error: 'Không tìm thấy đơn hàng.' });
      return;
    }
    found.status = nextStatus;
    persistState();

    broadcastToAdmins({
      type: 'booking:updated',
      booking: found,
    });
    res.json(found);
  });

  app.patch('/api/admin/chat/:sessionId', requireAdminAuth, (req, res) => {
    const sessionId = req.params.sessionId;
    if (!isValidSessionId(sessionId)) {
      res.status(400).json({ error: 'Mã phiên chat không hợp lệ.' });
      return;
    }
    const thread = state.chatThreads[sessionId];
    if (!thread) {
      res.status(404).json({ error: 'Không tìm thấy cuộc trò chuyện.' });
      return;
    }
    if (req.body?.status === 'open' || req.body?.status === 'resolved') {
      thread.status = req.body.status;
    }
    if (req.body?.markRead === true) {
      thread.unreadByAdmin = 0;
    }
    persistState();
    broadcastToAdmins({
      type: 'chat:thread_updated',
      thread,
    });
    res.json(thread);
  });

  // Vite dev middleware or static dist serving
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer } = await import('vite');
    const vite = await createServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });

    app.get(['/admin', '/admin/', '/admin.html', '/admin/*'], async (req, res, next) => {
      try {
        const adminHtmlPath = path.resolve(process.cwd(), 'admin.html');
        let template = fs.readFileSync(adminHtmlPath, 'utf8');
        template = await vite.transformIndexHtml(req.originalUrl, template);
        res.status(200).set({ 'Content-Type': 'text/html' }).end(template);
      } catch (err) {
        next(err);
      }
    });

    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get(['/admin', '/admin/', '/admin.html', '/admin/*'], (_req, res) => {
      res.sendFile(path.resolve(distPath, 'admin.html'));
    });
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distPath, 'index.html'));
    });
  }

  const PORT = Number(process.env.PORT || 3000);
  server.listen(PORT, '0.0.0.0', () => {
    console.log(`ABAY server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
