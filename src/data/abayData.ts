import {
  AirlineCode,
  AirlineInfo,
  Airport,
  BankAccount,
  CustomerReview,
  FaqItem,
  FlightOption,
  LatestCheapTicket,
  PromoBanner,
  SearchParams,
  SiteConfig,
} from '../types/flight';

export const DEFAULT_HOTLINE = '0989199990';

export const ASSETS = {
  logo: '/assets/aistudio/logo-newD_be63a2c0.png',
  logoSquare: '/assets/aistudio/abaylogo_77e14f78.png',
  homeIcon: '/assets/aistudio/homeIcon_13b1b8e9.png',
  hotline24h: '/assets/aistudio/tong-dai-24h-18dec18_7aee4c09.png',
  clock24h: '/assets/aistudio/10h20icon-18dec18_5429eb0d.png',
  flagVN: '/assets/aistudio/VN_e8349ad8.gif',
  flagEN: '/assets/aistudio/EN_6ec1beb0.gif',
  planeIcon: '/assets/aistudio/Plane_2df038f1.png',
  bannerSeoul: '/assets/aistudio/323_d8230743.png',
  bannerMobile: '/assets/aistudio/187_1fa9c79c.gif',
  bannerCaMau: '/assets/aistudio/318_c98a79d7.jpg',
  bannerChongqing: '/assets/aistudio/321_32005103.png',
  airlineVN: '/assets/aistudio/smVN_5734541d.gif',
  airlineVJ: '/assets/aistudio/smVJ_eb0bcf58.gif',
  airlineVU: '/assets/aistudio/smVU_4b318b72.gif',
  airline9G: '/assets/aistudio/sm9G_44ad61d2.gif',
  num1: '/assets/aistudio/bgNumber1_6570b8cc.png',
  num2: '/assets/aistudio/bgNumber2_78bbf9f2.png',
  num3: '/assets/aistudio/bgNumber3_effca08e.png',
  num4: '/assets/aistudio/bgNumber4_bf754d98.png',
  messenger: '/assets/aistudio/messenger_ef6d3cb8.png',
  zalo: '/assets/aistudio/zalo_6d205841.png',
  phone: '/assets/aistudio/phone_8f5d5d8a.png',
  mapHaNoi: '/assets/aistudio/Van-Phong-Abay-Tai-Ha-Noi_fc9b01f9.png',
  mapSaiGon: '/assets/aistudio/Van-Phong-Abay-Tai-Sai-Gon_6d7f4635.png',
  iconQR: '/assets/aistudio/Icon_QR_4687e820.png',
  iconCard: '/assets/aistudio/iconThe_d76c4656.png',
  payoo: '/assets/aistudio/Payoo_0248d3ab.png',
  bankIcon: '/assets/aistudio/bank_298a188b.jpg',
  bankLogos: '/assets/aistudio/Bank2_479c2736.png',
  messagesIcon: '/assets/aistudio/MessagesIcon_085ab343.png',
  facebook: '/assets/aistudio/Facebook_d28dfb30.png',
  twitter: '/assets/aistudio/Twitter_fbb8cfe4.png',
  boCongThuong: '/assets/aistudio/BoCongThuong_941359c3.png',
  saigonPhoto: '/assets/aistudio/Saigon_d0c4d0fd.jpg',
  hanoiPhoto: '/assets/aistudio/hanoi_84dfcf98.jpg',
  footerWorldMap: '/assets/aistudio/newBgFooter_af2183ba.jpg',
};

