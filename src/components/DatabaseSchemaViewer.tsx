/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Database, Key, Table, Shield, GitFork } from 'lucide-react';

export default function DatabaseSchemaViewer() {
  const [activeTab, setActiveTab] = useState<'erd' | 'prisma' | 'migration'>('erd');

  return (
    <div className="bg-slate-900 text-white rounded-xl border border-slate-800 overflow-hidden shadow-2xl">
      <div className="p-6 border-b border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold flex items-center gap-2 text-teal-400">
            <Database className="w-5 h-5" />
            Architecture Base de Données Relative (DRC Standard)
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Conception PostgreSQL d'entreprise prête pour la production avec Prisma ORM et RBAC.
          </p>
        </div>
        
        {/* Tab Buttons */}
        <div className="flex gap-2 bg-slate-950 p-1 rounded-lg border border-slate-800 text-xs font-mono">
          <button
            onClick={() => setActiveTab('erd')}
            className={`px-3 py-1.5 rounded transition-colors ${activeTab === 'erd' ? 'bg-teal-500 text-slate-950 font-bold' : 'text-slate-400 hover:text-white'}`}
          >
            Schéma ER
          </button>
          <button
            onClick={() => setActiveTab('prisma')}
            className={`px-3 py-1.5 rounded transition-colors ${activeTab === 'prisma' ? 'bg-teal-500 text-slate-950 font-bold' : 'text-slate-400 hover:text-white'}`}
          >
            Prisma Schema
          </button>
          <button
            onClick={() => setActiveTab('migration')}
            className={`px-3 py-1.5 rounded transition-colors ${activeTab === 'migration' ? 'bg-teal-500 text-slate-950 font-bold' : 'text-slate-400 hover:text-white'}`}
          >
            Plan de Migration
          </button>
        </div>
      </div>

      <div className="p-6 overflow-auto max-h-[500px] font-mono text-xs">
        {activeTab === 'erd' && (
          <div className="space-y-6">
            <div className="bg-slate-950 p-4 rounded-lg border border-slate-800">
              <h3 className="text-teal-400 font-bold mb-3 flex items-center gap-1">
                <Table className="w-4 h-4" /> Relational Tables Map
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {/* Users Card */}
                <div className="p-3 bg-slate-900 rounded border border-slate-800">
                  <div className="font-bold text-white flex justify-between border-b border-slate-800 pb-1 mb-2">
                    <span>users</span>
                    <span className="text-slate-500">PK: id</span>
                  </div>
                  <ul className="space-y-1 text-slate-400">
                    <li>🔑 id (UUID)</li>
                    <li>👤 username (String, Unique)</li>
                    <li>📧 email (String, Unique)</li>
                    <li>🔒 password_hash (Argon2)</li>
                    <li>🛡️ role_id (FK → roles.id)</li>
                    <li>📞 phone (String, Nullable)</li>
                  </ul>
                </div>

                {/* Roles Card */}
                <div className="p-3 bg-slate-900 rounded border border-slate-800">
                  <div className="font-bold text-white flex justify-between border-b border-slate-800 pb-1 mb-2">
                    <span>roles & permissions</span>
                    <span className="text-slate-500">RBAC</span>
                  </div>
                  <ul className="space-y-1 text-slate-400">
                    <li>🔑 id (UUID)</li>
                    <li>🏷️ name (Super Admin / Teacher...)</li>
                    <li>📄 permissions (JSON / Array)</li>
                  </ul>
                </div>

                {/* Students Card */}
                <div className="p-3 bg-slate-900 rounded border border-slate-800">
                  <div className="font-bold text-white flex justify-between border-b border-slate-800 pb-1 mb-2">
                    <span>students</span>
                    <span className="text-slate-500">PK: id</span>
                  </div>
                  <ul className="space-y-1 text-slate-400">
                    <li>🔑 id (UUID)</li>
                    <li>🆔 admission_number (Unique)</li>
                    <li>👤 full_name (String)</li>
                    <li>⚧️ gender (CHAR 1)</li>
                    <li>📅 date_of_birth (Date)</li>
                    <li>🏠 address (String)</li>
                    <li>🏫 class_id (FK → classes.id)</li>
                    <li>👪 parent_id (FK → users.id)</li>
                    <li>👉 fingerprint_id (Unique)</li>
                  </ul>
                </div>

                {/* Teachers Card */}
                <div className="p-3 bg-slate-900 rounded border border-slate-800">
                  <div className="font-bold text-white flex justify-between border-b border-slate-800 pb-1 mb-2">
                    <span>teachers</span>
                    <span className="text-slate-500">PK: id</span>
                  </div>
                  <ul className="space-y-1 text-slate-400">
                    <li>🔑 id (UUID)</li>
                    <li>👤 user_id (FK → users.id)</li>
                    <li>🎓 qualification (String)</li>
                    <li>📚 assigned_subjects (Array)</li>
                  </ul>
                </div>

                {/* Attendance Card */}
                <div className="p-3 bg-slate-900 rounded border border-slate-800">
                  <div className="font-bold text-white flex justify-between border-b border-slate-800 pb-1 mb-2">
                    <span>attendance</span>
                    <span className="text-slate-500">PK: id</span>
                  </div>
                  <ul className="space-y-1 text-slate-400">
                    <li>🔑 id (UUID)</li>
                    <li>🎓 student_id (FK → students.id)</li>
                    <li>📅 date (Date)</li>
                    <li>🕒 time (Time)</li>
                    <li>📍 status (Present/Late/Absent/Excused)</li>
                    <li>🔒 fingerprint_verified (Boolean)</li>
                    <li>🖥️ device_ip (String)</li>
                  </ul>
                </div>

                {/* Grades Card */}
                <div className="p-3 bg-slate-900 rounded border border-slate-800">
                  <div className="font-bold text-white flex justify-between border-b border-slate-800 pb-1 mb-2">
                    <span>grades & exams</span>
                    <span className="text-slate-500">PK: id</span>
                  </div>
                  <ul className="space-y-1 text-slate-400">
                    <li>🔑 id (UUID)</li>
                    <li>🎓 student_id (FK → students.id)</li>
                    <li>📚 subject (String)</li>
                    <li>📝 exam_name (String)</li>
                    <li>📊 marks (Decimal)</li>
                    <li>💯 max_marks (Decimal)</li>
                    <li>💬 comment (Text, Nullable)</li>
                  </ul>
                </div>
              </div>
            </div>
            <div className="text-xs text-slate-500 flex items-center gap-1 bg-slate-950 p-3 rounded">
              <Shield className="w-4 h-4 text-emerald-400" />
              <span>Note de Sécurité: Les empreintes digitales réelles ne sont JAMAIS stockées dans la base de données. Seuls les hachages cryptographiques cryptés des minuties de l'empreinte digitale sont enregistrés.</span>
            </div>
          </div>
        )}

        {activeTab === 'prisma' && (
          <pre className="bg-slate-950 p-4 rounded-lg border border-slate-800 text-slate-300 overflow-x-auto text-[11px] leading-relaxed">
{`datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

generator client {
  provider = "prisma-client-js"
}

enum RoleType {
  SUPER_ADMIN
  SCHOOL_DIRECTOR
  TEACHER
  PARENT
  STUDENT
}

enum AttendanceStatus {
  PRESENT
  LATE
  ABSENT
  EXCUSED
}

model User {
  id            String   @id @default(uuid())
  username      String   @unique
  email         String   @unique
  passwordHash  String
  fullName      String
  phone         String?
  role          RoleType @default(STUDENT)
  createdAt     DateTime @default(now())
  updatedAt     DateTime @updatedAt
  
  // Relations
  teacherProfile Teacher?
  parentStudents Student[] @relation("ParentToStudent")
  auditLogs      AuditLog[]
}

model Student {
  id              String           @id @default(uuid())
  admissionNumber String           @unique
  fullName        String
  gender          String           // "M" or "F"
  dateOfBirth     DateTime
  address         String
  className       String
  photo           String?
  fingerprintId   String?          @unique // Encrypted template reference
  createdAt       DateTime         @default(now())
  
  // Relations
  parentId        String
  parent          User             @relation("ParentToStudent", fields: [parentId], references: [id])
  attendances     Attendance[]
  grades          Grade[]
}

model Teacher {
  id               String   @id @default(uuid())
  userId           String   @unique
  user             User     @relation(fields: [userId], references: [id])
  qualification    String
  assignedClasses  String[] // Array representation of classes taught
  assignedSubjects String[] // Array representation of subjects
}

model Attendance {
  id                  String           @id @default(uuid())
  studentId           String
  student             Student          @relation(fields: [studentId], references: [id], onDelete: Cascade)
  date                DateTime         @db.Date
  time                String
  status              AttendanceStatus @default(PRESENT)
  fingerprintVerified Boolean          @default(true)
  deviceIp            String
}

model Grade {
  id         String   @id @default(uuid())
  studentId  String
  student    Student  @relation(fields: [studentId], references: [id], onDelete: Cascade)
  subject    String
  examName   String
  marks      Float
  maxMarks   Float
  comment    String?
  term       String   // "Premier Trimestre", etc.
  createdAt  DateTime @default(now())
}

model AuditLog {
  id        String   @id @default(uuid())
  userId    String
  user      User     @relation(fields: [userId], references: [id])
  action    String
  ipAddress String
  timestamp DateTime @default(now())
}`}
          </pre>
        )}

        {activeTab === 'migration' && (
          <div className="space-y-4">
            <div className="bg-slate-950 p-4 rounded-lg border border-slate-800 space-y-3">
              <h3 className="text-teal-400 font-bold flex items-center gap-2">
                <GitFork className="w-4 h-4" /> DevOps Plan de Migration pour Déploiement en RDC
              </h3>
              <p className="text-slate-400 text-xs">
                Processus de déploiement progressif conçu pour s'adapter aux réalités d'infrastructure d'Afrique Subsaharienne (connectivité intermittente, alimentation instable).
              </p>
              
              <div className="space-y-3 mt-4">
                <div className="flex gap-3">
                  <div className="w-6 h-6 rounded-full bg-teal-500/10 text-teal-400 border border-teal-500/30 flex items-center justify-center font-bold font-mono">1</div>
                  <div>
                    <h4 className="font-bold text-white">Migration 00_init_rbac</h4>
                    <p className="text-slate-400 text-xs">Initialisation des rôles fondamentaux (Super Admin, Parent, Teacher) et indexation des champs d'authentification unique.</p>
                  </div>
                </div>
                
                <div className="flex gap-3">
                  <div className="w-6 h-6 rounded-full bg-teal-500/10 text-teal-400 border border-teal-500/30 flex items-center justify-center font-bold font-mono">2</div>
                  <div>
                    <h4 className="font-bold text-white">Migration 01_secure_fingerprint_minutiae</h4>
                    <p className="text-slate-400 text-xs">Mise en place de la table `students` avec chiffrement AES-256 au niveau de la ligne PostgreSQL pour le champ `fingerprintId` afin d'assurer la conformité RGPD/protection de la vie privée.</p>
                  </div>
                </div>

                <div className="flex gap-3">
                  <div className="w-6 h-6 rounded-full bg-teal-500/10 text-teal-400 border border-teal-500/30 flex items-center justify-center font-bold font-mono">3</div>
                  <div>
                    <h4 className="font-bold text-white">Cache & Hors-Ligne local (Redis Buffer)</h4>
                    <p className="text-slate-400 text-xs">Installation d'un daemon Node local sur les Raspberry Pi des écoles. Les scans d'empreinte sont stockés localement en SQLite et se synchronisent avec l'instance PostgreSQL Cloud Run via un broker MQTT dès le retour de la connexion Internet.</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
