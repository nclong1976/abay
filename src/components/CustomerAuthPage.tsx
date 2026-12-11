import React, { useState } from 'react';
import {
  Building2,
  CreditCard,
  Eye,
  EyeOff,
  Headphones,
  Landmark,
  Loader2,
  Lock,
  MapPin,
  Phone,
  PlaneTakeoff,
  ShieldCheck,
  Ticket,
  User,
} from 'lucide-react';
import { ASSETS, DEFAULT_HOTLINE } from '../data/abayData';
import {
  CustomerProfile,
  VN_BANKS,
  loginWithPhone,
  registerCustomer,
  validateRegister,
} from '../lib/customerAuth';

interface CustomerAuthPageProps {
  hotline?: string;
  /** Message shown above the form, e.g. after the account was frozen. */
  notice?: string;
  onAuthenticated: (profile: CustomerProfile) => void;
}

type Mode = 'login' | 'register';

const REMEMBER_PHONE_KEY = 'abay_remember_phone_v1';

function loadRememberedPhone(): string {
  try {
    return localStorage.getItem(REMEMBER_PHONE_KEY) ?? '';
  } catch {
    return '';
  }
}

function saveRememberedPhone(phone: string | null) {
  try {
    if (phone) localStorage.setItem(REMEMBER_PHONE_KEY, phone);
    else localStorage.removeItem(REMEMBER_PHONE_KEY);
  } catch {
    // storage unavailable (private mode): nothing to remember
  }
}

const inputBase =
  'w-full rounded-lg border border-slate-300 bg-white pl-10 pr-3 py-2.5 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-[#0c4da2] focus:ring-2 focus:ring-[#0c4da2]/15 transition';

const Field: React.FC<{
  label: string;
  icon: React.ReactNode;
  htmlFor: string;
  children: React.ReactNode;
}> = ({ label, icon, htmlFor, children }) => (
  <div className="space-y-1">
    <label htmlFor={htmlFor} className="block text-xs font-semibold text-slate-700">
      {label} <span className="text-[#e84e0f]">*</span>
    </label>
    <div className="relative">
      <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">
        {icon}
      </span>
      {children}
    </div>
  </div>
);

