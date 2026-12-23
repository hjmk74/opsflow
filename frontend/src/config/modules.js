// Centralized metadata for the reusable workspace module page.
export const moduleConfig = {
  customers: {
    title: "Customers",
    subtitle: "Build stronger relationships and keep every account organized.",
    endpoint: "/customers",
    columns: [
      ["name", "Customer"],
      ["company_name", "Company"],
      ["email", "Email"],
      ["status", "Status"],
    ],
  },
  employees: {
    title: "Employees",
    subtitle: "Your people, their roles, and the teams they make stronger.",
    endpoint: "/employees",
    columns: [
      ["full_name", "Employee"],
      ["email", "Email"],
      ["department_name", "Department"],
      ["position", "Position"],
    ],
  },
  departments: {
    title: "Departments",
    subtitle: "Organize teams and understand how your company is structured.",
    endpoint: "/departments",
    columns: [
      ["name", "Department"],
      ["description", "Description"],
      ["manager_name", "Manager"],
      ["employee_count", "Team size"],
    ],
  },
  tasks: {
    title: "Tasks & Operations",
    subtitle:
      "Keep priorities clear, ownership visible, and deadlines on track.",
    endpoint: "/tasks",
    columns: [
      ["title", "Task"],
      ["assignee_name", "Assignee"],
      ["priority", "Priority"],
      ["status", "Status"],
      ["due_date", "Due date"],
    ],
  },
  requests: {
    title: "Requests & Approvals",
    subtitle: "A clear, accountable process for team requests.",
    endpoint: "/requests",
    columns: [
      ["type", "Request"],
      ["requester_name", "Requested by"],
      ["start_date", "From"],
      ["status", "Status"],
    ],
  },
  reports: {
    title: "Reports & Analytics",
    subtitle: "Operational performance and activity from your live workspace.",
    endpoint: "/reports/tasks",
    columns: [
      ["status", "Status"],
      ["total", "Tasks"],
    ],
  },
  activity: {
    title: "Activity Logs",
    subtitle: "A transparent history of important workspace changes.",
    endpoint: "/activities",
    columns: [
      ["user_name", "User"],
      ["action", "Action"],
      ["description", "Details"],
      ["created_at", "When"],
    ],
  },
  notifications: {
    title: "Notifications",
    subtitle: "Updates and reminders that help you stay in the loop.",
    endpoint: "/notifications",
    columns: [
      ["title", "Notification"],
      ["message", "Message"],
      ["is_read", "Read"],
      ["created_at", "Received"],
    ],
  },
  users: {
    title: "Users & Permissions",
    subtitle: "Manage access to your OpsFlow workspace.",
    endpoint: "/users",
    columns: [
      ["name", "User"],
      ["email", "Email"],
      ["role", "Role"],
      ["department_name", "Department"],
    ],
  },
};

export const moduleFields = {
  customers: [
    ["name", "Customer name"],
    ["company_name", "Company"],
    ["email", "Email"],
    ["phone", "Phone"],
    ["status", "Status"],
  ],
  employees: [
    ["full_name", "Full name"],
    ["employee_code", "Employee ID"],
    ["email", "Email"],
    ["phone", "Phone"],
    ["department_id", "Department"],
    ["position", "Position"],
  ],
  departments: [
    ["name", "Department name"],
    ["description", "Description"],
    ["status", "Status"],
  ],
  tasks: [
    ["title", "Task title"],
    ["description", "Description"],
    ["assigned_to", "Assign to employee"],
    ["priority", "Priority"],
    ["status", "Status"],
    ["due_date", "Due date"],
  ],
  requests: [
    ["type", "Request type"],
    ["start_date", "Start date"],
    ["end_date", "End date"],
    ["reason", "Reason"],
  ],
};
export const editableModules = ["customers", "employees", "departments", "tasks"];
export const createRoles = {
  customers: ["admin", "manager"],
  employees: ["admin", "manager"],
  departments: ["admin"],
  tasks: ["admin", "manager", "team_leader"],
  requests: ["admin", "manager", "team_leader", "employee"],
};
export const editRoles = {
  customers: ["admin", "manager"],
  employees: ["admin", "manager"],
  departments: ["admin"],
  tasks: ["admin", "manager", "team_leader"],
};
const dateFields = ["created_at", "due_date", "start_date", "end_date"];

export function getLocalDateString() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function displayValue(key, value) {
  if (value === null || value === undefined || value === "") return "—";
  if (key === "is_read") return value ? "Read" : "Unread";
  if (dateFields.includes(key)) return new Date(value).toLocaleDateString();
  return String(value);
}
export function badgeTone(value) {
  if (["Active", "Completed", "Approved", "Read", "Customer"].includes(value))
    return "bg-[#edf6f1] text-[#438366]";
  if (["Pending", "In Progress", "Prospect", "Lead", "Medium"].includes(value))
    return "bg-[#f1edfa] text-[#7050a8]";
  if (
    ["Rejected", "Inactive", "Urgent", "High", "Overdue", "Unread"].includes(
      value,
    )
  )
    return "bg-[#fbefef] text-[#ad626b]";
  return "bg-[#f3f2f6] text-[#777282]";
}

