import express, { Router } from 'express';
import { createReadStream } from 'node:fs';
import { mkdir, writeFile, unlink, rename } from 'node:fs/promises';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import db from '../config/db.js';
import { allow } from '../middleware/auth.js';
import { leaveRequestSchema } from '../validators/requests.js';
const r = Router();
const uploadDirectory = path.resolve(
  process.env.UPLOAD_DIR ||
    path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../private_uploads'),
);
const MAX_ATTACHMENT_SIZE = 10 * 1024 * 1024;
const attachmentTypes = {
  'application/pdf': {
    extension: '.pdf',
    signature: (b) => b.subarray(0, 5).toString() === '%PDF-',
  },
  'image/png': {
    extension: '.png',
    signature: (b) => b.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])),
  },
  'image/jpeg': {
    extension: '.jpg',
    signature: (b) => b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff,
  },
};
const tables = {
  customers: {
    table: 'customers',
    fields: [
      'name',
      'company_name',
      'email',
      'phone',
      'address',
      'customer_type',
      'status',
      'assigned_employee_id',
      'notes',
    ],
    roles: ['admin', 'manager'],
  },
  employees: {
    table: 'employees',
    fields: [
      'full_name',
      'employee_code',
      'email',
      'phone',
      'department_id',
      'position',
      'join_date',
      'employment_status',
      'user_id',
    ],
    roles: ['admin', 'manager'],
  },
  departments: {
    table: 'departments',
    fields: ['name', 'description', 'manager_id', 'status'],
    roles: ['admin'],
  },
  tasks: {
    table: 'tasks',
    fields: [
      'title',
      'description',
      'assigned_to',
      'department_id',
      'priority',
      'status',
      'start_date',
      'due_date',
    ],
    roles: ['admin', 'manager', 'team_leader'],
  },
  requests: {
    table: 'leave_requests',
    fields: ['type', 'start_date', 'end_date', 'reason'],
    roles: ['admin', 'manager', 'team_leader', 'employee'],
  },
};
const parseId = (req) => Number(req.params.id);
const validRecordId = (req) => Number.isSafeInteger(parseId(req)) && parseId(req) > 0;
const readRoles = {
  customers: ['admin', 'manager', 'test_viewer'],
  employees: ['admin', 'manager', 'team_leader', 'employee', 'test_viewer'],
  departments: ['admin', 'manager', 'test_viewer'],
  tasks: ['admin', 'manager', 'team_leader', 'employee', 'test_viewer'],
  requests: ['admin', 'manager', 'team_leader', 'employee', 'test_viewer'],
};
async function canAccess(key, id, user) {
  // Admins can access all active records, but deleted tasks stay unavailable.
  if (user.role === 'admin') {
    if (key === 'tasks') {
      const [rows] = await db.query(
        'SELECT id FROM tasks WHERE id=? AND COALESCE(is_deleted, 0)=0',
        [id],
      );
      return rows.length > 0;
    }
    return true;
  }
  // Test viewers are read-only, but their collection endpoints expose the full demo dataset.
  // Keep detail, comments, history and attachment reads consistent with that same visibility.
  if (user.role === 'test_viewer') {
    const table = tables[key]?.table;
    if (!table) return false;
    const activeFilter = ['tasks', 'customers'].includes(key)
      ? ' AND COALESCE(is_deleted, 0)=0'
      : '';
    const [rows] = await db.query(`SELECT id FROM ${table} WHERE id=?${activeFilter}`, [id]);
    return rows.length > 0;
  }
  const queries = {
    customers:
      user.role === 'employee'
        ? [
            'SELECT id FROM customers WHERE id=? AND COALESCE(is_deleted, 0)=0 AND assigned_employee_id=?',
            [id, user.employee_id || 0],
          ]
        : [
            'SELECT id FROM customers WHERE id=? AND COALESCE(is_deleted, 0)=0 AND assigned_employee_id IN (SELECT id FROM employees WHERE department_id=?)',
            [id, user.department_id || 0],
          ],
    employees: [
      'SELECT id FROM employees WHERE id=? AND department_id=?',
      [id, user.department_id || 0],
    ],
    departments: ['SELECT id FROM departments WHERE id=? AND id=?', [id, user.department_id || 0]],
    tasks:
      user.role === 'employee'
        ? [
            'SELECT id FROM tasks WHERE id=? AND assigned_to=? AND COALESCE(is_deleted, 0)=0',
            [id, user.employee_id || 0],
          ]
        : [
            'SELECT t.id FROM tasks t LEFT JOIN employees e ON e.id=t.assigned_to WHERE t.id=? AND COALESCE(t.department_id, e.department_id)=? AND COALESCE(t.is_deleted, 0)=0',
            [id, user.department_id || 0],
          ],
    requests:
      user.role === 'employee'
        ? ['SELECT id FROM leave_requests WHERE id=? AND user_id=?', [id, user.id]]
        : [
            'SELECT lr.id FROM leave_requests lr JOIN users u ON u.id=lr.user_id WHERE lr.id=? AND u.department_id=?',
            [id, user.department_id || 0],
          ],
  };
  const q = queries[key];
  if (!q) return false;
  const [rows] = await db.query(q[0], q[1]);
  return rows.length > 0;
}
r.get('/dashboard', async (req, res, next) => {
  try {
    const u = req.user;
    let where = '1=1',
      args = [];
    if (u.role !== 'admin' && u.role !== 'test_viewer') {
      where = 'department_id=?';
      args = [u.department_id || 0];
    }
    const [[emp]] = await db.query(
      `SELECT COUNT(*) total FROM employees WHERE ${u.role === 'employee' ? 'id=?' : where}`,
      u.role === 'employee' ? [u.employee_id || 0] : args,
    );
    const customerScope = ['admin', 'test_viewer'].includes(u.role)
      ? '1=1'
      : u.role === 'manager'
        ? 'assigned_employee_id IN (SELECT id FROM employees WHERE department_id=?)'
        : 'assigned_employee_id=?';
    const customerArgs = ['admin', 'test_viewer'].includes(u.role)
      ? []
      : [u.role === 'manager' ? u.department_id || 0 : u.employee_id || 0];
    const [[cust]] = await db.query(
      `SELECT COUNT(*) total FROM customers WHERE COALESCE(is_deleted, 0)=0 AND ${customerScope}`,
      customerArgs,
    );
    const [[task]] = await db.query(
      `SELECT COUNT(*) total, SUM(t.status='In Progress') progress, SUM(t.status='Completed') completed, SUM(t.status<>'Completed' AND t.due_date<CURDATE()) overdue FROM tasks t LEFT JOIN employees e ON e.id=t.assigned_to WHERE COALESCE(t.is_deleted, 0)=0 AND ${['admin', 'test_viewer'].includes(u.role) ? '1=1' : u.role === 'employee' ? 't.assigned_to=?' : 'COALESCE(t.department_id, e.department_id)=?'}`,
      ['admin', 'test_viewer'].includes(u.role)
        ? []
        : [u.role === 'employee' ? u.employee_id : u.department_id || 0],
    );
    const pendingSql = ['admin', 'test_viewer'].includes(u.role)
      ? "SELECT COUNT(*) total FROM leave_requests WHERE status='Pending'"
      : u.role === 'employee'
        ? "SELECT COUNT(*) total FROM leave_requests WHERE status='Pending' AND user_id=?"
        : "SELECT COUNT(*) total FROM leave_requests lr JOIN users u ON u.id=lr.user_id WHERE lr.status='Pending' AND u.department_id=?";
    const pendingArgs = ['admin', 'test_viewer'].includes(u.role)
      ? []
      : u.role === 'employee'
        ? [u.id]
        : [u.department_id || 0];
    const [[pending]] = await db.query(pendingSql, pendingArgs);
    const [upcoming] = await db.query(
      `SELECT t.id,t.title,t.status,t.due_date,e.full_name assignee_name FROM tasks t LEFT JOIN employees e ON e.id=t.assigned_to WHERE COALESCE(t.is_deleted, 0)=0 AND t.status<>'Completed' AND t.due_date>=CURDATE() AND ${['admin', 'test_viewer'].includes(u.role) ? '1=1' : u.role === 'employee' ? 't.assigned_to=?' : 'COALESCE(t.department_id, e.department_id)=?'} ORDER BY t.due_date LIMIT 5`,
      ['admin', 'test_viewer'].includes(u.role)
        ? []
        : [u.role === 'employee' ? u.employee_id : u.department_id || 0],
    );
    const [activities] = ['admin', 'test_viewer'].includes(u.role)
      ? await db.query(
          'SELECT a.id,a.description,a.action,a.created_at,u.name user_name FROM activities a LEFT JOIN users u ON u.id=a.user_id ORDER BY a.created_at DESC LIMIT 5',
        )
      : u.role === 'employee'
        ? await db.query(
            'SELECT a.id,a.description,a.action,a.created_at,u.name user_name FROM activities a LEFT JOIN users u ON u.id=a.user_id WHERE a.user_id=? ORDER BY a.created_at DESC LIMIT 5',
            [u.id],
          )
        : await db.query(
            'SELECT a.id,a.description,a.action,a.created_at,u.name user_name FROM activities a LEFT JOIN users u ON u.id=a.user_id WHERE u.department_id=? ORDER BY a.created_at DESC LIMIT 5',
            [u.department_id || 0],
          );
    res.json({
      success: true,
      data: {
        stats: {
          employees: emp.total,
          customers: cust.total,
          activeTasks: task.total - (task.completed || 0),
          myTasks: task.total,
          inProgress: task.progress || 0,
          completed: task.completed || 0,
          overdue: task.overdue || 0,
          pendingApprovals: pending.total,
        },
        upcoming,
        activities,
        weekly: [],
        distribution: [
          {
            name: 'To do',
            value: Math.max(0, task.total - (task.progress || 0) - (task.completed || 0)),
          },
          { name: 'In progress', value: task.progress || 0 },
          { name: 'Completed', value: task.completed || 0 },
        ],
      },
    });
  } catch (e) {
    next(e);
  }
});
for (const [key, c] of Object.entries(tables)) {
  const path = '/' + key;
  r.get(path, async (req, res, next) => {
    try {
      if (!readRoles[key].includes(req.user.role))
        return res.status(403).json({
          success: false,
          message: 'You do not have permission to view these records',
        });
      if (
        req.query.search !== undefined &&
        (typeof req.query.search !== 'string' || req.query.search.length > 100)
      ) {
        return res.status(400).json({
          success: false,
          message: 'Search must be a string of at most 100 characters.',
        });
      }
      const searchTerm = typeof req.query.search === 'string' ? req.query.search.trim() : '';
      let sql = `SELECT * FROM ${c.table}`,
        args = [];
      if (key === 'employees')
        sql =
          'SELECT e.*,d.name department_name FROM employees e LEFT JOIN departments d ON d.id=e.department_id';
      if (key === 'customers')
        sql =
          'SELECT c.*,e.full_name assigned_employee_name FROM customers c LEFT JOIN employees e ON e.id=c.assigned_employee_id WHERE COALESCE(c.is_deleted, 0)=0';
      if (key === 'tasks')
        sql =
          'SELECT t.*,e.full_name assignee_name FROM tasks t LEFT JOIN employees e ON e.id=t.assigned_to WHERE COALESCE(t.is_deleted, 0)=0';
      if (key === 'requests')
        sql =
          'SELECT lr.*,u.name requester_name FROM leave_requests lr LEFT JOIN users u ON u.id=lr.user_id LEFT JOIN employees requester ON requester.user_id=u.id';
      if (key === 'departments') {
        sql = `
          SELECT
            d.*,
            manager.full_name AS manager_name,
            (
              SELECT COUNT(*)
              FROM employees member
              WHERE member.department_id = d.id
            ) AS employee_count
          FROM departments d
          LEFT JOIN employees manager ON manager.id = d.manager_id
        `;
      }
      let scoped = false;
      if (req.user.role === 'employee' && key === 'tasks') {
        sql += ' AND t.assigned_to=?';
        args.push(req.user.employee_id || 0);
        scoped = true;
      } else if (req.user.role === 'employee' && key === 'requests') {
        sql += ' WHERE lr.user_id=?';
        args.push(req.user.id);
        scoped = true;
      } else if (req.user.role === 'employee' && key === 'employees') {
        sql += ' WHERE e.id=?';
        args.push(req.user.employee_id || 0);
        scoped = true;
      } else if (req.user.role === 'employee' && key === 'departments') {
        sql += ' WHERE d.id=?';
        args.push(req.user.department_id || 0);
        scoped = true;
      } else if (req.user.role === 'employee' && key === 'customers') {
        // The customers base query already filters soft-deleted rows.
        sql += ' AND c.assigned_employee_id=?';
        args.push(req.user.employee_id || 0);
        scoped = true;
      } else if (
        ['manager', 'team_leader'].includes(req.user.role) &&
        ['employees', 'tasks'].includes(key)
      ) {
        sql += `${key === 'tasks' ? ' AND COALESCE(t.department_id, e.department_id)' : ' WHERE e.department_id'}=?`;
        args.push(req.user.department_id || 0);
        scoped = true;
      } else if (['manager', 'team_leader'].includes(req.user.role) && key === 'requests') {
        sql += ' WHERE requester.department_id=?';
        args.push(req.user.department_id || 0);
        scoped = true;
      } else if (['manager', 'team_leader'].includes(req.user.role) && key === 'departments') {
        // Managers and team leaders may inspect only their own department.
        // Keep collection visibility aligned with the detail endpoint.
        sql += ' WHERE d.id=?';
        args.push(req.user.department_id || 0);
        scoped = true;
      } else if (req.user.role === 'manager' && key === 'customers') {
        // The customers base query already contains a WHERE clause for soft-deleted rows.
        // Append the manager's department scope with AND, never a second WHERE.
        sql += ' AND c.assigned_employee_id IN (SELECT id FROM employees WHERE department_id=?)';
        args.push(req.user.department_id || 0);
        scoped = true;
      }
      if (searchTerm) {
        sql +=
          (sql.toUpperCase().includes(' WHERE ') ? ' AND' : ' WHERE') +
          ` CAST(${key === 'employees' ? 'e.full_name' : key === 'tasks' ? 't.title' : key === 'customers' ? 'c.name' : key === 'departments' ? 'd.name' : key === 'requests' ? 'lr.type' : 'id'} AS CHAR) LIKE ?`;
        args.push(`%${searchTerm}%`);
      }
      // Keep active/high-priority work at the top and completed work at the bottom.
      // Priority ordering is applied only to the tasks module.
      if (key === 'tasks') {
        sql += ` ORDER BY
          CASE WHEN t.status = 'Completed' THEN 1 ELSE 0 END ASC,
          CASE t.priority
            WHEN 'High' THEN 1
            WHEN 'Urgent' THEN 1
            WHEN 'Medium' THEN 2
            WHEN 'Low' THEN 3
            ELSE 4
          END ASC,
          t.due_date IS NULL ASC,
          t.due_date ASC,
          t.id DESC LIMIT 100`;
      } else {
        sql += ` ORDER BY ${key === 'employees' ? 'e.id' : key === 'customers' ? 'c.id' : key === 'requests' ? 'lr.id' : key === 'departments' ? 'd.id' : 'id'} DESC LIMIT 100`;
      }
      const [rows] = await db.query(sql, args);

      res.json({ success: true, data: rows });
    } catch (e) {
      next(e);
    }
  });
  r.get(path + '/:id', async (req, res, next) => {
    try {
      if (!validRecordId(req)) {
        return res.status(400).json({ success: false, message: 'Invalid record ID.' });
      }
      // Enforce the same module-level read policy as the collection endpoint.
      // Record ownership checks alone must not grant access to a hidden module.
      if (!readRoles[key].includes(req.user.role)) {
        return res.status(403).json({
          success: false,
          message: 'You do not have permission to view these records',
        });
      }
      if (!(await canAccess(key, parseId(req), req.user)))
        return res.status(404).json({ success: false, message: 'Record not found' });
      const [rows] = await db.query(
        `SELECT * FROM ${c.table} WHERE id=?${['tasks', 'customers'].includes(key) ? ' AND COALESCE(is_deleted, 0)=0' : ''}`,
        [parseId(req)],
      );
      if (!rows[0]) return res.status(404).json({ success: false, message: 'Record not found' });
      res.json({ success: true, data: rows[0] });
    } catch (e) {
      next(e);
    }
  });
  r.post(path, allow(...c.roles), async (req, res, next) => {
    try {
      req.body =
        req.body && typeof req.body === 'object' && !Array.isArray(req.body) ? req.body : {};
      if (
        key === 'customers' &&
        Object.hasOwn(req.body || {}, 'assigned_employee_id') &&
        req.body.assigned_employee_id !== null &&
        req.body.assigned_employee_id !== ''
      ) {
        const assigneeId = Number(req.body.assigned_employee_id);
        if (!Number.isSafeInteger(assigneeId) || assigneeId < 1) {
          return res.status(400).json({ success: false, message: 'Invalid customer assignee.' });
        }
        const [assignees] = await db.query('SELECT id,department_id FROM employees WHERE id=?', [
          assigneeId,
        ]);
        if (!assignees[0]) {
          return res
            .status(400)
            .json({ success: false, message: 'Selected employee does not exist.' });
        }
        if (
          req.user.role === 'manager' &&
          Number(assignees[0].department_id) !== Number(req.user.department_id)
        ) {
          return res
            .status(403)
            .json({
              success: false,
              message: 'You can only assign customers within your department.',
            });
        }
        req.body.assigned_employee_id = assigneeId;
      }
      if (
        key === 'employees' &&
        req.body?.department_id !== undefined &&
        req.body.department_id !== null &&
        req.body.department_id !== ''
      ) {
        const [departments] = await db.query('SELECT id FROM departments WHERE id=?', [
          req.body.department_id,
        ]);
        if (!departments.length)
          return res.status(400).json({
            success: false,
            message: 'Selected department does not exist. Please choose a valid department.',
          });
        if (
          req.user.role === 'manager' &&
          Number(req.body.department_id) !== Number(req.user.department_id)
        )
          return res.status(403).json({
            success: false,
            message: 'You can only add employees to your department.',
          });
      }
      let fields = c.fields.filter((f) => req.body?.[f] !== undefined);
      // Managers may create employee records only inside their own department
      // and cannot attach an arbitrary existing login account to that record.
      if (key === 'employees' && req.user.role === 'manager') {
        fields = fields.filter((field) => field !== 'user_id');
        const departmentIndex = fields.indexOf('department_id');
        if (departmentIndex >= 0) {
          fields[departmentIndex] = 'department_id';
        } else {
          fields.push('department_id');
        }
      }
      let vals = fields.map((f) =>
        key === 'employees' && req.user.role === 'manager' && f === 'department_id'
          ? req.user.department_id
          : req.body[f],
      );
      if (key === 'customers' && req.user.role === 'manager') {
        let managerEmployeeId = req.user.employee_id || null;
        if (!managerEmployeeId) {
          const [linkedEmployees] = await db.query(
            'SELECT id FROM employees WHERE user_id=? LIMIT 1',
            [req.user.id],
          );
          managerEmployeeId = linkedEmployees[0]?.id || null;
        }
        if (!managerEmployeeId)
          return res.status(400).json({
            success: false,
            message: 'This manager account is not linked to an employee record.',
          });
        const [managerEmployee] = await db.query(
          'SELECT id, department_id FROM employees WHERE id=?',
          [managerEmployeeId],
        );
        if (
          !managerEmployee[0] ||
          Number(managerEmployee[0].department_id) !== Number(req.user.department_id)
        )
          return res.status(403).json({
            success: false,
            message: 'Your employee profile is not assigned to your department.',
          });
        const assignmentIndex = fields.indexOf('assigned_employee_id');
        if (assignmentIndex >= 0) {
          vals[assignmentIndex] = managerEmployeeId;
        } else {
          fields.push('assigned_employee_id');
          vals.push(managerEmployeeId);
        }
      }
      if (key === 'tasks') {
        let departmentId =
          req.user.role === 'admin'
            ? req.body.department_id || null
            : req.user.department_id || null;
        const rawAssignee = req.body.assigned_to;
        if (rawAssignee !== undefined && rawAssignee !== null && rawAssignee !== '') {
          const assigneeId = Number(rawAssignee);
          if (!Number.isSafeInteger(assigneeId) || assigneeId < 1) {
            return res.status(400).json({ success: false, message: 'Invalid task assignee.' });
          }
          const [assignees] = await db.query('SELECT id,department_id FROM employees WHERE id=?', [
            assigneeId,
          ]);
          if (!assignees[0])
            return res.status(400).json({
              success: false,
              message: 'Selected employee does not exist.',
            });
          if (
            req.user.role !== 'admin' &&
            Number(assignees[0].department_id) !== Number(req.user.department_id)
          )
            return res.status(403).json({
              success: false,
              message: 'You can only assign tasks within your department.',
            });
          // A task assigned to an employee/leader must inherit that person's
          // department so it appears in the correct team and dashboard views.
          departmentId = assignees[0].department_id;
        }
        if (req.user.role === 'admin' && departmentId !== null) {
          const departmentValue = Number(departmentId);
          if (!Number.isSafeInteger(departmentValue) || departmentValue < 1) {
            return res.status(400).json({ success: false, message: 'Invalid task department.' });
          }
          const [departments] = await db.query('SELECT id FROM departments WHERE id=?', [
            departmentValue,
          ]);
          if (!departments.length) {
            return res
              .status(400)
              .json({ success: false, message: 'Selected department does not exist.' });
          }
          departmentId = departmentValue;
        }
        if (Object.hasOwn(req.body || {}, 'assigned_to')) {
          req.body.assigned_to = req.body.assigned_to === '' ? null : req.body.assigned_to;
        }
        fields = fields.filter((f) => f !== 'department_id');
        vals = fields.map((f) => req.body[f]);
        fields.push('department_id', 'created_by');
        vals.push(departmentId, req.user.id);
      }
      if (key === 'requests') {
        const parsed = leaveRequestSchema.safeParse(req.body || {});
        if (!parsed.success) {
          return res.status(400).json({
            success: false,
            message: 'Provide a valid request type, date range and reason.',
          });
        }
        const { type, start_date, end_date, reason } = parsed.data;
        fields = ['user_id', 'type', 'start_date', 'end_date', 'reason'];
        vals = [req.user.id, type, start_date, end_date, reason || null];
      }
      if (!fields.length)
        return res.status(400).json({ success: false, message: 'No valid fields supplied' });
      const connection = await db.getConnection();
      let insertId;
      try {
        await connection.beginTransaction();
        const [result] = await connection.query(
          `INSERT INTO ${c.table} (${fields.join(',')}) VALUES (${fields.map(() => '?').join(',')})`,
          vals,
        );
        insertId = result.insertId;

        await connection.query(
          'INSERT INTO activities(user_id,action,entity_type,entity_id,description) VALUES(?,?,?,?,?)',
          [req.user.id, 'created', key, insertId, `${key} record created`],
        );

        if (key === 'requests') {
          const [reviewers] = await connection.query(
            "SELECT id FROM users WHERE role IN ('admin','manager','team_leader') AND department_id <=> ?",
            [req.user.department_id],
          );
          for (const reviewer of reviewers) {
            await connection.query(
              'INSERT INTO notifications(user_id,title,message) VALUES(?,?,?)',
              [
                reviewer.id,
                'New request submitted',
                `${req.user.name} submitted a ${req.body.type} request.`,
              ],
            );
          }
        }
        await connection.commit();
      } catch (error) {
        await connection.rollback();
        throw error;
      } finally {
        connection.release();
      }
      res.status(201).json({ success: true, data: { id: insertId } });
    } catch (e) {
      next(e);
    }
  });
  r.put(
    path + '/:id',
    allow(...(key === 'requests' ? ['admin', 'manager', 'team_leader'] : c.roles)),
    async (req, res, next) => {
      try {
        if (!validRecordId(req)) {
          return res.status(400).json({ success: false, message: 'Invalid record ID.' });
        }
        if (!(await canAccess(key, parseId(req), req.user)))
          return res.status(404).json({ success: false, message: 'Record not found' });
        let fields = c.fields.filter((f) => req.body?.[f] !== undefined);
        // Task status changes must use the dedicated endpoint so every change
        // is authorized under a row lock and written to task_history/activities.
        if (key === 'tasks') {
          fields = fields.filter((field) => field !== 'status');
        }
        // Only admins may change which login account is linked to an employee.
        if (key === 'employees' && req.user.role !== 'admin') {
          fields = fields.filter((field) => field !== 'user_id');
        }
        if (key === 'tasks' && req.user.role !== 'admin') {
          // Department ownership is server-controlled. Managers and team
          // leaders cannot move a task to another department by editing its ID.
          fields = fields.filter((f) => f !== 'department_id' && f !== 'created_by');
        }
        if (
          key === 'employees' &&
          fields.includes('department_id') &&
          req.body.department_id !== null &&
          req.body.department_id !== ''
        ) {
          const departmentId = Number(req.body.department_id);
          if (!Number.isSafeInteger(departmentId) || departmentId < 1) {
            return res
              .status(400)
              .json({ success: false, message: 'Invalid employee department.' });
          }
          const [departments] = await db.query('SELECT id FROM departments WHERE id=?', [
            departmentId,
          ]);
          if (!departments.length) {
            return res
              .status(400)
              .json({ success: false, message: 'Selected department does not exist.' });
          }
          req.body.department_id = departmentId;
        }
        if (
          key === 'employees' &&
          req.user.role === 'manager' &&
          fields.includes('department_id') &&
          Number(req.body.department_id) !== Number(req.user.department_id)
        )
          return res.status(403).json({
            success: false,
            message: 'You can only manage employees in your department.',
          });
        if (
          key === 'customers' &&
          Object.hasOwn(req.body || {}, 'assigned_employee_id') &&
          req.body.assigned_employee_id !== null &&
          req.body.assigned_employee_id !== ''
        ) {
          const assigneeId = Number(req.body.assigned_employee_id);
          if (!Number.isSafeInteger(assigneeId) || assigneeId < 1) {
            return res.status(400).json({ success: false, message: 'Invalid customer assignee.' });
          }
          const [assignees] = await db.query('SELECT id,department_id FROM employees WHERE id=?', [
            assigneeId,
          ]);
          if (!assignees[0]) {
            return res.status(400).json({
              success: false,
              message: 'Selected employee does not exist.',
            });
          }
          if (
            req.user.role === 'manager' &&
            Number(assignees[0].department_id) !== Number(req.user.department_id)
          ) {
            return res.status(403).json({
              success: false,
              message: 'You can only assign customers within your department.',
            });
          }
          req.body.assigned_employee_id = assigneeId;
        } else if (key === 'customers' && Object.hasOwn(req.body || {}, 'assigned_employee_id')) {
          req.body.assigned_employee_id = null;
        }
        if (
          key === 'tasks' &&
          Object.hasOwn(req.body || {}, 'assigned_to') &&
          req.body.assigned_to !== null &&
          req.body.assigned_to !== ''
        ) {
          const assigneeId = Number(req.body.assigned_to);
          if (!Number.isSafeInteger(assigneeId) || assigneeId < 1) {
            return res.status(400).json({ success: false, message: 'Invalid task assignee.' });
          }
          const [assignees] = await db.query('SELECT id,department_id FROM employees WHERE id=?', [
            assigneeId,
          ]);
          if (!assignees[0])
            return res.status(400).json({
              success: false,
              message: 'Selected employee does not exist.',
            });
          if (
            req.user.role !== 'admin' &&
            Number(assignees[0].department_id) !== Number(req.user.department_id)
          )
            return res.status(403).json({
              success: false,
              message: 'You can only assign tasks within your department.',
            });
          if (req.user.role === 'admin' || req.user.role === 'manager') {
            const departmentFieldIndex = fields.indexOf('department_id');
            if (departmentFieldIndex >= 0) {
              req.body.department_id = assignees[0].department_id;
            } else {
              fields.push('department_id');
              req.body.department_id = assignees[0].department_id;
            }
          }
        }
        if (
          key === 'tasks' &&
          Object.hasOwn(req.body || {}, 'assigned_to') &&
          (req.body.assigned_to === null || req.body.assigned_to === '')
        ) {
          req.body.assigned_to = null;
        }
        if (
          key === 'tasks' &&
          req.user.role === 'admin' &&
          fields.includes('department_id') &&
          req.body.department_id !== null &&
          req.body.department_id !== ''
        ) {
          const departmentId = Number(req.body.department_id);
          if (!Number.isSafeInteger(departmentId) || departmentId < 1) {
            return res.status(400).json({ success: false, message: 'Invalid task department.' });
          }
          const [departments] = await db.query('SELECT id FROM departments WHERE id=?', [
            departmentId,
          ]);
          if (!departments.length) {
            return res
              .status(400)
              .json({ success: false, message: 'Selected department does not exist.' });
          }
          req.body.department_id = departmentId;
        }
        if (key === 'requests') {
          const connection = await db.getConnection();
          try {
            await connection.beginTransaction();
            const [currentRows] = await connection.query(
              'SELECT type,start_date,end_date,reason,status FROM leave_requests WHERE id=? FOR UPDATE',
              [parseId(req)],
            );
            const current = currentRows[0];
            if (!current) {
              await connection.rollback();
              return res.status(404).json({ success: false, message: 'Request not found.' });
            }
            if (current.status !== 'Pending') {
              await connection.rollback();
              return res
                .status(409)
                .json({ success: false, message: 'Only pending requests can be edited.' });
            }
            const candidate = {
              type: req.body?.type ?? current.type,
              start_date:
                req.body?.start_date ??
                (current.start_date instanceof Date
                  ? current.start_date.toISOString().slice(0, 10)
                  : String(current.start_date).slice(0, 10)),
              end_date:
                req.body?.end_date ??
                (current.end_date instanceof Date
                  ? current.end_date.toISOString().slice(0, 10)
                  : String(current.end_date).slice(0, 10)),
              reason: Object.hasOwn(req.body || {}, 'reason') ? req.body.reason : current.reason,
            };
            const parsed = leaveRequestSchema.safeParse(candidate);
            if (!parsed.success) {
              await connection.rollback();
              return res
                .status(400)
                .json({
                  success: false,
                  message: 'Provide a valid request type, date range and reason.',
                });
            }
            await connection.query(
              "UPDATE leave_requests SET type=?,start_date=?,end_date=?,reason=? WHERE id=? AND status='Pending'",
              [
                parsed.data.type,
                parsed.data.start_date,
                parsed.data.end_date,
                parsed.data.reason || null,
                parseId(req),
              ],
            );
            await connection.query(
              'INSERT INTO activities(user_id,action,entity_type,entity_id,description) VALUES(?,?,?,?,?)',
              [req.user.id, 'updated', 'requests', parseId(req), 'Pending leave request updated'],
            );
            await connection.commit();
            return res.json({ success: true, message: 'Updated' });
          } catch (error) {
            await connection.rollback();
            throw error;
          } finally {
            connection.release();
          }
        }
        if (!fields.length)
          return res.status(400).json({ success: false, message: 'No valid fields supplied' });
        const [result] = await db.query(
          `UPDATE ${c.table} SET ${fields.map((f) => `${f}=?`).join(',')} WHERE id=?${['tasks', 'customers'].includes(key) ? ' AND COALESCE(is_deleted, 0)=0' : ''}`,
          [...fields.map((f) => req.body[f]), parseId(req)],
        );
        if (!result.affectedRows)
          return res.status(404).json({ success: false, message: 'Record not found' });
        res.json({ success: true, message: 'Updated' });
      } catch (e) {
        next(e);
      }
    },
  );
  r.delete(
    path + '/:id',
    allow(...(key === 'requests' ? ['admin', 'manager', 'team_leader'] : c.roles)),
    async (req, res, next) => {
      try {
        if (!validRecordId(req)) {
          return res.status(400).json({ success: false, message: 'Invalid record ID.' });
        }
        if (!(await canAccess(key, parseId(req), req.user)))
          return res.status(404).json({ success: false, message: 'Record not found' });
        const connection = await db.getConnection();
        try {
          await connection.beginTransaction();
          let result;
          if (key === 'requests') {
            const [pendingRows] = await connection.query(
              'SELECT id,status FROM leave_requests WHERE id=? FOR UPDATE',
              [parseId(req)],
            );
            if (!pendingRows[0]) {
              await connection.rollback();
              return res.status(404).json({ success: false, message: 'Request not found.' });
            }
            if (pendingRows[0].status !== 'Pending') {
              await connection.rollback();
              return res
                .status(409)
                .json({ success: false, message: 'Only pending requests can be deleted.' });
            }
            [result] = await connection.query(
              "DELETE FROM leave_requests WHERE id=? AND status='Pending'",
              [parseId(req)],
            );
          } else if (key === 'tasks' || key === 'customers') {
            [result] = await connection.query(
              `UPDATE ${c.table} SET is_deleted=1 WHERE id=? AND COALESCE(is_deleted, 0)=0`,
              [parseId(req)],
            );
          } else {
            [result] = await connection.query(`DELETE FROM ${c.table} WHERE id=?`, [parseId(req)]);
          }

          if (!result.affectedRows) {
            await connection.rollback();
            return res.status(404).json({
              success: false,
              message: 'Record not found',
            });
          }

          await connection.query(
            'INSERT INTO activities(user_id,action,entity_type,entity_id,description) VALUES(?,?,?,?,?)',
            [req.user.id, 'deleted', key, parseId(req), `${key} record deleted`],
          );
          await connection.commit();
        } catch (error) {
          await connection.rollback();
          throw error;
        } finally {
          connection.release();
        }
        res.json({ success: true, message: 'Deleted' });
      } catch (e) {
        next(e);
      }
    },
  );
}
r.patch(
  '/tasks/:id/status',
  allow('admin', 'manager', 'team_leader', 'employee'),
  async (req, res, next) => {
    let connection;
    try {
      if (!validRecordId(req)) {
        return res.status(400).json({ success: false, message: 'Invalid task ID.' });
      }
      if (!(await canAccess('tasks', parseId(req), req.user)))
        return res.status(404).json({ success: false, message: 'Task not found' });
      const { status } = req.body || {};
      if (!['To Do', 'In Progress', 'Completed'].includes(status))
        return res.status(400).json({ success: false, message: 'Invalid task status' });

      connection = await db.getConnection();
      await connection.beginTransaction();
      const [tasks] = await connection.query(
        `SELECT t.status,t.assigned_to,t.department_id,e.department_id AS assignee_department_id
       FROM tasks t
       LEFT JOIN employees e ON e.id=t.assigned_to
       WHERE t.id=? AND COALESCE(t.is_deleted, 0)=0
       FOR UPDATE`,
        [parseId(req)],
      );
      const task = tasks[0];
      if (!task) {
        await connection.rollback();
        return res.status(404).json({ success: false, message: 'Task not found' });
      }

      // Re-check authorization while the task row is locked. The earlier
      // canAccess() check alone could become stale if assignment changed meanwhile.
      const taskDepartmentId = task.department_id ?? task.assignee_department_id;
      const stillAuthorized =
        req.user.role === 'admin' ||
        (req.user.role === 'employee'
          ? Number(task.assigned_to) === Number(req.user.employee_id || 0)
          : Number(taskDepartmentId || 0) === Number(req.user.department_id || 0));
      if (!stillAuthorized) {
        await connection.rollback();
        return res.status(404).json({ success: false, message: 'Task not found' });
      }

      const oldStatus = task.status;
      if (oldStatus === status) {
        await connection.commit();
        return res.json({ success: true, message: 'Task status unchanged' });
      }

      await connection.query('UPDATE tasks SET status=? WHERE id=? AND COALESCE(is_deleted, 0)=0', [
        status,
        parseId(req),
      ]);
      await connection.query(
        'INSERT INTO task_history(task_id,user_id,field_name,old_value,new_value) VALUES(?,?,?,?,?)',
        [parseId(req), req.user.id, 'status', oldStatus, status],
      );
      await connection.query(
        'INSERT INTO activities(user_id,action,entity_type,entity_id,description) VALUES(?,?,?,?,?)',
        [
          req.user.id,
          'updated',
          'tasks',
          parseId(req),
          `Task status changed from ${oldStatus} to ${status}`,
        ],
      );
      await connection.commit();
      return res.json({ success: true, message: 'Task status updated' });
    } catch (e) {
      if (connection) {
        try {
          await connection.rollback();
        } catch (rollbackError) {
          console.error('Task status rollback failed', {
            code: rollbackError.code || 'ROLLBACK_FAILED',
          });
        }
      }
      return next(e);
    } finally {
      connection?.release();
    }
  },
);
r.get('/reports/tasks', allow('admin', 'manager'), async (req, res, next) => {
  try {
    // Return every supported status, even when its count is zero. This keeps
    // the report stable and prevents categories from disappearing from UI.
    const statusBuckets = `
      SELECT 'To Do' AS status, 1 AS sort_order
      UNION ALL SELECT 'In Progress', 2
      UNION ALL SELECT 'Completed', 3
    `;
    const query = `
      SELECT statuses.status, COUNT(tasks.id) AS total
      FROM (${statusBuckets}) AS statuses
      LEFT JOIN tasks
        ON tasks.status = statuses.status
        AND COALESCE(tasks.is_deleted, 0) = 0
        ${req.user.role === 'admin' ? '' : 'AND tasks.department_id = ?'}
      GROUP BY statuses.status, statuses.sort_order
      ORDER BY statuses.sort_order
    `;
    const [rows] = await db.query(
      query,
      req.user.role === 'admin' ? [] : [req.user.department_id || 0],
    );
    res.json({ success: true, data: rows });
  } catch (e) {
    next(e);
  }
});
r.get('/activities', allow('admin', 'manager'), async (req, res, next) => {
  try {
    const [rows] =
      req.user.role === 'admin'
        ? await db.query(
            'SELECT a.*,u.name user_name FROM activities a LEFT JOIN users u ON u.id=a.user_id ORDER BY a.created_at DESC LIMIT 100',
          )
        : await db.query(
            'SELECT a.*,u.name user_name FROM activities a LEFT JOIN users u ON u.id=a.user_id WHERE u.department_id=? ORDER BY a.created_at DESC LIMIT 100',
            [req.user.department_id || 0],
          );
    res.json({ success: true, data: rows });
  } catch (e) {
    next(e);
  }
});
r.get('/notifications', async (req, res, next) => {
  try {
    const [rows] = await db.query(
      'SELECT * FROM notifications WHERE user_id=? ORDER BY created_at DESC LIMIT 100',
      [req.user.id],
    );
    res.json({ success: true, data: rows });
  } catch (e) {
    next(e);
  }
});
r.patch('/notifications/:id/read', async (req, res, next) => {
  try {
    if (!validRecordId(req)) {
      return res.status(400).json({ success: false, message: 'Invalid notification ID.' });
    }
    await db.query('UPDATE notifications SET is_read=1 WHERE id=? AND user_id=?', [
      parseId(req),
      req.user.id,
    ]);
    res.json({ success: true });
  } catch (e) {
    next(e);
  }
});
r.patch('/notifications/read-all', async (req, res, next) => {
  try {
    await db.query('UPDATE notifications SET is_read=1 WHERE user_id=?', [req.user.id]);
    res.json({ success: true });
  } catch (e) {
    next(e);
  }
});
r.patch(
  '/requests/:id/approve',
  allow('admin', 'manager', 'team_leader'),
  async (req, res, next) => {
    try {
      if (!validRecordId(req)) {
        return res.status(400).json({ success: false, message: 'Invalid request ID.' });
      }
      const rawComment = req.body?.comment;
      if (
        rawComment !== undefined &&
        rawComment !== null &&
        (typeof rawComment !== 'string' || rawComment.trim().length > 2000)
      ) {
        return res.status(400).json({
          success: false,
          message: 'Approval comment must be a string of at most 2000 characters.',
        });
      }
      const comment = typeof rawComment === 'string' ? rawComment.trim() : '';
      const conn = await db.getConnection();
      try {
        await conn.beginTransaction();
        const [rows] = await conn.query(
          "SELECT * FROM leave_requests WHERE id=? AND status='Pending' FOR UPDATE",
          [parseId(req)],
        );
        if (!rows[0])
          throw Object.assign(new Error('Pending request not found'), {
            status: 404,
          });
        if (Number(rows[0].user_id) === Number(req.user.id))
          throw Object.assign(new Error('You cannot approve your own request'), { status: 403 });
        if (req.user.role !== 'admin') {
          const [[owner]] = await conn.query('SELECT department_id FROM users WHERE id=?', [
            rows[0].user_id,
          ]);
          if (!owner || Number(owner.department_id) !== Number(req.user.department_id))
            throw Object.assign(new Error('Request is outside your department scope'), {
              status: 403,
            });
        }
        await conn.query(
          "UPDATE leave_requests SET status='Approved',reviewer_id=?,reviewer_comment=? WHERE id=?",
          [req.user.id, comment || null, parseId(req)],
        );
        await conn.query(
          'INSERT INTO approval_history(request_id,reviewer_id,decision,comment) VALUES(?,?,?,?)',
          [parseId(req), req.user.id, 'Approved', comment || null],
        );
        await conn.query('INSERT INTO notifications(user_id,title,message) VALUES(?,?,?)', [
          rows[0].user_id,
          'Request approved',
          'Your request has been approved.',
        ]);
        await conn.query(
          'INSERT INTO activities(user_id,action,entity_type,entity_id,description) VALUES(?,?,?,?,?)',
          [req.user.id, 'approved', 'requests', parseId(req), 'Leave request approved'],
        );
        await conn.commit();
        res.json({ success: true });
      } catch (e) {
        await conn.rollback();
        throw e;
      } finally {
        conn.release();
      }
    } catch (e) {
      next(e);
    }
  },
);
r.patch(
  '/requests/:id/reject',
  allow('admin', 'manager', 'team_leader'),
  async (req, res, next) => {
    let connection;
    try {
      if (!validRecordId(req)) {
        return res.status(400).json({ success: false, message: 'Invalid request ID.' });
      }
      const reason = typeof req.body?.reason === 'string' ? req.body.reason.trim() : '';
      if (!reason || reason.length > 2000) {
        return res.status(400).json({
          success: false,
          message: 'A rejection reason between 1 and 2000 characters is required',
        });
      }

      connection = await db.getConnection();
      await connection.beginTransaction();

      const [requestRows] = await connection.query(
        "SELECT * FROM leave_requests WHERE id=? AND status='Pending' FOR UPDATE",
        [parseId(req)],
      );
      if (!requestRows[0]) {
        await connection.rollback();
        return res.status(404).json({ success: false, message: 'Pending request not found' });
      }

      const request = requestRows[0];
      if (Number(request.user_id) === Number(req.user.id)) {
        await connection.rollback();
        return res
          .status(403)
          .json({ success: false, message: 'You cannot reject your own request' });
      }

      if (req.user.role !== 'admin') {
        const [[owner]] = await connection.query('SELECT department_id FROM users WHERE id=?', [
          request.user_id,
        ]);
        if (!owner || Number(owner.department_id) !== Number(req.user.department_id)) {
          await connection.rollback();
          return res
            .status(403)
            .json({ success: false, message: 'Request is outside your department scope' });
        }
      }

      const [update] = await connection.query(
        "UPDATE leave_requests SET status='Rejected',reviewer_id=?,reviewer_comment=? WHERE id=? AND status='Pending'",
        [req.user.id, reason, parseId(req)],
      );
      if (!update.affectedRows) {
        await connection.rollback();
        return res
          .status(409)
          .json({ success: false, message: 'Request has already been processed' });
      }

      await connection.query(
        'INSERT INTO approval_history(request_id,reviewer_id,decision,comment) VALUES(?,?,?,?)',
        [parseId(req), req.user.id, 'Rejected', reason],
      );
      await connection.query('INSERT INTO notifications(user_id,title,message) VALUES(?,?,?)', [
        request.user_id,
        'Request rejected',
        `Your request was rejected: ${reason}`,
      ]);
      await connection.query(
        'INSERT INTO activities(user_id,action,entity_type,entity_id,description) VALUES(?,?,?,?,?)',
        [req.user.id, 'rejected', 'requests', parseId(req), 'Leave request rejected'],
      );

      await connection.commit();
      return res.json({ success: true, message: 'Request rejected' });
    } catch (error) {
      if (connection) await connection.rollback();
      return next(error);
    } finally {
      connection?.release();
    }
  },
);

