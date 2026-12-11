import { useCallback, useEffect, useState } from 'react';
import { AirportPickerModal } from './components/AirportPickerModal';
import { CustomerChatWidget } from './components/CustomerChatWidget';
import { FlightResultsSection } from './components/FlightResultsSection';
import { FooterSection } from './components/FooterSection';
import { HeaderNav } from './components/HeaderNav';
import { HeroSearchSection } from './components/HeroSearchSection';
import { ActiveModalType, InfoModals } from './components/InfoModals';
import { ReviewsFaqSection } from './components/ReviewsFaqSection';
import { ServicePaymentSection } from './components/ServicePaymentSection';
import { RefundSection } from './components/RefundSection';
import { CustomerProfileModal } from './components/CustomerProfileModal';
import { DEFAULT_SITE_CONFIG, generateFlightsForSearch } from './data/abayData';
import {
  AirlineCode,
  Airport,
  BookingRecord,
  ChatRedirectPayload,
  FlightOption,
  Language,
  PromoBanner,
  SearchParams,
  SiteConfig,
} from './types/flight';
import { fetchSiteConfig } from './lib/customerApi';
import type { CustomerProfile } from './lib/customerAuth';

const STORAGE_KEY = 'abay_demo_bookings_v1';

interface AppProps {
  customer: CustomerProfile;
  onLogout: () => void;
  onCustomerUpdated: (p: CustomerProfile) => void;
}

