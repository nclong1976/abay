export type Language = 'vi' | 'en';

export type AirportRegion =
  | 'Việt Nam'
  | 'ĐÔNG NAM Á'
  | 'NAM Á'
  | 'ĐÔNG BẮC Á'
  | 'Châu Âu'
  | 'Châu Mỹ'
  | 'Châu Úc'
  | 'Châu Phi';

export interface Airport {
  code: string;
  city: string;
  airportName: string;
  region: AirportRegion;
  isDomestic: boolean;
}

export interface PromoBanner {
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

export interface LatestCheapTicket {
  id: string;
  fromCity: string;
  fromCode: string;
  toCity: string;
  toCode: string;
  departLabel: string;
  departDateIso: string;
  basePrice: number;
  airlineCode: AirlineCode;
  airlineName: string;
  airlineIcon: string;
}

export type AirlineCode = 'VN' | 'VJ' | 'QH' | 'VU' | '9G' | 'BL';

export interface AirlineInfo {
  code: AirlineCode;
  name: string;
  icon: string;
  baggageCarryOn: string;
  changePolicy: string;
}

export interface FlightOption {
  id: string;
  airlineCode: AirlineCode;
  airlineName: string;
  airlineIcon: string;
  flightNumber: string;
  fromCode: string;
  fromCity: string;
  toCode: string;
  toCity: string;
  departTime: string;
  arriveTime: string;
  duration: string;
  stops: number;
  aircraft: string;
  cabinClass: string;
  basePrice: number;
  taxAndFee: number;
  seatsLeft: number;
}

export interface SearchParams {
  fromCode: string;
  fromCity: string;
  toCode: string;
  toCity: string;
  departDate: string;
  returnDate: string;
  adults: number;
  children: number;
  infants: number;
  airlineFilter?: AirlineCode | 'ALL';
}

export interface PassengerDetail {
  fullName: string;
  gender: 'Nam' | 'Nữ';
  type: 'Người lớn' | 'Trẻ em' | 'Em bé';
  /** YYYY-MM-DD */
  dateOfBirth?: string;
  /** 'none' = carry-on only, otherwise extra checked kg ('15', '20', ...) */
  baggage?: string;
}

export type PaymentMethodId = 'office' | 'qr' | 'ewallet' | 'payoo' | 'bank';

export interface BookingRecord {
  bookingCode: string;
  createdAt: string;
  status: 'Chờ thanh toán' | 'Đã xác nhận' | 'Đã xuất vé' | 'Đã hủy';
  search: SearchParams;
  outboundFlight: FlightOption;
  returnFlight?: FlightOption | null;
  contactName: string;
  contactPhone: string;
  contactEmail: string;
  passengers: PassengerDetail[];
  paymentMethod: PaymentMethodId;
  totalAmount: number;
}

export interface CustomerReview {
  id: string;
  author: string;
  phone: string;
  route?: string;
  comment: string;
}

export interface FaqItem {
  id: string;
  question: string;
  answerParagraphs: string[];
}

export interface ChatMessage {
  id: string;
  sessionId: string;
  sender: 'customer' | 'admin';
  senderName: string;
  text: string;
  imageDataUrl?: string;
  timestamp: string;
}

export interface ChatThread {
  sessionId: string;
  customerName: string;
  customerPhone: string;
  status: 'open' | 'resolved';
  unreadByAdmin: number;
  createdAt: string;
  lastActivityAt: string;
  messages: ChatMessage[];
}

export interface BankAccount {
  id: string;
  bank: string;
  branch: string;
  accountNumber: string;
  holder: string;
}

export interface SiteConfig {
  hotline: string;
  workingHoursNotice: string;
  email: string;
  hanoiAddress: string;
  saigonAddress: string;
  bankAccounts: BankAccount[];
  latestCheapTickets: LatestCheapTicket[];
  promoBanners: PromoBanner[];
}

export interface ChatRedirectPayload {
  booking: BookingRecord;
  paymentMethodLabel: string;
  bankInfoSummary?: string;
  /** Account the customer was shown, used for the automatic consultant reply. */
  bank?: BankAccount;
}
