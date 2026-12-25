import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Activity, ArrowRight, LockKeyhole, Mail, Moon, Sun, Eye, EyeOff } from 'lucide-react';

export default function Login() {
  const [email, setEmail] = useState('test@test.com');
  const [password, setPassword] = useState('test123');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [darkMode, setDarkMode] = useState(() => {
    try {
      return localStorage.getItem('opsflow_theme') === 'dark';
    } catch {
      return false;
    }
  });
  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    document.documentElement.dataset.theme = darkMode ? 'dark' : 'light';
    try {
      localStorage.setItem('opsflow_theme', darkMode ? 'dark' : 'light');
    } catch {}
  }, [darkMode]);
  const { login } = useAuth();
  const navigate = useNavigate();

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      await login(email, password);
      navigate('/');
    } catch (err) {
      setError(
        err.response?.data?.message ||
          'Unable to sign in. Check your credentials and API connection.',
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="relative min-h-screen bg-white lg:grid lg:grid-cols-[1.02fr_.98fr]">
      <button
        type="button"
        onClick={() => setDarkMode((mode) => !mode)}
        aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
        aria-pressed={darkMode}
        title={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
        className="absolute right-5 top-5 z-20 grid h-10 w-10 place-items-center rounded-xl border border-[#DFE8EA] bg-white text-[#625d70] shadow-sm transition hover:bg-[#f8f5fc] dark:border-[#3b414b] dark:bg-[#252b34] dark:text-[#5AD0DB]"
      >
        {darkMode ? <Sun size={17} /> : <Moon size={17} />}
      </button>
      <section className="relative hidden min-h-screen overflow-hidden bg-gradient-to-br from-[#302044] via-[#68469B] to-[#A982D5] px-12 py-10 text-white lg:flex lg:flex-col lg:justify-between xl:px-16">
        <div className="pointer-events-none absolute -right-28 -top-24 h-[430px] w-[430px] rounded-full border-[58px] border-white/[.035]" />
        <div className="pointer-events-none absolute -bottom-32 -left-24 h-[420px] w-[420px] rounded-full bg-[#D7B9F4]/20 blur-3xl" />
        <div className="relative flex items-center gap-3">
          <span className="grid h-11 w-11 place-items-center rounded-[15px] bg-[#8066B2] text-white">
            <Activity size={23} />
          </span>
          <span className="font-display text-[25px] font-extrabold tracking-[-.05em]">OpsFlow</span>
        </div>
        <div className="relative max-w-[560px]">
          <span className="inline-flex rounded-full border border-white/15 bg-white/[.07] px-3 py-1.5 text-[10px] font-semibold tracking-[.13em] text-[#BDECF0]">
            THE OPERATIONS WORKSPACE
          </span>
          <h1 className="mt-7 font-display text-[42px] font-bold leading-[1.15] tracking-[-.05em] xl:text-[52px]">
            Bring your whole business <span className="text-[#8ADBE2]">into flow.</span>
          </h1>
          <p className="mt-6 max-w-[440px] text-[15px] leading-7 text-[#c9bfd8]">
            One clear view of your people, priorities, customers, and progress. Make every workday
            work better.
          </p>
          <div className="mt-12 grid grid-cols-3 gap-5">
            {[
              ['01', 'People'],
              ['02', 'Projects'],
              ['03', 'Progress'],
            ].map((item) => (
              <div key={item[0]} className="border-t border-white/15 pt-3">
                <p className="text-[11px] text-[#a99abc]">{item[0]}</p>
                <p className="mt-1.5 text-[13px] font-semibold">{item[1]}</p>
              </div>
            ))}
          </div>
        </div>
        <p className="relative text-[11px] text-[#a99abc]">
          © 2026 OpsFlow. One platform. Smarter business operations.
        </p>
      </section>

      <section className="flex min-h-screen items-center justify-center px-6 py-12 sm:px-10">
        <form onSubmit={submit} className="w-full max-w-[420px]">
          <div className="mb-10 flex items-center gap-3 lg:hidden">
            <span className="grid h-10 w-10 place-items-center rounded-[13px] bg-[#8066B2] text-white">
              <Activity size={21} />
            </span>
            <span className="font-display text-[23px] font-extrabold tracking-[-.05em] text-[#172D35]">
              OpsFlow
            </span>
          </div>
          <p className="text-[12px] font-bold uppercase tracking-[.13em] text-[#0E8798]">
            Welcome back
          </p>
          <h2 className="mt-2 font-display text-[30px] font-bold leading-tight tracking-[-.045em] text-[#172D35]">
            Sign in to your workspace
          </h2>
          <p className="mt-3 text-[14px] leading-6 text-[#77758a]">
            Enter your details to continue to OpsFlow.
          </p>
          {error && (
            <p
              role="alert"
              className="mt-5 rounded-xl border border-[#f1d8dc] bg-[#fff5f6] p-3.5 text-[13px] text-[#a84d5a]"
            >
              {error}
            </p>
          )}
          <label
            htmlFor="login-email"
            className="mt-8 block text-[12px] font-semibold text-[#514b60]"
          >
            Work email
          </label>
          <div className="mt-2 flex h-[48px] items-center gap-3 rounded-xl border border-[#e9e6ef] bg-[#fcfbfd] px-3.5 transition focus-within:border-[#bba9df] focus-within:ring-4 focus-within:ring-[#f3effa]">
            <Mail size={17} className="text-[#9692a2]" />
            <input
              id="login-email"
              autoComplete="username"
              required
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className="w-full bg-transparent text-[13px] text-[#393448] outline-none placeholder:text-[#aaa6b1]"
              placeholder="you@company.com"
            />
          </div>
          <label
            htmlFor="login-password"
            className="mt-5 block text-[12px] font-semibold text-[#514b60]"
          >
            Password
          </label>
          <div className="mt-2 flex h-[48px] items-center gap-3 rounded-xl border border-[#e9e6ef] bg-[#fcfbfd] px-3.5 transition focus-within:border-[#bba9df] focus-within:ring-4 focus-within:ring-[#f3effa]">
            <LockKeyhole size={17} className="shrink-0 text-[#9692a2]" />
            <input
              id="login-password"
              autoComplete="current-password"
              required
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="w-full min-w-0 bg-transparent text-[13px] text-[#393448] outline-none placeholder:text-[#aaa6b1]"
              placeholder="Enter your password"
            />
            <button
              type="button"
              onClick={() => setShowPassword((value) => !value)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              aria-pressed={showPassword}
              className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-[#9692a2] transition hover:bg-[#f0edf6] hover:text-[#7052A0] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#bba9df]"
            >
              {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>
          <button
            disabled={busy}
            className="mt-7 flex h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#0E8798] text-[14px] font-semibold text-white shadow-[0_7px_18px_rgba(120,105,159,.16)] transition hover:bg-[#6D559D] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {busy ? 'Signing in...' : 'Sign in'} <ArrowRight size={17} />
          </button>
          <p className="mt-6 text-center text-[11px] text-[#9692a2]">
            Read-only demo account credentials are prefilled for visitors.
          </p>
        </form>
      </section>
    </div>
  );
}
