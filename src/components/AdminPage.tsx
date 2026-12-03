import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  ClipboardList,
  Globe,
  ImagePlus,
  Landmark,
  Lock,
  LogOut,
  MessageSquare,
  Plus,
  Search,
  Send,
  Settings,
  Trash2,
  UserCheck,
  X,
} from 'lucide-react';
import {
  AIRLINES,
  ASSETS,
  BANK_ACCOUNTS,
  DEFAULT_SITE_CONFIG,
  formatVnd,
} from '../data/abayData';
import {
  AirlineCode,
  BankAccount,
  BookingRecord,
  ChatMessage,
  ChatThread,
  LatestCheapTicket,
  SiteConfig,
} from '../types/flight';
import { fileToChatImageDataUrl } from '../utils/imageUpload';

interface AdminPageProps {
  onNavigateHome: () => void;
  onConfigSaved?: (cfg: SiteConfig) => void;
}

type AdminTab = 'chat' | 'bookings' | 'website';

const QUICK_REPLIES = [
  'Xin chào Quý khách! Nhân viên ABAY đang hỗ trợ trực tiếp cho mình ạ.',
  'Quý khách vui lòng cung cấp chặng bay và ngày dự kiến để ABAY báo giá vé tốt nhất.',
  'Quý khách có thể gọi tổng đài 0989199990 (24/7) hoặc nhắn mã đơn hàng để kiểm tra ngay.',
];

function formatDateTime(iso: string): string {
  try {
    return new Date(iso).toLocaleString('vi-VN', {
      hour: '2-digit',
      minute: '2-digit',
      day: '2-digit',
      month: '2-digit',
    });
  } catch {
    return iso;
  }
}