const allowedSettingKeys = new Set([
  'company_name',
  'company_email',
  'company_phone',
  'company_address',
  'company_website',
  'language',
  'timezone',
  'currency',
  'date_format',
  'notify_task_assigned',
  'notify_task_overdue',
  'notify_request_updates',
  'notify_system_updates',
  'password_min_length',
  'require_uppercase',
  'require_number',
  'session_timeout',
  'default_task_view',
  'items_per_page',
]);

r.get('/settings', allow('admin'), async (req, res, next) => {
  try {
    const [rows] = await db.query(
      'SELECT setting_key, setting_value FROM company_settings ORDER BY setting_key',
    );
    const data = Object.fromEntries(
      rows.map(({ setting_key, setting_value }) => [setting_key, setting_value]),
    );
    res.json({ success: true, data });
  } catch (e) {
    next(e);
  }
});

r.put('/settings', allow('admin'), async (req, res, next) => {
  try {
    const input =
      req.body && typeof req.body === 'object' && !Array.isArray(req.body) ? req.body : {};
    const entries = Object.entries(input).filter(([key]) => allowedSettingKeys.has(key));
    if (!entries.length) {
      return res.status(400).json({ success: false, message: 'No valid settings were provided.' });
    }

    const booleanKeys = new Set([
      'notify_task_assigned',
      'notify_task_overdue',
      'notify_request_updates',
      'notify_system_updates',
      'require_uppercase',
      'require_number',
    ]);
    const numericRules = {
      password_min_length: [8, 64],
      session_timeout: [15, 480],
      items_per_page: [10, 100],
    };
    const normalized = [];
    for (const [key, rawValue] of entries) {
      if (rawValue === null || rawValue === undefined || typeof rawValue === 'object') {
        return res.status(400).json({ success: false, message: `Invalid value for ${key}.` });
      }
      let value = String(rawValue).trim();
      if (value.length > 2000) {
        return res.status(400).json({ success: false, message: `${key} is too long.` });
      }
      if (booleanKeys.has(key)) {
        if (!['0', '1', 'true', 'false'].includes(value.toLowerCase())) {
          return res.status(400).json({ success: false, message: `Invalid value for ${key}.` });
        }
        value = ['1', 'true'].includes(value.toLowerCase()) ? '1' : '0';
      }
      if (numericRules[key]) {
        const number = Number(value);
        const [min, max] = numericRules[key];
        if (!Number.isInteger(number) || number < min || number > max) {
          return res
            .status(400)
            .json({ success: false, message: `${key} must be between ${min} and ${max}.` });
        }
        value = String(number);
      }
      normalized.push([key, value]);
    }

    const connection = await db.getConnection();
    try {
      await connection.beginTransaction();
      for (const [key, value] of normalized) {
        await connection.query(
          'INSERT INTO company_settings (setting_key, setting_value) VALUES (?, ?) ON DUPLICATE KEY UPDATE setting_value=VALUES(setting_value)',
          [key, value],
        );
      }
      await connection.commit();
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }

    res.json({ success: true, message: 'Settings saved successfully.' });
  } catch (e) {
    next(e);
  }
});
r.get('/users', allow('admin'), async (req, res, next) => {
  try {
    const [rows] = await db.query(
      'SELECT id,name,email,role,department_id,is_active,created_at FROM users ORDER BY id',
    );
    res.json({ success: true, data: rows });
  } catch (e) {
    next(e);
  }
});