export const AIRPORTS: Airport[] = [
  // Việt Nam
  { code: 'HAN', city: 'Hà Nội', airportName: 'Nội Bài (HAN)', region: 'Việt Nam', isDomestic: true },
  { code: 'SGN', city: 'Tp Hồ Chí Minh', airportName: 'Tân Sơn Nhất (SGN)', region: 'Việt Nam', isDomestic: true },
  { code: 'DAD', city: 'Đà Nẵng', airportName: 'Đà Nẵng (DAD)', region: 'Việt Nam', isDomestic: true },
  { code: 'CXR', city: 'Nha Trang', airportName: 'Cam Ranh (CXR)', region: 'Việt Nam', isDomestic: true },
  { code: 'HPH', city: 'Hải Phòng', airportName: 'Cát Bi (HPH)', region: 'Việt Nam', isDomestic: true },
  { code: 'PQC', city: 'Phú Quốc', airportName: 'Phú Quốc (PQC)', region: 'Việt Nam', isDomestic: true },
  { code: 'DLI', city: 'Đà Lạt', airportName: 'Liên Khương (DLI)', region: 'Việt Nam', isDomestic: true },
  { code: 'VCA', city: 'Cần Thơ', airportName: 'Cần Thơ (VCA)', region: 'Việt Nam', isDomestic: true },
  { code: 'UIH', city: 'Quy Nhơn', airportName: 'Phù Cát (UIH)', region: 'Việt Nam', isDomestic: true },
  { code: 'THD', city: 'Thanh Hóa', airportName: 'Thọ Xuân (THD)', region: 'Việt Nam', isDomestic: true },
  { code: 'VII', city: 'Vinh', airportName: 'Vinh (VII)', region: 'Việt Nam', isDomestic: true },
  { code: 'HUI', city: 'Huế', airportName: 'Phú Bài (HUI)', region: 'Việt Nam', isDomestic: true },
  { code: 'DIN', city: 'Điện Biên', airportName: 'Điện Biên Phủ (DIN)', region: 'Việt Nam', isDomestic: true },
  { code: 'VDO', city: 'Quảng Ninh', airportName: 'Vân Đồn (VDO)', region: 'Việt Nam', isDomestic: true },
  { code: 'BMV', city: 'Buôn Mê Thuột', airportName: 'Buôn Ma Thuột (BMV)', region: 'Việt Nam', isDomestic: true },
  { code: 'PXU', city: 'Pleiku', airportName: 'Pleiku (PXU)', region: 'Việt Nam', isDomestic: true },
  { code: 'TBB', city: 'Tuy Hòa', airportName: 'Tuy Hòa (TBB)', region: 'Việt Nam', isDomestic: true },
  { code: 'VCS', city: 'Côn Đảo', airportName: 'Côn Sơn (VCS)', region: 'Việt Nam', isDomestic: true },
  { code: 'VKG', city: 'Rạch Giá', airportName: 'Rạch Giá (VKG)', region: 'Việt Nam', isDomestic: true },
  { code: 'VDH', city: 'Đồng Hới', airportName: 'Đồng Hới (VDH)', region: 'Việt Nam', isDomestic: true },
  { code: 'VCL', city: 'Tam Kỳ', airportName: 'Chu Lai (VCL)', region: 'Việt Nam', isDomestic: true },
  { code: 'CAH', city: 'Cà Mau', airportName: 'Cà Mau (CAH)', region: 'Việt Nam', isDomestic: true },

  // ĐÔNG NAM Á
  { code: 'BKK', city: 'Bangkok', airportName: 'Suvarnabhumi (BKK)', region: 'ĐÔNG NAM Á', isDomestic: false },
  { code: 'SIN', city: 'Singapore', airportName: 'Changi (SIN)', region: 'ĐÔNG NAM Á', isDomestic: false },
  { code: 'KUL', city: 'Kuala Lumpur', airportName: 'Kuala Lumpur (KUL)', region: 'ĐÔNG NAM Á', isDomestic: false },
  { code: 'VTE', city: 'Vientiane', airportName: 'Wattay (VTE)', region: 'ĐÔNG NAM Á', isDomestic: false },
  { code: 'MNL', city: 'Manila', airportName: 'Ninoy Aquino (MNL)', region: 'ĐÔNG NAM Á', isDomestic: false },
  { code: 'HKT', city: 'Phuket', airportName: 'Phuket (HKT)', region: 'ĐÔNG NAM Á', isDomestic: false },
  { code: 'CNX', city: 'Chiang Mai', airportName: 'Chiang Mai (CNX)', region: 'ĐÔNG NAM Á', isDomestic: false },
  { code: 'RGN', city: 'Yangon', airportName: 'Yangon (RGN)', region: 'ĐÔNG NAM Á', isDomestic: false },
  { code: 'KOS', city: 'Sihanoukville', airportName: 'Sihanoukville (KOS)', region: 'ĐÔNG NAM Á', isDomestic: false },
  { code: 'CGK', city: 'Jakarta', airportName: 'Soekarno-Hatta (CGK)', region: 'ĐÔNG NAM Á', isDomestic: false },
  { code: 'LPQ', city: 'Luang Prabang', airportName: 'Luang Prabang (LPQ)', region: 'ĐÔNG NAM Á', isDomestic: false },
  { code: 'SAI', city: 'Siem Reap', airportName: 'Siem Reap Angkor (SAI)', region: 'ĐÔNG NAM Á', isDomestic: false },
  { code: 'KTI', city: 'Phnom Penh', airportName: 'Phnom Penh (KTI)', region: 'ĐÔNG NAM Á', isDomestic: false },

  // NAM Á
  { code: 'DEL', city: 'Delhi', airportName: 'Indira Gandhi (DEL)', region: 'NAM Á', isDomestic: false },
  { code: 'BLR', city: 'Bangalore', airportName: 'Kempegowda (BLR)', region: 'NAM Á', isDomestic: false },
  { code: 'HYD', city: 'Hyderabad', airportName: 'Rajiv Gandhi (HYD)', region: 'NAM Á', isDomestic: false },

  // ĐÔNG BẮC Á
  { code: 'TPE', city: 'Taipei', airportName: 'Taoyuan (TPE)', region: 'ĐÔNG BẮC Á', isDomestic: false },
  { code: 'ICN', city: 'Seoul', airportName: 'Incheon (ICN)', region: 'ĐÔNG BẮC Á', isDomestic: false },
  { code: 'CAN', city: 'Guangzhou', airportName: 'Baiyun (CAN)', region: 'ĐÔNG BẮC Á', isDomestic: false },
  { code: 'SHA', city: 'Shanghai', airportName: 'Hongqiao (SHA)', region: 'ĐÔNG BẮC Á', isDomestic: false },
  { code: 'PUS', city: 'Busan', airportName: 'Gimhae (PUS)', region: 'ĐÔNG BẮC Á', isDomestic: false },
  { code: 'NRT', city: 'Tokyo Narita', airportName: 'Narita (NRT)', region: 'ĐÔNG BẮC Á', isDomestic: false },
  { code: 'HKG', city: 'Hong Kong', airportName: 'Chek Lap Kok (HKG)', region: 'ĐÔNG BẮC Á', isDomestic: false },
  { code: 'DXB', city: 'Dubai', airportName: 'Dubai (DXB)', region: 'ĐÔNG BẮC Á', isDomestic: false },
  { code: 'NGO', city: 'Nagoya', airportName: 'Chubu Centrair (NGO)', region: 'ĐÔNG BẮC Á', isDomestic: false },
  { code: 'KIX', city: 'Osaka', airportName: 'Kansai (KIX)', region: 'ĐÔNG BẮC Á', isDomestic: false },
  { code: 'PVG', city: 'Shanghai Pudong', airportName: 'Pudong (PVG)', region: 'ĐÔNG BẮC Á', isDomestic: false },
  { code: 'KHH', city: 'Kaohsiung', airportName: 'Kaohsiung (KHH)', region: 'ĐÔNG BẮC Á', isDomestic: false },
  { code: 'DPS', city: 'Ngurah Rai (Bali)', airportName: 'Denpasar (DPS)', region: 'ĐÔNG BẮC Á', isDomestic: false },
  { code: 'PEK', city: 'Beijing', airportName: 'Beijing Capital (PEK)', region: 'ĐÔNG BẮC Á', isDomestic: false },
  { code: 'SZX', city: "Shenzhen Bao'an", airportName: 'Shenzhen (SZX)', region: 'ĐÔNG BẮC Á', isDomestic: false },
  { code: 'HND', city: 'Tokyo Haneda', airportName: 'Haneda (HND)', region: 'ĐÔNG BẮC Á', isDomestic: false },
  { code: 'FUK', city: 'Fukuoka', airportName: 'Fukuoka (FUK)', region: 'ĐÔNG BẮC Á', isDomestic: false },
  { code: 'XMN', city: 'Xiamen Gaoqi', airportName: 'Xiamen (XMN)', region: 'ĐÔNG BẮC Á', isDomestic: false },
  { code: 'HGH', city: 'Hàng Châu', airportName: 'Xiaoshan (HGH)', region: 'ĐÔNG BẮC Á', isDomestic: false },
  { code: 'CTU', city: 'Chengdu', airportName: 'Tianfu (CTU)', region: 'ĐÔNG BẮC Á', isDomestic: false },
  { code: 'KMG', city: 'Kunming Changshui', airportName: 'Kunming (KMG)', region: 'ĐÔNG BẮC Á', isDomestic: false },
  { code: 'CKG', city: 'Trùng Khánh', airportName: 'Jiangbei (CKG)', region: 'ĐÔNG BẮC Á', isDomestic: false },

  // Châu Âu
  { code: 'FRA', city: 'Frankfurt', airportName: 'Frankfurt (FRA)', region: 'Châu Âu', isDomestic: false },
  { code: 'CDG', city: 'Paris', airportName: 'Charles de Gaulle (CDG)', region: 'Châu Âu', isDomestic: false },
  { code: 'AMS', city: 'Amsterdam', airportName: 'Schiphol (AMS)', region: 'Châu Âu', isDomestic: false },
  { code: 'MUC', city: 'Munich', airportName: 'Munich (MUC)', region: 'Châu Âu', isDomestic: false },
  { code: 'PRG', city: 'Prague', airportName: 'Václav Havel (PRG)', region: 'Châu Âu', isDomestic: false },
  { code: 'HEL', city: 'Helsinki', airportName: 'Vantaa (HEL)', region: 'Châu Âu', isDomestic: false },
  { code: 'VIE', city: 'Vienna', airportName: 'Vienna (VIE)', region: 'Châu Âu', isDomestic: false },
  { code: 'LHR', city: 'Heathrow (London)', airportName: 'Heathrow (LHR)', region: 'Châu Âu', isDomestic: false },
  { code: 'ZRH', city: 'Zurich', airportName: 'Zurich (ZRH)', region: 'Châu Âu', isDomestic: false },
  { code: 'CPH', city: 'Copenhagen', airportName: 'Kastrup (CPH)', region: 'Châu Âu', isDomestic: false },
  { code: 'SVO', city: 'Moscow', airportName: 'Sheremetyevo (SVO)', region: 'Châu Âu', isDomestic: false },
  { code: 'ROM', city: 'Rome', airportName: 'Fiumicino (ROM)', region: 'Châu Âu', isDomestic: false },
  { code: 'MAD', city: 'Madrid', airportName: 'Barajas (MAD)', region: 'Châu Âu', isDomestic: false },
  { code: 'LGW', city: 'London Gatwick', airportName: 'Gatwick (LGW)', region: 'Châu Âu', isDomestic: false },
  { code: 'BCN', city: 'Barcelona', airportName: 'El Prat (BCN)', region: 'Châu Âu', isDomestic: false },
  { code: 'MIL', city: 'Milan', airportName: 'Malpensa (MIL)', region: 'Châu Âu', isDomestic: false },
  { code: 'GVA', city: 'Geneva', airportName: 'Geneva (GVA)', region: 'Châu Âu', isDomestic: false },
  { code: 'LYS', city: 'Lyon', airportName: 'Saint-Exupéry (LYS)', region: 'Châu Âu', isDomestic: false },
  { code: 'NCE', city: 'Nice', airportName: 'Côte d’Azur (NCE)', region: 'Châu Âu', isDomestic: false },
  { code: 'TLS', city: 'Toulouse', airportName: 'Blagnac (TLS)', region: 'Châu Âu', isDomestic: false },
  { code: 'MRS', city: 'Marseille', airportName: 'Provence (MRS)', region: 'Châu Âu', isDomestic: false },
  { code: 'MPL', city: 'Montpellier', airportName: 'Méditerranée (MPL)', region: 'Châu Âu', isDomestic: false },

  // Châu Mỹ
  { code: 'LAX', city: 'Los Angeles', airportName: 'Los Angeles (LAX)', region: 'Châu Mỹ', isDomestic: false },
  { code: 'SFO', city: 'San Francisco', airportName: 'San Francisco (SFO)', region: 'Châu Mỹ', isDomestic: false },
  { code: 'JFK', city: 'New York', airportName: 'John F. Kennedy (JFK)', region: 'Châu Mỹ', isDomestic: false },
  { code: 'DFW', city: 'Dallas Fort Worth', airportName: 'Dallas (DFW)', region: 'Châu Mỹ', isDomestic: false },
  { code: 'SEA', city: 'Seattle, Tacoma', airportName: 'Sea-Tac (SEA)', region: 'Châu Mỹ', isDomestic: false },
  { code: 'BOS', city: 'Boston, Logan', airportName: 'Logan (BOS)', region: 'Châu Mỹ', isDomestic: false },
  { code: 'WAS', city: 'Washington', airportName: 'Washington (WAS)', region: 'Châu Mỹ', isDomestic: false },
  { code: 'IAH', city: 'Houston', airportName: 'George Bush (IAH)', region: 'Châu Mỹ', isDomestic: false },
  { code: 'CHI', city: 'Chicago IL', airportName: "O'Hare (CHI)", region: 'Châu Mỹ', isDomestic: false },
  { code: 'ATL', city: 'Atlanta Hartsfield', airportName: 'Hartsfield-Jackson (ATL)', region: 'Châu Mỹ', isDomestic: false },
  { code: 'MIA', city: 'Miami', airportName: 'Miami (MIA)', region: 'Châu Mỹ', isDomestic: false },

  // Châu Úc
  { code: 'SYD', city: 'Sydney', airportName: 'Kingsford Smith (SYD)', region: 'Châu Úc', isDomestic: false },
  { code: 'MEL', city: 'Melbourne', airportName: 'Tullamarine (MEL)', region: 'Châu Úc', isDomestic: false },
  { code: 'AKL', city: 'Auckland', airportName: 'Auckland (AKL)', region: 'Châu Úc', isDomestic: false },
  { code: 'PER', city: 'Perth', airportName: 'Perth (PER)', region: 'Châu Úc', isDomestic: false },
  { code: 'BNE', city: 'Brisbane', airportName: 'Brisbane (BNE)', region: 'Châu Úc', isDomestic: false },
  { code: 'ADL', city: 'Adelaide', airportName: 'Adelaide (ADL)', region: 'Châu Úc', isDomestic: false },
  { code: 'WLG', city: 'Wellington', airportName: 'Wellington (WLG)', region: 'Châu Úc', isDomestic: false },
  { code: 'CHC', city: 'Christchurch', airportName: 'Christchurch (CHC)', region: 'Châu Úc', isDomestic: false },
  { code: 'OOL', city: 'Gold Coast', airportName: 'Gold Coast (OOL)', region: 'Châu Úc', isDomestic: false },
  { code: 'CNS', city: 'Cairns', airportName: 'Cairns (CNS)', region: 'Châu Úc', isDomestic: false },

  // Châu Phi
  { code: 'CPT', city: 'Cape Town', airportName: 'Cape Town (CPT)', region: 'Châu Phi', isDomestic: false },
  { code: 'JNB', city: 'Johannesburg', airportName: 'O.R. Tambo (JNB)', region: 'Châu Phi', isDomestic: false },
];

