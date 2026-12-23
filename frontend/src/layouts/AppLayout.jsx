import { NavLink, Outlet, useNavigate, useLocation } from "react-router-dom";
import {
  Activity,
  LayoutDashboard,
  Users,
  Building2,
  ClipboardList,
  CalendarCheck,
  ChartNoAxesCombined,
  Bell,
  Settings,
  LogOut,
  Menu,
  ChevronDown,
  UserRound,
  ShieldCheck,
  ContactRound,
  Search,
  UserCircle2,
  X,
  Command,
  Sun,
  Moon,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useEffect, useMemo, useState } from "react";

const groups = [
  {
    label: "WORKSPACE",
    items: [
      [
        "Dashboard",
        "/",
        LayoutDashboard,
        ["admin", "manager", "team_leader", "employee", "test_viewer"],
      ],
      ["Customers", "/customers", ContactRound, ["admin", "manager"]],
      ["Employees", "/employees", Users, ["admin", "manager", "team_leader"]],
      ["Departments", "/departments", Building2, ["admin", "manager"]],
      [
        "Tasks & Operations",
        "/tasks",
        ClipboardList,
        ["admin", "manager", "team_leader", "employee"],
      ],
      [
        "Requests & Approvals",
        "/requests",
        CalendarCheck,
        ["admin", "manager", "team_leader", "employee"],
      ],
    ],
  },
  {
    label: "INSIGHTS",
    items: [
      [
        "Reports & Analytics",
        "/reports",
        ChartNoAxesCombined,
        ["admin", "manager"],
      ],
      ["Activity Logs", "/activity", Activity, ["admin", "manager"]],
    ],
  },
  {
    label: "ADMINISTRATION",
    items: [
      ["Users & Permissions", "/users", ShieldCheck, ["admin"]],
      ["Settings", "/settings", Settings, ["admin"]],
    ],
  },
];

const pageMeta = {
  "/": ["Dashboard", "Your workspace overview and operations hub"],
  "/customers": [
    "Customers",
    "Build stronger relationships and manage every account",
  ],
  "/employees": [
    "Employees",
    "Your people, their roles, and the teams they make stronger",
  ],
  "/departments": ["Departments", "Understand how your company is structured"],
  "/tasks": [
    "Tasks & Operations",
    "Keep priorities clear and work moving forward",
  ],
  "/requests": [
    "Requests & Approvals",
    "A clear, accountable process for team requests",
  ],
  "/reports": [
    "Reports & Analytics",
    "Operational performance across your workspace",
  ],
  "/activity": ["Activity Logs", "A transparent history of workspace changes"],
  "/notifications": [
    "Notifications",
    "Updates and reminders from your workspace",
  ],
  "/users": ["Users & Permissions", "Manage access to your workspace"],
  "/settings": ["Settings", "Configure your company workspace"],
  "/profile": ["My Profile", "Manage your personal information and account"],
};
const roleName = (role) => (role || "employee").replaceAll("_", " ");