export const AdminPage: React.FC<AdminPageProps> = ({
  onNavigateHome,
  onConfigSaved,
}) => {
  // Token kept strictly in React state memory (never localStorage/sessionStorage)
  const [token, setToken] = useState<string | null>(null);
  const [checkingStatus, setCheckingStatus] = useState(true);
  const [requiresSetup, setRequiresSetup] = useState(false);

  const [passwordInput, setPasswordInput] = useState('');
  const [confirmPasswordInput, setConfirmPasswordInput] = useState('');
  const [authError, setAuthError] = useState('');
  const [authSubmitting, setAuthSubmitting] = useState(false);

  const [activeTab, setActiveTab] = useState<AdminTab>('chat');
  const [wsConnected, setWsConnected] = useState(false);

  // Live Chat state
  const [threads, setThreads] = useState<ChatThread[]>([]);
  const [onlineSessionIds, setOnlineSessionIds] = useState<string[]>([]);
  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(null);
  const [threadFilter, setThreadFilter] = useState<'all' | 'open' | 'resolved'>('all');
  const [threadSearch, setThreadSearch] = useState('');
  const [replyDraft, setReplyDraft] = useState('');
  const [pendingAdminImage, setPendingAdminImage] = useState<string | null>(null);
  const [adminImageError, setAdminImageError] = useState('');
  const [processingAdminImage, setProcessingAdminImage] = useState(false);
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);

  // Bookings state
  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [bookingSearch, setBookingSearch] = useState('');
  const [bookingStatusFilter, setBookingStatusFilter] = useState<string>('ALL');

  // Website Config state
  const [siteConfigForm, setSiteConfigForm] = useState<SiteConfig>(DEFAULT_SITE_CONFIG);
  const [savingConfig, setSavingConfig] = useState(false);
  const [configToast, setConfigToast] = useState('');

  const wsRef = useRef<WebSocket | null>(null);
  const selectedSessionRef = useRef<string | null>(null);
  const chatEndRef = useRef<HTMLDivElement | null>(null);
  const adminFileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    selectedSessionRef.current = selectedSessionId;
  }, [selectedSessionId]);

  useEffect(() => {
    let active = true;
    fetch('/api/admin/status')
      .then((res) => res.json())
      .then((data: { requiresSetup?: boolean }) => {
        if (!active) return;
        setRequiresSetup(Boolean(data.requiresSetup));
      })
      .catch(() => {})
      .finally(() => {
        if (active) setCheckingStatus(false);
      });
    return () => {
      active = false;
    };
  }, []);

  // Fetch initial dashboard data & connect WebSocket once authenticated
  useEffect(() => {
    if (!token) return;
    let active = true;
    let reconnectTimer: number | null = null;
    let attempt = 0;

    fetch('/api/admin/dashboard', {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then(async (res) => {
        if (res.status === 401) {
          setToken(null);
          return null;
        }
        return res.json();
      })
      .then(
        (
          data: {
            siteConfig?: SiteConfig;
            bookings?: BookingRecord[];
            threads?: ChatThread[];
            onlineSessionIds?: string[];
          } | null
        ) => {
          if (!active || !data) return;
          if (data.siteConfig) setSiteConfigForm(data.siteConfig);
          if (Array.isArray(data.bookings)) setBookings(data.bookings);
          if (Array.isArray(data.threads)) {
            setThreads(data.threads);
            if (!selectedSessionRef.current && data.threads.length > 0) {
              setSelectedSessionId(data.threads[0].sessionId);
            }
          }
          if (Array.isArray(data.onlineSessionIds)) {
            setOnlineSessionIds(data.onlineSessionIds);
          }
        }
      )
      .catch(() => {});

    const connectWs = () => {
      if (!active) return;
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const ws = new WebSocket(`${protocol}//${window.location.host}/ws`);
      wsRef.current = ws;

      ws.onopen = () => {
        if (!active) return;
        attempt = 0;
        setWsConnected(true);
        ws.send(JSON.stringify({ type: 'admin:auth', token }));
      };

      ws.onmessage = (event) => {
        if (!active) return;
        try {
          const payload = JSON.parse(event.data as string) as {
            type: string;
            threads?: ChatThread[];
            thread?: ChatThread;
            message?: ChatMessage;
            bookings?: BookingRecord[];
            booking?: BookingRecord;
            onlineSessionIds?: string[];
            sessionId?: string;
            customerOnline?: boolean;
            siteConfig?: SiteConfig;
          };

          if (payload.type === 'admin:auth_error') {
            setToken(null);
            setAuthError('Phiên đăng nhập quản trị đã hết hạn, vui lòng đăng nhập lại.');
            return;
          }

          if (payload.type === 'admin:init') {
            if (Array.isArray(payload.threads)) {
              setThreads(payload.threads);
              if (!selectedSessionRef.current && payload.threads.length > 0) {
                setSelectedSessionId(payload.threads[0].sessionId);
              }
            }
            if (Array.isArray(payload.bookings)) {
              setBookings(payload.bookings);
            }
            if (Array.isArray(payload.onlineSessionIds)) {
              setOnlineSessionIds(payload.onlineSessionIds);
            }
          } else if (payload.type === 'chat:message' && payload.thread) {
            const updatedThread = payload.thread;
            setThreads((prev) => {
              const others = prev.filter((t) => t.sessionId !== updatedThread.sessionId);
              return [updatedThread, ...others].sort((a, b) =>
                b.lastActivityAt.localeCompare(a.lastActivityAt)
              );
            });
            if (
              selectedSessionRef.current === updatedThread.sessionId &&
              payload.message?.sender === 'customer'
            ) {
              ws.send(
                JSON.stringify({
                  type: 'admin:mark_read',
                  sessionId: updatedThread.sessionId,
                })
              );
            }
          } else if (payload.type === 'chat:presence' && payload.sessionId) {
            const sid = payload.sessionId;
            setOnlineSessionIds((prev) => {
              if (payload.customerOnline) {
                return prev.includes(sid) ? prev : [...prev, sid];
              }
              return prev.filter((id) => id !== sid);
            });
            if (payload.thread) {
              const incomingThread = payload.thread;
              setThreads((prev) => {
                const exists = prev.some((t) => t.sessionId === incomingThread.sessionId);
                if (!exists) {
                  return [incomingThread, ...prev];
                }
                return prev.map((t) =>
                  t.sessionId === incomingThread.sessionId ? incomingThread : t
                );
              });
              if (!selectedSessionRef.current) {
                setSelectedSessionId(incomingThread.sessionId);
              }
            }
          } else if (payload.type === 'chat:thread_updated' && payload.thread) {
            const updated = payload.thread;
            setThreads((prev) =>
              prev.map((t) => (t.sessionId === updated.sessionId ? updated : t))
            );
          } else if (payload.type === 'booking:created' && payload.booking) {
            const created = payload.booking;
            setBookings((prev) => [
              created,
              ...prev.filter((b) => b.bookingCode !== created.bookingCode),
            ]);
          } else if (payload.type === 'booking:updated' && payload.booking) {
            const updated = payload.booking;
            setBookings((prev) =>
              prev.map((b) => (b.bookingCode === updated.bookingCode ? updated : b))
            );
          } else if (payload.type === 'config:updated' && payload.siteConfig) {
            setSiteConfigForm(payload.siteConfig);
          }
        } catch {
          // ignore malformed events
        }
      };

      ws.onclose = () => {
        if (!active) return;
        setWsConnected(false);
        wsRef.current = null;
        const delay = Math.min(1000 * Math.pow(2, attempt), 10000);
        attempt += 1;
        reconnectTimer = window.setTimeout(connectWs, delay);
      };

      ws.onerror = () => {
        ws.close();
      };
    };

    connectWs();

    return () => {
      active = false;
      if (reconnectTimer !== null) window.clearTimeout(reconnectTimer);
      wsRef.current?.close();
    };
  }, [token]);

  const activeThread = useMemo(
    () => threads.find((t) => t.sessionId === selectedSessionId) ?? null,
    [threads, selectedSessionId]
  );

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeThread?.messages.length, selectedSessionId]);

  const totalUnreadCount = useMemo(
    () => threads.reduce((acc, t) => acc + (t.unreadByAdmin || 0), 0),
    [threads]
  );

  const filteredThreads = useMemo(() => {
    const q = threadSearch.trim().toLowerCase();
    return threads.filter((t) => {
      if (threadFilter !== 'all' && t.status !== threadFilter) return false;
      if (!q) return true;
      return (
        t.customerName.toLowerCase().includes(q) ||
        t.customerPhone.toLowerCase().includes(q) ||
        t.sessionId.toLowerCase().includes(q)
      );
    });
  }, [threads, threadFilter, threadSearch]);

  const filteredBookings = useMemo(() => {
    const q = bookingSearch.trim().toLowerCase();
    return bookings.filter((b) => {
      if (bookingStatusFilter !== 'ALL' && b.status !== bookingStatusFilter) {
        return false;
      }
      if (!q) return true;
      return (
        b.bookingCode.toLowerCase().includes(q) ||
        b.contactName.toLowerCase().includes(q) ||
        b.contactPhone.toLowerCase().includes(q)
      );
    });
  }, [bookings, bookingSearch, bookingStatusFilter]);

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    if (requiresSetup) {
      if (passwordInput.trim().length < 6) {
        setAuthError('Mật khẩu quản trị phải có tối thiểu 6 ký tự.');
        return;
      }
      if (passwordInput !== confirmPasswordInput) {
        setAuthError('Mật khẩu xác nhận không khớp.');
        return;
      }
    }

    setAuthSubmitting(true);
    try {
      const endpoint = requiresSetup ? '/api/admin/setup' : '/api/admin/login';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: passwordInput }),
      });
      const data = (await res.json()) as { token?: string; error?: string };
      if (!res.ok || !data.token) {
        setAuthError(data.error || 'Không thể đăng nhập quản trị.');
        return;
      }
      setRequiresSetup(false);
      setPasswordInput('');
      setConfirmPasswordInput('');
      setToken(data.token);
    } catch {
      setAuthError('Không thể kết nối máy chủ.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleSelectThread = (thread: ChatThread) => {
    setSelectedSessionId(thread.sessionId);
    if (thread.unreadByAdmin > 0) {
      if (wsRef.current?.readyState === WebSocket.OPEN) {
        wsRef.current.send(
          JSON.stringify({ type: 'admin:mark_read', sessionId: thread.sessionId })
        );
      } else if (token) {
        fetch(`/api/admin/chat/${encodeURIComponent(thread.sessionId)}`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ markRead: true }),
        }).catch(() => {});
      }
    }
  };

  const handleSelectAdminImage = async (file: File) => {
    setAdminImageError('');
    setProcessingAdminImage(true);
    try {
      const dataUrl = await fileToChatImageDataUrl(file);
      setPendingAdminImage(dataUrl);
    } catch (err) {
      setAdminImageError(
        err instanceof Error ? err.message : 'Không thể tải hình ảnh này.'
      );
    } finally {
      setProcessingAdminImage(false);
    }
  };

  const handleAdminFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (file) {
      void handleSelectAdminImage(file);
    }
  };

  const handleAdminInputPaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    const items = Array.from(e.clipboardData?.items ?? []);
    const imageItem = items.find((item) => item.type.startsWith('image/'));
    if (!imageItem) return;
    const file = imageItem.getAsFile();
    if (!file) return;
    e.preventDefault();
    void handleSelectAdminImage(file);
  };

  const handleSendReply = (textToSend: string, imageDataUrl?: string | null) => {
    const text = textToSend.trim();
    const img = imageDataUrl || undefined;
    if ((!text && !img) || !selectedSessionId) return;
    const ws = wsRef.current;
    if (!ws || ws.readyState !== WebSocket.OPEN) return;

    const clientMsgId = `a_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    ws.send(
      JSON.stringify({
        type: 'admin:message',
        sessionId: selectedSessionId,
        text,
        imageDataUrl: img,
        clientMsgId,
      })
    );
    setReplyDraft('');
    setPendingAdminImage(null);
    setAdminImageError('');
  };

  const handleToggleThreadStatus = async (thread: ChatThread) => {
    if (!token) return;
    const nextStatus = thread.status === 'open' ? 'resolved' : 'open';
    try {
      const res = await fetch(
        `/api/admin/chat/${encodeURIComponent(thread.sessionId)}`,
        {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ status: nextStatus, markRead: true }),
        }
      );
      if (res.ok) {
        const updated = (await res.json()) as ChatThread;
        setThreads((prev) =>
          prev.map((t) => (t.sessionId === updated.sessionId ? updated : t))
        );
      }
    } catch {
      // ignore error
    }
  };

  const handleUpdateBookingStatus = async (
    bookingCode: string,
    nextStatus: BookingRecord['status']
  ) => {
    if (!token) return;
    try {
      const res = await fetch(
        `/api/admin/bookings/${encodeURIComponent(bookingCode)}`,
        {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ status: nextStatus }),
        }
      );
      if (res.ok) {
        const updated = (await res.json()) as BookingRecord;
        setBookings((prev) =>
          prev.map((b) => (b.bookingCode === updated.bookingCode ? updated : b))
        );
      }
    } catch {
      // ignore error
    }
  };

  const handleSaveSiteConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || savingConfig) return;
    setSavingConfig(true);
    setConfigToast('');
    try {
      const res = await fetch('/api/admin/config', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          ...siteConfigForm,
          bankAccounts: activeBankAccounts,
        }),
      });
      if (res.ok) {
        const updated = (await res.json()) as SiteConfig;
        setSiteConfigForm(updated);
        onConfigSaved?.(updated);
        setConfigToast('Đã lưu và đồng bộ thay đổi lên trang chủ thành công.');
        window.setTimeout(() => setConfigToast(''), 4000);
      } else {
        setConfigToast('Không thể lưu cấu hình. Vui lòng kiểm tra lại.');
      }
    } catch {
      setConfigToast('Lỗi kết nối máy chủ khi lưu cấu hình.');
    } finally {
      setSavingConfig(false);
    }
  };

  const handleAddCheapTicket = () => {
    const newItem: LatestCheapTicket = {
      id: `t_${Date.now()}`,
      fromCity: 'TP Hồ Chí Minh',
      fromCode: 'SGN',
      toCity: 'Đà Nẵng',
      toCode: 'DAD',
      departLabel: '20/12',
      departDateIso: '2026-12-20',
      basePrice: 199000,
      airlineCode: 'VN',
      airlineName: AIRLINES.VN.name,
      airlineIcon: AIRLINES.VN.icon,
    };
    setSiteConfigForm((prev) => ({
      ...prev,
      latestCheapTickets: [...prev.latestCheapTickets, newItem],
    }));
  };

  const handleUpdateCheapTicket = (
    idx: number,
    patch: Partial<LatestCheapTicket>
  ) => {
    setSiteConfigForm((prev) => ({
      ...prev,
      latestCheapTickets: prev.latestCheapTickets.map((item, i) =>
        i === idx ? { ...item, ...patch } : item
      ),
    }));
  };

  const handleRemoveCheapTicket = (idx: number) => {
    setSiteConfigForm((prev) => ({
      ...prev,
      latestCheapTickets: prev.latestCheapTickets.filter((_, i) => i !== idx),
    }));
  };

  const activeBankAccounts =
    siteConfigForm.bankAccounts && siteConfigForm.bankAccounts.length > 0
      ? siteConfigForm.bankAccounts
      : BANK_ACCOUNTS;

  const handleAddBankAccount = () => {
    const newBank: BankAccount = {
      id: `bank_${Date.now()}`,
      bank: 'Ngân hàng TMCP Kỹ Thương Việt Nam (Techcombank)',
      branch: 'Chi nhánh Hà Nội',
      accountNumber: '',
      holder: 'CÔNG TY CP ABAY',
    };
    setSiteConfigForm((prev) => ({
      ...prev,
      bankAccounts: [
        ...(prev.bankAccounts && prev.bankAccounts.length > 0
          ? prev.bankAccounts
          : BANK_ACCOUNTS),
        newBank,
      ],
    }));
  };

  const handleUpdateBankAccount = (idx: number, patch: Partial<BankAccount>) => {
    setSiteConfigForm((prev) => {
      const current =
        prev.bankAccounts && prev.bankAccounts.length > 0
          ? prev.bankAccounts
          : BANK_ACCOUNTS;
      return {
        ...prev,
        bankAccounts: current.map((item, i) =>
          i === idx ? { ...item, ...patch } : item
        ),
      };
    });
  };

  const handleRemoveBankAccount = (idx: number) => {
    setSiteConfigForm((prev) => {
      const current =
        prev.bankAccounts && prev.bankAccounts.length > 0
          ? prev.bankAccounts
          : BANK_ACCOUNTS;
      if (current.length <= 1) return prev;
      return {
        ...prev,
        bankAccounts: current.filter((_, i) => i !== idx),
      };
    });
  };

  // Auth Screen
  if (!token) {
    return (
      <div className="min-h-screen bg-[#f4f6f9] flex flex-col items-center justify-center p-4">
        <div className="w-full max-w-md bg-white rounded-xl border border-slate-200 shadow-lg overflow-hidden">
          <div className="bg-gradient-to-r from-[#0b2545] to-[#0c4da2] text-white px-6 py-5 flex items-center justify-between">
            <div>
              <div className="text-xs uppercase tracking-wider text-blue-200 font-semibold">
                ABAY.vn Console
              </div>
              <h1 className="text-lg font-extrabold mt-0.5">
                {requiresSetup
                  ? 'Thiết lập mật khẩu Quản trị'
                  : 'Đăng nhập Trang Quản trị viên'}
              </h1>
            </div>
            <Lock className="w-7 h-7 text-amber-300 shrink-0" />
          </div>

          <form onSubmit={handleAuthSubmit} className="p-6 space-y-4 text-sm">
            {checkingStatus ? (
              <div className="text-center py-4 text-xs text-slate-500">
                Đang kiểm tra trạng thái hệ thống...
              </div>
            ) : (
              <>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {requiresSetup
                    ? 'Đây là lần truy cập đầu tiên. Vui lòng tạo mật khẩu quản trị (tối thiểu 6 ký tự) để bảo vệ trang quản lý và khung chat.'
                    : 'Nhập mật khẩu quản trị viên để trả lời chat trực tuyến với khách hàng và quản lý nội dung website.'}
                </p>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Mật khẩu quản trị *
                  </label>
                  <input
                    type="password"
                    value={passwordInput}
                    onChange={(e) => setPasswordInput(e.target.value)}
                    placeholder="Nhập mật khẩu..."
                    className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:border-[#0c4da2]"
                    required
                  />
                </div>

                {requiresSetup && (
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Xác nhận mật khẩu *
                    </label>
                    <input
                      type="password"
                      value={confirmPasswordInput}
                      onChange={(e) => setConfirmPasswordInput(e.target.value)}
                      placeholder="Nhập lại mật khẩu..."
                      className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:border-[#0c4da2]"
                      required
                    />
                  </div>
                )}

                {authError && (
                  <div className="text-xs text-red-700 bg-red-50 border border-red-200 rounded px-3 py-2 font-medium">
                    {authError}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={authSubmitting}
                  className="w-full py-2.5 rounded-md bg-[#0c4da2] hover:bg-[#0a3d82] disabled:opacity-60 text-white font-bold text-sm cursor-pointer transition-colors"
                >
                  {authSubmitting
                    ? 'Đang xác thực...'
                    : requiresSetup
                      ? 'Lưu mật khẩu & Vào trang quản trị'
                      : 'Đăng nhập'}
                </button>
              </>
            )}

            <div className="pt-3 border-t border-slate-100 flex justify-between items-center text-xs">
              <a
                href="/"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigateHome();
                }}
                className="text-[#0c4da2] hover:underline font-semibold inline-flex items-center gap-1"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Về trang chủ đặt vé</span>
              </a>
            </div>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f4f6f9] flex flex-col lg:flex-row text-slate-900">
      {/* Left Sidebar (256px) */}
      <aside className="w-full lg:w-64 shrink-0 bg-[#0b2545] text-white flex flex-col justify-between">
        <div>
          <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between lg:block">
            <div className="flex items-center gap-2.5">
              <img
                src={ASSETS.logoSquare}
                alt="ABAY"
                className="w-8 h-8 rounded bg-white p-0.5 object-contain"
              />
              <div>
                <div className="font-extrabold text-sm tracking-wide">ABAY ADMIN</div>
                <div className="text-[11px] text-blue-200">Quản trị & CSKH 24/7</div>
              </div>
            </div>
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                onNavigateHome();
              }}
              className="lg:hidden text-xs text-amber-300 hover:underline font-semibold"
            >
              Về trang chủ
            </a>
          </div>

          <nav className="p-3 flex lg:flex-col gap-1.5 overflow-x-auto">
            <button
              type="button"
              onClick={() => setActiveTab('chat')}
              className={`flex items-center justify-between gap-2.5 px-3.5 py-2.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                activeTab === 'chat'
                  ? 'bg-[#1662b8] text-white'
                  : 'text-blue-100 hover:bg-white/10'
              }`}
            >
              <span className="flex items-center gap-2.5">
                <MessageSquare className="w-4 h-4 shrink-0" />
                <span>Chat trực tiếp</span>
              </span>
              {totalUnreadCount > 0 && (
                <span className="px-1.5 py-0.5 rounded bg-[#e84e0f] text-white text-[10px] font-extrabold font-tabular">
                  {totalUnreadCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('bookings')}
              className={`flex items-center justify-between gap-2.5 px-3.5 py-2.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                activeTab === 'bookings'
                  ? 'bg-[#1662b8] text-white'
                  : 'text-blue-100 hover:bg-white/10'
              }`}
            >
              <span className="flex items-center gap-2.5">
                <ClipboardList className="w-4 h-4 shrink-0" />
                <span>Quản lý đơn hàng</span>
              </span>
              <span className="text-[11px] text-blue-200 font-tabular">
                {bookings.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('website')}
              className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                activeTab === 'website'
                  ? 'bg-[#1662b8] text-white'
                  : 'text-blue-100 hover:bg-white/10'
              }`}
            >
              <Settings className="w-4 h-4 shrink-0" />
              <span>Quản lý trang web</span>
            </button>
          </nav>
        </div>

        <div className="hidden lg:block p-4 border-t border-white/10 space-y-3 text-xs">
          <div className="bg-white/5 rounded-lg p-3 space-y-1.5">
            <div className="flex items-center justify-between text-blue-100">
              <span>Khách đang online:</span>
              <strong className="text-emerald-300 font-tabular">
                {onlineSessionIds.length}
              </strong>
            </div>
            <div className="flex items-center justify-between text-blue-100">
              <span>Tổng đài hiện tại:</span>
              <strong className="text-amber-300 font-tabular">
                {siteConfigForm.hotline}
              </strong>
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                onNavigateHome();
              }}
              className="flex items-center gap-2 px-3 py-2 rounded-lg bg-white/10 hover:bg-white/15 text-blue-50 font-semibold transition-colors"
            >
              <Globe className="w-4 h-4" />
              <span>Xem trang chủ ABAY.vn</span>
            </a>

            <button
              type="button"
              onClick={() => {
                wsRef.current?.close();
                setToken(null);
              }}
              className="flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-red-500/20 text-red-200 font-semibold transition-colors cursor-pointer text-left"
            >
              <LogOut className="w-4 h-4" />
              <span>Đăng xuất</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="bg-white border-b border-slate-200 px-5 py-3 flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wide">
              Trang quản trị ABAY.vn
            </div>
            <h2 className="text-base font-extrabold text-slate-900">
              {activeTab === 'chat'
                ? 'Hỗ trợ khách hàng trực tuyến (Thời gian thực)'
                : activeTab === 'bookings'
                  ? 'Quản lý đơn đặt vé máy bay'
                  : 'Cấu hình nội dung & Tổng đài Website'}
            </h2>
          </div>

          <div className="flex items-center gap-4 text-xs">
            <div className="flex items-center gap-1.5 text-slate-600">
              <span
                className={`w-2 h-2 rounded-full ${
                  wsConnected ? 'bg-emerald-500' : 'bg-amber-400'
                }`}
              />
              <span>{wsConnected ? 'Kết nối thời gian thực' : 'Đang kết nối lại...'}</span>
            </div>
            <button
              type="button"
              onClick={() => {
                wsRef.current?.close();
                setToken(null);
              }}
              className="lg:hidden text-red-600 font-semibold cursor-pointer"
            >
              Đăng xuất
            </button>
          </div>
        </header>

        {/* Tab 1: Live Chat Console */}
        {activeTab === 'chat' && (
          <div className="flex-1 grid grid-cols-1 md:grid-cols-12 min-h-[540px] max-h-[calc(100vh-65px)]">
            {/* Thread List */}
            <div className="md:col-span-4 lg:col-span-4 border-r border-slate-200 bg-white flex flex-col min-h-0">
              <div className="p-3 border-b border-slate-200 space-y-2.5">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={threadSearch}
                    onChange={(e) => setThreadSearch(e.target.value)}
                    placeholder="Tìm tên khách hoặc SĐT..."
                    className="w-full pl-8 pr-3 py-1.5 text-xs border border-slate-300 rounded focus:outline-none focus:border-[#0c4da2]"
                  />
                </div>
                <div className="flex gap-1.5 text-[11px]">
                  {(['all', 'open', 'resolved'] as const).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setThreadFilter(st)}
                      className={`px-2.5 py-1 rounded font-semibold cursor-pointer transition-colors ${
                        threadFilter === st
                          ? 'bg-[#0c4da2] text-white'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      {st === 'all' ? 'Tất cả' : st === 'open' ? 'Đang mở' : 'Đã xử lý'}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
                {filteredThreads.length === 0 ? (
                  <div className="p-6 text-center text-xs text-slate-500">
                    Chưa có cuộc trò chuyện nào từ khách hàng. Khi khách truy cập và mở khung chat trên trang chủ, tin nhắn sẽ xuất hiện ngay tại đây.
                  </div>
                ) : (
                  filteredThreads.map((thread) => {
                    const isSelected = thread.sessionId === selectedSessionId;
                    const isOnline = onlineSessionIds.includes(thread.sessionId);
                    const lastMsg = thread.messages[thread.messages.length - 1];
                    return (
                      <button
                        key={thread.sessionId}
                        type="button"
                        onClick={() => handleSelectThread(thread)}
                        className={`w-full text-left px-4 py-3 transition-colors cursor-pointer ${
                          isSelected ? 'bg-blue-50/80 border-l-4 border-[#0c4da2]' : 'hover:bg-slate-50'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <span
                              className={`w-2 h-2 rounded-full shrink-0 ${
                                isOnline ? 'bg-emerald-500' : 'bg-slate-300'
                              }`}
                              title={isOnline ? 'Đang trực tuyến' : 'Ngoại tuyến'}
                            />
                            <span className="font-bold text-xs text-slate-900 truncate">
                              {thread.customerName || 'Khách hàng'}
                            </span>
                          </div>
                          <span className="text-[10px] text-slate-400 font-tabular shrink-0">
                            {formatDateTime(thread.lastActivityAt)}
                          </span>
                        </div>

                        <div className="flex items-center justify-between gap-2 mt-1">
                          <span className="text-[11px] text-slate-500 truncate">
                            {lastMsg
                              ? `${lastMsg.sender === 'admin' ? 'Bạn: ' : ''}${
                                  lastMsg.text || (lastMsg.imageDataUrl ? '[Hình ảnh]' : '')
                                }`
                              : 'Khách vừa kết nối khung chat'}
                          </span>
                          {thread.unreadByAdmin > 0 && (
                            <span className="px-1.5 py-0.5 rounded bg-[#e84e0f] text-white text-[10px] font-bold font-tabular shrink-0">
                              {thread.unreadByAdmin}
                            </span>
                          )}
                        </div>

                        <div className="flex items-center justify-between mt-1 text-[10px] text-slate-400">
                          <span className="font-tabular">
                            {thread.customerPhone || thread.sessionId.slice(0, 14)}
                          </span>
                          <span
                            className={
                              thread.status === 'resolved'
                                ? 'text-emerald-600 font-semibold'
                                : 'text-amber-600 font-semibold'
                            }
                          >
                            {thread.status === 'resolved' ? 'Đã xử lý' : 'Đang hỗ trợ'}
                          </span>
                        </div>
                      </button>
                    );
                  })
                )}
              </div>
            </div>

            {/* Active Conversation Pane */}
            <div className="md:col-span-8 lg:col-span-8 flex flex-col bg-[#f8fafc] min-h-0">
              {activeThread ? (
                <>
                  <div className="bg-white border-b border-slate-200 px-5 py-3 flex flex-wrap items-center justify-between gap-3 shrink-0">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-sm text-slate-900">
                          {activeThread.customerName || 'Khách hàng'}
                        </span>
                        <span
                          className={`text-[11px] font-semibold px-2 py-0.5 rounded border ${
                            onlineSessionIds.includes(activeThread.sessionId)
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : 'bg-slate-100 text-slate-600 border-slate-200'
                          }`}
                        >
                          {onlineSessionIds.includes(activeThread.sessionId)
                            ? 'Đang trực tuyến'
                            : 'Ngoại tuyến'}
                        </span>
                      </div>
                      <div className="text-xs text-slate-500 mt-0.5 font-tabular">
                        SĐT: {activeThread.customerPhone || 'Chưa cung cấp'} · Mã phiên:{' '}
                        {activeThread.sessionId}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleToggleThreadStatus(activeThread)}
                      className={`px-3 py-1.5 rounded text-xs font-semibold border flex items-center gap-1.5 cursor-pointer transition-colors ${
                        activeThread.status === 'open'
                          ? 'bg-white border-emerald-300 text-emerald-700 hover:bg-emerald-50'
                          : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <UserCheck className="w-3.5 h-3.5" />
                      <span>
                        {activeThread.status === 'open'
                          ? 'Đánh dấu đã xử lý'
                          : 'Mở lại cuộc trò chuyện'}
                      </span>
                    </button>
                  </div>

                  <div className="flex-1 overflow-y-auto p-5 space-y-3">
                    {activeThread.messages.length === 0 ? (
                      <div className="text-center py-10 text-xs text-slate-500">
                        Khách hàng đã mở kết nối. Hãy gửi lời chào hoặc chờ tin nhắn từ khách.
                      </div>
                    ) : (
                      activeThread.messages.map((msg) => {
                        const isAdmin = msg.sender === 'admin';
                        return (
                          <div
                            key={msg.id}
                            className={`flex flex-col ${isAdmin ? 'items-end' : 'items-start'}`}
                          >
                            <div className="text-[11px] text-slate-500 mb-0.5 px-1">
                              {msg.senderName} ·{' '}
                              <span className="font-tabular">
                                {formatDateTime(msg.timestamp)}
                              </span>
                            </div>
                            <div
                              className={`max-w-[75%] rounded-lg px-3.5 py-2.5 text-xs leading-relaxed whitespace-pre-wrap break-words space-y-1.5 ${
                                isAdmin
                                  ? 'bg-[#0c4da2] text-white'
                                  : 'bg-white border border-slate-200 text-slate-800 shadow-xs'
                              }`}
                            >
                              {msg.imageDataUrl && (
                                <button
                                  type="button"
                                  onClick={() => setLightboxUrl(msg.imageDataUrl ?? null)}
                                  className="block rounded overflow-hidden border border-black/10 focus:outline-none cursor-zoom-in"
                                  title="Nhấn để xem ảnh lớn"
                                >
                                  <img
                                    src={msg.imageDataUrl}
                                    alt="Ảnh khách hàng gửi"
                                    className="max-w-full max-h-64 object-contain bg-white"
                                  />
                                </button>
                              )}
                              {msg.text && <div>{msg.text}</div>}
                            </div>
                          </div>
                        );
                      })
                    )}
                    <div ref={chatEndRef} />
                  </div>

                  <div className="bg-white border-t border-slate-200 p-3 space-y-2.5 shrink-0">
                    <div className="flex flex-wrap gap-1.5">
                      {QUICK_REPLIES.map((snippet, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => handleSendReply(snippet)}
                          disabled={!wsConnected}
                          className="text-[11px] px-2.5 py-1 rounded border border-slate-200 bg-slate-50 hover:bg-blue-50 hover:border-blue-200 text-slate-700 cursor-pointer truncate max-w-full"
                        >
                          {snippet}
                        </button>
                      ))}
                    </div>

                    {(pendingAdminImage || adminImageError || processingAdminImage) && (
                      <div className="p-2 rounded bg-[#f4f7fb] border border-slate-200 space-y-1.5">
                        {processingAdminImage && (
                          <div className="text-[11px] text-slate-600">
                            Đang xử lý hình ảnh...
                          </div>
                        )}
                        {adminImageError && (
                          <div className="text-[11px] text-red-600 font-medium flex items-center justify-between gap-2">
                            <span>{adminImageError}</span>
                            <button
                              type="button"
                              onClick={() => setAdminImageError('')}
                              className="text-slate-500 hover:text-slate-800 cursor-pointer"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                        {pendingAdminImage && (
                          <div className="flex items-center gap-2.5">
                            <div className="relative inline-block">
                              <img
                                src={pendingAdminImage}
                                alt="Ảnh chuẩn bị gửi"
                                className="h-14 w-14 object-cover rounded border border-slate-300 bg-white"
                              />
                              <button
                                type="button"
                                onClick={() => setPendingAdminImage(null)}
                                className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-red-600 text-white flex items-center justify-center shadow cursor-pointer hover:bg-red-700"
                                title="Bỏ ảnh"
                              >
                                <X className="w-3 h-3" />
                              </button>
                            </div>
                            <span className="text-[11px] text-slate-600">
                              Ảnh đính kèm đã sẵn sàng gửi cho khách hàng.
                            </span>
                          </div>
                        )}
                      </div>
                    )}

                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        handleSendReply(replyDraft, pendingAdminImage);
                      }}
                      className="flex items-center gap-2"
                    >
                      <input
                        ref={adminFileInputRef}
                        type="file"
                        accept="image/png,image/jpeg,image/webp,image/gif"
                        onChange={handleAdminFileChange}
                        className="hidden"
                      />
                      <button
                        type="button"
                        onClick={() => adminFileInputRef.current?.click()}
                        disabled={!wsConnected || processingAdminImage}
                        className="p-2 rounded-md border border-slate-300 bg-slate-50 hover:bg-blue-50 hover:border-[#0c4da2] text-[#0c4da2] disabled:opacity-50 transition-colors cursor-pointer shrink-0"
                        title="Đính kèm hình ảnh (QR chuyển khoản, mặt vé...)"
                        aria-label="Gửi hình ảnh"
                      >
                        <ImagePlus className="w-4 h-4" />
                      </button>
                      <input
                        type="text"
                        value={replyDraft}
                        onChange={(e) => setReplyDraft(e.target.value)}
                        onPaste={handleAdminInputPaste}
                        placeholder="Nhập nội dung trả lời hoặc dán ảnh..."
                        disabled={!wsConnected}
                        className="flex-1 border border-slate-300 rounded-md px-3.5 py-2 text-xs focus:outline-none focus:border-[#0c4da2]"
                      />
                      <button
                        type="submit"
                        disabled={!wsConnected || (!replyDraft.trim() && !pendingAdminImage)}
                        className="px-4 py-2 rounded-md bg-[#0c4da2] hover:bg-[#0a3d82] disabled:opacity-50 text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer"
                      >
                        <Send className="w-3.5 h-3.5" />
                        <span>Gửi</span>
                      </button>
                    </form>
                  </div>
                </>
              ) : (
                <div className="flex-1 flex items-center justify-center p-8 text-center text-xs text-slate-500">
                  Chọn một cuộc trò chuyện ở danh sách bên trái để nhắn tin trực tiếp với khách hàng.
                </div>
              )}
            </div>
          </div>
        )}

        {/* Tab 2: Bookings Management */}
        {activeTab === 'bookings' && (
          <div className="p-5 space-y-4">
            <div className="bg-white border border-slate-200 rounded-lg p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="relative flex-1 min-w-[220px]">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={bookingSearch}
                  onChange={(e) => setBookingSearch(e.target.value)}
                  placeholder="Tìm mã đặt chỗ (ABAY...), tên hoặc SĐT khách hàng..."
                  className="w-full pl-9 pr-3 py-2 text-xs border border-slate-300 rounded focus:outline-none focus:border-[#0c4da2]"
                />
              </div>

              <select
                value={bookingStatusFilter}
                onChange={(e) => setBookingStatusFilter(e.target.value)}
                className="text-xs border border-slate-300 rounded px-3 py-2 bg-white font-medium"
              >
                <option value="ALL">Tất cả trạng thái</option>
                <option value="Chờ thanh toán">Chờ thanh toán</option>
                <option value="Đã xác nhận">Đã xác nhận</option>
                <option value="Đã xuất vé">Đã xuất vé</option>
                <option value="Đã hủy">Đã hủy</option>
              </select>
            </div>

            <div className="bg-white border border-slate-200 rounded-lg overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#f4f7fb] border-b border-slate-200 text-slate-600 uppercase text-[11px]">
                    <th className="px-4 py-3 font-bold">Mã đơn</th>
                    <th className="px-4 py-3 font-bold">Khách hàng</th>
                    <th className="px-4 py-3 font-bold">Hành trình</th>
                    <th className="px-4 py-3 font-bold">Chuyến bay</th>
                    <th className="px-4 py-3 font-bold">Tổng tiền</th>
                    <th className="px-4 py-3 font-bold">Trạng thái</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredBookings.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                        Chưa có đơn đặt vé nào khớp với điều kiện tìm kiếm.
                      </td>
                    </tr>
                  ) : (
                    filteredBookings.map((b) => (
                      <tr key={b.bookingCode} className="hover:bg-slate-50/70">
                        <td className="px-4 py-3">
                          <div className="font-mono font-bold text-[#0c4da2]">
                            #{b.bookingCode}
                          </div>
                          <div className="text-[11px] text-slate-400 font-tabular">
                            {b.createdAt}
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="font-semibold text-slate-900">
                            {b.contactName}
                          </div>
                          <div className="text-[11px] text-slate-500 font-tabular">
                            {b.contactPhone}
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="font-semibold">
                            {b.outboundFlight.fromCode} → {b.outboundFlight.toCode}
                          </div>
                          <div className="text-[11px] text-slate-500 font-tabular">
                            Đi: {b.search.departDate}
                            {b.search.returnDate ? ` · Về: ${b.search.returnDate}` : ''}
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <div>
                            {b.outboundFlight.airlineName} ({b.outboundFlight.flightNumber})
                          </div>
                          <div className="text-[11px] text-slate-500">
                            Thanh toán: {b.paymentMethod.toUpperCase()}
                          </div>
                        </td>
                        <td className="px-4 py-3 font-extrabold text-[#e84e0f] font-tabular">
                          {formatVnd(b.totalAmount)}
                        </td>
                        <td className="px-4 py-3">
                          <select
                            value={b.status}
                            onChange={(e) =>
                              handleUpdateBookingStatus(
                                b.bookingCode,
                                e.target.value as BookingRecord['status']
                              )
                            }
                            className="border border-slate-300 rounded px-2.5 py-1 text-xs font-semibold bg-white"
                          >
                            <option value="Chờ thanh toán">Chờ thanh toán</option>
                            <option value="Đã xác nhận">Đã xác nhận</option>
                            <option value="Đã xuất vé">Đã xuất vé</option>
                            <option value="Đã hủy">Đã hủy</option>
                          </select>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Tab 3: Website Settings & Content Management */}
        {activeTab === 'website' && (
          <form onSubmit={handleSaveSiteConfig} className="p-5 space-y-6 max-w-5xl">
            {configToast && (
              <div className="flex items-center gap-2 p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold">
                <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
                <span>{configToast}</span>
              </div>
            )}

            {/* General Info */}
            <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
              <h3 className="text-sm font-extrabold text-[#0c4da2] border-b border-slate-200 pb-2.5">
                Thông tin tổng đài & Liên hệ hiển thị trên toàn trang
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Số tổng đài (Hotline)
                  </label>
                  <input
                    type="text"
                    value={siteConfigForm.hotline}
                    onChange={(e) =>
                      setSiteConfigForm((p) => ({ ...p, hotline: e.target.value }))
                    }
                    className="w-full border border-slate-300 rounded px-3 py-2 font-tabular font-bold text-[#e84e0f]"
                    required
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Email liên hệ
                  </label>
                  <input
                    type="email"
                    value={siteConfigForm.email}
                    onChange={(e) =>
                      setSiteConfigForm((p) => ({ ...p, email: e.target.value }))
                    }
                    className="w-full border border-slate-300 rounded px-3 py-2"
                    required
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block font-bold text-slate-700 mb-1">
                    Thông báo giờ làm việc (dải thông báo đầu trang)
                  </label>
                  <input
                    type="text"
                    value={siteConfigForm.workingHoursNotice}
                    onChange={(e) =>
                      setSiteConfigForm((p) => ({
                        ...p,
                        workingHoursNotice: e.target.value,
                      }))
                    }
                    className="w-full border border-slate-300 rounded px-3 py-2"
                    required
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Địa chỉ Văn phòng Hà Nội
                  </label>
                  <input
                    type="text"
                    value={siteConfigForm.hanoiAddress}
                    onChange={(e) =>
                      setSiteConfigForm((p) => ({ ...p, hanoiAddress: e.target.value }))
                    }
                    className="w-full border border-slate-300 rounded px-3 py-2"
                    required
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Địa chỉ Văn phòng TP. Hồ Chí Minh
                  </label>
                  <input
                    type="text"
                    value={siteConfigForm.saigonAddress}
                    onChange={(e) =>
                      setSiteConfigForm((p) => ({ ...p, saigonAddress: e.target.value }))
                    }
                    className="w-full border border-slate-300 rounded px-3 py-2"
                    required
                  />
                </div>
              </div>
            </div>

            {/* Bank Accounts Editor */}
            <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2.5">
                <div className="flex items-center gap-2">
                  <Landmark className="w-4 h-4 text-[#0c4da2]" />
                  <h3 className="text-sm font-extrabold text-[#0c4da2]">
                    Thông tin tài khoản nhận thanh toán ABAY
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={handleAddBankAccount}
                  className="px-3 py-1.5 rounded bg-blue-50 hover:bg-blue-100 text-[#0c4da2] border border-blue-200 text-xs font-bold flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Thêm tài khoản ngân hàng</span>
                </button>
              </div>

              <p className="text-xs text-slate-600">
                Các số tài khoản dưới đây sẽ hiển thị trực tiếp trong trang thanh toán đặt vé và mục Thông tin tài khoản ngân hàng ABAY. Nhấn &ldquo;Lưu &amp; Cập nhật trang web ngay&rdquo; sau khi sửa để áp dụng lập tức.
              </p>

              <div className="space-y-3">
                {activeBankAccounts.map((acc, idx) => (
                  <div
                    key={acc.id || idx}
                    className="border border-slate-200 rounded-lg p-3.5 grid grid-cols-1 md:grid-cols-12 gap-3 items-end text-xs bg-slate-50/60"
                  >
                    <div className="md:col-span-4">
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        Tên ngân hàng
                      </label>
                      <input
                        type="text"
                        value={acc.bank}
                        onChange={(e) =>
                          handleUpdateBankAccount(idx, { bank: e.target.value })
                        }
                        className="w-full bg-white border border-slate-300 rounded px-2.5 py-1.5 font-semibold text-[#0c4da2]"
                        required
                      />
                    </div>
                    <div className="md:col-span-2">
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        Chi nhánh
                      </label>
                      <input
                        type="text"
                        value={acc.branch}
                        onChange={(e) =>
                          handleUpdateBankAccount(idx, { branch: e.target.value })
                        }
                        className="w-full bg-white border border-slate-300 rounded px-2.5 py-1.5"
                      />
                    </div>
                    <div className="md:col-span-3">
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        Số tài khoản nhận tiền *
                      </label>
                      <input
                        type="text"
                        value={acc.accountNumber}
                        onChange={(e) =>
                          handleUpdateBankAccount(idx, {
                            accountNumber: e.target.value,
                          })
                        }
                        placeholder="VD: 0011004056789"
                        className="w-full bg-white border border-slate-300 rounded px-2.5 py-1.5 font-mono font-bold text-[#e84e0f]"
                        required
                      />
                    </div>
                    <div className="md:col-span-2">
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        Chủ tài khoản *
                      </label>
                      <input
                        type="text"
                        value={acc.holder}
                        onChange={(e) =>
                          handleUpdateBankAccount(idx, { holder: e.target.value })
                        }
                        className="w-full bg-white border border-slate-300 rounded px-2.5 py-1.5 font-semibold uppercase"
                        required
                      />
                    </div>
                    <div className="md:col-span-1 flex justify-end">
                      <button
                        type="button"
                        onClick={() => handleRemoveBankAccount(idx)}
                        disabled={activeBankAccounts.length <= 1}
                        className="p-2 rounded border border-red-200 text-red-600 hover:bg-red-50 disabled:opacity-40 cursor-pointer"
                        title="Xóa tài khoản này"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Cheap Tickets Table Editor */}
            <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-200 pb-2.5">
                <h3 className="text-sm font-extrabold text-[#0c4da2]">
                  Bảng &ldquo;Vé máy bay giá rẻ khách đặt mới nhất&rdquo;
                </h3>
                <button
                  type="button"
                  onClick={handleAddCheapTicket}
                  className="px-3 py-1.5 rounded bg-blue-50 hover:bg-blue-100 text-[#0c4da2] border border-blue-200 text-xs font-bold flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Thêm chặng vé</span>
                </button>
              </div>

              <div className="space-y-3">
                {siteConfigForm.latestCheapTickets.map((ticket, idx) => (
                  <div
                    key={ticket.id}
                    className="border border-slate-200 rounded-lg p-3 grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5 items-end text-xs bg-slate-50/50"
                  >
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                        Nơi đi
                      </label>
                      <input
                        type="text"
                        value={ticket.fromCity}
                        onChange={(e) =>
                          handleUpdateCheapTicket(idx, { fromCity: e.target.value })
                        }
                        className="w-full bg-white border border-slate-300 rounded px-2 py-1.5"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                        Mã đi
                      </label>
                      <input
                        type="text"
                        value={ticket.fromCode}
                        onChange={(e) =>
                          handleUpdateCheapTicket(idx, {
                            fromCode: e.target.value.toUpperCase().slice(0, 3),
                          })
                        }
                        className="w-full bg-white border border-slate-300 rounded px-2 py-1.5 font-mono uppercase"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                        Nơi đến
                      </label>
                      <input
                        type="text"
                        value={ticket.toCity}
                        onChange={(e) =>
                          handleUpdateCheapTicket(idx, { toCity: e.target.value })
                        }
                        className="w-full bg-white border border-slate-300 rounded px-2 py-1.5"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                        Mã đến
                      </label>
                      <input
                        type="text"
                        value={ticket.toCode}
                        onChange={(e) =>
                          handleUpdateCheapTicket(idx, {
                            toCode: e.target.value.toUpperCase().slice(0, 3),
                          })
                        }
                        className="w-full bg-white border border-slate-300 rounded px-2 py-1.5 font-mono uppercase"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                        Ngày bay
                      </label>
                      <input
                        type="text"
                        value={ticket.departLabel}
                        onChange={(e) =>
                          handleUpdateCheapTicket(idx, { departLabel: e.target.value })
                        }
                        className="w-full bg-white border border-slate-300 rounded px-2 py-1.5"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                        Giá cơ bản (đ)
                      </label>
                      <input
                        type="number"
                        value={ticket.basePrice}
                        onChange={(e) =>
                          handleUpdateCheapTicket(idx, {
                            basePrice: Math.max(0, Number(e.target.value) || 0),
                          })
                        }
                        className="w-full bg-white border border-slate-300 rounded px-2 py-1.5 font-tabular font-bold text-[#e84e0f]"
                      />
                    </div>
                    <div className="flex items-center gap-1.5">
                      <select
                        value={ticket.airlineCode}
                        onChange={(e) => {
                          const code = e.target.value as AirlineCode;
                          const info = AIRLINES[code];
                          handleUpdateCheapTicket(idx, {
                            airlineCode: code,
                            airlineName: info.name,
                            airlineIcon: info.icon,
                          });
                        }}
                        className="flex-1 bg-white border border-slate-300 rounded px-2 py-1.5"
                      >
                        <option value="VN">VN</option>
                        <option value="VJ">VJ</option>
                        <option value="VU">VU</option>
                        <option value="9G">9G</option>
                        <option value="QH">QH</option>
                        <option value="BL">BL</option>
                      </select>
                      <button
                        type="button"
                        onClick={() => handleRemoveCheapTicket(idx)}
                        className="p-1.5 rounded border border-red-200 text-red-600 hover:bg-red-50 cursor-pointer"
                        title="Xóa chặng vé"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Promo Banners Editor */}
            <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
              <h3 className="text-sm font-extrabold text-[#0c4da2] border-b border-slate-200 pb-2.5">
                Banner khuyến mãi trang chủ
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                {siteConfigForm.promoBanners.map((banner, idx) => (
                  <div
                    key={banner.id}
                    className="border border-slate-200 rounded-lg p-3 space-y-2.5 bg-slate-50/50"
                  >
                    <img
                      src={banner.image}
                      alt={banner.title}
                      className="w-full h-24 object-cover rounded border border-slate-200"
                    />
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        Tiêu đề khuyến mãi
                      </label>
                      <input
                        type="text"
                        value={banner.title}
                        onChange={(e) =>
                          setSiteConfigForm((p) => ({
                            ...p,
                            promoBanners: p.promoBanners.map((b, i) =>
                              i === idx ? { ...b, title: e.target.value } : b
                            ),
                          }))
                        }
                        className="w-full bg-white border border-slate-300 rounded px-2.5 py-1.5"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        Mô tả ngắn
                      </label>
                      <input
                        type="text"
                        value={banner.subtitle}
                        onChange={(e) =>
                          setSiteConfigForm((p) => ({
                            ...p,
                            promoBanners: p.promoBanners.map((b, i) =>
                              i === idx ? { ...b, subtitle: e.target.value } : b
                            ),
                          }))
                        }
                        className="w-full bg-white border border-slate-300 rounded px-2.5 py-1.5"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={savingConfig}
                className="px-6 py-2.5 rounded-md bg-gradient-to-b from-[#ffa016] to-[#e8570c] hover:from-[#ffad2f] hover:to-[#d94d05] disabled:opacity-60 text-white font-extrabold text-sm shadow cursor-pointer"
              >
                {savingConfig
                  ? 'Đang lưu cấu hình...'
                  : 'Lưu & Cập nhật trang web ngay'}
              </button>
            </div>
          </form>
        )}
      </div>

      {lightboxUrl && (
        <div
          className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
          onClick={() => setLightboxUrl(null)}
        >
          <div
            className="relative max-w-4xl max-h-[90vh]"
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
              alt="Ảnh trong cuộc trò chuyện"
              className="max-w-full max-h-[85vh] rounded-lg object-contain bg-white"
            />
          </div>
        </div>
      )}
    </div>
  );
};
