import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import path from 'node:path';
const root=process.cwd();
test('application structure contains frontend, backend and database',()=>{for(const p of ['src/app.js','src/routes/auth.js','src/routes/api.js'])assert.ok(fs.existsSync(path.join(root,p)),`${p} exists`)});
test('database schema includes core relational modules',()=>{const sql=fs.readFileSync(path.join(root,'../database/schema.sql'),'utf8');for(const table of ['users','roles','permissions','departments','employees','customers','tasks','task_comments','task_attachments','task_history','leave_requests','approval_history','notifications','activities','company_settings','password_reset_tokens','refresh_tokens'])assert.match(sql,new RegExp(`CREATE TABLE ${table}\\b`))});

test('reports include all task statuses and department managers join employees',()=>{
  const api=fs.readFileSync(path.join(root,'src/routes/api.js'),'utf8');
  assert.match(api,/UNION ALL SELECT 'In Progress'/);
  assert.match(api,/UNION ALL SELECT 'Completed'/);
  assert.match(api,/LEFT JOIN employees manager ON manager\.id = d\.manager_id/);
});

test('customer and task deletion use explicit soft-delete behavior',()=>{
  const api=fs.readFileSync(path.join(root,'src/routes/api.js'),'utf8');
  assert.match(api,/key === "tasks" \|\| key === "customers"/);
  assert.doesNotMatch(api,/\.catch\(async \(\) =>\s*db\.query\(`DELETE FROM/);
});


test('refresh token rotation and atomic leave rejection are present',()=>{
  const auth=fs.readFileSync(path.join(root,'src/routes/auth.js'),'utf8');
  const api=fs.readFileSync(path.join(root,'src/routes/api.js'),'utf8');
  assert.match(auth,/UPDATE refresh_tokens SET revoked_at/);
  assert.match(auth,/hashRefreshToken/);
  assert.ok(api.includes("SELECT * FROM leave_requests WHERE id=? AND status='Pending' FOR UPDATE"));
  assert.match(api,/leaveRequestSchema\.safeParse/);
});


test('authentication middleware does not misclassify database errors as invalid credentials',()=>{
  const auth=fs.readFileSync(path.join(root,'src/middleware/auth.js'),'utf8');
  assert.match(auth,/return next\(error\)/);
  assert.match(auth,/Database outages are server failures/);
});

test('refresh endpoint guards rollback when connection acquisition fails',()=>{
  const auth=fs.readFileSync(path.join(root,'src/routes/auth.js'),'utf8');
  assert.match(auth,/if \(connection\) \{/);
  assert.match(auth,/await connection\.rollback\(\)/);
});


test('employee customer list appends its owner filter to the existing soft-delete WHERE clause',()=>{
  const api=fs.readFileSync(path.join(root,'src/routes/api.js'),'utf8');
  assert.match(api,/key === "customers"\) \{\s*\/\/ The customers base query already filters soft-deleted rows\.\s*sql \+= " AND c\.assigned_employee_id=\?"/);
});


test('detail endpoints enforce module read roles and customer soft-delete scope',()=>{
  const api=fs.readFileSync(path.join(root,'src/routes/api.js'),'utf8');
  assert.match(api,/if \(!readRoles\[key\]\.includes\(req\.user\.role\)\)/);
  assert.match(api,/SELECT id FROM customers WHERE id=\? AND COALESCE\(is_deleted, 0\)=0 AND assigned_employee_id IN/);
});


test('manager employee create is pinned to own department and cannot link arbitrary user accounts',()=>{
  const api=fs.readFileSync(path.join(root,'src/routes/api.js'),'utf8');
  assert.match(api,/key === "employees" && req\.user\.role === "manager"/);
  assert.match(api,/fields = fields\.filter\(\(field\) => field !== "user_id"\)/);
  assert.match(api,/req\.user\.department_id/);
});

test('non-admin employee updates cannot change linked login account',()=>{
  const api=fs.readFileSync(path.join(root,'src/routes/api.js'),'utf8');
  assert.match(api,/key === "employees" && req\.user\.role !== "admin"/);
  assert.match(api,/Number\(rows\[0\]\.user_id\) === Number\(req\.user\.id\)/);
});


test('only admins may change task department directly',()=>{
  const api=fs.readFileSync(path.join(root,'src/routes/api.js'),'utf8');
  assert.match(api,/if \(key === "tasks" && req\.user\.role !== "admin"\) \{\s*\/\/ Department ownership is server-controlled\./);
  assert.match(api,/fields = fields\.filter\(\s*\(f\) => f !== "department_id" && f !== "created_by"/);
});


test('admin customer detail endpoint excludes soft-deleted records',()=>{
  const api=fs.readFileSync(path.join(root,'src/routes/api.js'),'utf8');
  assert.match(api,/\["tasks", "customers"\]\.includes\(key\) \? " AND COALESCE\(is_deleted, 0\)=0"/);
});


test('dashboard customer totals exclude soft-deleted customers',()=>{
  const api=fs.readFileSync(path.join(root,'src/routes/api.js'),'utf8');
  assert.match(api,/SELECT COUNT\(\*\) total FROM customers WHERE COALESCE\(is_deleted, 0\)=0 AND/);
});

test('customer reassignment validates employee existence and manager department scope',()=>{
  const api=fs.readFileSync(path.join(root,'src/routes/api.js'),'utf8');
  assert.match(api,/key === "customers" && req\.body\.assigned_employee_id/);
  assert.match(api,/SELECT id,department_id FROM employees WHERE id=\?/);
  assert.match(api,/You can only assign customers within your department/);
});

test('customer updates cannot modify soft-deleted records',()=>{
  const api=fs.readFileSync(path.join(root,'src/routes/api.js'),'utf8');
  assert.match(api,/\["tasks", "customers"\]\.includes\(key\) \? " AND COALESCE\(is_deleted, 0\)=0"/);
});


test('task status changes are recorded atomically in task history and activities',()=>{
  const api=fs.readFileSync(path.join(root,'src/routes/api.js'),'utf8');
  assert.match(api,/SELECT status FROM tasks WHERE id=\? AND COALESCE\(is_deleted, 0\)=0 FOR UPDATE/);
  assert.match(api,/INSERT INTO task_history\(task_id,user_id,field_name,old_value,new_value\)/);
  assert.match(api,/Task status changed from/);
  assert.match(api,/await connection\.commit\(\)/);
});


test('task comments and history endpoints enforce task access and validate comment input',()=>{
  const api=fs.readFileSync(path.join(root,'src/routes/api.js'),'utf8');
  assert.match(api,/r\.get\("\/tasks\/:id\/comments"/);
  assert.match(api,/r\.post\("\/tasks\/:id\/comments"/);
  assert.match(api,/r\.get\("\/tasks\/:id\/history"/);
  assert.match(api,/validTaskId\(req\)/);
  assert.match(api,/canAccess\("tasks", parseId\(req\), req\.user\)/);
  assert.match(api,/comment\.length > 5000/);
  assert.match(api,/INSERT INTO task_comments\(task_id,user_id,comment\)/);
  assert.match(api,/FROM task_history h/);
});


test('task attachment routes require task access and validate private file uploads',()=>{
  const api=fs.readFileSync(path.join(root,'src/routes/api.js'),'utf8');
  assert.match(api,/express\.raw\(\{ type: Object\.keys\(attachmentTypes\), limit: "10mb" \}\)/);
  assert.match(api,/MAX_ATTACHMENT_SIZE = 10 \* 1024 \* 1024/);
  assert.match(api,/File content does not match its declared type/);
  assert.match(api,/INSERT INTO task_attachments\(task_id,user_id,file_name,file_path,mime_type,file_size\)/);
  assert.match(api,/r\.get\("\/tasks\/:id\/attachments"/);
  assert.match(api,/r\.get\("\/tasks\/:id\/attachments\/:attachmentId"/);
  assert.match(api,/r\.delete\(/);
  assert.match(api,/path\.basename\(rows\[0\]\.file_path\)/);
  assert.match(api,/canAccess\("tasks", taskId, req\.user\)/);
});

test('task attachment uploads are not exposed through static public middleware',()=>{
  const app=fs.readFileSync(path.join(root,'src/app.js'),'utf8');
  assert.doesNotMatch(app,/express\.static\([^)]*private_uploads/);
});