export const AIRLINES: Record<AirlineCode, AirlineInfo> = {
  VN: {
    code: 'VN',
    name: 'Vietnam Airlines',
    icon: ASSETS.airlineVN,
    baggageCarryOn: '12kg xách tay + 23kg ký gửi (tùy hạng)',
    changePolicy: 'Thương gia & Phổ thông linh hoạt miễn phí đổi',
  },
  VJ: {
    code: 'VJ',
    name: 'VietjetAir',
    icon: ASSETS.airlineVJ,
    baggageCarryOn: '7kg hành lý xách tay',
    changePolicy: 'Skyboss miễn phí đổi, Eco/Deluxe thu phí theo quy định',
  },
  VU: {
    code: 'VU',
    name: 'Vietravel Airlines',
    icon: ASSETS.airlineVU,
    baggageCarryOn: '7kg hành lý xách tay',
    changePolicy: 'Hỗ trợ đổi ngày/giờ trước giờ bay tối thiểu 3 tiếng',
  },
  '9G': {
    code: '9G',
    name: 'Sun Phú Quốc Airways',
    icon: ASSETS.airline9G,
    baggageCarryOn: '7kg xách tay + gói hành lý ưu đãi',
    changePolicy: 'Linh hoạt đổi chuyến theo điều kiện hạng Economy/Lite',
  },
  QH: {
    code: 'QH',
    name: 'Bamboo Airways',
    icon: ASSETS.airlineVN,
    baggageCarryOn: '7kg xách tay (Economy) / 14kg (Business)',
    changePolicy: 'Hạng Business miễn phí thay đổi lịch trình',
  },
  BL: {
    code: 'BL',
    name: 'Pacific Airlines',
    icon: ASSETS.airlineVN,
    baggageCarryOn: '7kg hành lý xách tay',
    changePolicy: 'Gói Linh hoạt & Tối ưu miễn phí thay đổi',
  },
};

