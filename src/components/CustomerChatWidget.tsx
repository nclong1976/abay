import React, { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  ImagePlus,
  MessageCircle,
  Phone,
  Send,
  User,
  X,
} from 'lucide-react';
import { DEFAULT_HOTLINE, formatVnd } from '../data/abayData';
import {
  ChatMessage,
  ChatRedirectPayload,
  Language,
  SiteConfig,
} from '../types/flight';
import { fileToChatImageDataUrl } from '../utils/imageUpload';
import { describePassenger } from '../utils/passenger';
import {
  ensureThread,
  fetchMessages,
  joinPresence,
  sendCustomerMessage,
  subscribeMessages,
  subscribeSiteConfig,
} from '../lib/customerApi';

interface CustomerChatWidgetProps {
  lang: Language;
  hotline?: string;
  isOpen: boolean;
  pendingPaymentChat?: ChatRedirectPayload | null;
  onConsumePendingPaymentChat?: () => void;
  onToggleOpen: (open: boolean) => void;
  onConfigUpdated?: (cfg: SiteConfig) => void;
}

const SESSION_STORAGE_KEY = 'abay_chat_session_id_v1';
const PROFILE_STORAGE_KEY = 'abay_chat_profile_v1';
const STARTED_STORAGE_KEY = 'abay_chat_started_v1';

