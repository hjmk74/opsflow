import 'dotenv/config';import bcrypt from 'bcryptjs';import db from './config/db.js';
const hash=await bcrypt.hash('Demo@12345',10);
try{
 await db.query("INSERT IGNORE INTO roles(name,description) VALUES ('admin','Full company administration'),('manager','Department manager'),('team_leader','Team supervisor'),('employee','Individual contributor'),('test_viewer','Read-only workspace preview')");
 await db.query("INSERT IGNORE INTO departments(id,name,description) VALUES (1,'Operations','Business operations and delivery'),(2,'Technology','Product and engineering'),(3,'Marketing','Brand and growth')");
 const people=[['Olivia Admin','admin@opsflow.demo','admin',null,'EMP-001','Chief Operating Officer'],['Noah Manager','manager@opsflow.demo','manager',1,'EMP-002','Operations Manager'],['Ava Leader','leader@opsflow.demo','team_leader',2,'EMP-003','Team Lead'],['Liam Employee','employee@opsflow.demo','employee',2,'EMP-004','Frontend Developer']];
 for(const [name,email,role,dept,code,pos] of people){await db.query('INSERT IGNORE INTO users(name,email,password_hash,role,department_id) VALUES(?,?,?,?,?)',[name,email,hash,role,dept]);const [[u]]=await db.query('SELECT id FROM users WHERE email=?',[email]);await db.query('INSERT IGNORE INTO employees(user_id,full_name,employee_code,email,department_id,position,join_date) VALUES(?,?,?,?,?,?,CURDATE())',[u.id,name,code,email,dept,pos]);}
 await db.query("UPDATE departments SET manager_id=(SELECT id FROM employees WHERE employee_code='EMP-002') WHERE id=1");
 const testHash=await bcrypt.hash('test123',10);
 await db.query("INSERT INTO users(name,email,password_hash,role,department_id) VALUES(?,?,?,?,NULL) ON DUPLICATE KEY UPDATE name=VALUES(name),password_hash=VALUES(password_hash),role=VALUES(role),department_id=NULL,is_active=1",['test','test@test.com',testHash,'test_viewer']);
 const [[admin]]=await db.query("SELECT id FROM users WHERE email='admin@opsflow.demo'");const [[emp]]=await db.query("SELECT id FROM employees WHERE employee_code='EMP-004'");
 const customers=[['Northstar Trading','Northstar Group','hello@northstar.example','+9647700000101','Customer'],['BluePeak Services','BluePeak','team@bluepeak.example','+9647700000102','Prospect'],['Cedar & Co','Cedar Holdings','contact@cedar.example','+9647700000103','Lead']];
 for(const c of customers)await db.query('INSERT INTO customers(name,company_name,email,phone,status,assigned_employee_id) SELECT ?,?,?,?,?,id FROM employees WHERE employee_code=?',[...c, 'EMP-004']);
 const tasks=[['Prepare monthly operations report','Compile team KPIs and blockers','High','In Progress',4],['Review customer onboarding','Check new account setup','Medium','To Do',7],['Publish campaign brief','Prepare launch content','Urgent','To Do',10],['Update internal knowledge base','Document recurring workflows','Low','Completed',-2]];
 for(const [title,description,priority,status,offset] of tasks)await db.query('INSERT INTO tasks(title,description,assigned_to,department_id,created_by,priority,status,start_date,due_date) VALUES(?,?,?,?,?,?,?,?,DATE_ADD(CURDATE(),INTERVAL ? DAY))',[title,description,emp.id,2,admin.id,priority,status,CURDATE(),offset]);
 const [[userEmp]]=await db.query("SELECT id FROM users WHERE email='employee@opsflow.demo'");
 await db.query("INSERT INTO leave_requests(user_id,type,start_date,end_date,reason,status) VALUES(?,?,DATE_ADD(CURDATE(),INTERVAL 14 DAY),DATE_ADD(CURDATE(),INTERVAL 16 DAY),'Family commitment','Pending')",[userEmp.id,'Annual Leave']);
 await db.query('INSERT INTO notifications(user_id,title,message) VALUES(?,?,?),(?,?,?)',[userEmp.id,'Welcome to OpsFlow','Your workspace is ready. Explore your tasks and profile.',userEmp.id,'New task assigned','You have a new task to review.']);
 await db.query('INSERT INTO activities(user_id,action,entity_type,entity_id,description) VALUES(?,?,?,?,?),(?,?,?,?,?)',[admin.id,'created','company',1,'OpsFlow demo workspace initialized',admin.id,'created','task',1,'Monthly operations report task created']);
 console.log('Seed data inserted. Demo password for all accounts: Demo@12345');
}catch(e){console.error(e);process.exitCode=1}finally{await db.end()}