const validTaskId = (req) => Number.isSafeInteger(parseId(req)) && parseId(req) > 0;

r.get(
  '/tasks/:id/comments',
  allow('admin', 'manager', 'team_leader', 'employee', 'test_viewer'),
  async (req, res, next) => {
    try {
      if (!validTaskId(req)) {
        return res.status(400).json({ success: false, message: 'Invalid task ID.' });
      }
      if (!(await canAccess('tasks', parseId(req), req.user))) {
        return res.status(404).json({ success: false, message: 'Task not found.' });
      }
      const [rows] = await db.query(
        `SELECT c.id,c.task_id,c.user_id,c.comment,c.created_at,u.name AS user_name
       FROM task_comments c
       JOIN users u ON u.id=c.user_id
       WHERE c.task_id=?
       ORDER BY c.created_at ASC,c.id ASC
       LIMIT 200`,
        [parseId(req)],
      );
      return res.json({ success: true, data: rows });
    } catch (error) {
      return next(error);
    }
  },
);

r.post(
  '/tasks/:id/comments',
  allow('admin', 'manager', 'team_leader', 'employee'),
  async (req, res, next) => {
    try {
      if (!validTaskId(req)) {
        return res.status(400).json({ success: false, message: 'Invalid task ID.' });
      }
      if (!(await canAccess('tasks', parseId(req), req.user))) {
        return res.status(404).json({ success: false, message: 'Task not found.' });
      }
      const comment = typeof req.body?.comment === 'string' ? req.body.comment.trim() : '';
      if (!comment || comment.length > 5000) {
        return res.status(400).json({
          success: false,
          message: 'Comment must contain between 1 and 5000 characters.',
        });
      }
      const [result] = await db.query(
        'INSERT INTO task_comments(task_id,user_id,comment) VALUES(?,?,?)',
        [parseId(req), req.user.id, comment],
      );
      const [rows] = await db.query(
        `SELECT c.id,c.task_id,c.user_id,c.comment,c.created_at,u.name AS user_name
       FROM task_comments c
       JOIN users u ON u.id=c.user_id
       WHERE c.id=? LIMIT 1`,
        [result.insertId],
      );
      return res.status(201).json({ success: true, data: rows[0] });
    } catch (error) {
      return next(error);
    }
  },
);

