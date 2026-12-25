import { ArrowUpRight } from 'lucide-react';

const tones = {
  purple: 'bg-[#f0edf5] text-[#76688f]',
  blue: 'bg-[#edf5f9] text-[#5d9ab7]',
  green: 'bg-[#edf6f1] text-[#4b9270]',
  orange: 'bg-[#fbf2e9] text-[#b77c43]',
};

export default function StatCard({ label, value, change, icon: Icon, tint = 'purple' }) {
  return (
    <article className="group rounded-[18px] border border-[#DFE8EA] bg-white p-5 shadow-[0_7px_24px_rgba(37,20,71,.04)] transition duration-200 hover:-translate-y-0.5 hover:border-[#dcd3ed] hover:shadow-[0_12px_30px_rgba(37,20,71,.075)] sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[14px] font-semibold text-[#625e6e]">{label}</p>
          <p className="mt-2.5 font-display text-[34px] font-bold leading-none tracking-[-.045em] text-[#172D35]">
            {value ?? '—'}
          </p>
        </div>
        <span
          className={`grid h-11 w-11 shrink-0 place-items-center rounded-[13px] transition-transform duration-200 group-hover:scale-[1.04] ${tones[tint] || tones.purple}`}
        >
          {Icon && <Icon size={20} strokeWidth={1.9} />}
        </span>
      </div>
      {change && (
        <p className="mt-4 flex items-center gap-1.5 text-[13px] font-medium text-[#647780]">
          <ArrowUpRight size={13} className="text-[#5b9a79]" />
          {change}
        </p>
      )}
    </article>
  );
}
