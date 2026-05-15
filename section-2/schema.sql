-- =====================================================================
-- Section 2 — Database Schema (PostgreSQL dialect)
-- ระบบ Project Access Control (Admin / Employee)
-- =====================================================================

-- ENUM สำหรับ role และ status (ใช้ ENUM แทน VARCHAR เพื่อบังคับค่าให้ถูก)
CREATE TYPE user_role AS ENUM ('admin', 'employee');
CREATE TYPE task_status AS ENUM ('todo', 'in_progress', 'done');

-- ---------------------------------------------------------------------
-- 1) Users — เก็บผู้ใช้งานทั้ง Admin และ Employee
-- ---------------------------------------------------------------------
CREATE TABLE users (
    id              BIGSERIAL PRIMARY KEY,
    username        VARCHAR(50)  NOT NULL UNIQUE,
    full_name       VARCHAR(100) NOT NULL,
    email           VARCHAR(255) NOT NULL UNIQUE,
    password_hash   VARCHAR(255) NOT NULL,        -- bcrypt / argon2
    role            user_role    NOT NULL DEFAULT 'employee',
    is_active       BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_users_role ON users(role);

-- ---------------------------------------------------------------------
-- 2) Projects — โปรเจกต์ที่ Admin สร้างขึ้น
-- ---------------------------------------------------------------------
CREATE TABLE projects (
    id              BIGSERIAL PRIMARY KEY,
    name            VARCHAR(150) NOT NULL,
    description     TEXT,
    owner_id        BIGINT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_projects_owner ON projects(owner_id);

-- ---------------------------------------------------------------------
-- 3) Tasks — งานที่ถูกมอบหมายให้พนักงาน
-- ---------------------------------------------------------------------
CREATE TABLE tasks (
    id              BIGSERIAL PRIMARY KEY,
    project_id      BIGINT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    title           VARCHAR(200) NOT NULL,
    description     TEXT,
    status          task_status  NOT NULL DEFAULT 'todo',
    assigned_to     BIGINT REFERENCES users(id) ON DELETE SET NULL,
    created_by      BIGINT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    due_date        DATE,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_tasks_assigned_to ON tasks(assigned_to);
CREATE INDEX idx_tasks_project_id  ON tasks(project_id);
CREATE INDEX idx_tasks_status      ON tasks(status);

-- ---------------------------------------------------------------------
-- 4) (เสริม) Project Members — กรณีอยากให้ employee อยู่หลายโปรเจกต์
-- ใส่เป็น optional ไว้รองรับการขยายในอนาคต
-- ---------------------------------------------------------------------
CREATE TABLE project_members (
    project_id      BIGINT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    user_id         BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    joined_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (project_id, user_id)
);

-- =====================================================================
-- Seed data ตัวอย่าง (สำหรับทดสอบ)
-- =====================================================================
INSERT INTO users (username, full_name, email, password_hash, role) VALUES
    ('admin',    'Mickey Admin',  'admin@example.com',    '$2b$10$placeholder', 'admin'),
    ('alice',    'Alice Smith',   'alice@example.com',    '$2b$10$placeholder', 'employee'),
    ('bob',      'Bob Johnson',   'bob@example.com',      '$2b$10$placeholder', 'employee');

INSERT INTO projects (name, description, owner_id) VALUES
    ('Website Revamp', 'รีดีไซน์หน้าเว็บบริษัท', 1),
    ('Mobile App',     'แอป iOS / Android',      1);

INSERT INTO tasks (project_id, title, status, assigned_to, created_by) VALUES
    (1, 'ออกแบบหน้า Homepage',  'todo',        2, 1),
    (1, 'เขียน Header component', 'in_progress', 2, 1),
    (2, 'ตั้งค่า React Native',   'todo',        3, 1),
    (2, 'ออกแบบ Login screen',   'done',        3, 1);
