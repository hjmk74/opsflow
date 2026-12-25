import 'dotenv/config';
import bcrypt from 'bcryptjs';
import db from './config/db.js';

const demoPassword = process.env.DEMO_SEED_PASSWORD;
const testViewerPassword = process.env.TEST_VIEWER_SEED_PASSWORD;

if (
  !demoPassword ||
  demoPassword.length < 12 ||
  !testViewerPassword ||
  testViewerPassword.length < 12
) {
  console.error(
    'Set DEMO_SEED_PASSWORD and TEST_VIEWER_SEED_PASSWORD (minimum 12 characters each) before running the seed script.',
  );
  process.exit(1);
}

const hash = await bcrypt.hash(demoPassword, 12);
const testHash = await bcrypt.hash(testViewerPassword, 12);

try {
  await db.query(
    "INSERT IGNORE INTO roles(name,description) VALUES ('admin','Full company administration'),('manager','Department manager'),('team_leader','Team supervisor'),('employee','Individual contributor'),('test_viewer','Read-only workspace preview')",
  );
  await db.query(
    "INSERT IGNORE INTO departments(id,name,description) VALUES (1,'Operations','Business operations and delivery'),(2,'Technology','Product and engineering'),(3,'Marketing','Brand and growth')",
  );

  const people = [
    ['Olivia Admin', 'admin@opsflow.demo', 'admin', null, 'EMP-001', 'Chief Operating Officer'],
    ['Noah Manager', 'manager@opsflow.demo', 'manager', 1, 'EMP-002', 'Operations Manager'],
    ['Ava Leader', 'leader@opsflow.demo', 'team_leader', 2, 'EMP-003', 'Team Lead'],
    ['Liam Employee', 'employee@opsflow.demo', 'employee', 2, 'EMP-004', 'Frontend Developer'],
  ];

  for (const [name, email, role, dept, code, position] of people) {
    await db.query(
      'INSERT IGNORE INTO users(name,email,password_hash,role,department_id) VALUES(?,?,?,?,?)',
      [name, email, hash, role, dept],
    );
    const [[user]] = await db.query('SELECT id FROM users WHERE email=?', [email]);
    await db.query(
      'INSERT IGNORE INTO employees(user_id,full_name,employee_code,email,department_id,position,join_date) VALUES(?,?,?,?,?,?,CURDATE())',
      [user.id, name, code, email, dept, position],
    );
  }

  await db.query(
    "UPDATE departments SET manager_id=(SELECT id FROM employees WHERE employee_code='EMP-002') WHERE id=1",
  );
  await db.query(
    'INSERT INTO users(name,email,password_hash,role,department_id) VALUES(?,?,?,?,NULL) ON DUPLICATE KEY UPDATE name=VALUES(name),password_hash=VALUES(password_hash),role=VALUES(role),department_id=NULL,is_active=1',
    ['Read Only Demo', 'test@test.com', testHash, 'test_viewer'],
  );

  const [[admin]] = await db.query("SELECT id FROM users WHERE email='admin@opsflow.demo'");
  const [[employee]] = await db.query("SELECT id FROM employees WHERE employee_code='EMP-004'");
  const customers = [
    [
      'Northstar Trading',
      'Northstar Group',
      'hello@northstar.example',
      '+9647700000101',
      'Customer',
    ],
    ['BluePeak Services', 'BluePeak', 'team@bluepeak.example', '+9647700000102', 'Prospect'],
    ['Cedar & Co', 'Cedar Holdings', 'contact@cedar.example', '+9647700000103', 'Lead'],
  ];
  for (const customer of customers) {
    await db.query(
      'INSERT INTO customers(name,company_name,email,phone,status,assigned_employee_id) SELECT ?,?,?,?,?,e.id FROM employees e WHERE e.employee_code=? AND NOT EXISTS (SELECT 1 FROM customers existing WHERE existing.name=? AND existing.assigned_employee_id=e.id)',
      [...customer, 'EMP-004', customer[0]],
    );
  }

  const tasks = [
    [
      'Prepare monthly operations report',
      'Compile team KPIs and blockers',
      'High',
      'In Progress',
      4,
    ],
    ['Review customer onboarding', 'Check new account setup', 'Medium', 'To Do', 7],
    ['Publish campaign brief', 'Prepare launch content', 'Urgent', 'To Do', 10],
    ['Update internal knowledge base', 'Document recurring workflows', 'Low', 'Completed', -2],
  ];
  for (const [title, description, priority, status, offset] of tasks) {
    await db.query(
      'INSERT INTO tasks(title,description,assigned_to,department_id,created_by,priority,status,start_date,due_date) SELECT ?,?,?,?,?,?,?,?,DATE_ADD(CURDATE(),INTERVAL ? DAY) WHERE NOT EXISTS (SELECT 1 FROM tasks existing WHERE existing.title=? AND existing.created_by=?)',
      [
        title,
        description,
        employee.id,
        2,
        admin.id,
        priority,
        status,
        new Date().toISOString().slice(0, 10),
        offset,
        title,
        admin.id,
      ],
    );
  }

  const [[employeeUser]] = await db.query(
    "SELECT id FROM users WHERE email='employee@opsflow.demo'",
  );
  await db.query(
    "INSERT INTO leave_requests(user_id,type,start_date,end_date,reason,status) SELECT ?,?,DATE_ADD(CURDATE(),INTERVAL 14 DAY),DATE_ADD(CURDATE(),INTERVAL 16 DAY),'Family commitment','Pending' WHERE NOT EXISTS (SELECT 1 FROM leave_requests WHERE user_id=? AND type=? AND reason='Family commitment' AND status='Pending')",
    [employeeUser.id, 'Annual Leave', employeeUser.id, 'Annual Leave'],
  );
  await db.query(
    'INSERT INTO notifications(user_id,title,message) SELECT ?,?,? WHERE NOT EXISTS (SELECT 1 FROM notifications WHERE user_id=? AND title=?)',
    [
      employeeUser.id,
      'Welcome to OpsFlow',
      'Your workspace is ready. Explore your tasks and profile.',
      employeeUser.id,
      'Welcome to OpsFlow',
    ],
  );
  await db.query(
    'INSERT INTO notifications(user_id,title,message) SELECT ?,?,? WHERE NOT EXISTS (SELECT 1 FROM notifications WHERE user_id=? AND title=?)',
    [
      employeeUser.id,
      'New task assigned',
      'You have a new task to review.',
      employeeUser.id,
      'New task assigned',
    ],
  );
  await db.query(
    'INSERT INTO activities(user_id,action,entity_type,entity_id,description) SELECT ?,?,?,1,? WHERE NOT EXISTS (SELECT 1 FROM activities WHERE user_id=? AND action=? AND entity_type=? AND description=?)',
    [
      admin.id,
      'created',
      'company',
      'OpsFlow demo workspace initialized',
      admin.id,
      'created',
      'company',
      'OpsFlow demo workspace initialized',
    ],
  );
  await db.query(
    'INSERT INTO activities(user_id,action,entity_type,entity_id,description) SELECT ?,?,?,?,? WHERE NOT EXISTS (SELECT 1 FROM activities WHERE user_id=? AND action=? AND entity_type=? AND description=?)',
    [
      admin.id,
      'created',
      'task',
      1,
      'Monthly operations report task created',
      admin.id,
      'created',
      'task',
      'Monthly operations report task created',
    ],
  );

  console.log('Seed data inserted. Demo credentials are supplied through environment variables.');
} catch (error) {
  console.error('Seed failed:', error.message);
  process.exitCode = 1;
} finally {
  await db.end();
}