export default function AppLayout() {
  const { user, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [darkMode, setDarkMode] = useState(() => {
    try {
      return localStorage.getItem("opsflow_theme") === "dark";
    } catch {
      return false;
    }
  });

  useEffect(() => {
    document.documentElement.classList.toggle("dark", darkMode);
    document.documentElement.dataset.theme = darkMode ? "dark" : "light";
    try {
      localStorage.setItem("opsflow_theme", darkMode ? "dark" : "light");
    } catch {}
  }, [darkMode]);
  const navigate = useNavigate();
  const location = useLocation();
  const role = roleName(user?.role);
  const initials = (user?.name || "U")
    .split(" ")
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
  const [title, subtitle] = useMemo(
    () =>
      pageMeta[location.pathname] || ["Workspace", "Your operations workspace"],
    [location.pathname],
  );

  useEffect(() => {
    setMobileOpen(false);
    setAccountOpen(false);
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [location.pathname]);

  async function signOut() {
    await logout();
    navigate("/login");
  }

  const sidebar = (
    <aside className="flex h-full w-[280px] shrink-0 flex-col bg-[#142B35] px-4 pb-4 pt-6 text-white">
      <div className="mb-9 flex items-center gap-3 px-2">
        <div className="grid h-11 w-11 place-items-center rounded-[15px] bg-gradient-to-br from-[#b6abc9] to-[#81749d] text-white shadow-lg shadow-black/20">
          <Activity size={23} strokeWidth={2.3} />
        </div>
        <div className="min-w-0">
          <p className="font-display text-[22px] font-extrabold tracking-[-.055em]">
            Ops<span className="text-[#BDECF0]">Flow</span>
          </p>
          <p className="mt-0.5 text-[9px] font-semibold uppercase tracking-[.2em] text-[#A9C9CE]">
            Business, in motion
          </p>
        </div>
        <button
          onClick={() => setMobileOpen(false)}
          className="ml-auto rounded-lg p-2 text-white/60 hover:bg-white/10 md:hidden"
          aria-label="Close menu"
        >
          <X size={18} />
        </button>
      </div>

      <nav className="of-scrollbar flex-1 space-y-7 overflow-y-auto pr-0">
        {groups.map((group) => {
          const visibleItems = group.items.filter(([, , , roles]) =>
            roles.includes(user?.role),
          );
          if (!visibleItems.length) return null;
          return (
            <div key={group.label}>
              <p className="mb-2.5 px-3 text-[11px] font-bold tracking-[.15em] text-[#A9C9CE]">
                {group.label}
              </p>
              <div className="space-y-1">
                {visibleItems.map(([label, path, Icon]) => (
                  <NavLink
                    key={path}
                    to={path}
                    end={path === "/"}
                    className={({ isActive }) =>
                      `group relative flex min-h-[49px] items-center gap-3 rounded-xl px-3 text-[15px] font-semibold transition-colors duration-150 ${isActive ? "bg-[#08798A] text-white shadow-[0_4px_12px_rgba(13,7,28,.12)] ring-1 ring-white/[.08]" : "text-[#D7E9EC] hover:bg-white/[.07] hover:text-white"}`
                    }
                  >
                    <Icon
                      size={18}
                      strokeWidth={1.9}
                      className="shrink-0 opacity-90"
                    />
                    <span>{label}</span>
                  </NavLink>
                ))}
              </div>
            </div>
          );
        })}
        <div>
          <p className="mb-2.5 px-3 text-[11px] font-bold tracking-[.15em] text-[#A9C9CE]">
            ACCOUNT
          </p>
          <NavLink
            to="/profile"
            className={({ isActive }) =>
              `flex min-h-[49px] items-center gap-3 rounded-xl px-3 text-[15px] font-semibold transition-colors ${isActive ? "bg-[#08798A] text-white ring-1 ring-white/[.08]" : "text-[#D7E9EC] hover:bg-white/[.07] hover:text-white"}`
            }
          >
            <UserRound size={18} strokeWidth={1.9} /> My Profile
          </NavLink>
        </div>
      </nav>

      <div className="mt-5 rounded-2xl border border-white/[.09] bg-white/[.055] p-4">
        <div className="mb-2 flex items-center gap-2.5">
          <span className="grid h-8 w-8 place-items-center rounded-xl bg-white/[.09] text-[#d7c9f2]">
            <Activity size={16} />
          </span>
          <p className="text-[14px] font-semibold">Your workspace</p>
        </div>
        <p className="text-[13px] leading-[1.7] text-[#C3DADD]">
          Everything your team needs, moving together.
        </p>
      </div>

      <div className="mt-4 flex items-center gap-3 border-t border-white/[.11] pt-4">
        <div className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-white/20 bg-[#C8EDF0] text-[11px] font-bold text-[#39245f]">
          {initials}
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[14px] font-semibold text-white">
            {user?.name || "User"}
          </p>
          <p className="mt-0.5 text-[12px] capitalize text-[#c9c1d7]">{role}</p>
        </div>
        <button
          title="Sign out"
          onClick={signOut}
          className="rounded-lg p-2 text-[#A9C9CE] transition hover:bg-white/10 hover:text-white"
        >
          <LogOut size={17} />
        </button>
      </div>
    </aside>
  );

  return (
    <div className="min-h-screen bg-[#F3F7F8] md:flex">
      <div className="sticky top-0 hidden h-screen shrink-0 md:block">
        {sidebar}
      </div>
      {mobileOpen && (
        <>
          <button
            className="fixed inset-0 z-40 bg-[#170d2b]/55 backdrop-blur-[2px] md:hidden"
            onClick={() => setMobileOpen(false)}
            aria-label="Close navigation overlay"
          />
          <div className="fixed inset-y-0 left-0 z-50 md:hidden">{sidebar}</div>
        </>
      )}

      <main className="min-w-0 flex-1">
        <header className="sticky top-0 z-30 flex h-[84px] items-center justify-between border-b border-[#DFE8EA] bg-white/95 px-4 backdrop-blur-xl sm:px-6 xl:px-9">
          <div className="flex min-w-0 items-center gap-3">
            <button
              className="rounded-xl border border-[#DFE8EA] p-2.5 text-[#625d70] transition hover:border-[#d8ccef] hover:bg-[#EAF4F5] md:hidden"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation"
            >
              <Menu size={19} />
            </button>
            <div className="min-w-0">
              <p className="page-header-title truncate font-display text-[22px] font-bold tracking-[-.035em] text-[#172D35]">
                {title}
              </p>
              <p className="page-header-subtitle mt-0.5 hidden truncate text-[13px] text-[#647780] sm:block">
                {subtitle}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            <div className="hidden h-[42px] w-[230px] items-center gap-2.5 rounded-xl border border-[#DFE8EA] bg-[#fbfafd] px-3.5 transition focus-within:border-[#b9a7df] focus-within:ring-4 focus-within:ring-[#E4F1F3] lg:flex">
              <Search size={16} className="text-[#9692a2]" />
              <input
                aria-label="Search workspace"
                placeholder="Search anything..."
                className="w-full min-w-0 border-0 bg-transparent text-[13px] text-[#39344a] outline-none ring-0 shadow-none placeholder:text-[#777282] focus:border-0 focus:outline-none focus:ring-0 focus-visible:outline-none focus-visible:ring-0"
              />
            </div>
            <button
              type="button"
              onClick={() => setDarkMode((mode) => !mode)}
              aria-label={
                darkMode ? "Switch to light mode" : "Switch to dark mode"
              }
              aria-pressed={darkMode}
              title={darkMode ? "Switch to light mode" : "Switch to dark mode"}
              className="grid h-[42px] w-[42px] place-items-center rounded-xl border border-[#DFE8EA] bg-white text-[#625d70] transition hover:border-[#d8ccef] hover:bg-[#f8f5fc] hover:text-[#066879] dark:border-[#3b414b] dark:bg-[#252b34] dark:text-[#5AD0DB] dark:hover:border-[#22B8C7]/50 dark:hover:bg-[#343b45]"
            >
              {darkMode ? <Sun size={18} /> : <Moon size={18} />}
            </button>
            <button
              onClick={() => navigate("/notifications")}
              aria-label="Notifications"
              className="relative grid h-[42px] w-[42px] place-items-center rounded-xl border border-[#DFE8EA] bg-white text-[#625d70] transition hover:border-[#d8ccef] hover:bg-[#f8f5fc] hover:text-[#066879]"
            >
              <Bell size={18} />
              <span className="absolute right-[10px] top-[9px] h-1.5 w-1.5 rounded-full bg-[#b58bdc] ring-2 ring-white" />
            </button>
            <div className="relative ml-1 border-l border-[#eeecf2] pl-3 sm:pl-4">
              <button
                onClick={() => setAccountOpen((open) => !open)}
                aria-expanded={accountOpen}
                className="flex items-center gap-2 rounded-xl p-1.5 transition hover:bg-[#f8f5fc]"
              >
                <span className="grid h-9 w-9 place-items-center rounded-full bg-[#DDF4F5] text-[11px] font-bold text-[#533a86]">
                  {initials}
                </span>
                <span className="hidden max-w-[135px] text-left sm:block">
                  <span className="block truncate text-[13px] font-semibold text-[#302a40]">
                    {user?.name || "User"}
                  </span>
                  <span className="mt-0.5 block text-[11px] capitalize text-[#706b7b]">
                    {role}
                  </span>
                </span>
                <ChevronDown
                  size={15}
                  className="hidden text-[#9692a2] sm:block"
                />
              </button>
              {accountOpen && (
                <>
                  <button
                    className="fixed inset-0 z-30 cursor-default"
                    aria-label="Close account menu"
                    onClick={() => setAccountOpen(false)}
                  />
                  <div className="absolute right-0 top-[52px] z-40 w-56 rounded-2xl border border-[#DFE8EA] bg-white p-2 shadow-[0_16px_42px_rgba(37,20,71,.14)]">
                    <button
                      onClick={() => {
                        navigate("/profile");
                        setAccountOpen(false);
                      }}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-[13px] font-medium text-[#514b60] hover:bg-[#EAF4F5]"
                    >
                      <UserCircle2 size={16} /> My profile
                    </button>
                    {user?.role === "admin" && (
                      <button
                        onClick={() => {
                          navigate("/settings");
                          setAccountOpen(false);
                        }}
                        className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-[13px] font-medium text-[#514b60] hover:bg-[#EAF4F5]"
                      >
                        <Settings size={16} /> Settings
                      </button>
                    )}
                    <div className="my-1 border-t border-[#f0eef4]" />
                    <button
                      onClick={signOut}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-[13px] font-medium text-[#b34f61] hover:bg-[#fff4f5]"
                    >
                      <LogOut size={16} /> Sign out
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </header>
        <div className="mx-auto min-h-[calc(100vh-84px)] w-full max-w-[1720px] px-4 py-6 sm:px-6 sm:py-7 xl:px-9 xl:py-8">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
