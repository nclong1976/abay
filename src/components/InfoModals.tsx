import React, { useEffect, useState } from 'react';
import { Check, Copy, MapPin, Phone, Search, X } from 'lucide-react';
import { ASSETS, BANK_ACCOUNTS, DEFAULT_SITE_CONFIG, formatVnd } from '../data/abayData';
import { BookingRecord, PromoBanner, SiteConfig } from '../types/flight';
import { lookupBookings } from '../lib/customerApi';
import { baggageLabel, formatDob } from '../utils/passenger';

export type ActiveModalType =
  | null
  | 'bookings'
  | 'bank'
  | 'guide'
  | 'about'
  | 'contact'
  | 'payment'
  | 'map-han'
  | 'map-sgn'
  | 'promo'
  | 'reviews';

interface InfoModalsProps {
  activeModal: ActiveModalType;
  selectedPromo: PromoBanner | null;
  bookings: BookingRecord[];
  siteConfig?: SiteConfig;
  onClose: () => void;
  onApplyPromoRoute: (promo: PromoBanner) => void;
}

export const InfoModals: React.FC<InfoModalsProps> = ({
  activeModal,
  selectedPromo,
  bookings,
  siteConfig = DEFAULT_SITE_CONFIG,
  onClose,
  onApplyPromoRoute,
}) => {
  const [lookupCode, setLookupCode] = useState('');
  const [serverLookupResults, setServerLookupResults] = useState<BookingRecord[]>([]);
  const [copiedAcc, setCopiedAcc] = useState<string | null>(null);

  const hotline = siteConfig.hotline || DEFAULT_SITE_CONFIG.hotline;

  useEffect(() => {
    if (activeModal !== 'bookings') return;
    const q = lookupCode.trim();
    if (q.length < 4) {
      setServerLookupResults([]);
      return;
    }
    const timer = window.setTimeout(async () => {
      try {
        setServerLookupResults(await lookupBookings(q));
      } catch {
        // ignore network errors
      }
    }, 250);
    return () => window.clearTimeout(timer);
  }, [activeModal, lookupCode]);

  if (!activeModal) return null;

  const copyText = (text: string) => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(text).catch(() => {});
    }
    setCopiedAcc(text);
    window.setTimeout(() => setCopiedAcc(null), 1800);
  };

  const mergedBookings = (() => {
    const map = new Map<string, BookingRecord>();
    for (const b of bookings) map.set(b.bookingCode, b);
    for (const b of serverLookupResults) map.set(b.bookingCode, b);
    return Array.from(map.values());
  })();

  const filteredBookings = mergedBookings.filter((b) =>
    lookupCode.trim()
      ? b.bookingCode.toLowerCase().includes(lookupCode.trim().toLowerCase()) ||
        b.contactPhone.includes(lookupCode.trim())
      : true
  );

  const modalTitle = (() => {
    switch (activeModal) {
      case 'bookings':
        return 'Xem lại đơn hàng & Tra cứu hóa đơn';
      case 'bank':
        return 'Thông tin chuyển khoản ngân hàng ABAY';
      case 'payment':
        return 'Thanh toán trực tuyến & Các hình thức thanh toán';
      case 'guide':
        return 'Hướng dẫn đặt vé máy bay trực tuyến tại ABAY.vn';
      case 'about':
        return 'Giới thiệu về Công ty TNHH Vé máy bay trực tuyến ABAY';
      case 'contact':
        return 'Liên hệ ABAY.vn (Hỗ trợ 0h-24h không nghỉ)';
      case 'map-han':
        return 'Bản đồ Văn phòng ABAY tại Hà Nội';
      case 'map-sgn':
        return 'Bản đồ Văn phòng ABAY tại TP. Hồ Chí Minh';
      case 'promo':
        return selectedPromo?.title || 'Chi tiết chương trình khuyến mãi';
      default:
        return '';
    }
  })();

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/55 backdrop-blur-[1px] flex items-center justify-center p-3 sm:p-5"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-lg shadow-2xl border border-slate-200 w-full max-w-2xl max-h-[88vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-gradient-to-r from-[#0c4da2] to-[#1662b8] text-white px-5 py-3.5 flex items-center justify-between">
          <h3 className="font-bold text-sm sm:text-base pr-4">{modalTitle}</h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded hover:bg-white/15 cursor-pointer shrink-0"
            aria-label="Đóng"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 overflow-y-auto text-sm text-slate-700 space-y-4">
          {activeModal === 'bookings' && (
            <div className="space-y-4">
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={lookupCode}
                    onChange={(e) => setLookupCode(e.target.value)}
                    placeholder="Nhập mã đặt chỗ (VD: ABAY...) hoặc số điện thoại"
                    className="w-full pl-9 pr-3 py-2 text-xs border border-slate-300 rounded focus:outline-none focus:border-[#0c4da2]"
                  />
                </div>
              </div>

              {filteredBookings.length === 0 ? (
                <div className="p-6 text-center bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-500">
                  {bookings.length === 0
                    ? 'Quý khách chưa có đơn hàng nào trong phiên làm việc này. Hãy tìm kiếm chuyến bay và đặt vé để xem lại đơn hàng tại đây.'
                    : 'Không tìm thấy đơn hàng phù hợp với mã hoặc số điện thoại vừa nhập.'}
                </div>
              ) : (
                <div className="space-y-3">
                  {filteredBookings.map((b) => (
                    <div
                      key={b.bookingCode}
                      className="border border-slate-200 rounded-lg p-3.5 text-xs space-y-1.5 bg-slate-50/70"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-extrabold text-[#0c4da2] text-sm font-mono">
                          #{b.bookingCode}
                        </span>
                        <span className="font-semibold text-emerald-700">
                          {b.status}
                        </span>
                      </div>
                      <div className="font-bold text-slate-900">
                        {b.outboundFlight.fromCity} ({b.outboundFlight.fromCode}) →{' '}
                        {b.outboundFlight.toCity} ({b.outboundFlight.toCode})
                      </div>
                      <div className="text-slate-600">
                        {b.outboundFlight.airlineName} ({b.outboundFlight.flightNumber}) ·{' '}
                        {b.search.departDate} · {b.outboundFlight.departTime}
                      </div>
                      {(b.passengers ?? []).length > 0 && (
                        <ul className="text-slate-600 space-y-0.5">
                          {(b.passengers ?? []).map((p, i) => (
                            <li key={i}>
                              {i + 1}. <strong>{p.fullName}</strong> ({p.type})
                              {p.dateOfBirth ? ` · NS: ${formatDob(p.dateOfBirth)}` : ''}
                              {p.baggage ? ` · Hành lý: ${baggageLabel(p.baggage)}` : ''}
                            </li>
                          ))}
                        </ul>
                      )}
                      <div className="flex justify-between pt-1.5 border-t border-slate-200">
                        <span>
                          Liên hệ: {b.contactName} ({b.contactPhone})
                        </span>
                        <span className="font-extrabold text-[#e84e0f] font-tabular">
                          {formatVnd(b.totalAmount)}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeModal === 'bank' && (
            <div className="space-y-4">
              <p className="text-xs text-slate-600 leading-relaxed">
                Quý khách có thể thanh toán vé máy bay bằng cách chuyển khoản qua Internet Banking,
                ATM hoặc trực tiếp tại quầy giao dịch của các ngân hàng dưới đây. Nội dung chuyển
                khoản vui lòng ghi rõ <strong>Mã đơn hàng + Số điện thoại</strong>.
              </p>
              <div className="flex justify-center p-3 bg-slate-50 border border-slate-200 rounded">
                <img
                  src={ASSETS.bankLogos}
                  alt="Các ngân hàng liên kết ABAY"
                  className="max-h-24 w-auto object-contain"
                />
              </div>
              <div className="space-y-2.5">
                {(siteConfig.bankAccounts && siteConfig.bankAccounts.length > 0
                  ? siteConfig.bankAccounts
                  : BANK_ACCOUNTS
                ).map((acc) => (
                  <div
                    key={acc.id || acc.accountNumber}
                    className="border border-slate-200 rounded-md p-3 flex flex-wrap items-center justify-between gap-2 text-xs"
                  >
                    <div>
                      <div className="font-bold text-[#0c4da2]">{acc.bank}</div>
                      <div className="text-slate-500">{acc.branch}</div>
                      <div className="text-slate-700 mt-0.5">Chủ TK: {acc.holder}</div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-sm text-slate-900">
                        {acc.accountNumber}
                      </span>
                      <button
                        type="button"
                        onClick={() => copyText(acc.accountNumber)}
                        className="px-2.5 py-1 rounded border border-slate-300 hover:bg-slate-100 text-xs flex items-center gap-1 cursor-pointer"
                      >
                        {copiedAcc === acc.accountNumber ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-emerald-600" />
                            <span>Đã chép</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            <span>Sao chép</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeModal === 'payment' && (
            <div className="space-y-3 text-xs leading-relaxed">
              <p>
                ABAY hỗ trợ đa dạng kênh thanh toán linh hoạt 24/7 giúp Quý khách giữ vé giá rẻ
                tức thì:
              </p>
              <ul className="space-y-2.5">
                <li className="flex items-start gap-3 p-2.5 border border-slate-200 rounded">
                  <img src={ASSETS.iconQR} alt="" className="w-8 h-8 object-contain" />
                  <div>
                    <strong>Thanh toán QR Code:</strong> Hỗ trợ quét mã VietQR trên ứng dụng tất cả
                    ngân hàng và ví điện tử tại Việt Nam.
                  </div>
                </li>
                <li className="flex items-start gap-3 p-2.5 border border-slate-200 rounded">
                  <img src={ASSETS.iconCard} alt="" className="w-8 h-8 object-contain" />
                  <div>
                    <strong>Cổng ZaloPay & OnePay:</strong> Thanh toán trực tuyến bằng thẻ ATM nội
                    địa, Visa, Mastercard, JCB.
                  </div>
                </li>
                <li className="flex items-start gap-3 p-2.5 border border-slate-200 rounded">
                  <img src={ASSETS.payoo} alt="" className="w-8 h-8 object-contain" />
                  <div>
                    <strong>Điểm giao dịch Payoo:</strong> Đóng tiền mặt tại hơn 10.000 cửa hàng
                    tiện lợi gần nhà (Circle K, WinMart+, FPT Shop...).
                  </div>
                </li>
              </ul>
            </div>
          )}

          {activeModal === 'guide' && (
            <div className="space-y-3 text-xs leading-relaxed">
              <div className="p-3 bg-blue-50 border border-blue-100 rounded text-[#0c4da2] font-semibold">
                Đặt vé máy bay tự động chỉ trong 3 phút tại ABAY.vn:
              </div>
              <ol className="list-decimal pl-5 space-y-2">
                <li>
                  <strong>Bước 1 — Tìm chuyến bay:</strong> Chọn Điểm đi, Điểm đến, Ngày đi, Ngày
                  về (nếu khứ hồi) và số lượng hành khách rồi bấm <em>Tìm chuyến bay</em>.
                </li>
                <li>
                  <strong>Bước 2 — So sánh & Chọn vé:</strong> Hệ thống hiển thị danh sách chuyến
                  bay của Vietnam Airlines, Vietjet Air, Bamboo, Vietravel và Sun Phú Quốc Airways
                  sắp xếp từ giá rẻ nhất.
                </li>
                <li>
                  <strong>Bước 3 — Nhập thông tin hành khách:</strong> Điền chính xác họ tên theo
                  CCCD hoặc Hộ chiếu, số điện thoại và email liên hệ.
                </li>
                <li>
                  <strong>Bước 4 — Thanh toán & Nhận vé:</strong> Chọn hình thức thanh toán phù hợp
                  và nhận mã đặt chỗ điện tử qua SMS/Email.
                </li>
              </ol>
            </div>
          )}

          {activeModal === 'about' && (
            <div className="space-y-3 text-xs leading-relaxed">
              <div className="flex items-center gap-3 pb-3 border-b border-slate-200">
                <img src={ASSETS.logo} alt="ABAY.vn" className="h-10 w-auto" />
                <div>
                  <div className="font-bold text-sm text-[#0c4da2]">
                    Công ty TNHH Vé máy bay trực tuyến ABAY
                  </div>
                  <div className="text-slate-500">Số ĐKKD 0105795184 · Thành lập từ 2012</div>
                </div>
              </div>
              <p>
                ABAY.vn là hệ thống đặt vé máy bay trực tuyến hàng đầu Việt Nam, kết nối trực tiếp
                với các hãng hàng không nội địa (Vietnam Airlines, Vietjet Air, Bamboo Airways,
                Pacific Airlines, Vietravel Airlines, Sun Phú Quốc Airways) và hàng trăm hãng hàng
                không quốc tế.
              </p>
              <p>
                Với phương châm đặt trải nghiệm khách hàng lên hàng đầu, đội ngũ tư vấn viên của
                ABAY làm việc liên tục <strong>0h - 24h tất cả các ngày trong tuần</strong> (kể cả
                Chủ nhật và ngày lễ Tết) qua tổng đài <strong>{hotline}</strong>.
              </p>
            </div>
          )}

          {activeModal === 'contact' && (
            <div className="space-y-4 text-xs">
              <div className="p-3.5 rounded-lg bg-amber-50 border border-amber-200 flex items-center gap-3">
                <Phone className="w-5 h-5 text-[#e84e0f] shrink-0" />
                <div>
                  <div className="font-bold text-slate-900">
                    Tổng đài hỗ trợ 24/7: <span className="text-[#e84e0f]">{hotline}</span>
                  </div>
                  <div className="text-slate-600">
                    Email: {siteConfig.email} · Tel: {hotline} · Fax: (+84) 24 3533 5403
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="border border-slate-200 rounded-lg overflow-hidden">
                  <img
                    src={ASSETS.mapHaNoi}
                    alt="Văn phòng Hà Nội"
                    className="w-full h-36 object-cover"
                  />
                  <div className="p-3">
                    <div className="font-bold text-[#0c4da2]">ABAY TẠI HÀ NỘI</div>
                    <div className="text-slate-600 mt-1 flex items-start gap-1">
                      <MapPin className="w-3.5 h-3.5 text-[#e84e0f] shrink-0 mt-0.5" />
                      <span>{siteConfig.hanoiAddress}</span>
                    </div>
                  </div>
                </div>

                <div className="border border-slate-200 rounded-lg overflow-hidden">
                  <img
                    src={ASSETS.mapSaiGon}
                    alt="Văn phòng TP.HCM"
                    className="w-full h-36 object-cover"
                  />
                  <div className="p-3">
                    <div className="font-bold text-[#0c4da2]">ABAY TẠI TP HỒ CHÍ MINH</div>
                    <div className="text-slate-600 mt-1 flex items-start gap-1">
                      <MapPin className="w-3.5 h-3.5 text-[#e84e0f] shrink-0 mt-0.5" />
                      <span>{siteConfig.saigonAddress}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {(activeModal === 'map-han' || activeModal === 'map-sgn') && (
            <div className="space-y-3 text-xs">
              <img
                src={activeModal === 'map-han' ? ASSETS.mapHaNoi : ASSETS.mapSaiGon}
                alt="Bản đồ văn phòng ABAY"
                className="w-full rounded-lg border border-slate-200 object-contain max-h-80 bg-slate-50"
              />
              <div className="p-3 bg-slate-50 border border-slate-200 rounded space-y-1">
                <div className="font-bold text-[#0c4da2]">
                  {activeModal === 'map-han'
                    ? 'CÔNG TY VÉ MÁY BAY TRỰC TUYẾN ABAY - HÀ NỘI'
                    : 'CÔNG TY VÉ MÁY BAY TRỰC TUYẾN ABAY - TP. HỒ CHÍ MINH'}
                </div>
                <div>
                  Địa chỉ:{' '}
                  <strong>
                    {activeModal === 'map-han'
                      ? siteConfig.hanoiAddress
                      : siteConfig.saigonAddress}
                  </strong>
                </div>
                <div>Giờ mở cửa: 08:00 - 20:00 (Hỗ trợ tổng đài {hotline} từ 0h - 24h)</div>
              </div>
            </div>
          )}

          {activeModal === 'promo' && selectedPromo && (
            <div className="space-y-4 text-xs">
              <img
                src={selectedPromo.image}
                alt={selectedPromo.title}
                className="w-full rounded-lg border border-slate-200 object-cover max-h-64"
              />
              <div className="space-y-2">
                <div className="font-bold text-base text-[#0c4da2]">
                  {selectedPromo.title}
                </div>
                <p className="text-slate-600">{selectedPromo.subtitle}</p>
                <div className="flex flex-wrap gap-3 text-slate-700 bg-slate-50 p-2.5 rounded border border-slate-200">
                  <span>
                    <strong>Hãng khai thác:</strong> {selectedPromo.airline}
                  </span>
                  <span>·</span>
                  <span>
                    <strong>Thời gian:</strong> {selectedPromo.saleWindow}
                  </span>
                </div>
                <ul className="list-disc pl-5 space-y-1 text-slate-700 pt-1">
                  {selectedPromo.highlights.map((h, i) => (
                    <li key={i}>{h}</li>
                  ))}
                </ul>
              </div>
              <div className="flex justify-end pt-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => onApplyPromoRoute(selectedPromo)}
                  className="px-5 py-2 rounded bg-gradient-to-b from-[#ffa016] to-[#e8570c] text-white font-bold cursor-pointer"
                >
                  Tìm vé chặng {selectedPromo.routeFromCode} → {selectedPromo.routeToCode} ngay
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