export default function App({ customer, onLogout, onCustomerUpdated }: AppProps) {
  const [profileOpen, setProfileOpen] = useState(false);
  const [lang, setLang] = useState<Language>('vi');
  const [siteConfig, setSiteConfig] = useState<SiteConfig>(DEFAULT_SITE_CONFIG);
  const [chatOpen, setChatOpen] = useState(false);
  const [pendingPaymentChat, setPendingPaymentChat] =
    useState<ChatRedirectPayload | null>(null);

  const [searchParams, setSearchParams] = useState<SearchParams>({
    fromCode: 'SGN',
    fromCity: 'Tp Hồ Chí Minh',
    toCode: 'HAN',
    toCity: 'Hà Nội',
    departDate: '2026-12-05',
    returnDate: '',
    adults: 1,
    children: 0,
    infants: 0,
    airlineFilter: 'ALL',
  });

  const [airportPickerMode, setAirportPickerMode] = useState<'departure' | 'arrival' | null>(null);
  const [isSearching, setIsSearching] = useState(false);
  const [resultsVisible, setResultsVisible] = useState(false);
  const [outboundFlights, setOutboundFlights] = useState<FlightOption[]>([]);
  const [returnFlights, setReturnFlights] = useState<FlightOption[]>([]);
  const [selectedAirline, setSelectedAirline] = useState<AirlineCode | 'ALL'>('ALL');

  const [activeModal, setActiveModal] = useState<ActiveModalType>(null);
  const [selectedPromo, setSelectedPromo] = useState<PromoBanner | null>(null);
  const [bookings, setBookings] = useState<BookingRecord[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? (JSON.parse(saved) as BookingRecord[]) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    fetchSiteConfig()
      .then((data) => {
        if (data && data.hotline) {
          setSiteConfig(data);
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(bookings));
    } catch {
      // ignore storage errors
    }
  }, [bookings]);

  const handleProceedToPaymentChat = useCallback((payload: ChatRedirectPayload) => {
    setPendingPaymentChat(payload);
    setChatOpen(true);
  }, []);

  const handleConsumePendingPaymentChat = useCallback(() => {
    setPendingPaymentChat(null);
  }, []);

  const executeSearch = (overrideParams?: SearchParams) => {
    const params = overrideParams ?? searchParams;
    setIsSearching(true);
    setSelectedAirline(params.airlineFilter ?? 'ALL');

    window.setTimeout(() => {
      const outbound = generateFlightsForSearch(
        params,
        false,
        siteConfig.latestCheapTickets
      );
      const ret = params.returnDate
        ? generateFlightsForSearch(params, true, siteConfig.latestCheapTickets)
        : [];
      setOutboundFlights(outbound);
      setReturnFlights(ret);
      setResultsVisible(true);
      setIsSearching(false);

      window.requestAnimationFrame(() => {
        const el = document.getElementById('flight-results');
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      });
    }, 220);
  };

  const handleSelectAirport = (airport: Airport) => {
    if (airportPickerMode === 'departure') {
      setSearchParams((prev) => ({
        ...prev,
        fromCode: airport.code,
        fromCity: airport.city,
      }));
    } else if (airportPickerMode === 'arrival') {
      setSearchParams((prev) => ({
        ...prev,
        toCode: airport.code,
        toCity: airport.city,
      }));
    }
  };

  const handleSelectNavDestination = (code: string, city: string) => {
    const next: SearchParams = {
      ...searchParams,
      toCode: code,
      toCity: city,
      airlineFilter: 'ALL',
    };
    setSearchParams(next);
    executeSearch(next);
  };

  const handleFilterAirlineFromNav = (airline: AirlineCode) => {
    const next: SearchParams = {
      ...searchParams,
      airlineFilter: airline,
    };
    setSearchParams(next);
    executeSearch(next);
  };

  const handleApplyPromoRoute = (promo: PromoBanner) => {
    const next: SearchParams = {
      ...searchParams,
      fromCode: promo.routeFromCode,
      fromCity: promo.routeFrom,
      toCode: promo.routeToCode,
      toCity: promo.routeTo,
      airlineFilter: 'ALL',
    };
    setSearchParams(next);
    setActiveModal(null);
    executeSearch(next);
  };

  const handleCompleteBooking = (record: BookingRecord) => {
    setBookings((prev) => [record, ...prev]);
  };

  const jumpToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div id="top" className="min-h-screen bg-[#efefef] flex flex-col">
      <HeaderNav
        lang={lang}
        hotline={siteConfig.hotline}
        onChangeLang={setLang}
        onSelectDestination={handleSelectNavDestination}
        onFilterAirline={handleFilterAirlineFromNav}
        onOpenModal={(m) => setActiveModal(m)}
        bookingCount={bookings.length}
        customer={customer}
        onLogout={onLogout}
        onOpenProfile={() => setProfileOpen(true)}
      />

      <main className="flex-1">
        <div className="max-w-[1040px] mx-auto bg-white shadow-sm">
          <HeroSearchSection
            lang={lang}
            siteConfig={siteConfig}
            searchParams={searchParams}
            isSearching={isSearching}
            onChangeParams={setSearchParams}
            onOpenAirportPicker={(mode) => setAirportPickerMode(mode)}
            onSearchSubmit={executeSearch}
            onOpenGuide={() => setActiveModal('guide')}
            onOpenPromo={(promo) => {
              setSelectedPromo(promo);
              setActiveModal('promo');
            }}
          />

          <FlightResultsSection
            visible={resultsVisible}
            siteConfig={siteConfig}
            searchParams={searchParams}
            outboundFlights={outboundFlights}
            returnFlights={returnFlights}
            selectedAirline={selectedAirline}
            onChangeAirlineFilter={setSelectedAirline}
            onCloseResults={() => setResultsVisible(false)}
            onCompleteBooking={handleCompleteBooking}
            onProceedToPaymentChat={handleProceedToPaymentChat}
            customer={customer}
          />

          <ServicePaymentSection
            lang={lang}
            siteConfig={siteConfig}
            onOpenModal={(m) => setActiveModal(m)}
            onFocusSearch={() => jumpToSection('book-ticket')}
            onOpenLiveChat={() => setChatOpen(true)}
          />

          <RefundSection
            customer={customer}
            hotline={siteConfig.hotline}
            localBookings={bookings}
          />

          <ReviewsFaqSection lang={lang} hotline={siteConfig.hotline} />
        </div>
      </main>

      <div className="max-w-[1040px] mx-auto w-full">
        <FooterSection
          lang={lang}
          siteConfig={siteConfig}
          onOpenModal={(m) => setActiveModal(m)}
          onJumpToSection={jumpToSection}
        />
      </div>

      <AirportPickerModal
        isOpen={airportPickerMode !== null}
        mode={airportPickerMode || 'departure'}
        selectedCode={
          airportPickerMode === 'departure'
            ? searchParams.fromCode
            : searchParams.toCode
        }
        onSelect={handleSelectAirport}
        onClose={() => setAirportPickerMode(null)}
      />

      <InfoModals
        activeModal={activeModal}
        selectedPromo={selectedPromo}
        bookings={bookings}
        siteConfig={siteConfig}
        onClose={() => setActiveModal(null)}
        onApplyPromoRoute={handleApplyPromoRoute}
        onBookingsRefreshed={(fresh) =>
          setBookings((prev) => {
            let changed = false;
            const next = prev.map((b) => {
              const f = fresh.find((x) => x.bookingCode === b.bookingCode);
              if (!f || (f.status === b.status && f.totalAmount === b.totalAmount)) return b;
              changed = true;
              return { ...b, ...f };
            });
            return changed ? next : prev;
          })
        }
      />

      <CustomerProfileModal
        isOpen={profileOpen}
        customer={customer}
        hotline={siteConfig.hotline}
        bookingCount={bookings.length}
        onClose={() => setProfileOpen(false)}
        onUpdated={onCustomerUpdated}
        onLogout={() => {
          setProfileOpen(false);
          onLogout();
        }}
        onOpenBookings={() => {
          setProfileOpen(false);
          setActiveModal('bookings');
        }}
        onGoToRefunds={() => {
          setProfileOpen(false);
          window.setTimeout(() => jumpToSection('refund-section'), 50);
        }}
      />

      <CustomerChatWidget
        lang={lang}
        hotline={siteConfig.hotline}
        isOpen={chatOpen}
        pendingPaymentChat={pendingPaymentChat}
        onConsumePendingPaymentChat={handleConsumePendingPaymentChat}
        onToggleOpen={setChatOpen}
        onConfigUpdated={(cfg) => setSiteConfig(cfg)}
      />
    </div>
  );
}
