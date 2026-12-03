import React, { useEffect, useState } from 'react';
import {
  ArrowLeftRight,
  Calendar,
  ChevronLeft,
  ChevronRight,
  MapPin,
  Search,
  Users,
} from 'lucide-react';
import { ASSETS, DEFAULT_SITE_CONFIG, formatVnd } from '../data/abayData';
import {
  Language,
  LatestCheapTicket,
  PromoBanner,
  SearchParams,
  SiteConfig,
} from '../types/flight';

interface HeroSearchSectionProps {
  lang: Language;
  siteConfig?: SiteConfig;
  searchParams: SearchParams;
  isSearching: boolean;
  onChangeParams: (next: SearchParams) => void;
  onOpenAirportPicker: (mode: 'departure' | 'arrival') => void;
  onSearchSubmit: (params?: SearchParams) => void;
  onOpenGuide: () => void;
  onOpenPromo: (promo: PromoBanner) => void;
}

export const HeroSearchSection: React.FC<HeroSearchSectionProps> = ({
  lang,
  siteConfig = DEFAULT_SITE_CONFIG,
  searchParams,
  isSearching,
  onChangeParams,
  onOpenAirportPicker,
  onSearchSubmit,
  onOpenGuide,
  onOpenPromo,
}) => {
  const [activeSlide, setActiveSlide] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  const isVi = lang === 'vi';
  const promoBanners =
    siteConfig.promoBanners.length > 0
      ? siteConfig.promoBanners
      : DEFAULT_SITE_CONFIG.promoBanners;
  const cheapTickets =
    siteConfig.latestCheapTickets.length > 0
      ? siteConfig.latestCheapTickets
      : DEFAULT_SITE_CONFIG.latestCheapTickets;
  const hotline = siteConfig.hotline || DEFAULT_SITE_CONFIG.hotline;
  const cleanTel = hotline.replace(/\s+/g, '');

  useEffect(() => {
    if (activeSlide >= promoBanners.length) {
      setActiveSlide(0);
    }
  }, [activeSlide, promoBanners.length]);

  useEffect(() => {
    if (isPaused || promoBanners.length <= 1) return;
    const timer = window.setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % promoBanners.length);
    }, 4500);
    return () => window.clearInterval(timer);
  }, [isPaused, promoBanners.length]);

  const handleSwapCities = () => {
    onChangeParams({
      ...searchParams,
      fromCode: searchParams.toCode,
      fromCity: searchParams.toCity,
      toCode: searchParams.fromCode,
      toCity: searchParams.fromCity,
    });
  };

  const handleSelectLatestTicket = (ticket: LatestCheapTicket) => {
    const next: SearchParams = {
      ...searchParams,
      fromCode: ticket.fromCode,
      fromCity: ticket.fromCity,
      toCode: ticket.toCode,
      toCity: ticket.toCity,
      departDate: ticket.departDateIso,
      returnDate: '',
      airlineFilter: ticket.airlineCode,
    };
    onChangeParams(next);
    onSearchSubmit(next);
  };

  const passengerOptions = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
  const adultOptions = [1, 2, 3, 4, 5, 6, 7, 8, 9];

  return (
    <section id="book-ticket" className="bg-white">
      {/* 24/7 Working hours notice strip matching usrMessageTop_pnlThongBao */}
      <div className="border-b border-slate-200 bg-gradient-to-b from-white to-[#f9fbfd] px-4 py-3">
        <div className="max-w-[1040px] mx-auto flex flex-col sm:flex-row items-center justify-center gap-3 text-center sm:text-left">
          <img
            src={ASSETS.clock24h}
            alt="Phục vụ 0h-24h"
            className="w-12 h-10 object-contain shrink-0"
          />
          <div className="text-sm leading-relaxed text-slate-700">
            <div>
              {isVi ? (
                <span className="font-semibold text-[#e84e0f]">
                  {siteConfig.workingHoursNotice}
                </span>
              ) : (
                <>
                  <strong className="text-[#e84e0f]">Working hours: 0h - 24h</strong>,
                  open continuously including Sundays and holidays
                </>
              )}
            </div>
            <div className="text-xs sm:text-sm">
              {isVi
                ? 'Quý khách có bất kì thắc mắc hoặc cần trợ giúp, vui lòng gọi tổng đài '
                : 'For any inquiries or urgent flight assistance, please call '}
              <a
                href={`tel:${cleanTel}`}
                className="font-bold text-[#e84e0f] hover:underline font-tabular"
              >
                {hotline}
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* Main Split: Search Box Left (46%) + Promo Slider & Latest Cheap Tickets Right (54%) */}
      <div className="max-w-[1040px] mx-auto px-4 py-4">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left: Search Form Box */}
          <div className="lg:col-span-5 rounded-lg overflow-hidden shadow-md border border-[#0b4796] bg-gradient-to-b from-[#1768c4] via-[#1157aa] to-[#0a3e84] text-white p-4 sm:p-5">
            <div className="flex items-center justify-between border-b border-white/25 pb-3 mb-4">
              <h2 className="flex items-center gap-2.5 text-lg font-extrabold uppercase tracking-wide">
                <img
                  src={ASSETS.planeIcon}
                  alt=""
                  className="w-7 h-7 object-contain drop-shadow"
                />
                <span>{isVi ? 'Vé máy bay giá rẻ' : 'Cheap Flight Tickets'}</span>
              </h2>
              <span className="text-[11px] font-medium text-blue-100">
                {searchParams.returnDate
                  ? isVi
                    ? 'Khứ hồi'
                    : 'Round-trip'
                  : isVi
                    ? 'Một chiều'
                    : 'One-way'}
              </span>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                onSearchSubmit();
              }}
              className="space-y-3.5"
            >
              {/* Điểm đi / Điểm đến + Swap */}
              <div className="grid grid-cols-1 sm:grid-cols-11 gap-2 items-end">
                <div className="sm:col-span-5">
                  <label className="block text-xs font-bold text-blue-50 mb-1">
                    {isVi ? 'Điểm đi' : 'From'}
                  </label>
                  <button
                    type="button"
                    onClick={() => onOpenAirportPicker('departure')}
                    className="w-full bg-white text-slate-900 rounded px-3 py-2 text-left text-sm font-semibold flex items-center justify-between shadow-inner hover:bg-blue-50 transition-colors cursor-pointer"
                  >
                    <span className="truncate">{searchParams.fromCity}</span>
                    <span className="font-mono text-xs font-bold text-[#0c4da2] ml-1 shrink-0">
                      {searchParams.fromCode}
                    </span>
                  </button>
                </div>

                <div className="sm:col-span-1 flex justify-center pb-1">
                  <button
                    type="button"
                    onClick={handleSwapCities}
                    title={isVi ? 'Đổi chiều bay' : 'Swap cities'}
                    className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 border border-white/30 flex items-center justify-center transition-colors cursor-pointer"
                    aria-label="Đổi điểm đi và điểm đến"
                  >
                    <ArrowLeftRight className="w-4 h-4 text-white" />
                  </button>
                </div>

                <div className="sm:col-span-5">
                  <label className="block text-xs font-bold text-blue-50 mb-1">
                    {isVi ? 'Điểm đến' : 'To'}
                  </label>
                  <button
                    type="button"
                    onClick={() => onOpenAirportPicker('arrival')}
                    className="w-full bg-white text-slate-900 rounded px-3 py-2 text-left text-sm font-semibold flex items-center justify-between shadow-inner hover:bg-blue-50 transition-colors cursor-pointer"
                  >
                    <span className="truncate">{searchParams.toCity}</span>
                    <span className="font-mono text-xs font-bold text-[#0c4da2] ml-1 shrink-0">
                      {searchParams.toCode}
                    </span>
                  </button>
                </div>
              </div>

              {/* Ngày đi / Ngày về */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="flex items-center gap-1.5 text-xs font-bold text-blue-50 mb-1">
                    <Calendar className="w-3.5 h-3.5" />
                    <span>{isVi ? 'Ngày đi' : 'Departure Date'}</span>
                  </label>
                  <input
                    type="date"
                    value={searchParams.departDate}
                    min="2026-12-02"
                    onChange={(e) =>
                      onChangeParams({ ...searchParams, departDate: e.target.value })
                    }
                    className="w-full bg-white text-slate-900 rounded px-2.5 py-2 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-amber-400"
                    required
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="flex items-center gap-1.5 text-xs font-bold text-blue-50">
                      <Calendar className="w-3.5 h-3.5" />
                      <span>{isVi ? 'Ngày về' : 'Return Date'}</span>
                    </label>
                    {searchParams.returnDate && (
                      <button
                        type="button"
                        onClick={() =>
                          onChangeParams({ ...searchParams, returnDate: '' })
                        }
                        className="text-[11px] text-amber-200 hover:text-white underline cursor-pointer"
                      >
                        {isVi ? 'Bỏ chọn ngày về' : 'Clear'}
                      </button>
                    )}
                  </div>
                  <input
                    type="date"
                    value={searchParams.returnDate}
                    min={searchParams.departDate || '2026-12-02'}
                    onChange={(e) =>
                      onChangeParams({ ...searchParams, returnDate: e.target.value })
                    }
                    className="w-full bg-white text-slate-900 rounded px-2.5 py-2 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-amber-400"
                  />
                </div>
              </div>

              {/* Passenger selectors matching ABAY 3 rows */}
              <div className="border-t border-white/20 pt-3 space-y-2">
                <div className="flex items-center gap-1.5 text-xs font-bold text-blue-100 mb-1">
                  <Users className="w-3.5 h-3.5" />
                  <span>{isVi ? 'Hành khách' : 'Passengers'}</span>
                </div>

                <div className="grid grid-cols-12 items-center gap-2 text-xs">
                  <label className="col-span-4 font-semibold">
                    {isVi ? 'Người lớn' : 'Adults'}
                  </label>
                  <div className="col-span-3">
                    <select
                      value={searchParams.adults}
                      onChange={(e) =>
                        onChangeParams({
                          ...searchParams,
                          adults: Number(e.target.value),
                        })
                      }
                      className="w-full bg-white text-slate-900 rounded px-2 py-1.5 font-semibold text-sm"
                    >
                      {adultOptions.map((n) => (
                        <option key={n} value={n}>
                          {n}
                        </option>
                      ))}
                    </select>
                  </div>
                  <span className="col-span-5 text-[11px] text-blue-100">
                    {isVi ? '(từ 12 tuổi trở lên)' : '(12+ yrs)'}
                  </span>
                </div>

                <div className="grid grid-cols-12 items-center gap-2 text-xs">
                  <label className="col-span-4 font-semibold">
                    {isVi ? 'Trẻ em' : 'Children'}
                  </label>
                  <div className="col-span-3">
                    <select
                      value={searchParams.children}
                      onChange={(e) =>
                        onChangeParams({
                          ...searchParams,
                          children: Number(e.target.value),
                        })
                      }
                      className="w-full bg-white text-slate-900 rounded px-2 py-1.5 font-semibold text-sm"
                    >
                      {passengerOptions.map((n) => (
                        <option key={n} value={n}>
                          {n}
                        </option>
                      ))}
                    </select>
                  </div>
                  <span className="col-span-5 text-[11px] text-blue-100">
                    {isVi ? '(từ 2 đến dưới 12 tuổi)' : '(2 - 11 yrs)'}
                  </span>
                </div>

                <div className="grid grid-cols-12 items-center gap-2 text-xs">
                  <label className="col-span-4 font-semibold">
                    {isVi ? 'Em bé' : 'Infants'}
                  </label>
                  <div className="col-span-3">
                    <select
                      value={searchParams.infants}
                      onChange={(e) =>
                        onChangeParams({
                          ...searchParams,
                          infants: Number(e.target.value),
                        })
                      }
                      className="w-full bg-white text-slate-900 rounded px-2 py-1.5 font-semibold text-sm"
                    >
                      {passengerOptions.map((n) => (
                        <option key={n} value={n}>
                          {n}
                        </option>
                      ))}
                    </select>
                  </div>
                  <span className="col-span-5 text-[11px] text-blue-100">
                    {isVi ? '(dưới 2 tuổi)' : '(under 2 yrs)'}
                  </span>
                </div>
              </div>

              {/* Action row */}
              <div className="border-t border-white/20 pt-3 flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={onOpenGuide}
                  className="text-xs text-amber-200 hover:text-white underline font-medium flex items-center gap-1 cursor-pointer"
                >
                  <MapPin className="w-3.5 h-3.5" />
                  <span>{isVi ? 'Xem hướng dẫn đặt vé' : 'Booking guide'}</span>
                </button>

                <button
                  type="submit"
                  disabled={isSearching}
                  className="px-5 py-2.5 rounded-md bg-gradient-to-b from-[#ffa016] to-[#e8570c] hover:from-[#ffad2f] hover:to-[#d94d05] text-white font-extrabold text-sm shadow-md transition-all flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Search className="w-4 h-4" />
                  <span>
                    {isSearching
                      ? isVi
                        ? 'Đang xử lý...'
                        : 'Searching...'
                      : isVi
                        ? 'Tìm chuyến bay'
                        : 'Search Flights'}
                  </span>
                </button>
              </div>
            </form>
          </div>

          {/* Right: Promo Slider + Latest Cheap Tickets */}
          <div className="lg:col-span-7 flex flex-col gap-4">
            {/* Skitter-inspired Promo Carousel */}
            <div
              id="promo-slider"
              className="relative rounded-lg overflow-hidden border border-slate-200 shadow-sm bg-slate-100 group"
              onMouseEnter={() => setIsPaused(true)}
              onMouseLeave={() => setIsPaused(false)}
            >
              <div className="relative h-[200px] sm:h-[235px] w-full overflow-hidden">
                {promoBanners.map((banner, idx) => (
                  <button
                    key={banner.id}
                    type="button"
                    onClick={() => onOpenPromo(banner)}
                    className={`absolute inset-0 w-full h-full transition-opacity duration-500 cursor-pointer ${
                      idx === activeSlide
                        ? 'opacity-100 z-10'
                        : 'opacity-0 z-0 pointer-events-none'
                    }`}
                    title={banner.title}
                  >
                    <img
                      src={banner.image}
                      alt={banner.title}
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>

              {/* Prev / Next arrows */}
              <button
                type="button"
                onClick={() =>
                  setActiveSlide(
                    (prev) => (prev - 1 + promoBanners.length) % promoBanners.length
                  )
                }
                className="absolute left-2 top-1/2 -translate-y-1/2 z-20 w-8 h-8 rounded-full bg-black/45 hover:bg-black/70 text-white flex items-center justify-center opacity-80 group-hover:opacity-100 transition-opacity cursor-pointer"
                aria-label="Banner trước"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={() =>
                  setActiveSlide((prev) => (prev + 1) % promoBanners.length)
                }
                className="absolute right-2 top-1/2 -translate-y-1/2 z-20 w-8 h-8 rounded-full bg-black/45 hover:bg-black/70 text-white flex items-center justify-center opacity-80 group-hover:opacity-100 transition-opacity cursor-pointer"
                aria-label="Banner tiếp theo"
              >
                <ChevronRight className="w-5 h-5" />
              </button>

              {/* Dots */}
              <div className="absolute bottom-2.5 left-1/2 -translate-x-1/2 z-20 flex items-center gap-1.5 bg-black/35 px-2.5 py-1 rounded-full">
                {promoBanners.map((banner, idx) => (
                  <button
                    key={banner.id}
                    type="button"
                    onClick={() => setActiveSlide(idx)}
                    className={`w-2.5 h-2.5 rounded-full transition-colors cursor-pointer ${
                      idx === activeSlide ? 'bg-[#ffa016]' : 'bg-white/60 hover:bg-white'
                    }`}
                    aria-label={`Slide ${idx + 1}`}
                  />
                ))}
              </div>
            </div>

            {/* Table: Vé máy bay giá rẻ khách đặt mới nhất */}
            <div className="border border-slate-200 rounded-lg overflow-hidden bg-white shadow-xs">
              <div className="bg-[#f4f7fb] border-b border-slate-200 px-4 py-2.5 flex items-center justify-between">
                <h3 className="text-sm sm:text-base font-bold text-[#0c4da2]">
                  {isVi
                    ? 'Vé máy bay giá rẻ khách đặt mới nhất'
                    : 'Latest Booked Cheap Flights'}
                </h3>
                <span className="text-[11px] text-slate-500">
                  {isVi ? 'Cập nhật liên tục' : 'Live fares'}
                </span>
              </div>

              <div className="divide-y divide-slate-100">
                {cheapTickets.map((ticket) => (
                  <div
                    key={ticket.id}
                    className="px-4 py-2.5 flex flex-wrap sm:flex-nowrap items-center justify-between gap-2 hover:bg-blue-50/40 transition-colors text-xs sm:text-sm"
                  >
                    <div className="min-w-[190px] font-semibold text-slate-800">
                      <div>
                        {ticket.fromCity} - {ticket.toCity}
                      </div>
                      <div className="text-[11px] font-normal text-slate-500">
                        Khởi hành: {ticket.departLabel}
                      </div>
                    </div>

                    <div className="flex items-center gap-2.5 font-tabular">
                      <span className="font-extrabold text-[#e84e0f]">
                        {formatVnd(ticket.basePrice)}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleSelectLatestTicket(ticket)}
                        className="px-2.5 py-1 text-xs font-semibold text-[#0c4da2] hover:text-white bg-blue-50 hover:bg-[#0c4da2] border border-blue-200 rounded transition-colors cursor-pointer whitespace-nowrap"
                      >
                        {isVi ? 'Chi tiết' : 'Details'}
                      </button>
                    </div>

                    <div className="flex items-center gap-2 min-w-[155px] justify-end">
                      <img
                        src={ticket.airlineIcon}
                        alt={ticket.airlineName}
                        className="h-5 w-auto object-contain"
                      />
                      <span className="text-xs text-slate-600 truncate">
                        {ticket.airlineName}
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              <div className="px-4 py-2 bg-[#fafafa] border-t border-slate-100 text-[11px] text-[#e84e0f]">
                {isVi
                  ? '* Giá cơ bản cho 1 người chưa bao gồm thuế phí'
                  : '* Base fare per adult excluding taxes & fees'}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
