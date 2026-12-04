import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Check, Copy, Download, Info, Landmark } from 'lucide-react';
import type { BankAccount } from '../types/flight';
import { formatVnd } from '../data/abayData';
import { buildVietQrPayload, findBankBin, toTransferContent } from '../utils/vietqr';

interface VietQrPanelProps {
  bankAccounts: BankAccount[];
  selectedIndex: number;
  onSelectIndex: (i: number) => void;
  amount: number;
  transferContent: string;
}

export const VietQrPanel: React.FC<VietQrPanelProps> = ({
  bankAccounts,
  selectedIndex,
  onSelectIndex,
  amount,
  transferContent,
}) => {
  const bank = bankAccounts[selectedIndex] ?? bankAccounts[0];
  const content = toTransferContent(transferContent);
  const bin = bank ? findBankBin(bank.bank) : null;
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [copied, setCopied] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    if (!bank || !bin) {
      setQrDataUrl('');
      return;
    }
    const payload = buildVietQrPayload({
      bin,
      accountNumber: bank.accountNumber,
      amount,
      content,
    });
    QRCode.toDataURL(payload, { errorCorrectionLevel: 'M', margin: 1, width: 320 })
      .then((url) => {
        if (!cancelled) setQrDataUrl(url);
      })
      .catch(() => {
        if (!cancelled) setQrDataUrl('');
      });
    return () => {
      cancelled = true;
    };
  }, [bank, bin, amount, content]);

  if (!bank) return null;

  const copy = (text: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopied(text);
    window.setTimeout(() => setCopied(null), 1800);
  };

  const CopyBtn = ({ text }: { text: string }) => (
    <button
      type="button"
      onClick={() => copy(text)}
      aria-label="Sao chép"
      className="p-1.5 rounded hover:bg-slate-100 text-slate-500 cursor-pointer shrink-0"
    >
      {copied === text ? (
        <Check className="w-4 h-4 text-emerald-600" />
      ) : (
        <Copy className="w-4 h-4" />
      )}
    </button>
  );

  const rows: Array<{ label: string; value: React.ReactNode; copyText?: string }> = [
    { label: 'Ngân hàng', value: bank.bank },
    { label: 'Số tài khoản', value: <span className="font-mono">{bank.accountNumber}</span>, copyText: bank.accountNumber },
    { label: 'Chủ tài khoản', value: bank.holder },
    {
      label: 'Số tiền',
      value: <span className="text-[#d0021b] text-sm font-extrabold">{formatVnd(amount)}</span>,
      copyText: String(Math.round(amount)),
    },
    { label: 'Nội dung', value: <span className="font-mono">{content}</span>, copyText: content },
  ];

  return (
    <div className="border border-slate-200 rounded-lg overflow-hidden text-xs bg-white">
      <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 bg-[#e3effc]">
        <span className="flex items-center gap-2 font-extrabold text-[#0c2d5e] uppercase tracking-wide">
          <Landmark className="w-4 h-4 text-[#0c4da2]" />
          Chuyển khoản ngân hàng
        </span>
        {bankAccounts.length > 1 && (
          <select
            value={selectedIndex < bankAccounts.length ? selectedIndex : 0}
            onChange={(e) => onSelectIndex(Number(e.target.value))}
            className="border border-slate-300 bg-white rounded px-2 py-1 text-[11px] font-semibold max-w-[45%]"
            aria-label="Chọn ngân hàng"
          >
            {bankAccounts.map((b, i) => (
              <option key={b.id || b.accountNumber} value={i}>
                {b.bank}
              </option>
            ))}
          </select>
        )}
      </div>

      <div className="p-3.5 space-y-3">
        {qrDataUrl ? (
          <div className="flex flex-col items-center gap-2">
            <div className="border-2 border-slate-300 rounded-xl p-3 bg-white text-center w-full max-w-[260px]">
              <div className="font-extrabold text-[#0c4da2] tracking-wide text-sm mb-1.5">
                VietQR · NAPAS 247
              </div>
              <img
                src={qrDataUrl}
                alt={`Mã QR chuyển khoản ${bank.bank} ${bank.accountNumber}`}
                className="w-full aspect-square"
              />
              <div className="mt-1.5 font-bold text-slate-800 text-[11px] uppercase leading-tight">
                {bank.holder}
              </div>
              <div className="text-[11px] text-slate-600 font-mono">{bank.accountNumber}</div>
              <div className="text-[11px] text-slate-600">Số tiền: {formatVnd(amount)}</div>
            </div>
            <p className="text-[11px] text-slate-500 text-center">
              Mở ứng dụng ngân hàng, chọn quét mã QR. Số tiền và nội dung đã được điền sẵn.
            </p>
            <a
              href={qrDataUrl}
              download={`ABAY-QR-${content.replace(/\s+/g, '-') || 'thanh-toan'}.png`}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-[#0c4da2] text-[#0c4da2] font-semibold hover:bg-blue-50"
            >
              <Download className="w-3.5 h-3.5" />
              Lưu ảnh mã QR
            </a>
          </div>
        ) : (
          <p className="text-[11px] text-slate-500 text-center">
            Chưa tạo được mã QR cho ngân hàng này, Quý khách vui lòng chuyển khoản theo thông tin bên dưới.
          </p>
        )}

        <div>
          <div className="font-extrabold text-slate-900 text-sm mb-1">Thông tin chuyển khoản</div>
          <div className="divide-y divide-slate-200">
            {rows.map((r) => (
              <div key={r.label} className="flex items-center gap-2 py-2">
                <span className="w-24 shrink-0 text-slate-500">{r.label}</span>
                <span className="flex-1 min-w-0 font-bold text-slate-900 break-words">{r.value}</span>
                {r.copyText && <CopyBtn text={r.copyText} />}
              </div>
            ))}
          </div>
        </div>

        <div className="flex items-start gap-2 p-2.5 rounded-lg bg-[#fff4e8] border border-[#f6c99b] text-[#8a4b0f]">
          <Info className="w-4 h-4 shrink-0 mt-0.5" />
          <span>
            Vui lòng chuyển khoản <strong>đúng số tiền</strong> và <strong>đúng nội dung</strong> để
            ABAY xác nhận đơn hàng và xuất vé nhanh nhất.
          </span>
        </div>
      </div>
    </div>
  );
};
