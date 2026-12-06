import React, { useMemo, useState } from 'react';
import type { CustomerProfile } from '../lib/customerAuth';
import {
  ArrowLeft,
  ArrowRight,
  ChevronDown,
  ChevronUp,
  Clock,
  CreditCard,
  MessageCircle,
  Plane,
  ShieldCheck,
  X,
} from 'lucide-react';
import {
  AIRLINES,
  ASSETS,
  BANK_ACCOUNTS,
  calculateRealisticLegTotal,
  DEFAULT_SITE_CONFIG,
  formatVnd,
} from '../data/abayData';
import {
  AirlineCode,
  BookingRecord,
  ChatRedirectPayload,
  FlightOption,
  PassengerDetail,
  PaymentMethodId,
  SearchParams,
  SiteConfig,
} from '../types/flight';
import { createBooking, newBookingCode } from '../lib/customerApi';
import { VietQrPanel } from './VietQrPanel';
import { validateDob } from '../utils/passenger';
import {
  BAGGAGE_PRICES_CHECKED_AT,
  baggageFeeFor,
  baggageOptionsForLeg,
} from '../data/baggagePricing';

interface FlightResultsSectionProps {
  visible: boolean;
  siteConfig?: SiteConfig;
  searchParams: SearchParams;
  outboundFlights: FlightOption[];
  returnFlights: FlightOption[];
  selectedAirline: AirlineCode | 'ALL';
  onChangeAirlineFilter: (code: AirlineCode | 'ALL') => void;
  onCloseResults: () => void;
  onCompleteBooking: (record: BookingRecord) => void;
  onProceedToPaymentChat: (payload: ChatRedirectPayload) => void;
  /** Signed-in customer: pre-fills the contact details. */
  customer?: CustomerProfile | null;
}

const PAYMENT_OPTIONS: Array<{
  id: PaymentMethodId;
  title: string;
  desc: string;
  icon: string;
}> = [
  {
    id: 'qr',
    title: 'Thanh toán bằng QR Code / VietQR',
    desc: 'Quét mã QR bằng ứng dụng ngân hàng hoặc ví điện tử, xác nhận với quản trị viên.',
    icon: ASSETS.iconQR,
  },
];

