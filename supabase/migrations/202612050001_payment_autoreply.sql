-- Automatic reply from "Tư vấn viên ABAY" when a customer sends a payment request
-- ("[YÊU CẦU THANH TOÁN ĐƠN VÉ #ABAYxxxxxx] ...") in the live chat.
-- Amount and contact name come from the saved booking, the bank account from the
-- accounts configured in admin (matched on the account number in the request), so a
-- customer cannot make the reply show arbitrary figures. One reply per booking/thread.

create or replace function public.on_payment_request_autoreply()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_code text;
  v_owner uuid;
  v_booking public.bookings%rowtype;
  v_cfg jsonb;
  v_acc text;
  v_bank jsonb;
  v_hotline text;
  v_amount numeric;
  v_lines text[];
begin
  if new.sender <> 'customer' or coalesce(new.text, '') not like '[YÊU CẦU THANH TOÁN ĐƠN VÉ #%' then
    return new;
  end if;

  v_code := (regexp_match(new.text, '#(ABAY[0-9]{6})'))[1];
  if v_code is null then
    return new;
  end if;

  select owner_user_id into v_owner from public.chat_threads where session_id = new.session_id;
  select * into v_booking from public.bookings where booking_code = v_code;
  select value into v_cfg from public.site_config where id = 'main';

  v_hotline := nullif(v_cfg ->> 'hotline', '');
  v_acc := (regexp_match(new.text, 'STK:\s*([0-9]+)'))[1];
  if v_acc is not null then
    select b into v_bank
      from jsonb_array_elements(coalesce(v_cfg -> 'bankAccounts', '[]'::jsonb)) b
     where regexp_replace(b ->> 'accountNumber', '\s', '', 'g') = v_acc
     limit 1;
  end if;

  v_lines := array[
    'Kính chào Quý khách' ||
      coalesce(' ' || nullif(trim(v_booking.contact_name), ''), '') || ',',
    '',
    'ABAY đã nhận được yêu cầu thanh toán cho đơn vé #' || v_code ||
      '. Để giữ chỗ và xuất vé, Quý khách vui lòng chuyển khoản theo thông tin sau:'
  ];

  if v_bank is not null then
    v_lines := v_lines || array[
      '• Ngân hàng: ' || coalesce(v_bank ->> 'bank', ''),
      '• Số tài khoản: ' || coalesce(v_bank ->> 'accountNumber', ''),
      '• Chủ tài khoản: ' || coalesce(v_bank ->> 'holder', '')
    ];
  else
    v_lines := v_lines || array[
      '• Tài khoản nhận: theo mã QR và thông tin chuyển khoản hiển thị ở bước thanh toán'
    ];
  end if;

  if v_booking.id is not null then
    v_amount := nullif(v_booking.payload ->> 'totalAmount', '')::numeric;
  end if;
  if v_amount is not null and v_amount > 0 then
    v_lines := v_lines || array[
      '• Số tiền: ' || replace(to_char(round(v_amount), 'FM999,999,999,999'), ',', '.') || ' đ'
    ];
  end if;

  v_lines := v_lines || array[
    '• Nội dung chuyển khoản: ' || v_code,
    '',
    'Sau khi chuyển khoản thành công, Quý khách vui lòng chụp lại hoá đơn / biên lai giao dịch '
      || 'và gửi ảnh vào khung chat này để ABAY kiểm duyệt. Vé điện tử sẽ được xuất và gửi tới '
      || 'Quý khách ngay khi giao dịch được xác nhận.',
    '',
    'Lưu ý: Vui lòng chuyển đúng số tiền và đúng nội dung để đơn hàng được xác nhận nhanh nhất.'
      || coalesce(' Mọi thắc mắc xin liên hệ hotline ' || v_hotline || '.', ''),
    '',
    'Trân trọng cảm ơn Quý khách đã tin tưởng lựa chọn ABAY!'
  ];

  insert into public.chat_messages (id, session_id, owner_user_id, sender, sender_name, text, created_at)
  values (
    'auto_pay_' || new.session_id || '_' || v_code,
    new.session_id,
    coalesce(v_owner, new.owner_user_id),
    'admin',
    'Tư vấn viên ABAY',
    array_to_string(v_lines, E'\n'),
    new.created_at + interval '1 second'
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

revoke all on function public.on_payment_request_autoreply() from public, anon, authenticated;

drop trigger if exists trg_payment_request_autoreply on public.chat_messages;
create trigger trg_payment_request_autoreply
  after insert on public.chat_messages
  for each row execute function public.on_payment_request_autoreply();
