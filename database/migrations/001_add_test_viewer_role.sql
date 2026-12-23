USE opsflow;
ALTER TABLE users
  MODIFY role ENUM('admin','manager','team_leader','employee','test_viewer') NOT NULL;
