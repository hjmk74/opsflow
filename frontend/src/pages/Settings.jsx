import { useEffect, useMemo, useState } from "react";
import {
  Building2,
  Globe2,
  Bell,
  ShieldCheck,
  SlidersHorizontal,
  Save,
  RotateCcw,
  LoaderCircle,
  Check,
  Info,
} from "lucide-react";
import api from "../services/api";
import Toast from "../components/Toast";

const sections = [
  {
    id: "company",
    label: "Company information",
    description: "The identity and contact details of your organization.",
    icon: Building2,
  },
  {
    id: "regional",
    label: "Regional settings",
    description: "Language, timezone, currency and date display.",
    icon: Globe2,
  },
  {
    id: "notifications",
    label: "Notifications",
    description: "Choose which workspace events should create notifications.",
    icon: Bell,
  },
  {
    id: "security",
    label: "Security",
    description: "Set workspace session and password policy preferences.",
    icon: ShieldCheck,
  },
  {
    id: "workspace",
    label: "Workspace preferences",
    description: "Set the default way operational information is presented.",
    icon: SlidersHorizontal,
  },
];

const defaults = {
  company_name: "OpsFlow Company",
  company_email: "",
  company_phone: "",
  company_address: "",
  company_website: "",
  language: "English",
  timezone: "Asia/Baghdad",
  currency: "USD",
  date_format: "MM/DD/YYYY",
  notify_task_assigned: "1",
  notify_task_overdue: "1",
  notify_request_updates: "1",
  notify_system_updates: "1",
  password_min_length: "8",
  require_uppercase: "1",
  require_number: "1",
  session_timeout: "60",
  default_task_view: "table",
  items_per_page: "10",
};

const inputClass =
  "mt-2 w-full rounded-xl border border-[#DFE8EA] bg-white px-3.5 py-3 text-sm text-[#24343D] outline-none transition placeholder:text-[#9AA6AB] focus:border-[#397F89] focus:ring-4 focus:ring-[#397F89]/10 dark:border-white/10 dark:bg-[#1B2930] dark:text-slate-100";
const labelClass = "text-sm font-semibold text-[#344750] dark:text-slate-200";

function Field({ label, hint, children }) {
  return (
    <label className="block min-w-0">
      <span className={labelClass}>{label}</span>
      {children}
      {hint && (
        <span className="mt-1.5 block text-xs leading-5 text-[#788990] dark:text-slate-400">
          {hint}
        </span>
      )}
    </label>
  );
}
function TextField({
  label,
  name,
  value,
  onChange,
  placeholder,
  type = "text",
  hint,
}) {
  return (
    <Field label={label} hint={hint}>
      <input
        className={inputClass}
        type={type}
        name={name}
        value={value ?? ""}
        onChange={onChange}
        placeholder={placeholder || "Enter " + label.toLowerCase()}
      />
    </Field>
  );
}
function SelectField({ label, name, value, onChange, options, hint }) {
  return (
    <Field label={label} hint={hint}>
      <select
        className={inputClass}
        name={name}
        value={value ?? ""}
        onChange={onChange}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </Field>
  );
}
function Toggle({ label, description, checked, onChange }) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-4 rounded-xl border border-[#E5EBED] bg-[#FAFCFC] p-4 dark:border-white/10 dark:bg-white/[.035]">
      <span className="min-w-0">
        <span className="block text-sm font-semibold text-[#344750] dark:text-slate-200">
          {label}
        </span>
        <span className="mt-1 block text-xs leading-5 text-[#788990] dark:text-slate-400">
          {description}
        </span>
      </span>
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="h-4 w-4 shrink-0 accent-[#397F89]"
      />
    </label>
  );
}

