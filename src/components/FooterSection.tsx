import React from 'react';
import { ASSETS, DEFAULT_SITE_CONFIG } from '../data/abayData';
import { Language, SiteConfig } from '../types/flight';
import { ActiveModalType } from './InfoModals';

interface FooterSectionProps {
  lang: Language;
  siteConfig?: SiteConfig;
  onOpenModal: (modal: ActiveModalType) => void;
  onJumpToSection: (id: string) => void;
}

export const FooterSection: React.FC<FooterSectionProps> = ({
  lang,
  siteConfig = DEFAULT_SITE_CONFIG,
  onOpenModal,
  onJumpToSection,
}) => {
  const isVi = lang === 'vi';
  const hotline = siteConfig.hotline || DEFAULT_SITE_CONFIG.hotline;

  return (
    <footer
      className="text-blue-100 relative overflow-hidden border-t-4 border-[#f58220]"
      style={{
        backgroundColor: '#0b3878',
        backgroundImage: `linear-gradient(to bottom, rgba(11, 56, 120, 0.90), rgba(8, 39, 86, 0.95)), url(${ASSETS.footerWorldMap})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
      }}
    >
      <div className="max-w-[1040px] mx-auto px-4 py-8 text-xs">
        {/* Top Links Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-6 pb-6 border-b border-white/15">
          <div className="lg:col-span-3">
            <p className="font-bold text-white text-sm mb-2.5">
              {isVi ? 'Bạn còn thắc mắc' : 'Customer Support'}
            </p>
            <ul className="space-y-1.5">
              <li>
                <button
                  type="button"
                  onClick={() => onOpenModal('contact')}
                  className="hover:text-amber-300 transition-colors cursor-pointer"
                >
                  {isVi ? 'Liên hệ' : 'Contact Us'}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onOpenModal('payment')}
                  className="hover:text-amber-300 transition-colors cursor-pointer"
                >
                  {isVi ? 'Hướng dẫn thanh toán' : 'Payment Guide'}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onOpenModal('bank')}
                  className="hover:text-amber-300 transition-colors cursor-pointer"
                >
                  {isVi ? 'Thông tin chuyển khoản' : 'Bank Transfer Details'}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onOpenModal('guide')}
                  className="hover:text-amber-300 transition-colors cursor-pointer"
                >
                  {isVi ? 'Hướng dẫn đặt vé' : 'Booking Guide'}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onJumpToSection('faq-section')}
                  className="hover:text-amber-300 transition-colors cursor-pointer"
                >
                  {isVi ? 'Câu hỏi thường gặp' : 'FAQ'}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onOpenModal('contact')}
                  className="hover:text-amber-300 transition-colors cursor-pointer"
                >
                  {isVi ? 'Chăm sóc khách hàng' : 'Customer Care 24/7'}
                </button>
              </li>
            </ul>
          </div>

          <div className="lg:col-span-3">
            <p className="font-bold text-white text-sm mb-2.5">
              {isVi ? 'Về chúng tôi' : 'About ABAY'}
            </p>
            <ul className="space-y-1.5">
              <li>
                <button
                  type="button"
                  onClick={() => onOpenModal('about')}
                  className="hover:text-amber-300 transition-colors cursor-pointer"
                >
                  {isVi ? 'Giới thiệu về Abay' : 'About Abay'}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onOpenModal('about')}
                  className="hover:text-amber-300 transition-colors cursor-pointer"
                >
                  {isVi ? 'Các đơn vị hợp tác' : 'Airline Partners'}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onOpenModal('contact')}
                  className="hover:text-amber-300 transition-colors cursor-pointer"
                >
                  {isVi ? 'Cơ hội hợp tác' : 'Partnership'}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onJumpToSection('promo-slider')}
                  className="hover:text-amber-300 transition-colors cursor-pointer"
                >
                  {isVi ? 'Tin tức & Khuyến mại' : 'News & Promotions'}
                </button>
              </li>
            </ul>
          </div>

          <div className="lg:col-span-2">
            <p className="font-bold text-white text-sm mb-2.5">
              {isVi ? 'Quản lý đặt hàng' : 'Manage Orders'}
            </p>
            <ul className="space-y-1.5">
              <li>
                <button
                  type="button"
                  onClick={() => onOpenModal('bookings')}
                  className="hover:text-amber-300 transition-colors cursor-pointer"
                >
                  {isVi ? 'Xem đơn hàng' : 'Check My Booking'}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onOpenModal('payment')}
                  className="hover:text-amber-300 transition-colors cursor-pointer"
                >
                  {isVi ? 'Thanh toán trực tuyến' : 'Online Payment'}
                </button>
              </li>
            </ul>
          </div>

          <div className="lg:col-span-4 flex flex-col sm:flex-row lg:flex-col items-start sm:items-center lg:items-end justify-between gap-4">
            <div className="flex items-center gap-3">
              <a
                href="https://www.facebook.com/abay.vn"
                target="_blank"
                rel="noreferrer"
                title="ABAY trên Facebook"
                className="hover:opacity-90 transition-opacity"
              >
                <img src={ASSETS.facebook} alt="Facebook" className="w-8 h-8 object-contain" />
              </a>
              <a
                href="https://twitter.com/Abay_vn"
                target="_blank"
                rel="noreferrer"
                title="ABAY trên Twitter"
                className="hover:opacity-90 transition-opacity"
              >
                <img src={ASSETS.twitter} alt="Twitter" className="w-8 h-8 object-contain" />
              </a>
            </div>

            <div className="bg-white/95 rounded-md px-2.5 py-1.5">
              <img
                src={ASSETS.boCongThuong}
                alt="Đã thông báo Bộ Công Thương"
                className="h-10 w-auto object-contain"
              />
            </div>
          </div>
        </div>

        {/* Office Locations */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 py-6 border-b border-white/15">
          <div className="flex items-start gap-3.5">
            <button
              type="button"
              onClick={() => onOpenModal('map-sgn')}
              className="shrink-0 rounded overflow-hidden border border-white/25 hover:border-amber-300 transition-colors cursor-pointer"
              title="Xem bản đồ văn phòng TP.HCM"
            >
              <img
                src={ASSETS.saigonPhoto}
                alt="ABAY TẠI Tp Hồ Chí Minh"
                className="w-20 h-16 object-cover"
              />
            </button>
            <div className="leading-relaxed">
              <div className="font-bold text-white uppercase">ABAY TẠI TP HỒ CHÍ MINH</div>
              <div>{siteConfig.saigonAddress}</div>
              <div>
                Website:{' '}
                <a href="#book-ticket" className="text-amber-300 hover:underline">
                  www.abay.vn
                </a>{' '}
                - Email:{' '}
                <a href={`mailto:${siteConfig.email}`} className="text-amber-300 hover:underline">
                  {siteConfig.email}
                </a>
              </div>
              <div className="font-tabular">
                Tổng đài: {hotline} - Fax: (+84) 24 3533 5403
              </div>
            </div>
          </div>

          <div className="flex items-start gap-3.5">
            <button
              type="button"
              onClick={() => onOpenModal('map-han')}
              className="shrink-0 rounded overflow-hidden border border-white/25 hover:border-amber-300 transition-colors cursor-pointer"
              title="Xem bản đồ văn phòng Hà Nội"
            >
              <img
                src={ASSETS.hanoiPhoto}
                alt="ABAY TẠI HÀ NỘI"
                className="w-20 h-16 object-cover"
              />
            </button>
            <div className="leading-relaxed">
              <div className="font-bold text-white uppercase">ABAY TẠI HÀ NỘI</div>
              <div>{siteConfig.hanoiAddress}</div>
              <div>
                Website:{' '}
                <a href="#book-ticket" className="text-amber-300 hover:underline">
                  www.abay.vn
                </a>{' '}
                - Email:{' '}
                <a href={`mailto:${siteConfig.email}`} className="text-amber-300 hover:underline">
                  {siteConfig.email}
                </a>
              </div>
              <div className="font-tabular">
                Tổng đài: {hotline} - Fax: (+84) 24 3533 5403
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Copyright */}
        <div className="pt-5 text-center text-[11px] text-blue-200/90 leading-relaxed">
          <div>Công ty TNHH vé máy bay trực tuyến ABAY</div>
          <div>Số ĐKKD 0105795184 - Mã số thuế 0105795184</div>
          <div>© 2012 ABAY Copyright. All Rights Reserved</div>
        </div>
      </div>
    </footer>
  );
};
