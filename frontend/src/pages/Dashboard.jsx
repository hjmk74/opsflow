import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Activity,
  Users,
  BriefcaseBusiness,
  ClipboardCheck,
  Clock3,
  TrendingUp,
  Plus,
  CalendarDays,
  CheckCircle2,
  AlertTriangle,
  ArrowUpRight,
  ArrowRight,
  Mail,
  Linkedin,
  X,
  ShieldCheck,
} from "lucide-react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  CartesianGrid,
} from "recharts";
import api from "../services/api";
import StatCard from "../components/StatCard";
import { useAuth } from "../context/AuthContext";

const chartTooltip = {
  border: "1px solid #DFE8EA",
  borderRadius: 12,
  boxShadow: "0 10px 28px rgba(37,20,71,.10)",
  fontSize: 13,
  padding: "9px 12px",
};

export default function Dashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [contactOpen, setContactOpen] = useState(false);
  useEffect(() => {
    let active = true;
    api
      .get("/dashboard")
      .then((response) => {
        if (active) {
          setData(response.data.data);
          setError(false);
        }
      })
      .catch(() => {
        if (active) setError(true);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const role = user?.role || "employee";
  const stats = data?.stats || {};
  const employeeView = role === "employee";
  const testViewer = role === "test_viewer";
  const cards = employeeView
    ? [
        ["My Tasks", stats.myTasks, ClipboardCheck, "purple"],
        ["In Progress", stats.inProgress, Activity, "blue"],
        ["Completed", stats.completed, CheckCircle2, "green"],
        ["Overdue", stats.overdue, AlertTriangle, "orange"],
      ]
    : [
        ["Employees", stats.employees, Users, "purple"],
        ["Customers", stats.customers, BriefcaseBusiness, "blue"],
        ["Active Tasks", stats.activeTasks, ClipboardCheck, "green"],
        ["Pending Approvals", stats.pendingApprovals, Clock3, "orange"],
      ];
  const distribution = useMemo(
    () =>
      (data?.distribution || []).map((item) => ({
        ...item,
        name: item.name === "To do" ? "To do" : item.name,
      })),
    [data],
  );
  const today = new Date().toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  });
  const welcomeTitle =
    role === "admin"
      ? "Company overview"
      : role === "manager"
        ? "Department overview"
        : role === "team_leader"
          ? "Team overview"
          : "Your workspace";

  return (
    <div className="space-y-6 sm:space-y-7">
      <section className="of-dashboard-hero relative overflow-hidden rounded-[22px] border border-[#d8e3e7] bg-gradient-to-r from-[#173B48] via-[#205365] to-[#28778A] px-5 py-6 text-white shadow-[0_12px_30px_rgba(25,48,59,.08)] sm:px-7 sm:py-7">
        <div className="pointer-events-none absolute -right-12 -top-28 h-72 w-72 rounded-full border-[38px] border-white/[.045]" />
        <div className="pointer-events-none absolute right-[24%] top-0 h-44 w-44 rounded-full bg-[#8ADBE2]/10 blur-3xl" />
        <div className="relative flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
          <div className="min-w-0">
            <p className="hero-date text-[12px] font-semibold tracking-[.07em] text-[#D7E9EC]">
              {today}
            </p>
            <h1 className="hero-title mt-2 font-display text-[30px] font-bold tracking-[-.035em] sm:text-[36px]">
              {welcomeTitle}
            </h1>
            <p className="hero-description mt-2 max-w-xl text-[15px] leading-7 text-[#f0edf4]">
              A clear view of your people, priorities, and progress — all in one
              place.
            </p>
            {testViewer && (
              <p className="mt-3 inline-flex rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white">
                Read-only preview account
              </p>
            )}
          </div>
          {testViewer ? (
            <button
              type="button"
              onClick={() => setContactOpen(true)}
              className="hero-action inline-flex min-h-[43px] items-center justify-center gap-2 self-start rounded-xl border border-white/25 bg-white/[.16] px-4 text-[13px] font-semibold text-white shadow-sm backdrop-blur transition hover:bg-white/[.25] focus-visible:outline-white sm:self-auto"
            >
              <Mail size={16} /> Contact Me
            </button>
          ) : (
            <button
              onClick={() => navigate("/tasks")}
              className="hero-action inline-flex min-h-[43px] items-center justify-center gap-2 self-start rounded-xl border border-white/20 bg-white/[.14] px-4 text-[13px] font-semibold text-white backdrop-blur transition hover:bg-white/[.2] focus-visible:outline-white sm:self-auto"
            >
              {employeeView ? <ClipboardCheck size={17} /> : <Plus size={17} />}
              {employeeView ? "Show my tasks" : "Create a task"}
            </button>
          )}
        </div>
      </section>

      {contactOpen && (
        <div
          className="fixed inset-0 z-[90] grid place-items-center bg-[#1c1230]/55 p-4 backdrop-blur-[4px]"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setContactOpen(false);
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="contact-modal-title"
            className="relative w-full max-w-[470px] rounded-[24px] border border-[#e8e2f0] bg-white p-6 text-[#172D35] shadow-[0_28px_90px_rgba(22,12,39,.28)] sm:p-8 dark:border-[#344650] dark:bg-[#1b2b33] dark:text-[#edf4f6]"
          >
            <button
              type="button"
              onClick={() => setContactOpen(false)}
              aria-label="Close contact dialog"
              className="absolute right-4 top-4 grid h-9 w-9 place-items-center rounded-xl text-[#827b90] transition hover:bg-[#f4f0f8] hover:text-[#4c3a6a] dark:text-[#b8c5cc] dark:hover:bg-[#2a3d47] dark:hover:text-white"
            >
              <X size={18} />
            </button>
            <div className="grid h-12 w-12 place-items-center rounded-2xl bg-[#f1ebfa] text-[#8066B2] dark:bg-[#302744] dark:text-[#b99be8]">
              <ShieldCheck size={23} />
            </div>
            <p className="mt-5 text-[11px] font-bold uppercase tracking-[.15em] text-[#8066B2] dark:text-[#b99be8]">
              OpsFlow Demo
            </p>
            <h2
              id="contact-modal-title"
              className="mt-1 font-display text-[25px] font-bold tracking-[-.035em] text-[#172D35] dark:text-[#f2f6f8]"
            >
              Explore OpsFlow
            </h2>
            <p className="mt-3 text-[14px] leading-7 text-[#647780] dark:text-[#c0cdd3]">
              This project includes a read-only demo account. You can explore
              the available pages and features, but you cannot make changes to
              any data.
            </p>
            <div className="mt-5 rounded-2xl border border-[#eee9f5] bg-[#faf8fd] p-4 dark:border-[#3b4650] dark:bg-[#243740]">
              <p className="text-[13px] font-semibold text-[#3d354c] dark:text-[#f0f4f6]">
                Want full access?
              </p>
              <p className="mt-1 text-[13px] leading-6 text-[#777184] dark:text-[#c0cbd1]">
                Contact me to request an account with full permissions.
              </p>
              <a
                href="mailto:hudajasim74mk@gmail.com"
                className="mt-3 flex items-center gap-2.5 text-[13px] font-semibold text-[#7052A0] hover:text-[#503477] dark:text-[#c3a8f0] dark:hover:text-[#e0d1ff]"
              >
                <Mail size={16} /> hudajasim74mk@gmail.com
              </a>
              <a
                href="https://www.linkedin.com/in/huda-jasim-5b399a3a7/"
                target="_blank"
                rel="noreferrer"
                className="mt-3 flex items-center gap-2.5 text-[13px] font-semibold text-[#7052A0] hover:text-[#503477] dark:text-[#c3a8f0] dark:hover:text-[#e0d1ff]"
              >
                <Linkedin size={16} /> LinkedIn profile
              </a>
            </div>
            <button
              type="button"
              onClick={() => setContactOpen(false)}
              className="mt-5 min-h-[44px] w-full rounded-xl bg-[#8066B2] px-4 text-[14px] font-semibold text-white transition hover:bg-[#6e559e]"
            >
              Got it
            </button>
          </section>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-[#eadcb9] bg-[#fffaf0] px-4 py-3 text-[13px] text-[#8a6425]"
        >
          <AlertTriangle size={17} className="mt-0.5 shrink-0" />
          <span>
            Live metrics could not be loaded. Check that the API and database
            are available.
          </span>
        </div>
      )}

      <section
        aria-label="Workspace metrics"
        className="grid gap-4 sm:grid-cols-2 2xl:grid-cols-4"
      >
        {cards.map(([label, value, Icon, tint]) => (
          <StatCard
            key={label}
            label={label}
            value={loading ? "—" : (value ?? "—")}
            icon={Icon}
            tint={tint}
            change={
              !loading && value !== undefined ? "Live database metric" : null
            }
          />
        ))}
      </section>

      <section className="grid gap-5 2xl:grid-cols-[minmax(0,1.65fr)_minmax(340px,1fr)]">
        <div className="of-card min-w-0 p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="font-display text-[20px] font-bold tracking-[-.025em] text-[#172D35]">
                Work velocity
              </h2>
              <p className="mt-1.5 text-[15px] text-[#696576]">
                Tasks created versus completed over time
              </p>
            </div>
            <span className="rounded-lg bg-[#f3effa] px-3 py-2 text-[13px] font-semibold text-[#625775]">
              Weekly overview
            </span>
          </div>
          <div className="mt-6 h-[250px] sm:h-[275px]">
            {loading ? (
              <div className="h-full animate-pulse rounded-xl bg-[#f7f5fa]" />
            ) : data?.weekly?.length ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={data.weekly}
                  margin={{ top: 8, right: 8, left: -18, bottom: 0 }}
                >
                  <defs>
                    <linearGradient
                      id="opsTasksFill"
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="1"
                    >
                      <stop
                        offset="0%"
                        stopColor="#1599A8"
                        stopOpacity={0.16}
                      />
                      <stop offset="95%" stopColor="#1599A8" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke="#f0edf4" vertical={false} />
                  <XAxis
                    dataKey="name"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 12, fill: "#706b7b" }}
                    dy={9}
                  />
                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 12, fill: "#706b7b" }}
                  />
                  <Tooltip contentStyle={chartTooltip} />
                  <Area
                    type="monotone"
                    dataKey="tasks"
                    name="Created"
                    stroke="#0E8798"
                    strokeWidth={2.6}
                    fill="url(#opsTasksFill)"
                    activeDot={{ r: 4, strokeWidth: 0 }}
                  />
                  <Area
                    type="monotone"
                    dataKey="done"
                    name="Completed"
                    stroke="#36AFC0"
                    strokeWidth={2.5}
                    fill="transparent"
                    activeDot={{ r: 4, strokeWidth: 0 }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <EmptyChart message="Weekly activity will appear here when reporting data is available." />
            )}
          </div>
          <div className="mt-3 flex flex-wrap gap-x-6 gap-y-2 border-t border-[#f0eef4] pt-4 text-[13px] text-[#647780]">
            <span className="flex items-center gap-2">
              <i className="h-2.5 w-2.5 rounded-full bg-[#1599A8]" /> Tasks
              created
            </span>
            <span className="flex items-center gap-2">
              <i className="h-2.5 w-2.5 rounded-full bg-[#36AFC0]" /> Completed
            </span>
          </div>
        </div>

        <div className="of-card min-w-0 p-5 sm:p-6">
          <div>
            <h2 className="font-display text-[20px] font-bold tracking-[-.025em] text-[#172D35]">
              Task distribution
            </h2>
            <p className="mt-1.5 text-[15px] text-[#696576]">
              Current task status
            </p>
          </div>
          <div className="mt-5 h-[220px]">
            {loading ? (
              <div className="h-full animate-pulse rounded-xl bg-[#f7f5fa]" />
            ) : distribution.length ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={distribution}
                  margin={{ top: 12, right: 4, left: -22, bottom: 0 }}
                  barSize={34}
                >
                  <CartesianGrid stroke="#f0edf4" vertical={false} />
                  <XAxis
                    dataKey="name"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 12, fill: "#706b7b" }}
                    dy={8}
                  />
                  <YAxis
                    allowDecimals={false}
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 12, fill: "#706b7b" }}
                  />
                  <Tooltip
                    contentStyle={chartTooltip}
                    cursor={{ fill: "#f8f6fb" }}
                  />
                  <Bar
                    dataKey="value"
                    name="Tasks"
                    fill="#1599A8"
                    radius={[7, 7, 3, 3]}
                  />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <EmptyChart message="Task status totals will appear when tasks are available." />
            )}
          </div>
          <div className="mt-3 rounded-xl bg-[#f7f4fb] p-4">
            <div className="flex items-center gap-2 text-[#625775]">
              <TrendingUp size={16} />
              <span className="text-[12px] font-semibold">
                Keep the momentum
              </span>
            </div>
            <p className="mt-1.5 text-[14px] leading-6 text-[#647780]">
              Small, consistent progress keeps every team aligned.
            </p>
          </div>
        </div>
      </section>

      <section className="grid gap-5 2xl:grid-cols-2">
        <div className="of-card p-5 sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-[20px] font-bold tracking-[-.025em] text-[#172D35]">
                Upcoming tasks
              </h2>
              <p className="mt-1.5 text-[15px] text-[#696576]">
                What needs attention next
              </p>
            </div>
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#f2eef9] text-[#0E8798]">
              <CalendarDays size={19} />
            </span>
          </div>
          <div className="mt-4 divide-y divide-[#f0eef4]">
            {(data?.upcoming || []).slice(0, 5).map((task) => (
              <div key={task.id} className="flex items-center gap-3 py-3.5">
                <span className="h-9 w-1 shrink-0 rounded-full bg-[#b7a4df]" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13px] font-semibold text-[#393348]">
                    {task.title}
                  </p>
                  <p className="mt-1 text-[13px] text-[#706b7b]">
                    {task.assignee_name || "Unassigned"}{" "}
                    <span className="px-1 text-[#c3bfca]">·</span> Due{" "}
                    {task.due_date
                      ? new Date(task.due_date).toLocaleDateString()
                      : "Not set"}
                  </p>
                </div>
                <StatusPill value={task.status} />
              </div>
            ))}
            {!loading && !data?.upcoming?.length && (
              <EmptyList message="No upcoming tasks need your attention." />
            )}
            {loading && (
              <div className="space-y-3 py-3">
                {[1, 2, 3].map((i) => (
                  <div
                    key={i}
                    className="h-10 animate-pulse rounded-lg bg-[#f7f5fa]"
                  />
                ))}
              </div>
            )}
          </div>
          <button
            onClick={() => navigate("/tasks")}
            className="mt-3 inline-flex items-center gap-2 text-[14px] font-semibold text-[#70618f] transition hover:text-[#066879]"
          >
            View all tasks <ArrowRight size={14} />
          </button>
        </div>

        <div className="of-card p-5 sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-[20px] font-bold tracking-[-.025em] text-[#172D35]">
                Recent activity
              </h2>
              <p className="mt-1.5 text-[15px] text-[#696576]">
                Latest updates in your workspace
              </p>
            </div>
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#f2eef9] text-[#0E8798]">
              <Activity size={19} />
            </span>
          </div>
          <div className="mt-4 divide-y divide-[#f0eef4]">
            {(data?.activities || []).slice(0, 5).map((activity) => (
              <div key={activity.id} className="flex gap-3 py-3.5">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#f2eef9] text-[#0E8798]">
                  <ArrowUpRight size={16} />
                </span>
                <div className="min-w-0">
                  <p className="text-[13px] font-medium leading-5 text-[#393348]">
                    {activity.description}
                  </p>
                  <p className="mt-1 text-[13px] text-[#706b7b]">
                    {activity.user_name || "OpsFlow"}{" "}
                    <span className="px-1 text-[#c3bfca]">·</span>{" "}
                    {activity.created_at
                      ? new Date(activity.created_at).toLocaleString()
                      : ""}
                  </p>
                </div>
              </div>
            ))}
            {!loading && !data?.activities?.length && (
              <EmptyList message="Activity will appear here as your team works." />
            )}
            {loading && (
              <div className="space-y-3 py-3">
                {[1, 2, 3].map((i) => (
                  <div
                    key={i}
                    className="h-10 animate-pulse rounded-lg bg-[#f7f5fa]"
                  />
                ))}
              </div>
            )}
          </div>
          <button
            onClick={() => navigate("/activity")}
            className="mt-3 inline-flex items-center gap-2 text-[14px] font-semibold text-[#70618f] transition hover:text-[#066879]"
          >
            View activity log <ArrowRight size={14} />
          </button>
        </div>
      </section>
    </div>
  );
}

function EmptyChart({ message }) {
  return (
    <div className="grid h-full place-items-center rounded-xl border border-dashed border-[#e8e4ef] bg-[#fcfbfd] px-5 text-center text-[12px] leading-5 text-[#898697]">
      {message}
    </div>
  );
}
function EmptyList({ message }) {
  return (
    <div className="py-8 text-center text-[14px] text-[#706b7b]">{message}</div>
  );
}
function StatusPill({ value }) {
  const styles =
    value === "Completed"
      ? "bg-[#edf7f2] text-[#438366]"
      : value === "In Progress"
        ? "bg-[#eff4fb] text-[#527ba5]"
        : "bg-[#f4f1f8] text-[#776b8d]";
  return (
    <span
      className={`shrink-0 rounded-lg px-2.5 py-1.5 text-[12px] font-semibold ${styles}`}
    >
      {value || "To Do"}
    </span>
  );
}
