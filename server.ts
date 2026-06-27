/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, Type } from '@google/genai';
import dotenv from 'dotenv';

dotenv.config();

const app = express();
app.use(express.json());

const PORT = 3000;

// Initialize Gemini Client
const geminiApiKey = process.env.GEMINI_API_KEY || '';
const ai = new GoogleGenAI({
  apiKey: geminiApiKey,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

// ==========================================
// IN-MEMORY DATABASE (MOCK PERSISTENCE)
// ==========================================

const mockUsers = [
  { id: 'usr-admin', username: 'admin', fullName: 'Directeur Général Mwamba', role: 'Super Admin', email: 'admin@edusmart.cd', avatar: 'https://images.unsplash.com/photo-1560250097-0b93528c311a?w=150' },
  { id: 'usr-director', username: 'director', fullName: 'Mme Marie-Claire Kabongo', role: 'School Director', email: 'director@edusmart.cd', avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150' },
  { id: 'usr-teacher', username: 'teacher', fullName: 'Prof. Jean-Pierre Tshibangu', role: 'Teacher', email: 'teacher@edusmart.cd', phone: '+243 812 345 678', avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150' },
  { id: 'usr-parent', username: 'parent', fullName: 'Papa Dieudonné Kabange', role: 'Parent', email: 'parent@edusmart.cd', phone: '+243 899 765 432', avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150' },
  { id: 'usr-student', username: 'student', fullName: 'Jean-Pierre Kabange Jr', role: 'Student', email: 'student@edusmart.cd', avatar: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=150' }
];

const mockStudents = [
  {
    id: 'std-1',
    admissionNumber: 'ES-2026-0043',
    fullName: 'Jean-Pierre Kabange Jr',
    gender: 'M' as const,
    dateOfBirth: '2014-05-12',
    address: 'Bandalungwa, Kinshasa, DRC',
    className: '6ème Primaire A',
    photo: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=150',
    parentId: 'usr-parent',
    parentName: 'Papa Dieudonné Kabange',
    parentPhone: '+243 899 765 432',
    parentEmail: 'parent@edusmart.cd',
    fingerprintId: 'FP-8492',
    fingerprintRegisteredAt: '2025-09-01 07:30',
    attendanceSummary: { present: 42, late: 3, absent: 1, excused: 2 },
    performanceSummary: { averageMark: 84.5, rank: 2, totalStudents: 28 },
    isStarred: false,
    tuitionFee: 600,
    paidAmount: 600,
    balance: 0,
    isFinanciallyCleared: true
  },
  {
    id: 'std-2',
    admissionNumber: 'ES-2026-0081',
    fullName: 'Antoinette Kabasele',
    gender: 'F' as const,
    dateOfBirth: '2011-09-24',
    address: 'Ngaliema, Kinshasa, DRC',
    className: '3ème Humanités Scientifique',
    photo: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150',
    parentId: 'usr-parent-2',
    parentName: 'Maman Chantal Kabasele',
    parentPhone: '+243 821 112 233',
    parentEmail: 'chantal@gmail.com',
    fingerprintId: 'FP-1205',
    fingerprintRegisteredAt: '2025-09-02 08:15',
    attendanceSummary: { present: 28, late: 12, absent: 10, excused: 1 },
    performanceSummary: { averageMark: 52.3, rank: 24, totalStudents: 25 },
    isStarred: true,
    tuitionFee: 600,
    paidAmount: 200,
    balance: 400,
    isFinanciallyCleared: false
  },
  {
    id: 'std-3',
    admissionNumber: 'ES-2026-0102',
    fullName: 'Gloire Mwamba',
    gender: 'M' as const,
    dateOfBirth: '2015-11-02',
    address: 'Limete, Kinshasa, DRC',
    className: '6ème Primaire A',
    photo: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=150',
    parentId: 'usr-parent-3',
    parentName: 'Papa Sylvain Mwamba',
    parentPhone: '+243 843 456 789',
    parentEmail: 'sylvain.mwamba@gmail.com',
    fingerprintId: 'FP-3920',
    fingerprintRegisteredAt: '2025-09-01 07:45',
    attendanceSummary: { present: 45, late: 1, absent: 0, excused: 2 },
    performanceSummary: { averageMark: 78.1, rank: 5, totalStudents: 28 },
    isStarred: false,
    tuitionFee: 600,
    paidAmount: 600,
    balance: 0,
    isFinanciallyCleared: true
  },
  {
    id: 'std-4',
    admissionNumber: 'ES-2026-0115',
    fullName: 'Sarah Maloba',
    gender: 'F' as const,
    dateOfBirth: '2009-03-15',
    address: 'Gombe, Kinshasa, DRC',
    className: '3ème Humanités Scientifique',
    photo: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=150',
    parentId: 'usr-parent-4',
    parentName: 'Papa Roger Maloba',
    parentPhone: '+243 811 223 344',
    parentEmail: 'roger.maloba@gmail.com',
    fingerprintId: 'FP-9304',
    fingerprintRegisteredAt: '2025-09-05 08:00',
    attendanceSummary: { present: 40, late: 4, absent: 2, excused: 1 },
    performanceSummary: { averageMark: 61.8, rank: 15, totalStudents: 25 },
    isStarred: false,
    tuitionFee: 600,
    paidAmount: 350,
    balance: 250,
    isFinanciallyCleared: false
  }
];

const mockPayments = [
  {
    id: 'pay-1',
    studentId: 'std-1',
    studentName: 'Jean-Pierre Kabange Jr',
    className: '6ème Primaire A',
    parentName: 'Papa Dieudonné Kabange',
    amount: 600,
    paymentMethod: 'Mobile Money',
    date: '2026-01-10 10:30',
    refNumber: 'TXN-94029482'
  },
  {
    id: 'pay-2',
    studentId: 'std-2',
    studentName: 'Antoinette Kabasele',
    className: '3ème Humanités Scientifique',
    parentName: 'Maman Chantal Kabasele',
    amount: 200,
    paymentMethod: 'Carte Bancaire',
    date: '2026-02-15 14:20',
    refNumber: 'TXN-12053912'
  },
  {
    id: 'pay-3',
    studentId: 'std-3',
    studentName: 'Gloire Mwamba',
    className: '6ème Primaire A',
    parentName: 'Papa Sylvain Mwamba',
    amount: 600,
    paymentMethod: 'Mobile Money',
    date: '2026-01-12 09:15',
    refNumber: 'TXN-85028401'
  },
  {
    id: 'pay-4',
    studentId: 'std-4',
    studentName: 'Sarah Maloba',
    className: '3ème Humanités Scientifique',
    parentName: 'Papa Roger Maloba',
    amount: 350,
    paymentMethod: 'Carte Bancaire',
    date: '2026-02-10 11:00',
    refNumber: 'TXN-39103940'
  }
];

const mockTeachers = [
  {
    id: 'usr-teacher',
    fullName: 'Prof. Jean-Pierre Tshibangu',
    email: 'teacher@edusmart.cd',
    phone: '+243 812 345 678',
    photo: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=150',
    qualification: 'Licence en Mathématiques (UNIKIN)',
    assignedClasses: ['6ème Primaire A', '3ème Humanités Scientifique'],
    assignedSubjects: ['Mathématiques', 'Physique', 'Algèbre']
  }
];

const mockAttendance: any[] = [
  { id: 'att-21', studentId: 'std-1', studentName: 'Jean-Pierre Kabange Jr', className: '6ème Primaire A', date: '2026-06-26', time: '07:15', status: 'Present', verifiedBy: 'Fingerprint', deviceIp: '192.168.10.45' },
  { id: 'att-22', studentId: 'std-2', studentName: 'Antoinette Kabasele', className: '3ème Humanités Scientifique', date: '2026-06-26', time: '08:10', status: 'Late', verifiedBy: 'Fingerprint', deviceIp: '192.168.10.46' },
  { id: 'att-23', studentId: 'std-3', studentName: 'Gloire Mwamba', className: '6ème Primaire A', date: '2026-06-26', time: '07:08', status: 'Present', verifiedBy: 'Fingerprint', deviceIp: '192.168.10.45' },
  { id: 'att-24', studentId: 'std-4', studentName: 'Sarah Maloba', className: '3ème Humanités Scientifique', date: '2026-06-26', time: '07:22', status: 'Present', verifiedBy: 'Manual', deviceIp: 'System Interface' },

  { id: 'att-1', studentId: 'std-1', studentName: 'Jean-Pierre Kabange Jr', className: '6ème Primaire A', date: '2026-06-25', time: '07:12', status: 'Present', verifiedBy: 'Fingerprint', deviceIp: '192.168.10.45' },
  { id: 'att-2', studentId: 'std-2', studentName: 'Antoinette Kabasele', className: '3ème Humanités Scientifique', date: '2026-06-25', time: '08:24', status: 'Late', verifiedBy: 'Fingerprint', deviceIp: '192.168.10.46' },
  { id: 'att-3', studentId: 'std-3', studentName: 'Gloire Mwamba', className: '6ème Primaire A', date: '2026-06-25', time: '07:05', status: 'Present', verifiedBy: 'Fingerprint', deviceIp: '192.168.10.45' },
  { id: 'att-4', studentId: 'std-4', studentName: 'Sarah Maloba', className: '3ème Humanités Scientifique', date: '2026-06-25', time: '07:55', status: 'Late', verifiedBy: 'Manual', deviceIp: 'System Interface' },

  { id: 'att-5', studentId: 'std-1', studentName: 'Jean-Pierre Kabange Jr', className: '6ème Primaire A', date: '2026-06-24', time: '07:10', status: 'Present', verifiedBy: 'Fingerprint', deviceIp: '192.168.10.45' },
  { id: 'att-6', studentId: 'std-2', studentName: 'Antoinette Kabasele', className: '3ème Humanités Scientifique', date: '2026-06-24', time: '07:45', status: 'Present', verifiedBy: 'Fingerprint', deviceIp: '192.168.10.46' },
  { id: 'att-7', studentId: 'std-3', studentName: 'Gloire Mwamba', className: '6ème Primaire A', date: '2026-06-24', time: '07:14', status: 'Present', verifiedBy: 'Fingerprint', deviceIp: '192.168.10.45' },
  { id: 'att-8', studentId: 'std-4', studentName: 'Sarah Maloba', className: '3ème Humanités Scientifique', date: '2026-06-24', time: '08:02', status: 'Late', verifiedBy: 'Fingerprint', deviceIp: '192.168.10.46' },

  { id: 'att-9', studentId: 'std-1', studentName: 'Jean-Pierre Kabange Jr', className: '6ème Primaire A', date: '2026-06-23', time: '07:11', status: 'Present', verifiedBy: 'Fingerprint', deviceIp: '192.168.10.45' },
  { id: 'att-10', studentId: 'std-2', studentName: 'Antoinette Kabasele', className: '3ème Humanités Scientifique', date: '2026-06-23', time: '08:30', status: 'Absent', verifiedBy: 'Manual', deviceIp: 'System Interface' },
  { id: 'att-11', studentId: 'std-3', studentName: 'Gloire Mwamba', className: '6ème Primaire A', date: '2026-06-23', time: '07:02', status: 'Present', verifiedBy: 'Fingerprint', deviceIp: '192.168.10.45' },
  { id: 'att-12', studentId: 'std-4', studentName: 'Sarah Maloba', className: '3ème Humanités Scientifique', date: '2026-06-23', time: '07:30', status: 'Present', verifiedBy: 'Fingerprint', deviceIp: '192.168.10.46' },

  { id: 'att-13', studentId: 'std-1', studentName: 'Jean-Pierre Kabange Jr', className: '6ème Primaire A', date: '2026-06-22', time: '07:09', status: 'Present', verifiedBy: 'Fingerprint', deviceIp: '192.168.10.45' },
  { id: 'att-14', studentId: 'std-2', studentName: 'Antoinette Kabasele', className: '3ème Humanités Scientifique', date: '2026-06-22', time: '07:35', status: 'Present', verifiedBy: 'Fingerprint', deviceIp: '192.168.10.46' },
  { id: 'att-15', studentId: 'std-3', studentName: 'Gloire Mwamba', className: '6ème Primaire A', date: '2026-06-22', time: '07:10', status: 'Present', verifiedBy: 'Fingerprint', deviceIp: '192.168.10.45' },
  { id: 'att-16', studentId: 'std-4', studentName: 'Sarah Maloba', className: '3ème Humanités Scientifique', date: '2026-06-22', time: '07:28', status: 'Present', verifiedBy: 'Fingerprint', deviceIp: '192.168.10.46' },

  { id: 'att-17', studentId: 'std-1', studentName: 'Jean-Pierre Kabange Jr', className: '6ème Primaire A', date: '2026-06-19', time: '07:15', status: 'Present', verifiedBy: 'Fingerprint', deviceIp: '192.168.10.45' },
  { id: 'att-18', studentId: 'std-2', studentName: 'Antoinette Kabasele', className: '3ème Humanités Scientifique', date: '2026-06-19', time: '08:15', status: 'Late', verifiedBy: 'Fingerprint', deviceIp: '192.168.10.46' },
  { id: 'att-19', studentId: 'std-3', studentName: 'Gloire Mwamba', className: '6ème Primaire A', date: '2026-06-19', time: '07:11', status: 'Present', verifiedBy: 'Fingerprint', deviceIp: '192.168.10.45' },
  { id: 'att-20', studentId: 'std-4', studentName: 'Sarah Maloba', className: '3ème Humanités Scientifique', date: '2026-06-19', time: '07:19', status: 'Present', verifiedBy: 'Fingerprint', deviceIp: '192.168.10.46' }
];

const mockGrades: any[] = [
  { id: 'grd-1', studentId: 'std-1', studentName: 'Jean-Pierre Kabange Jr', className: '6ème Primaire A', subject: 'Mathématiques', examName: 'Examen de Fin de Trimestre', marks: 88, maxMarks: 100, comment: 'Excellent travail, très attentif en classe.', term: 'Deuxième Trimestre' },
  { id: 'grd-2', studentId: 'std-1', studentName: 'Jean-Pierre Kabange Jr', className: '6ème Primaire A', subject: 'Physique', examName: 'Devoir de Contrôle', marks: 82, maxMarks: 100, comment: 'Bonne participation', term: 'Deuxième Trimestre' },
  { id: 'grd-3', studentId: 'std-2', studentName: 'Antoinette Kabasele', className: '3ème Humanités Scientifique', subject: 'Mathématiques', examName: 'Examen de Fin de Trimestre', marks: 45, maxMarks: 100, comment: 'Des difficultés en algèbre. À encourager.', term: 'Deuxième Trimestre' },
  { id: 'grd-4', studentId: 'std-2', studentName: 'Antoinette Kabasele', className: '3ème Humanités Scientifique', subject: 'Physique', examName: 'Examen de Fin de Trimestre', marks: 51, maxMarks: 100, comment: 'Doit redoubler d\'efforts.', term: 'Deuxième Trimestre' },
  { id: 'grd-5', studentId: 'std-3', studentName: 'Gloire Mwamba', className: '6ème Primaire A', subject: 'Mathématiques', examName: 'Examen de Fin de Trimestre', marks: 79, maxMarks: 100, comment: 'Résultats satisfaisants.', term: 'Deuxième Trimestre' },
  { id: 'grd-6', studentId: 'std-4', studentName: 'Sarah Maloba', className: '3ème Humanités Scientifique', subject: 'Mathématiques', examName: 'Examen de Fin de Trimestre', marks: 63, maxMarks: 100, comment: 'Peut faire mieux en se concentrant.', term: 'Deuxième Trimestre' }
];

const mockMessages: any[] = [
  { id: 'msg-1', senderId: 'usr-parent', senderName: 'Dieudonné Kabange (Parent)', senderRole: 'Parent', receiverId: 'usr-teacher', receiverName: 'Prof. Jean-Pierre Tshibangu', content: 'Bonjour Professeur, je voulais savoir si Jean-Pierre s\'améliore en mathématiques.', timestamp: '2026-06-25 14:20' },
  { id: 'msg-2', senderId: 'usr-teacher', senderName: 'Prof. Jean-Pierre Tshibangu', senderRole: 'Teacher', receiverId: 'usr-parent', receiverName: 'Papa Dieudonné Kabange', content: 'Bonjour Monsieur Kabange. Oui, Jean-Pierre est très appliqué. Son dernier score est de 88/100.', timestamp: '2026-06-25 15:05' },
  { id: 'msg-3', senderId: 'usr-director', senderName: 'Mme Marie-Claire Kabongo', senderRole: 'School Director', groupId: 'grp-1', content: 'Chers parents et enseignants, bienvenue dans le groupe d\'échange de la 6ème Primaire A.', timestamp: '2026-06-25 09:30' },
  { id: 'msg-4', senderId: 'usr-parent', senderName: 'Dieudonné Kabange (Parent)', senderRole: 'Parent', groupId: 'grp-1', content: 'Merci beaucoup Mme la Directrice pour cette initiative facilitant notre suivi !', timestamp: '2026-06-25 10:02' }
];

const mockGroups: any[] = [
  {
    id: 'grp-1',
    name: 'Conseil de Classe - 6ème A',
    description: 'Groupe de discussion général pour la 6ème Primaire A (Direction, Enseignants et Parents)',
    members: ['usr-director', 'usr-teacher', 'usr-parent'],
    createdBy: 'usr-director',
    createdAt: '2026-06-25 09:00'
  },
  {
    id: 'grp-2',
    name: 'Comité de Direction',
    description: 'Discussion privée de coordination pédagogique',
    members: ['usr-director', 'usr-teacher', 'usr-admin'],
    createdBy: 'usr-director',
    createdAt: '2026-06-24 10:15'
  }
];

const mockNotifications: any[] = [
  { id: 'ntf-1', type: 'SMS', recipient: '+243 899 765 432', title: 'Présence Élève', content: 'Votre enfant Jean-Pierre Kabange Jr est arrivé à l\'école à 07:12 AM (Vérifié par Empreinte Digitale).', timestamp: '2026-06-25 07:13', status: 'Delivered' },
  { id: 'ntf-2', type: 'In-App', recipient: 'parent@edusmart.cd', title: 'Publication Résultats', content: 'Les résultats de l\'Examen de Fin de 2ème Trimestre sont désormais publiés pour Jean-Pierre Kabange Jr.', timestamp: '2026-06-24 16:30', status: 'Sent' },
  { id: 'ntf-3', type: 'SMS', recipient: '+243 821 112 233', title: 'Alerte Absence', content: 'Alerte: Antoinette Kabasele est signalée ABSENTE aujourd\'hui à 08:30 AM.', timestamp: '2026-06-24 08:35', status: 'Delivered' }
];

const mockAuditLogs: any[] = [
  { id: 'log-1', userId: 'usr-director', userName: 'Marie-Claire Kabongo', role: 'School Director', action: 'Connexion réussie au portail', ipAddress: '197.242.144.10', timestamp: '2026-06-26 08:15' },
  { id: 'log-2', userId: 'usr-teacher', userName: 'Jean-Pierre Tshibangu', role: 'Teacher', action: 'Simulation d\'empreinte - ID std-1', ipAddress: '192.168.1.12', timestamp: '2026-06-26 08:32' }
];

const mockSchedules: any[] = [
  {
    id: 'sch-1',
    className: '6ème Primaire A',
    subject: 'Mathématiques',
    teacherId: 'usr-teacher',
    teacherName: 'Prof. Jean-Pierre Tshibangu',
    dayOfWeek: 'Lundi',
    startTime: '08:00',
    endTime: '09:30',
    room: 'Local A1'
  },
  {
    id: 'sch-2',
    className: '3ème Humanités Scientifique',
    subject: 'Physique',
    teacherId: 'usr-teacher',
    teacherName: 'Prof. Jean-Pierre Tshibangu',
    dayOfWeek: 'Mardi',
    startTime: '10:00',
    endTime: '11:30',
    room: 'Laboratoire de Physique'
  },
  {
    id: 'sch-3',
    className: '6ème Primaire A',
    subject: 'Algèbre',
    teacherId: 'usr-teacher',
    teacherName: 'Prof. Jean-Pierre Tshibangu',
    dayOfWeek: 'Mercredi',
    startTime: '13:00',
    endTime: '14:30',
    room: 'Local A1'
  },
  {
    id: 'sch-4',
    className: '3ème Humanités Scientifique',
    subject: 'Mathématiques',
    teacherId: 'usr-teacher',
    teacherName: 'Prof. Jean-Pierre Tshibangu',
    dayOfWeek: 'Jeudi',
    startTime: '08:00',
    endTime: '09:30',
    room: 'Local B3'
  },
  {
    id: 'sch-5',
    className: '6ème Primaire A',
    subject: 'Géométrie',
    teacherId: 'usr-teacher',
    teacherName: 'Prof. Jean-Pierre Tshibangu',
    dayOfWeek: 'Vendredi',
    startTime: '08:00',
    endTime: '09:30',
    room: 'Local A1'
  }
];

const mockLessonReports: any[] = [
  {
    id: 'rep-1',
    teacherId: 'usr-teacher',
    teacherName: 'Prof. Jean-Pierre Tshibangu',
    date: '2026-06-25',
    time: '08:00 - 09:30',
    subject: 'Mathématiques',
    className: '6ème Primaire A',
    lesson: 'Résolution des équations du premier degré',
    activityDone: 'Explication théorique suivie d\'exercices individuels sur ardoise.',
    timestamp: '2026-06-25 09:45'
  },
  {
    id: 'rep-2',
    teacherId: 'usr-teacher',
    teacherName: 'Prof. Jean-Pierre Tshibangu',
    date: '2026-06-24',
    time: '10:00 - 11:30',
    subject: 'Physique',
    className: '3ème Humanités Scientifique',
    lesson: 'Optique géométrique - Réflexion',
    activityDone: 'Expérience pratique avec miroirs et lasers de poche.',
    timestamp: '2026-06-24 11:40'
  }
];

// Helper to push Audit Logs
function addAuditLog(userId: string, userName: string, role: string, action: string, req: express.Request) {
  const ip = req.headers['x-forwarded-for'] as string || req.socket.remoteAddress || '127.0.0.1';
  mockAuditLogs.unshift({
    id: `log-${Date.now()}`,
    userId,
    userName,
    role,
    action,
    ipAddress: ip.replace('::ffff:', ''),
    timestamp: new Date().toISOString().replace('T', ' ').substring(0, 16)
  });
}

// ==========================================
// REST API ENDPOINTS
// ==========================================

// Auth Endpoint
app.post('/api/auth/login', (req, res) => {
  const { username, password } = req.body;
  const user = mockUsers.find(u => u.username === username);
  if (user) {
    addAuditLog(user.id, user.fullName, user.role, 'Connexion au tableau de bord', req);
    res.json({ success: true, user });
  } else {
    res.status(401).json({ success: false, message: 'Identifiants incorrects. Veuillez réessayer.' });
  }
});

// Students Endpoint
app.get('/api/students', (req, res) => {
  res.json(mockStudents);
});

app.post('/api/students', (req, res) => {
  const newStudent = {
    id: `std-${mockStudents.length + 1}`,
    admissionNumber: `ES-2026-${String(mockStudents.length + 50).padStart(4, '0')}`,
    fullName: req.body.fullName,
    gender: req.body.gender || 'M',
    dateOfBirth: req.body.dateOfBirth || '2015-01-01',
    address: req.body.address || 'Kinshasa, DRC',
    className: req.body.className || '6ème Primaire A',
    photo: req.body.photo || 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=150',
    parentId: 'usr-parent',
    parentName: req.body.parentName || 'Papa Dieudonné Kabange',
    parentPhone: req.body.parentPhone || '+243 899 765 432',
    parentEmail: req.body.parentEmail || 'parent@edusmart.cd',
    fingerprintId: `FP-${Math.floor(1000 + Math.random() * 9000)}`,
    fingerprintRegisteredAt: new Date().toISOString().replace('T', ' ').substring(0, 16),
    attendanceSummary: { present: 0, late: 0, absent: 0, excused: 0 },
    performanceSummary: { averageMark: 0, rank: mockStudents.length + 1, totalStudents: mockStudents.length + 1 },
    isStarred: false,
    tuitionFee: 600,
    paidAmount: 0,
    balance: 600,
    isFinanciallyCleared: false
  };
  mockStudents.push(newStudent);
  addAuditLog('usr-director', 'Mme Marie-Claire Kabongo', 'School Director', `Enregistrement de l'élève ${newStudent.fullName}`, req);
  res.json({ success: true, student: newStudent });
});

app.put('/api/students/:id', (req, res) => {
  const { id } = req.params;
  const idx = mockStudents.findIndex(s => s.id === id);
  if (idx !== -1) {
    mockStudents[idx] = { ...mockStudents[idx], ...req.body };
    
    // Recalculate balance and clearance status if financial fields are updated
    const fee = mockStudents[idx].tuitionFee !== undefined ? mockStudents[idx].tuitionFee : 600;
    const paid = mockStudents[idx].paidAmount !== undefined ? mockStudents[idx].paidAmount : 0;
    mockStudents[idx].tuitionFee = fee;
    mockStudents[idx].paidAmount = paid;
    mockStudents[idx].balance = Math.max(0, fee - paid);
    mockStudents[idx].isFinanciallyCleared = (mockStudents[idx].balance <= 0);

    addAuditLog('usr-director', 'Mme Marie-Claire Kabongo', 'School Director', `Mise à jour du profil de l'élève ${mockStudents[idx].fullName}`, req);
    res.json({ success: true, student: mockStudents[idx] });
  } else {
    res.status(404).json({ success: false, message: 'Élève non trouvé' });
  }
});

app.post('/api/students/bulk-update-class', (req, res) => {
  const { studentIds, className } = req.body;
  if (!studentIds || !Array.isArray(studentIds) || !className) {
    return res.status(400).json({ success: false, message: 'Données invalides' });
  }
  let updatedCount = 0;
  studentIds.forEach(id => {
    const idx = mockStudents.findIndex(s => s.id === id);
    if (idx !== -1) {
      mockStudents[idx].className = className;
      updatedCount++;
    }
  });
  
  if (updatedCount > 0) {
    addAuditLog('usr-director', 'Mme Marie-Claire Kabongo', 'School Director', `Mise à jour groupée de la classe pour ${updatedCount} élèves vers ${className}`, req);
  }
  
  res.json({ success: true, updatedCount, students: mockStudents });
});

// Payments & Finance Endpoints
app.get('/api/payments', (req, res) => {
  res.json(mockPayments);
});

app.post('/api/payments/pay', (req, res) => {
  const { studentId, amount, paymentMethod, parentName } = req.body;
  const student = mockStudents.find(s => s.id === studentId);
  if (!student) {
    return res.status(404).json({ success: false, message: "Élève non trouvé" });
  }
  const payAmount = parseFloat(amount);
  if (isNaN(payAmount) || payAmount <= 0) {
    return res.status(400).json({ success: false, message: "Montant de paiement invalide" });
  }

  student.paidAmount = (student.paidAmount || 0) + payAmount;
  student.balance = Math.max(0, (student.tuitionFee || 600) - student.paidAmount);
  student.isFinanciallyCleared = (student.balance <= 0);

  const now = new Date();
  const dateStr = now.toISOString().replace('T', ' ').substring(0, 16);

  const newPayment = {
    id: `pay-${mockPayments.length + 1}`,
    studentId: student.id,
    studentName: student.fullName,
    className: student.className,
    parentName: parentName || student.parentName || 'Parent',
    amount: payAmount,
    paymentMethod: paymentMethod || 'Carte Bancaire',
    date: dateStr,
    refNumber: `TXN-${Math.floor(10000000 + Math.random() * 90000000)}`
  };

  mockPayments.unshift(newPayment);

  addAuditLog('usr-parent', parentName || student.parentName, 'Parent', `Paiement frais scolaires de ${payAmount} USD pour ${student.fullName}`, req);

  // Send an in-app and SMS notification to parent confirming receipt
  const ntfId = `ntf-${mockNotifications.length + 1}`;
  mockNotifications.unshift({
    id: ntfId,
    type: 'SMS',
    recipient: student.parentPhone,
    title: 'Recu de Paiement (EduSmart)',
    content: `Merci! Paiement de ${payAmount} USD bien reçu pour ${student.fullName}. Ref: ${newPayment.refNumber}. Nouveau solde: ${student.balance} USD.`,
    timestamp: dateStr,
    status: 'Delivered'
  });

  res.json({ success: true, payment: newPayment, student });
});

// Teachers Endpoint
app.get('/api/teachers', (req, res) => {
  res.json(mockTeachers);
});

// Attendance Endpoint
app.get('/api/attendance', (req, res) => {
  res.json(mockAttendance);
});

// Simulate Fingerprint Scan trigger
app.post('/api/attendance/simulate-scan', (req, res) => {
  const { studentId, status } = req.body; // status: Present, Late, Absent, Excused
  const student = mockStudents.find(s => s.id === studentId);
  if (!student) {
    return res.status(404).json({ success: false, message: 'Élève non trouvé pour l\'empreinte donnée' });
  }

  // Financial clearance check
  if (student.isFinanciallyCleared === false) {
    return res.status(403).json({
      success: false,
      message: `ACCÈS REFUSÉ : L'élève ${student.fullName} n'est pas en règle de paiement. Solde restant dû : ${student.balance} USD. Veuillez régulariser sa situation financière pour autoriser l'accès.`
    });
  }

  const now = new Date();
  const timeStr = now.toTimeString().substring(0, 5); // HH:MM
  const dateStr = now.toISOString().substring(0, 10); // YYYY-MM-DD

  // Check if already registered today
  const existingIndex = mockAttendance.findIndex(a => a.studentId === studentId && a.date === dateStr);
  if (existingIndex !== -1) {
    return res.status(400).json({ success: false, message: `L'empreinte de ${student.fullName} a déjà été numérisée aujourd'hui à ${mockAttendance[existingIndex].time}.` });
  }

  const newRecord = {
    id: `att-${mockAttendance.length + 1}`,
    studentId,
    studentName: student.fullName,
    className: student.className,
    date: dateStr,
    time: timeStr,
    status: status || 'Present',
    verifiedBy: 'Fingerprint',
    deviceIp: `192.168.10.${10 + Math.floor(Math.random() * 50)}`
  };

  mockAttendance.unshift(newRecord);

  // Update Student Summary counters
  if (status === 'Present') student.attendanceSummary.present++;
  else if (status === 'Late') student.attendanceSummary.late++;
  else if (status === 'Absent') student.attendanceSummary.absent++;
  else if (status === 'Excused') student.attendanceSummary.excused++;

  // Trigger simulated messaging alerts (SMS & In-App)
  const smsMessage = {
    id: `ntf-${mockNotifications.length + 1}`,
    type: 'SMS',
    recipient: student.parentPhone,
    title: 'Présence Élève (EduSmart)',
    content: `Votre enfant ${student.fullName} est arrivé à l'école à ${timeStr} [Statut: ${status || 'Présent'}]. Vérifié par Empreinte Digitale Securisée.`,
    timestamp: `${dateStr} ${timeStr}`,
    status: 'Delivered'
  };

  const inAppMessage = {
    id: `ntf-${mockNotifications.length + 2}`,
    type: 'In-App',
    recipient: student.parentEmail,
    title: 'Notification d\'arrivée',
    content: `Alerte présence: ${student.fullName} est arrivé dans son local de cours (${student.className}) à ${timeStr}. Emplacement: Appareil principal.`,
    timestamp: `${dateStr} ${timeStr}`,
    status: 'Sent'
  };

  mockNotifications.unshift(smsMessage);
  mockNotifications.unshift(inAppMessage);

  addAuditLog('usr-teacher', 'Prof. Jean-Pierre Tshibangu', 'Teacher', `Numérisation empreinte réussie pour ${student.fullName} (Statut: ${status || 'Present'})`, req);

  res.json({
    success: true,
    record: newRecord,
    student,
    notifications: [smsMessage, inAppMessage]
  });
});

// Grades Endpoint
app.get('/api/grades', (req, res) => {
  res.json(mockGrades);
});

app.post('/api/grades', (req, res) => {
  const { studentId, subject, examName, marks, maxMarks, comment, term } = req.body;
  const student = mockStudents.find(s => s.id === studentId);
  if (!student) {
    return res.status(404).json({ success: false, message: 'Élève non trouvé' });
  }

  const newGrade = {
    id: `grd-${mockGrades.length + 1}`,
    studentId,
    studentName: student.fullName,
    className: student.className,
    subject,
    examName,
    marks: Number(marks),
    maxMarks: Number(maxMarks),
    comment: comment || '',
    term: term || 'Deuxième Trimestre'
  };

  mockGrades.push(newGrade);

  // Recalculate average grade for display
  const studentGrades = mockGrades.filter(g => g.studentId === studentId);
  const total = studentGrades.reduce((sum, g) => sum + (g.marks / g.maxMarks) * 100, 0);
  student.performanceSummary.averageMark = parseFloat((total / studentGrades.length).toFixed(1));

  // Trigger parent notification
  const gradeNtf = {
    id: `ntf-${mockNotifications.length + 1}`,
    type: 'In-App',
    recipient: student.parentEmail,
    title: 'Nouvelle note publiée',
    content: `Une note de ${marks}/${maxMarks} a été encodée en ${subject} (${examName}) pour ${student.fullName}.`,
    timestamp: new Date().toISOString().replace('T', ' ').substring(0, 16),
    status: 'Sent'
  };
  mockNotifications.unshift(gradeNtf);

  addAuditLog('usr-teacher', 'Prof. Jean-Pierre Tshibangu', 'Teacher', `Publication de note en ${subject} pour ${student.fullName}`, req);

  res.json({ success: true, grade: newGrade, student });
});

// Direct & Group Messages Endpoints
app.get('/api/users', (req, res) => {
  const allUsers = [...mockUsers];
  
  // Scan mockStudents to find any parents not in mockUsers and include them
  mockStudents.forEach(std => {
    if (std.parentId && !allUsers.some(u => u.id === std.parentId)) {
      allUsers.push({
        id: std.parentId,
        username: std.parentId.replace('usr-', ''),
        fullName: std.parentName + ' (Parent)',
        role: 'Parent',
        email: std.parentEmail || 'parent@edusmart.cd',
        phone: std.parentPhone || '+243 000 000 000',
        avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150'
      });
    }
  });
  res.json(allUsers);
});

app.get('/api/groups', (req, res) => {
  res.json(mockGroups);
});

app.post('/api/groups', (req, res) => {
  const { name, description, members, createdBy } = req.body;
  if (!name || !members || !members.length) {
    return res.status(400).json({ error: 'Name and members are required' });
  }
  const newGroup = {
    id: `grp-${mockGroups.length + 1}`,
    name,
    description: description || '',
    members,
    createdBy: createdBy || 'usr-admin',
    createdAt: new Date().toISOString().replace('T', ' ').substring(0, 16)
  };
  mockGroups.push(newGroup);
  
  res.json({ success: true, group: newGroup });
});

app.get('/api/messages', (req, res) => {
  res.json(mockMessages);
});

app.post('/api/messages', (req, res) => {
  const { senderId, senderName, senderRole, receiverId, receiverName, groupId, content } = req.body;
  const newMsg = {
    id: `msg-${mockMessages.length + 1}`,
    senderId,
    senderName,
    senderRole,
    receiverId: receiverId || undefined,
    receiverName: receiverName || undefined,
    groupId: groupId || undefined,
    content,
    timestamp: new Date().toISOString().replace('T', ' ').substring(0, 16)
  };
  mockMessages.push(newMsg);
  res.json({ success: true, message: newMsg });
});

// Notifications Endpoint
app.get('/api/notifications', (req, res) => {
  res.json(mockNotifications);
});

// Audit Logs Endpoint
app.get('/api/logs', (req, res) => {
  res.json(mockAuditLogs);
});

// Class Schedules Endpoints
app.get('/api/schedules', (req, res) => {
  res.json(mockSchedules);
});

app.post('/api/schedules', (req, res) => {
  const { className, subject, teacherId, dayOfWeek, startTime, endTime, room } = req.body;
  const teacher = mockUsers.find(u => u.id === teacherId) || mockTeachers.find(t => t.id === teacherId);
  const teacherName = teacher ? teacher.fullName : 'Enseignant';

  const newSchedule = {
    id: `sch-${Date.now()}`,
    className,
    subject,
    teacherId,
    teacherName,
    dayOfWeek,
    startTime,
    endTime,
    room: room || 'Non assignée'
  };

  mockSchedules.push(newSchedule);
  
  // Create audit log
  addAuditLog('usr-director', 'Mme Marie-Claire Kabongo', 'School Director', `Assignation de cours : ${subject} en ${className} pour ${teacherName}`, req);

  res.json({ success: true, schedule: newSchedule });
});

app.delete('/api/schedules/:id', (req, res) => {
  const { id } = req.params;
  const idx = mockSchedules.findIndex(s => s.id === id);
  if (idx !== -1) {
    const deleted = mockSchedules[idx];
    mockSchedules.splice(idx, 1);
    addAuditLog('usr-director', 'Mme Marie-Claire Kabongo', 'School Director', `Suppression de l'assignation de cours : ${deleted.subject} (${deleted.className})`, req);
    res.json({ success: true });
  } else {
    res.status(404).json({ success: false, message: 'Assignation non trouvée' });
  }
});

// Lesson Reports (Fiches de cours) Endpoints
app.get('/api/lesson-reports', (req, res) => {
  res.json(mockLessonReports);
});

app.post('/api/lesson-reports', (req, res) => {
  const { teacherId, teacherName, date, time, subject, className, lesson, activityDone } = req.body;
  const newReport = {
    id: `rep-${Date.now()}`,
    teacherId,
    teacherName,
    date: date || new Date().toISOString().substring(0, 10),
    time,
    subject,
    className,
    lesson,
    activityDone,
    timestamp: new Date().toISOString().replace('T', ' ').substring(0, 16)
  };

  mockLessonReports.unshift(newReport);

  // Create audit log
  addAuditLog(teacherId, teacherName, 'Teacher', `Soumission du rapport de cours en ${subject} (${className}) - ${lesson}`, req);

  res.json({ success: true, report: newReport });
});

// ==========================================
// GEMINI INTELLIGENT ROUTING
// ==========================================

// AI Feature 1: Lesson Plan Generator
app.post('/api/ai/lesson-plan', async (req, res) => {
  const { subject, gradeClass, topic, durationMinutes } = req.body;

  if (!geminiApiKey) {
    return res.status(403).json({
      success: false,
      message: 'La clé API Gemini n\'est pas configurée dans les variables d\'environnement.'
    });
  }

  try {
    const prompt = `Générer un plan de leçon (Lesson Plan) détaillé en français pour le système éducatif en République Démocratique du Congo (RDC).
Sujet: ${subject}
Niveau/Classe: ${gradeClass}
Sujet spécifique: ${topic}
Durée: ${durationMinutes} minutes

Veuillez retourner UNIQUEMENT un objet JSON structuré respectant exactement le schéma suivant :
{
  "objectives": ["Objectif 1", "Objectif 2", "Objectif 3"],
  "materials": ["Matériel pédagogique 1", "Matériel pédagogique 2"],
  "introduction": "Résumé de l'introduction et de la motivation en classe",
  "activities": ["Étape 1 de l'activité avec minutage", "Étape 2 de l'activité"],
  "examples": ["Exemple concret 1", "Exemple concret 2"],
  "exercises": ["Exercice d'application 1", "Exercice d'application 2"],
  "assessment": "Méthode d'évaluation en fin de cours",
  "homework": "Travail à domicile / Devoir proposé"
}
`;

    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            objectives: { type: Type.ARRAY, items: { type: Type.STRING } },
            materials: { type: Type.ARRAY, items: { type: Type.STRING } },
            introduction: { type: Type.STRING },
            activities: { type: Type.ARRAY, items: { type: Type.STRING } },
            examples: { type: Type.ARRAY, items: { type: Type.STRING } },
            exercises: { type: Type.ARRAY, items: { type: Type.STRING } },
            assessment: { type: Type.STRING },
            homework: { type: Type.STRING }
          },
          required: ['objectives', 'materials', 'introduction', 'activities', 'examples', 'exercises', 'assessment', 'homework']
        }
      }
    });

    const responseText = response.text || '{}';
    const parsedPlan = JSON.parse(responseText.trim());

    addAuditLog('usr-teacher', 'Prof. Jean-Pierre Tshibangu', 'Teacher', `Génération IA d'un plan de leçon pour ${subject} - ${topic}`, req);

    res.json({
      success: true,
      plan: parsedPlan
    });

  } catch (error: any) {
    console.error('Gemini Lesson Plan error:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la génération du plan par l\'intelligence artificielle : ' + error.message
    });
  }
});