const PasswordInput: React.FC<{
  id: string;
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
  autoComplete: string;
}> = ({ id, value, onChange, placeholder, autoComplete }) => {
  const [show, setShow] = useState(false);
  return (
    <>
      <input
        id={id}
        type={show ? 'text' : 'password'}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        autoComplete={autoComplete}
        className={`${inputBase} pr-10`}
        required
      />
      <button
        type="button"
        onClick={() => setShow((v) => !v)}
        className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-[#0c4da2] cursor-pointer"
        aria-label={show ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
      >
        {show ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
      </button>
    </>
  );
};

export const CustomerAuthPage: React.FC<CustomerAuthPageProps> = ({
  hotline = DEFAULT_HOTLINE,
  notice = '',
  onAuthenticated,
}) => {
  const [mode, setMode] = useState<Mode>('login');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const [loginPhone, setLoginPhone] = useState(loadRememberedPhone);
  const [loginPassword, setLoginPassword] = useState('');
  const [rememberPhone, setRememberPhone] = useState(true);

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [bankAccount, setBankAccount] = useState('');
  const [bankName, setBankName] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [agree, setAgree] = useState(false);

  const switchMode = (next: Mode) => {
    setMode(next);
    setError('');
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const profile = await loginWithPhone(loginPhone, loginPassword);
      saveRememberedPhone(rememberPhone ? profile.phone : null);
      onAuthenticated(profile);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Đăng nhập thất bại.');
    } finally {
      setBusy(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    const input = { fullName, phone, address, bankAccount, bankName, password };
    const invalid = validateRegister(input);
    if (invalid) return setError(invalid);
    if (password !== confirmPassword) return setError('Mật khẩu nhập lại không khớp.');
    if (!agree) return setError('Vui lòng đồng ý với điều khoản sử dụng của ABAY.');
    setError('');
    setBusy(true);
    try {
      const profile = await registerCustomer(input);
      saveRememberedPhone(profile.phone); // pre-fill the login form next time
      onAuthenticated(profile);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Đăng ký thất bại.');
    } finally {
      setBusy(false);
    }
  };

  const cleanTel = hotline.replace(/\s+/g, '');

  return (
    <div className="min-h-screen bg-[#efefef] flex flex-col">
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-[1040px] mx-auto px-4 py-3 flex items-center justify-between gap-3">
          <img src={ASSETS.logo} alt="ABAY.vn" className="h-10 sm:h-12 w-auto object-contain" />
          <a
            href={`tel:${cleanTel}`}
            className="flex items-center gap-2 text-xs text-slate-600 hover:text-[#0c4da2]"
          >
            <Headphones className="w-5 h-5 text-[#e84e0f]" />
            <span className="leading-tight">
              Tổng đài 24/7
              <br />
              <strong className="text-sm sm:text-base text-[#e84e0f] font-tabular">{hotline}</strong>
            </span>
          </a>
        </div>
        <div className="h-1.5 bg-gradient-to-r from-[#1662b8] via-[#0a418a] to-[#e84e0f]" />
      </header>

      <main className="flex-1 flex items-start sm:items-center justify-center px-3 py-6 sm:py-10">
        <div className="w-full max-w-[960px] grid md:grid-cols-[1fr_1.15fr] bg-white rounded-2xl shadow-xl overflow-hidden border border-slate-200">
          {/* Brand panel */}
          <aside className="relative hidden md:flex flex-col justify-between p-8 text-white bg-gradient-to-br from-[#1662b8] via-[#0c4da2] to-[#0a3470] overflow-hidden">
            <div
              className="absolute inset-0 opacity-15 bg-cover bg-center"
              style={{ backgroundImage: `url(${ASSETS.saigonPhoto})` }}
              aria-hidden
            />
            <PlaneTakeoff className="absolute -right-6 -top-4 w-44 h-44 text-white/10 rotate-12" aria-hidden />
            <div className="relative">
              <p className="text-xs uppercase tracking-[0.2em] text-white/70 font-semibold">
                Đại lý vé máy bay
              </p>
              <h2 className="mt-2 text-2xl lg:text-3xl font-extrabold leading-snug">
                Bay khắp nơi,
                <br />
                giá luôn tốt nhất
              </h2>
              <p className="mt-3 text-sm text-white/80 max-w-xs">
                Đăng nhập để đặt vé, theo dõi đơn hàng và nhận hỗ trợ trực tiếp từ tư vấn viên ABAY.
              </p>
            </div>
            <ul className="relative space-y-3 text-sm">
              {[
                { icon: <Ticket className="w-4 h-4" />, text: 'Vé nội địa & quốc tế tất cả các hãng' },
                { icon: <ShieldCheck className="w-4 h-4" />, text: 'Thông tin được bảo mật, mật khẩu mã hoá' },
                { icon: <Headphones className="w-4 h-4" />, text: 'Hỗ trợ 24/7, không nghỉ lễ Tết' },
              ].map((item) => (
                <li key={item.text} className="flex items-center gap-3">
                  <span className="grid place-items-center w-8 h-8 rounded-full bg-white/15 shrink-0">
                    {item.icon}
                  </span>
                  {item.text}
                </li>
              ))}
            </ul>
          </aside>

          {/* Form panel */}
          <section className="p-5 sm:p-8">
            <div className="grid grid-cols-2 p-1 rounded-xl bg-slate-100 text-sm font-bold" role="tablist">
              {(['login', 'register'] as Mode[]).map((m) => (
                <button
                  key={m}
                  type="button"
                  role="tab"
                  aria-selected={mode === m}
                  onClick={() => switchMode(m)}
                  className={`py-2.5 rounded-lg transition cursor-pointer ${
                    mode === m
                      ? 'bg-white text-[#0c4da2] shadow-sm'
                      : 'text-slate-500 hover:text-slate-700'
                  }`}
                >
                  {m === 'login' ? 'Đăng nhập' : 'Đăng ký'}
                </button>
              ))}
            </div>

            {notice && (
              <div role="alert" className="mt-4 text-xs font-semibold text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                {notice}
              </div>
            )}

            <div className="mt-5 mb-4">
              <h1 className="text-xl font-extrabold text-slate-800">
                {mode === 'login' ? 'Chào mừng bạn quay lại!' : 'Tạo tài khoản ABAY'}
              </h1>
              <p className="text-xs text-slate-500 mt-1">
                {mode === 'login'
                  ? 'Đăng nhập bằng số điện thoại đã đăng ký để tiếp tục đặt vé.'
                  : 'Chỉ mất 1 phút. Thông tin dùng để xuất vé và hoàn tiền khi cần.'}
              </p>
            </div>

            {mode === 'login' ? (
              <form onSubmit={handleLogin} className="space-y-4" noValidate>
                <Field label="Số điện thoại" icon={<Phone className="w-4 h-4" />} htmlFor="login-phone">
                  <input
                    id="login-phone"
                    name="username"
                    type="tel"
                    inputMode="numeric"
                    autoComplete="username"
                    value={loginPhone}
                    onChange={(e) => setLoginPhone(e.target.value)}
                    placeholder="VD: 0912 345 678"
                    className={inputBase}
                    required
                  />
                </Field>
                <Field label="Mật khẩu" icon={<Lock className="w-4 h-4" />} htmlFor="login-password">
                  <PasswordInput
                    id="login-password"
                    value={loginPassword}
                    onChange={setLoginPassword}
                    placeholder="Nhập mật khẩu"
                    autoComplete="current-password"
                  />
                </Field>

                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <label className="inline-flex items-center gap-2 text-slate-600 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={rememberPhone}
                      onChange={(e) => setRememberPhone(e.target.checked)}
                      className="w-4 h-4 accent-[#0c4da2]"
                    />
                    Ghi nhớ số điện thoại
                  </label>
                  <span>
                  <span className="text-slate-500">Quên mật khẩu? Gọi </span>
                  <a href={`tel:${cleanTel}`} className="font-semibold text-[#0c4da2] hover:underline">
                    {hotline}
                  </a>
                  </span>
                </div>

                {error && <ErrorBox message={error} />}

                <SubmitButton busy={busy} label="Đăng nhập" />

                <p className="text-center text-xs text-slate-500">
                  Chưa có tài khoản?{' '}
                  <button
                    type="button"
                    onClick={() => switchMode('register')}
                    className="font-bold text-[#e84e0f] hover:underline cursor-pointer"
                  >
                    Đăng ký ngay
                  </button>
                </p>
              </form>
            ) : (
              <form onSubmit={handleRegister} className="space-y-3.5" noValidate>
                <Field label="Họ và tên" icon={<User className="w-4 h-4" />} htmlFor="reg-name">
                  <input
                    id="reg-name"
                    type="text"
                    autoComplete="name"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="VD: Nguyễn Văn An"
                    maxLength={80}
                    className={inputBase}
                    required
                  />
                </Field>
                <Field label="Số điện thoại" icon={<Phone className="w-4 h-4" />} htmlFor="reg-phone">
                  <input
                    id="reg-phone"
                    type="tel"
                    inputMode="numeric"
                    autoComplete="username"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="Dùng để đăng nhập"
                    className={inputBase}
                    required
                  />
                </Field>
                <Field label="Địa chỉ" icon={<MapPin className="w-4 h-4" />} htmlFor="reg-address">
                  <input
                    id="reg-address"
                    type="text"
                    autoComplete="street-address"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="Số nhà, đường, phường/xã, tỉnh/thành"
                    maxLength={200}
                    className={inputBase}
                    required
                  />
                </Field>
                <div className="grid sm:grid-cols-2 gap-3.5">
                  <Field label="Số tài khoản ngân hàng" icon={<CreditCard className="w-4 h-4" />} htmlFor="reg-acc">
                    <input
                      id="reg-acc"
                      type="text"
                      inputMode="numeric"
                      value={bankAccount}
                      onChange={(e) => setBankAccount(e.target.value.replace(/[^\d\s]/g, ''))}
                      placeholder="VD: 0123456789"
                      maxLength={24}
                      className={`${inputBase} font-tabular`}
                      required
                    />
                  </Field>
                  <Field label="Ngân hàng" icon={<Landmark className="w-4 h-4" />} htmlFor="reg-bank">
                    <select
                      id="reg-bank"
                      value={bankName}
                      onChange={(e) => setBankName(e.target.value)}
                      className={`${inputBase} appearance-none cursor-pointer ${bankName ? '' : 'text-slate-400'}`}
                      required
                    >
                      <option value="" disabled>
                        Chọn ngân hàng
                      </option>
                      {VN_BANKS.map((b) => (
                        <option key={b} value={b} className="text-slate-800">
                          {b}
                        </option>
                      ))}
                    </select>
                  </Field>
                </div>
                <div className="grid sm:grid-cols-2 gap-3.5">
                  <Field label="Mật khẩu" icon={<Lock className="w-4 h-4" />} htmlFor="reg-pass">
                    <PasswordInput
                      id="reg-pass"
                      value={password}
                      onChange={setPassword}
                      placeholder="Tối thiểu 6 ký tự"
                      autoComplete="new-password"
                    />
                  </Field>
                  <Field label="Nhập lại mật khẩu" icon={<Lock className="w-4 h-4" />} htmlFor="reg-pass2">
                    <PasswordInput
                      id="reg-pass2"
                      value={confirmPassword}
                      onChange={setConfirmPassword}
                      placeholder="Nhập lại mật khẩu"
                      autoComplete="new-password"
                    />
                  </Field>
                </div>

                <label className="flex items-start gap-2 text-xs text-slate-600 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={agree}
                    onChange={(e) => setAgree(e.target.checked)}
                    className="mt-0.5 accent-[#0c4da2]"
                  />
                  <span>
                    Tôi đồng ý với điều khoản sử dụng và cho phép ABAY lưu thông tin để xuất vé, hoàn tiền.
                  </span>
                </label>

                {error && <ErrorBox message={error} />}

                <SubmitButton busy={busy} label="Đăng ký tài khoản" />

                <p className="text-center text-xs text-slate-500">
                  Đã có tài khoản?{' '}
                  <button
                    type="button"
                    onClick={() => switchMode('login')}
                    className="font-bold text-[#e84e0f] hover:underline cursor-pointer"
                  >
                    Đăng nhập
                  </button>
                </p>
              </form>
            )}

            <p className="mt-5 flex items-center justify-center gap-1.5 text-[11px] text-slate-400">
              <Building2 className="w-3.5 h-3.5" /> ABAY.vn – Đại lý vé máy bay chính thức
            </p>
          </section>
        </div>
      </main>
    </div>
  );
};

const ErrorBox: React.FC<{ message: string }> = ({ message }) => (
  <div role="alert" className="text-xs font-semibold text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
    {message}
  </div>
);

const SubmitButton: React.FC<{ busy: boolean; label: string }> = ({ busy, label }) => (
  <button
    type="submit"
    disabled={busy}
    className="w-full flex items-center justify-center gap-2 rounded-lg bg-gradient-to-b from-[#f26a2e] to-[#e84e0f] hover:from-[#e85d20] hover:to-[#d4430a] disabled:opacity-60 text-white font-bold py-3 text-sm shadow-md shadow-orange-500/20 transition cursor-pointer"
  >
    {busy && <Loader2 className="w-4 h-4 animate-spin" />}
    {busy ? 'Đang xử lý...' : label}
  </button>
);
