import React, { useMemo, useState } from 'react';
import { Search, X } from 'lucide-react';
import { AIRPORTS } from '../data/abayData';
import { Airport, AirportRegion } from '../types/flight';

interface AirportPickerModalProps {
  isOpen: boolean;
  mode: 'departure' | 'arrival';
  selectedCode: string;
  onSelect: (airport: Airport) => void;
  onClose: () => void;
}

const INTERNATIONAL_REGIONS: AirportRegion[] = [
  'ĐÔNG NAM Á',
  'NAM Á',
  'ĐÔNG BẮC Á',
  'Châu Âu',
  'Châu Mỹ',
  'Châu Úc',
  'Châu Phi',
];

export const AirportPickerModal: React.FC<AirportPickerModalProps> = ({
  isOpen,
  mode,
  selectedCode,
  onSelect,
  onClose,
}) => {
  const [query, setQuery] = useState('');

  const normalizedQuery = query.trim().toLowerCase();

  const filteredDomestic = useMemo(() => {
    return AIRPORTS.filter((a) => {
      if (!a.isDomestic) return false;
      if (!normalizedQuery) return true;
      return (
        a.city.toLowerCase().includes(normalizedQuery) ||
        a.code.toLowerCase().includes(normalizedQuery) ||
        a.airportName.toLowerCase().includes(normalizedQuery)
      );
    });
  }, [normalizedQuery]);

  const filteredByRegion = useMemo(() => {
    const map = new Map<AirportRegion, Airport[]>();
    for (const region of INTERNATIONAL_REGIONS) {
      const list = AIRPORTS.filter((a) => {
        if (a.region !== region) return false;
        if (!normalizedQuery) return true;
        return (
          a.city.toLowerCase().includes(normalizedQuery) ||
          a.code.toLowerCase().includes(normalizedQuery) ||
          a.airportName.toLowerCase().includes(normalizedQuery) ||
          a.region.toLowerCase().includes(normalizedQuery)
        );
      });
      if (list.length > 0) {
        map.set(region, list);
      }
    }
    return map;
  }, [normalizedQuery]);

  if (!isOpen) return null;

  const handleQuickSelect = () => {
    const firstMatch =
      filteredDomestic[0] || Array.from(filteredByRegion.values())[0]?.[0];
    if (firstMatch) {
      onSelect(firstMatch);
      setQuery('');
      onClose();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[1px] flex items-center justify-center p-3 sm:p-5"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-lg shadow-2xl border border-slate-200 w-full max-w-4xl max-h-[88vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-gradient-to-r from-[#0c4da2] to-[#1662b8] text-white px-4 py-3 flex items-center justify-between">
          <h3 className="font-bold text-base">
            {mode === 'departure' ? 'Chọn điểm đi' : 'Chọn điểm đến'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded hover:bg-white/15 transition-colors cursor-pointer"
            aria-label="Đóng"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Search Bar matching ABAY dialog */}
        <div className="px-4 py-3 bg-[#f7f9fc] border-b border-slate-200 flex flex-wrap items-center gap-2.5">
          <span className="text-xs font-bold text-slate-700 uppercase tracking-wide">
            Tìm kiếm
          </span>
          <div className="relative flex-1 min-w-[220px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleQuickSelect();
                }
              }}
              placeholder="Nhập tên hoặc mã thành phố, sân bay (VD: HAN, Đà Nẵng, Seoul...)"
              className="w-full pl-9 pr-3 py-1.5 text-sm bg-white border border-slate-300 rounded focus:outline-none focus:border-[#0c4da2]"
              autoFocus
            />
          </div>
          <button
            type="button"
            onClick={handleQuickSelect}
            className="px-4 py-1.5 text-xs font-bold bg-[#f58220] hover:bg-[#e84e0f] text-white rounded transition-colors cursor-pointer"
          >
            Chọn
          </button>
        </div>

        {/* Airport Columns */}
        <div className="p-4 overflow-y-auto grid grid-cols-1 md:grid-cols-4 gap-5 text-xs">
          {/* Domestic Column */}
          <div className="bg-[#f4f8fe] border border-blue-100 rounded-md p-3">
            <h4 className="font-bold text-[#0c4da2] uppercase border-b border-blue-200 pb-1.5 mb-2">
              Việt Nam
            </h4>
            {filteredDomestic.length === 0 ? (
              <p className="text-slate-400 italic py-2">Không có sân bay phù hợp</p>
            ) : (
              <ul className="space-y-1">
                {filteredDomestic.map((airport) => {
                  const isActive = airport.code === selectedCode;
                  return (
                    <li key={airport.code}>
                      <button
                        type="button"
                        onClick={() => {
                          onSelect(airport);
                          setQuery('');
                          onClose();
                        }}
                        className={`w-full text-left px-2 py-1 rounded flex items-center justify-between transition-colors cursor-pointer ${
                          isActive
                            ? 'bg-[#0c4da2] text-white font-bold'
                            : 'hover:bg-blue-100/70 text-slate-800'
                        }`}
                      >
                        <span className="font-semibold">{airport.city}</span>
                        <span
                          className={`font-mono text-[11px] ${
                            isActive ? 'text-blue-100' : 'text-slate-500'
                          }`}
                        >
                          {airport.code}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          {/* International Columns */}
          <div className="md:col-span-3 grid grid-cols-1 sm:grid-cols-3 gap-4">
            {Array.from(filteredByRegion.entries()).map(([region, list]) => (
              <div key={region} className="space-y-1.5">
                <h4 className="font-bold text-[#e84e0f] uppercase border-b border-slate-200 pb-1">
                  {region}
                </h4>
                <ul className="space-y-0.5 max-h-64 overflow-y-auto pr-1">
                  {list.map((airport) => {
                    const isActive = airport.code === selectedCode;
                    return (
                      <li key={`${region}-${airport.code}`}>
                        <button
                          type="button"
                          onClick={() => {
                            onSelect(airport);
                            setQuery('');
                            onClose();
                          }}
                          className={`w-full text-left px-2 py-1 rounded flex items-center justify-between transition-colors cursor-pointer ${
                            isActive
                              ? 'bg-[#0c4da2] text-white font-bold'
                              : 'hover:bg-slate-100 text-slate-700'
                          }`}
                        >
                          <span className="truncate font-medium">{airport.city}</span>
                          <span
                            className={`font-mono text-[11px] ml-1 shrink-0 ${
                              isActive ? 'text-blue-100' : 'text-slate-400'
                            }`}
                          >
                            ({airport.code})
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
            {filteredByRegion.size === 0 && filteredDomestic.length === 0 && (
              <div className="sm:col-span-3 py-8 text-center text-slate-500">
                Không tìm thấy thành phố hoặc sân bay nào khớp với “{query}”.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