r.get(
  '/tasks/:id/history',
  allow('admin', 'manager', 'team_leader', 'employee', 'test_viewer'),
  async (req, res, next) => {
    try {
      if (!validTaskId(req)) {
        return res.status(400).json({ success: false, message: 'Invalid task ID.' });
      }
      if (!(await canAccess('tasks', parseId(req), req.user))) {
        return res.status(404).json({ success: false, message: 'Task not found.' });
      }
      const [rows] = await db.query(
        `SELECT h.id,h.task_id,h.user_id,h.field_name,h.old_value,h.new_value,h.created_at,u.name AS user_name
       FROM task_history h
       JOIN users u ON u.id=h.user_id
       WHERE h.task_id=?
       ORDER BY h.created_at DESC,h.id DESC
       LIMIT 200`,
        [parseId(req)],
      );
      return res.json({ success: true, data: rows });
    } catch (error) {
      return next(error);
    }
  },
);

r.post(
  '/tasks/:id/attachments',
  allow('admin', 'manager', 'team_leader', 'employee'),
  express.raw({ type: Object.keys(attachmentTypes), limit: '10mb' }),
  async (req, res, next) => {
    let storedPath;
    try {
      if (!validTaskId(req)) {
        return res.status(400).json({ success: false, message: 'Invalid task ID.' });
      }
      if (!(await canAccess('tasks', parseId(req), req.user))) {
        return res.status(404).json({ success: false, message: 'Task not found.' });
      }
      const mimeType = String(req.headers['content-type'] || '')
        .split(';')[0]
        .trim()
        .toLowerCase();
      const type = attachmentTypes[mimeType];
      const fileBuffer = req.body;
      if (
        !type ||
        !Buffer.isBuffer(fileBuffer) ||
        fileBuffer.length === 0 ||
        fileBuffer.length > MAX_ATTACHMENT_SIZE
      ) {
        return res.status(400).json({
          success: false,
          message: 'Upload a non-empty PDF, PNG or JPEG file up to 10 MB as the raw request body.',
        });
      }
      if (!type.signature(fileBuffer)) {
        return res
          .status(400)
          .json({ success: false, message: 'File content does not match its declared type.' });
      }

      await mkdir(uploadDirectory, { recursive: true });
      const storedName = randomUUID() + type.extension;
      storedPath = path.join(uploadDirectory, storedName);
      await writeFile(storedPath, fileBuffer, { flag: 'wx', mode: 0o600 });

      const suppliedName =
        String(req.headers['x-file-name'] || 'attachment')
          .replace(/[\\/\r\n\0]/g, '_')
          .trim()
          .slice(0, 180) || 'attachment';
      const [result] = await db.query(
        'INSERT INTO task_attachments(task_id,user_id,file_name,file_path,mime_type,file_size) VALUES(?,?,?,?,?,?)',
        [parseId(req), req.user.id, suppliedName, storedName, mimeType, fileBuffer.length],
      );
      return res.status(201).json({
        success: true,
        data: {
          id: result.insertId,
          task_id: parseId(req),
          file_name: suppliedName,
          mime_type: mimeType,
          file_size: fileBuffer.length,
        },
      });
    } catch (error) {
      if (storedPath) {
        try {
          await unlink(storedPath);
        } catch {}
      }
      return next(error);
    }
  },
);