export const PROMO_BANNERS: PromoBanner[] = [
  {
    id: 'seoul-15',
    image: ASSETS.bannerSeoul,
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
    image: ASSETS.bannerMobile,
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
    image: ASSETS.bannerCaMau,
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
    image: ASSETS.bannerChongqing,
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

export const LATEST_CHEAP_TICKETS: LatestCheapTicket[] = [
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
    airlineIcon: ASSETS.airlineVN,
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
    airlineIcon: ASSETS.airlineVJ,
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
    airlineIcon: ASSETS.airlineVU,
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
    airlineIcon: ASSETS.airline9G,
  },
];

export const BANK_ACCOUNTS: BankAccount[] = [
  { id: 'bank-vcb', bank: 'Vietcombank (VCB)', branch: 'Sở Giao Dịch Hà Nội', accountNumber: '0011004068888', holder: 'CÔNG TY TNHH VÉ MÁY BAY TRỰC TUYẾN ABAY' },
  { id: 'bank-tcb', bank: 'Techcombank (TCB)', branch: 'Chi nhánh Bà Triệu', accountNumber: '19026868688888', holder: 'CÔNG TY TNHH VÉ MÁY BAY TRỰC TUYẾN ABAY' },
  { id: 'bank-bidv', bank: 'BIDV', branch: 'Chi nhánh Hai Bà Trưng', accountNumber: '12110000388888', holder: 'CÔNG TY TNHH VÉ MÁY BAY TRỰC TUYẾN ABAY' },
  { id: 'bank-mb', bank: 'MB Bank (Quân Đội)', branch: 'Chi nhánh Điện Biên Phủ', accountNumber: '0051109998888', holder: 'CÔNG TY TNHH VÉ MÁY BAY TRỰC TUYẾN ABAY' },
  { id: 'bank-vtb', bank: 'VietinBank', branch: 'Chi nhánh TP. Hà Nội', accountNumber: '112000123888', holder: 'CÔNG TY TNHH VÉ MÁY BAY TRỰC TUYẾN ABAY' },
  { id: 'bank-acb', bank: 'ACB', branch: 'Chi nhánh Tân Định TP.HCM', accountNumber: '158886868', holder: 'CÔNG TY TNHH VÉ MÁY BAY TRỰC TUYẾN ABAY' },
];

export const DEFAULT_SITE_CONFIG: SiteConfig = {
  hotline: DEFAULT_HOTLINE,
  workingHoursNotice: 'Giờ làm việc: từ 0h-24h, liên tục không nghỉ, kể cả chủ nhật, các ngày lễ tết',
  email: 'contact@abay.vn',
  hanoiAddress: '324 Phố Huế, P.Hai Bà Trưng, Hà Nội',
  saigonAddress: '52 Huỳnh Khương Ninh, P.Tân Định, Tp Hồ Chí Minh',
  bankAccounts: BANK_ACCOUNTS,
  latestCheapTickets: LATEST_CHEAP_TICKETS,
  promoBanners: PROMO_BANNERS,
};

export const CUSTOMER_REVIEWS: CustomerReview[] = [
  {
    id: 'r1',
    author: 'Tạ Mạnh Dũng',
    phone: '090742XXXX',
    route: 'Tư vấn giấy tờ bay',
    comment:
      'Dear Abay Mình mất chứng minh nhân dân, cung mất cả giấy tờ xe các loại, nay mình xin được giấy xác nhận của địa phương vậy có mua được vé và làm thủ tục bay bình thường không? Nhờ Abay hướng dẫn rất tận tình.',
  },
  {
    id: 'r2',
    author: 'Phạm Văn Đức',
    phone: '097798XXXX',
    route: 'Hà Nội - TP.HCM',
    comment:
      'Đây là lần đầu tiên mình đặt vé máy bay trực tuyến qua Abay.vn. Đây là 1 hình thức đặt vé và thanh toán cực kỳ thuận tiện và nhanh chóng, chỉ vài phút là có mã đặt chỗ gửi về điện thoại.',
  },
  {
    id: 'r3',
    author: 'Phạm Hoàng Aí Lệ',
    phone: '093551XXXX',
    route: 'Đà Nẵng - Hà Nội',
    comment:
      'Tôi thích trang web này cung cấp nhiều thông tin bổ ích trong việc lựa chọn đường bay và so sánh giá vé các hãng rất rõ ràng.',
  },
  {
    id: 'r4',
    author: 'Ngô Thu Hương',
    phone: '0123664XXXX',
    route: 'TP.HCM - Đà Nẵng',
    comment:
      'Đây là lần đầu tiên tôi đặt vé tại abay.vn cho cả gđ đi Đà Nẵng, cảm nhận là rất tuyệt, dịch vụ hoàn hảo, tôi có thể lựa chọn giá vé phù hợp với lịch trình của gia đình.',
  },
  {
    id: 'r5',
    author: 'Ngọc Anh',
    phone: '093455XXXX',
    route: 'Hà Nội - Phú Quốc',
    comment: 'Rất hài lòng với dịch vụ của cty. Cám ơn bạn Hiếu đã tư vấn nhiệt tình cho tôi.',
  },
  {
    id: 'r6',
    author: 'Đào Trung Dũng',
    phone: '090402XXXX',
    route: 'Khách hàng thân thiết',
    comment: 'Rất cám ơn các bạn đã cho tôi một địa chỉ tin cậy để giao dịch.',
  },
];

export const FAQ_ITEMS: FaqItem[] = [
  {
    id: 'item-25',
    question: 'Làm thủ tục bay (check-in) tại sân bay cần những giấy tờ gì?',
    answerParagraphs: [
      'Khi làm thủ tục bay (check-in) tại sân bay bạn cần mang theo vé máy bay (mã đặt chỗ) và Căn Cước Công Dân (CCCD), ảnh và các thông tin rõ ràng.',
      'Trong trường hợp không có Căn Cước Công Dân (CCCD) bạn có thể thay thế bằng những giấy tờ khác như hộ chiếu, bằng lái xe, hoặc giấy xác nhận nhân thân có xác nhận của công an địa phương.',
    ],
  },
  {
    id: 'item-30',
    question: 'Tôi có được mang theo thịt tươi sống và hải sản theo hành lý lên máy bay không?',
    answerParagraphs: [
      'Đối với hành lý là thịt tươi sống và hải sản, bạn cần đóng gói đúng quy chuẩn chống rò rỉ nước và mùi (thùng xốp bọc kín băng keo, không chứa đá ướt tan chảy).',
      'Phần lớn các hãng chỉ chấp nhận vận chuyển dưới dạng hành lý ký gửi, không mang lên khoang hành khách dưới dạng xách tay.',
    ],
  },
  {
    id: 'item-35',
    question: 'Tôi muốn đổi ngày bay và giờ bay thì có làm như thế nào?',
    answerParagraphs: [
      '- Đối với hãng VietJet Air, vé Skyboss sẽ được miễn phí thay đổi. Các loại vé còn lại mất phí đổi.',
      '- Đối với hãng Pacific Airlines nếu mua vé Gói Linh hoạt hoặc Gói Tối ưu bạn sẽ được miễn phí thay đổi. Các loại vé còn lại mất phí đổi.',
      '- Đối với hãng Vietnam Airlines, vé hạng Thương gia linh hoạt và Phổ thông linh hoạt sẽ được miễn phí thay đổi. Các hạng còn lại mất phí.',
      '- Đối với hãng Bamboo Airways, vé Business sẽ được miễn phí thay đổi. Các loại vé còn lại mất phí đổi.',
      'Liên hệ tổng đài 0989199990 (0h-24h) để nhân viên ABAY kiểm tra điều kiện vé và hỗ trợ đổi nhanh nhất.',
    ],
  },
  {
    id: 'item-38',
    question: 'Đi máy bay cần mang những loại giấy tờ gì?',
    answerParagraphs: [
      'Từ ngày 01/01/2025, chứng minh nhân dân (CMND cũ) không còn được chấp nhận trên các chuyến bay nội địa. Thay vào đó, bạn cần xuất trình một trong các giấy tờ sau:',
      '- Căn cước công dân (CCCD) hoặc tài khoản định danh điện tử VNeID mức độ 2',
      '- Hộ chiếu hoặc giấy thông hành',
      '- Thị thực rời, thẻ thường trú, thẻ tạm trú, hoặc Giấy xác nhận nhân thân hợp lệ.',
    ],
  },
  {
    id: 'item-24',
    question: 'Em bé bao nhiêu tuổi thì được đi máy bay? Và cần những giấy tờ gì?',
    answerParagraphs: [
      'Em bé từ 14 ngày tuổi trở lên và có sức khỏe bình thường là có thể đi máy bay.',
      'Giấy tờ cần mang theo là Giấy khai sinh bản gốc hoặc bản sao trích lục (hoặc giấy chứng sinh đối với trẻ dưới 1 tháng tuổi chưa có giấy khai sinh).',
    ],
  },
  {
    id: 'item-5',
    question: 'Khi mua vé máy bay giá rẻ tại ABAY tôi có cần xuất trình căn cước công dân không?',
    answerParagraphs: [
      'Khi mua vé máy bay tại ABAY bạn không cần xuất trình căn cước công dân. Bạn chỉ cần cung cấp chính xác họ tên theo giấy tờ tùy thân để đặt chỗ, và xuất trình CCCD/Hộ chiếu khi làm thủ tục tại sân bay.',
    ],
  },
  {
    id: 'item-26',
    question: 'Tôi cần có mặt ở sân bay trước bao nhiêu lâu để làm thủ tục bay?',
    answerParagraphs: [
      'Đối với chuyến bay nội địa: Bạn nên có mặt ở sân bay 2 giờ trước giờ khởi hành dự kiến. Thời gian đóng quầy làm thủ tục (kết thúc chấp nhận hành khách): 40 phút trước giờ khởi hành dự kiến.',
      'Đối với chuyến bay quốc tế xuất phát từ Việt Nam: Bạn nên có mặt ở sân bay 3 giờ trước giờ khởi hành dự kiến. Thời gian đóng quầy làm thủ tục: 50 phút trước giờ khởi hành dự kiến.',
    ],
  },
  {
    id: 'item-29',
    question: 'Tôi có được mang theo trái cây và rau xanh theo hành lý lên máy bay không?',
    answerParagraphs: [
      'Đối với hành lý là trái cây và rau xanh trên chuyến bay nội địa, bạn cần đóng gói gọn gàng, sạch sẽ. Riêng các loại trái cây có mùi nặng như sầu riêng, mít... bắt buộc phải đóng thùng kín và gửi theo đường hành lý ký gửi.',
    ],
  },
  {
    id: 'item-37',
    question: 'Làm thế nào để tôi tìm được vé máy bay giá rẻ nhất?',
    answerParagraphs: [
      'Hệ thống của ABAY hiển thị và so sánh giá vé máy bay của tất cả các hãng hàng không nội địa VietJet, Vietravel, Vietnam Airlines, Bamboo, Sun Phú Quốc Airways cùng hàng trăm hãng hàng không uy tín trên thế giới.',
      'Hãy chọn hành trình bay ở khung tìm kiếm bên trên, hệ thống sẽ tự động sắp xếp chuyến bay từ giá rẻ nhất để bạn lựa chọn.',
    ],
  },
  {
    id: 'item-23',
    question: 'Phụ nữ mang thai đi máy bay cần lưu ý những gì?',
    answerParagraphs: [
      'Phụ nữ mang thai có sức khỏe tốt hoàn toàn có thể đi máy bay. Tuy nhiên cần mang theo sổ khám thai định kỳ hoặc giấy xác nhận đủ sức khỏe bay của bác sĩ (đặc biệt với thai kỳ từ 28 tuần trở lên) theo quy định của từng hãng hàng không.',
    ],
  },
  {
    id: 'item-33',
    question: 'Giá vé máy bay của trẻ em được tính như thế nào?',
    answerParagraphs: [
      'Vietnam Airlines: Em bé dưới 2 tuổi bằng 10% giá vé cơ bản người lớn; Trẻ em từ 2 đến dưới 12 tuổi bằng 90% giá vé cơ bản người lớn.',
      'VietJet Air & Pacific Airlines: Em bé dưới 2 tuổi miễn phí vé cơ bản (thu phí phục vụ); Trẻ em từ 2 đến dưới 12 tuổi bằng giá vé cơ bản người lớn.',
      'Bamboo Airways: Trẻ em từ 2 đến dưới 12 tuổi tính 75% giá vé người lớn; Em bé dưới 2 tuổi miễn phí vé cơ bản (thu phí phục vụ).',
      'Vietravel Airlines: Trẻ em từ 2 đến dưới 12 tuổi bằng giá vé cơ bản người lớn; Em bé dưới 2 tuổi miễn phí vé cơ bản (thu phí phục vụ).',
    ],
  },
  {
    id: 'item-22',
    question: 'Tôi bị mất căn cước công dân (CCCD) thì có được bay không ?',
    answerParagraphs: [
      'Bạn bị mất Căn Cước Công Dân (CCCD) thì có thể dùng một số loại giấy tờ khác để thay thế như: Hộ chiếu còn hạn, Giấy phép lái xe, hoặc Giấy xác nhận nhân thân có dán ảnh và đóng dấu giáp lai của Công an phường/xã nơi cư trú.',
    ],
  },
  {
    id: 'item-39',
    question: 'Tại sao ABAY là website bán vé máy bay giá rẻ tốt nhất?',
    answerParagraphs: [
      'ABAY sở hữu nhiều ưu điểm vượt trội như: Giao diện website thân thiện, dễ sử dụng trên đa nền tảng.',
      'Chức năng tìm kiếm và so sánh giá vé minh bạch của tất cả các hãng hàng không với đầy đủ chặng bay, giá vé, giờ bay.',
      'Đặc biệt ABAY phục vụ chăm sóc khách hàng liên tục 0h-24h không nghỉ, kể cả ngày lễ Tết.',
    ],
  },
  {
    id: 'item-31',
    question: 'Khi đi máy bay tôi có được mang theo rượu và nước mắm không?',
    answerParagraphs: [
      'Khi đi máy bay nội địa bạn có thể mang theo rượu (tuân thủ giới hạn nồng độ cồn theo quy định hàng không) và nước mắm dưới dạng hành lý ký gửi đóng chai nhựa bọc chống vỡ, chống tràn kỹ lưỡng.',
    ],
  },
];

export function formatVnd(amount: number): string {
  return `${new Intl.NumberFormat('vi-VN').format(amount)} đ`;
}

const SHORT_DOMESTIC_ROUTES = new Set([
  'SGN-PQC', 'PQC-SGN',
  'SGN-CXR', 'CXR-SGN',
  'SGN-DLI', 'DLI-SGN',
  'SGN-BMV', 'BMV-SGN',
  'SGN-VCS', 'VCS-SGN',
  'SGN-CAH', 'CAH-SGN',
  'SGN-VKG', 'VKG-SGN',
  'SGN-UIH', 'UIH-SGN',
  'SGN-TBB', 'TBB-SGN',
  'HAN-VII', 'VII-HAN',
  'HAN-DIN', 'DIN-HAN',
  'HAN-VDH', 'VDH-HAN',
  'HAN-DAD', 'DAD-HAN',
  'HAN-HUI', 'HUI-HAN',
  'DAD-CXR', 'CXR-DAD',
]);

function roundToTenThousand(amount: number): number {
  return Math.round(amount / 10000) * 10000;
}

export function generateFlightsForSearch(
  params: SearchParams,
  isReturn = false,
  cheapTickets: LatestCheapTicket[] = LATEST_CHEAP_TICKETS
): FlightOption[] {
  const fromCode = isReturn ? params.toCode : params.fromCode;
  const fromCity = isReturn ? params.toCity : params.fromCity;
  const toCode = isReturn ? params.fromCode : params.toCode;
  const toCity = isReturn ? params.fromCity : params.toCity;

  const fromAirport = AIRPORTS.find((a) => a.code === fromCode);
  const toAirport = AIRPORTS.find((a) => a.code === toCode);
  const isInternational = !fromAirport?.isDomestic || !toAirport?.isDomestic;

  const matchedLatest = cheapTickets.find(
    (t) =>
      (t.fromCode === fromCode && t.toCode === toCode) ||
      (t.fromCode === toCode && t.toCode === fromCode)
  );

  const targetDateStr = isReturn && params.returnDate ? params.returnDate : params.departDate;
  const targetTimeMs = Date.parse(targetDateStr);
  const nowMs = Date.now();
  const daysOut = Number.isFinite(targetTimeMs)
    ? Math.max(0, Math.round((targetTimeMs - nowMs) / (1000 * 60 * 60 * 24)))
    : 14;

  // Lead-time demand multiplier matching realistic airline yield curves
  const leadMultiplier =
    daysOut <= 2 ? 1.35 : daysOut <= 7 ? 1.18 : daysOut <= 21 ? 1.0 : 0.92;

  const seedOffset =
    (fromCode.charCodeAt(0) + toCode.charCodeAt(0) + (targetDateStr.charCodeAt(8) || 3)) % 5;

  let baseAnchor: number;
  let flightDuration: string;

  if (!isInternational) {
    const isShortHop = SHORT_DOMESTIC_ROUTES.has(`${fromCode}-${toCode}`);
    const defaultDomestic = isShortHop
      ? 490000 + seedOffset * 40000
      : 690000 + seedOffset * 50000;
    const rawAnchor =
      matchedLatest && matchedLatest.basePrice >= 350000
        ? matchedLatest.basePrice
        : defaultDomestic;
    baseAnchor = Math.max(390000, roundToTenThousand(rawAnchor * leadMultiplier));
    flightDuration = isShortHop ? '1g 15p' : '2g 05p';
  } else {
    const intlRegion = !toAirport?.isDomestic ? toAirport?.region : fromAirport?.region;
    if (intlRegion === 'ĐÔNG NAM Á') {
      baseAnchor = roundToTenThousand((1390000 + seedOffset * 180000) * leadMultiplier);
      flightDuration = '2g 15p';
    } else if (intlRegion === 'ĐÔNG BẮC Á' || intlRegion === 'NAM Á') {
      baseAnchor = roundToTenThousand((2890000 + seedOffset * 320000) * leadMultiplier);
      flightDuration = '4g 45p';
    } else {
      baseAnchor = roundToTenThousand((9500000 + seedOffset * 650000) * leadMultiplier);
      flightDuration = '11g 30p';
    }
  }

  const templates: Array<{
    airlineCode: AirlineCode;
    flightNum: string;
    depart: string;
    arrive: string;
    duration: string;
    aircraft: string;
    cabin: string;
    multiplier: number;
    taxAndFee: number;
    fixedBase?: number;
  }> = [
    {
      airlineCode: 'VU',
      flightNum: `VU ${312 + seedOffset}`,
      depart: '06:15',
      arrive: isInternational ? '10:35' : '08:20',
      duration: flightDuration,
      aircraft: 'Airbus A321',
      cabin: 'Phổ thông Tiết kiệm',
      multiplier: 1.0,
      taxAndFee: isInternational ? 1480000 : 588000,
      fixedBase:
        matchedLatest?.airlineCode === 'VU' && matchedLatest.basePrice >= 350000
          ? matchedLatest.basePrice
          : undefined,
    },
    {
      airlineCode: '9G',
      flightNum: `9G ${108 + seedOffset}`,
      depart: '08:40',
      arrive: isInternational ? '13:10' : '10:45',
      duration: flightDuration,
      aircraft: 'Airbus A321neo',
      cabin: 'Economy Lite',
      multiplier: 1.06,
      taxAndFee: isInternational ? 1520000 : 598000,
      fixedBase:
        matchedLatest?.airlineCode === '9G' && matchedLatest.basePrice >= 350000
          ? matchedLatest.basePrice
          : undefined,
    },
    {
      airlineCode: 'VJ',
      flightNum: `VJ ${142 + seedOffset * 2}`,
      depart: '11:25',
      arrive: isInternational ? '15:50' : '13:30',
      duration: flightDuration,
      aircraft: 'Airbus A321',
      cabin: 'Eco',
      multiplier: 1.12,
      taxAndFee: isInternational ? 1490000 : 588000,
      fixedBase:
        matchedLatest?.airlineCode === 'VJ' && matchedLatest.basePrice >= 350000
          ? matchedLatest.basePrice
          : undefined,
    },
    {
      airlineCode: 'VN',
      flightNum: `VN ${248 + seedOffset}`,
      depart: '14:00',
      arrive: isInternational ? '18:15' : '16:10',
      duration: flightDuration,
      aircraft: 'Boeing 787-9',
      cabin: 'Phổ thông Siêu tiết kiệm',
      multiplier: 1.38,
      taxAndFee: isInternational ? 1780000 : 668000,
      fixedBase:
        matchedLatest?.airlineCode === 'VN' && matchedLatest.basePrice >= 350000
          ? matchedLatest.basePrice
          : undefined,
    },
    {
      airlineCode: 'VJ',
      flightNum: `VJ ${178 + seedOffset}`,
      depart: '17:50',
      arrive: isInternational ? '22:15' : '19:55',
      duration: flightDuration,
      aircraft: 'Airbus A320',
      cabin: 'Deluxe',
      multiplier: 1.48,
      taxAndFee: isInternational ? 1490000 : 588000,
    },
    {
      airlineCode: 'VN',
      flightNum: `VN ${266 + seedOffset}`,
      depart: '20:30',
      arrive: isInternational ? '00:45' : '22:40',
      duration: flightDuration,
      aircraft: 'Airbus A350',
      cabin: 'Phổ thông Linh hoạt',
      multiplier: 1.72,
      taxAndFee: isInternational ? 1780000 : 668000,
    },
  ];

  const intlRegionTax =
    isInternational &&
    ((!toAirport?.isDomestic && toAirport?.region !== 'ĐÔNG NAM Á') ||
      (!fromAirport?.isDomestic && fromAirport?.region !== 'ĐÔNG NAM Á'))
      ? toAirport?.region === 'ĐÔNG BẮC Á' ||
        toAirport?.region === 'NAM Á' ||
        fromAirport?.region === 'ĐÔNG BẮC Á' ||
        fromAirport?.region === 'NAM Á'
        ? 680000
        : 2250000
      : 0;

  return templates
    .map((tpl, idx) => {
      const info = AIRLINES[tpl.airlineCode];
      const basePrice =
        tpl.fixedBase !== undefined
          ? roundToTenThousand(tpl.fixedBase * leadMultiplier)
          : roundToTenThousand(baseAnchor * tpl.multiplier);
      return {
        id: `${isReturn ? 'ret' : 'out'}-${tpl.flightNum.replace(/\s+/g, '')}-${idx}`,
        airlineCode: tpl.airlineCode,
        airlineName: info.name,
        airlineIcon: info.icon,
        flightNumber: tpl.flightNum,
        fromCode,
        fromCity,
        toCode,
        toCity,
        departTime: tpl.depart,
        arriveTime: tpl.arrive,
        duration: tpl.duration,
        stops: 0,
        aircraft: tpl.aircraft,
        cabinClass: tpl.cabin,
        basePrice,
        taxAndFee: tpl.taxAndFee + intlRegionTax,
        seatsLeft: ((idx + seedOffset) % 6) + 2,
      };
    })
    .sort((a, b) => a.basePrice - b.basePrice);
}

export function calculateRealisticLegTotal(
  flight: FlightOption,
  adults: number,
  children: number,
  infants: number
): number {
  const adultTotal = (flight.basePrice + flight.taxAndFee) * adults;
  const childRate = flight.airlineCode === 'VN' ? 0.9 : flight.airlineCode === 'QH' ? 0.75 : 1;
  const childTotal =
    (roundToTenThousand(flight.basePrice * childRate) + Math.round(flight.taxAndFee * 0.85)) *
    children;
  const infantPerPax =
    flight.airlineCode === 'VN'
      ? Math.max(110000, roundToTenThousand(flight.basePrice * 0.1))
      : 110000;
  const infantTotal = infantPerPax * infants;
  return adultTotal + childTotal + infantTotal;
}
