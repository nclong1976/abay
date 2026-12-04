/**
 * VietQR (NAPAS 247) payload builder, following the EMVCo merchant-presented QR format.
 * Any Vietnamese banking app can scan the result and pre-fill account, amount and content.
 */

/** NAPAS bank identification numbers (BIN), matched against the bank name typed in admin. */
const BANK_BINS: Array<{ bin: string; match: RegExp }> = [
  { bin: '970416', match: /\bACB\b|Á\s*CHÂU|A\s*CHAU/i },
  { bin: '970436', match: /VIETCOMBANK|\bVCB\b|NGOẠI\s*THƯƠNG/i },
  { bin: '970407', match: /TECHCOMBANK|\bTCB\b|KỸ\s*THƯƠNG/i },
  { bin: '970418', match: /\bBIDV\b|ĐẦU\s*TƯ\s*VÀ\s*PHÁT\s*TRIỂN/i },
  { bin: '970422', match: /\bMB\b|MB\s*BANK|MBBANK|QUÂN\s*ĐỘI/i },
  { bin: '970415', match: /VIETINBANK|\bCTG\b|CÔNG\s*THƯƠNG/i },
  { bin: '970405', match: /AGRIBANK|NÔNG\s*NGHIỆP/i },
  { bin: '970432', match: /VPBANK|\bVPB\b|VIỆT\s*NAM\s*THỊNH\s*VƯỢNG/i },
  { bin: '970423', match: /TPBANK|\bTPB\b|TIÊN\s*PHONG/i },
  { bin: '970403', match: /SACOMBANK|\bSTB\b|SÀI\s*GÒN\s*THƯƠNG\s*TÍN/i },
  { bin: '970441', match: /\bVIB\b|QUỐC\s*TẾ/i },
  { bin: '970443', match: /\bSHB\b|SÀI\s*GÒN\s*-?\s*HÀ\s*NỘI/i },
  { bin: '970437', match: /HDBANK|\bHDB\b|PHÁT\s*TRIỂN\s*TP/i },
  { bin: '970448', match: /\bOCB\b|PHƯƠNG\s*ĐÔNG/i },
  { bin: '970426', match: /\bMSB\b|MARITIME|HÀNG\s*HẢI/i },
  { bin: '970440', match: /SEABANK|ĐÔNG\s*NAM\s*Á/i },
  { bin: '970431', match: /EXIMBANK|\bEIB\b|XUẤT\s*NHẬP\s*KHẨU/i },
  { bin: '970449', match: /LPBANK|LIENVIET|LỘC\s*PHÁT|BƯU\s*ĐIỆN\s*LIÊN\s*VIỆT/i },
];

export function findBankBin(bankName: string): string | null {
  const hit = BANK_BINS.find((b) => b.match.test(bankName));
  return hit ? hit.bin : null;
}

/** Uppercase ASCII letters/digits/spaces only, which every bank app accepts as transfer content. */
export function toTransferContent(text: string, maxLength = 25): string {
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toUpperCase()
    .replace(/[^A-Z0-9 ]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLength)
    .trim();
}

function tlv(id: string, value: string): string {
  return id + String(value.length).padStart(2, '0') + value;
}

/** CRC-16/CCITT-FALSE (poly 0x1021, init 0xFFFF), as required by EMVCo field 63. */
function crc16(input: string): string {
  let crc = 0xffff;
  for (let i = 0; i < input.length; i++) {
    crc ^= input.charCodeAt(i) << 8;
    for (let j = 0; j < 8; j++) {
      crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
}

export function buildVietQrPayload(opts: {
  bin: string;
  accountNumber: string;
  amount?: number;
  content?: string;
}): string {
  const account = opts.accountNumber.replace(/\s+/g, '');
  const amount = opts.amount && opts.amount > 0 ? String(Math.round(opts.amount)) : '';
  const content = opts.content ? toTransferContent(opts.content) : '';

  const merchant = tlv(
    '38',
    tlv('00', 'A000000727') + tlv('01', tlv('00', opts.bin) + tlv('01', account)) + tlv('02', 'QRIBFTTA')
  );
  let payload =
    tlv('00', '01') +
    tlv('01', amount ? '12' : '11') +
    merchant +
    tlv('53', '704') +
    (amount ? tlv('54', amount) : '') +
    tlv('58', 'VN') +
    (content ? tlv('62', tlv('08', content)) : '');
  payload += '6304';
  return payload + crc16(payload);
}