function hasStartedChat(): boolean {
  try {
    return localStorage.getItem(STARTED_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

function createSessionId(): string {
  const created = `cust_${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36)}`;
  try {
    localStorage.setItem(SESSION_STORAGE_KEY, created);
  } catch {
    // ignore storage errors
  }
  return created;
}

function getOrCreateSessionId(): string {
  try {
    const existing = localStorage.getItem(SESSION_STORAGE_KEY);
    if (existing && /^[a-zA-Z0-9_-]{8,64}$/.test(existing)) {
      return existing;
    }
    const created = `cust_${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36)}`;
    localStorage.setItem(SESSION_STORAGE_KEY, created);
    return created;
  } catch {
    return `cust_${Math.random().toString(36).slice(2, 12)}`;
  }
}

function loadSavedProfile(): { name: string; phone: string } {
  try {
    const raw = localStorage.getItem(PROFILE_STORAGE_KEY);
    if (!raw) return { name: '', phone: '' };
    const parsed = JSON.parse(raw) as { name?: string; phone?: string };
    return {
      name: typeof parsed.name === 'string' ? parsed.name : '',
      phone: typeof parsed.phone === 'string' ? parsed.phone : '',
    };
  } catch {
    return { name: '', phone: '' };
  }
}

function formatMessageTime(iso: string): string {
  try {
    return new Date(iso).toLocaleTimeString('vi-VN', {
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}

function buildPaymentChatMessage(payload: ChatRedirectPayload): string {
  const { booking, paymentMethodLabel, bankInfoSummary } = payload;
  const out = booking.outboundFlight;
  const ret = booking.returnFlight;
  const lines = [
    `[YÊU CẦU THANH TOÁN ĐƠN VÉ #${booking.bookingCode}]`,
    `• Hành trình đi: ${out.fromCity} (${out.fromCode}) → ${out.toCity} (${out.toCode}) | ${out.airlineName} (${out.flightNumber}) | ${out.departTime} ngày ${booking.search.departDate}`,
  ];
  if (ret && booking.search.returnDate) {
    lines.push(
      `• Hành trình về: ${ret.fromCity} (${ret.fromCode}) → ${ret.toCity} (${ret.toCode}) | ${ret.airlineName} (${ret.flightNumber}) | ${ret.departTime} ngày ${booking.search.returnDate}`
    );
  }
  lines.push(
    `• Khách hàng: ${booking.contactName} - SĐT: ${booking.contactPhone}`,
    ...(booking.passengers ?? []).map((p, i) => `• Hành khách ${i + 1}: ${describePassenger(p)}`),
    `• Hình thức thanh toán: ${paymentMethodLabel}${bankInfoSummary ? ` (${bankInfoSummary})` : ''}`,
    ...((booking.baggageTotal ?? 0) > 0
      ? [`• Phí hành lý ký gửi (đã gồm trong tổng): ${formatVnd(booking.baggageTotal ?? 0)}`]
      : []),
    `• Tổng số tiền: ${formatVnd(booking.totalAmount)}`,
    `Tôi muốn tiến hành thanh toán đơn vé này, nhờ Quản trị viên xác nhận giúp tôi ạ!`
  );
  return lines.join('\n');
}

/** Same wording as the Supabase trigger public.on_payment_request_autoreply(). */
function buildPaymentAutoReply(payload: ChatRedirectPayload, hotline?: string): string {
  const { booking, bank } = payload;
  const name = booking.contactName?.trim();
  const lines = [
    `Kính chào Quý khách${name ? ` ${name}` : ''},`,
    '',
    `ABAY đã nhận được yêu cầu thanh toán cho đơn vé #${booking.bookingCode}. Để giữ chỗ và xuất vé, Quý khách vui lòng chuyển khoản theo thông tin sau:`,
  ];
  if (bank) {
    lines.push(
      `• Ngân hàng: ${bank.bank}`,
      `• Số tài khoản: ${bank.accountNumber}`,
      `• Chủ tài khoản: ${bank.holder}`
    );
  } else {
    lines.push('• Tài khoản nhận: theo mã QR và thông tin chuyển khoản hiển thị ở bước thanh toán');
  }
  if (booking.totalAmount > 0) lines.push(`• Số tiền: ${formatVnd(booking.totalAmount)}`);
  lines.push(
    `• Nội dung chuyển khoản: ${booking.bookingCode}`,
    '',
    'Sau khi chuyển khoản thành công, Quý khách vui lòng chụp lại hoá đơn / biên lai giao dịch và gửi ảnh vào khung chat này để ABAY kiểm duyệt. Vé điện tử sẽ được xuất và gửi tới Quý khách ngay khi giao dịch được xác nhận.',
    '',
    `Lưu ý: Vui lòng chuyển đúng số tiền và đúng nội dung để đơn hàng được xác nhận nhanh nhất.${hotline ? ` Mọi thắc mắc xin liên hệ hotline ${hotline}.` : ''}`,
    '',
    'Trân trọng cảm ơn Quý khách đã tin tưởng lựa chọn ABAY!'
  );
  return lines.join('\n');
}

const QUICK_PROMPTS = [
  'Tôi muốn tìm vé máy bay giá rẻ',
  'Kiểm tra tình trạng đơn hàng giúp tôi',
  'Tư vấn thủ tục đổi ngày/giờ bay',
];

export const CustomerChatWidget: React.FC<CustomerChatWidgetProps> = ({
  lang,
  hotline = DEFAULT_HOTLINE,
  isOpen,
  pendingPaymentChat,
  onConsumePendingPaymentChat,
  onToggleOpen,
  onConfigUpdated,
}) => {
  const isVi = lang === 'vi';
  const [sessionId, setSessionId] = useState<string>(() => getOrCreateSessionId());
  const [chatReady, setChatReady] = useState(true);
  const [chatStarted, setChatStarted] = useState<boolean>(() => hasStartedChat());
  const initialProfile = loadSavedProfile();

  const [customerName, setCustomerName] = useState(initialProfile.name);
  const [customerPhone, setCustomerPhone] = useState(initialProfile.phone);
  const [showProfileBar, setShowProfileBar] = useState(
    !initialProfile.name || !initialProfile.phone
  );
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [pendingImage, setPendingImage] = useState<string | null>(null);
  const [imageError, setImageError] = useState('');
  const [processingImage, setProcessingImage] = useState(false);
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);
  const [wsConnected, setWsConnected] = useState(false);
  const [adminOnline, setAdminOnline] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [activeOrderBanner, setActiveOrderBanner] = useState<ChatRedirectPayload | null>(
    null
  );

  const threadReadyRef = useRef<Promise<string> | null>(null);
  const isOpenRef = useRef(isOpen);
  const profileRef = useRef({ name: customerName, phone: customerPhone });
  const onConfigUpdatedRef = useRef(onConfigUpdated);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    isOpenRef.current = isOpen;
    if (isOpen) {
      setUnreadCount(0);
      window.setTimeout(() => {
        inputRef.current?.focus();
      }, 150);
    }
  }, [isOpen]);

  useEffect(() => {
    profileRef.current = { name: customerName, phone: customerPhone };
    try {
      localStorage.setItem(
        PROFILE_STORAGE_KEY,
        JSON.stringify({ name: customerName, phone: customerPhone })
      );
    } catch {
      // ignore storage errors
    }
  }, [customerName, customerPhone]);

  useEffect(() => {
    onConfigUpdatedRef.current = onConfigUpdated;
  }, [onConfigUpdated]);

  // Creates (or re-uses) the visitor's chat thread lazily, on first use.
  const ensureReady = (): Promise<string> => {
    if (!threadReadyRef.current) {
      threadReadyRef.current = ensureThread(
        sessionId,
        profileRef.current.name.trim() || 'Khách hàng',
        profileRef.current.phone.trim(),
        createSessionId
      )
        .then((sid) => {
          if (sid !== sessionId) setSessionId(sid);
          setChatReady(true);
          if (!chatStarted) {
            try {
              localStorage.setItem(STARTED_STORAGE_KEY, '1');
            } catch {
              // ignore storage errors
            }
            setChatStarted(true);
          }
          return sid;
        })
        .catch((err) => {
          threadReadyRef.current = null;
          throw err;
        });
    }
    return threadReadyRef.current;
  };

  // Load history + realtime subscription for this session
  useEffect(() => {
    let active = true;
    let unsubscribe: (() => void) | null = null;
    // Only visitors who already chatted get a Supabase session/thread on page load.
    if (!chatStarted) return;

    ensureReady()
      .then(async (sid) => {
        if (!active || sid !== sessionId) return;
        const history = await fetchMessages(sid);
        if (active) setMessages(history);
        unsubscribe = subscribeMessages(
          sid,
          (incoming) => {
            setMessages((prev) =>
              prev.some((m) => m.id === incoming.id) ? prev : [...prev, incoming]
            );
            if (incoming.sender === 'admin' && !isOpenRef.current) {
              setUnreadCount((c) => c + 1);
            }
          },
          (connected) => {
            if (active) setWsConnected(connected);
          }
        );
      })
      .catch((err) => {
        if (active) {
          setImageError(
            (isVi ? 'Chưa kết nối được chat: ' : 'Chat unavailable: ') +
              (err instanceof Error ? err.message : String(err))
          );
        }
      });

    return () => {
      active = false;
      unsubscribe?.();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionId, chatStarted]);

  // Presence: is an admin online?
  useEffect(() => {
    return joinPresence({ role: 'customer', sessionId }, (states) => {
      setAdminOnline(states.some((s) => s.role === 'admin'));
    });
  }, [sessionId]);

  // Live site config updates
  useEffect(() => {
    return subscribeSiteConfig((cfg) => onConfigUpdatedRef.current?.(cfg));
  }, []);

  const postMessage = async (text: string, imageDataUrl?: string, id?: string) => {
    const sid = await ensureReady();
    const msg = await sendCustomerMessage(
      sid,
      id ?? `c_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      profileRef.current.name.trim() || 'Khách hàng',
      text,
      imageDataUrl
    );
    setMessages((prev) => (prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]));
  };

  // Handle automatic payment redirect into live admin chat
  useEffect(() => {
    if (!pendingPaymentChat) return;
    const { booking } = pendingPaymentChat;

    setCustomerName(booking.contactName);
    setCustomerPhone(booking.contactPhone);
    profileRef.current = { name: booking.contactName, phone: booking.contactPhone };
    setShowProfileBar(false);
    setActiveOrderBanner(pendingPaymentChat);

    const text = buildPaymentChatMessage(pendingPaymentChat);
    const paymentChat = pendingPaymentChat;
    threadReadyRef.current = null; // refresh name/phone on the thread
    postMessage(text, undefined, `pay_${booking.bookingCode}`)
      .catch((err) => setImageError(err instanceof Error ? err.message : String(err)))
      .finally(() => {
        // The database trigger normally posts the consultant reply within a second.
        // If it has not arrived (trigger not installed / offline), show it locally.
        window.setTimeout(() => {
          setMessages((prev) => {
            const replied = prev.some(
              (m) => m.sender === 'admin' && m.text?.includes(`#${booking.bookingCode}`)
            );
            if (replied) return prev;
            return [
              ...prev,
              {
                id: `local_auto_pay_${booking.bookingCode}`,
                sessionId,
                sender: 'admin',
                senderName: 'Tư vấn viên ABAY',
                text: buildPaymentAutoReply(paymentChat, hotline),
                timestamp: new Date().toISOString(),
              },
            ];
          });
        }, 2500);
      });

    onConsumePendingPaymentChat?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingPaymentChat, onConsumePendingPaymentChat]);

  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isOpen]);

  const syncProfileToServer = () => {
    threadReadyRef.current = null;
    void ensureReady().catch(() => {});
    setShowProfileBar(false);
  };

  const handleSelectImageFile = async (file: File) => {
    setImageError('');
    setProcessingImage(true);
    try {
      const dataUrl = await fileToChatImageDataUrl(file);
      setPendingImage(dataUrl);
    } catch (err) {
      setImageError(
        err instanceof Error
          ? err.message
          : isVi
            ? 'Không thể tải hình ảnh này.'
            : 'Unable to load this image.'
      );
    } finally {
      setProcessingImage(false);
    }
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (file) {
      void handleSelectImageFile(file);
    }
  };

  const handleInputPaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    const items = Array.from(e.clipboardData?.items ?? []);
    const imageItem = items.find((item) => item.type.startsWith('image/'));
    if (!imageItem) return;
    const file = imageItem.getAsFile();
    if (!file) return;
    e.preventDefault();
    void handleSelectImageFile(file);
  };

  const sendMessageText = (rawText: string, imageDataUrl?: string | null) => {
    const text = rawText.trim();
    const img = imageDataUrl || undefined;
    if (!text && !img) return;
    postMessage(text, img).catch((err) => {
      setDraft(text);
      setImageError(
        (isVi ? 'Gửi tin nhắn thất bại: ' : 'Failed to send: ') +
          (err instanceof Error ? err.message : String(err))
      );
    });
    setDraft('');
    setPendingImage(null);
    setImageError('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sendMessageText(draft, pendingImage);
  };

  const cleanTel = hotline.replace(/\s+/g, '');

  return (
    <div className="fixed bottom-4 right-4 z-40 flex flex-col items-end">
      {isOpen && (
        <div className="mb-3 w-[calc(100vw-2rem)] sm:w-[390px] h-[510px] max-h-[80vh] bg-white rounded-xl shadow-2xl border border-slate-200 flex flex-col overflow-hidden">
          {/* Header */}
          <div className="bg-gradient-to-r from-[#0c4da2] to-[#1662b8] text-white px-4 py-3 flex items-center justify-between gap-2 shrink-0">
            <div className="min-w-0">
              <div className="flex items-center gap-2 font-bold text-sm">
                <MessageCircle className="w-4 h-4 shrink-0" />
                <span className="truncate">
                  {isVi ? 'Chat trực tiếp với ABAY' : 'Live Support ABAY'}
                </span>
              </div>
              <div className="flex items-center gap-1.5 text-[11px] text-blue-100 mt-0.5">
                <span
                  className={`w-2 h-2 rounded-full shrink-0 ${
                    adminOnline ? 'bg-emerald-400' : 'bg-amber-300'
                  }`}
                />
                <span className="truncate">
                  {adminOnline
                    ? isVi
                      ? 'Quản trị viên đang trực tuyến'
                      : 'Admin is online'
                    : isVi
                      ? `Hỗ trợ 24/7 · Tổng đài ${hotline}`
                      : `24/7 Support · Hotline ${hotline}`}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => setShowProfileBar((v) => !v)}
                className="p-1.5 rounded hover:bg-white/15 text-blue-100 hover:text-white cursor-pointer"
                title={isVi ? 'Thông tin liên hệ của bạn' : 'Your contact info'}
                aria-label="Thông tin liên hệ"
              >
                <User className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onToggleOpen(false)}
                className="p-1.5 rounded hover:bg-white/15 text-white cursor-pointer"
                aria-label="Đóng khung chat"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Active Payment Redirect Context Banner */}
          {activeOrderBanner && (
            <div className="bg-emerald-50 border-b border-emerald-200 px-3.5 py-2.5 text-xs shrink-0">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-start gap-2 min-w-0">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <div className="min-w-0">
                    <div className="font-bold text-emerald-900">
                      Thanh toán đơn #{activeOrderBanner.booking.bookingCode} ·{' '}
                      <span className="text-[#e84e0f] font-tabular">
                        {formatVnd(activeOrderBanner.booking.totalAmount)}
                      </span>
                    </div>
                    <div className="text-[11px] text-emerald-800 truncate">
                      {activeOrderBanner.paymentMethodLabel}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveOrderBanner(null)}
                  className="text-emerald-700 hover:text-emerald-950 p-0.5 cursor-pointer shrink-0"
                  aria-label="Ẩn thông báo đơn"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* Customer Profile Quick Strip */}
          {showProfileBar && (
            <div className="bg-[#f4f7fb] border-b border-slate-200 px-3 py-2.5 text-xs space-y-2 shrink-0">
              <div className="text-[11px] font-semibold text-slate-600">
                {isVi
                  ? 'Để lại tên & SĐT để nhân viên ABAY tiện hỗ trợ:'
                  : 'Optional contact details for faster assistance:'}
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder={isVi ? 'Họ tên của bạn' : 'Your name'}
                  className="bg-white border border-slate-300 rounded px-2.5 py-1.5 text-xs focus:outline-none focus:border-[#0c4da2]"
                />
                <input
                  type="tel"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder={isVi ? 'Số điện thoại' : 'Phone number'}
                  className="bg-white border border-slate-300 rounded px-2.5 py-1.5 text-xs focus:outline-none focus:border-[#0c4da2]"
                />
              </div>
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={syncProfileToServer}
                  className="px-3 py-1 rounded bg-[#0c4da2] hover:bg-[#0a3d82] text-white font-semibold text-[11px] cursor-pointer"
                >
                  {isVi ? 'Cập nhật thông tin' : 'Save info'}
                </button>
              </div>
            </div>
          )}

          {/* Message Stream */}
          <div className="flex-1 overflow-y-auto p-3.5 space-y-3 bg-[#f7f9fc]">
            {messages.length === 0 ? (
              <div className="space-y-3">
                <div className="bg-white border border-slate-200 rounded-lg p-3 text-xs text-slate-700 leading-relaxed shadow-xs">
                  <div className="font-bold text-[#0c4da2] mb-1">
                    {isVi ? 'Xin chào Quý khách!' : 'Welcome to ABAY.vn!'}
                  </div>
                  <p>
                    {isVi
                      ? 'Nhắn tin trực tiếp tại đây để kết nối với trang Quản trị viên ABAY.vn theo thời gian thực, hoặc gọi nhanh '
                      : 'Send a message here to chat live with ABAY.vn administrators, or call '}
                    <a
                      href={`tel:${cleanTel}`}
                      className="font-bold text-[#e84e0f] hover:underline font-tabular"
                    >
                      {hotline}
                    </a>
                    .
                  </p>
                </div>

                <div className="space-y-1.5">
                  <div className="text-[11px] font-semibold text-slate-500">
                    {isVi ? 'Gợi ý bắt đầu nhanh:' : 'Quick topics:'}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {QUICK_PROMPTS.map((q) => (
                      <button
                        key={q}
                        type="button"
                        onClick={() => sendMessageText(q)}
                        disabled={!chatReady}
                        className="text-left text-[11px] px-2.5 py-1.5 rounded border border-blue-200 bg-white hover:bg-blue-50 text-[#0c4da2] font-medium transition-colors cursor-pointer disabled:opacity-50"
                      >
                        {q}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              messages.map((msg) => {
                const isCustomer = msg.sender === 'customer';
                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${isCustomer ? 'items-end' : 'items-start'}`}
                  >
                    <div className="text-[10px] text-slate-500 mb-0.5 px-1">
                      {isCustomer ? msg.senderName || 'Bạn' : msg.senderName} ·{' '}
                      <span className="font-tabular">{formatMessageTime(msg.timestamp)}</span>
                    </div>
                    <div
                      className={`max-w-[85%] rounded-lg px-3 py-2 text-xs leading-relaxed whitespace-pre-wrap break-words space-y-1.5 ${
                        isCustomer
                          ? 'bg-[#0c4da2] text-white'
                          : 'bg-white border border-slate-200 text-slate-800 shadow-xs'
                      }`}
                    >
                      {msg.imageDataUrl && (
                        <button
                          type="button"
                          onClick={() => setLightboxUrl(msg.imageDataUrl ?? null)}
                          className="block rounded overflow-hidden border border-black/10 focus:outline-none cursor-zoom-in"
                          title={isVi ? 'Nhấn để phóng to ảnh' : 'Click to enlarge'}
                        >
                          <img
                            src={msg.imageDataUrl}
                            alt={isVi ? 'Hình ảnh đính kèm' : 'Chat attachment'}
                            className="max-w-full max-h-52 object-contain bg-white"
                          />
                        </button>
                      )}
                      {msg.text && <div>{msg.text}</div>}
                    </div>
                  </div>
                );
              })
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Pending Image Preview / Upload Error */}
          {(pendingImage || imageError || processingImage) && (
            <div className="px-3 py-2 bg-[#f4f7fb] border-t border-slate-200 shrink-0 space-y-1.5">
              {processingImage && (
                <div className="text-[11px] text-slate-600">
                  {isVi ? 'Đang xử lý hình ảnh...' : 'Processing image...'}
                </div>
              )}
              {imageError && (
                <div className="text-[11px] text-red-600 font-medium flex items-center justify-between gap-2">
                  <span>{imageError}</span>
                  <button
                    type="button"
                    onClick={() => setImageError('')}
                    className="text-slate-500 hover:text-slate-800 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
              {pendingImage && (
                <div className="flex items-center gap-2.5">
                  <div className="relative inline-block">
                    <img
                      src={pendingImage}
                      alt="Ảnh đính kèm"
                      className="h-14 w-14 object-cover rounded border border-slate-300 bg-white"
                    />
                    <button
                      type="button"
                      onClick={() => setPendingImage(null)}
                      className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-red-600 text-white flex items-center justify-center shadow cursor-pointer hover:bg-red-700"
                      title={isVi ? 'Bỏ ảnh' : 'Remove image'}
                      aria-label="Bỏ ảnh"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                  <div className="text-[11px] text-slate-600">
                    {isVi
                      ? 'Ảnh đã sẵn sàng gửi (có thể nhập thêm ghi chú bên dưới).'
                      : 'Image ready to send.'}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Input Bar */}
          <form
            onSubmit={handleSubmit}
            className="p-2.5 bg-white border-t border-slate-200 flex items-center gap-1.5 shrink-0"
          >
            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif"
              onChange={handleFileInputChange}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={!chatReady || processingImage}
              className="p-2 rounded-md border border-slate-300 bg-slate-50 hover:bg-blue-50 hover:border-[#0c4da2] text-[#0c4da2] disabled:opacity-50 transition-colors cursor-pointer shrink-0"
              title={isVi ? 'Gửi hình ảnh (ảnh chuyển khoản, CCCD...)' : 'Attach image'}
              aria-label="Gửi hình ảnh"
            >
              <ImagePlus className="w-4 h-4" />
            </button>
            <input
              ref={inputRef}
              type="text"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onPaste={handleInputPaste}
              placeholder={
                wsConnected
                  ? isVi
                    ? 'Nhập tin nhắn hoặc dán ảnh...'
                    : 'Type a message or paste image...'
                  : isVi
                    ? 'Đang kết nối máy chủ chat...'
                    : 'Connecting chat server...'
              }
              disabled={!chatReady}
              className="flex-1 min-w-0 border border-slate-300 rounded-md px-3 py-2 text-xs focus:outline-none focus:border-[#0c4da2] disabled:bg-slate-50"
            />
            <button
              type="submit"
              disabled={!chatReady || (!draft.trim() && !pendingImage)}
              className="px-3 py-2 rounded-md bg-[#f58220] hover:bg-[#e84e0f] disabled:opacity-50 text-white font-bold text-xs flex items-center gap-1 transition-colors cursor-pointer shrink-0"
              aria-label="Gửi tin nhắn"
            >
              <Send className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{isVi ? 'Gửi' : 'Send'}</span>
            </button>
          </form>
        </div>
      )}

      {lightboxUrl && (
        <div
          className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
          onClick={() => setLightboxUrl(null)}
        >
          <div
            className="relative max-w-3xl max-h-[90vh]"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setLightboxUrl(null)}
              className="absolute -top-3 -right-3 w-8 h-8 rounded-full bg-white text-slate-900 shadow-lg flex items-center justify-center cursor-pointer hover:bg-slate-100"
              aria-label="Đóng ảnh"
            >
              <X className="w-4 h-4" />
            </button>
            <img
              src={lightboxUrl}
              alt="Xem ảnh lớn"
              className="max-w-full max-h-[85vh] rounded-lg object-contain bg-white"
            />
          </div>
        </div>
      )}

      {/* Floating Compact Launcher */}
      <div className="flex items-center gap-2">
        {!isOpen && (
          <a
            href={`tel:${cleanTel}`}
            className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2.5 rounded-lg bg-white border border-slate-200 shadow-lg text-xs font-extrabold text-[#e84e0f] hover:border-[#e84e0f] transition-colors font-tabular"
            title={`Gọi tổng đài ${hotline}`}
          >
            <Phone className="w-3.5 h-3.5" />
            <span>{hotline}</span>
          </a>
        )}
        <button
          type="button"
          onClick={() => onToggleOpen(!isOpen)}
          className="relative inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-gradient-to-b from-[#1662b8] to-[#0a418a] hover:from-[#1b70cf] hover:to-[#0c4da2] text-white font-bold text-xs shadow-lg border border-white/20 transition-all cursor-pointer"
        >
          <MessageCircle className="w-4 h-4 shrink-0" />
          <span>{isVi ? 'Chat trực tiếp' : 'Live Chat'}</span>
          <span
            className={`w-2 h-2 rounded-full ${
              adminOnline ? 'bg-emerald-400' : 'bg-amber-300'
            }`}
          />
          {unreadCount > 0 && (
            <span className="ml-0.5 px-1.5 py-0.5 rounded bg-[#e84e0f] text-white text-[10px] font-extrabold font-tabular leading-none">
              {unreadCount}
            </span>
          )}
        </button>
      </div>
    </div>
  );
};