r.get(
  '/tasks/:id/attachments',
  allow('admin', 'manager', 'team_leader', 'employee', 'test_viewer'),
  async (req, res, next) => {
    try {
      if (!validTaskId(req))
        return res.status(400).json({ success: false, message: 'Invalid task ID.' });
      if (!(await canAccess('tasks', parseId(req), req.user))) {
        return res.status(404).json({ success: false, message: 'Task not found.' });
      }
      const [rows] = await db.query(
        'SELECT id,task_id,user_id,file_name,mime_type,file_size,created_at FROM task_attachments WHERE task_id=? ORDER BY created_at DESC,id DESC LIMIT 100',
        [parseId(req)],
      );
      return res.json({ success: true, data: rows });
    } catch (error) {
      return next(error);
    }
  },
);

r.get(
  '/tasks/:id/attachments/:attachmentId',
  allow('admin', 'manager', 'team_leader', 'employee', 'test_viewer'),
  async (req, res, next) => {
    try {
      const taskId = parseId(req);
      const attachmentId = Number(req.params.attachmentId);
      if (
        !Number.isSafeInteger(taskId) ||
        taskId < 1 ||
        !Number.isSafeInteger(attachmentId) ||
        attachmentId < 1
      ) {
        return res.status(400).json({ success: false, message: 'Invalid attachment ID.' });
      }
      if (!(await canAccess('tasks', taskId, req.user))) {
        return res.status(404).json({ success: false, message: 'Task not found.' });
      }
      const [rows] = await db.query(
        'SELECT file_name,file_path,mime_type FROM task_attachments WHERE id=? AND task_id=? LIMIT 1',
        [attachmentId, taskId],
      );
      if (!rows[0])
        return res.status(404).json({ success: false, message: 'Attachment not found.' });
      const filePath = path.join(uploadDirectory, path.basename(rows[0].file_path));
      res.setHeader('Content-Type', rows[0].mime_type || 'application/octet-stream');
      res.setHeader('Content-Disposition', 'attachment; filename="attachment"');
      res.setHeader('X-Content-Type-Options', 'nosniff');
      const stream = createReadStream(filePath);
      stream.on('error', (error) => {
        if (!res.headersSent) next(error);
        else res.destroy(error);
      });
      return stream.pipe(res);
    } catch (error) {
      return next(error);
    }
  },
);