// AI Feature 2: Student Performance Analyst
app.post('/api/ai/student-analysis', async (req, res) => {
  const { studentId } = req.body;
  const student = mockStudents.find(s => s.id === studentId);
  if (!student) {
    return res.status(404).json({ success: false, message: 'Élève non trouvé.' });
  }

  if (!geminiApiKey) {
    return res.status(403).json({
      success: false,
      message: 'La clé API Gemini n\'est pas configurée dans les secrets.'
    });
  }

  try {
    const studentGrades = mockGrades.filter(g => g.studentId === studentId);
    const attendanceSummary = student.attendanceSummary;
    const totalDays = attendanceSummary.present + attendanceSummary.late + attendanceSummary.absent + attendanceSummary.excused;
    const attendanceRate = totalDays > 0 ? parseFloat(((attendanceSummary.present + attendanceSummary.late) / totalDays * 100).toFixed(1)) : 100;

    const gradesText = studentGrades.map(g => `${g.subject} (${g.examName}): ${g.marks}/${g.maxMarks} - Commentaire: ${g.comment || ''}`).join('\n');

    const prompt = `Vous êtes un analyste de performance scolaire chevronné pour les écoles en République Démocratique du Congo.
Veuillez analyser les données suivantes pour l'élève :

Nom: ${student.fullName}
Classe: ${student.className}
Taux de Présence: ${attendanceRate}% (Détail: Présent ${attendanceSummary.present} fois, En Retard ${attendanceSummary.late} fois, Absent ${attendanceSummary.absent} fois)
Moyenne Générale Actuelle: ${student.performanceSummary.averageMark}%

Notes récentes par matière:
${gradesText}

Veuillez évaluer de manière rigoureuse :
1. Le score de risque global de l'élève ('Low', 'Medium', 'High') en corrélant son assiduité (présence) et ses notes.
2. Détecter les matières faibles.
3. Rédiger des recommandations personnalisées pour l'enseignant, le parent (Papa/Maman en français de RDC) et l'élève lui-même.

Retournez UNIQUEMENT un objet JSON structuré respectant exactement le schéma suivant :
{
  "studentName": "${student.fullName}",
  "attendanceRate": ${attendanceRate},
  "averageGrade": ${student.performanceSummary.averageMark},
  "riskScore": "High" ou "Medium" ou "Low",
  "weakSubjects": ["Matière 1", "Matière 2"],
  "attendanceCorrelation": "Analyse de la corrélation entre les retards/absences et les résultats",
  "recommendations": {
    "teacher": ["Recommandation 1 pour l'enseignant", "Recommandation 2"],
    "parent": ["Recommandation 1 pour le parent en RDC", "Recommandation 2"],
    "student": ["Recommandation 1 pour l'élève", "Recommandation 2"]
  }
}
`;

    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            studentName: { type: Type.STRING },
            attendanceRate: { type: Type.NUMBER },
            averageGrade: { type: Type.NUMBER },
            riskScore: { type: Type.STRING },
            weakSubjects: { type: Type.ARRAY, items: { type: Type.STRING } },
            attendanceCorrelation: { type: Type.STRING },
            recommendations: {
              type: Type.OBJECT,
              properties: {
                teacher: { type: Type.ARRAY, items: { type: Type.STRING } },
                parent: { type: Type.ARRAY, items: { type: Type.STRING } },
                student: { type: Type.ARRAY, items: { type: Type.STRING } }
              },
              required: ['teacher', 'parent', 'student']
            }
          },
          required: ['studentName', 'attendanceRate', 'averageGrade', 'riskScore', 'weakSubjects', 'attendanceCorrelation', 'recommendations']
        }
      }
    });

    const responseText = response.text || '{}';
    const parsedAnalysis = JSON.parse(responseText.trim());

    addAuditLog('usr-teacher', 'Prof. Jean-Pierre Tshibangu', 'Teacher', `Génération d'analyse IA pour ${student.fullName}`, req);

    res.json({
      success: true,
      analysis: parsedAnalysis
    });

  } catch (error: any) {
    console.error('Gemini Student Analysis error:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de l\'analyse par l\'intelligence artificielle : ' + error.message
    });
  }
});

// ==========================================
// STATIC VITE FILES SERVING & ROUTING
// ==========================================

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`EduSmart Congo backend running on port ${PORT}`);
  });
}

startServer();
