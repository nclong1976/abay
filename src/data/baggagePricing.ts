import type { AirlineCode, FlightOption } from '../types/flight';
import { AIRPORTS } from './abayData';

/**
 * Prepaid checked-baggage prices for DOMESTIC flights, per passenger per flight leg,
 * bought together with the ticket. Checked 12/2026 against airline price pages
 * (Vietnam Airlines, Bamboo Airways, Vietravel Airlines) and published Vietjet
 * price tables. Airlines change these often — update this file when they do.
 *
 * Prices are stored as the airline publishes them; `vatIncluded: false` means
 * domestic VAT (DOMESTIC_VAT_RATE) is added on top.
 */
export const DOMESTIC_VAT_RATE = 0.08;
export const BAGGAGE_PRICES_CHECKED_AT = '12/2026';

export interface BaggagePackage {
  id: string; // e.g. "20kg", "1pc"
  label: string; // shown to customers
  price: number; // VND as published
}

export interface AirlineBaggagePricing {
  packages: BaggagePackage[] | null; // null = no public price; ABAY quotes it
  vatIncluded: boolean;
  note: string;
}

/** Vietnam Airlines / Pacific Airlines: 23kg piece, higher in peak travel periods. */
function vnPiecePrice(departIso: string): number {
  // Tickets issued from 01/06/2026: 350.000 for flights 01/06–02/09 and 01/12–31/12, else 300.000.
  const md = departIso.slice(5); // "MM-DD"
  const peak = (md >= '06-01' && md <= '09-02') || md >= '12-01';
  return peak ? 350000 : 300000;
}

export function getAirlineBaggagePricing(
  airline: AirlineCode,
  departIso: string
): AirlineBaggagePricing {
  switch (airline) {
    case 'VJ':
      return {
        packages: [
          { id: '20kg', label: 'Thêm 20kg ký gửi', price: 200000 },
          { id: '30kg', label: 'Thêm 30kg ký gửi', price: 300000 },
          { id: '40kg', label: 'Thêm 40kg ký gửi', price: 400000 },
        ],
        vatIncluded: false,
        note: 'Vietjet: giá gói mua kèm khi đặt vé, chưa gồm VAT 8%.',
      };
    case 'VN':
    case 'BL': {
      const piece = vnPiecePrice(departIso);
      return {
        packages: [
          { id: '1pc', label: 'Thêm 1 kiện 23kg', price: piece },
          { id: '2pc', label: 'Thêm 2 kiện 23kg', price: piece * 2 },
        ],
        vatIncluded: false,
        note: 'Vietnam Airlines / Pacific Airlines: hành lý trả trước theo kiện 23kg, chưa gồm VAT.',
      };
    }
    case 'QH':
      return {
        packages: [
          { id: '10kg', label: 'Thêm 10kg ký gửi', price: 150000 },
          { id: '20kg', label: 'Thêm 20kg ký gửi', price: 300000 },
          { id: '30kg', label: 'Thêm 30kg ký gửi', price: 450000 },
          { id: '40kg', label: 'Thêm 40kg ký gửi', price: 600000 },
        ],
        vatIncluded: true,
        note: 'Bamboo Airways: giá mua trước giờ bay từ 24 giờ trở lên, đã gồm VAT.',
      };
    case 'VU':
      return {
        packages: [
          { id: '15kg', label: '1 kiện 15kg ký gửi', price: 200000 },
          { id: '23kg', label: '1 kiện 23kg ký gửi', price: 300000 },
          { id: '32kg', label: '1 kiện 32kg ký gửi', price: 450000 },
        ],
        vatIncluded: false,
        note: 'Vietravel Airlines: giá mua khi đặt vé, chưa gồm VAT.',
      };
    default:
      return {
        packages: null,
        vatIncluded: true,
        note: 'Hãng chưa công bố bảng giá hành lý mua thêm; ABAY sẽ báo giá khi xác nhận.',
      };
  }
}

export function isDomesticFlight(flight: FlightOption): boolean {
  const from = AIRPORTS.find((a) => a.code === flight.fromCode);
  const to = AIRPORTS.find((a) => a.code === flight.toCode);
  return Boolean(from?.isDomestic && to?.isDomestic);
}

export interface BaggageOptionView {
  id: string;
  label: string;
  fee: number; // final VND incl. VAT, per passenger for this leg
}

/** Options a customer can pick for one flight leg; `quoted` means ABAY confirms the fee later. */
export function baggageOptionsForLeg(
  flight: FlightOption,
  departIso: string
): { options: BaggageOptionView[]; quoted: boolean; note: string } {
  const none: BaggageOptionView = { id: 'none', label: 'Không mua thêm', fee: 0 };
  if (!isDomesticFlight(flight)) {
    return {
      options: [none, ...['20kg', '30kg', '40kg'].map((kg) => ({ id: kg, label: `Thêm ${kg} ký gửi`, fee: 0 }))],
      quoted: true,
      note: 'Chặng quốc tế: phí hành lý thay đổi theo tuyến, ABAY sẽ báo giá khi xác nhận đơn.',
    };
  }
  const pricing = getAirlineBaggagePricing(flight.airlineCode, departIso);
  if (!pricing.packages) {
    return {
      options: [none, ...['20kg', '30kg'].map((kg) => ({ id: kg, label: `Thêm ${kg} ký gửi`, fee: 0 }))],
      quoted: true,
      note: pricing.note,
    };
  }
  const withVat = (price: number) =>
    pricing.vatIncluded ? price : Math.round((price * (1 + DOMESTIC_VAT_RATE)) / 1000) * 1000;
  return {
    options: [none, ...pricing.packages.map((p) => ({ id: p.id, label: p.label, fee: withVat(p.price) }))],
    quoted: false,
    note: pricing.note,
  };
}

export function baggageFeeFor(flight: FlightOption, departIso: string, optionId?: string): number {
  if (!optionId || optionId === 'none') return 0;
  return baggageOptionsForLeg(flight, departIso).options.find((o) => o.id === optionId)?.fee ?? 0;
}