r.delete(
  '/tasks/:id/attachments/:attachmentId',
  allow('admin', 'manager', 'team_leader', 'employee'),
  async (req, res, next) => {
    let connection;
    let quarantinedPath;
    let originalPath;
    try {
      const taskId = parseId(req);
      const attachmentId = Number(req.params.attachmentId);
      if (
        !Number.isSafeInteger(taskId) ||
        taskId < 1 ||
        !Number.isSafeInteger(attachmentId) ||
        attachmentId < 1
      ) {
        return res.status(400).json({ success: false, message: 'Invalid attachment ID.' });
      }
      if (!(await canAccess('tasks', taskId, req.user))) {
        return res.status(404).json({ success: false, message: 'Task not found.' });
      }

      connection = await db.getConnection();
      await connection.beginTransaction();
      const [rows] = await connection.query(
        'SELECT file_path,user_id FROM task_attachments WHERE id=? AND task_id=? FOR UPDATE',
        [attachmentId, taskId],
      );
      if (!rows[0]) {
        await connection.rollback();
        return res.status(404).json({ success: false, message: 'Attachment not found.' });
      }

      // Employees may remove only files they uploaded. Department managers and
      // team leaders can moderate files only on tasks they can already access.
      if (req.user.role === 'employee' && Number(rows[0].user_id) !== Number(req.user.id)) {
        await connection.rollback();
        return res.status(403).json({
          success: false,
          message: 'You can only delete attachments that you uploaded.',
        });
      }

      // Move the file out of the served upload namespace before deleting its
      // metadata. A rollback restores the original name; a failed final unlink
      // leaves an isolated quarantine file rather than a broken DB reference.
      originalPath = path.join(uploadDirectory, path.basename(rows[0].file_path));
      quarantinedPath = path.join(uploadDirectory, `${randomUUID()}.deleting`);
      try {
        await rename(originalPath, quarantinedPath);
      } catch (error) {
        if (error.code !== 'ENOENT') throw error;
        quarantinedPath = null;
      }

      const [result] = await connection.query(
        'DELETE FROM task_attachments WHERE id=? AND task_id=?',
        [attachmentId, taskId],
      );
      if (!result.affectedRows) {
        await connection.rollback();
        if (quarantinedPath) {
          await rename(quarantinedPath, originalPath).catch(() => {});
          quarantinedPath = null;
        }
        return res.status(404).json({ success: false, message: 'Attachment not found.' });
      }

      await connection.commit();
      if (quarantinedPath) {
        try {
          await unlink(quarantinedPath);
        } catch (error) {
          // The attachment is no longer downloadable through the API. Keep the
          // quarantine file isolated for later operational cleanup.
          console.error('Attachment quarantine cleanup failed', {
            code: error.code || 'CLEANUP_FAILED',
          });
        }
      }
      return res.json({ success: true, message: 'Attachment deleted.' });
    } catch (error) {
      if (connection) {
        try {
          await connection.rollback();
        } catch (rollbackError) {
          console.error('Attachment delete rollback failed', {
            code: rollbackError.code || 'ROLLBACK_FAILED',
          });
        }
      }
      if (quarantinedPath && originalPath) {
        try {
          await rename(quarantinedPath, originalPath);
        } catch (restoreError) {
          if (restoreError.code !== 'ENOENT') {
            console.error('Attachment restore failed', {
              code: restoreError.code || 'RESTORE_FAILED',
            });
          }
        }
      }
      return next(error);
    } finally {
      connection?.release();
    }
  },
);

export default r;