export const FlightResultsSection: React.FC<FlightResultsSectionProps> = ({
  visible,
  siteConfig = DEFAULT_SITE_CONFIG,
  searchParams,
  outboundFlights,
  returnFlights,
  selectedAirline,
  onChangeAirlineFilter,
  onCloseResults,
  onCompleteBooking,
  onProceedToPaymentChat,
  customer,
}) => {
  const [sortBy, setSortBy] = useState<'price' | 'time'>('price');
  const [expandedFlightId, setExpandedFlightId] = useState<string | null>(null);
  const [selectedOutbound, setSelectedOutbound] = useState<FlightOption | null>(null);
  const [selectedReturn, setSelectedReturn] = useState<FlightOption | null>(null);
  const [showCheckout, setShowCheckout] = useState(false);
  const [checkoutStep, setCheckoutStep] = useState<'passenger' | 'payment'>('passenger');

  // Passenger & contact form state
  const [contactName, setContactName] = useState(customer?.fullName ?? '');
  const [contactPhone, setContactPhone] = useState(customer?.phone ?? '');
  const [contactEmail, setContactEmail] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethodId>('qr');
  const [selectedBankIndex, setSelectedBankIndex] = useState(0);
  const [passengerNames, setPassengerNames] = useState<string[]>([]);
  const [passengerDobs, setPassengerDobs] = useState<string[]>([]);
  const [passengerBaggage, setPassengerBaggage] = useState<string[]>([]);
  const [passengerBaggageReturn, setPassengerBaggageReturn] = useState<string[]>([]);
  const [formError, setFormError] = useState('');
  const [isSubmittingBooking, setIsSubmittingBooking] = useState(false);
  // Booking code shown as the transfer content before the booking is saved.
  const [pendingBookingCode, setPendingBookingCode] = useState('');

  const hotline = siteConfig.hotline || DEFAULT_SITE_CONFIG.hotline;
  const bankAccounts =
    siteConfig.bankAccounts && siteConfig.bankAccounts.length > 0
      ? siteConfig.bankAccounts
      : BANK_ACCOUNTS;
  const isRoundTrip = Boolean(searchParams.returnDate);

  const filteredOutbound = useMemo(() => {
    const list =
      selectedAirline === 'ALL'
        ? outboundFlights
        : outboundFlights.filter((f) => f.airlineCode === selectedAirline);
    return [...list].sort((a, b) =>
      sortBy === 'price'
        ? a.basePrice - b.basePrice
        : a.departTime.localeCompare(b.departTime)
    );
  }, [outboundFlights, selectedAirline, sortBy]);

  const filteredReturn = useMemo(() => {
    const list =
      selectedAirline === 'ALL'
        ? returnFlights
        : returnFlights.filter((f) => f.airlineCode === selectedAirline);
    return [...list].sort((a, b) =>
      sortBy === 'price'
        ? a.basePrice - b.basePrice
        : a.departTime.localeCompare(b.departTime)
    );
  }, [returnFlights, selectedAirline, sortBy]);

  if (!visible) return null;

  const totalPaxCount = searchParams.adults + searchParams.children + searchParams.infants;

  const calculateOrderTotal = (outbound: FlightOption, ret?: FlightOption | null) => {
    const outTotal = calculateRealisticLegTotal(
      outbound,
      searchParams.adults,
      searchParams.children,
      searchParams.infants
    );
    const retTotal = ret
      ? calculateRealisticLegTotal(
          ret,
          searchParams.adults,
          searchParams.children,
          searchParams.infants
        )
      : 0;
    return outTotal + retTotal;
  };

  const openCheckoutWithSelection = (outbound: FlightOption, ret?: FlightOption | null) => {
    setSelectedOutbound(outbound);
    setSelectedReturn(ret ?? null);
    setPassengerNames(Array.from({ length: totalPaxCount }, () => ''));
    setPassengerDobs(Array.from({ length: totalPaxCount }, () => ''));
    setPassengerBaggage(Array.from({ length: totalPaxCount }, () => 'none'));
    setPassengerBaggageReturn(Array.from({ length: totalPaxCount }, () => 'none'));
    setFormError('');
    setCheckoutStep('passenger');
    setPendingBookingCode('');
    setShowCheckout(true);
  };

  const handleChooseOutbound = (flight: FlightOption) => {
    if (!isRoundTrip) {
      openCheckoutWithSelection(flight, null);
    } else {
      setSelectedOutbound(flight);
      if (selectedReturn) {
        openCheckoutWithSelection(flight, selectedReturn);
      }
    }
  };

  const handleChooseReturn = (flight: FlightOption) => {
    setSelectedReturn(flight);
    if (selectedOutbound) {
      openCheckoutWithSelection(selectedOutbound, flight);
    }
  };

  const buildPassengerTypes = (): Array<'Người lớn' | 'Trẻ em' | 'Em bé'> => {
    const arr: Array<'Người lớn' | 'Trẻ em' | 'Em bé'> = [];
    for (let i = 0; i < searchParams.adults; i++) arr.push('Người lớn');
    for (let i = 0; i < searchParams.children; i++) arr.push('Trẻ em');
    for (let i = 0; i < searchParams.infants; i++) arr.push('Em bé');
    return arr;
  };

  const handleContinueToPayment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!contactName.trim() || !contactPhone.trim()) {
      setFormError('Vui lòng nhập đầy đủ họ tên và số điện thoại liên hệ.');
      return;
    }
    const phoneDigits = contactPhone.replace(/\D/g, '');
    if (phoneDigits.length < 9) {
      setFormError('Số điện thoại không hợp lệ. Vui lòng kiểm tra lại.');
      return;
    }
    const hasMissingPassenger = buildPassengerTypes().some(
      (_t, idx) => !(passengerNames[idx] || '').trim()
    );
    if (hasMissingPassenger) {
      setFormError('Vui lòng nhập họ tên cho tất cả hành khách.');
      return;
    }
    const paxTypes = buildPassengerTypes();
    for (let idx = 0; idx < paxTypes.length; idx++) {
      const dobError = validateDob(
        passengerDobs[idx] || '',
        paxTypes[idx],
        searchParams.departDate,
        `Hành khách ${idx + 1}`
      );
      if (dobError) {
        setFormError(dobError);
        return;
      }
    }
    setFormError('');
    if (!pendingBookingCode) setPendingBookingCode(newBookingCode());
    setCheckoutStep('payment');
  };

  const handlePayAndRedirectToChat = async () => {
    if (!selectedOutbound || isSubmittingBooking) return;

    const types = buildPassengerTypes();
    const passengers: PassengerDetail[] = types.map((type, idx) => ({
      fullName: (passengerNames[idx] || contactName).trim().toUpperCase(),
      gender: 'Nam',
      type,
      dateOfBirth: passengerDobs[idx] || undefined,
      baggage: type === 'Em bé' ? 'none' : passengerBaggage[idx] || 'none',
      baggageFee:
        type === 'Em bé'
          ? 0
          : baggageFeeFor(selectedOutbound, searchParams.departDate, passengerBaggage[idx]),
      ...(selectedReturn && searchParams.returnDate
        ? {
            baggageReturn: type === 'Em bé' ? 'none' : passengerBaggageReturn[idx] || 'none',
            baggageReturnFee:
              type === 'Em bé'
                ? 0
                : baggageFeeFor(selectedReturn, searchParams.returnDate, passengerBaggageReturn[idx]),
          }
        : {}),
    }));

    const payload = {
      search: searchParams,
      outboundFlight: selectedOutbound,
      returnFlight: selectedReturn,
      contactName: contactName.trim(),
      contactPhone: contactPhone.trim(),
      contactEmail: contactEmail.trim() || 'khachhang@abay.vn',
      passengers,
      paymentMethod,
      totalAmount: currentTotalAmount,
      baggageTotal,
      baggageNeedsQuote,
    };

    const selectedMethodObj = PAYMENT_OPTIONS.find((p) => p.id === paymentMethod);
    const chosenBank = bankAccounts[selectedBankIndex] ?? bankAccounts[0];
    const bankInfoSummary =
      paymentMethod === 'qr' || paymentMethod === 'bank'
        ? `${chosenBank.bank} - STK: ${chosenBank.accountNumber} - Nội dung CK: ${pendingBookingCode}`
        : undefined;

    setIsSubmittingBooking(true);
    setFormError('');

    let savedRecord: BookingRecord | null = null;
    try {
      savedRecord = await createBooking(payload, pendingBookingCode);
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (/không hợp lệ/i.test(msg)) {
        setFormError(msg);
        setIsSubmittingBooking(false);
        return;
      }
      // fallback below when Supabase is unreachable
    } finally {
      setIsSubmittingBooking(false);
    }

    if (!savedRecord) {
      const code = pendingBookingCode || newBookingCode();
      savedRecord = {
        bookingCode: code,
        createdAt: new Date().toLocaleString('vi-VN'),
        status: 'Chờ thanh toán',
        ...payload,
      };
    }

    onCompleteBooking(savedRecord);
    setShowCheckout(false);
    onProceedToPaymentChat({
      booking: savedRecord,
      paymentMethodLabel: selectedMethodObj?.title || 'Thanh toán trực tuyến',
      bankInfoSummary,
      bank: chosenBank,
    });
  };

  const renderFlightCard = (
    flight: FlightOption,
    isChosen: boolean,
    onChoose: (f: FlightOption) => void
  ) => {
    const isExpanded = expandedFlightId === flight.id;
    const totalPerAdult = flight.basePrice + flight.taxAndFee;

    return (
      <div
        key={flight.id}
        className={`border rounded-lg p-3.5 sm:p-4 transition-all ${
          isChosen
            ? 'border-[#0c4da2] bg-blue-50/40 ring-1 ring-[#0c4da2]'
            : 'border-slate-200 bg-white hover:border-blue-300'
        }`}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          {/* Airline */}
          <div className="flex items-center gap-3 min-w-[165px]">
            <img
              src={flight.airlineIcon}
              alt={flight.airlineName}
              className="h-6 w-auto object-contain"
            />
            <div>
              <div className="text-sm font-bold text-slate-900">{flight.airlineName}</div>
              <div className="text-xs text-slate-500 font-mono">{flight.flightNumber}</div>
            </div>
          </div>

          {/* Time & Route */}
          <div className="flex items-center gap-4 text-center">
            <div>
              <div className="text-base font-extrabold text-slate-900 font-tabular">
                {flight.departTime}
              </div>
              <div className="text-xs font-semibold text-slate-500">{flight.fromCode}</div>
            </div>

            <div className="flex flex-col items-center px-2">
              <span className="text-[11px] text-slate-500 flex items-center gap-1">
                <Clock className="w-3 h-3" />
                {flight.duration}
              </span>
              <div className="w-20 h-[1px] bg-slate-300 my-1 relative">
                <Plane className="w-3.5 h-3.5 text-[#0c4da2] absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 bg-white px-0.5" />
              </div>
              <span className="text-[11px] text-emerald-700 font-medium">Bay thẳng</span>
            </div>

            <div>
              <div className="text-base font-extrabold text-slate-900 font-tabular">
                {flight.arriveTime}
              </div>
              <div className="text-xs font-semibold text-slate-500">{flight.toCode}</div>
            </div>
          </div>

          {/* Price & Choose CTA */}
          <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100">
            <div className="text-left sm:text-right">
              <div className="text-lg font-extrabold text-[#e84e0f] font-tabular">
                {formatVnd(flight.basePrice)}
              </div>
              <div className="text-[11px] text-slate-500 font-tabular">
                Tổng gồm thuế phí: {formatVnd(totalPerAdult)}
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  setExpandedFlightId(isExpanded ? null : flight.id)
                }
                className="text-xs text-[#0c4da2] hover:underline flex items-center gap-0.5 cursor-pointer"
              >
                <span>Chi tiết</span>
                {isExpanded ? (
                  <ChevronUp className="w-3.5 h-3.5" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5" />
                )}
              </button>

              <button
                type="button"
                onClick={() => onChoose(flight)}
                className={`px-4 py-1.5 rounded text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                  isChosen
                    ? 'bg-[#0c4da2] text-white'
                    : 'bg-[#f58220] hover:bg-[#e84e0f] text-white'
                }`}
              >
                {isChosen ? 'Đã chọn' : 'Chọn vé'}
              </button>
            </div>
          </div>
        </div>

        {/* Expanded Fare Breakdown */}
        {isExpanded && (
          <div className="mt-3 pt-3 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs text-slate-600 bg-slate-50 rounded p-3">
            <div>
              <div className="font-bold text-slate-800 mb-1">Thông tin chuyến bay</div>
              <div>Máy bay: {flight.aircraft}</div>
              <div>Hạng vé: {flight.cabinClass}</div>
              <div>Còn {flight.seatsLeft} chỗ giá này</div>
            </div>
            <div>
              <div className="font-bold text-slate-800 mb-1">Hành lý & Điều kiện</div>
              <div>{AIRLINES[flight.airlineCode].baggageCarryOn}</div>
              <div className="mt-0.5">{AIRLINES[flight.airlineCode].changePolicy}</div>
            </div>
            <div>
              <div className="font-bold text-slate-800 mb-1">Chi tiết giá (1 người lớn)</div>
              <div className="flex justify-between font-tabular">
                <span>Giá vé cơ bản:</span>
                <span>{formatVnd(flight.basePrice)}</span>
              </div>
              <div className="flex justify-between font-tabular">
                <span>Thuế & phí sân bay:</span>
                <span>{formatVnd(flight.taxAndFee)}</span>
              </div>
              <div className="flex justify-between font-bold text-[#e84e0f] border-t border-slate-200 mt-1 pt-1 font-tabular">
                <span>Tổng cộng:</span>
                <span>{formatVnd(totalPerAdult)}</span>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  };

  const paxTypesForBaggage = buildPassengerTypes();
  const outboundBaggage = selectedOutbound
    ? baggageOptionsForLeg(selectedOutbound, searchParams.departDate)
    : null;
  const returnBaggage =
    selectedReturn && searchParams.returnDate
      ? baggageOptionsForLeg(selectedReturn, searchParams.returnDate)
      : null;
  const baggageTotal = paxTypesForBaggage.reduce((sum, type, idx) => {
    if (type === 'Em bé') return sum;
    const out = selectedOutbound
      ? baggageFeeFor(selectedOutbound, searchParams.departDate, passengerBaggage[idx])
      : 0;
    const ret =
      selectedReturn && searchParams.returnDate
        ? baggageFeeFor(selectedReturn, searchParams.returnDate, passengerBaggageReturn[idx])
        : 0;
    return sum + out + ret;
  }, 0);
  const baggageNeedsQuote = paxTypesForBaggage.some(
    (type, idx) =>
      type !== 'Em bé' &&
      ((outboundBaggage?.quoted && (passengerBaggage[idx] || 'none') !== 'none') ||
        (returnBaggage?.quoted && (passengerBaggageReturn[idx] || 'none') !== 'none'))
  );
  const flightsTotalAmount = selectedOutbound
    ? calculateOrderTotal(selectedOutbound, selectedReturn)
    : 0;
  const currentTotalAmount = flightsTotalAmount + baggageTotal;

  return (
    <section
      id="flight-results"
      className="max-w-[1040px] mx-auto px-4 py-5 bg-white border-t border-slate-200"
    >
      {/* Header bar */}
      <div className="bg-[#f4f7fb] border border-blue-200 rounded-lg p-4 mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="text-xs font-semibold text-[#0c4da2] uppercase">
            Kết quả tìm kiếm chuyến bay
          </div>
          <h3 className="text-lg font-extrabold text-slate-900">
            {searchParams.fromCity} ({searchParams.fromCode}) → {searchParams.toCity} (
            {searchParams.toCode})
          </h3>
          <div className="text-xs text-slate-600 mt-0.5">
            Ngày đi: <strong>{searchParams.departDate}</strong>
            {searchParams.returnDate && (
              <>
                {' · '}Ngày về: <strong>{searchParams.returnDate}</strong>
              </>
            )}
            {' · '}
            {searchParams.adults} người lớn
            {searchParams.children > 0 ? `, ${searchParams.children} trẻ em` : ''}
            {searchParams.infants > 0 ? `, ${searchParams.infants} em bé` : ''}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={selectedAirline}
            onChange={(e) =>
              onChangeAirlineFilter(e.target.value as AirlineCode | 'ALL')
            }
            className="text-xs border border-slate-300 bg-white rounded px-2.5 py-1.5 font-medium"
          >
            <option value="ALL">Tất cả hãng hàng không</option>
            <option value="VN">Vietnam Airlines</option>
            <option value="VJ">VietjetAir</option>
            <option value="VU">Vietravel Airlines</option>
            <option value="9G">Sun Phú Quốc Airways</option>
          </select>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'price' | 'time')}
            className="text-xs border border-slate-300 bg-white rounded px-2.5 py-1.5 font-medium"
          >
            <option value="price">Sắp xếp: Giá rẻ nhất</option>
            <option value="time">Sắp xếp: Giờ cất cánh sớm</option>
          </select>

          <button
            type="button"
            onClick={onCloseResults}
            className="p-1.5 rounded border border-slate-300 hover:bg-slate-100 text-slate-600 cursor-pointer"
            title="Thu gọn kết quả"
            aria-label="Đóng kết quả"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Round-trip helper banner */}
      {isRoundTrip && (
        <div className="mb-4 px-4 py-2.5 rounded bg-amber-50 border border-amber-200 text-xs text-amber-900 flex flex-wrap items-center justify-between gap-2">
          <span>
            Hành trình khứ hồi: Vui lòng chọn <strong>1 chuyến chiều đi</strong> và{' '}
            <strong>1 chuyến chiều về</strong> để tiếp tục đặt vé và thanh toán.
          </span>
          {selectedOutbound && selectedReturn && (
            <button
              type="button"
              onClick={() => openCheckoutWithSelection(selectedOutbound, selectedReturn)}
              className="px-3 py-1 bg-[#e84e0f] text-white font-bold rounded cursor-pointer"
            >
              Tiếp tục đặt vé & thanh toán
            </button>
          )}
        </div>
      )}

      {/* Outbound List */}
      <div className="space-y-3">
        <h4 className="text-sm font-bold text-[#0c4da2]">
          Chiều đi: {searchParams.fromCity} → {searchParams.toCity} ({searchParams.departDate})
        </h4>
        {filteredOutbound.length === 0 ? (
          <div className="p-6 text-center text-sm text-slate-500 border border-dashed border-slate-300 rounded-lg">
            Không có chuyến bay phù hợp với bộ lọc hãng hàng không đã chọn.
          </div>
        ) : (
          filteredOutbound.map((f) =>
            renderFlightCard(f, selectedOutbound?.id === f.id, handleChooseOutbound)
          )
        )}
      </div>

      {/* Return List if Round-Trip */}
      {isRoundTrip && (
        <div className="space-y-3 mt-6 pt-5 border-t border-slate-200">
          <h4 className="text-sm font-bold text-[#0c4da2]">
            Chiều về: {searchParams.toCity} → {searchParams.fromCity} ({searchParams.returnDate})
          </h4>
          {filteredReturn.length === 0 ? (
            <div className="p-6 text-center text-sm text-slate-500 border border-dashed border-slate-300 rounded-lg">
              Không có chuyến bay chiều về phù hợp với bộ lọc đã chọn.
            </div>
          ) : (
            filteredReturn.map((f) =>
              renderFlightCard(f, selectedReturn?.id === f.id, handleChooseReturn)
            )
          )}
        </div>
      )}

      {/* Checkout / Payment Modal */}
      {showCheckout && selectedOutbound && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/55 flex items-center justify-center p-3 sm:p-5"
          onClick={() => setShowCheckout(false)}
        >
          <div
            className="bg-white rounded-lg shadow-2xl border border-slate-200 w-full max-w-2xl max-h-[92vh] flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header + Stepper */}
            <div className="bg-gradient-to-r from-[#0c4da2] to-[#1662b8] text-white px-5 py-3.5 flex items-center justify-between shrink-0">
              <div>
                <h3 className="font-bold text-base">
                  {checkoutStep === 'passenger'
                    ? 'Bước 1/2: Thông tin hành khách & Liên hệ'
                    : 'Bước 2/2: Chọn hình thức thanh toán'}
                </h3>
                <div className="text-[11px] text-blue-100 mt-0.5">
                  {selectedOutbound.fromCode} → {selectedOutbound.toCode}
                  {selectedReturn ? ` · Khứ hồi` : ` · Một chiều`} · Tổng{' '}
                  <strong className="text-amber-300 font-tabular">
                    {formatVnd(currentTotalAmount)}
                  </strong>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowCheckout(false)}
                className="p-1 rounded hover:bg-white/15 cursor-pointer"
                aria-label="Đóng"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Step Indicator Strip */}
            <div className="bg-[#f4f7fb] border-b border-slate-200 px-5 py-2 flex items-center gap-3 text-xs shrink-0">
              <button
                type="button"
                onClick={() => setCheckoutStep('passenger')}
                className={`flex items-center gap-1.5 font-bold cursor-pointer ${
                  checkoutStep === 'passenger' ? 'text-[#0c4da2]' : 'text-emerald-700'
                }`}
              >
                <span
                  className={`w-5 h-5 rounded-full text-[11px] flex items-center justify-center ${
                    checkoutStep === 'passenger'
                      ? 'bg-[#0c4da2] text-white'
                      : 'bg-emerald-600 text-white'
                  }`}
                >
                  {checkoutStep === 'payment' ? '✓' : '1'}
                </span>
                <span>Thông tin vé</span>
              </button>
              <span className="text-slate-400">→</span>
              <div
                className={`flex items-center gap-1.5 font-bold ${
                  checkoutStep === 'payment' ? 'text-[#0c4da2]' : 'text-slate-400'
                }`}
              >
                <span
                  className={`w-5 h-5 rounded-full text-[11px] flex items-center justify-center ${
                    checkoutStep === 'payment'
                      ? 'bg-[#0c4da2] text-white'
                      : 'bg-slate-200 text-slate-600'
                  }`}
                >
                  2
                </span>
                <span>Thanh toán & Kết nối Quản trị viên</span>
              </div>
            </div>

            <div className="p-5 overflow-y-auto space-y-4 text-sm">
              {/* Flight Summary Card */}
              <div className="bg-[#f4f7fb] border border-blue-100 rounded-lg p-3.5 text-xs space-y-1.5">
                <div className="flex items-center justify-between font-bold text-slate-900">
                  <span>
                    Chiều đi: {selectedOutbound.airlineName} ({selectedOutbound.flightNumber})
                  </span>
                  <span className="font-tabular">
                    {selectedOutbound.departTime} - {selectedOutbound.arriveTime} (
                    {searchParams.departDate})
                  </span>
                </div>
                {selectedReturn && (
                  <div className="flex items-center justify-between font-bold text-slate-900">
                    <span>
                      Chiều về: {selectedReturn.airlineName} ({selectedReturn.flightNumber})
                    </span>
                    <span className="font-tabular">
                      {selectedReturn.departTime} - {selectedReturn.arriveTime} (
                      {searchParams.returnDate})
                    </span>
                  </div>
                )}
                {baggageTotal > 0 && (
                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-blue-200 text-slate-700">
                    <span>Vé máy bay ({totalPaxCount} hành khách, gồm thuế phí)</span>
                    <span className="font-tabular font-semibold whitespace-nowrap">{formatVnd(flightsTotalAmount)}</span>
                  </div>
                )}
                {baggageTotal > 0 && (
                  <div className="flex items-center justify-between gap-2 text-slate-700">
                    <span>Hành lý ký gửi mua thêm (gồm VAT)</span>
                    <span className="font-tabular font-semibold whitespace-nowrap">{formatVnd(baggageTotal)}</span>
                  </div>
                )}
                <div className="flex items-center justify-between gap-2 pt-2 border-t border-blue-200 text-sm">
                  <span className="font-semibold text-slate-700">
                    Tổng cộng ({totalPaxCount} hành khách, đã gồm thuế phí{baggageTotal > 0 ? ' và hành lý' : ''}):
                  </span>
                  <span className="font-extrabold text-[#e84e0f] font-tabular whitespace-nowrap">
                    {formatVnd(currentTotalAmount)}
                  </span>
                </div>
              </div>

              {checkoutStep === 'passenger' ? (
                <form onSubmit={handleContinueToPayment} className="space-y-4">
                  {/* Passenger Names */}
                  <div className="space-y-2">
                    <h4 className="font-bold text-slate-800 text-xs uppercase tracking-wide">
                      Thông tin hành khách (viết không dấu theo CCCD/Hộ chiếu)
                    </h4>
                    <div className="space-y-2.5">
                      {buildPassengerTypes().map((paxType, idx) => (
                        <div
                          key={idx}
                          className="border border-slate-200 rounded-lg p-2.5 bg-slate-50/60"
                        >
                          <div className="text-[11px] font-bold text-[#0c4da2] mb-1.5">
                            Hành khách {idx + 1} ({paxType})
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            <div>
                              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                                Họ và tên *
                              </label>
                              <input
                                type="text"
                                placeholder="VD: NGUYEN VAN AN"
                                value={passengerNames[idx] || ''}
                                onChange={(e) => {
                                  const next = [...passengerNames];
                                  next[idx] = e.target.value;
                                  setPassengerNames(next);
                                }}
                                className="w-full border border-slate-300 rounded px-3 py-1.5 text-xs uppercase bg-white focus:outline-none focus:border-[#0c4da2]"
                                required
                              />
                            </div>
                            <div>
                              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                                Ngày tháng năm sinh *
                              </label>
                              <input
                                type="date"
                                value={passengerDobs[idx] || ''}
                                max={new Date().toISOString().slice(0, 10)}
                                min="1900-01-01"
                                onChange={(e) => {
                                  const next = [...passengerDobs];
                                  next[idx] = e.target.value;
                                  setPassengerDobs(next);
                                }}
                                className="w-full border border-slate-300 rounded px-3 py-1.5 text-xs bg-white focus:outline-none focus:border-[#0c4da2]"
                                required
                              />
                            </div>
                          </div>
                          {paxType === 'Em bé' ? (
                            <p className="mt-2 text-[11px] text-slate-500">
                              Hành lý mang theo: em bé đi kèm người lớn, không mua hành lý ký gửi riêng.
                            </p>
                          ) : (
                            <div className={`mt-2 grid grid-cols-1 gap-2 ${returnBaggage ? 'sm:grid-cols-2' : ''}`}>
                              {[
                                {
                                  key: 'out',
                                  title: returnBaggage ? 'Hành lý chiều đi' : 'Hành lý ký gửi mua thêm',
                                  info: outboundBaggage,
                                  values: passengerBaggage,
                                  setValues: setPassengerBaggage,
                                },
                                ...(returnBaggage
                                  ? [
                                      {
                                        key: 'ret',
                                        title: 'Hành lý chiều về',
                                        info: returnBaggage,
                                        values: passengerBaggageReturn,
                                        setValues: setPassengerBaggageReturn,
                                      },
                                    ]
                                  : []),
                              ].map((leg) => (
                                <label key={leg.key} className="block">
                                  <span className="block text-[11px] font-semibold text-slate-600 mb-1">
                                    {leg.title}
                                  </span>
                                  <select
                                    value={leg.values[idx] || 'none'}
                                    onChange={(e) => {
                                      const next = [...leg.values];
                                      next[idx] = e.target.value;
                                      leg.setValues(next);
                                    }}
                                    className="w-full border border-slate-300 rounded px-2.5 py-2 text-xs bg-white focus:outline-none focus:border-[#0c4da2]"
                                  >
                                    {(leg.info?.options ?? []).map((opt) => (
                                      <option key={opt.id} value={opt.id}>
                                        {opt.id === 'none'
                                          ? 'Không mua thêm (chỉ hành lý theo vé)'
                                          : leg.info?.quoted
                                            ? `${opt.label} – ABAY báo giá`
                                            : `${opt.label} – ${formatVnd(opt.fee)}`}
                                      </option>
                                    ))}
                                  </select>
                                </label>
                              ))}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                    <div className="text-[11px] text-slate-500 space-y-0.5">
                      <p>
                        Phí hành lý tính theo bảng giá mua trước của hãng (cập nhật {BAGGAGE_PRICES_CHECKED_AT}), mỗi
                        hành khách mỗi chặng, đã gồm VAT và được cộng vào tổng tiền.
                      </p>
                      {[outboundBaggage, returnBaggage]
                        .filter((x, i, arr) => x && arr.findIndex((y) => y?.note === x.note) === i)
                        .map((x) => (
                          <p key={x!.note}>• {x!.note}</p>
                        ))}
                      {baggageNeedsQuote && (
                        <p className="text-amber-700 font-semibold">
                          Hành lý chọn trên chặng chưa có bảng giá công khai sẽ được ABAY báo phí khi xác nhận đơn.
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Contact Info */}
                  <div className="space-y-2">
                    <h4 className="font-bold text-slate-800 text-xs uppercase tracking-wide">
                      Thông tin người liên hệ nhận vé điện tử
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      <input
                        type="text"
                        placeholder="Họ và tên *"
                        value={contactName}
                        onChange={(e) => setContactName(e.target.value)}
                        className="border border-slate-300 rounded px-3 py-1.5 text-xs focus:outline-none focus:border-[#0c4da2]"
                        required
                      />
                      <input
                        type="tel"
                        placeholder="Số điện thoại *"
                        value={contactPhone}
                        onChange={(e) => setContactPhone(e.target.value)}
                        className="border border-slate-300 rounded px-3 py-1.5 text-xs focus:outline-none focus:border-[#0c4da2]"
                        required
                      />
                      <input
                        type="email"
                        placeholder="Email nhận vé"
                        value={contactEmail}
                        onChange={(e) => setContactEmail(e.target.value)}
                        className="border border-slate-300 rounded px-3 py-1.5 text-xs focus:outline-none focus:border-[#0c4da2]"
                      />
                    </div>
                  </div>

                  {formError && (
                    <div className="text-xs text-red-600 font-semibold bg-red-50 border border-red-200 rounded px-3 py-2">
                      {formError}
                    </div>
                  )}

                  <div className="flex items-center justify-between pt-2 border-t border-slate-200">
                    <span className="text-[11px] text-slate-500 flex items-center gap-1">
                      <ShieldCheck className="w-4 h-4 text-emerald-600" />
                      Tổng đài hỗ trợ: <strong className="text-slate-700">{hotline}</strong>
                    </span>
                    <button
                      type="submit"
                      className="px-5 py-2.5 rounded bg-gradient-to-b from-[#ffa016] to-[#e8570c] hover:from-[#ffad2f] hover:to-[#d94d05] text-white font-extrabold text-xs shadow cursor-pointer flex items-center gap-1.5"
                    >
                      <span>Tiếp tục thanh toán</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </form>
              ) : (
                <div className="space-y-4">
                  {/* Payment Method Selection */}
                  <div className="space-y-2">
                    <h4 className="font-bold text-slate-800 text-xs uppercase tracking-wide flex items-center gap-1.5">
                      <CreditCard className="w-3.5 h-3.5 text-[#0c4da2]" />
                      <span>Hình thức thanh toán</span>
                    </h4>
                    <div className="space-y-2">
                      {PAYMENT_OPTIONS.map((opt) => (
                        <label
                          key={opt.id}
                          className={`flex items-center gap-3 p-2.5 rounded border cursor-pointer transition-colors ${
                            paymentMethod === opt.id
                              ? 'border-[#0c4da2] bg-blue-50/50'
                              : 'border-slate-200 hover:bg-slate-50'
                          }`}
                        >
                          <input
                            type="radio"
                            name="paymentMethod"
                            checked={paymentMethod === opt.id}
                            onChange={() => setPaymentMethod(opt.id)}
                            className="accent-[#0c4da2]"
                          />
                          <img
                            src={opt.icon}
                            alt=""
                            className="w-8 h-8 object-contain shrink-0"
                          />
                          <div className="text-xs">
                            <div className="font-bold text-slate-900">{opt.title}</div>
                            <div className="text-slate-500">{opt.desc}</div>
                          </div>
                        </label>
                      ))}
                    </div>
                  </div>

                  <VietQrPanel
                    bankAccounts={bankAccounts}
                    selectedIndex={selectedBankIndex}
                    onSelectIndex={setSelectedBankIndex}
                    amount={currentTotalAmount}
                    transferContent={pendingBookingCode}
                  />

                  {formError && (
                    <div className="text-xs text-red-600 font-semibold bg-red-50 border border-red-200 rounded px-3 py-2">
                      {formError}
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200">
                    <button
                      type="button"
                      onClick={() => setCheckoutStep('passenger')}
                      className="px-3.5 py-2 rounded border border-slate-300 hover:bg-slate-50 text-slate-700 font-semibold text-xs flex items-center gap-1 cursor-pointer"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" />
                      <span>Quay lại</span>
                    </button>

                    <button
                      type="button"
                      disabled={isSubmittingBooking}
                      onClick={handlePayAndRedirectToChat}
                      className="px-5 py-2.5 rounded bg-gradient-to-b from-[#ffa016] to-[#e8570c] hover:from-[#ffad2f] hover:to-[#d94d05] disabled:opacity-60 text-white font-extrabold text-xs shadow cursor-pointer flex items-center gap-2"
                    >
                      <MessageCircle className="w-4 h-4" />
                      <span>
                        {isSubmittingBooking
                          ? 'Đang chuyển đến khung chat...'
                          : 'Thanh toán & Chat với Quản trị viên'}
                      </span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
