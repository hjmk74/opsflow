import { useEffect, useState } from 'react';
import {
  Mail,
  ShieldCheck,
  BriefcaseBusiness,
  Building2,
  CalendarDays,
  CheckCircle2,
  LockKeyhole,
  KeyRound,
  Monitor,
  Save,
  UserRound,
  Clock3,
  AlertCircle,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import Toast from '../components/Toast';
const prettyRole = (r) =>
  (r || 'employee').replaceAll('_', ' ').replace(/\b\w/g, (c) => c.toUpperCase());
export default function Profile() {
  const { user, updateUser } = useAuth();
  const isTestViewer = user?.role === 'test_viewer';
  const [name, setName] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState(null);
  const department = user?.department_name || 'Not assigned';
  useEffect(() => {
    setName(user?.name || '');
    setEmail(user?.email || '');
  }, [user?.name, user?.email]);
  async function save(e) {
    e.preventDefault();
    setSaving(true);
    try {
      const { data } = await api.patch('/auth/me', { name, email });
      updateUser(data.data.user);
      setToast({ message: 'Your profile has been updated.' });
    } catch (e) {
      setToast({
        type: 'error',
        message: e.response?.data?.message || 'Could not update your profile.',
      });
    } finally {
      setSaving(false);
    }
  }
  const initials = (user?.name || 'U')
    .split(' ')
    .slice(0, 2)
    .map((x) => x[0])
    .join('')
    .toUpperCase();
  return (
    <div className="space-y-6">
      <Toast toast={toast} onClose={() => setToast(null)} />
      <div className="of-profile-hero relative overflow-hidden rounded-[26px] bg-gradient-to-r from-[#5B3B86] via-[#8057B5] to-[#A17BD0] p-6 text-[#302044] shadow-xl shadow-violet-900/10 sm:p-8">
        <div className="absolute -right-10 -top-24 h-64 w-64 rounded-full border-[32px] border-white/[.06]" />
        <div className="absolute -bottom-24 right-1/3 h-52 w-52 rounded-full bg-violet-300/10 blur-3xl" />
        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center">
          <div className="relative grid h-20 w-20 shrink-0 place-items-center rounded-[25px] border border-white/25 bg-gradient-to-br from-[#DDF4F5] to-[#9DDDE2] text-2xl font-extrabold text-[#49336f] shadow-lg">
            {initials}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[12px] font-bold uppercase tracking-[.2em] text-[#F5ECFF]">
              Account profile
            </p>
            <h1 className="mt-1 font-display text-2xl font-extrabold sm:text-[28px]">
              {user?.name || 'Your profile'}
            </h1>
            <p className="mt-1 text-xs text-[#F5ECFF]/90">
              Manage your personal information and account details.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200/20 bg-emerald-300/15 px-3 py-1 text-[10px] font-semibold text-emerald-100">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-300" /> Active account
              </span>
              <span className="rounded-full border border-white/30 bg-white/20 px-3 py-1 text-[10px] font-semibold capitalize text-white">
                {prettyRole(user?.role)}
              </span>
            </div>
          </div>
          <div className="rounded-2xl border border-white/25 bg-white/[.16] px-4 py-3 text-white backdrop-blur-sm">
            <p className="text-[9px] font-semibold uppercase tracking-wider text-[#F4EAFE]">
              Member since
            </p>
            <p className="mt-1 flex items-center gap-2 text-xs font-bold">
              <CalendarDays size={14} /> OpsFlow member
            </p>
          </div>
        </div>
      </div>
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.5fr)_minmax(280px,.8fr)]">
        <section className="rounded-[22px] border border-[#ece8f5] bg-white p-5 shadow-[0_8px_30px_rgba(42,20,88,.045)] sm:p-7">
          <div className="mb-6 flex items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <span className="grid h-8 w-8 place-items-center rounded-xl bg-violet-50 text-[#08798A]">
                  <UserRound size={16} />
                </span>
                <h2 className="font-display text-base font-extrabold text-[#172D35]">
                  Personal information
                </h2>
              </div>
              <p className="mt-2 text-[13px] text-slate-500">
                Update the information associated with your account.
              </p>
            </div>
            <span className="hidden rounded-lg bg-violet-50 px-2.5 py-1.5 text-[9px] font-bold text-[#08798A] sm:inline-flex">
              EDIT PROFILE
            </span>
          </div>
          <form onSubmit={save} className="space-y-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block text-[14px] font-semibold text-slate-700">
                Full name <span className="text-rose-500">*</span>
                <div className="mt-2 flex h-11 items-center gap-2.5 rounded-xl border border-[#e9e5f1] bg-[#fcfbfe] px-3.5 transition focus-within:border-violet-300 focus-within:ring-4 focus-within:ring-violet-50">
                  <UserRound size={15} className="text-[#1599A8]" />
                  <input
                    required
                    maxLength={120}
                    value={name}
                    readOnly={isTestViewer}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full bg-transparent text-[14px] font-medium text-[#2b2042] outline-none"
                    placeholder="Your full name"
                  />
                </div>
              </label>
              <label className="block text-[14px] font-semibold text-slate-700">
                Email address <span className="text-rose-500">*</span>
                <div className="mt-2 flex h-11 items-center gap-2.5 rounded-xl border border-[#e9e5f1] bg-[#fcfbfe] px-3.5 transition focus-within:border-violet-300 focus-within:ring-4 focus-within:ring-violet-50">
                  <Mail size={15} className="text-[#1599A8]" />
                  <input
                    type="email"
                    required
                    maxLength={190}
                    value={email}
                    readOnly={isTestViewer}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full bg-transparent text-[14px] font-medium text-[#2b2042] outline-none"
                    placeholder="name@company.com"
                  />
                </div>
              </label>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="text-[14px] font-semibold text-slate-700">
                Role
                <div className="mt-2 flex h-11 items-center gap-2.5 rounded-xl border border-slate-100 bg-slate-50 px-3.5 text-xs font-semibold capitalize text-slate-500">
                  <ShieldCheck size={15} className="text-[#1599A8]" />
                  {prettyRole(user?.role)}
                  <span className="ml-auto text-[9px] font-medium text-slate-400">
                    Managed by admin
                  </span>
                </div>
              </div>
              <div className="text-[14px] font-semibold text-slate-700">
                Department
                <div className="mt-2 flex h-11 items-center gap-2.5 rounded-xl border border-slate-100 bg-slate-50 px-3.5 text-xs font-semibold text-slate-500">
                  <Building2 size={15} className="text-[#1599A8]" />
                  {department}
                </div>
              </div>
            </div>
            <div className="flex flex-col-reverse justify-between gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:items-center">
              <p className="flex items-center gap-1.5 text-[11px] text-slate-500">
                <AlertCircle size={13} /> Role and department can only be changed by an
                administrator.
              </p>
              {!isTestViewer && (
                <button
                  disabled={saving || (!name.trim() && !email.trim())}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#0E8798] to-[#1599A8] px-5 py-3 text-[11px] font-bold text-white shadow-lg shadow-violet-200 transition hover:-translate-y-0.5 hover:shadow-violet-300 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <Save size={14} />
                  {saving ? 'Saving changes...' : 'Save changes'}
                </button>
              )}
            </div>
          </form>
        </section>
        <div className="space-y-5">
          <section className="rounded-[22px] border border-[#ece8f5] bg-white p-5 shadow-[0_8px_30px_rgba(42,20,88,.045)]">
            <div className="flex items-center gap-2">
              <span className="grid h-8 w-8 place-items-center rounded-xl bg-emerald-50 text-emerald-600">
                <ShieldCheck size={16} />
              </span>
              <h2 className="font-display text-sm font-extrabold text-[#172D35]">
                Account security
              </h2>
            </div>
            <div className="mt-4 divide-y divide-slate-100">
              <div className="flex items-center gap-3 py-3">
                <span className="grid h-8 w-8 place-items-center rounded-lg bg-slate-50 text-slate-500">
                  <LockKeyhole size={15} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-[11px] font-bold text-slate-700">Password</p>
                  <p className="mt-0.5 text-[11px] text-slate-500">Keep your password private</p>
                </div>
                <span className="text-[9px] font-semibold text-slate-400">Protected</span>
              </div>
              <div className="flex items-center gap-3 py-3">
                <span className="grid h-8 w-8 place-items-center rounded-lg bg-slate-50 text-slate-500">
                  <KeyRound size={15} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-[11px] font-bold text-slate-700">Access permissions</p>
                  <p className="mt-0.5 text-[11px] text-slate-500">Based on your assigned role</p>
                </div>
                <CheckCircle2 size={16} className="text-emerald-500" />
              </div>
              <div className="flex items-center gap-3 py-3">
                <span className="grid h-8 w-8 place-items-center rounded-lg bg-slate-50 text-slate-500">
                  <Monitor size={15} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-[11px] font-bold text-slate-700">Workspace access</p>
                  <p className="mt-0.5 text-[11px] text-slate-500">Signed in to OpsFlow</p>
                </div>
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
              </div>
            </div>
          </section>
          <section className="rounded-[22px] border border-[#ece8f5] bg-white p-5 shadow-[0_8px_30px_rgba(42,20,88,.045)]">
            <div className="flex items-center gap-2">
              <span className="grid h-8 w-8 place-items-center rounded-xl bg-sky-50 text-sky-600">
                <BriefcaseBusiness size={16} />
              </span>
              <h2 className="font-display text-sm font-extrabold text-[#172D35]">
                Workspace details
              </h2>
            </div>
            <div className="mt-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[11px] text-slate-500">Account ID</span>
                <span className="font-mono text-[14px] font-semibold text-slate-700">
                  #{user?.id ?? '—'}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[11px] text-slate-500">Account status</span>
                <span className="inline-flex items-center gap-1.5 text-[10px] font-bold text-emerald-600">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> Active
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[11px] text-slate-500">Department</span>
                <span className="text-[14px] font-semibold text-slate-700">{department}</span>
              </div>
            </div>
          </section>
          <div className="flex items-start gap-3 rounded-2xl border border-violet-100 bg-violet-50/70 p-4">
            <Clock3 size={16} className="mt-0.5 shrink-0 text-violet-600" />
            <p className="text-[10px] leading-relaxed text-violet-800/75">
              Your profile information helps your team identify you across tasks, requests, and
              workspace activity.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
