import React, { useState } from 'react';
import { ChevronDown, LogOut, Menu, UserCircle2, X } from 'lucide-react';
import type { CustomerProfile } from '../lib/customerAuth';
import { ASSETS, DEFAULT_HOTLINE } from '../data/abayData';
import { AirlineCode, Language } from '../types/flight';

interface HeaderNavProps {
  lang: Language;
  hotline?: string;
  onChangeLang: (lang: Language) => void;
  onSelectDestination: (code: string, city: string, isInternational?: boolean) => void;
  onFilterAirline: (airline: AirlineCode) => void;
  onOpenModal: (
    modal:
      | 'bookings'
      | 'bank'
      | 'guide'
      | 'about'
      | 'contact'
      | 'payment'
  ) => void;
  bookingCount: number;
  customer?: CustomerProfile | null;
  onLogout?: () => void;
  onOpenProfile?: () => void;
}

const DOMESTIC_LINKS = [
  { label: 'Vé máy bay đi Hà Nội', code: 'HAN', city: 'Hà Nội' },
  { label: 'Vé máy bay đi Sài Gòn', code: 'SGN', city: 'Tp Hồ Chí Minh' },
  { label: 'Vé máy bay đi Đà Nẵng', code: 'DAD', city: 'Đà Nẵng' },
  { label: 'Vé máy bay đi Nha Trang', code: 'CXR', city: 'Nha Trang' },
  { label: 'Vé máy bay đi Huế', code: 'HUI', city: 'Huế' },
  { label: 'Vé máy bay đi Đà Lạt', code: 'DLI', city: 'Đà Lạt' },
  { label: 'Vé máy bay đi Phú Quốc', code: 'PQC', city: 'Phú Quốc' },
  { label: 'Vé máy bay đi Vinh', code: 'VII', city: 'Vinh' },
  { label: 'Vé máy bay đi Cần Thơ', code: 'VCA', city: 'Cần Thơ' },
  { label: 'Vé máy bay đi Hải Phòng', code: 'HPH', city: 'Hải Phòng' },
  { label: 'Vé máy bay đi Buôn Mê Thuột', code: 'BMV', city: 'Buôn Mê Thuột' },
  { label: 'Vé máy bay đi Quy Nhơn', code: 'UIH', city: 'Quy Nhơn' },
];

const INTERNATIONAL_LINKS = [
  { label: 'Vé máy bay đi Mỹ (Los Angeles)', code: 'LAX', city: 'Los Angeles' },
  { label: 'Vé máy bay đi Úc (Sydney)', code: 'SYD', city: 'Sydney' },
  { label: 'Vé máy bay đi Singapore', code: 'SIN', city: 'Singapore' },
  { label: 'Vé máy bay đi Thái Lan (Bangkok)', code: 'BKK', city: 'Bangkok' },
  { label: 'Vé máy bay đi Nhật Bản (Tokyo)', code: 'NRT', city: 'Tokyo Narita' },
  { label: 'Vé máy bay đi Hàn Quốc (Seoul)', code: 'ICN', city: 'Seoul' },
  { label: 'Vé máy bay đi Đức (Frankfurt)', code: 'FRA', city: 'Frankfurt' },
  { label: 'Vé máy bay đi Anh (London)', code: 'LHR', city: 'Heathrow (London)' },
  { label: 'Vé máy bay đi Pháp (Paris)', code: 'CDG', city: 'Paris' },
];

const AIRLINE_LINKS: Array<{ label: string; code: AirlineCode }> = [
  { label: 'Vé máy bay Vietnam Airlines', code: 'VN' },
  { label: 'Vé máy bay Pacific Airlines', code: 'BL' },
  { label: 'Vé máy bay Vietjet Air', code: 'VJ' },
  { label: 'Vé máy bay Bamboo Airways', code: 'QH' },
  { label: 'Vé máy bay Vietravel Airlines', code: 'VU' },
  { label: 'Vé máy bay Sun Phú Quốc Airways', code: '9G' },
];

