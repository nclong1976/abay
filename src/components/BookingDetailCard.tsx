import React from 'react';
import { Check, Plane, X } from 'lucide-react';
import { formatVnd } from '../data/abayData';
import type { BookingRecord, FlightOption } from '../types/flight';
import { baggageWithFee, formatDob } from '../utils/passenger';
import { BOOKING_STEPS, statusInfo } from '../utils/bookingStatus';

const PAYMENT_LABELS: Record<string, string> = {
  qr: 'QR Code / VietQR',
  bank: 'Chuyển khoản ngân hàng',
  ewallet: 'Cổng thanh toán điện tử',
  payoo: 'Payoo',
  office: 'Tại văn phòng ABAY',
};

function formatDate(iso?: string): string {
  if (!iso) return '';
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
  return m ? `${m[3]}/${m[2]}/${m[1]}` : iso;
}

function formatDateTime(value: string): string {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleString('vi-VN', { hour12: false });
}

const FlightLeg: React.FC<{ title: string; flight: FlightOption; date: string }> = ({
  title,
  flight,
  date,
}) => (
  <div className="border border-slate-200 rounded-lg p-3 bg-white">
    <div className="flex items-center justify-between gap-2 mb-1.5">
      <span className="font-bold text-[#0c4da2] flex items-center gap-1.5">
        <Plane className="w-3.5 h-3.5" />
        {title}
      </span>
      <span className="text-slate-500">{formatDate(date)}</span>
    </div>
    <div className="flex items-center justify-between gap-2">
      <div>
        <div className="text-base font-extrabold text-slate-900 font-tabular">{flight.departTime}</div>
        <div className="text-slate-600">
          {flight.fromCity} ({flight.fromCode})
        </div>
      </div>
      <div className="text-center text-[11px] text-slate-500 px-2">
        <div>{flight.duration}</div>
        <div className="border-t border-slate-300 w-14 mx-auto my-0.5" />
        <div>{flight.stops === 0 ? 'Bay thẳng' : `${flight.stops} điểm dừng`}</div>
      </div>
      <div className="text-right">
        <div className="text-base font-extrabold text-slate-900 font-tabular">{flight.arriveTime}</div>
        <div className="text-slate-600">
          {flight.toCity} ({flight.toCode})
        </div>
      </div>
    </div>
    <div className="mt-1.5 text-slate-600">
      {flight.airlineName} · Chuyến <strong>{flight.flightNumber}</strong>
      {flight.cabinClass ? ` · ${flight.cabinClass}` : ''}
    </div>
  </div>
);

export const BookingDetailCard: React.FC<{ booking: BookingRecord }> = ({ booking: b }) => {
  const info = statusInfo(b.status);
  const cancelled = b.status === 'Đã hủy';
  const currentStep = BOOKING_STEPS.findIndex((s) => s.status === b.status);

  return (
    <div className="border border-slate-200 rounded-lg text-xs bg-slate-50/70 overflow-hidden">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 bg-white border-b border-slate-200">
        <div>
          <div className="font-extrabold text-[#0c4da2] text-sm font-mono">#{b.bookingCode}</div>
          <div className="text-[11px] text-slate-500">Đặt lúc {formatDateTime(b.createdAt)}</div>
        </div>
        <span className={`px-2.5 py-1 rounded-full border font-bold ${info.badge}`}>{info.label}</span>
      </div>

      <div className="p-3.5 space-y-3">
        {/* Progress */}
        {cancelled ? (
          <div className="flex items-center gap-2 text-red-700 font-semibold">
            <X className="w-4 h-4" /> Đơn hàng đã huỷ
          </div>
        ) : (
          <ol className="flex items-start">
            {BOOKING_STEPS.map((step, i) => {
              const done = i <= currentStep;
              return (
                <li key={step.status} className="flex-1 flex flex-col items-center text-center relative">
                  {i > 0 && (
                    <span
                      className={`absolute top-3 right-1/2 w-full h-0.5 -z-0 ${
                        i <= currentStep ? 'bg-emerald-500' : 'bg-slate-300'
                      }`}
                    />
                  )}
                  <span
                    className={`relative z-10 w-6 h-6 rounded-full flex items-center justify-center font-bold ${
                      done ? 'bg-emerald-500 text-white' : 'bg-slate-200 text-slate-500'
                    }`}
                  >
                    {done ? <Check className="w-3.5 h-3.5" /> : i + 1}
                  </span>
                  <span className={`mt-1 text-[11px] ${done ? 'text-emerald-700 font-semibold' : 'text-slate-500'}`}>
                    {step.label}
                  </span>
                </li>
              );
            })}
          </ol>
        )}
        <p className="text-slate-600 leading-relaxed">{info.customerNote}</p>

        {/* Flights */}
        <FlightLeg title="Chiều đi" flight={b.outboundFlight} date={b.search.departDate} />
        {b.returnFlight && b.search.returnDate && (
          <FlightLeg title="Chiều về" flight={b.returnFlight} date={b.search.returnDate} />
        )}

        {/* Passengers */}
        {(b.passengers ?? []).length > 0 && (
          <div className="border border-slate-200 rounded-lg bg-white">
            <div className="px-3 py-2 font-bold text-slate-800 border-b border-slate-200">
              Hành khách ({b.passengers.length})
            </div>
            <ul className="divide-y divide-slate-100">
              {b.passengers.map((p, i) => (
                <li key={i} className="px-3 py-2">
                  <div className="font-semibold text-slate-900">
                    {i + 1}. {p.fullName}{' '}
                    <span className="font-normal text-slate-500">({p.type})</span>
                  </div>
                  <div className="text-slate-600">
                    Ngày sinh: {p.dateOfBirth ? formatDob(p.dateOfBirth) : '—'} · Hành lý
                    {p.baggageReturn ? ' đi' : ''}: {baggageWithFee(p.baggage, p.baggageFee)}
                    {p.baggageReturn ? ` · Hành lý về: ${baggageWithFee(p.baggageReturn, p.baggageReturnFee)}` : ''}
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Contact & payment */}
        <div className="border border-slate-200 rounded-lg bg-white divide-y divide-slate-100">
          {[
            ['Người liên hệ', b.contactName],
            ['Điện thoại', b.contactPhone],
            ['Email', b.contactEmail],
            ['Thanh toán', PAYMENT_LABELS[b.paymentMethod] ?? b.paymentMethod],
            ['Nội dung chuyển khoản', b.bookingCode],
          ].map(([k, v]) => (
            <div key={k} className="flex justify-between gap-3 px-3 py-1.5">
              <span className="text-slate-500">{k}</span>
              <span className="font-semibold text-slate-900 text-right break-all">{v || '—'}</span>
            </div>
          ))}
          {(b.baggageTotal ?? 0) > 0 && (
            <div className="flex justify-between gap-3 px-3 py-1.5">
              <span className="text-slate-500">Trong đó hành lý ký gửi</span>
              <span className="font-semibold text-slate-900 font-tabular">{formatVnd(b.baggageTotal ?? 0)}</span>
            </div>
          )}
          <div className="flex justify-between gap-3 px-3 py-2">
            <span className="font-bold text-slate-800">Tổng tiền (đã gồm thuế phí)</span>
            <span className="font-extrabold text-[#e84e0f] font-tabular">{formatVnd(b.totalAmount)}</span>
          </div>
        </div>
      </div>
    </div>
  );
};