export default function Settings() {
  const [active, setActive] = useState("company");
  const [values, setValues] = useState(defaults);
  const [original, setOriginal] = useState(defaults);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState(null);
  const current =
    sections.find((section) => section.id === active) || sections[0];
  const dirty = useMemo(
    () => JSON.stringify(values) !== JSON.stringify(original),
    [values, original],
  );

  async function loadSettings() {
    setLoading(true);
    try {
      const { data } = await api.get("/settings");
      const saved =
        data?.data && !Array.isArray(data.data)
          ? data.data
          : Object.fromEntries(
              (data?.data || []).map((row) => [
                row.setting_key,
                row.setting_value,
              ]),
            );
      const merged = { ...defaults, ...saved };
      setValues(merged);
      setOriginal(merged);
    } catch (error) {
      setToast({
        type: "error",
        message:
          error.response?.data?.message || "Could not load workspace settings.",
      });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadSettings();
  }, []);

  function update(event) {
    const { name, value } = event.target;
    setValues((previous) => ({ ...previous, [name]: value }));
  }
  function updateToggle(name, checked) {
    setValues((previous) => ({ ...previous, [name]: checked ? "1" : "0" }));
  }
  function resetSection() {
    const keys = Object.keys(defaults).filter((key) => {
      const group = {
        company: [
          "company_name",
          "company_email",
          "company_phone",
          "company_address",
          "company_website",
        ],
        regional: ["language", "timezone", "currency", "date_format"],
        notifications: [
          "notify_task_assigned",
          "notify_task_overdue",
          "notify_request_updates",
          "notify_system_updates",
        ],
        security: [
          "password_min_length",
          "require_uppercase",
          "require_number",
          "session_timeout",
        ],
        workspace: ["default_task_view", "items_per_page"],
      }[active];
      return group.includes(key);
    });
    setValues((previous) =>
      Object.fromEntries(
        Object.entries(previous).map(([key, value]) => [
          key,
          keys.includes(key) ? original[key] : value,
        ]),
      ),
    );
  }
  async function saveSettings(event) {
    event.preventDefault();
    setSaving(true);
    try {
      const { data } = await api.put("/settings", values);
      if (data?.success === false)
        throw new Error(data.message || "Settings could not be saved.");
      setOriginal({ ...values });
      setToast({
        type: "success",
        message: "Workspace settings saved successfully.",
      });
    } catch (error) {
      setToast({
        type: "error",
        message:
          error.response?.data?.message ||
          error.message ||
          "Could not save workspace settings.",
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-[1280px] space-y-7">
      <Toast toast={toast} onClose={() => setToast(null)} />
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="of-eyebrow">Workspace / Administration</p>
          <h1 className="of-page-title mt-3">Settings</h1>
          <p className="of-page-description mt-2">
            Manage your company information and workspace preferences in one
            place.
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs text-[#788990] dark:text-slate-400">
          <span className="h-2 w-2 rounded-full bg-emerald-500" /> Changes are
          saved to your workspace
        </div>
      </div>

      <div className="grid items-start gap-5 lg:grid-cols-[260px_minmax(0,1fr)]">
        <nav
          className="of-card overflow-hidden p-2 dark:border-white/10 dark:bg-[#17242B]"
          aria-label="Settings sections"
        >
          <p className="px-3 pb-2 pt-2 text-[10px] font-bold uppercase tracking-[.16em] text-[#8A989D]">
            Configuration
          </p>
          {sections.map((section) => {
            const Icon = section.icon;
            const selected = active === section.id;
            return (
              <button
                key={section.id}
                type="button"
                onClick={() => setActive(section.id)}
                className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left transition ${selected ? "bg-[#EAF0F2] text-[#286A75] dark:bg-[#24414A] dark:text-[#BDECF0]" : "text-[#586B73] hover:bg-[#F5F8F9] dark:text-slate-300 dark:hover:bg-white/[.05]"}`}
              >
                <Icon size={18} />
                <span className="text-sm font-semibold">{section.label}</span>
                {selected && (
                  <span className="ml-auto h-1.5 w-1.5 rounded-full bg-[#397F89]" />
                )}
              </button>
            );
          })}
        </nav>

        <form
          onSubmit={saveSettings}
          className="of-card min-w-0 overflow-hidden dark:border-white/10 dark:bg-[#17242B]"
        >
          <div className="border-b border-[#E5EBED] px-5 py-5 dark:border-white/10 sm:px-7">
            <div className="flex items-start gap-3">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#EAF0F2] text-[#397F89] dark:bg-[#24414A] dark:text-[#BDECF0]">
                <current.icon size={20} />
              </span>
              <div>
                <h2 className="text-base font-bold text-[#24343D] dark:text-slate-100">
                  {current.label}
                </h2>
                <p className="mt-1 text-sm text-[#788990] dark:text-slate-400">
                  {current.description}
                </p>
              </div>
            </div>
          </div>
          {loading ? (
            <div className="grid min-h-[300px] place-items-center text-sm text-[#788990]">
              <span className="flex items-center gap-2">
                <LoaderCircle className="animate-spin" size={18} /> Loading
                settings...
              </span>
            </div>
          ) : (
            <>
              <div className="space-y-6 px-5 py-6 sm:px-7">
                {active === "company" && (
                  <div className="grid gap-5 sm:grid-cols-2">
                    <TextField
                      label="Company name"
                      name="company_name"
                      value={values.company_name}
                      onChange={update}
                    />
                    <TextField
                      label="Company email"
                      name="company_email"
                      value={values.company_email}
                      onChange={update}
                      type="email"
                    />
                    <TextField
                      label="Phone number"
                      name="company_phone"
                      value={values.company_phone}
                      onChange={update}
                    />
                    <TextField
                      label="Website"
                      name="company_website"
                      value={values.company_website}
                      onChange={update}
                      placeholder="https://example.com"
                    />
                    <div className="sm:col-span-2">
                      <TextField
                        label="Company address"
                        name="company_address"
                        value={values.company_address}
                        onChange={update}
                      />
                    </div>
                  </div>
                )}
                {active === "regional" && (
                  <div className="grid gap-5 sm:grid-cols-2">
                    <SelectField
                      label="Language"
                      name="language"
                      value={values.language}
                      onChange={update}
                      options={[
                        { value: "English", label: "English" },
                        { value: "Arabic", label: "العربية" },
                      ]}
                    />
                    <SelectField
                      label="Time zone"
                      name="timezone"
                      value={values.timezone}
                      onChange={update}
                      options={[
                        { value: "Asia/Baghdad", label: "Baghdad (UTC+03:00)" },
                        { value: "Asia/Dubai", label: "Dubai (UTC+04:00)" },
                        { value: "Europe/London", label: "London" },
                        { value: "America/New_York", label: "New York" },
                        { value: "UTC", label: "UTC" },
                      ]}
                    />
                    <SelectField
                      label="Currency"
                      name="currency"
                      value={values.currency}
                      onChange={update}
                      options={[
                        { value: "USD", label: "US Dollar (USD)" },
                        { value: "IQD", label: "Iraqi Dinar (IQD)" },
                        { value: "EUR", label: "Euro (EUR)" },
                        { value: "GBP", label: "British Pound (GBP)" },
                        { value: "AED", label: "UAE Dirham (AED)" },
                      ]}
                    />
                    <SelectField
                      label="Date format"
                      name="date_format"
                      value={values.date_format}
                      onChange={update}
                      options={[
                        { value: "MM/DD/YYYY", label: "MM/DD/YYYY" },
                        { value: "DD/MM/YYYY", label: "DD/MM/YYYY" },
                        { value: "YYYY-MM-DD", label: "YYYY-MM-DD" },
                      ]}
                    />
                  </div>
                )}
                {active === "notifications" && (
                  <div className="space-y-3">
                    <Toggle
                      label="Task assignments"
                      description="Notify users when a task is assigned to them."
                      checked={values.notify_task_assigned === "1"}
                      onChange={(v) => updateToggle("notify_task_assigned", v)}
                    />
                    <Toggle
                      label="Overdue tasks"
                      description="Notify relevant users when task deadlines are missed."
                      checked={values.notify_task_overdue === "1"}
                      onChange={(v) => updateToggle("notify_task_overdue", v)}
                    />
                    <Toggle
                      label="Request updates"
                      description="Notify users when a request is approved or rejected."
                      checked={values.notify_request_updates === "1"}
                      onChange={(v) =>
                        updateToggle("notify_request_updates", v)
                      }
                    />
                    <Toggle
                      label="System updates"
                      description="Allow workspace-wide operational announcements."
                      checked={values.notify_system_updates === "1"}
                      onChange={(v) => updateToggle("notify_system_updates", v)}
                    />
                  </div>
                )}
                {active === "security" && (
                  <div className="space-y-5">
                    <div className="grid gap-5 sm:grid-cols-2">
                      <TextField
                        label="Minimum password length"
                        name="password_min_length"
                        value={values.password_min_length}
                        onChange={update}
                        type="number"
                        hint="This is stored as a workspace policy preference; it does not change existing passwords."
                      />
                      <SelectField
                        label="Session timeout"
                        name="session_timeout"
                        value={values.session_timeout}
                        onChange={update}
                        options={[
                          { value: "15", label: "15 minutes" },
                          { value: "30", label: "30 minutes" },
                          { value: "60", label: "1 hour" },
                          { value: "120", label: "2 hours" },
                          { value: "480", label: "8 hours" },
                        ]}
                      />
                    </div>
                    <Toggle
                      label="Require uppercase letter"
                      description="Set uppercase characters as a password policy requirement for future enforcement."
                      checked={values.require_uppercase === "1"}
                      onChange={(v) => updateToggle("require_uppercase", v)}
                    />
                    <Toggle
                      label="Require a number"
                      description="Set at least one number as a password policy requirement for future enforcement."
                      checked={values.require_number === "1"}
                      onChange={(v) => updateToggle("require_number", v)}
                    />
                    <div className="flex gap-2 rounded-xl bg-[#F3F7F8] p-3 text-xs leading-5 text-[#687982] dark:bg-white/[.04] dark:text-slate-400">
                      <Info size={16} className="mt-0.5 shrink-0" /> These are
                      saved policy preferences. They will not enforce password
                      rules or session expiry until authentication logic is
                      connected to them.
                    </div>
                  </div>
                )}
                {active === "workspace" && (
                  <div className="grid gap-5 sm:grid-cols-2">
                    <SelectField
                      label="Default task view"
                      name="default_task_view"
                      value={values.default_task_view}
                      onChange={update}
                      options={[
                        { value: "table", label: "Table view" },
                        { value: "board", label: "Board view" },
                      ]}
                    />
                    <SelectField
                      label="Items per page"
                      name="items_per_page"
                      value={values.items_per_page}
                      onChange={update}
                      options={[
                        { value: "10", label: "10 items" },
                        { value: "25", label: "25 items" },
                        { value: "50", label: "50 items" },
                        { value: "100", label: "100 items" },
                      ]}
                    />
                    <div className="sm:col-span-2 rounded-xl border border-[#E5EBED] bg-[#FAFCFC] p-4 dark:border-white/10 dark:bg-white/[.035]">
                      <p className="text-sm font-semibold text-[#344750] dark:text-slate-200">
                        Appearance
                      </p>
                      <p className="mt-1 text-xs leading-5 text-[#788990] dark:text-slate-400">
                        Use the theme button in the top navigation to switch
                        between Light and Dark mode. Your choice is saved on
                        this device.
                      </p>
                    </div>
                  </div>
                )}
              </div>
              <div className="flex flex-col-reverse gap-3 border-t border-[#E5EBED] bg-[#FAFCFC] px-5 py-4 dark:border-white/10 dark:bg-white/[.025] sm:flex-row sm:items-center sm:justify-between sm:px-7">
                <span className="text-xs text-[#87959A]">
                  {dirty
                    ? "You have unsaved changes."
                    : "All changes are up to date."}
                </span>
                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={resetSection}
                    disabled={!dirty || saving}
                    className="inline-flex items-center gap-2 rounded-xl border border-[#DFE8EA] bg-white px-4 py-2.5 text-sm font-semibold text-[#586B73] transition hover:bg-[#F3F7F8] disabled:cursor-not-allowed disabled:opacity-40 dark:border-white/10 dark:bg-[#1B2930] dark:text-slate-300"
                  >
                    <RotateCcw size={15} /> Reset section
                  </button>
                  <button
                    type="submit"
                    disabled={!dirty || saving}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#397F89] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#286A75] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {saving ? (
                      <LoaderCircle size={16} className="animate-spin" />
                    ) : (
                      <Save size={16} />
                    )}{" "}
                    {saving ? "Saving..." : "Save changes"}
                  </button>
                </div>
              </div>
            </>
          )}
        </form>
      </div>
    </div>
  );
}