export const HeaderNav: React.FC<HeaderNavProps> = ({
  lang,
  hotline = DEFAULT_HOTLINE,
  onChangeLang,
  onSelectDestination,
  onFilterAirline,
  onOpenModal,
  bookingCount,
  customer,
  onLogout,
  onOpenProfile,
}) => {
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const isVi = lang === 'vi';
  const cleanTel = hotline.replace(/\s+/g, '');

  const scrollToSection = (id: string) => {
    setOpenDropdown(null);
    setMobileMenuOpen(false);
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <header className="bg-white">
      {/* Top subtle banner bar matching template subMenu */}
      <div className="bg-[#f4f6f9] border-b border-slate-200">
        <div className="max-w-[1040px] mx-auto px-4 py-1.5 flex items-center justify-between text-xs text-slate-600">
          <h1 className="font-medium text-slate-700 truncate">
            {isVi
              ? 'Vé máy bay giá rẻ, nhiều khuyến mãi nội địa, quốc tế - ABAY.vn'
              : 'Cheap domestic & international flight tickets - ABAY.vn'}
          </h1>
          <div className="flex items-center gap-3 sm:gap-4 shrink-0">
            {customer && (
              <button
                type="button"
                onClick={onOpenProfile}
                className="inline-flex items-center gap-1.5 text-slate-700 hover:text-[#0c4da2] max-w-[160px] sm:max-w-none rounded px-1 -mx-1 hover:bg-blue-50 cursor-pointer"
                title={isVi ? 'Xem thông tin cá nhân' : 'View my profile'}
              >
                <UserCircle2 className="w-4 h-4 text-[#0c4da2] shrink-0" />
                <strong className="truncate underline-offset-2 hover:underline">{customer.fullName}</strong>
              </button>
            )}
            {onLogout && (
              <button
                type="button"
                onClick={onLogout}
                className="inline-flex items-center gap-1 text-slate-500 hover:text-[#e84e0f] font-semibold cursor-pointer whitespace-nowrap"
              >
                <LogOut className="w-3.5 h-3.5" />
                {isVi ? 'Đăng xuất' : 'Log out'}
              </button>
            )}
            <button
              type="button"
              onClick={() => onOpenModal('bookings')}
              className="hidden sm:inline-flex items-center gap-1.5 text-[#0c4da2] hover:text-[#e84e0f] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isVi ? 'Tra cứu mã đặt chỗ' : 'Check Booking'}
              {bookingCount > 0 ? ` (${bookingCount})` : ''}
            </button>
          </div>
        </div>
      </div>

      {/* Main Header Brand + 24/7 Hotline + Language */}
      <div className="max-w-[1040px] mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-4">
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          className="flex items-center gap-3 shrink-0"
          title="Vé máy bay, đại lý vé máy bay ABAY.vn"
        >
          <img
            src={ASSETS.logo}
            alt="ABAY.vn"
            className="h-11 sm:h-12 w-auto object-contain"
          />
          <span className="hidden md:inline-block text-xs text-slate-500 italic border-l border-slate-200 pl-3">
            {isVi ? 'Vé máy bay giá rẻ · Phục vụ 24/7' : 'Best Airfares · 24/7 Support'}
          </span>
        </a>

        <div className="flex items-center gap-5 ml-auto">
          <div className="flex items-center gap-2.5">
            <img
              src={ASSETS.hotline24h}
              alt="Tổng đài 24h ABAY"
              className="h-10 w-auto object-contain hidden sm:block"
            />
            <div className="text-right sm:text-left leading-tight">
              <div className="text-xs text-slate-600">
                {isVi ? 'Tổng đài hỗ trợ:' : '24/7 Hotline:'}{' '}
                <a
                  href={`tel:${cleanTel}`}
                  className="text-base sm:text-lg font-extrabold text-[#e84e0f] font-tabular hover:underline"
                >
                  {hotline}
                </a>
              </div>
              <div className="text-[11px] text-slate-500">
                {isVi ? (
                  <>
                    Giờ làm việc: <strong className="text-slate-700">0h-24h</strong> (không nghỉ)
                  </>
                ) : (
                  <>
                    Working hours: <strong className="text-slate-700">24/7</strong> (non-stop)
                  </>
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-col items-end gap-1 border-l border-slate-200 pl-4">
            <span className="text-[11px] text-slate-500 whitespace-nowrap">
              {isVi ? 'Ngôn ngữ' : 'Language'}
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => onChangeLang('vi')}
                className={`p-0.5 rounded border transition-opacity cursor-pointer ${
                  isVi
                    ? 'border-[#0c4da2] opacity-100'
                    : 'border-transparent opacity-55 hover:opacity-90'
                }`}
                title="Tiếng Việt"
                aria-label="Tiếng Việt"
              >
                <img src={ASSETS.flagVN} alt="VN" className="h-4 w-6 object-cover rounded-[2px]" />
              </button>
              <button
                type="button"
                onClick={() => onChangeLang('en')}
                className={`p-0.5 rounded border transition-opacity cursor-pointer ${
                  !isVi
                    ? 'border-[#0c4da2] opacity-100'
                    : 'border-transparent opacity-55 hover:opacity-90'
                }`}
                title="English"
                aria-label="English"
              >
                <img src={ASSETS.flagEN} alt="EN" className="h-4 w-6 object-cover rounded-[2px]" />
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="lg:hidden p-2 rounded-md border border-slate-200 text-slate-700 hover:bg-slate-50 cursor-pointer"
            aria-label="Toggle Menu"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Classic ABAY Royal Blue Navigation Bar */}
      <nav
        className="bg-gradient-to-b from-[#1662b8] to-[#0a418a] text-white shadow-sm relative z-30"
        onMouseLeave={() => setOpenDropdown(null)}
      >
        <div className="max-w-[1040px] mx-auto px-4">
          {/* Desktop Navigation */}
          <ul className="hidden lg:flex items-center text-[13px] font-semibold">
            <li>
              <button
                type="button"
                onClick={() => scrollToSection('book-ticket')}
                className="flex items-center gap-2 px-3.5 py-2.5 hover:bg-[#0d54a8] transition-colors whitespace-nowrap shrink-0 cursor-pointer border-r border-white/15"
              >
                <img src={ASSETS.homeIcon} alt="" className="w-4 h-4 object-contain" />
                <span>{isVi ? 'Trang chủ' : 'Home'}</span>
              </button>
            </li>

            {/* Vé nội địa */}
            <li
              className="relative"
              onMouseEnter={() => setOpenDropdown('domestic')}
            >
              <button
                type="button"
                onClick={() =>
                  setOpenDropdown(openDropdown === 'domestic' ? null : 'domestic')
                }
                className="flex items-center gap-1 px-3.5 py-2.5 hover:bg-[#0d54a8] transition-colors whitespace-nowrap shrink-0 cursor-pointer border-r border-white/15"
              >
                <span>{isVi ? 'Vé nội địa' : 'Domestic'}</span>
                <ChevronDown className="w-3.5 h-3.5 opacity-80" />
              </button>
              {openDropdown === 'domestic' && (
                <div className="absolute left-0 top-full w-64 bg-white text-slate-800 shadow-xl border border-slate-200 rounded-b-md py-1.5 z-50">
                  {DOMESTIC_LINKS.map((item) => (
                    <button
                      key={item.code}
                      type="button"
                      onClick={() => {
                        setOpenDropdown(null);
                        onSelectDestination(item.code, item.city, false);
                      }}
                      className="w-full text-left px-4 py-2 text-xs hover:bg-blue-50 hover:text-[#0c4da2] flex items-center justify-between transition-colors cursor-pointer"
                    >
                      <span>{item.label}</span>
                      <span className="text-[11px] font-mono text-slate-400">{item.code}</span>
                    </button>
                  ))}
                </div>
              )}
            </li>

            {/* Vé quốc tế */}
            <li
              className="relative"
              onMouseEnter={() => setOpenDropdown('international')}
            >
              <button
                type="button"
                onClick={() =>
                  setOpenDropdown(
                    openDropdown === 'international' ? null : 'international'
                  )
                }
                className="flex items-center gap-1 px-3.5 py-2.5 hover:bg-[#0d54a8] transition-colors whitespace-nowrap shrink-0 cursor-pointer border-r border-white/15"
              >
                <span>{isVi ? 'Vé quốc tế' : 'International'}</span>
                <ChevronDown className="w-3.5 h-3.5 opacity-80" />
              </button>
              {openDropdown === 'international' && (
                <div className="absolute left-0 top-full w-64 bg-white text-slate-800 shadow-xl border border-slate-200 rounded-b-md py-1.5 z-50">
                  {INTERNATIONAL_LINKS.map((item) => (
                    <button
                      key={item.code}
                      type="button"
                      onClick={() => {
                        setOpenDropdown(null);
                        onSelectDestination(item.code, item.city, true);
                      }}
                      className="w-full text-left px-4 py-2 text-xs hover:bg-blue-50 hover:text-[#0c4da2] flex items-center justify-between transition-colors cursor-pointer"
                    >
                      <span>{item.label}</span>
                      <span className="text-[11px] font-mono text-slate-400">{item.code}</span>
                    </button>
                  ))}
                </div>
              )}
            </li>

            {/* Vé theo hãng */}
            <li
              className="relative"
              onMouseEnter={() => setOpenDropdown('airlines')}
            >
              <button
                type="button"
                onClick={() =>
                  setOpenDropdown(openDropdown === 'airlines' ? null : 'airlines')
                }
                className="flex items-center gap-1 px-3.5 py-2.5 hover:bg-[#0d54a8] transition-colors whitespace-nowrap shrink-0 cursor-pointer border-r border-white/15"
              >
                <span>{isVi ? 'Vé theo hãng' : 'Airlines'}</span>
                <ChevronDown className="w-3.5 h-3.5 opacity-80" />
              </button>
              {openDropdown === 'airlines' && (
                <div className="absolute left-0 top-full w-64 bg-white text-slate-800 shadow-xl border border-slate-200 rounded-b-md py-1.5 z-50">
                  {AIRLINE_LINKS.map((item) => (
                    <button
                      key={item.code}
                      type="button"
                      onClick={() => {
                        setOpenDropdown(null);
                        onFilterAirline(item.code);
                      }}
                      className="w-full text-left px-4 py-2 text-xs hover:bg-blue-50 hover:text-[#0c4da2] transition-colors cursor-pointer"
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              )}
            </li>

            {/* Xem lại đơn hàng */}
            <li>
              <button
                type="button"
                onClick={() => onOpenModal('bookings')}
                className="px-3.5 py-2.5 bg-[#f58220] hover:bg-[#e84e0f] text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer border-r border-white/15"
              >
                {isVi ? 'Xem lại đơn hàng' : 'My Bookings'}
                {bookingCount > 0 ? ` (${bookingCount})` : ''}
              </button>
            </li>

            {/* Tiện ích */}
            <li
              className="relative"
              onMouseEnter={() => setOpenDropdown('utilities')}
            >
              <button
                type="button"
                onClick={() =>
                  setOpenDropdown(openDropdown === 'utilities' ? null : 'utilities')
                }
                className="flex items-center gap-1 px-3.5 py-2.5 hover:bg-[#0d54a8] transition-colors whitespace-nowrap shrink-0 cursor-pointer border-r border-white/15"
              >
                <span>{isVi ? 'Tiện ích' : 'Utilities'}</span>
                <ChevronDown className="w-3.5 h-3.5 opacity-80" />
              </button>
              {openDropdown === 'utilities' && (
                <div className="absolute left-0 top-full w-56 bg-white text-slate-800 shadow-xl border border-slate-200 rounded-b-md py-1.5 z-50">
                  <button
                    type="button"
                    onClick={() => {
                      setOpenDropdown(null);
                      onOpenModal('bookings');
                    }}
                    className="w-full text-left px-4 py-2 text-xs hover:bg-blue-50 hover:text-[#0c4da2] cursor-pointer"
                  >
                    Xem lại đơn hàng / Tra cứu hóa đơn
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setOpenDropdown(null);
                      onOpenModal('payment');
                    }}
                    className="w-full text-left px-4 py-2 text-xs hover:bg-blue-50 hover:text-[#0c4da2] cursor-pointer"
                  >
                    Thanh toán Online
                  </button>
                  <button
                    type="button"
                    onClick={() => scrollToSection('faq-section')}
                    className="w-full text-left px-4 py-2 text-xs hover:bg-blue-50 hover:text-[#0c4da2] cursor-pointer"
                  >
                    Câu hỏi thường gặp
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setOpenDropdown(null);
                      onOpenModal('bank');
                    }}
                    className="w-full text-left px-4 py-2 text-xs hover:bg-blue-50 hover:text-[#0c4da2] cursor-pointer"
                  >
                    Thông tin chuyển khoản
                  </button>
                </div>
              )}
            </li>

            <li>
              <button
                type="button"
                onClick={() => scrollToSection('promo-slider')}
                className="px-3.5 py-2.5 hover:bg-[#0d54a8] transition-colors whitespace-nowrap shrink-0 cursor-pointer border-r border-white/15"
              >
                {isVi ? 'Tin Khuyến mại' : 'Promotions'}
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => scrollToSection('refund-section')}
                className="px-3.5 py-2.5 hover:bg-[#0d54a8] transition-colors whitespace-nowrap shrink-0 cursor-pointer border-r border-white/15 text-amber-200"
              >
                {isVi ? 'Hoàn tiền' : 'Refunds'}
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => onOpenModal('about')}
                className="px-3.5 py-2.5 hover:bg-[#0d54a8] transition-colors whitespace-nowrap shrink-0 cursor-pointer border-r border-white/15"
              >
                {isVi ? 'Giới thiệu' : 'About'}
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => onOpenModal('contact')}
                className="px-3.5 py-2.5 hover:bg-[#0d54a8] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {isVi ? 'Liên hệ' : 'Contact'}
              </button>
            </li>
          </ul>

          {/* Mobile Drawer Menu */}
          {mobileMenuOpen && (
            <div className="lg:hidden py-3 border-t border-white/15 space-y-1 text-sm">
              <button
                type="button"
                onClick={() => scrollToSection('book-ticket')}
                className="w-full text-left px-3 py-2 rounded hover:bg-[#0d54a8]"
              >
                {isVi ? 'Trang chủ & Tìm vé' : 'Home & Search Flights'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenModal('bookings');
                }}
                className="w-full text-left px-3 py-2 rounded bg-[#f58220] text-white font-semibold"
              >
                {isVi ? 'Xem lại đơn hàng' : 'My Bookings'}
                {bookingCount > 0 ? ` (${bookingCount})` : ''}
              </button>
              <button
                type="button"
                onClick={() => scrollToSection('payment-section')}
                className="w-full text-left px-3 py-2 rounded hover:bg-[#0d54a8]"
              >
                {isVi ? 'Hình thức mua vé & Thanh toán' : 'Booking & Payment'}
              </button>
              <button
                type="button"
                onClick={() => scrollToSection('refund-section')}
                className="w-full text-left px-3 py-2 rounded hover:bg-[#0d54a8]"
              >
                {isVi ? 'Yêu cầu hoàn tiền' : 'Refund request'}
              </button>
              <button
                type="button"
                onClick={() => scrollToSection('faq-section')}
                className="w-full text-left px-3 py-2 rounded hover:bg-[#0d54a8]"
              >
                {isVi ? 'Câu hỏi thường gặp' : 'FAQ'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenModal('contact');
                }}
                className="w-full text-left px-3 py-2 rounded hover:bg-[#0d54a8]"
              >
                {isVi ? 'Liên hệ văn phòng ABAY' : 'Contact Offices'}
              </button>
            </div>
          )}
        </div>
      </nav>
    </header>
  );
};
