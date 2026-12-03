import React from 'react';
import { ASSETS, DEFAULT_SITE_CONFIG } from '../data/abayData';
import { Language, SiteConfig } from '../types/flight';

interface ServicePaymentSectionProps {
  lang: Language;
  siteConfig?: SiteConfig;
  onOpenModal: (
    modal: 'map-han' | 'map-sgn' | 'bank' | 'payment' | 'contact'
  ) => void;
  onFocusSearch: () => void;
  onOpenLiveChat: () => void;
}

export const ServicePaymentSection: React.FC<ServicePaymentSectionProps> = ({
  lang,
  siteConfig = DEFAULT_SITE_CONFIG,
  onOpenModal,
  onFocusSearch,
  onOpenLiveChat,
}) => {
  const isVi = lang === 'vi';
  const hotline = siteConfig.hotline || DEFAULT_SITE_CONFIG.hotline;
  const cleanTel = hotline.replace(/\s+/g, '');

  return (
    <section
      id="payment-section"
      className="max-w-[1040px] mx-auto px-4 py-6 bg-white border-t border-slate-200"
    >
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Left: Các hình thức mua vé máy bay giá rẻ */}
        <div className="border border-slate-200 rounded-lg p-5 bg-[#fcfdff]">
          <h3 className="text-lg sm:text-xl font-bold text-[#0c4da2] border-b-2 border-[#0c4da2]/20 pb-2.5 mb-4">
            {isVi
              ? 'Các hình thức mua vé máy bay giá rẻ'
              : 'Ways to Buy Cheap Flight Tickets'}
          </h3>

          <ul className="space-y-4 text-sm text-slate-700">
            {/* Step 1 */}
            <li className="flex items-start gap-3 pb-3 border-b border-slate-100">
              <img
                src={ASSETS.num1}
                alt="1"
                className="w-7 h-7 object-contain shrink-0 mt-0.5"
              />
              <div>
                <button
                  type="button"
                  onClick={onFocusSearch}
                  className="font-semibold text-slate-900 hover:text-[#0c4da2] text-left cursor-pointer"
                >
                  {isVi
                    ? 'Trực tiếp lên website, nhanh nhất - tiện nhất'
                    : 'Book directly online — fastest & most convenient'}
                </button>
                <p className="text-xs text-slate-500 mt-0.5">
                  {isVi
                    ? 'So sánh giá vé tất cả các hãng và giữ chỗ tức thì trong 3 phút.'
                    : 'Compare fares across all airlines and reserve instantly in 3 minutes.'}
                </p>
              </div>
            </li>

            {/* Step 2 */}
            <li className="flex items-start gap-3 pb-3 border-b border-slate-100">
              <img
                src={ASSETS.num2}
                alt="2"
                className="w-7 h-7 object-contain shrink-0 mt-0.5"
              />
              <div className="flex-1">
                <div className="font-semibold text-slate-900 mb-2">
                  {isVi ? 'Qua chat trực tuyến' : 'Via live chat'}
                </div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={onOpenLiveChat}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-[#0c4da2]/30 bg-blue-50 hover:bg-[#0c4da2] hover:text-white text-[#0c4da2] transition-colors cursor-pointer text-xs font-bold"
                  >
                    <span>{isVi ? 'Mở khung Chat trực tiếp 24/7' : 'Open Live Chat 24/7'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={onOpenLiveChat}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded border border-slate-200 bg-white hover:border-blue-300 transition-colors cursor-pointer"
                    title="Chat trực tuyến với tư vấn viên ABAY"
                  >
                    <img
                      src={ASSETS.messenger}
                      alt="Messenger"
                      className="w-6 h-6 object-contain"
                    />
                    <span className="text-xs font-medium text-slate-700">
                      Messenger
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={onOpenLiveChat}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded border border-slate-200 bg-white hover:border-blue-300 transition-colors cursor-pointer"
                    title="Chat trực tuyến với tư vấn viên ABAY"
                  >
                    <img
                      src={ASSETS.zalo}
                      alt="Zalo"
                      className="w-6 h-6 object-contain"
                    />
                    <span className="text-xs font-medium text-slate-700">Zalo</span>
                  </button>
                </div>
              </div>
            </li>

            {/* Step 3 */}
            <li className="flex items-start gap-3 pb-3 border-b border-slate-100">
              <img
                src={ASSETS.num3}
                alt="3"
                className="w-7 h-7 object-contain shrink-0 mt-0.5"
              />
              <div>
                <div className="font-semibold text-slate-900 mb-1.5">
                  {isVi ? 'Gọi điện thoại cho Abay' : 'Call ABAY Hotline'}
                </div>
                <div className="flex items-center gap-2.5">
                  <img
                    src={ASSETS.phone}
                    alt="Điện thoại"
                    className="w-6 h-6 object-contain"
                  />
                  <span className="text-sm font-bold text-[#0c4da2]">
                    {isVi ? 'Tổng đài:' : 'Hotline:'}{' '}
                    <a
                      href={`tel:${cleanTel}`}
                      className="text-lg font-extrabold text-[#e84e0f] hover:underline font-tabular"
                    >
                      {hotline}
                    </a>
                  </span>
                </div>
              </div>
            </li>

            {/* Step 4 */}
            <li className="flex items-start gap-3">
              <img
                src={ASSETS.num4}
                alt="4"
                className="w-7 h-7 object-contain shrink-0 mt-0.5"
              />
              <div className="flex-1">
                <div className="font-semibold text-slate-900 mb-2">
                  {isVi
                    ? 'Đến trực tiếp văn phòng Abay Tại Hà Nội và Sài Gòn'
                    : 'Visit ABAY Offices in Hanoi and Ho Chi Minh City'}
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => onOpenModal('map-han')}
                    className="group border border-slate-200 rounded overflow-hidden hover:border-[#0c4da2] transition-colors text-left bg-white cursor-pointer"
                  >
                    <img
                      src={ASSETS.mapHaNoi}
                      alt="Văn phòng Abay tại Hà Nội"
                      className="w-full h-24 object-cover group-hover:scale-[1.02] transition-transform"
                    />
                    <div className="px-2 py-1 text-[11px] font-semibold text-[#0c4da2] bg-slate-50 truncate">
                      {siteConfig.hanoiAddress}
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => onOpenModal('map-sgn')}
                    className="group border border-slate-200 rounded overflow-hidden hover:border-[#0c4da2] transition-colors text-left bg-white cursor-pointer"
                  >
                    <img
                      src={ASSETS.mapSaiGon}
                      alt="Văn phòng Abay tại Sài Gòn"
                      className="w-full h-24 object-cover group-hover:scale-[1.02] transition-transform"
                    />
                    <div className="px-2 py-1 text-[11px] font-semibold text-[#0c4da2] bg-slate-50 truncate">
                      {siteConfig.saigonAddress}
                    </div>
                  </button>
                </div>
                <p className="text-[11px] text-slate-500 italic mt-1.5">
                  {isVi
                    ? 'Xin click vào ảnh để xem địa chỉ bản đồ'
                    : 'Click on a map preview to view office details'}
                </p>
              </div>
            </li>
          </ul>
        </div>

        {/* Right: Các hình thức thanh toán */}
        <div className="border border-slate-200 rounded-lg p-5 bg-[#fcfdff]">
          <div className="flex items-center justify-between border-b-2 border-[#0c4da2]/20 pb-2.5 mb-4">
            <h3 className="text-lg sm:text-xl font-bold text-[#0c4da2]">
              {isVi ? 'Các hình thức thanh toán' : 'Payment Methods'}
            </h3>
            <button
              type="button"
              onClick={() => onOpenModal('bank')}
              className="text-xs font-semibold text-[#e84e0f] hover:underline cursor-pointer"
            >
              {isVi ? 'Xem số tài khoản' : 'Bank accounts'}
            </button>
          </div>

          <ul className="divide-y divide-slate-100 text-xs sm:text-sm">
            <li className="py-3 first:pt-0 flex items-start gap-3">
              <div className="w-12 h-10 flex items-center justify-center shrink-0">
                <img
                  src={ASSETS.logoSquare}
                  alt="Thanh toán tại văn phòng Abay"
                  className="max-h-9 w-auto object-contain"
                />
              </div>
              <div>
                <div className="font-bold text-slate-900">
                  {isVi
                    ? 'Thanh toán bằng tiền mặt tại Văn phòng Abay'
                    : 'Cash payment at ABAY Offices'}
                </div>
                <p className="text-xs text-slate-600 mt-0.5">
                  {isVi
                    ? 'Sau khi đặt hàng thành công, Quý khách vui lòng qua văn phòng Abay để thanh toán và nhận vé.'
                    : 'Visit our Hanoi or Ho Chi Minh City offices after booking to pay and collect your ticket.'}
                </p>
              </div>
            </li>

            <li className="py-3 flex items-start gap-3">
              <div className="w-12 h-10 flex items-center justify-center shrink-0">
                <img
                  src={ASSETS.iconQR}
                  alt="Thanh toán bằng QR Code"
                  className="max-h-9 w-auto object-contain"
                />
              </div>
              <div>
                <div className="font-bold text-slate-900">
                  {isVi ? 'Thanh toán bằng QR Code' : 'Pay via QR Code'}
                </div>
                <p className="text-xs text-slate-600 mt-0.5">
                  {isVi
                    ? 'Quét QR code bằng ứng dụng của ngân hàng hoặc ví điện tử.'
                    : 'Scan QR code using any mobile banking app or e-wallet.'}
                </p>
              </div>
            </li>

            <li className="py-3 flex items-start gap-3">
              <div className="w-12 h-10 flex items-center justify-center shrink-0">
                <img
                  src={ASSETS.iconCard}
                  alt="Thanh toán qua cổng thanh toán điện tử"
                  className="max-h-9 w-auto object-contain"
                />
              </div>
              <div>
                <div className="font-bold text-slate-900">
                  {isVi
                    ? 'Thanh toán qua cổng thanh toán điện tử'
                    : 'Online Payment Gateways'}
                </div>
                <p className="text-xs text-slate-600 mt-0.5">
                  {isVi
                    ? 'Quý khách có thể thanh toán ngay (trực tuyến) qua cổng ZaloPay và OnePay.'
                    : 'Pay securely online with ZaloPay, OnePay, ATM, Visa, or Mastercard.'}
                </p>
              </div>
            </li>

            <li className="py-3 flex items-start gap-3">
              <div className="w-12 h-10 flex items-center justify-center shrink-0">
                <img
                  src={ASSETS.payoo}
                  alt="Thanh toán qua Payoo"
                  className="max-h-8 w-auto object-contain"
                />
              </div>
              <div>
                <div className="font-bold text-slate-900">
                  {isVi
                    ? 'Thanh toán qua các cửa hàng tiện ích'
                    : 'Convenience Store Network (Payoo)'}
                </div>
                <p className="text-xs text-slate-600 mt-0.5">
                  {isVi
                    ? 'Quý khách có thể qua các điểm giao dịch, cửa hàng tiện ích ngay gần nhà để thanh toán.'
                    : 'Pay in person at nearby convenience stores and Payoo counters nationwide.'}
                </p>
              </div>
            </li>

            <li className="pt-3 flex items-start gap-3">
              <div className="w-12 h-10 flex items-center justify-center shrink-0">
                <img
                  src={ASSETS.bankIcon}
                  alt="Thanh toán qua chuyển khoản"
                  className="max-h-9 w-auto object-contain"
                />
              </div>
              <div className="flex-1">
                <div className="font-bold text-slate-900">
                  {isVi ? 'Thanh toán qua chuyển khoản' : 'Bank Transfer'}
                </div>
                <p className="text-xs text-slate-600 mt-0.5">
                  {isVi
                    ? 'Quý khách có thể thanh toán bằng cách chuyển khoản trực tiếp tại ngân hàng, qua thẻ ATM, hoặc qua Internet banking.'
                    : 'Transfer via Internet Banking, ATM, or directly at bank counters.'}
                </p>
                <button
                  type="button"
                  onClick={() => onOpenModal('bank')}
                  className="mt-2.5 p-2 rounded border border-slate-200 bg-white hover:border-[#0c4da2] transition-colors block cursor-pointer"
                  title="Xem chi tiết số tài khoản các ngân hàng"
                >
                  <img
                    src={ASSETS.bankLogos}
                    alt="Vietcombank, Techcombank, MB, VietinBank, BIDV, HDBank, Agribank, Sacombank"
                    className="max-h-24 w-auto object-contain"
                  />
                </button>
              </div>
            </li>
          </ul>
        </div>
      </div>
    </section>
  );
};
