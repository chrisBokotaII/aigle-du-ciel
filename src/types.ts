/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type UserRole = 'Super Admin' | 'School Director' | 'Teacher' | 'Parent' | 'Student';

export interface User {
  id: string;
  username: string;
  fullName: string;
  role: UserRole;
  email: string;
  phone?: string;
  avatar?: string;
}

export interface Student {
  id: string;
  admissionNumber: string;
  fullName: string;
  gender: 'M' | 'F';
  dateOfBirth: string;
  address: string;
  className: string; // e.g., "6ème Primaire A", "3ème Humanités Scientifique"
  photo: string;
  parentId: string;
  parentName: string;
  parentPhone: string;
  parentEmail: string;
  fingerprintId: string; // e.g., "FP-8492"
  fingerprintRegisteredAt: string;
  attendanceSummary: {
    present: number;
    late: number;
    absent: number;
    excused: number;
  };
  performanceSummary: {
    averageMark: number;
    rank: number;
    totalStudents: number;
  };
  isStarred?: boolean;
  tuitionFee?: number;
  paidAmount?: number;
  balance?: number;
  isFinanciallyCleared?: boolean;
}

export interface PaymentReceipt {
  id: string;
  studentId: string;
  studentName: string;
  className: string;
  parentName: string;
  amount: number;
  paymentMethod: string;
  date: string;
  refNumber: string;
}

export interface Teacher {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  photo: string;
  qualification: string;
  assignedClasses: string[];
  assignedSubjects: string[];
}

export interface AttendanceRecord {
  id: string;
  studentId: string;
  studentName: string;
  className: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:MM
  status: 'Present' | 'Late' | 'Absent' | 'Excused';
  verifiedBy: 'Fingerprint' | 'Manual';
  deviceIp: string;
}

export interface Grade {
  id: string;
  studentId: string;
  studentName: string;
  className: string;
  subject: string;
  examName: string; // e.g., "Examen de Fin de Trimestre"
  marks: number;
  maxMarks: number;
  comment?: string;
  term: 'Premier Trimestre' | 'Deuxième Trimestre' | 'Troisième Trimestre';
}

export interface Message {
  id: string;
  senderId: string;
  senderName: string;
  senderRole: string;
  receiverId?: string;
  receiverName?: string;
  groupId?: string;
  content: string;
  timestamp: string;
  read?: boolean;
}

export interface ChatGroup {
  id: string;
  name: string;
  description?: string;
  members: string[]; // User IDs
  type: 'private' | 'group';
  createdBy: string;
  createdAt: string;
}

export interface NotificationSim {
  id: string;
  type: 'SMS' | 'Email' | 'In-App';
  recipient: string;
  title: string;
  content: string;
  timestamp: string;
  status: 'Sent' | 'Delivered' | 'Failed';
}

export interface AuditLog {
  id: string;
  userId: string;
  userName: string;
  role: string;
  action: string;
  ipAddress: string;
  timestamp: string;
}

export interface LessonPlanRequest {
  subject: string;
  gradeClass: string;
  topic: string;
  durationMinutes: number;
}

export interface LessonPlanResponse {
  objectives: string[];
  materials: string[];
  introduction: string;
  activities: string[];
  examples: string[];
  exercises: string[];
  assessment: string;
  homework: string;
}

export interface PerformanceAnalysisRequest {
  studentId: string;
}

export interface PerformanceAnalysisResponse {
  studentName: string;
  attendanceRate: number;
  averageGrade: number;
  riskScore: 'Low' | 'Medium' | 'High';
  weakSubjects: string[];
  attendanceCorrelation: string;
  recommendations: {
    teacher: string[];
    parent: string[];
    student: string[];
  };
}

export interface ClassSchedule {
  id: string;
  className: string;
  subject: string;
  teacherId: string;
  teacherName: string;
  dayOfWeek: 'Lundi' | 'Mardi' | 'Mercredi' | 'Jeudi' | 'Vendredi' | 'Samedi';
  startTime: string; // HH:MM
  endTime: string; // HH:MM
  room: string;
}

export interface LessonReport {
  id: string;
  teacherId: string;
  teacherName: string;
  date: string; // YYYY-MM-DD
  time: string; // e.g., "08:00 - 09:30"
  subject: string;
  className: string;
  lesson: string;
  activityDone: string;
  timestamp: string; // YYYY-MM-DD HH:MM
}
