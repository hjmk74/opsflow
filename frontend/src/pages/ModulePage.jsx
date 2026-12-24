import { useEffect, useState } from "react";
import { Plus, Search, RefreshCw, Trash2, Edit3, X, Inbox, LockKeyhole } from "lucide-react";
import api from "../services/api";
import Toast from "../components/Toast";
import { useAuth } from "../context/AuthContext";

import {
  moduleConfig as config,
  moduleFields as fields,
  editableModules,
  createRoles,
  editRoles,
  getLocalDateString,
  displayValue,
  badgeTone,
} from "../config/modules";

export default function ModulePage({ module }) {
  const page = config[module];
  const { user } = useAuth();
  const [rows, setRows] = useState([]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [updatingTaskId, setUpdatingTaskId] = useState(null);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({});
  const [departments, setDepartments] = useState([]);
  const [employees, setEmployees] = useState([]);
  const isTestViewer = user?.role === "test_viewer";
  const [showReadOnlyNotice, setShowReadOnlyNotice] = useState(false);
  const canCreate =
    !isTestViewer &&
    Boolean(fields[module]) &&
    (createRoles[module] || []).includes(user?.role);
  const canEdit =
    !isTestViewer &&
    editableModules.includes(module) &&
    (editRoles[module] || []).includes(user?.role);
  // Employees may update the status of their own assigned tasks, but cannot
  // edit task details or delete tasks. The API independently enforces ownership.
  const canUpdateTaskStatus = module === "tasks" && ["admin", "manager", "team_leader", "employee"].includes(user?.role);
  const showActions = canEdit || canUpdateTaskStatus;

  async function load(searchTerm = query) {
    // Only send a string to the API. This prevents React click events
    // from being converted to "[object Object]" in the search parameter.
    const safeSearch =
      typeof searchTerm === "string" ? searchTerm.trim() : query.trim();

    setLoading(true);
    try {
      // Do not send a search parameter when the search box is empty.
      // This makes Refresh fetch the complete list allowed for the current user.
      const params = { limit: 50 };
      if (safeSearch) params.search = safeSearch;

      const { data } = await api.get(page.endpoint, { params });
      const payload = data.data;
      const records = Array.isArray(payload)
        ? payload
        : payload?.items || payload?.rows || [];
      const priorityRank = { High: 1, Urgent: 1, Medium: 2, Low: 3 };
      setRows(
        module === "tasks"
          ? [...records].sort((a, b) => {
              const completedOrder =
                Number(a.status === "Completed") -
                Number(b.status === "Completed");
              if (completedOrder) return completedOrder;
              const priorityOrder =
                (priorityRank[a.priority] || 4) -
                (priorityRank[b.priority] || 4);
              if (priorityOrder) return priorityOrder;
              const dateA = a.due_date
                ? new Date(a.due_date).getTime()
                : Number.MAX_SAFE_INTEGER;
              const dateB = b.due_date
                ? new Date(b.due_date).getTime()
                : Number.MAX_SAFE_INTEGER;
              return dateA - dateB;
            })
          : records,
      );
    } catch (error) {
      setToast({
        type: "error",
        message:
          error.response?.data?.message ||
          "Could not load records. Check permissions and API connection.",
      });
    } finally {
      setLoading(false);
    }
  }

  async function handleRefresh() {
    if (loading) return;
    setQuery("");
    await load("");
  }

  useEffect(() => {
    load();
    if (module === "employees" && ["admin", "manager"].includes(user?.role)) {
      api
        .get("/departments")
        .then(({ data }) => {
          setDepartments(Array.isArray(data.data) ? data.data : []);
        })
        .catch(() => setDepartments([]));
    }
    if (
      module === "tasks" &&
      ["admin", "manager", "team_leader"].includes(user?.role)
    ) {
      api
        .get("/employees")
        .then(({ data }) =>
          setEmployees(Array.isArray(data.data) ? data.data : []),
        )
        .catch(() => setEmployees([]));
    }
    /* Load when the selected module changes. */
  }, [module, user?.role]);

  function openNew() {
    setEditing(null);
    setForm(
      module === "tasks"
        ? {
            priority: "Medium",
            status: "To Do",
            due_date: getLocalDateString(),
          }
        : module === "customers"
          ? { status: "Lead" }
          : module === "departments"
            ? { status: "Active" }
            : {},
    );
    setShowForm(true);
  }
  function openEdit(row) {
    setEditing(row);
    setForm(
      Object.fromEntries(
        (fields[module] || [])
          .filter(([key]) => !(module === "tasks" && key === "status"))
          .map(([key]) => [key, row[key] ?? ""]),
      ),
    );
    setShowForm(true);
  }
  async function save(event) {
    event.preventDefault();

    try {
      const payload = { ...form };

      if (module === "employees" && payload.department_id !== undefined) {
        payload.department_id =
          payload.department_id === "" ? null : Number(payload.department_id);
      }

      if (module === "tasks") {
        if (payload.due_date && payload.due_date < getLocalDateString() && (!editing || payload.due_date !== String(editing.due_date).slice(0, 10))) {
          setToast({
            type: "error",
            message: "Due date cannot be earlier than today.",
          });
          return;
        }

        payload.assigned_to = payload.assigned_to
          ? Number(payload.assigned_to)
          : null;
      }

      if (editing) {
        await api.put(`${page.endpoint}/${editing.id}`, payload);
      } else {
        await api.post(page.endpoint, payload);
      }

      setShowForm(false);
      const recordName =
        {
          customers: "Customer",
          employees: "Employee",
          departments: "Department",
          tasks: "Task",
          requests: "Request",
        }[module] || "Record";
      setToast({
        type: "success",
        message: `${recordName} ${editing ? "updated" : "created"} successfully.`,
      });

      await load();
    } catch (error) {
      console.error("SAVE ERROR:", error);
      console.error("SERVER RESPONSE:", error.response?.data);

      setToast({
        type: "error",
        message:
          error.response?.data?.message ||
          error.message ||
          `Could not save ${module === "tasks" ? "task" : "record"}. Please try again.`,
      });
    }
  }

  async function updateTaskStatus(row, status) {
    if (!row?.id || updatingTaskId !== null || row.status === status) return;

    setUpdatingTaskId(row.id);
    try {
      await api.patch(`/tasks/${row.id}/status`, { status });
      await load();
      setToast({
        type: "success",
        message:
          status === "Completed"
            ? "Task marked as completed."
            : "Task status updated successfully.",
      });
    } catch (error) {
      console.error("TASK STATUS ERROR:", error);
      setToast({
        type: "error",
        message:
          error.response?.data?.message || "Could not update this task status.",
      });
      await load();
    } finally {
      setUpdatingTaskId(null);
    }
  }

  async function remove() {
    if (!deleteTarget || deleting) return;

    setDeleting(true);

    try {
      await api.delete(`${page.endpoint}/${deleteTarget.id}`);

      setDeleteTarget(null);
      setToast({
        type: "success",
        message: "Record deleted successfully.",
      });

      await load();
    } catch (error) {
      console.error("DELETE ERROR:", error);

      setToast({
        type: "error",
        message:
          error.response?.data?.message || "Could not delete this record.",
      });
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div>
      <Toast toast={toast} onClose={() => setToast(null)} />

      {isTestViewer && (
        <div className="mb-5 rounded-xl border border-violet-200 bg-violet-50 px-4 py-3 text-[13px] text-violet-900">
          You are viewing OpsFlow with a read-only test account. Changes are
          disabled.
        </div>
      )}

      <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
        <div>
          <p className="text-[12px] font-bold uppercase tracking-[.13em] text-[#71628f]">
            Workspace <span className="px-1 text-[#c5bfd0]">/</span>{" "}
            {page.title}
          </p>
          <h1 className="of-module-title mt-2 font-display text-[34px] font-bold tracking-[-.04em] text-[#172D35] sm:text-[36px]">
            {page.title}
          </h1>
          <p className="mt-2 max-w-2xl text-[16px] leading-7 text-[#647780]">
            {page.subtitle}
          </p>
        </div>
        {canCreate && (
          <button
            onClick={openNew}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 self-start rounded-xl bg-[#0E8798] px-4 text-[14px] font-semibold text-white shadow-[0_5px_14px_rgba(120,105,159,.16)] transition hover:bg-[#066879] focus-visible:outline-[#08798A] sm:self-auto"
          >
            <Plus size={17} /> Add{" "}
            {module === "tasks"
              ? "Task"
              : module === "customers"
                ? "Customer"
                : module === "employees"
                  ? "Employee"
                  : module === "departments"
                    ? "Department"
                    : "Request"}
          </button>
        )}
      </div>
      <section className="mt-7 overflow-hidden rounded-[18px] border border-[#DFE8EA] bg-white shadow-[0_8px_28px_rgba(37,20,71,.045)]">
        <div className="flex flex-col gap-3 border-b border-[#f0eef4] p-4 sm:flex-row sm:items-center sm:p-5">
          <form
            onSubmit={(event) => {
              event.preventDefault();
              load(query);
            }}
            className="flex min-h-[44px] flex-1 items-center gap-2.5 rounded-xl border border-[#e9e6ef] bg-[#fcfbfd] px-3.5 transition focus-within:border-[#bba9df] focus-within:ring-4 focus-within:ring-[#f3effa]"
          >
            <Search size={17} className="shrink-0 text-[#9692a2]" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={`Search ${page.title.toLowerCase()}...`}
              className="w-full bg-transparent text-[15px] text-[#393448] outline-none placeholder:text-[#a19dab]"
            />
            {query && (
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  load("");
                }}
                className="rounded-md p-1 text-[#9692a2] hover:bg-[#f0edf5]"
                aria-label="Clear search"
              >
                <X size={14} />
              </button>
            )}
          </form>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => load(query)}
              disabled={loading}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-[#e9e6ef] px-4 text-[13px] font-semibold text-[#514b60] transition hover:border-[#d6cbe8] hover:bg-[#faf8fd] disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Search size={15} /> Search
            </button>
            <button
              type="button"
              onClick={handleRefresh}
              disabled={loading}
              title="Clear search and refresh all records"
              aria-label="Clear search and refresh all records"
              className="grid h-[44px] w-[44px] shrink-0 place-items-center rounded-xl border border-[#e9e6ef] text-[#777282] transition hover:border-[#d6cbe8] hover:bg-[#faf8fd] disabled:cursor-not-allowed disabled:opacity-60"
            >
              <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[700px] text-left">
            <thead>
              <tr className="border-b border-[#efedf3] bg-[#fdfcfe] text-[12px] font-bold uppercase tracking-[.07em] text-[#625e6e]">
                {page.columns.map(([key, label]) => (
                  <th key={key} className="px-5 py-5">
                    {label}
                  </th>
                ))}
                {showActions && (
                  <th className="px-5 py-4 text-right">
                    {canUpdateTaskStatus ? "Update status" : "Actions"}
                  </th>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#f2f0f5]">
              {loading ? (
                <tr>
                  <td
                    colSpan={page.columns.length + (showActions ? 1 : 0)}
                    className="px-5 py-12 text-center"
                  >
                    <span className="mx-auto block h-5 w-5 animate-spin rounded-full border-2 border-[#e4def0] border-t-[#0E8798]" />
                    <span className="mt-3 block text-[14px] text-[#6c6878]">
                      Loading workspace records...
                    </span>
                  </td>
                </tr>
              ) : rows.length ? (
                rows.map((row) => (
                  <tr
                    key={row.id}
                    onClick={() => {
                      if (isTestViewer && module === "tasks")
                        setShowReadOnlyNotice(true);
                    }}
                    className="transition-colors hover:bg-[#fcfbfe]"
                  >
                    {page.columns.map(([key]) => (
                      <td
                        key={key}
                        className="max-w-[280px] px-5 py-[19px] text-[15px] text-[#454052]"
                      >
                        {key === "full_name" ||
                        (key === "name" && module === "customers") ? (
                          <div className="flex min-w-0 items-center gap-3">
                            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#eee8f8] text-[11px] font-bold text-[#6040a0]">
                              {String(row[key] || "?")
                                .split(" ")
                                .slice(0, 2)
                                .map((part) => part[0])
                                .join("")
                                .toUpperCase()}
                            </span>
                            <span className="truncate font-semibold text-[#302a40]">
                              {displayValue(key, row[key])}
                            </span>
                          </div>
                        ) : ["status", "priority", "is_read"].includes(key) ? (
                          <span
                            className={`inline-flex rounded-lg px-2.5 py-1.5 text-[12px] font-semibold ${badgeTone(displayValue(key, row[key]))}`}
                          >
                            {displayValue(key, row[key])}
                          </span>
                        ) : (
                          <span className="block max-w-[260px] truncate">
                            {displayValue(key, row[key])}
                          </span>
                        )}
                      </td>
                    ))}
                    {showActions && (
                      <td className="px-5 py-3">
                        <div className="flex flex-wrap items-center justify-end gap-1.5">
                          {canUpdateTaskStatus && (
                            <select
                              aria-label={`Update status for ${row.title}`}
                              value={row.status || "To Do"}
                              disabled={updatingTaskId !== null}
                              onChange={(event) =>
                                updateTaskStatus(row, event.target.value)
                              }
                              className="min-h-10 min-w-[145px] rounded-lg border border-[#e5e0ed] bg-white px-3 text-[13px] font-semibold text-[#514b60] outline-none transition focus:border-[#0E8798] focus:ring-4 focus:ring-[#e8f5f6] disabled:cursor-wait disabled:opacity-60"
                            >
                              <option value="To Do">To Do</option>
                              <option value="In Progress">In Progress</option>
                              <option value="Completed">Completed</option>
                            </select>
                          )}
                          {canEdit && (
                            <>
                              <button
                                title="Edit"
                                onClick={() => openEdit(row)}
                                className="grid h-9 w-9 place-items-center rounded-lg text-[#898596] transition hover:bg-[#f2eef9] hover:text-[#08798A]"
                              >
                                <Edit3 size={16} />
                              </button>
                              <button
                                title="Delete"
                                onClick={() => setDeleteTarget(row)}
                                className="grid h-9 w-9 place-items-center rounded-lg text-[#9893a1] transition hover:bg-[#fff1f2] hover:text-[#b85e6b]"
                              >
                                <Trash2 size={16} />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    )}
                  </tr>
                ))
              ) : (
                <tr>
                  <td
                    colSpan={page.columns.length + (showActions ? 1 : 0)}
                    className="px-5 py-12 text-center"
                  >
                    <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-[#f4f0fa] text-[#8064b7]">
                      <Inbox size={21} />
                    </span>
                    <p className="mt-4 text-[16px] font-semibold text-[#393448]">
                      No records found
                    </p>
                    <p className="mt-1 text-[14px] text-[#6c6878]">
                      {query
                        ? "Try a different search term."
                        : "Records will appear here when they are added to your workspace."}
                    </p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="flex flex-col gap-1 border-t border-[#f0eef4] px-5 py-4 text-[13px] text-[#6c6878] sm:flex-row sm:items-center sm:justify-between">
          <span>{rows.length} records shown</span>
          <span className="font-medium">
            Live data <span className="px-1 text-[#c6c1ce]">·</span> OpsFlow API
          </span>
        </div>
      </section>
      {showForm && (
        <div
          className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-[#1c1230]/45 p-4 backdrop-blur-[3px]"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setShowForm(false);
          }}
        >
          <form
            onSubmit={save}
            className="my-6 max-h-[90vh] w-full max-w-[600px] overflow-y-auto rounded-[20px] border border-[#DFE8EA] bg-white p-5 shadow-[0_24px_70px_rgba(22,12,39,.22)] sm:p-7"
          >
            <div className="mb-6 flex items-start justify-between gap-3">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[.13em] text-[#08798A]">
                  {editing ? "Update record" : "Create record"}
                </p>
                <h2 className="mt-1.5 font-display text-[21px] font-bold tracking-[-.03em] text-[#172D35]">
                  {editing ? "Edit" : "Add"}{" "}
                  {page.title
                    .replace(" & Operations", "")
                    .replace(" & Approvals", "")
                    .replace(/s$/, "")}
                </h2>
                <p className="mt-1 text-[14px] text-[#6c6878]">
                  Enter the details below to{" "}
                  {editing ? "update this record" : "add it to your workspace"}.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="grid h-9 w-9 shrink-0 place-items-center rounded-xl text-[#898596] transition hover:bg-[#f3f1f6] hover:text-[#514b60]"
                aria-label="Close form"
              >
                <X size={18} />
              </button>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              {(fields[module] || []).filter(([key]) => !(module === "tasks" && editing && key === "status")).map(([key, label]) => (
                <label
                  key={key}
                  className={`block text-[14px] font-semibold text-[#514b60] ${key === "description" || key === "reason" ? "sm:col-span-2" : ""}`}
                >
                  {label}
                  {key === "description" || key === "reason" ? (
                    <textarea
                      required={key === "reason"}
                      value={form[key] || ""}
                      onChange={(event) =>
                        setForm({ ...form, [key]: event.target.value })
                      }
                      rows={3}
                      className="mt-2 w-full rounded-xl border border-[#e9e6ef] bg-[#fcfbfd] p-3 text-[14px] font-normal text-[#393448] outline-none transition focus:border-[#bba9df] focus:ring-4 focus:ring-[#f3effa]"
                    />
                  ) : key === "department_id" ? (
                    <select
                      value={form.department_id || ""}
                      onChange={(event) =>
                        setForm({ ...form, department_id: event.target.value })
                      }
                      className="mt-2 h-11 w-full rounded-xl border border-[#e1e7eb] bg-white px-3 text-[14px] font-normal text-[#263942] shadow-sm outline-none transition hover:border-[#b9cbd0] focus:border-[#0E8798] focus:ring-4 focus:ring-[#e8f5f6]"
                    >
                      <option value="">Select department (optional)</option>
                      {departments.map((department) => (
                        <option key={department.id} value={department.id}>
                          {department.name}
                        </option>
                      ))}
                    </select>
                  ) : key === "assigned_to" ? (
                    <select
                      value={form.assigned_to || ""}
                      onChange={(event) =>
                        setForm({ ...form, assigned_to: event.target.value })
                      }
                      className="mt-2 h-11 w-full rounded-xl border border-[#e1e7eb] bg-white px-3 text-[14px] font-normal text-[#263942] shadow-sm outline-none transition hover:border-[#b9cbd0] focus:border-[#0E8798] focus:ring-4 focus:ring-[#e8f5f6]"
                    >
                      <option value="">Select employee</option>
                      {employees.map((employee) => (
                        <option key={employee.id} value={employee.id}>
                          {employee.full_name} ·{" "}
                          {employee.department_name || "No department"}
                        </option>
                      ))}
                    </select>
                  ) : key === "priority" && module === "tasks" ? (
                    <select
                      required
                      value={form.priority || "Medium"}
                      onChange={(event) =>
                        setForm({ ...form, priority: event.target.value })
                      }
                      className="mt-2 h-11 w-full rounded-xl border border-[#e1e7eb] bg-white px-3 text-[14px] font-normal text-[#263942] shadow-sm outline-none transition hover:border-[#b9cbd0] focus:border-[#0E8798] focus:ring-4 focus:ring-[#e8f5f6]"
                    >
                      <option value="Low">Low</option>
                      <option value="Medium">Medium</option>
                      <option value="High">High</option>
                      <option value="Urgent">Urgent</option>
                    </select>
                  ) : key === "status" ? (
                    <select
                      required
                      value={
                        form.status ||
                        (module === "tasks"
                          ? "To Do"
                          : module === "departments"
                            ? "Active"
                            : "Lead")
                      }
                      onChange={(event) =>
                        setForm({ ...form, status: event.target.value })
                      }
                      className="mt-2 h-11 w-full rounded-xl border border-[#e1e7eb] bg-white px-3 text-[14px] font-normal text-[#263942] shadow-sm outline-none transition hover:border-[#b9cbd0] focus:border-[#0E8798] focus:ring-4 focus:ring-[#e8f5f6]"
                    >
                      {module === "tasks" ? (
                        <>
                          <option value="To Do">To Do</option>
                          <option value="In Progress">In Progress</option>
                          <option value="Completed">Completed</option>
                        </>
                      ) : module === "customers" ? (
                        <>
                          <option value="Lead">Lead</option>
                          <option value="Prospect">Prospect</option>
                          <option value="Active">Active</option>
                          <option value="Inactive">Inactive</option>
                        </>
                      ) : (
                        <>
                          <option value="Active">Active</option>
                          <option value="Inactive">Inactive</option>
                        </>
                      )}
                    </select>
                  ) : (
                    <input
                      required={[
                        "name",
                        "full_name",
                        "employee_code",
                        "email",
                        "title",
                        "type",
                        "start_date",
                        "end_date",
                        "due_date",
                      ].includes(key)}
                      type={
                        key.includes("date")
                          ? "date"
                          : key === "email"
                            ? "email"
                            : "text"
                      }
                      min={
                        key === "due_date" && module === "tasks"
                          ? getLocalDateString()
                          : undefined
                      }
                      value={form[key] || ""}
                      onChange={(event) =>
                        setForm({ ...form, [key]: event.target.value })
                      }
                      className="mt-2 h-11 w-full rounded-xl border border-[#e1e7eb] bg-white px-3 text-[14px] font-normal text-[#263942] shadow-sm outline-none transition hover:border-[#b9cbd0] focus:border-[#0E8798] focus:ring-4 focus:ring-[#e8f5f6]"
                    />
                  )}
                </label>
              ))}
            </div>
            <div className="mt-7 flex flex-col-reverse gap-2 border-t border-[#f0eef4] pt-5 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="min-h-[42px] rounded-xl border border-[#e9e6ef] px-4 text-[13px] font-semibold text-[#625d70] transition hover:bg-[#faf9fc]"
              >
                Cancel
              </button>
              <button className="min-h-[42px] rounded-xl bg-[#0E8798] px-5 text-[14px] font-semibold text-white transition hover:bg-[#066879]">
                {editing ? "Save changes" : "Create record"}
              </button>
            </div>
          </form>
        </div>
      )}
      {showReadOnlyNotice && (
        <div
          className="fixed inset-0 z-[70] grid place-items-center bg-[#1c1230]/50 p-4 backdrop-blur-[3px]"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget)
              setShowReadOnlyNotice(false);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="readonly-title"
            className="w-full max-w-[430px] rounded-[22px] border border-[#DFE8EA] bg-white p-6 shadow-2xl"
          >
            <div className="grid h-12 w-12 place-items-center rounded-2xl bg-violet-50 text-[#8066B2]">
              <LockKeyhole size={22} />
            </div>
            <h2
              id="readonly-title"
              className="mt-4 text-xl font-bold text-[#172D35]"
            >
              Read-only test account
            </h2>
            <p className="mt-2 text-sm leading-6 text-[#647780]">
              This is a test account, so you can explore OpsFlow but cannot
              interact with task details or make changes. To get an account with
              full permissions, contact the workspace owner:
            </p>
            <a
              className="mt-4 block text-sm font-semibold text-[#7052A0]"
              href="mailto:hudajasim74mk@gmail.com"
            >
              hudajasim74mk@gmail.com
            </a>
            <a
              className="mt-2 block text-sm font-semibold text-[#7052A0]"
              href="https://www.linkedin.com/in/huda-jasim-5b399a3a7/"
              target="_blank"
              rel="noreferrer"
            >
              LinkedIn profile
            </a>
            <button
              type="button"
              onClick={() => setShowReadOnlyNotice(false)}
              className="mt-6 min-h-11 w-full rounded-xl bg-[#8066B2] px-4 text-sm font-semibold text-white"
            >
              Got it
            </button>
          </div>
        </div>
      )}
      {deleteTarget && (
        <div
          className="fixed inset-0 z-[60] grid place-items-center bg-[#1c1230]/45 p-4 backdrop-blur-[3px]"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !deleting) {
              setDeleteTarget(null);
            }
          }}
        >
          <div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="delete-dialog-title"
            aria-describedby="delete-dialog-description"
            className="w-full max-w-[420px] rounded-[20px] border border-[#DFE8EA] bg-white p-6 shadow-[0_24px_70px_rgba(22,12,39,.22)]"
          >
            <h2
              id="delete-dialog-title"
              className="mt-5 text-xl font-bold text-[#172D35]"
            >
              Are you sure?
            </h2>

            <p
              id="delete-dialog-description"
              className="mt-2 text-sm leading-6 text-[#647780]"
            >
              Are you sure you want to delete this record? This action cannot be
              undone.
            </p>

            <div className="mt-7 flex justify-end gap-3">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setDeleteTarget(null)}
                className="min-h-[42px] rounded-xl border border-[#e9e6ef] px-5 text-sm font-semibold text-[#625d70] transition hover:bg-[#faf9fc] disabled:cursor-not-allowed disabled:opacity-60"
              >
                Cancel
              </button>

              <button
                type="button"
                disabled={deleting}
                onClick={remove}
                className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl bg-[#ff2424] px-5 text-sm font-semibold text-white transition hover:bg-[#ff0000] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {deleting ? "Deleting..." : "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
