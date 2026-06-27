/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Users,
  GraduationCap,
  Calendar,
  Sparkles,
  Star,
  BookOpen,
  MessageSquare,
  Bell,
  Shield,
  Search,
  Plus,
  Fingerprint,
  FileText,
  Activity,
  Send,
  Sliders,
  CheckCircle,
  Check,
  Clock,
  AlertTriangle,
  User,
  LogOut,
  MapPin,
  RefreshCw,
  TrendingUp,
  UserCheck,
  FileDown,
  Info,
  Database,
  DollarSign,
  Receipt,
  Printer,
  Coins,
  CreditCard,
  Sun,
  Moon
} from 'lucide-react';
import DatabaseSchemaViewer from './components/DatabaseSchemaViewer';
import WhatsAppClone from './components/WhatsAppClone';
import { jsPDF } from 'jspdf';
import EmojiPicker from 'emoji-picker-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  BarChart,
  Bar,
  LineChart,
  Line
} from 'recharts';
import {
  User as UserType,
  Student as StudentType,
  AttendanceRecord,
  Grade,
  Message,
  NotificationSim,
  AuditLog,
  LessonPlanResponse,
  PerformanceAnalysisResponse,
  ClassSchedule,
  LessonReport,
  PaymentReceipt,
  ChatGroup
} from './types';

interface TrendDataPoint {
  date: string;
  fullDate: string;
  Present: number;
  Late: number;
  Absent: number;
  Excused: number;
  rate: number;
}

const getAttendanceTrendData = (attendanceRecords: AttendanceRecord[]): TrendDataPoint[] => {
  if (!attendanceRecords || attendanceRecords.length === 0) {
    return [];
  }
  
  // Find all unique dates in the logs
  const uniqueDates = Array.from(new Set(attendanceRecords.map(r => r.date))).sort();
  // Keep the last 7 calendar days of records
  const last7Dates = uniqueDates.slice(-7);

  return last7Dates.map(dateStr => {
    const dayRecords = attendanceRecords.filter(r => r.date === dateStr);
    const present = dayRecords.filter(r => r.status === 'Present').length;
    const late = dayRecords.filter(r => r.status === 'Late').length;
    const absent = dayRecords.filter(r => r.status === 'Absent').length;
    const excused = dayRecords.filter(r => r.status === 'Excused').length;
    
    const activeStudentsCount = present + late + absent + excused;
    const attendanceRate = activeStudentsCount > 0 
      ? Math.round(((present + late) / activeStudentsCount) * 100) 
      : 100;

    let formattedDate = dateStr;
    try {
      const parts = dateStr.split('-');
      if (parts.length === 3) {
        const day = parts[2];
        const monthNum = parts[1];
        const months = ["Janv", "Févr", "Mars", "Avril", "Mai", "Juin", "Juil", "Août", "Sept", "Oct", "Nov", "Déc"];
        const monthIndex = parseInt(monthNum, 10) - 1;
        const monthName = months[monthIndex] || monthNum;
        formattedDate = `${day} ${monthName}`;
      }
    } catch (e) {}

    return {
      date: formattedDate,
      fullDate: dateStr,
      Present: present,
      Late: late,
      Absent: absent,
      Excused: excused,
      rate: attendanceRate
    };
  });
};

export default function App() {
  // Authentication & Session
  const [currentUser, setCurrentUser] = useState<UserType | null>(null);
  const [loginUsername, setLoginUsername] = useState('director');
  const [loginError, setLoginError] = useState('');
  const [isLoadingAuth, setIsLoadingAuth] = useState(false);

  // App State
  const [students, setStudents] = useState<StudentType[]>([]);
  const [teachers, setTeachers] = useState<any[]>([]);
  const [attendance, setAttendance] = useState<AttendanceRecord[]>([]);
  const [grades, setGrades] = useState<Grade[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [notifications, setNotifications] = useState<NotificationSim[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [schedules, setSchedules] = useState<ClassSchedule[]>([]);
  const [lessonReports, setLessonReports] = useState<LessonReport[]>([]);
  const [payments, setPayments] = useState<PaymentReceipt[]>([]);

  // Chat feature states
  const [groups, setGroups] = useState<ChatGroup[]>([]);
  const [usersList, setUsersList] = useState<any[]>([]);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [activeGroupId, setActiveGroupId] = useState<string | null>(null);
  const [showCreateGroupModal, setShowCreateGroupModal] = useState(false);
  const [newGroupName, setNewGroupName] = useState('');

  // Navigation
  const [currentTab, setCurrentTab] = useState<'dashboard' | 'students' | 'attendance' | 'ai-workspace' | 'grades' | 'database' | 'schedules' | 'finance' | 'chat'>('dashboard');

  // Interactive Filter States
  const [studentSearch, setStudentSearch] = useState('');
  const [classFilter, setClassFilter] = useState('All');
  const [showOnlyStarred, setShowOnlyStarred] = useState(false);
  const [attendanceDateFilter, setAttendanceDateFilter] = useState('');

  // Schedules and Reports state
  const [isAssigningClass, setIsAssigningClass] = useState(false);
  const [isReportingLesson, setIsReportingLesson] = useState(false);
  const [selectedScheduleForReport, setSelectedScheduleForReport] = useState<ClassSchedule | null>(null);

  // Form values
  const [newScheduleForm, setNewScheduleForm] = useState({
    className: '6ème Primaire A',
    subject: 'Mathématiques',
    teacherId: 'usr-teacher',
    dayOfWeek: 'Lundi' as 'Lundi' | 'Mardi' | 'Mercredi' | 'Jeudi' | 'Vendredi' | 'Samedi',
    startTime: '08:00',
    endTime: '09:30',
    room: 'Local A1'
  });

  const [newLessonReportForm, setNewLessonReportForm] = useState({
    time: '08:00 - 09:30',
    subject: 'Mathématiques',
    className: '6ème Primaire A',
    lesson: '',
    activityDone: '',
    date: new Date().toISOString().substring(0, 10)
  });

  // Finance & Payment States
  const [payAmount, setPayAmount] = useState('');
  const [payMethod, setPayMethod] = useState('Mobile Money');
  const [payPhone, setPayPhone] = useState('');
  const [payCardNumber, setPayCardNumber] = useState('');
  const [payCardName, setPayCardName] = useState('');
  const [payCardExpiry, setPayCardExpiry] = useState('');
  const [payCardCvv, setPayCardCvv] = useState('');
  const [selectedReceipt, setSelectedReceipt] = useState<PaymentReceipt | null>(null);
  const [isCheckingSync, setIsCheckingSync] = useState(false);
  const [syncCheckedMsg, setSyncCheckedMsg] = useState('');
  const [isPaying, setIsPaying] = useState(false);
  const [paymentSuccessMsg, setPaymentSuccessMsg] = useState<string | null>(null);
  const [paymentErrorMsg, setPaymentErrorMsg] = useState<string | null>(null);
  const [selectedFinanceStudentId, setSelectedFinanceStudentId] = useState<string>('');
  
  // Theme state
  const [isDarkMode, setIsDarkMode] = useState(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('theme');
      if (saved === 'dark') return true;
      if (saved === 'light') return false;
      return window.matchMedia('(prefers-color-scheme: dark)').matches;
    }
    return false;
  });
  
  // Theme effect
  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
  }, [isDarkMode]);

  const [classReminder, setClassReminder] = useState<{
    schedule: ClassSchedule;
    minutesLeft: number;
    simulated: boolean;
  } | null>(null);

  // Class reminder checker
  useEffect(() => {
    if (!currentUser || currentUser.role !== 'Teacher') {
      setClassReminder(null);
      return;
    }

    const interval = setInterval(() => {
      // Real-time check
      const now = new Date();
      // Translate current day of week to French (Lundi, Mardi, etc.)
      const days = ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'];
      const currentDay = days[now.getDay()];
      const currentHour = now.getHours();
      const currentMinute = now.getMinutes();

      // Find if any class starts in exactly 5 minutes
      const teacherSchedules = schedules.filter(s => s.teacherId === currentUser.id);
      
      for (const sch of teacherSchedules) {
        if (sch.dayOfWeek === currentDay) {
          const [schHour, schMin] = sch.startTime.split(':').map(Number);
          // Calculate time difference in minutes
          const diffMin = (schHour * 60 + schMin) - (currentHour * 60 + currentMinute);
          if (diffMin === 5) {
            setClassReminder({
              schedule: sch,
              minutesLeft: 5,
              simulated: false
            });
            break;
          }
        }
      }
    }, 15000); // Check every 15 seconds

    return () => clearInterval(interval);
  }, [currentUser, schedules]);

  const triggerSimulatedReminder = () => {
    if (!currentUser) return;
    
    // Find any schedule for this teacher
    const teacherSchedules = schedules.filter(s => s.teacherId === currentUser.id);
    const sch = teacherSchedules[0] || {
      id: 'sch-temp',
      className: '6ème Primaire A',
      subject: 'Mathématiques',
      teacherId: currentUser.id,
      teacherName: currentUser.fullName,
      dayOfWeek: 'Lundi',
      startTime: '08:00',
      endTime: '09:30',
      room: 'Local A1'
    };

    setClassReminder({
      schedule: sch,
      minutesLeft: 5,
      simulated: true
    });

    // Also inject a simulation notification into the notifications array
    const simNtf = {
      id: `sim-ntf-${Date.now()}`,
      type: 'In-App' as const,
      recipient: currentUser.email,
      title: 'Rappel de Cours (5 min avant)',
      content: `⚠️ Cours de ${sch.subject} en ${sch.className} commence dans 5 minutes au ${sch.room}. Préparez votre matériel de cours.`,
      timestamp: new Date().toISOString().replace('T', ' ').substring(0, 16),
      status: 'Sent' as const
    };
    setNotifications(prev => [simNtf, ...prev]);
  };

  // Modals & Dynamic Views
  const [selectedStudent, setSelectedStudent] = useState<StudentType | null>(null);
  const [selectedStudentIds, setSelectedStudentIds] = useState<string[]>([]);
  const [bulkClassToAssign, setBulkClassToAssign] = useState<string>('');
  const [bulkFeedback, setBulkFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [isRegisteringStudent, setIsRegisteringStudent] = useState(false);
  const [isAddingGrade, setIsAddingGrade] = useState(false);
  const [selectedChild, setSelectedChild] = useState<StudentType | null>(null);
  const [selectedStudentIdForBulletin, setSelectedStudentIdForBulletin] = useState<string>('');

  // New Student Form State
  const [newStudentForm, setNewStudentForm] = useState({
    fullName: '',
    gender: 'M' as 'M' | 'F',
    dateOfBirth: '2014-06-15',
    address: 'Bandalungwa, Kinshasa, DRC',
    className: '6ème Primaire A',
    parentName: '',
    parentPhone: '+243 ',
    parentEmail: '',
    photo: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=150'
  });

  // New Grade Form State
  const [newGradeForm, setNewGradeForm] = useState({
    studentId: '',
    subject: 'Mathématiques',
    examName: 'Interrogation de Contrôle',
    marks: 75,
    maxMarks: 100,
    comment: '',
    term: 'Deuxième Trimestre' as const
  });

  // Biometric Scan Simulation State
  const [selectedScanStudent, setSelectedScanStudent] = useState('');
  const [scanStatus, setScanStatus] = useState<'Present' | 'Late' | 'Absent' | 'Excused'>('Present');
  const [isScanning, setIsScanning] = useState(false);
  const [scanSuccessMessage, setScanSuccessMessage] = useState('');

  // AI Lesson Plan Generator State
  const [lessonRequest, setLessonRequest] = useState({
    subject: 'Mathématiques',
    gradeClass: '6ème Primaire A',
    topic: 'Les Équations du Premier Degré',
    durationMinutes: 50
  });
  const [lessonPlan, setLessonPlan] = useState<LessonPlanResponse | null>(null);
  const [isGeneratingPlan, setIsGeneratingPlan] = useState(false);
  const [planError, setPlanError] = useState('');

  // AI Student Performance Analysis State
  const [studentAnalysis, setStudentAnalysis] = useState<PerformanceAnalysisResponse | null>(null);
  const [isAnalyzingStudent, setIsAnalyzingStudent] = useState(false);
  const [analysisError, setAnalysisError] = useState('');

  // Parent Message Form
  const [parentMessageText, setParentMessageText] = useState('');
  const [isSendingMessage, setIsSendingMessage] = useState(false);

  // Fetch initial system data
  useEffect(() => {
    fetchData();
  }, []);

  // Sync selected student child when student list or current user updates
  useEffect(() => {
    if (students.length > 0) {
      if (currentUser && currentUser.role === 'Parent') {
        // Find children assigned to this parent
        const child = students.find(s => s.parentId === currentUser.id || s.parentEmail === currentUser.email);
        if (child) {
          setSelectedChild(child);
          setSelectedStudentIdForBulletin(child.id);
        } else {
          // Fallback to first student for demonstration purposes
          setSelectedChild(students[0]);
          setSelectedStudentIdForBulletin(students[0].id);
        }
      } else if (currentUser && currentUser.role === 'Student') {
        const self = students.find(s => s.id === 'std-1');
        if (self) {
          setSelectedChild(self);
          setSelectedStudentIdForBulletin(self.id);
        } else {
          setSelectedStudentIdForBulletin(students[0].id);
        }
      } else {
        // Teachers, Admin, Director: select first student by default
        setSelectedStudentIdForBulletin(students[0].id);
      }
    }
  }, [currentUser, students]);

  const fetchData = async () => {
    try {
      const [resStudents, resTeachers, resAttendance, resGrades, resMessages, resNotifications, resLogs, resSchedules, resReports, resPayments, resUsers, resGroups] = await Promise.all([
        fetch('/api/students').then(r => r.json()),
        fetch('/api/teachers').then(r => r.json()),
        fetch('/api/attendance').then(r => r.json()),
        fetch('/api/grades').then(r => r.json()),
        fetch('/api/messages').then(r => r.json()),
        fetch('/api/notifications').then(r => r.json()),
        fetch('/api/logs').then(r => r.json()),
        fetch('/api/schedules').then(r => r.json()),
        fetch('/api/lesson-reports').then(r => r.json()),
        fetch('/api/payments').then(r => r.json()),
        fetch('/api/users').then(r => r.json()),
        fetch('/api/groups').then(r => r.json()),
      ]);

      setStudents(resStudents);
      setTeachers(resTeachers);
      setAttendance(resAttendance);
      setGrades(resGrades);
      setMessages(resMessages);
      setNotifications(resNotifications);
      setAuditLogs(resLogs);
      setSchedules(resSchedules);
      setLessonReports(resReports);
      setPayments(resPayments);
      setUsersList(resUsers);
      setGroups(resGroups);

      if (resStudents.length > 0 && !selectedScanStudent) {
        setSelectedScanStudent(resStudents[0].id);
      }
    } catch (err) {
      console.error('Error fetching dynamic mock system data:', err);
    }
  };

  // Login handler
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoadingAuth(true);
    setLoginError('');

    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: loginUsername, password: 'password123' })
      });
      const data = await response.json();

      if (data.success) {
        setCurrentUser(data.user);
        // Default views based on roles
        if (data.user.role === 'Teacher') {
          setCurrentTab('ai-workspace');
        } else if (data.user.role === 'Parent' || data.user.role === 'Student') {
          setCurrentTab('dashboard');
        } else {
          setCurrentTab('dashboard');
        }
        fetchData(); // reload log feeds
      } else {
        setLoginError(data.message || 'Identifiants incorrects.');
      }
    } catch (err) {
      setLoginError('Serveur de backend inaccessible. Connexion automatique en mode démo.');
    } finally {
      setIsLoadingAuth(false);
    }
  };

  // Demo Login Quick-Select
  const handleQuickLogin = async (role: string) => {
    const roleToUsernameMap: Record<string, string> = {
      'Super Admin': 'admin',
      'School Director': 'director',
      'Teacher': 'teacher',
      'Parent': 'parent',
      'Student': 'student'
    };
    setLoginUsername(roleToUsernameMap[role]);
    // Auto submit form-like trigger
    setIsLoadingAuth(true);
    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: roleToUsernameMap[role], password: 'password123' })
      });
      const data = await response.json();
      if (data.success) {
        setCurrentUser(data.user);
        if (role === 'Teacher') {
          setCurrentTab('ai-workspace');
        } else {
          setCurrentTab('dashboard');
        }
        fetchData();
      }
    } catch (err) {
      console.error('Demo auth failed', err);
    } finally {
      setIsLoadingAuth(false);
    }
  };

  const handleLogout = () => {
    setCurrentUser(null);
    setSelectedStudent(null);
    setStudentAnalysis(null);
    setLessonPlan(null);
  };

  // Biometric Scan simulator
  const handleSimulateBiometricScan = async () => {
    if (!selectedScanStudent) return;
    setIsScanning(true);
    setScanSuccessMessage('');

    try {
      const response = await fetch('/api/attendance/simulate-scan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ studentId: selectedScanStudent, status: scanStatus })
      });
      const data = await response.json();

      if (data.success) {
        setScanSuccessMessage(`Empreinte validée avec succès pour ${data.student.fullName}! Statut: ${scanStatus}. Alerte SMS envoyée aux parents.`);
        fetchData(); // reload lists and notifications feed
      } else {
        setScanSuccessMessage(`Erreur: ${data.message}`);
      }
    } catch (err) {
      setScanSuccessMessage('Erreur de communication avec le terminal d\'empreinte.');
    } finally {
      setIsScanning(false);
    }
  };

  // AI Lesson Plan generation
  const handleGenerateLessonPlan = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsGeneratingPlan(true);
    setPlanError('');
    setLessonPlan(null);

    try {
      const response = await fetch('/api/ai/lesson-plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(lessonRequest)
      });
      const data = await response.json();
      if (data.success) {
        setLessonPlan(data.plan);
      } else {
        setPlanError(data.message || 'La génération a échoué.');
      }
    } catch (err: any) {
      setPlanError('Serveur ou clé Gemini indisponible actuellement. Veuillez vérifier vos Secrets.');
    } finally {
      setIsGeneratingPlan(false);
    }
  };

  // AI Performance Analysis
  const handleAnalyzeStudent = async (studentId: string) => {
    setIsAnalyzingStudent(true);
    setAnalysisError('');
    setStudentAnalysis(null);

    try {
      const response = await fetch('/api/ai/student-analysis', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ studentId })
      });
      const data = await response.json();
      if (data.success) {
        setStudentAnalysis(data.analysis);
      } else {
        setAnalysisError(data.message || 'L\'analyse a échoué.');
      }
    } catch (err: any) {
      setAnalysisError('Service d\'analyse IA hors-ligne ou clé API absente.');
    } finally {
      setIsAnalyzingStudent(false);
    }
  };

  // Register student
  const handleRegisterStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const response = await fetch('/api/students', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newStudentForm)
      });
      const data = await response.json();
      if (data.success) {
        setIsRegisteringStudent(false);
        // Reset form
        setNewStudentForm({
          fullName: '',
          gender: 'M',
          dateOfBirth: '2014-06-15',
          address: 'Bandalungwa, Kinshasa, DRC',
          className: '6ème Primaire A',
          parentName: '',
          parentPhone: '+243 ',
          parentEmail: '',
          photo: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=150'
        });
        fetchData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Bulk update class
  const handleBulkUpdateClass = async (newClassName: string) => {
    try {
      setBulkFeedback(null);
      const response = await fetch('/api/students/bulk-update-class', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          studentIds: selectedStudentIds,
          className: newClassName
        })
      });
      const data = await response.json();
      if (data.success) {
        setSelectedStudentIds([]);
        setBulkClassToAssign('');
        setBulkFeedback({
          type: 'success',
          message: `Succès : ${data.updatedCount} élève(s) ont été transférés vers la classe "${newClassName}" avec succès.`
        });
        await fetchData();
        // Clear feedback after 5 seconds automatically
        setTimeout(() => setBulkFeedback(null), 5000);
      } else {
        setBulkFeedback({
          type: 'error',
          message: data.message || "Une erreur s'est produite lors du transfert."
        });
      }
    } catch (err) {
      console.error(err);
      setBulkFeedback({
        type: 'error',
        message: "Impossible de contacter le serveur pour effectuer le transfert."
      });
    }
  };

  // Toggle Star / Favorite status
  const handleToggleStar = async (studentId: string, currentStarred: boolean) => {
    try {
      const response = await fetch(`/api/students/${studentId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isStarred: !currentStarred })
      });
      const data = await response.json();
      if (data.success) {
        await fetchData();
        // If the toggled student is the currently selected student, update selectedStudent state as well
        if (selectedStudent && selectedStudent.id === studentId) {
          setSelectedStudent(prev => prev ? { ...prev, isStarred: !currentStarred } : null);
        }
      }
    } catch (err) {
      console.error("Erreur lors de la mise à jour du statut favori:", err);
    }
  };

  // Submit Tuition Fee payment
  const handlePayTuition = async (studentId: string) => {
    if (!payAmount || parseFloat(payAmount) <= 0) {
      setPaymentErrorMsg("Veuillez saisir un montant valide supérieur à 0.");
      return;
    }
    setIsPaying(true);
    setPaymentSuccessMsg(null);
    setPaymentErrorMsg(null);
    try {
      const response = await fetch('/api/payments/pay', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          studentId,
          amount: payAmount,
          paymentMethod: payMethod,
          parentName: currentUser.fullName
        })
      });
      const data = await response.json();
      if (data.success) {
        setPaymentSuccessMsg(`Félicitations ! Un paiement de ${payAmount} USD a été enregistré avec succès.`);
        setPayAmount('');
        setPayPhone('');
        setPayCardNumber('');
        setPayCardName('');
        setPayCardExpiry('');
        setPayCardCvv('');
        setSelectedReceipt(data.payment); // Auto open receipt modal for viewing & printing
        await fetchData();
      } else {
        setPaymentErrorMsg(data.message || "Erreur de paiement.");
      }
    } catch (err) {
      console.error("Erreur de paiement:", err);
      setPaymentErrorMsg("Erreur de communication avec le serveur.");
    } finally {
      setIsPaying(false);
    }
  };

  // Add Grade
  const handleAddGrade = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const response = await fetch('/api/grades', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newGradeForm)
      });
      const data = await response.json();
      if (data.success) {
        setIsAddingGrade(false);
        setNewGradeForm({
          studentId: '',
          subject: 'Mathématiques',
          examName: 'Interrogation de Contrôle',
          marks: 75,
          maxMarks: 100,
          comment: '',
          term: 'Deuxième Trimestre'
        });
        fetchData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Export beautiful bulletin PDF
  const handleExportPDF = (student: StudentType) => {
    const studentGrades = grades.filter(g => g.studentId === student.id);
    
    // Create jsPDF instance
    const doc = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4'
    });

    // Color definitions
    const primaryColor = [15, 23, 42]; // Slate 900
    const secondaryColor = [71, 85, 105]; // Slate 600
    const lightBg = [248, 250, 252]; // Slate 50
    const borderGray = [226, 232, 240]; // Slate 200

    // Set document fonts & styles
    doc.setFont("helvetica", "normal");

    // --- Header ---
    doc.setFontSize(8);
    doc.setTextColor(secondaryColor[0], secondaryColor[1], secondaryColor[2]);
    doc.text("RÉPUBLIQUE DÉMOCRATIQUE DU CONGO", 105, 12, { align: "center" });
    doc.text("MINISTÈRE DE L'ENSEIGNEMENT PRIMAIRE, SECONDAIRE ET TECHNIQUE (EPST)", 105, 16, { align: "center" });
    doc.setFont("helvetica", "bold");
    doc.setFontSize(13);
    doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
    doc.text("COMPLEXE SCOLAIRE EDUSMART", 105, 22, { align: "center" });
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(secondaryColor[0], secondaryColor[1], secondaryColor[2]);
    doc.text("PROVINCE ÉDUCATIVE : KINSHASA  |  CODE ÉTABLISSEMENT : ES-40122", 105, 26, { align: "center" });

    // Header divider line
    doc.setDrawColor(borderGray[0], borderGray[1], borderGray[2]);
    doc.setLineWidth(0.5);
    doc.line(15, 30, 195, 30);

    // --- Bulletin Title ---
    doc.setFillColor(lightBg[0], lightBg[1], lightBg[2]);
    doc.rect(15, 35, 180, 12, "F");
    doc.setDrawColor(primaryColor[0], primaryColor[1], primaryColor[2]);
    doc.rect(15, 35, 180, 12, "S");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
    doc.text("BULLETIN DE NOTES - DEUXIÈME TRIMESTRE", 105, 42.5, { align: "center" });

    // --- Student Metadata Section ---
    doc.setFontSize(9);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
    doc.text("INFORMATIONS SUR L'ÉLÈVE", 15, 54);
    
    // Grid background
    doc.setFillColor(lightBg[0], lightBg[1], lightBg[2]);
    doc.rect(15, 57, 180, 24, "F");
    doc.setDrawColor(borderGray[0], borderGray[1], borderGray[2]);
    doc.rect(15, 57, 180, 24, "S");

    doc.setFont("helvetica", "normal");
    doc.setTextColor(secondaryColor[0], secondaryColor[1], secondaryColor[2]);
    doc.text("Nom de l'élève :", 18, 62);
    doc.text("Classe :", 18, 67);
    doc.text("Sexe :", 18, 72);
    doc.text("Matricule :", 18, 77);

    doc.text("Parent responsable :", 110, 62);
    doc.text("Téléphone Parent :", 110, 67);
    doc.text("Date de naissance :", 110, 72);
    doc.text("Année scolaire :", 110, 77);

    // Values
    doc.setFont("helvetica", "bold");
    doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
    doc.text(student.fullName, 48, 62);
    doc.text(student.className, 48, 67);
    doc.text(student.gender === 'M' ? 'Masculin (M)' : 'Féminin (F)', 48, 72);
    doc.text(student.admissionNumber, 48, 77);

    doc.text(student.parentName, 146, 62);
    doc.text(student.parentPhone, 146, 67);
    doc.text(student.dateOfBirth, 146, 72);
    doc.text("2025 - 2026", 146, 77);

    // --- Grades Table ---
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9);
    doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
    doc.text("RÉSULTATS DE L'ÉVALUATION DE DEUXIÈME TRIMESTRE", 15, 88);

    // Table Header
    const tableY = 91;
    doc.setFillColor(primaryColor[0], primaryColor[1], primaryColor[2]);
    doc.rect(15, tableY, 180, 8, "F");

    doc.setFontSize(8);
    doc.setTextColor(255, 255, 255);
    doc.text("MATIÈRE / DISCIPLINE", 18, tableY + 5.5);
    doc.text("ÉVALUATION / EXAMEN", 68, tableY + 5.5);
    doc.text("NOTE OBTENUE", 115, tableY + 5.5, { align: "center" });
    doc.text("NOTE MAX", 135, tableY + 5.5, { align: "center" });
    doc.text("POURCENTAGE", 155, tableY + 5.5, { align: "center" });
    doc.text("APPRÉCIATION", 178, tableY + 5.5, { align: "center" });

    // Table Rows
    let currentY = tableY + 8;
    const rowHeight = 7.5;

    let totalMarksObtained = 0;
    let totalMaxMarks = 0;

    studentGrades.forEach((grd) => {
      // Draw background row borders
      doc.setFillColor(255, 255, 255);
      doc.rect(15, currentY, 180, rowHeight, "F");
      doc.setDrawColor(borderGray[0], borderGray[1], borderGray[2]);
      doc.line(15, currentY + rowHeight, 195, currentY + rowHeight);

      // Write values
      doc.setFont("helvetica", "bold");
      doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
      doc.text(grd.subject, 18, currentY + 5);

      doc.setFont("helvetica", "normal");
      doc.setTextColor(secondaryColor[0], secondaryColor[1], secondaryColor[2]);
      doc.text(grd.examName, 68, currentY + 5);

      doc.setFont("helvetica", "bold");
      if (grd.marks >= (grd.maxMarks / 2)) {
        doc.setTextColor(16, 124, 65); // Green
      } else {
        doc.setTextColor(163, 21, 21); // Red
      }
      doc.text(grd.marks.toString(), 115, currentY + 5, { align: "center" });

      doc.setFont("helvetica", "normal");
      doc.setTextColor(secondaryColor[0], secondaryColor[1], secondaryColor[2]);
      doc.text(grd.maxMarks.toString(), 135, currentY + 5, { align: "center" });

      // Percentage
      const percentage = Math.round((grd.marks / grd.maxMarks) * 100);
      doc.setFont("helvetica", "bold");
      doc.text(`${percentage}%`, 155, currentY + 5, { align: "center" });

      // Mention
      const mention = percentage >= 80 ? 'Très Bien' : percentage >= 60 ? 'Bien' : percentage >= 50 ? 'Satisfaisant' : 'Médiocre';
      if (percentage >= 60) doc.setTextColor(16, 124, 65);
      else if (percentage >= 50) doc.setTextColor(180, 100, 10);
      else doc.setTextColor(163, 21, 21);
      doc.text(mention, 178, currentY + 5, { align: "center" });

      totalMarksObtained += grd.marks;
      totalMaxMarks += grd.maxMarks;

      currentY += rowHeight;
    });

    if (studentGrades.length === 0) {
      doc.setFillColor(255, 255, 255);
      doc.rect(15, currentY, 180, 15, "F");
      doc.setDrawColor(borderGray[0], borderGray[1], borderGray[2]);
      doc.line(15, currentY + 15, 195, currentY + 15);
      doc.setFont("helvetica", "italic");
      doc.setTextColor(secondaryColor[0], secondaryColor[1], secondaryColor[2]);
      doc.text("Aucune note enregistrée pour ce trimestre.", 105, currentY + 9, { align: "center" });
      currentY += 15;
    }

    // --- Statistics and Attendance Section ---
    const statY = currentY + 6;
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9);
    doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
    doc.text("SYNTHÈSE DE LA PERFORMANCE ET ASSIDUITÉ", 15, statY);

    doc.setFillColor(lightBg[0], lightBg[1], lightBg[2]);
    doc.rect(15, statY + 3, 180, 22, "F");
    doc.setDrawColor(borderGray[0], borderGray[1], borderGray[2]);
    doc.rect(15, statY + 3, 180, 22, "S");

    // Attendance rate
    const att = student.attendanceSummary;
    const totalDays = att.present + att.late + att.absent + att.excused;
    const attendanceRate = totalDays > 0 ? Math.round(((att.present + att.late) / totalDays) * 100) : 100;

    // Computed Average Mark from grades
    const computedAverageMark = totalMaxMarks > 0 ? parseFloat(((totalMarksObtained / totalMaxMarks) * 100).toFixed(1)) : student.performanceSummary.averageMark;

    doc.setFontSize(8.5);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(secondaryColor[0], secondaryColor[1], secondaryColor[2]);
    doc.text("Moyenne obtenue :", 18, statY + 9);
    doc.text("Rang de l'élève :", 18, statY + 14);
    doc.text("Taux d'assiduité :", 18, statY + 19);

    doc.text("Application générale :", 110, statY + 9);
    doc.text("Conduite / Comportement :", 110, statY + 14);
    doc.text("Décision du jury :", 110, statY + 19);

    doc.setFont("helvetica", "bold");
    doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
    doc.text(`${computedAverageMark}%`, 50, statY + 9);
    doc.text(`${student.performanceSummary.rank}ème sur ${student.performanceSummary.totalStudents} élèves`, 50, statY + 14);
    doc.text(`${attendanceRate}% (Présent : ${att.present}j, Retard : ${att.late}j, Absent : ${att.absent}j)`, 50, statY + 19);

    doc.text(computedAverageMark >= 50 ? "Excellente" : "À améliorer", 152, statY + 9);
    doc.text("Très Bonne (A)", 152, statY + 14);
    if (computedAverageMark >= 50) {
      doc.setTextColor(16, 124, 65);
    } else {
      doc.setTextColor(163, 21, 21);
    }
    doc.text(computedAverageMark >= 50 ? "Passage Recommandé" : "Redoublement sous réserve", 152, statY + 19);

    // --- Signatures Section ---
    const sigY = statY + 38;
    doc.setDrawColor(borderGray[0], borderGray[1], borderGray[2]);
    doc.line(15, sigY, 195, sigY);

    doc.setFontSize(8);
    doc.setFont("helvetica", "italic");
    doc.setTextColor(secondaryColor[0], secondaryColor[1], secondaryColor[2]);
    doc.text("Fait à Kinshasa, le " + new Date().toLocaleDateString('fr-FR'), 15, sigY + 5);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(8.5);
    doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
    doc.text("Le Titulaire de Classe", 25, sigY + 12);
    doc.text("Le Parent d'Élève", 100, sigY + 12, { align: "center" });
    doc.text("Le Chef d'Établissement", 185, sigY + 12, { align: "right" });

    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.5);
    doc.text("(Signature)", 25, sigY + 22);
    doc.text("(Signature)", 100, sigY + 22, { align: "center" });
    doc.text("(Signature & Sceau)", 185, sigY + 22, { align: "right" });

    // Save PDF
    doc.save(`Bulletin_Trimestre2_${student.fullName.replace(/\s+/g, '_')}.pdf`);
  };

  // Parent Message to Teacher
  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!parentMessageText.trim() || !currentUser) return;

    setIsSendingMessage(true);
    try {
      const response = await fetch('/api/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          senderId: currentUser.id,
          senderName: currentUser.fullName,
          senderRole: currentUser.role,
          receiverId: 'usr-teacher',
          receiverName: 'Prof. Jean-Pierre Tshibangu',
          content: parentMessageText
        })
      });
      const data = await response.json();
      if (data.success) {
        setParentMessageText('');
        fetchData();
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsSendingMessage(false);
    }
  };

  // Assign a class (Director)
  const handleAssignClass = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const response = await fetch('/api/schedules', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newScheduleForm)
      });
      const data = await response.json();
      if (data.success) {
        setIsAssigningClass(false);
        // Reset form
        setNewScheduleForm({
          className: '6ème Primaire A',
          subject: 'Mathématiques',
          teacherId: 'usr-teacher',
          dayOfWeek: 'Lundi',
          startTime: '08:00',
          endTime: '09:30',
          room: 'Local A1'
        });
        fetchData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Delete a class assignment (Director)
  const handleDeleteSchedule = async (id: string) => {
    try {
      const response = await fetch(`/api/schedules/${id}`, {
        method: 'DELETE'
      });
      const data = await response.json();
      if (data.success) {
        fetchData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Submit lesson report (Teacher)
  const handleSubmitLessonReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;
    try {
      const response = await fetch('/api/lesson-reports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...newLessonReportForm,
          teacherId: currentUser.id,
          teacherName: currentUser.fullName
        })
      });
      const data = await response.json();
      if (data.success) {
        setIsReportingLesson(false);
        setSelectedScheduleForReport(null);
        // Reset form
        setNewLessonReportForm({
          time: '08:00 - 09:30',
          subject: 'Mathématiques',
          className: '6ème Primaire A',
          lesson: '',
          activityDone: '',
          date: new Date().toISOString().substring(0, 10)
        });
        fetchData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Compute stats for metrics
  const totalStudentsCount = students.length;
  const femaleStudentsCount = students.filter(s => s.gender === 'F').length;
  const maleStudentsCount = students.filter(s => s.gender === 'M').length;

  // Calculate daily attendance average percentage
  const todayStr = new Date().toISOString().substring(0, 10);
  const todaysAttendance = attendance.filter(a => a.date === todayStr || a.date === '2026-06-25');
  const presentCount = todaysAttendance.filter(a => a.status === 'Present' || a.status === 'Late').length;
  const attendanceRate = totalStudentsCount > 0 ? Math.round((presentCount / totalStudentsCount) * 100) : 94;

  // Filtered attendance for dashboard historical view
  const filteredDashboardAttendance = attendance.filter((record) => {
    if (!attendanceDateFilter) return true;
    return record.date === attendanceDateFilter;
  });

  const averageSystemGrade = students.length > 0
    ? parseFloat((students.reduce((sum, s) => sum + s.performanceSummary.averageMark, 0) / students.length).toFixed(1))
    : 71.2;

  const highRiskStudentsCount = students.filter(s => {
    // Custom mock risk detection based on attendance
    const rate = s.attendanceSummary.present + s.attendanceSummary.late;
    const total = rate + s.attendanceSummary.absent;
    const ratio = total > 0 ? (rate / total) : 1;
    return ratio < 0.75 || s.performanceSummary.averageMark < 60;
  }).length;

  // Filtered Students
  const filteredStudents = students.filter(student => {
    const matchesSearch = student.fullName.toLowerCase().includes(studentSearch.toLowerCase()) ||
                          student.admissionNumber.toLowerCase().includes(studentSearch.toLowerCase());
    const matchesClass = classFilter === 'All' || student.className === classFilter;
    const matchesStarred = !showOnlyStarred || !!student.isStarred;
    return matchesSearch && matchesClass && matchesStarred;
  });

  const isAllFilteredSelected = filteredStudents.length > 0 && filteredStudents.every(s => selectedStudentIds.includes(s.id));
  const isSomeFilteredSelected = filteredStudents.length > 0 && filteredStudents.some(s => selectedStudentIds.includes(s.id)) && !isAllFilteredSelected;

  // Render Login state if not authenticated
  if (!currentUser) {
    return (
      <div id="login-container" className="min-h-screen bg-slate-950 flex flex-col justify-center items-center p-4 relative overflow-hidden font-sans">
        {/* Background glow effects */}
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-primary-600/10 rounded-full blur-3xl"></div>
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-accent-500/10 rounded-full blur-3xl"></div>

        <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl p-8 shadow-2xl relative z-10">
          <div className="text-center mb-8">
            <div className="inline-flex w-16 h-16 bg-primary-600 rounded-2xl items-center justify-center mb-4 border border-primary-500 shadow-lg shadow-primary-500/20">
              <GraduationCap className="w-9 h-9 text-white" />
            </div>
            <h1 className="text-3xl font-extrabold text-white tracking-tight font-heading">
              EduSmart <span className="text-accent-500">Congo</span>
            </h1>
            <p className="text-sm text-slate-400 mt-2">
              Système de Gestion Scolaire Intelligent & Biométrique
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-5">
            <div>
              <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">
                Nom d'utilisateur (Rôle démo)
              </label>
              <input
                id="login-username"
                type="text"
                value={loginUsername}
                onChange={(e) => setLoginUsername(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 text-white rounded-lg px-4 py-3 text-sm focus:outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500 transition-all"
                placeholder="Ex: director, teacher, parent"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">
                Mot de Passe (Simulé)
              </label>
              <input
                id="login-password"
                type="password"
                value="••••••••••••"
                disabled
                className="w-full bg-slate-950/50 border border-slate-800/80 text-slate-500 rounded-lg px-4 py-3 text-sm cursor-not-allowed"
              />
            </div>

            {loginError && (
              <div id="login-error" className="bg-red-500/10 border border-red-500/30 text-red-400 p-3 rounded-lg text-xs">
                {loginError}
              </div>
            )}

            <button
              id="btn-login"
              type="submit"
              disabled={isLoadingAuth}
              className="w-full bg-primary-600 hover:bg-primary-500 text-white font-bold py-3 rounded-lg text-sm shadow-lg shadow-primary-500/20 transition-all flex items-center justify-center gap-2"
            >
              {isLoadingAuth ? 'Connexion en cours...' : 'Se connecter au portail'}
            </button>
          </form>

          {/* Quick-Access Portal Selector for Investors */}
          <div className="mt-8 border-t border-slate-800 pt-6">
            <h2 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3 text-center">
              Accès Rapide Démo (Vérification des Rôles)
            </h2>
            <div className="grid grid-cols-2 gap-2">
              <button
                id="demo-director"
                onClick={() => handleQuickLogin('School Director')}
                className="bg-slate-950 hover:bg-slate-800/80 border border-slate-800 rounded px-3 py-2 text-xs font-medium text-slate-300 hover:text-white transition-colors text-left flex items-center gap-2"
              >
                <div className="w-1.5 h-1.5 rounded-full bg-blue-500"></div>
                Directrice (Full)
              </button>
              <button
                id="demo-teacher"
                onClick={() => handleQuickLogin('Teacher')}
                className="bg-slate-950 hover:bg-slate-800/80 border border-slate-800 rounded px-3 py-2 text-xs font-medium text-slate-300 hover:text-white transition-colors text-left flex items-center gap-2"
              >
                <div className="w-1.5 h-1.5 rounded-full bg-teal-500"></div>
                Professeur (AI)
              </button>
              <button
                id="demo-parent"
                onClick={() => handleQuickLogin('Parent')}
                className="bg-slate-950 hover:bg-slate-800/80 border border-slate-800 rounded px-3 py-2 text-xs font-medium text-slate-300 hover:text-white transition-colors text-left flex items-center gap-2"
              >
                <div className="w-1.5 h-1.5 rounded-full bg-amber-500"></div>
                Parent (Portail)
              </button>
              <button
                id="demo-admin"
                onClick={() => handleQuickLogin('Super Admin')}
                className="bg-slate-950 hover:bg-slate-800/80 border border-slate-800 rounded px-3 py-2 text-xs font-medium text-slate-300 hover:text-white transition-colors text-left flex items-center gap-2"
              >
                <div className="w-1.5 h-1.5 rounded-full bg-red-500"></div>
                Super Admin
              </button>
            </div>
            <div className="mt-4 bg-slate-950/40 p-3 rounded-lg border border-slate-800/60 text-[11px] text-slate-400">
              <span className="font-semibold text-accent-500">Note:</span> Aucun mot de passe n'est requis en mode MVP. Sélectionnez simplement un rôle pour tester les différents tableaux de bord et fonctionnalités.
            </div>
          </div>
        </div>

        <div className="mt-6 text-slate-500 text-xs text-center flex flex-col gap-1">
          <p>© 2026 EduSmart Congo. Tous droits réservés.</p>
          <p>Conforme aux normes du Ministère de l'Enseignement Primaire, Secondaire et Technique (EPST) de la RDC.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] dark:bg-slate-900 text-[#0F172A] dark:text-slate-100 font-sans flex flex-col md:flex-row transition-colors duration-200">
      
      {/* SIDEBAR NAVIGATION */}
      <aside className="w-full md:w-64 bg-slate-950 text-white flex flex-col flex-shrink-0 border-b md:border-b-0 md:border-r border-slate-900 z-10">
        {/* Header Branding */}
        <div className="p-6 border-b border-slate-900 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 bg-primary-600 rounded-lg flex items-center justify-center">
              <GraduationCap className="w-5 h-5 text-white" />
            </div>
            <span className="text-lg font-bold tracking-tight font-heading">
              EduSmart <span className="text-accent-500">Congo</span>
            </span>
          </div>
          <div className="bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wide">
            MVP 1.0
          </div>
        </div>

        {/* User Info Capsule */}
        <div className="px-6 py-4 border-b border-slate-900 bg-slate-900/40">
          <div className="flex items-center space-x-3">
            <img
              src={currentUser.avatar || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150'}
              alt={currentUser.fullName}
              className="w-10 h-10 rounded-full object-cover border border-slate-800"
            />
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-white truncate">{currentUser.fullName}</p>
              <div className="flex items-center gap-1.5 mt-0.5">
                <span className="w-1.5 h-1.5 rounded-full bg-accent-500"></span>
                <span className="text-[10px] text-slate-400 uppercase tracking-wider font-bold">{currentUser.role}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Tab Controls Navigation */}
        <nav className="flex-1 py-6 px-4 space-y-1">
          {/* Main Dashboard - Visible to all roles */}
          <button
            id="tab-dashboard"
            onClick={() => setCurrentTab('dashboard')}
            className={`w-full flex items-center space-x-3 px-4 py-2.5 text-sm font-medium rounded-lg transition-colors ${currentTab === 'dashboard' ? 'bg-primary-600 text-white' : 'text-slate-400 hover:text-white hover:bg-slate-900'}`}
          >
            <Activity className="w-4 h-4" />
            <span>Tableau de bord</span>
          </button>

          {/* Students Portal Tab - Visible to admins and teachers */}
          {(currentUser.role === 'Super Admin' || currentUser.role === 'School Director' || currentUser.role === 'Teacher') && (
            <button
              id="tab-students"
              onClick={() => setCurrentTab('students')}
              className={`w-full flex items-center space-x-3 px-4 py-2.5 text-sm font-medium rounded-lg transition-colors ${currentTab === 'students' ? 'bg-primary-600 text-white' : 'text-slate-400 hover:text-white hover:bg-slate-900'}`}
            >
              <Users className="w-4 h-4" />
              <span>Élèves & Inscriptions</span>
            </button>
          )}

          {/* Biometric Attendance Tab - Visible to admins, teachers, and parents */}
          {(currentUser.role === 'Super Admin' || currentUser.role === 'School Director' || currentUser.role === 'Teacher') && (
            <button
              id="tab-attendance"
              onClick={() => setCurrentTab('attendance')}
              className={`w-full flex items-center space-x-3 px-4 py-2.5 text-sm font-medium rounded-lg transition-colors ${currentTab === 'attendance' ? 'bg-primary-600 text-white' : 'text-slate-400 hover:text-white hover:bg-slate-900'}`}
            >
              <Fingerprint className="w-4 h-4" />
              <span>Présence Biométrique</span>
            </button>
          )}

          {/* AI Assistance Tab - Visible to Teachers and School Directors */}
          {(currentUser.role === 'Teacher' || currentUser.role === 'School Director' || currentUser.role === 'Super Admin') && (
            <button
              id="tab-ai-workspace"
              onClick={() => setCurrentTab('ai-workspace')}
              className={`w-full flex items-center space-x-3 px-4 py-2.5 text-sm font-medium rounded-lg transition-colors ${currentTab === 'ai-workspace' ? 'bg-primary-600 text-white' : 'text-slate-400 hover:text-white hover:bg-slate-900'}`}
            >
              <Sparkles className="w-4 h-4 text-accent-500" />
              <span className="flex items-center justify-between flex-1">
                <span>Générateur IA</span>
                <span className="bg-accent-500/10 text-accent-400 text-[9px] px-1.5 py-0.5 rounded font-bold uppercase tracking-wider">Gemini</span>
              </span>
            </button>
          )}

          {/* Grades and Exam Tab - Visible to Teachers, Parents and Students */}
          <button
            id="tab-grades"
            onClick={() => setCurrentTab('grades')}
            className={`w-full flex items-center space-x-3 px-4 py-2.5 text-sm font-medium rounded-lg transition-colors ${currentTab === 'grades' ? 'bg-primary-600 text-white' : 'text-slate-400 hover:text-white hover:bg-slate-900'}`}
          >
            <FileText className="w-4 h-4" />
            <span>Bulletins & Examens</span>
          </button>

          {/* Class Schedules & Lesson Reports - Visible to Teachers, School Directors, Super Admin */}
          {(currentUser.role === 'Super Admin' || currentUser.role === 'School Director' || currentUser.role === 'Teacher') && (
            <button
              id="tab-schedules"
              onClick={() => setCurrentTab('schedules')}
              className={`w-full flex items-center space-x-3 px-4 py-2.5 text-sm font-medium rounded-lg transition-colors ${currentTab === 'schedules' ? 'bg-primary-600 text-white' : 'text-slate-400 hover:text-white hover:bg-slate-900'}`}
            >
              <Calendar className="w-4 h-4 text-amber-400" />
              <span>Horaires & Rapports</span>
            </button>
          )}

          {/* Interactive Database Schema and ER Model tab */}
          <button
            id="tab-database"
            onClick={() => setCurrentTab('database')}
            className={`w-full flex items-center space-x-3 px-4 py-2.5 text-sm font-medium rounded-lg transition-colors ${currentTab === 'database' ? 'bg-primary-600 text-white' : 'text-slate-400 hover:text-white hover:bg-slate-900'}`}
          >
            <Database className="w-4 h-4 text-teal-400" />
            <span>Architecture Base</span>
          </button>

          {/* Finance & Payments Tab */}
          <button
            id="tab-finance"
            onClick={() => setCurrentTab('finance')}
            className={`w-full flex items-center space-x-3 px-4 py-2.5 text-sm font-medium rounded-lg transition-colors ${currentTab === 'finance' ? 'bg-primary-600 text-white' : 'text-slate-400 hover:text-white hover:bg-slate-900'}`}
          >
            <Coins className="w-4 h-4 text-amber-400" />
            <span>Finance & Scolarité</span>
          </button>
          
          {/* Chat Portal Tab */}
          <button
            id="tab-chat"
            onClick={() => setCurrentTab('chat')}
            className={`w-full flex items-center space-x-3 px-4 py-2.5 text-sm font-medium rounded-lg transition-colors ${currentTab === 'chat' ? 'bg-primary-600 text-white' : 'text-slate-400 hover:text-white hover:bg-slate-900'}`}
          >
            <MessageSquare className="w-4 h-4" />
            <span>Messages</span>
          </button>
        </nav>

        {/* Theme Toggle */}
        <div className="px-4 py-3">
          <button
            onClick={() => setIsDarkMode(!isDarkMode)}
            className="w-full flex items-center justify-between px-4 py-2.5 text-sm font-medium rounded-lg transition-colors text-slate-400 hover:text-white hover:bg-slate-900 border border-slate-800"
          >
            <div className="flex items-center space-x-3">
              {isDarkMode ? <Moon className="w-4 h-4 text-accent-400" /> : <Sun className="w-4 h-4 text-amber-400" />}
              <span>{isDarkMode ? 'Mode Sombre' : 'Mode Clair'}</span>
            </div>
            <div className={`w-8 h-4 rounded-full relative transition-colors ${isDarkMode ? 'bg-primary-600' : 'bg-slate-700'}`}>
              <div className={`absolute top-0.5 left-0.5 w-3 h-3 rounded-full bg-white dark:bg-slate-800 transition-transform ${isDarkMode ? 'translate-x-4' : 'translate-x-0'}`}></div>
            </div>
          </button>
        </div>

        {/* Footer Actions */}
        <div className="p-4 border-t border-slate-900 bg-slate-950 mt-auto">
          <button
            id="btn-logout"
            onClick={handleLogout}
            className="w-full flex items-center justify-center space-x-2 bg-slate-900 hover:bg-red-950/30 text-slate-300 hover:text-red-400 py-2 rounded-lg text-xs font-semibold transition-colors border border-slate-800"
          >
            <LogOut className="w-4 h-4" />
            <span>Déconnexion</span>
          </button>
          <div className="mt-3 text-[10px] text-slate-500 text-center">
            RDC Éducation Nationale Standard
          </div>
        </div>
      </aside>

      {/* MAIN CONTAINER CONTENT */}
      <main className="flex-1 flex flex-col min-w-0 overflow-x-hidden">
        {/* Top Header Navigation bar */}
        <header className="h-16 bg-white dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between px-6 flex-shrink-0">
          <div className="flex items-center gap-3">
            <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100 font-heading">
              {currentTab === 'dashboard' && `Tableau de bord — ${currentUser.role}`}
              {currentTab === 'students' && 'Gestion des Élèves & Profils'}
              {currentTab === 'attendance' && 'Présence & Simulateur d\'Empreinte Digitale'}
              {currentTab === 'ai-workspace' && 'Espace de Préparation IA pour Enseignants'}
              {currentTab === 'grades' && 'Saisie des Notes & Bulletins Scolaires'}
              {currentTab === 'database' && 'Modèle Relationnel de Production'}
              {currentTab === 'schedules' && 'Horaires de Cours & Rapports d\'Enseignement'}
              {currentTab === 'finance' && 'Finances, Frais Scolaires & Reçus'}
            </h2>
          </div>

          <div className="flex items-center space-x-4">
            {/* Connection Indicator badge */}
            <div className="hidden lg:flex items-center gap-2 bg-emerald-50 text-emerald-700 border border-emerald-200 px-3 py-1 rounded-full text-xs font-semibold">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
              <span>BIOMÉTRIE EN LIGNE (243-KIN)</span>
            </div>

            {/* Quick Change Role Button for Demo usability */}
            <div className="bg-slate-100 dark:bg-slate-800/50 p-1 rounded-lg flex items-center gap-1 border border-slate-200 dark:border-slate-700">
              <span className="text-[10px] text-slate-500 font-bold px-2 uppercase tracking-wider hidden md:inline">Démo Rôle :</span>
              <select
                id="role-switch"
                value={currentUser.role}
                onChange={(e) => handleQuickLogin(e.target.value)}
                className="bg-white dark:bg-slate-800 text-xs border border-slate-200 dark:border-slate-700 rounded px-2 py-1 text-slate-700 dark:text-slate-300 font-medium focus:outline-none"
              >
                <option value="Super Admin">Super Admin</option>
                <option value="School Director">Directrice</option>
                <option value="Teacher">Enseignant</option>
                <option value="Parent">Parent</option>
                <option value="Student">Élève</option>
              </select>
            </div>
          </div>
        </header>

        {/* Dashboard Panels & Tabs Rendering */}
        <div className={`flex-1 flex flex-col min-h-0 ${currentTab === 'chat' ? 'p-0 overflow-hidden' : 'p-6 md:p-8 overflow-y-auto space-y-6'}`}>

          {/* Class Reminder Alert Banner */}
          <AnimatePresence>
            {classReminder && (
              <motion.div
                initial={{ opacity: 0, height: 0, y: -20 }}
                animate={{ opacity: 1, height: 'auto', y: 0 }}
                exit={{ opacity: 0, height: 0, y: -20 }}
                transition={{ duration: 0.3 }}
                className="bg-amber-500/10 border border-amber-500/30 text-amber-900 rounded-xl p-4 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4 overflow-hidden"
              >
                <div className="flex items-start gap-3">
                  <div className="p-2 bg-amber-500 text-white rounded-lg flex-shrink-0 animate-pulse">
                    <Clock className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="font-bold text-amber-950 flex items-center gap-1.5 text-sm md:text-base">
                      ⏰ Rappel de cours imminent (Début dans {classReminder.minutesLeft} min)
                      {classReminder.simulated && (
                        <span className="bg-amber-200 text-amber-800 text-[10px] px-1.5 py-0.5 rounded-full font-bold uppercase tracking-wider">Simulé</span>
                      )}
                    </h4>
                    <p className="text-xs md:text-sm text-amber-800 mt-1">
                      Votre cours de <strong className="font-semibold text-amber-950">{classReminder.schedule.subject}</strong> avec la classe <strong className="font-semibold text-amber-950">{classReminder.schedule.className}</strong> commence à <strong className="font-semibold text-amber-950">{classReminder.schedule.startTime}</strong> dans le <strong className="font-semibold text-amber-950">{classReminder.schedule.room}</strong>.
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 flex-shrink-0">
                  <button
                    id="btn-reminder-fill-form"
                    onClick={() => {
                      setNewLessonReportForm({
                        time: `${classReminder.schedule.startTime} - ${classReminder.schedule.endTime}`,
                        subject: classReminder.schedule.subject,
                        className: classReminder.schedule.className,
                        lesson: '',
                        activityDone: '',
                        date: new Date().toISOString().substring(0, 10)
                      });
                      setSelectedScheduleForReport(classReminder.schedule);
                      setIsReportingLesson(true);
                      setClassReminder(null); // Clear the warning upon filling
                    }}
                    className="bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs px-4 py-2 rounded-lg shadow-sm transition-all flex items-center gap-1"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    Remplir le rapport de cours
                  </button>
                  <button
                    id="btn-reminder-close"
                    onClick={() => setClassReminder(null)}
                    className="text-amber-800 hover:text-amber-950 text-xs px-2.5 py-2 font-bold hover:bg-amber-500/15 rounded-lg transition-colors"
                  >
                    Ignorer
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
          
          {/* TAB 0: CHAT PORTAL */}
          {currentTab === 'chat' && (
            <div className="animate-fade-in w-full flex-1 flex flex-col overflow-hidden bg-white dark:bg-slate-900 md:p-4">
              <WhatsAppClone 
                messages={messages} 
                groups={groups} 
                users={usersList}
                activeGroupId={activeGroupId}
                setActiveGroupId={setActiveGroupId}
                currentUser={currentUser}
              />
            </div>
          )}

          {/* TAB 1: GENERAL DASHBOARD */}
          {currentTab === 'dashboard' && (
            <div className="space-y-6 animate-fade-in">
              {/* Promotional Welcome banner */}
              <div className="bg-slate-900 text-white rounded-2xl p-6 relative overflow-hidden border border-slate-800 shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div className="absolute top-0 right-0 w-64 h-64 bg-primary-600/10 rounded-full blur-3xl pointer-events-none"></div>
                <div>
                  <h3 className="text-2xl font-bold tracking-tight text-white font-heading">
                    Bonjour, {currentUser.fullName} !
                  </h3>
                  <p className="text-slate-300 text-sm mt-1 max-w-xl">
                    Bienvenue sur le portail <strong className="text-accent-400">EduSmart Congo</strong> de l'école. Notre intelligence artificielle analyse en temps réel l'assiduité biométrique et la progression académique de vos élèves.
                  </p>
                  <div className="flex gap-4 mt-4">
                    <span className="text-xs bg-slate-800 border border-slate-700 px-3 py-1 rounded-full text-slate-300 flex items-center gap-1">
                      <MapPin className="w-3 h-3 text-red-400" /> Kinshasa, RDC
                    </span>
                    <span className="text-xs bg-slate-800 border border-slate-700 px-3 py-1 rounded-full text-slate-300 flex items-center gap-1">
                      <Clock className="w-3 h-3 text-blue-400" /> UTC/GMT +1
                    </span>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row gap-3">
                  {currentUser.role === 'Teacher' && (
                    <button
                      onClick={() => setCurrentTab('ai-workspace')}
                      className="bg-primary-600 hover:bg-primary-500 text-white text-xs font-bold px-4 py-2.5 rounded-lg transition-colors flex items-center gap-1.5"
                    >
                      <Sparkles className="w-3.5 h-3.5" /> Préparer un cours (IA)
                    </button>
                  )}
                  {(currentUser.role === 'School Director' || currentUser.role === 'Super Admin') && (
                    <button
                      onClick={() => setIsRegisteringStudent(true)}
                      className="bg-accent-600 hover:bg-accent-500 text-white text-xs font-bold px-4 py-2.5 rounded-lg transition-colors flex items-center gap-1.5"
                    >
                      <Plus className="w-3.5 h-3.5" /> Inscrire un élève
                    </button>
                  )}
                  <button
                    onClick={() => setCurrentTab('attendance')}
                    className="bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold px-4 py-2.5 rounded-lg transition-colors flex items-center gap-1.5 border border-slate-700"
                  >
                    <Fingerprint className="w-3.5 h-3.5 text-teal-400" /> Simuler un Scan
                  </button>
                </div>
              </div>

              {/* METRIC KPI CARDS - ADMINS & TEACHERS */}
              {(currentUser.role === 'Super Admin' || currentUser.role === 'School Director' || currentUser.role === 'Teacher') && (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                  {/* Card 1: Students count */}
                  <div className="bg-white dark:bg-slate-800 p-5 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm flex items-center justify-between">
                    <div>
                      <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Effectif Total</p>
                      <p className="text-3xl font-extrabold text-slate-900 dark:text-slate-100 mt-1">{totalStudentsCount}</p>
                      <div className="text-[10px] text-slate-500 mt-2 flex gap-2">
                        <span>👩 {femaleStudentsCount} Filles</span>
                        <span>•</span>
                        <span>👦 {maleStudentsCount} Garçons</span>
                      </div>
                    </div>
                    <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center border border-blue-100">
                      <Users className="w-6 h-6" />
                    </div>
                  </div>

                  {/* Card 2: Attendance Rate */}
                  <div className="bg-white dark:bg-slate-800 p-5 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm flex items-center justify-between">
                    <div>
                      <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Taux de Présence (Auj.)</p>
                      <p className="text-3xl font-extrabold text-slate-900 dark:text-slate-100 mt-1">{attendanceRate}%</p>
                      <div className="w-24 bg-slate-100 dark:bg-slate-800/50 h-1.5 mt-2 rounded-full overflow-hidden">
                        <div className="bg-primary-500 h-full" style={{ width: `${attendanceRate}%` }}></div>
                      </div>
                    </div>
                    <div className="w-12 h-12 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center border border-teal-100">
                      <Fingerprint className="w-6 h-6" />
                    </div>
                  </div>

                  {/* Card 3: Academic performance average */}
                  <div className="bg-white dark:bg-slate-800 p-5 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm flex items-center justify-between">
                    <div>
                      <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Moyenne Scolaire</p>
                      <p className="text-3xl font-extrabold text-slate-900 dark:text-slate-100 mt-1">{averageSystemGrade}%</p>
                      <span className="text-[10px] text-emerald-600 mt-2 font-medium flex items-center gap-1">
                        <TrendingUp className="w-3 h-3" /> Évaluation Trimestrielle
                      </span>
                    </div>
                    <div className="w-12 h-12 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center border border-indigo-100">
                      <GraduationCap className="w-6 h-6" />
                    </div>
                  </div>

                  {/* Card 4: Students at risk */}
                  <div className="bg-red-50 p-5 rounded-xl border border-red-100 shadow-sm flex items-center justify-between">
                    <div>
                      <p className="text-xs font-semibold text-red-700 uppercase tracking-wider">Élèves à Risque IA</p>
                      <p className="text-3xl font-extrabold text-red-800 mt-1">{highRiskStudentsCount}</p>
                      <span className="text-[10px] text-red-600 mt-2 font-bold uppercase tracking-wider">
                        Recommandations IA requises
                      </span>
                    </div>
                    <div className="w-12 h-12 rounded-xl bg-red-100 text-red-700 flex items-center justify-center border border-red-200">
                      <AlertTriangle className="w-6 h-6" />
                    </div>
                  </div>
                </div>
              )}

              {/* PARENT & STUDENT ROLE METRIC CARDS */}
              {(currentUser.role === 'Parent' || currentUser.role === 'Student') && selectedChild && (
                <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                  {/* Card 1: Attendance child rate */}
                  <div className="bg-white dark:bg-slate-800 p-5 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm">
                    <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Présence Biométrique</p>
                    <div className="flex items-baseline space-x-2 mt-2">
                      <p className="text-4xl font-extrabold text-slate-900 dark:text-slate-100">
                        {Math.round((selectedChild.attendanceSummary.present / (selectedChild.attendanceSummary.present + selectedChild.attendanceSummary.late + selectedChild.attendanceSummary.absent + selectedChild.attendanceSummary.excused || 1)) * 100)}%
                      </p>
                      <span className="text-xs text-slate-400">Présent {selectedChild.attendanceSummary.present}j</span>
                    </div>
                    <div className="mt-3 text-xs text-slate-500 bg-slate-50 dark:bg-slate-900/50 p-2.5 rounded-lg border border-slate-150">
                      👍 Dernier scan d'empreinte aujourd'hui à 07:12
                    </div>
                  </div>

                  {/* Card 2: Average grade child */}
                  <div className="bg-white dark:bg-slate-800 p-5 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm">
                    <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Moyenne Générale</p>
                    <div className="flex items-baseline space-x-2 mt-2">
                      <p className="text-4xl font-extrabold text-primary-600">
                        {selectedChild.performanceSummary.averageMark}%
                      </p>
                      <span className="text-xs text-slate-400">Rang: {selectedChild.performanceSummary.rank}ème / {selectedChild.performanceSummary.totalStudents}</span>
                    </div>
                    <div className="mt-3 text-xs text-emerald-600 font-semibold bg-emerald-50 p-2.5 rounded-lg border border-emerald-100">
                      ✓ Classé dans le top 10% de sa promotion
                    </div>
                  </div>

                  {/* Card 3: Finance clearance card */}
                  <div className="bg-white dark:bg-slate-800 p-5 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm flex flex-col justify-between">
                    <div>
                      <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Frais & Scolarité</p>
                      <div className="flex items-baseline space-x-2 mt-2">
                        <p className={`text-4xl font-extrabold ${selectedChild.isFinanciallyCleared ? 'text-emerald-600' : 'text-red-600'}`}>
                          {selectedChild.balance ?? 600} $
                        </p>
                        <span className="text-xs text-slate-400">Restant dû</span>
                      </div>
                      <div className="mt-2 text-[10px] font-bold">
                        {selectedChild.isFinanciallyCleared ? (
                          <span className="text-emerald-700 bg-emerald-50 px-2 py-1 rounded border border-emerald-200 block text-center">
                            ✓ EN RÈGLE (Accès Libre)
                          </span>
                        ) : (
                          <span className="text-red-700 bg-red-50 px-2 py-1 rounded border border-red-200 block text-center">
                            ⚠ IMPAYÉ (Accès Bloqué)
                          </span>
                        )}
                      </div>
                    </div>
                    <button
                      onClick={() => setCurrentTab('finance')}
                      className="mt-3 w-full bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold py-2 rounded-lg transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Coins className="w-3.5 h-3.5" /> Régulariser / Voir Fiche
                    </button>
                  </div>

                  {/* Card 4: Alert status child */}
                  <div className="bg-white dark:bg-slate-800 p-5 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm">
                    <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Statut & Recommandations IA</p>
                    <div className="flex items-center space-x-2 mt-2">
                      <span className="w-3 h-3 rounded-full bg-emerald-500"></span>
                      <p className="text-lg font-bold text-slate-900 dark:text-slate-100">Risque de Décrochage Bas</p>
                    </div>
                    <button
                      onClick={() => {
                        setSelectedStudent(selectedChild);
                        handleAnalyzeStudent(selectedChild.id);
                        setCurrentTab('students');
                      }}
                      className="mt-3 w-full bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold py-2 rounded-lg transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-accent-400" /> Analyser avec Gemini
                    </button>
                  </div>
                </div>
              )}

              {/* ATTENDANCE TREND CHART SECTION */}
              <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm p-5 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h3 className="font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2 font-heading">
                      <TrendingUp className="w-4 h-4 text-emerald-600" />
                      Tendance des Présences (7 derniers jours)
                    </h3>
                    <p className="text-xs text-slate-500">Aperçu quotidien de l'assiduité des élèves (Scans Biométriques & Saisies).</p>
                  </div>
                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs font-semibold">
                    <span className="flex items-center gap-1.5"><span className="w-3 h-3 bg-emerald-500 rounded-sm"></span> Présents</span>
                    <span className="flex items-center gap-1.5"><span className="w-3 h-3 bg-amber-500 rounded-sm"></span> En Retard</span>
                    <span className="flex items-center gap-1.5"><span className="w-3 h-3 bg-red-500 rounded-sm"></span> Absents</span>
                    <span className="flex items-center gap-1.5"><span className="w-3.5 h-0.5 bg-[#4f46e5] inline-block align-middle"></span> Taux (%)</span>
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 items-center">
                  {/* Chart Column */}
                  <div className="lg:col-span-3 h-[280px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={getAttendanceTrendData(attendance)}
                        margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                        <XAxis
                          dataKey="date"
                          tick={{ fill: '#64748b', fontSize: 10 }}
                          axisLine={{ stroke: '#cbd5e1' }}
                          tickLine={{ stroke: '#cbd5e1' }}
                        />
                        <YAxis
                          tick={{ fill: '#64748b', fontSize: 10 }}
                          axisLine={{ stroke: '#cbd5e1' }}
                          tickLine={{ stroke: '#cbd5e1' }}
                          allowDecimals={false}
                        />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: '#1e293b',
                            border: 'none',
                            borderRadius: '8px',
                            color: '#f8fafc',
                            fontSize: '11px',
                            boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'
                          }}
                          itemStyle={{ color: '#f8fafc' }}
                          labelStyle={{ fontWeight: 'bold', color: '#38bdf8', marginBottom: '4px' }}
                        />
                        <Bar
                          dataKey="Present"
                          name="Présents"
                          fill="#10b981"
                          radius={[4, 4, 0, 0]}
                          barSize={12}
                        />
                        <Bar
                          dataKey="Late"
                          name="En Retard"
                          fill="#f59e0b"
                          radius={[4, 4, 0, 0]}
                          barSize={12}
                        />
                        <Bar
                          dataKey="Absent"
                          name="Absents"
                          fill="#ef4444"
                          radius={[4, 4, 0, 0]}
                          barSize={12}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>

                  {/* Summary / Stats Column */}
                  <div className="lg:col-span-1 bg-slate-50 dark:bg-slate-900/50 border border-slate-150 rounded-xl p-4 space-y-4">
                    <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Statistiques de la semaine</h4>
                    
                    {(() => {
                      const trendData = getAttendanceTrendData(attendance);
                      const totalPresent = trendData.reduce((sum, d) => sum + d.Present, 0);
                      const totalLate = trendData.reduce((sum, d) => sum + d.Late, 0);
                      const totalAbsent = trendData.reduce((sum, d) => sum + d.Absent, 0);
                      const averageRate = trendData.length > 0 
                        ? Math.round(trendData.reduce((sum, d) => sum + d.rate, 0) / trendData.length) 
                        : 100;

                      return (
                        <div className="space-y-3.5 text-xs">
                          <div>
                            <p className="text-slate-500">Taux de présence moyen</p>
                            <div className="flex items-baseline gap-1.5 mt-0.5">
                              <span className="text-2xl font-extrabold text-[#4f46e5]">{averageRate}%</span>
                              <span className="text-[10px] text-slate-400">sur 7j</span>
                            </div>
                          </div>
                          
                          <div className="border-t border-slate-200 dark:border-slate-700/60 pt-3 space-y-2">
                            <div className="flex justify-between">
                              <span className="text-slate-500">Total Présents :</span>
                              <span className="font-bold text-emerald-600">{totalPresent}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-slate-500">Total En Retard :</span>
                              <span className="font-bold text-amber-600">{totalLate}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-slate-500">Total Absents :</span>
                              <span className="font-bold text-red-600">{totalAbsent}</span>
                            </div>
                          </div>

                          <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700/50 p-2.5 rounded-lg text-[10px] text-slate-500 flex items-start gap-1.5 leading-normal">
                            <span className="text-xs">💡</span>
                            <span>Assiduité de l'établissement calculée en temps réel d'après les logs du terminal.</span>
                          </div>
                        </div>
                      );
                    })()}
                  </div>
                </div>
              </div>

              {/* CORE DASHBOARD ROW: LIVE FEED & QUICK PREPARATION */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                
                {/* COLUMN 1 & 2: RECENT ATTENDANCE LIVE FEED */}
                <div className="lg:col-span-2 bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm flex flex-col min-h-[400px]">
                  <div className="p-5 border-b border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row justify-between sm:items-center gap-4 bg-slate-50 dark:bg-slate-900/50/50">
                    <div>
                      <h3 className="font-bold text-slate-950 flex items-center gap-2">
                        <Fingerprint className="w-4 h-4 text-primary-600" />
                        Scans d'Empreintes en Direct (Biometric Terminal)
                      </h3>
                      <p className="text-xs text-slate-500">Flux d'assiduité temps réel des terminaux installés dans les locaux.</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      {/* Date picker filter */}
                      <div className="flex items-center gap-1.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 shadow-sm text-xs">
                        <Calendar className="w-3.5 h-3.5 text-slate-400" />
                        <span className="text-slate-500 font-medium hidden xs:inline">Filtrer par date :</span>
                        <input
                          id="attendance-date-picker"
                          type="date"
                          value={attendanceDateFilter}
                          onChange={(e) => setAttendanceDateFilter(e.target.value)}
                          className="bg-transparent text-slate-800 dark:text-slate-200 font-semibold focus:outline-none border-none p-0 cursor-pointer text-xs"
                        />
                        {attendanceDateFilter && (
                          <button
                            id="btn-clear-attendance-filter"
                            onClick={() => setAttendanceDateFilter('')}
                            className="p-0.5 hover:bg-slate-100 dark:bg-slate-800/50 rounded text-slate-400 hover:text-slate-600 dark:text-slate-400 transition-colors"
                            title="Effacer le filtre"
                          >
                            <span className="text-[10px] font-bold">✕</span>
                          </button>
                        )}
                      </div>

                      <button
                        id="btn-refresh-attendance"
                        onClick={fetchData}
                        className="p-1.5 hover:bg-slate-100 dark:bg-slate-800/50 rounded text-slate-500 transition-colors border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 shadow-sm flex items-center justify-center"
                        title="Rafraîchir"
                      >
                        <RefreshCw className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <div className="overflow-x-auto flex-1">
                    <table className="w-full text-left border-collapse">
                      <thead className="bg-slate-50 dark:bg-slate-900/50 text-[10px] text-slate-500 uppercase tracking-wider font-bold border-b border-slate-200 dark:border-slate-700">
                        <tr>
                          <th className="px-6 py-3">Élève / Classe</th>
                          <th className="px-6 py-3">Heure du Scan</th>
                          <th className="px-6 py-3">Statut</th>
                          <th className="px-6 py-3">Méthode de Vérification</th>
                        </tr>
                      </thead>
                      <tbody className="text-sm divide-y divide-slate-100">
                        <AnimatePresence mode="popLayout">
                          {filteredDashboardAttendance.length === 0 ? (
                            <motion.tr
                              key="empty"
                              initial={{ opacity: 0, y: 10 }}
                              animate={{ opacity: 1, y: 0 }}
                              exit={{ opacity: 0, y: -10 }}
                              transition={{ duration: 0.2 }}
                            >
                              <td colSpan={4} className="px-6 py-12 text-center text-slate-400">
                                {attendanceDateFilter
                                  ? `Aucune présence enregistrée pour la date : ${attendanceDateFilter}.`
                                  : "Aucune présence enregistrée aujourd'hui."}
                              </td>
                            </motion.tr>
                          ) : (
                            filteredDashboardAttendance.map((record) => (
                              <motion.tr
                                key={record.id}
                                layout
                                initial={{ opacity: 0, y: 12 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: -12 }}
                                transition={{ duration: 0.25, ease: "easeOut" }}
                                className="hover:bg-slate-50 dark:bg-slate-900/50/80 transition-colors"
                              >
                                <td className="px-6 py-4">
                                  <div className="flex items-center space-x-3">
                                    <div className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800/50 flex items-center justify-center font-bold text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 text-xs">
                                      {record.studentName.split(' ').map(n => n[0]).join('').substring(0, 2)}
                                    </div>
                                    <div>
                                      <p className="font-semibold text-slate-900 dark:text-slate-100">{record.studentName}</p>
                                      <p className="text-xs text-slate-400">{record.className}</p>
                                    </div>
                                  </div>
                                </td>
                                <td className="px-6 py-4">
                                  <p className="font-mono text-xs text-slate-600 dark:text-slate-400">{record.time}</p>
                                  <p className="text-[10px] text-slate-400">{record.date}</p>
                                </td>
                                <td className="px-6 py-4">
                                  <span className={`inline-flex px-2.5 py-1 rounded-full text-xs font-bold ${
                                    record.status === 'Present' ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' :
                                    record.status === 'Late' ? 'bg-amber-50 text-amber-700 border border-amber-100' :
                                    'bg-red-50 text-red-700 border border-red-100'
                                  }`}>
                                    {record.status === 'Present' ? 'PRÉSENT' : record.status === 'Late' ? 'EN RETARD' : 'ABSENT'}
                                  </span>
                                </td>
                                <td className="px-6 py-4">
                                  <div className="flex items-center gap-1.5 text-xs text-slate-500">
                                    <span className={`w-1.5 h-1.5 rounded-full ${record.verifiedBy === 'Fingerprint' ? 'bg-teal-500' : 'bg-slate-400'}`}></span>
                                    <span>{record.verifiedBy === 'Fingerprint' ? 'Biométrie OK' : 'Saisie Manuelle'}</span>
                                    <span className="text-[10px] text-slate-400 font-mono">({record.deviceIp})</span>
                                  </div>
                                </td>
                              </motion.tr>
                            ))
                          )}
                        </AnimatePresence>
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* COLUMN 3: SIDEBAR WIDGETS (NOTIFICATIONS & MESSAGE TO TEACHER) */}
                <div className="space-y-6">
                  {/* SMS / EMAIL SIMULATION LOGS */}
                  <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm p-5 flex flex-col">
                    <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3 mb-4">
                      <h3 className="font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                        <Bell className="w-4 h-4 text-accent-600" />
                        Simulateur de Notifications (Parents)
                      </h3>
                      <span className="bg-blue-50 text-blue-700 text-[10px] px-2 py-0.5 rounded font-bold">SMS & In-App</span>
                    </div>

                    <div className="space-y-3 max-h-[220px] overflow-y-auto pr-1">
                      {notifications.length === 0 ? (
                        <p className="text-xs text-slate-400 text-center py-4">Aucune notification récente.</p>
                      ) : (
                        notifications.slice(0, 5).map((ntf) => (
                          <div key={ntf.id} className="p-3 bg-slate-50 dark:bg-slate-900/50 rounded-lg border border-slate-150 space-y-1 text-xs">
                            <div className="flex justify-between items-center">
                              <span className={`text-[9px] font-extrabold uppercase px-1.5 py-0.5 rounded ${ntf.type === 'SMS' ? 'bg-orange-50 text-orange-700 border border-orange-100' : 'bg-indigo-50 text-indigo-700 border border-indigo-100'}`}>
                                {ntf.type}
                              </span>
                              <span className="text-[9px] text-slate-400 font-mono">{ntf.timestamp}</span>
                            </div>
                            <p className="font-semibold text-slate-700 dark:text-slate-300">Dest : {ntf.recipient}</p>
                            <p className="text-slate-600 dark:text-slate-400 text-[11px] leading-relaxed italic">"{ntf.content}"</p>
                            <div className="flex items-center gap-1 mt-1 text-[9px] text-emerald-600 font-bold">
                              <CheckCircle className="w-3 h-3 text-emerald-500" /> Remis avec succès
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>

                  {/* QUICK DEMO BIO DEVICES IN-APP CONTROL PANEL */}
                  <div className="bg-slate-900 rounded-xl p-5 text-white">
                    <h3 className="font-bold text-teal-400 flex items-center gap-1.5 mb-2">
                      <Sliders className="w-4 h-4" />
                      Appareils d'Empreintes Biométriques
                    </h3>
                    <p className="text-xs text-slate-400 leading-relaxed mb-4">
                      Simulateur matériel intégré. Cliquez ci-dessous pour ouvrir les contrôles du terminal d'empreintes de l'école.
                    </p>
                    <button
                      id="btn-goto-attendance"
                      onClick={() => setCurrentTab('attendance')}
                      className="w-full bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold py-2 px-4 rounded-lg transition-colors flex items-center justify-center gap-1.5 border border-slate-700"
                    >
                      <Fingerprint className="w-4 h-4 text-teal-400" />
                      Ouvrir le simulateur d'empreinte
                    </button>
                  </div>
                </div>

              </div>
            </div>
          )}

          {/* TAB 2: STUDENTS DIRECTORY & ENROLLMENT */}
          {currentTab === 'students' && (
            <div className="space-y-6 animate-fade-in">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white dark:bg-slate-800 p-5 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm">
                <div className="flex-1 relative w-full">
                  <span className="absolute left-3 top-2.5 text-slate-400">
                    <Search className="w-4 h-4" />
                  </span>
                  <input
                    id="search-students"
                    type="text"
                    placeholder="Rechercher par nom, numéro d'admission..."
                    value={studentSearch}
                    onChange={(e) => setStudentSearch(e.target.value)}
                    className="w-full bg-[#F8FAFC] border border-slate-200 dark:border-slate-700 rounded-lg pl-9 pr-4 py-2 text-xs focus:outline-none focus:border-primary-500"
                  />
                </div>

                <div className="flex gap-2 w-full sm:w-auto">
                  <select
                    id="filter-class"
                    value={classFilter}
                    onChange={(e) => setClassFilter(e.target.value)}
                    className="bg-white dark:bg-slate-800 text-xs border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-slate-700 dark:text-slate-300 focus:outline-none w-full sm:w-auto"
                  >
                    <option value="All">Toutes les classes</option>
                    <option value="6ème Primaire A">6ème Primaire A</option>
                    <option value="3ème Humanités Scientifique">3ème Humanités</option>
                  </select>

                  <button
                    id="btn-filter-starred"
                    onClick={() => setShowOnlyStarred(!showOnlyStarred)}
                    className={`text-xs font-semibold px-3 py-2 rounded-lg border transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                      showOnlyStarred
                        ? 'bg-amber-500 border-amber-500 text-white shadow-sm'
                        : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:bg-slate-900/50 hover:text-slate-900 dark:text-slate-100'
                    }`}
                    title="Filtrer les élèves nécessitant un suivi particulier"
                  >
                    <Star className={`w-3.5 h-3.5 ${showOnlyStarred ? 'fill-white text-white' : 'text-amber-500 fill-amber-400'}`} />
                    {showOnlyStarred ? 'Suivi prioritaire' : 'Tous'}
                  </button>

                  {(currentUser.role === 'School Director' || currentUser.role === 'Super Admin') && (
                    <button
                      id="btn-add-student-modal"
                      onClick={() => setIsRegisteringStudent(true)}
                      className="bg-primary-600 hover:bg-primary-500 text-white text-xs font-bold px-4 py-2 rounded-lg transition-colors flex items-center gap-1.5 whitespace-nowrap"
                    >
                      <Plus className="w-4 h-4" /> Inscrire un Élève
                    </button>
                  )}
                </div>
              </div>

              {/* TWO COLUMN GRID: LEFT = STUDENTS TABLE, RIGHT = SELECTED PROFILE & AI ANALYTICS */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                
                {/* STUDENTS TABLE COLUMN */}
                <div className="lg:col-span-2 bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden flex flex-col min-h-[400px]">
                  <div className="p-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50/50 flex justify-between items-center">
                    <h3 className="font-bold text-slate-900 dark:text-slate-100 text-sm">Registre Général ({filteredStudents.length} élèves listés)</h3>
                  </div>

                  {/* BULK ACTIONS BANNER */}
                  {selectedStudentIds.length > 0 && (
                    <div className="bg-primary-50 border-b border-primary-100 px-6 py-3 flex flex-col md:flex-row md:items-center justify-between gap-3 animate-fade-in font-sans">
                      <div className="flex items-center gap-2">
                        <span className="bg-primary-100 text-primary-800 text-xs font-bold px-2.5 py-1 rounded-full flex items-center gap-1">
                          <span>{selectedStudentIds.length}</span>
                          <span className="text-[10px]">sélectionné(s)</span>
                        </span>
                        {bulkClassToAssign ? (
                          <p className="text-xs font-medium text-slate-700 dark:text-slate-300">
                            Confirmer la réaffectation vers <strong className="font-bold text-primary-700">{bulkClassToAssign}</strong> ?
                          </p>
                        ) : (
                          <p className="text-xs font-medium text-slate-600 dark:text-slate-400">
                            Réaffecter la classe ou l'année d'étude pour la sélection en cours :
                          </p>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        {bulkClassToAssign ? (
                          <>
                            <button
                              id="btn-confirm-bulk"
                              onClick={() => handleBulkUpdateClass(bulkClassToAssign)}
                              className="bg-primary-600 hover:bg-primary-500 text-white font-bold text-xs px-3.5 py-1.5 rounded-lg shadow-sm transition-all flex items-center gap-1 cursor-pointer"
                            >
                              <Check className="w-3.5 h-3.5" /> Oui, Confirmer
                            </button>
                            <button
                              id="btn-cancel-bulk-assign"
                              onClick={() => setBulkClassToAssign('')}
                              className="bg-white dark:bg-slate-800 hover:bg-slate-50 dark:bg-slate-900/50 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-700 font-bold text-xs px-3 py-1.5 rounded-lg transition-all cursor-pointer"
                            >
                              Retour
                            </button>
                          </>
                        ) : (
                          <>
                            <select
                              id="select-bulk-class"
                              onChange={(e) => {
                                if (e.target.value) {
                                  setBulkClassToAssign(e.target.value);
                                }
                              }}
                              value={bulkClassToAssign}
                              className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs rounded-lg px-2.5 py-1.5 font-semibold text-slate-700 dark:text-slate-300 focus:outline-none focus:ring-1 focus:ring-primary-500 cursor-pointer"
                            >
                              <option value="">Changer la classe en lot...</option>
                              <option value="6ème Primaire A">6ème Primaire A</option>
                              <option value="3ème Humanités Scientifique">3ème Humanités</option>
                              <option value="7ème Année Éducative">7ème Année Éducative</option>
                              <option value="8ème Année Éducative">8ème Année Éducative</option>
                              <option value="1ère Humanités">1ère Humanités</option>
                              <option value="2ème Humanités">2ème Humanités</option>
                              <option value="Diplômé / Archivé">Diplômé / Archivé</option>
                            </select>

                            <button
                              id="btn-clear-selection"
                              onClick={() => setSelectedStudentIds([])}
                              className="text-slate-400 hover:text-slate-600 dark:text-slate-400 text-xs font-bold px-2 py-1.5 transition-colors"
                            >
                              Effacer
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  )}

                  {/* BULK FEEDBACK ALERT */}
                  {bulkFeedback && (
                    <div className={`px-6 py-3 border-b text-xs flex items-center justify-between ${
                      bulkFeedback.type === 'success' 
                        ? 'bg-emerald-50 border-emerald-100 text-emerald-800' 
                        : 'bg-red-50 border-red-100 text-red-800'
                    }`}>
                      <div className="flex items-center gap-2">
                        {bulkFeedback.type === 'success' ? (
                          <span className="text-emerald-600 font-bold">✓</span>
                        ) : (
                          <span className="text-red-600 font-bold">⚠️</span>
                        )}
                        <span>{bulkFeedback.message}</span>
                      </div>
                      <button 
                        onClick={() => setBulkFeedback(null)} 
                        className="text-slate-400 hover:text-slate-600 dark:text-slate-400 font-bold font-mono"
                      >
                        ×
                      </button>
                    </div>
                  )}

                  <div className="overflow-x-auto">
                    <table className="w-full text-left">
                      <thead className="bg-slate-50 dark:bg-slate-900/50 text-[10px] text-slate-500 uppercase tracking-wider font-bold border-b border-slate-200 dark:border-slate-700">
                        <tr>
                          <th className="px-4 py-3 w-10 text-center">
                            <input
                              type="checkbox"
                              ref={(el) => {
                                if (el) {
                                  el.indeterminate = isSomeFilteredSelected;
                                }
                              }}
                              checked={isAllFilteredSelected}
                              onChange={() => {
                                if (isAllFilteredSelected) {
                                  const filteredIds = filteredStudents.map(s => s.id);
                                  setSelectedStudentIds(prev => prev.filter(id => !filteredIds.includes(id)));
                                } else {
                                  const filteredIds = filteredStudents.map(s => s.id);
                                  setSelectedStudentIds(prev => Array.from(new Set([...prev, ...filteredIds])));
                                }
                              }}
                              className="w-4 h-4 rounded border-slate-300 text-primary-600 focus:ring-primary-500 cursor-pointer"
                            />
                          </th>
                          <th className="px-4 py-3">N° Admission</th>
                          <th className="px-6 py-3">Élève</th>
                          <th className="px-6 py-3">Classe</th>
                          <th className="px-6 py-3">Empreinte ID</th>
                          <th className="px-6 py-3">Moyenne Scolaire</th>
                          <th className="px-6 py-3 text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="text-xs divide-y divide-slate-100">
                        {filteredStudents.map((std) => (
                          <tr
                            key={std.id}
                            className={`hover:bg-slate-50 dark:bg-slate-900/50 cursor-pointer transition-colors ${selectedStudent?.id === std.id ? 'bg-blue-50/50 font-medium' : ''}`}
                            onClick={() => {
                              setSelectedStudent(std);
                              handleAnalyzeStudent(std.id);
                            }}
                          >
                            <td className="px-4 py-4 w-10 text-center" onClick={(e) => e.stopPropagation()}>
                              <input
                                type="checkbox"
                                checked={selectedStudentIds.includes(std.id)}
                                onChange={(e) => {
                                  setSelectedStudentIds(prev => {
                                    if (prev.includes(std.id)) {
                                      return prev.filter(id => id !== std.id);
                                    } else {
                                      return [...prev, std.id];
                                    }
                                  });
                                }}
                                className="w-4 h-4 rounded border-slate-300 text-primary-600 focus:ring-primary-500 cursor-pointer"
                              />
                            </td>
                            <td className="px-4 py-4 font-mono font-bold text-primary-600">{std.admissionNumber}</td>
                            <td className="px-6 py-4">
                              <div className="flex items-center space-x-3">
                                <img
                                  src={std.photo || 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=150'}
                                  alt={std.fullName}
                                  className="w-8 h-8 rounded-full object-cover border border-slate-200 dark:border-slate-700"
                                />
                                <div>
                                  <div className="flex items-center gap-1.5">
                                    <p className="font-bold text-slate-900 dark:text-slate-100">{std.fullName}</p>
                                    <button
                                      id={`btn-star-std-${std.id}`}
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        handleToggleStar(std.id, !!std.isStarred);
                                      }}
                                      className="p-0.5 hover:bg-slate-100 dark:bg-slate-800/50 rounded transition-colors focus:outline-none"
                                      title={std.isStarred ? "Retirer du suivi particulier / Favoris" : "Marquer comme élève prioritaire / Suivi particulier"}
                                    >
                                      <Star className={`w-3.5 h-3.5 ${std.isStarred ? 'text-amber-500 fill-amber-400' : 'text-slate-300 hover:text-amber-400'}`} />
                                    </button>
                                  </div>
                                  <p className="text-[10px] text-slate-400">{std.gender === 'M' ? 'Garçon' : 'Fille'} • Né le {std.dateOfBirth}</p>
                                </div>
                              </div>
                            </td>
                            <td className="px-6 py-4 text-slate-700 dark:text-slate-300">{std.className}</td>
                            <td className="px-6 py-4 font-mono font-semibold text-teal-600">{std.fingerprintId}</td>
                            <td className="px-6 py-4 font-bold text-slate-900 dark:text-slate-100">{std.performanceSummary.averageMark}%</td>
                            <td className="px-6 py-4 text-right">
                              <button
                                className="bg-slate-900 hover:bg-slate-800 text-white font-semibold py-1 px-2.5 rounded text-[11px] transition-colors inline-flex items-center gap-1"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setSelectedStudent(std);
                                  handleAnalyzeStudent(std.id);
                                }}
                              >
                                <Sparkles className="w-3 h-3 text-accent-400" /> Analyser
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* STUDENT DETAILED PROFILE & DYNAMIC AI ANALYTICS COLUMN */}
                <div className="space-y-6">
                  {selectedStudent ? (
                    <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden flex flex-col p-6 space-y-6">
                      
                      {/* Student Identity Capsule */}
                      <div className="text-center pb-4 border-b border-slate-100 dark:border-slate-800">
                        <img
                          src={selectedStudent.photo}
                          alt={selectedStudent.fullName}
                          className="w-20 h-20 rounded-2xl object-cover border-2 border-primary-100 mx-auto shadow"
                        />
                        <div className="flex items-center justify-center gap-1.5 mt-3">
                          <h3 className="text-lg font-bold text-slate-950 font-heading">{selectedStudent.fullName}</h3>
                          <button
                            id="btn-toggle-favorite-detail"
                            onClick={() => handleToggleStar(selectedStudent.id, !!selectedStudent.isStarred)}
                            className="p-1 hover:bg-slate-100 dark:bg-slate-800/50 rounded-full transition-colors focus:outline-none"
                            title={selectedStudent.isStarred ? "Retirer du suivi particulier / Favoris" : "Marquer comme élève prioritaire / Suivi particulier"}
                          >
                            <Star className={`w-5 h-5 ${selectedStudent.isStarred ? 'text-amber-500 fill-amber-400 animate-pulse' : 'text-slate-300 hover:text-amber-400'}`} />
                          </button>
                        </div>
                        <p className="text-xs text-slate-500 mt-0.5">N° Admission: <span className="font-mono font-bold text-primary-600">{selectedStudent.admissionNumber}</span></p>
                        
                        {selectedStudent.isStarred && (
                          <div className="mt-2.5 inline-flex items-center gap-1.5 bg-amber-50 border border-amber-200 text-amber-800 text-[10px] font-bold px-3 py-1 rounded-lg">
                            <Star className="w-3 h-3 fill-amber-500 text-amber-500" />
                            <span>SUIVI PARTICULIER / ÉLÈVE PRIORITAIRE</span>
                          </div>
                        )}
                        
                        <div className="mt-2">
                          <span className="inline-block bg-slate-100 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-bold px-3 py-1 rounded-full text-[10px] uppercase">
                            {selectedStudent.className}
                          </span>
                        </div>
                      </div>

                      {/* Parent / Tutor Details */}
                      <div>
                        <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Tuteur / Parent d'élève</h4>
                        <div className="bg-slate-50 dark:bg-slate-900/50 p-3 rounded-lg border border-slate-150 text-xs space-y-1">
                          <p className="font-bold text-slate-900 dark:text-slate-100">{selectedStudent.parentName}</p>
                          <p className="text-slate-600 dark:text-slate-400">📞 {selectedStudent.parentPhone}</p>
                          <p className="text-slate-600 dark:text-slate-400">📧 {selectedStudent.parentEmail}</p>
                        </div>
                      </div>

                      {/* Attendance Counters summary */}
                      <div>
                        <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Statistiques d'assiduité biométrique</h4>
                        <div className="grid grid-cols-4 gap-2 text-center">
                          <div className="p-2 bg-emerald-50 rounded border border-emerald-100">
                            <p className="text-xs text-emerald-800 font-bold">Présent</p>
                            <p className="text-lg font-extrabold text-emerald-950">{selectedStudent.attendanceSummary.present}</p>
                          </div>
                          <div className="p-2 bg-amber-50 rounded border border-amber-100">
                            <p className="text-xs text-amber-800 font-bold">Retard</p>
                            <p className="text-lg font-extrabold text-amber-950">{selectedStudent.attendanceSummary.late}</p>
                          </div>
                          <div className="p-2 bg-red-50 rounded border border-red-100">
                            <p className="text-xs text-red-800 font-bold">Absent</p>
                            <p className="text-lg font-extrabold text-red-950">{selectedStudent.attendanceSummary.absent}</p>
                          </div>
                          <div className="p-2 bg-slate-50 dark:bg-slate-900/50 rounded border border-slate-150">
                            <p className="text-xs text-slate-600 dark:text-slate-400 font-bold">Excusé</p>
                            <p className="text-lg font-extrabold text-slate-950">{selectedStudent.attendanceSummary.excused}</p>
                          </div>
                        </div>
                      </div>

                      {/* DEEP GEMINI AI PERFORMANCE INSIGHT PANEL */}
                      <div className="bg-slate-950 rounded-xl p-5 border border-slate-800 text-white relative overflow-hidden">
                        <div className="absolute top-0 right-0 w-32 h-32 bg-primary-600/5 rounded-full blur-2xl pointer-events-none"></div>
                        
                        <div className="flex items-center justify-between border-b border-slate-800 pb-3 mb-4">
                          <div className="flex items-center space-x-1.5 text-teal-400">
                            <Sparkles className="w-4 h-4 text-accent-400" />
                            <h4 className="font-bold text-sm">Rapport Analytique IA</h4>
                          </div>
                          <span className="text-[10px] bg-accent-500/10 text-accent-400 px-2 py-0.5 rounded font-bold font-mono">Gemini 3.5</span>
                        </div>

                        {isAnalyzingStudent ? (
                          <div className="py-8 text-center space-y-2">
                            <RefreshCw className="w-6 h-6 animate-spin text-teal-400 mx-auto" />
                            <p className="text-xs text-slate-400 font-mono">Génération de l'analyse académique en cours...</p>
                          </div>
                        ) : analysisError ? (
                          <div className="p-3 bg-red-950/20 border border-red-900/40 text-red-400 text-xs rounded-lg">
                            {analysisError}
                          </div>
                        ) : studentAnalysis ? (
                          <div className="space-y-4 text-xs font-mono">
                            <div className="flex justify-between items-center bg-slate-900 p-2 rounded">
                              <span>Niveau de Risque :</span>
                              <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                                studentAnalysis.riskScore === 'Low' ? 'bg-emerald-500/10 text-emerald-400' :
                                studentAnalysis.riskScore === 'Medium' ? 'bg-amber-500/10 text-amber-400' :
                                'bg-red-500/10 text-red-400'
                              }`}>
                                {studentAnalysis.riskScore === 'Low' ? 'BAS (Fidèle)' : studentAnalysis.riskScore === 'Medium' ? 'MODÉRÉ' : 'ÉLEVÉ (DANGER)'}
                              </span>
                            </div>

                            <div className="space-y-1">
                              <span className="text-slate-400 text-[10px] font-semibold block uppercase">Matières à renforcer :</span>
                              <div className="flex flex-wrap gap-1">
                                {studentAnalysis.weakSubjects.map((sub, i) => (
                                  <span key={i} className="bg-red-500/10 text-red-400 text-[10px] px-2 py-0.5 rounded">
                                    {sub}
                                  </span>
                                ))}
                              </div>
                            </div>

                            <div className="space-y-1">
                              <span className="text-slate-400 text-[10px] font-semibold block uppercase">Corrélation Assiduité-Résultats :</span>
                              <p className="text-[11px] text-slate-300 italic leading-relaxed">"{studentAnalysis.attendanceCorrelation}"</p>
                            </div>

                            <div className="border-t border-slate-800 pt-3 space-y-2">
                              <span className="text-teal-400 text-[10px] font-semibold block uppercase">Recommandation Principale :</span>
                              <p className="text-[11px] text-slate-200 leading-relaxed">👤 <strong>Pour le Parent :</strong> {studentAnalysis.recommendations.parent[0]}</p>
                              <p className="text-[11px] text-slate-200 leading-relaxed">👩‍🏫 <strong>Pour l'Enseignant :</strong> {studentAnalysis.recommendations.teacher[0]}</p>
                            </div>
                          </div>
                        ) : (
                          <div className="text-center py-6">
                            <p className="text-xs text-slate-400">Aucune donnée chargée.</p>
                          </div>
                        )}
                      </div>

                    </div>
                  ) : (
                    <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm p-8 text-center text-slate-400">
                      <Users className="w-12 h-12 text-slate-200 mx-auto mb-3" />
                      <p className="text-sm font-semibold">Aucun élève sélectionné</p>
                      <p className="text-xs mt-1">Sélectionnez un élève dans la table de gauche pour inspecter son profil, ses assiduités biométriques, et lancer l'analyse prédictive IA.</p>
                    </div>
                  )}
                </div>

              </div>
            </div>
          )}

          {/* TAB 3: BIOMETRIC ATTENDANCE SIMULATION ENGINE */}
          {currentTab === 'attendance' && (
            <div className="space-y-6 animate-fade-in">
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                
                {/* MATERIEL DEVICE CONTROLS WIDGET */}
                <div className="lg:col-span-1 bg-slate-900 text-white rounded-2xl border border-slate-800 p-6 shadow-xl flex flex-col justify-between">
                  <div>
                    <div className="inline-flex w-12 h-12 bg-primary-600 rounded-xl items-center justify-center mb-4">
                      <Fingerprint className="w-6 h-6 text-white" />
                    </div>
                    <h3 className="text-xl font-bold font-heading">Lecteur d'Empreintes Virtuel</h3>
                    <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                      L'authentification par empreintes digitales est simulée par API. Choisissez un élève, le statut du scan, puis déclenchez la numérisation.
                    </p>

                    <div className="space-y-4 mt-6">
                      <div>
                        <label className="block text-[10px] font-semibold text-slate-400 uppercase tracking-wider mb-1.5">
                          Élève à numériser
                        </label>
                        <select
                          id="scan-student-select"
                          value={selectedScanStudent}
                          onChange={(e) => setSelectedScanStudent(e.target.value)}
                          className="w-full bg-slate-950 border border-slate-800 text-white text-xs rounded-lg px-3 py-2.5 focus:outline-none focus:border-primary-500"
                        >
                          {students.map((s) => (
                            <option key={s.id} value={s.id}>
                              {s.fullName} ({s.className})
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-[10px] font-semibold text-slate-400 uppercase tracking-wider mb-1.5">
                          Statut de l'arrivée
                        </label>
                        <div className="grid grid-cols-2 gap-2 text-xs">
                          <button
                            id="scan-status-present"
                            type="button"
                            onClick={() => setScanStatus('Present')}
                            className={`px-3 py-2 rounded-lg border font-bold transition-all ${scanStatus === 'Present' ? 'bg-emerald-600 text-white border-emerald-500 shadow-md shadow-emerald-500/15' : 'bg-slate-950 text-slate-400 border-slate-800'}`}
                          >
                            Présent (À l'heure)
                          </button>
                          <button
                            id="scan-status-late"
                            type="button"
                            onClick={() => setScanStatus('Late')}
                            className={`px-3 py-2 rounded-lg border font-bold transition-all ${scanStatus === 'Late' ? 'bg-amber-600 text-white border-amber-500 shadow-md shadow-amber-500/15' : 'bg-slate-950 text-slate-400 border-slate-800'}`}
                          >
                            En Retard
                          </button>
                          <button
                            id="scan-status-absent"
                            type="button"
                            onClick={() => setScanStatus('Absent')}
                            className={`px-3 py-2 rounded-lg border font-bold transition-all ${scanStatus === 'Absent' ? 'bg-red-600 text-white border-red-500 shadow-md shadow-red-500/15' : 'bg-slate-950 text-slate-400 border-slate-800'}`}
                          >
                            Absent
                          </button>
                          <button
                            id="scan-status-excused"
                            type="button"
                            onClick={() => setScanStatus('Excused')}
                            className={`px-3 py-2 rounded-lg border font-bold transition-all ${scanStatus === 'Excused' ? 'bg-slate-800 text-white border-slate-700' : 'bg-slate-950 text-slate-400 border-slate-800'}`}
                          >
                            Excusé
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="mt-8 border-t border-slate-800 pt-6 space-y-4">
                    {scanSuccessMessage && (
                      <div id="scan-feedback" className="p-3 rounded-lg text-xs bg-slate-950/80 border border-slate-800 text-teal-400 leading-relaxed font-mono">
                        {scanSuccessMessage}
                      </div>
                    )}

                    <button
                      id="btn-scan-trigger"
                      onClick={handleSimulateBiometricScan}
                      disabled={isScanning}
                      className="w-full bg-primary-600 hover:bg-primary-500 text-white text-xs font-extrabold py-3 rounded-lg shadow-lg shadow-primary-500/10 transition-colors flex items-center justify-center gap-1.5"
                    >
                      {isScanning ? (
                        <>
                          <RefreshCw className="w-4 h-4 animate-spin" />
                          <span>Validation de l'empreinte...</span>
                        </>
                      ) : (
                        <>
                          <Fingerprint className="w-4 h-4 text-teal-400" />
                          <span>Déclencher le Scan d'Empreinte</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {/* HARDWARE SPECIFICATION & LOG ANALYSIS WORKFLOW */}
                <div className="lg:col-span-2 bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-6 flex flex-col justify-between">
                  <div className="space-y-5">
                    <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100 font-heading">Description du flux d'inscription biométrique</h3>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="p-4 bg-[#F8FAFC] rounded-xl border border-slate-200 dark:border-slate-700 text-xs space-y-2">
                        <span className="w-6 h-6 rounded-full bg-primary-100 text-primary-600 font-bold flex items-center justify-center">1</span>
                        <h4 className="font-bold text-slate-900 dark:text-slate-100">Enregistrement initial (Template unique)</h4>
                        <p className="text-slate-500 leading-relaxed">
                          Chaque élève est numérisé 3 fois pour extraire les minuties (caractéristiques géométriques uniques). Le scan est converti en gabarit binaire sécurisé, puis haché en base de données.
                        </p>
                      </div>

                      <div className="p-4 bg-[#F8FAFC] rounded-xl border border-slate-200 dark:border-slate-700 text-xs space-y-2">
                        <span className="w-6 h-6 rounded-full bg-primary-100 text-primary-600 font-bold flex items-center justify-center">2</span>
                        <h4 className="font-bold text-slate-900 dark:text-slate-100">Notification en temps réel (SMS de l'école)</h4>
                        <p className="text-slate-500 leading-relaxed">
                          Dès qu'une empreinte est identifiée sur le lecteur de l'école, l'API transmet le statut au serveur. Une passerelle SMS génère un message push instantané au numéro du parent d'élève configuré.
                        </p>
                      </div>
                    </div>

                    <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
                      <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">Audit de Sécurité — Traces d'accès biométriques (RDC)</h4>
                      <div className="bg-slate-950 text-slate-300 p-4 rounded-lg border border-slate-800 font-mono text-xs space-y-1.5 max-h-[160px] overflow-y-auto">
                        {auditLogs.map((log) => (
                          <div key={log.id} className="text-[11px] leading-relaxed">
                            <span className="text-slate-500">[{log.timestamp}]</span>{' '}
                            <span className="text-teal-400">({log.ipAddress})</span>{' '}
                            <span className="text-white font-bold">{log.role} :</span>{' '}
                            <span>{log.action}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="mt-6 p-4 bg-amber-50 border border-amber-200 text-amber-800 text-xs rounded-xl flex gap-2">
                    <Info className="w-5 h-5 flex-shrink-0" />
                    <div>
                      <p className="font-bold">Démo Interactive pour Investisseurs :</p>
                      <p className="mt-0.5 leading-relaxed">
                        Pour tester les alertes en direct, ouvrez le <strong>Tableau de bord</strong> principal, cliquez sur <strong>"Déclencher le Scan"</strong> sur cette page, puis revenez au Tableau de bord pour constater la mise à jour des statistiques et de la notification SMS parents en temps réel.
                      </p>
                    </div>
                  </div>
                </div>

              </div>
            </div>
          )}

          {/* TAB 4: AI ASSISTANT & LESSON PLAN GENERATOR */}
          {currentTab === 'ai-workspace' && (
            <div className="space-y-6 animate-fade-in">
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                
                {/* LESSON INPUT SPECIFICATION FORM */}
                <div className="lg:col-span-1 bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-6 shadow-sm flex flex-col justify-between">
                  <form onSubmit={handleGenerateLessonPlan} className="space-y-5">
                    <div className="flex items-center space-x-2 text-primary-600">
                      <Sparkles className="w-5 h-5 text-accent-500" />
                      <h3 className="font-bold text-slate-900 dark:text-slate-100 font-heading">Planificateur IA</h3>
                    </div>
                    <p className="text-xs text-slate-500 leading-relaxed">
                      Alimenté par <strong className="text-primary-600">Gemini 3.5 Flash</strong>, cet outil conçoit des fiches de préparation de leçon complètes conformes au programme d'enseignement en RDC.
                    </p>

                    <div>
                      <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Matière / Discipline</label>
                      <select
                        id="lesson-subject"
                        value={lessonRequest.subject}
                        onChange={(e) => setLessonRequest({ ...lessonRequest, subject: e.target.value })}
                        className="w-full bg-[#F8FAFC] border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-primary-500"
                      >
                        <option value="Mathématiques">Mathématiques</option>
                        <option value="Physique">Physique</option>
                        <option value="Chimie">Chimie</option>
                        <option value="Français">Français</option>
                        <option value="Histoire">Histoire / Géographie</option>
                        <option value="Sciences de la Vie">Sciences de la Vie et de la Terre (SVT)</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Classe d'Enseignement</label>
                      <select
                        id="lesson-grade"
                        value={lessonRequest.gradeClass}
                        onChange={(e) => setLessonRequest({ ...lessonRequest, gradeClass: e.target.value })}
                        className="w-full bg-[#F8FAFC] border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-primary-500"
                      >
                        <option value="6ème Primaire A">6ème Primaire A</option>
                        <option value="3ème Humanités Scientifique">3ème Humanités Scientifique</option>
                        <option value="4ème Humanités Littéraire">4ème Humanités Littéraire</option>
                        <option value="Examen d'État (Terminale)">Préparation Examen d'État (Terminale)</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Sujet de la Leçon (Leçon du Jour)</label>
                      <input
                        id="lesson-topic"
                        type="text"
                        value={lessonRequest.topic}
                        onChange={(e) => setLessonRequest({ ...lessonRequest, topic: e.target.value })}
                        className="w-full bg-[#F8FAFC] border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-primary-500"
                        placeholder="Ex: Équations du premier degré"
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Durée de la séance (Minutes)</label>
                      <input
                        id="lesson-duration"
                        type="number"
                        value={lessonRequest.durationMinutes}
                        onChange={(e) => setLessonRequest({ ...lessonRequest, durationMinutes: Number(e.target.value) })}
                        className="w-full bg-[#F8FAFC] border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-primary-500"
                      />
                    </div>

                    {planError && (
                      <div id="ai-error-banner" className="p-3 bg-red-50 rounded-lg border border-red-100 text-red-700 text-xs">
                        {planError}
                      </div>
                    )}

                    <button
                      id="btn-generate-lesson"
                      type="submit"
                      disabled={isGeneratingPlan}
                      className="w-full bg-primary-600 hover:bg-primary-500 text-white text-xs font-bold py-2.5 rounded-lg transition-all flex items-center justify-center gap-1.5 shadow"
                    >
                      {isGeneratingPlan ? (
                        <>
                          <RefreshCw className="w-4 h-4 animate-spin" />
                          <span>Génération IA en cours...</span>
                        </>
                      ) : (
                        <>
                          <Sparkles className="w-4 h-4 text-accent-400" />
                          <span>Générer la préparation de leçon</span>
                        </>
                      )}
                    </button>
                  </form>

                  <div className="mt-6 bg-slate-900 text-white rounded-xl p-4 text-[11px] leading-relaxed border border-slate-800">
                    💡 <span className="font-bold text-teal-400">Astuce :</span> L'intelligence artificielle conçoit les objectifs opérationnels, le matériel didactique, la motivation du cours, les activités de classe minutées, et génère des devoirs de maison spécifiques.
                  </div>
                </div>

                {/* AI RESULT GENERATED PLAN VIEW */}
                <div className="lg:col-span-2 bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-6 flex flex-col justify-between min-h-[500px]">
                  {lessonPlan ? (
                    <div className="space-y-6">
                      <div className="flex justify-between items-center border-b border-slate-100 dark:border-slate-800 pb-4">
                        <div>
                          <span className="text-[10px] bg-primary-50 text-primary-700 border border-primary-200 px-2.5 py-1 rounded font-bold uppercase tracking-wider">PREPARATION DE LEÇON</span>
                          <h3 className="text-xl font-bold text-slate-900 dark:text-slate-100 mt-2 font-heading">{lessonRequest.topic}</h3>
                          <p className="text-xs text-slate-500">Matière: {lessonRequest.subject} • Classe: {lessonRequest.gradeClass} • Durée: {lessonRequest.durationMinutes} min</p>
                        </div>
                        <button
                          onClick={() => window.print()}
                          className="bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold py-1.5 px-3 rounded flex items-center gap-1.5"
                        >
                          <FileDown className="w-3.5 h-3.5" /> Imprimer la Fiche
                        </button>
                      </div>

                      <div className="space-y-5 text-sm max-h-[420px] overflow-y-auto pr-1">
                        
                        {/* Section 1: Objectives */}
                        <div className="space-y-2">
                          <h4 className="font-bold text-slate-900 dark:text-slate-100 border-l-4 border-primary-600 pl-2">I. Objectifs Opérationnels</h4>
                          <ul className="list-disc list-inside text-xs text-slate-600 dark:text-slate-400 space-y-1">
                            {lessonPlan.objectives.map((obj, i) => <li key={i}>{obj}</li>)}
                          </ul>
                        </div>

                        {/* Section 2: Materials */}
                        <div className="space-y-2">
                          <h4 className="font-bold text-slate-900 dark:text-slate-100 border-l-4 border-primary-600 pl-2">II. Matériel Didactique</h4>
                          <ul className="list-disc list-inside text-xs text-slate-600 dark:text-slate-400 space-y-1">
                            {lessonPlan.materials.map((mat, i) => <li key={i}>{mat}</li>)}
                          </ul>
                        </div>

                        {/* Section 3: Introduction */}
                        <div className="space-y-2">
                          <h4 className="font-bold text-slate-900 dark:text-slate-100 border-l-4 border-primary-600 pl-2">III. Introduction / Motivation de classe</h4>
                          <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed bg-[#F8FAFC] p-3 rounded-lg border border-slate-150 italic">
                            "{lessonPlan.introduction}"
                          </p>
                        </div>

                        {/* Section 4: Activities and examples */}
                        <div className="space-y-2">
                          <h4 className="font-bold text-slate-900 dark:text-slate-100 border-l-4 border-primary-600 pl-2">IV. Déroulement du cours / Activités pédagogiques</h4>
                          <div className="space-y-2">
                            {lessonPlan.activities.map((act, i) => (
                              <div key={i} className="text-xs text-slate-600 dark:text-slate-400 bg-[#F8FAFC] p-2.5 rounded border border-slate-150">
                                <strong>Étape {i + 1} :</strong> {act}
                              </div>
                            ))}
                          </div>
                        </div>

                        {/* Section 5: Concrete examples */}
                        <div className="space-y-2">
                          <h4 className="font-bold text-slate-900 dark:text-slate-100 border-l-4 border-primary-600 pl-2">V. Exemples et Illustrations</h4>
                          <ul className="list-disc list-inside text-xs text-slate-600 dark:text-slate-400 space-y-1">
                            {lessonPlan.examples.map((ex, i) => <li key={i}>{ex}</li>)}
                          </ul>
                        </div>

                        {/* Section 6: Classroom Exercises & Devoir */}
                        <div className="space-y-2">
                          <h4 className="font-bold text-slate-900 dark:text-slate-100 border-l-4 border-primary-600 pl-2">VI. Exercices d'application & Travail proposé</h4>
                          <div className="p-3 bg-teal-50/50 rounded-lg border border-teal-100 text-xs text-slate-600 dark:text-slate-400 space-y-2">
                            <p><strong>Exercices en classe :</strong></p>
                            <ul className="list-decimal list-inside space-y-1 font-mono text-[11px]">
                              {lessonPlan.exercises.map((exe, i) => <li key={i}>{exe}</li>)}
                            </ul>
                            <div className="pt-2 border-t border-teal-100">
                              <p><strong>Devoir à domicile :</strong></p>
                              <p className="italic">{lessonPlan.homework}</p>
                            </div>
                          </div>
                        </div>

                      </div>
                    </div>
                  ) : (
                    <div className="my-auto text-center text-slate-400 p-8 space-y-3">
                      <Sparkles className="w-16 h-16 text-primary-200 mx-auto" />
                      <p className="text-base font-semibold text-slate-950">Aucun plan de leçon généré pour l'instant</p>
                      <p className="text-xs max-w-md mx-auto">
                        Saisissez les informations dans le formulaire de gauche, puis cliquez sur "Générer la préparation" pour obtenir instantanément une fiche pédagogique interactive alimentée par l'IA.
                      </p>
                    </div>
                  )}
                </div>

              </div>
            </div>
          )}

          {/* TAB 5: BULLETIN DE NOTES & EXAMS */}
          {currentTab === 'grades' && (() => {
            const currentSelectedStudent = students.find(s => s.id === selectedStudentIdForBulletin);
            const studentGrades = currentSelectedStudent ? grades.filter(g => g.studentId === currentSelectedStudent.id) : [];
            
            // Calculate computed averages for preview
            let totalMarks = 0;
            let totalMax = 0;
            studentGrades.forEach(g => {
              totalMarks += g.marks;
              totalMax += g.maxMarks;
            });
            const computedAverage = totalMax > 0 ? parseFloat(((totalMarks / totalMax) * 100).toFixed(1)) : (currentSelectedStudent?.performanceSummary.averageMark || 0);
            
            return (
              <div className="space-y-6 animate-fade-in">
                {/* Header */}
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white dark:bg-slate-800 p-5 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm">
                  <div>
                    <h3 className="font-bold text-slate-900 dark:text-slate-100 font-heading text-lg">Bulletins & Évaluations Scolaires</h3>
                    <p className="text-xs text-slate-500 mt-1">Générez et téléchargez le bulletin officiel conforme au programme de l'EPST (DRC).</p>
                  </div>
                  
                  <div className="flex items-center gap-2.5">
                    {currentUser && currentUser.role === 'Teacher' && (
                      <button
                        id="btn-add-grade-modal"
                        onClick={() => {
                          if (students.length > 0) {
                            setNewGradeForm({ ...newGradeForm, studentId: students[0].id });
                          }
                          setIsAddingGrade(true);
                        }}
                        className="bg-primary-600 hover:bg-primary-500 text-white text-xs font-bold px-4 py-2 rounded-lg transition-colors flex items-center gap-1.5 shadow-sm"
                      >
                        <Plus className="w-4 h-4" /> Encoder une Note
                      </button>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
                  {/* LEFT COLUMN: Student Selector & Info */}
                  <div className="xl:col-span-1 space-y-6">
                    <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm p-5 space-y-4 font-sans">
                      <div>
                        <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Sélection de l'Élève</h4>
                        
                        {/* If Admin/Teacher/Director, show dropdown */}
                        {currentUser && ['Super Admin', 'School Director', 'Teacher'].includes(currentUser.role) ? (
                          <select
                            id="select-student-bulletin"
                            value={selectedStudentIdForBulletin}
                            onChange={(e) => setSelectedStudentIdForBulletin(e.target.value)}
                            className="w-full bg-[#F8FAFC] border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-primary-500 font-semibold text-slate-800 dark:text-slate-200 cursor-pointer"
                          >
                            {students.map((student) => (
                              <option key={student.id} value={student.id}>
                                {student.fullName} ({student.className})
                              </option>
                            ))}
                          </select>
                        ) : (
                          // For parent/student
                          <div className="p-3 bg-slate-50 dark:bg-slate-900/50 border border-slate-100 dark:border-slate-800 rounded-lg flex items-center justify-between">
                            <span className="font-bold text-xs text-slate-800 dark:text-slate-200">{currentSelectedStudent?.fullName}</span>
                            <span className="bg-primary-50 text-primary-700 text-[10px] font-bold px-2 py-0.5 rounded-full">{currentSelectedStudent?.className}</span>
                          </div>
                        )}
                      </div>

                      {/* Student Card Summary */}
                      {currentSelectedStudent && (
                        <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-3 text-xs">
                          <div className="flex items-center gap-3">
                            <img
                              src={currentSelectedStudent.photo}
                              alt={currentSelectedStudent.fullName}
                              referrerPolicy="no-referrer"
                              className="w-12 h-12 rounded-lg object-cover bg-slate-100 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700"
                            />
                            <div>
                              <p className="font-bold text-slate-900 dark:text-slate-100">{currentSelectedStudent.fullName}</p>
                              <p className="text-[10px] text-slate-500">Matricule : {currentSelectedStudent.admissionNumber}</p>
                            </div>
                          </div>

                          <div className="grid grid-cols-2 gap-2.5 pt-1.5">
                            <div className="bg-slate-50 dark:bg-slate-900/50 p-2.5 rounded-lg border border-slate-100 dark:border-slate-800">
                              <p className="text-[10px] text-slate-400 font-semibold uppercase">Moyenne</p>
                              <p className="text-sm font-bold text-primary-600 mt-0.5">{computedAverage}%</p>
                            </div>
                            <div className="bg-slate-50 dark:bg-slate-900/50 p-2.5 rounded-lg border border-slate-100 dark:border-slate-800">
                              <p className="text-[10px] text-slate-400 font-semibold uppercase">Classement</p>
                              <p className="text-sm font-bold text-slate-700 dark:text-slate-300 mt-0.5">
                                {currentSelectedStudent.performanceSummary.rank}e <span className="text-[10px] font-normal text-slate-400">/ {currentSelectedStudent.performanceSummary.totalStudents}</span>
                              </p>
                            </div>
                          </div>

                          <button
                            id="btn-export-bulletin-pdf"
                            onClick={() => handleExportPDF(currentSelectedStudent)}
                            className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-2 px-4 rounded-lg shadow transition-all cursor-pointer flex items-center justify-center gap-2 mt-2"
                          >
                            <FileDown className="w-4 h-4" />
                            Exporter en PDF
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* RIGHT COLUMN: Interactive Bulletin Mockup/Preview */}
                  <div className="xl:col-span-2">
                    {currentSelectedStudent ? (
                      <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden">
                        {/* Preview Top Header bar */}
                        <div className="px-5 py-3 border-b border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50/50 flex justify-between items-center">
                          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                            <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                            Aperçu avant impression du Bulletin
                          </span>
                          
                          <button
                            id="btn-preview-download-pdf"
                            onClick={() => handleExportPDF(currentSelectedStudent)}
                            className="bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-xs font-bold px-3 py-1.5 rounded-md transition-all cursor-pointer flex items-center gap-1"
                          >
                            <FileDown className="w-3.5 h-3.5" />
                            Télécharger
                          </button>
                        </div>

                        {/* Interactive Bulletin Page Mockup */}
                        <div className="p-6 md:p-8 space-y-6 text-slate-800 dark:text-slate-200 bg-gradient-to-b from-white to-slate-50/20 max-w-full overflow-x-auto">
                          {/* Official Ministry Header */}
                          <div className="text-center space-y-1">
                            <p className="text-[9px] font-bold tracking-wider text-slate-400 uppercase">République Démocratique du Congo</p>
                            <p className="text-[9px] text-slate-500 uppercase">Ministère de l'Enseignement Primaire, Secondaire et Technique (EPST)</p>
                            <h4 className="font-extrabold text-slate-900 dark:text-slate-100 text-sm tracking-tight font-heading">COMPLEXE SCOLAIRE EDUSMART</h4>
                            <p className="text-[8px] text-slate-400">PROVINCE ÉDUCATIVE : KINSHASA | CODE : ES-40122</p>
                            <div className="w-16 h-0.5 bg-slate-300 mx-auto mt-2"></div>
                          </div>

                          {/* Report Title Banner */}
                          <div className="bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700 rounded-lg p-3 text-center">
                            <p className="text-[10px] font-extrabold text-slate-700 dark:text-slate-300 uppercase tracking-wider">Bulletin Scolaire — Deuxième Trimestre</p>
                          </div>

                          {/* Student Info Box */}
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs bg-slate-50 dark:bg-slate-900/50/50 p-4 rounded-xl border border-slate-200 dark:border-slate-700/60">
                            <div className="space-y-1.5">
                              <p className="text-slate-500">Nom de l'élève : <strong className="font-semibold text-slate-900 dark:text-slate-100">{currentSelectedStudent.fullName}</strong></p>
                              <p className="text-slate-500">Classe : <strong className="font-semibold text-slate-900 dark:text-slate-100">{currentSelectedStudent.className}</strong></p>
                              <p className="text-slate-500">Sexe : <strong className="font-semibold text-slate-900 dark:text-slate-100">{currentSelectedStudent.gender === 'M' ? 'Masculin' : 'Féminin'}</strong></p>
                              <p className="text-slate-500">Matricule : <strong className="font-semibold text-slate-900 dark:text-slate-100 font-mono">{currentSelectedStudent.admissionNumber}</strong></p>
                            </div>
                            <div className="space-y-1.5">
                              <p className="text-slate-500">Parent responsable : <strong className="font-semibold text-slate-900 dark:text-slate-100">{currentSelectedStudent.parentName}</strong></p>
                              <p className="text-slate-500">Date de Naissance : <strong className="font-semibold text-slate-900 dark:text-slate-100">{currentSelectedStudent.dateOfBirth}</strong></p>
                              <p className="text-slate-500">Année scolaire : <strong className="font-semibold text-slate-900 dark:text-slate-100">2025 - 2026</strong></p>
                            </div>
                          </div>

                          {/* Results Table */}
                          <div className="border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden shadow-sm bg-white dark:bg-slate-800">
                            <table className="w-full text-left text-xs border-collapse">
                              <thead>
                                <tr className="bg-slate-900 text-white font-bold text-[10px] uppercase tracking-wider">
                                  <th className="py-2.5 px-3">Matière / Discipline</th>
                                  <th className="py-2.5 px-3">Évaluation</th>
                                  <th className="py-2.5 px-3 text-center">Note</th>
                                  <th className="py-2.5 px-3 text-center">Pourcentage</th>
                                  <th className="py-2.5 px-3 text-center">Appréciation</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-slate-100 text-xs">
                                {studentGrades.length === 0 ? (
                                  <tr>
                                    <td colSpan={5} className="py-8 text-center text-slate-400 italic">
                                      Aucune note enregistrée pour ce trimestre.
                                    </td>
                                  </tr>
                                ) : (
                                  studentGrades.map((grd) => {
                                    const perc = Math.round((grd.marks / grd.maxMarks) * 100);
                                    return (
                                      <tr key={grd.id} className="hover:bg-slate-50 dark:bg-slate-900/50/40">
                                        <td className="py-2.5 px-3 font-bold text-slate-900 dark:text-slate-100">{grd.subject}</td>
                                        <td className="py-2.5 px-3 text-slate-500">{grd.examName}</td>
                                        <td className="py-2.5 px-3 text-center font-mono">
                                          <span className={grd.marks >= (grd.maxMarks / 2) ? 'text-emerald-600 font-bold' : 'text-red-600 font-bold'}>
                                            {grd.marks}
                                          </span>
                                          <span className="text-slate-400"> / {grd.maxMarks}</span>
                                        </td>
                                        <td className="py-2.5 px-3 text-center font-bold text-slate-700 dark:text-slate-300">{perc}%</td>
                                        <td className="py-2.5 px-3 text-center">
                                          <span className={`font-semibold text-[10px] px-2 py-0.5 rounded-full ${perc >= 80 ? 'bg-emerald-50 text-emerald-700' : perc >= 60 ? 'bg-blue-50 text-blue-700' : perc >= 50 ? 'bg-amber-50 text-amber-700' : 'bg-red-50 text-red-700'}`}>
                                            {perc >= 80 ? 'Très Bien' : perc >= 60 ? 'Bien' : perc >= 50 ? 'Satisfaisant' : 'Médiocre'}
                                          </span>
                                        </td>
                                      </tr>
                                    );
                                  })
                                )}
                              </tbody>
                            </table>
                          </div>

                          {/* Statistics Block */}
                          <div className="bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700/80 rounded-xl p-4 grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                            <div className="space-y-1">
                              <p className="text-slate-400 font-medium uppercase text-[9px]">Performance</p>
                              <p className="text-base font-bold text-primary-700">{computedAverage}%</p>
                              <p className="text-[10px] text-slate-400">Moyenne Générale</p>
                            </div>
                            <div className="space-y-1">
                              <p className="text-slate-400 font-medium uppercase text-[9px]">Rang de l'élève</p>
                              <p className="text-base font-bold text-slate-700 dark:text-slate-300">{currentSelectedStudent.performanceSummary.rank}ème</p>
                              <p className="text-[10px] text-slate-400">sur {currentSelectedStudent.performanceSummary.totalStudents} élèves</p>
                            </div>
                            <div className="space-y-1">
                              <p className="text-slate-400 font-medium uppercase text-[9px]">Taux de Présence</p>
                              {(() => {
                                const att = currentSelectedStudent.attendanceSummary;
                                const tot = att.present + att.late + att.absent + att.excused;
                                const rate = tot > 0 ? Math.round(((att.present + att.late) / tot) * 100) : 100;
                                return (
                                  <>
                                    <p className="text-base font-bold text-amber-600">{rate}%</p>
                                    <p className="text-[10px] text-slate-400">Présent {att.present}j, Retard {att.late}j</p>
                                  </>
                                );
                              })()}
                            </div>
                          </div>

                          {/* Signature Row mockup */}
                          <div className="pt-4 border-t border-slate-200 dark:border-slate-700 flex justify-between text-[10px] text-slate-400 italic">
                            <span>Le Titulaire : (Signature)</span>
                            <span>Le Parent : (Signature)</span>
                            <span>La Direction : (Signature & Sceau)</span>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm p-8 text-center text-slate-400 space-y-2">
                        <Info className="w-12 h-12 text-slate-300 mx-auto" />
                        <p className="font-semibold text-slate-800 dark:text-slate-200">Aucun élève sélectionné</p>
                        <p className="text-xs">Veuillez sélectionner un élève pour afficher et exporter son bulletin.</p>
                      </div>
                    )}
                  </div>
                </div>

                {/* HISTORICAL GRADES LOG */}
                <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden flex flex-col">
                  <div className="p-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50/50 flex justify-between items-center">
                    <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Notes Enregistrées - Deuxième Trimestre</h4>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left font-sans">
                      <thead className="bg-slate-50 dark:bg-slate-900/50 text-[10px] text-slate-500 uppercase tracking-wider font-bold border-b border-slate-200 dark:border-slate-700">
                        <tr>
                          <th className="px-6 py-3">Élève</th>
                          <th className="px-6 py-3">Classe</th>
                          <th className="px-6 py-3">Matière / Discipline</th>
                          <th className="px-6 py-3">Examen / Évaluation</th>
                          <th className="px-6 py-3">Note Obtenue</th>
                          <th className="px-6 py-3">Mention / Appréciation</th>
                        </tr>
                      </thead>
                      <tbody className="text-xs divide-y divide-slate-100">
                        {grades.map((grd) => (
                          <tr key={grd.id} className="hover:bg-slate-50 dark:bg-slate-900/50 transition-colors">
                            <td className="px-6 py-4 font-bold text-slate-900 dark:text-slate-100">{grd.studentName}</td>
                            <td className="px-6 py-4 text-slate-600 dark:text-slate-400">{grd.className}</td>
                            <td className="px-6 py-4 font-semibold text-slate-900 dark:text-slate-100">{grd.subject}</td>
                            <td className="px-6 py-4 text-slate-500">{grd.examName}</td>
                            <td className="px-6 py-4 font-mono font-bold">
                              <span className={grd.marks >= (grd.maxMarks / 2) ? 'text-emerald-600' : 'text-red-600'}>
                                {grd.marks}
                              </span>
                              <span className="text-slate-400"> / {grd.maxMarks}</span>
                            </td>
                            <td className="px-6 py-4">
                              <div className="flex flex-col">
                                <span className={`font-semibold ${grd.marks >= 80 ? 'text-emerald-600' : grd.marks >= 60 ? 'text-blue-600' : grd.marks >= 50 ? 'text-amber-600' : 'text-red-600'}`}>
                                  {grd.marks >= 80 ? 'Très Bien' : grd.marks >= 60 ? 'Bien' : grd.marks >= 50 ? 'Satisfaisant' : 'Médiocre'}
                                </span>
                                {grd.comment && <span className="text-[10px] text-slate-400 italic mt-0.5">"{grd.comment}"</span>}
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            );
          })()}

          {/* TAB 6: DATABASE SCHEMA ARCHITECTURE VIEWER */}
          {currentTab === 'database' && (
            <div className="space-y-6 animate-fade-in">
              <DatabaseSchemaViewer />
            </div>
          )}

          {/* TAB 7: CLASS SCHEDULES & REPORTS */}
          {currentTab === 'schedules' && (
            <div className="space-y-6 animate-fade-in">
              {/* Internal Tab Header */}
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white dark:bg-slate-800 p-5 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm">
                <div>
                  <h3 className="font-bold text-slate-900 dark:text-slate-100 font-heading text-base md:text-lg">Gestion des Horaires & Rapports</h3>
                  <p className="text-xs text-slate-500 mt-1">
                    Suivi de l'emploi du temps des classes et des fiches de cours remplies par les professeurs.
                  </p>
                </div>
                
                <div className="flex items-center gap-2">
                  {/* For Teacher: Simulation button */}
                  {currentUser.role === 'Teacher' && (
                    <button
                      id="btn-trigger-reminder"
                      onClick={triggerSimulatedReminder}
                      className="bg-amber-50 hover:bg-amber-100 text-amber-700 border border-amber-200 font-bold text-xs px-3.5 py-2 rounded-lg transition-all flex items-center gap-1.5 shadow-sm"
                    >
                      <Clock className="w-4 h-4 animate-spin-slow" />
                      Simuler un Rappel Imminent (5 Min)
                    </button>
                  )}

                  {/* For Director: Assign button */}
                  {(currentUser.role === 'School Director' || currentUser.role === 'Super Admin') && (
                    <button
                      id="btn-assign-class-modal"
                      onClick={() => setIsAssigningClass(true)}
                      className="bg-primary-600 hover:bg-primary-500 text-white font-bold text-xs px-4 py-2 rounded-lg shadow-md hover:shadow-lg transition-all flex items-center gap-1.5"
                    >
                      <Plus className="w-4 h-4" />
                      Assigner un cours
                    </button>
                  )}

                  {/* For Teacher: Report Button */}
                  {currentUser.role === 'Teacher' && (
                    <button
                      id="btn-report-lesson-modal"
                      onClick={() => {
                        setSelectedScheduleForReport(null);
                        setNewLessonReportForm({
                          time: '08:00 - 09:30',
                          subject: 'Mathématiques',
                          className: '6ème Primaire A',
                          lesson: '',
                          activityDone: '',
                          date: new Date().toISOString().substring(0, 10)
                        });
                        setIsReportingLesson(true);
                      }}
                      className="bg-primary-600 hover:bg-primary-500 text-white font-bold text-xs px-4 py-2 rounded-lg shadow-md hover:shadow-lg transition-all flex items-center gap-1.5"
                    >
                      <Plus className="w-4 h-4" />
                      Remplir une Fiche de Cours
                    </button>
                  )}
                </div>
              </div>

              {/* Sub-tabs Selection */}
              <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
                {/* COLUMN 1: Schedules Timetable */}
                <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden shadow-sm flex flex-col">
                  <div className="p-5 border-b border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50/50 flex justify-between items-center">
                    <div className="flex items-center gap-2">
                      <Calendar className="w-5 h-5 text-amber-500" />
                      <h4 className="font-bold text-slate-900 dark:text-slate-100 text-sm md:text-base">
                        {currentUser.role === 'Teacher' ? 'Mon Emploi du Temps' : 'Emplois du Temps de l\'Établissement'}
                      </h4>
                    </div>
                    <span className="bg-slate-100 dark:bg-slate-800/50 text-slate-700 dark:text-slate-300 text-xs px-2.5 py-0.5 rounded-full font-bold">
                      {currentUser.role === 'Teacher' 
                        ? schedules.filter(s => s.teacherId === currentUser.id).length 
                        : schedules.length} Assignations
                    </span>
                  </div>

                  <div className="p-5 flex-1 overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-slate-100 dark:border-slate-800 text-slate-400 text-xs uppercase font-bold tracking-wider">
                          <th className="py-3 px-2">Jour & Plage</th>
                          <th className="py-3 px-2">Discipline & Classe</th>
                          <th className="py-3 px-2">Titulaire & Local</th>
                          <th className="py-3 px-2 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-50 text-xs">
                        {(currentUser.role === 'Teacher' 
                          ? schedules.filter(s => s.teacherId === currentUser.id) 
                          : schedules
                        ).length === 0 ? (
                          <tr>
                            <td colSpan={4} className="py-12 text-center text-slate-400">
                              Aucun horaire de cours enregistré pour l'instant.
                            </td>
                          </tr>
                        ) : (
                          (currentUser.role === 'Teacher' 
                            ? schedules.filter(s => s.teacherId === currentUser.id) 
                            : schedules
                          ).map((sch) => (
                            <tr key={sch.id} className="hover:bg-slate-50 dark:bg-slate-900/50/50 transition-colors">
                              <td className="py-3.5 px-2">
                                <p className="font-bold text-slate-800 dark:text-slate-200">{sch.dayOfWeek}</p>
                                <p className="text-slate-500 font-mono mt-0.5">{sch.startTime} - {sch.endTime}</p>
                              </td>
                              <td className="py-3.5 px-2">
                                <p className="font-bold text-primary-700">{sch.subject}</p>
                                <p className="text-slate-500 font-medium mt-0.5">{sch.className}</p>
                              </td>
                              <td className="py-3.5 px-2">
                                <p className="font-medium text-slate-800 dark:text-slate-200">{sch.teacherName}</p>
                                <p className="text-slate-500 mt-0.5">Salle : {sch.room}</p>
                              </td>
                              <td className="py-3.5 px-2 text-right">
                                {currentUser.role === 'Teacher' ? (
                                  <button
                                    id={`btn-sch-report-${sch.id}`}
                                    onClick={() => {
                                      setNewLessonReportForm({
                                        time: `${sch.startTime} - ${sch.endTime}`,
                                        subject: sch.subject,
                                        className: sch.className,
                                        lesson: '',
                                        activityDone: '',
                                        date: new Date().toISOString().substring(0, 10)
                                      });
                                      setSelectedScheduleForReport(sch);
                                      setIsReportingLesson(true);
                                    }}
                                    className="bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 px-2.5 py-1.5 rounded-md font-bold text-[11px] transition-colors inline-flex items-center gap-1"
                                  >
                                    <FileText className="w-3 h-3" />
                                    Remplir Fiche
                                  </button>
                                ) : (
                                  <button
                                    id={`btn-sch-delete-${sch.id}`}
                                    onClick={() => handleDeleteSchedule(sch.id)}
                                    className="bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 p-1.5 rounded-md transition-colors"
                                    title="Supprimer l'assignation"
                                  >
                                    ✕
                                  </button>
                                )}
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* COLUMN 2: Lesson Reports Logs */}
                <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden shadow-sm flex flex-col">
                  <div className="p-5 border-b border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50/50 flex justify-between items-center">
                    <div className="flex items-center gap-2">
                      <FileText className="w-5 h-5 text-emerald-500" />
                      <h4 className="font-bold text-slate-900 dark:text-slate-100 text-sm md:text-base">
                        {currentUser.role === 'Teacher' ? 'Mes Fiches de Cours Soumises' : 'Cahier de Textes de l\'Établissement'}
                      </h4>
                    </div>
                    <span className="bg-slate-100 dark:bg-slate-800/50 text-slate-700 dark:text-slate-300 text-xs px-2.5 py-0.5 rounded-full font-bold">
                      {currentUser.role === 'Teacher' 
                        ? lessonReports.filter(r => r.teacherId === currentUser.id).length 
                        : lessonReports.length} Fiches
                    </span>
                  </div>

                  <div className="p-5 flex-1 overflow-y-auto max-h-[450px]">
                    {currentUser.role === 'Teacher' && (
                      <div className="mb-4 bg-blue-50/50 border border-blue-200 text-blue-800 p-3 rounded-lg text-xs flex gap-2">
                        <Info className="w-4 h-4 text-blue-500 flex-shrink-0" />
                        <span>Seul la Direction de l'école est habilitée à consulter les rapports d'enseignement de l'ensemble des enseignants.</span>
                      </div>
                    )}

                    <div className="space-y-4">
                      {(currentUser.role === 'Teacher' 
                        ? lessonReports.filter(r => r.teacherId === currentUser.id) 
                        : lessonReports
                      ).length === 0 ? (
                        <p className="text-center text-slate-400 py-12 text-xs">
                          Aucun rapport d'enseignement n'a été soumis pour l'instant.
                        </p>
                      ) : (
                        (currentUser.role === 'Teacher' 
                          ? lessonReports.filter(r => r.teacherId === currentUser.id) 
                          : lessonReports
                        ).map((rep) => (
                          <div key={rep.id} className="p-4 bg-slate-50 dark:bg-slate-900/50 rounded-xl border border-slate-200 dark:border-slate-700 flex flex-col gap-2.5 hover:bg-slate-100 dark:bg-slate-800/50/50 transition-colors text-xs">
                            <div className="flex justify-between items-start gap-4">
                              <div>
                                <span className="bg-primary-50 text-primary-700 border border-primary-100 font-bold px-2 py-0.5 rounded text-[10px] uppercase">
                                  {rep.subject}
                                </span>
                                <span className="bg-slate-200 text-slate-700 dark:text-slate-300 font-bold px-2 py-0.5 rounded text-[10px] ml-1.5">
                                  {rep.className}
                                </span>
                              </div>
                              <span className="text-[10px] text-slate-400 font-mono">{rep.timestamp}</span>
                            </div>

                            <div>
                              <p className="font-semibold text-slate-900 dark:text-slate-100 text-xs">
                                Leçon / Sujet : <span className="font-normal text-slate-700 dark:text-slate-300">{rep.lesson}</span>
                              </p>
                              <p className="font-semibold text-slate-900 dark:text-slate-100 text-xs mt-1">
                                Activité réalisée : <span className="font-normal text-slate-700 dark:text-slate-300">{rep.activityDone}</span>
                              </p>
                            </div>

                            <div className="border-t border-slate-200 dark:border-slate-700 pt-2.5 mt-1 flex justify-between items-center text-[10px] text-slate-500">
                              <p>Titulaire : <strong className="font-semibold text-slate-700 dark:text-slate-300">{rep.teacherName}</strong></p>
                              <p>Date & Heure : <strong className="font-mono">{rep.date} ({rep.time})</strong></p>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* FINANCE & FRAIS SCOLARITÉ TAB */}
          {currentTab === 'finance' && (
            <div className="p-6 space-y-6 flex-1 overflow-y-auto">
              {/* Header metrics card */}
              {(() => {
                const childToView = currentUser.role === 'Parent' || currentUser.role === 'Student'
                  ? (selectedChild || students[0])
                  : (students.find(s => s.id === selectedFinanceStudentId) || students[0]);

                return (
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    {/* Metric 1 */}
                    <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm flex items-center justify-between">
                      <div className="space-y-1">
                        <p className="text-xs font-semibold text-slate-400">Total Frais Attendus</p>
                        <p className="text-2xl font-extrabold text-slate-900 dark:text-slate-100 font-heading">
                          {(currentUser.role === 'Parent' || currentUser.role === 'Student')
                            ? `${childToView?.tuitionFee || 600} USD`
                            : `${students.reduce((acc, curr) => acc + (curr.tuitionFee || 600), 0).toLocaleString()} USD`}
                        </p>
                      </div>
                      <div className="p-3 rounded-xl bg-primary-50 text-primary-600">
                        <Coins className="w-5 h-5 text-primary-500" />
                      </div>
                    </div>

                    {/* Metric 2 */}
                    <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm flex items-center justify-between">
                      <div className="space-y-1">
                        <p className="text-xs font-semibold text-slate-400">Montant Encaissé</p>
                        <p className="text-2xl font-extrabold text-emerald-600 font-heading">
                          {(currentUser.role === 'Parent' || currentUser.role === 'Student')
                            ? `${childToView?.paidAmount || 0} USD`
                            : `${students.reduce((acc, curr) => acc + (curr.paidAmount || 0), 0).toLocaleString()} USD`}
                        </p>
                      </div>
                      <div className="p-3 rounded-xl bg-emerald-50 text-emerald-600">
                        <CheckCircle className="w-5 h-5 text-emerald-500" />
                      </div>
                    </div>

                    {/* Metric 3 */}
                    <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm flex items-center justify-between">
                      <div className="space-y-1">
                        <p className="text-xs font-semibold text-slate-400">Solde Restant Dû</p>
                        <p className="text-2xl font-extrabold text-red-500 font-heading">
                          {(currentUser.role === 'Parent' || currentUser.role === 'Student')
                            ? `${childToView?.balance ?? 600} USD`
                            : `${students.reduce((acc, curr) => acc + (curr.balance ?? 600), 0).toLocaleString()} USD`}
                        </p>
                      </div>
                      <div className="p-3 rounded-xl bg-red-50 text-red-600">
                        <AlertTriangle className="w-5 h-5 text-red-500" />
                      </div>
                    </div>

                    {/* Metric 4: Clearance Rate or Status */}
                    <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm flex items-center justify-between">
                      {(currentUser.role === 'Parent' || currentUser.role === 'Student') ? (
                        <div className="space-y-1 flex-1">
                          <p className="text-xs font-semibold text-slate-400">Statut Accès Élève</p>
                          <div className="flex items-center gap-1.5 mt-1">
                            <span className={`w-2.5 h-2.5 rounded-full ${childToView?.isFinanciallyCleared ? 'bg-emerald-500 animate-pulse' : 'bg-red-500 animate-pulse'}`}></span>
                            <span className={`text-xs font-extrabold ${childToView?.isFinanciallyCleared ? 'text-emerald-700' : 'text-red-700'}`}>
                              {childToView?.isFinanciallyCleared ? 'AUTORISÉ (En règle)' : 'REFUSÉ (Impayé)'}
                            </span>
                          </div>
                        </div>
                      ) : (
                        <div className="space-y-1 flex-1">
                          <p className="text-xs font-semibold text-slate-400">Taux de Recouvrement</p>
                          {(() => {
                            const total = students.reduce((acc, curr) => acc + (curr.tuitionFee || 600), 0);
                            const collected = students.reduce((acc, curr) => acc + (curr.paidAmount || 0), 0);
                            const pct = total > 0 ? Math.round((collected / total) * 100) : 0;
                            return (
                              <div className="space-y-1.5">
                                <p className="text-2xl font-extrabold text-slate-800 dark:text-slate-200">{pct}%</p>
                                <div className="w-full bg-slate-100 dark:bg-slate-800/50 rounded-full h-1.5 overflow-hidden">
                                  <div className="bg-primary-600 h-1.5 rounded-full" style={{ width: `${pct}%` }}></div>
                                </div>
                              </div>
                            );
                          })()}
                        </div>
                      )}
                      <div className="p-3 rounded-xl bg-amber-50 text-amber-600">
                        <Fingerprint className="w-5 h-5 text-amber-500" />
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* Main Content splits into forms / lists */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Column 1 & 2: Main Finance Portal */}
                <div className="lg:col-span-2 space-y-6">
                  {/* Parent & Student Personal View */}
                  {(currentUser.role === 'Parent' || currentUser.role === 'Student') && (
                    (() => {
                      const childToView = selectedChild || students[0];
                      return (
                        <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden">
                          <div className="p-5 border-b border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50/50 flex justify-between items-center">
                            <div>
                              <h3 className="font-extrabold text-slate-900 dark:text-slate-100 text-sm font-heading">Fiche Financière Élève</h3>
                              <p className="text-[11px] text-slate-400">Frais de scolarité obligatoires pour l'année scolaire 2025-2026</p>
                            </div>
                            <span className={`px-3 py-1 rounded-full text-xs font-extrabold flex items-center gap-1.5 ${childToView?.isFinanciallyCleared ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-red-50 text-red-700 border border-red-200'}`}>
                              {childToView?.isFinanciallyCleared ? <Check className="w-3.5 h-3.5" /> : <AlertTriangle className="w-3.5 h-3.5" />}
                              {childToView?.isFinanciallyCleared ? 'En Règle de Paiement' : 'Solde Débiteur'}
                            </span>
                          </div>

                          <div className="p-6 space-y-6">
                            {/* Summary details */}
                            <div className="grid grid-cols-3 gap-4 p-4 rounded-xl bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700">
                              <div className="text-center">
                                <span className="text-[10px] uppercase tracking-wider font-bold text-slate-400">Frais Totaux</span>
                                <p className="text-base font-extrabold text-slate-800 dark:text-slate-200 font-mono mt-1">{childToView?.tuitionFee} USD</p>
                              </div>
                              <div className="text-center border-x border-slate-200 dark:border-slate-700">
                                <span className="text-[10px] uppercase tracking-wider font-bold text-slate-400">Montant Payé</span>
                                <p className="text-base font-extrabold text-emerald-600 mt-1">{childToView?.paidAmount} USD</p>
                              </div>
                              <div className="text-center">
                                <span className="text-[10px] uppercase tracking-wider font-bold text-slate-400">Reste à payer</span>
                                <p className="text-base font-extrabold text-red-600 font-mono mt-1">{childToView?.balance} USD</p>
                              </div>
                            </div>

                            {/* Access Notice block */}
                            <div className={`p-4 rounded-xl border flex gap-3 ${childToView?.isFinanciallyCleared ? 'bg-emerald-50/50 border-emerald-200 text-emerald-800' : 'bg-rose-50/50 border-rose-200 text-rose-800'}`}>
                              <Fingerprint className={`w-8 h-8 flex-shrink-0 ${childToView?.isFinanciallyCleared ? 'text-emerald-500' : 'text-rose-500'}`} />
                              <div className="space-y-1">
                                <p className="text-xs font-bold uppercase tracking-wider">
                                  {childToView?.isFinanciallyCleared ? 'LECTEUR D\'EMPREINTES : ACCÈS AUTORISÉ' : 'LECTEUR D\'EMPREINTES : ACCÈS REFUSÉ'}
                                </p>
                                <p className="text-[11px] leading-relaxed">
                                  {childToView?.isFinanciallyCleared
                                    ? `L'élève ${childToView?.fullName} est à jour de ses paiements scolaires. Son accès biométrique quotidien à l'école est débloqué et validé par le système financier.`
                                    : `L'accès biométrique de ${childToView?.fullName} a été restreint car le solde restant est de ${childToView?.balance} USD. Veuillez procéder au paiement ci-dessous pour débloquer automatiquement l'accès au portail de présence.`}
                                </p>
                              </div>
                            </div>

                            {/* Payment Module inside view */}
                            {childToView && !childToView.isFinanciallyCleared && (
                              <div className="border-t border-slate-200 dark:border-slate-700 pt-5 space-y-4">
                                <h4 className="font-bold text-slate-800 dark:text-slate-200 text-xs uppercase tracking-wider flex items-center gap-1.5">
                                  <CreditCard className="w-4 h-4 text-primary-500" />
                                  <span>Régulariser et Payer les Frais Scolaires</span>
                                </h4>

                                <div className="space-y-3">
                                  {/* Amount Input */}
                                  <div>
                                    <label className="block text-xs font-semibold text-slate-500 mb-1">Montant à payer (USD)</label>
                                    <div className="relative">
                                      <span className="absolute left-3 top-2 text-slate-400 font-bold text-xs">$</span>
                                      <input
                                        id="pay-amount-input"
                                        type="number"
                                        placeholder="Ex: 150"
                                        value={payAmount}
                                        onChange={(e) => setPayAmount(e.target.value)}
                                        className="w-full pl-7 pr-3 py-1.5 border border-slate-300 rounded-lg text-xs font-mono focus:ring-2 focus:ring-primary-500 focus:outline-none"
                                      />
                                    </div>
                                    <div className="flex gap-2 mt-2">
                                      <button
                                        id="btn-shortcut-half"
                                        onClick={() => setPayAmount(String(Math.min(childToView.balance, 150)))}
                                        className="px-2.5 py-1 bg-slate-100 dark:bg-slate-800/50 hover:bg-slate-200 text-slate-600 dark:text-slate-400 rounded text-[10px] font-bold border border-slate-200 dark:border-slate-700 cursor-pointer"
                                      >
                                        Acompte 150 USD
                                      </button>
                                      <button
                                        id="btn-shortcut-full"
                                        onClick={() => setPayAmount(String(childToView.balance))}
                                        className="px-2.5 py-1 bg-primary-50 hover:bg-primary-100 text-primary-600 rounded text-[10px] font-bold border border-primary-200 cursor-pointer"
                                      >
                                        Payer Solde Complet ({childToView.balance} USD)
                                      </button>
                                    </div>
                                  </div>

                                  {/* Payment Method Selector */}
                                  <div>
                                    <label className="block text-xs font-semibold text-slate-500 mb-1.5">Mode de paiement électronique</label>
                                    <div className="grid grid-cols-2 gap-3">
                                      <button
                                        id="btn-method-mobile"
                                        onClick={() => setPayMethod('Mobile Money')}
                                        className={`px-4 py-3 rounded-xl border-2 flex flex-col items-center justify-center gap-1.5 transition-colors cursor-pointer ${payMethod === 'Mobile Money' ? 'border-primary-600 bg-primary-50/30' : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:bg-slate-900/50'}`}
                                      >
                                        <span className="font-bold text-xs">Mobile Money</span>
                                        <span className="text-[9px] text-slate-400">M-Pesa / Orange / Airtel</span>
                                      </button>
                                      <button
                                        id="btn-method-card"
                                        onClick={() => setPayMethod('Carte Bancaire')}
                                        className={`px-4 py-3 rounded-xl border-2 flex flex-col items-center justify-center gap-1.5 transition-colors cursor-pointer ${payMethod === 'Carte Bancaire' ? 'border-primary-600 bg-primary-50/30' : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:bg-slate-900/50'}`}
                                      >
                                        <span className="font-bold text-xs">Carte Bancaire</span>
                                        <span className="text-[9px] text-slate-400">Visa / Mastercard</span>
                                      </button>
                                    </div>
                                  </div>

                                  {/* Conditional Payment Method Fields */}
                                  {payMethod === 'Mobile Money' ? (
                                    <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700 space-y-3">
                                      <div>
                                        <label className="block text-xs font-semibold text-slate-500 mb-1">Numéro de Téléphone Mobile Money</label>
                                        <input
                                          id="pay-phone-input"
                                          type="tel"
                                          placeholder="Ex: +243 899 765 432"
                                          value={payPhone}
                                          onChange={(e) => setPayPhone(e.target.value)}
                                          className="w-full px-3 py-1.5 border border-slate-300 rounded-lg text-xs focus:ring-2 focus:ring-primary-500 focus:outline-none"
                                        />
                                      </div>
                                      <p className="text-[9px] text-slate-400 italic">Un message push SIM ou une confirmation SMS sera envoyé à ce numéro après validation pour simuler l'approbation sécurisée du paiement.</p>
                                    </div>
                                  ) : (
                                    <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700 space-y-3">
                                      <div>
                                        <label className="block text-xs font-semibold text-slate-500 mb-1">Nom du Titulaire de la Carte</label>
                                        <input
                                          id="pay-card-name"
                                          type="text"
                                          placeholder="Ex: Papa Dieudonné Kabange"
                                          value={payCardName}
                                          onChange={(e) => setPayCardName(e.target.value)}
                                          className="w-full px-3 py-1.5 border border-slate-300 rounded-lg text-xs focus:ring-2 focus:ring-primary-500 focus:outline-none"
                                        />
                                      </div>
                                      <div>
                                        <label className="block text-xs font-semibold text-slate-500 mb-1">Numéro de Carte de Crédit</label>
                                        <input
                                          id="pay-card-number"
                                          type="text"
                                          placeholder="4000 1234 5678 9010"
                                          value={payCardNumber}
                                          onChange={(e) => setPayCardNumber(e.target.value)}
                                          className="w-full px-3 py-1.5 border border-slate-300 rounded-lg text-xs font-mono focus:ring-2 focus:ring-primary-500 focus:outline-none"
                                        />
                                      </div>
                                      <div className="grid grid-cols-2 gap-3">
                                        <div>
                                          <label className="block text-xs font-semibold text-slate-500 mb-1">Date d'expiration</label>
                                          <input
                                            id="pay-card-expiry"
                                            type="text"
                                            placeholder="MM/AA"
                                            value={payCardExpiry}
                                            onChange={(e) => setPayCardExpiry(e.target.value)}
                                            className="w-full px-3 py-1.5 border border-slate-300 rounded-lg text-xs font-mono focus:ring-2 focus:ring-primary-500 focus:outline-none"
                                          />
                                        </div>
                                        <div>
                                          <label className="block text-xs font-semibold text-slate-500 mb-1">CVV / CVC</label>
                                          <input
                                            id="pay-card-cvv"
                                            type="password"
                                            placeholder="123"
                                            value={payCardCvv}
                                            onChange={(e) => setPayCardCvv(e.target.value)}
                                            className="w-full px-3 py-1.5 border border-slate-300 rounded-lg text-xs font-mono focus:ring-2 focus:ring-primary-500 focus:outline-none"
                                          />
                                        </div>
                                      </div>
                                    </div>
                                  )}

                                  {paymentErrorMsg && (
                                    <p className="text-xs font-bold text-red-600 bg-red-50 p-2.5 rounded border border-red-200">{paymentErrorMsg}</p>
                                  )}
                                  {paymentSuccessMsg && (
                                    <p className="text-xs font-bold text-emerald-600 bg-emerald-50 p-2.5 rounded border border-emerald-200">{paymentSuccessMsg}</p>
                                  )}

                                  {/* Pay Button */}
                                  <button
                                    id="btn-submit-payment"
                                    onClick={() => handlePayTuition(childToView.id)}
                                    disabled={isPaying}
                                    className="w-full py-3 bg-primary-600 hover:bg-primary-500 disabled:bg-slate-400 text-white font-extrabold text-sm rounded-xl transition-colors shadow flex items-center justify-center gap-2 cursor-pointer"
                                  >
                                    {isPaying ? (
                                      <>
                                        <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                                        <span>Traitement sécurisé en cours...</span>
                                      </>
                                    ) : (
                                      <>
                                        <Coins className="w-4 h-4 text-amber-300 animate-pulse" />
                                        <span>Confirmer & Procéder au Paiement sécurisé</span>
                                      </>
                                    )}
                                  </button>
                                </div>
                              </div>
                            )}

                            {childToView && childToView.isFinanciallyCleared && (
                              <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl text-center">
                                <p className="text-sm font-extrabold text-emerald-800">Félicitations ! L'élève est entièrement en règle.</p>
                                <p className="text-xs text-emerald-600 mt-1">Tous les frais de scolarité requis pour l'année en cours ont été soldés. Merci pour votre engagement.</p>
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })()
                  )}

                  {/* Director & Super Admin View: Manage Student Finances */}
                  {currentUser.role !== 'Parent' && currentUser.role !== 'Student' && (
                    <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden">
                      <div className="p-5 border-b border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50/50 flex justify-between items-center">
                        <div>
                          <h3 className="font-extrabold text-slate-900 dark:text-slate-100 text-sm font-heading">Saisie de Paiement & Profil Élève</h3>
                          <p className="text-[11px] text-slate-400">Enregistrer manuellement un versement de frais de scolarité</p>
                        </div>
                      </div>

                      <div className="p-5 space-y-5">
                        {/* Select Student for Finances */}
                        <div>
                          <label className="block text-xs font-semibold text-slate-500 mb-1">Sélectionner un élève</label>
                          <select
                            id="select-finance-student"
                            value={selectedFinanceStudentId || (students[0]?.id ?? '')}
                            onChange={(e) => setSelectedFinanceStudentId(e.target.value)}
                            className="w-full p-2 border border-slate-300 rounded-lg text-xs bg-white dark:bg-slate-800 focus:ring-2 focus:ring-primary-500 focus:outline-none"
                          >
                            {students.map(s => (
                              <option key={s.id} value={s.id}>
                                {s.fullName} ({s.className}) — Solde: {s.balance ?? 600} USD
                              </option>
                            ))}
                          </select>
                        </div>

                        {(() => {
                          const childToView = students.find(s => s.id === (selectedFinanceStudentId || students[0]?.id)) || students[0];
                          if (!childToView) return null;

                          return (
                            <div className="space-y-4">
                              {/* Current financial sheet */}
                              <div className="grid grid-cols-3 gap-4 p-4 rounded-xl bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700 text-center">
                                <div>
                                  <span className="text-[10px] uppercase font-bold text-slate-400">Scolarité Annuelle</span>
                                  <p className="text-sm font-bold text-slate-800 dark:text-slate-200 mt-1 font-mono">{childToView.tuitionFee ?? 600} USD</p>
                                </div>
                                <div className="border-x border-slate-200 dark:border-slate-700">
                                  <span className="text-[10px] uppercase font-bold text-slate-400">Total Perçu</span>
                                  <p className="text-sm font-bold text-emerald-600 mt-1 font-mono">{childToView.paidAmount ?? 0} USD</p>
                                </div>
                                <div>
                                  <span className="text-[10px] uppercase font-bold text-slate-400">Solde Restant</span>
                                  <p className={`text-sm font-bold mt-1 font-mono ${childToView.isFinanciallyCleared ? 'text-emerald-600' : 'text-red-600'}`}>
                                    {childToView.balance ?? 600} USD
                                  </p>
                                </div>
                              </div>

                              {/* Direct payment override form */}
                              <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-700 space-y-3">
                                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                                  <Coins className="w-4 h-4 text-amber-500" />
                                  <span>Enregistrer un versement (Espèces, Banque ou Chèque)</span>
                                </h4>

                                <div>
                                  <label className="block text-xs font-semibold text-slate-500 mb-1">Montant Perçu (USD)</label>
                                  <div className="relative">
                                    <span className="absolute left-3 top-2 text-slate-400 font-bold text-xs">$</span>
                                    <input
                                      id="admin-pay-amount"
                                      type="number"
                                      placeholder="Ex: 200"
                                      value={payAmount}
                                      onChange={(e) => setPayAmount(e.target.value)}
                                      className="w-full pl-7 pr-3 py-1.5 border border-slate-300 rounded-lg text-xs font-mono focus:ring-2 focus:ring-primary-500 focus:outline-none"
                                    />
                                  </div>
                                </div>

                                <div className="grid grid-cols-2 gap-3">
                                  <div>
                                    <label className="block text-xs font-semibold text-slate-500 mb-1">Mode de Paiement</label>
                                    <select
                                      id="admin-pay-method"
                                      value={payMethod}
                                      onChange={(e) => setPayMethod(e.target.value)}
                                      className="w-full p-1.5 border border-slate-300 rounded-lg text-xs bg-white dark:bg-slate-800 focus:ring-2 focus:ring-primary-500 focus:outline-none"
                                    >
                                      <option value="Espèces">Espèces (Caisse)</option>
                                      <option value="Dépôt Bancaire">Dépôt Bancaire (Rawbank)</option>
                                      <option value="Mobile Money">Mobile Money (M-Pesa/Orange)</option>
                                      <option value="Chèque">Chèque Certifié</option>
                                    </select>
                                  </div>
                                  <div>
                                    <label className="block text-xs font-semibold text-slate-500 mb-1">Nom du Déposant</label>
                                    <input
                                      id="admin-pay-parent"
                                      type="text"
                                      placeholder="Nom du parent/tuteur"
                                      value={payCardName}
                                      onChange={(e) => setPayCardName(e.target.value)}
                                      className="w-full px-3 py-1.5 border border-slate-300 rounded-lg text-xs focus:ring-2 focus:ring-primary-500 focus:outline-none"
                                    />
                                  </div>
                                </div>

                                {paymentErrorMsg && (
                                  <p className="text-xs font-bold text-red-600 bg-red-50 p-2.5 rounded border border-red-200">{paymentErrorMsg}</p>
                                )}
                                {paymentSuccessMsg && (
                                  <p className="text-xs font-bold text-emerald-600 bg-emerald-50 p-2.5 rounded border border-emerald-200">{paymentSuccessMsg}</p>
                                )}

                                <button
                                  id="btn-admin-pay"
                                  onClick={() => handlePayTuition(childToView.id)}
                                  disabled={isPaying}
                                  className="w-full py-2 bg-slate-900 hover:bg-slate-800 disabled:bg-slate-400 text-white font-bold text-xs rounded-lg transition-colors shadow flex items-center justify-center gap-1.5 cursor-pointer"
                                >
                                  {isPaying ? 'Enregistrement...' : 'Enregistrer le versement & Générer le reçu'}
                                </button>
                              </div>
                            </div>
                          );
                        })()}
                      </div>
                    </div>
                  )}

                  {/* List of Receipts / Payment history table */}
                  <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden">
                    <div className="p-5 border-b border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50/50 flex justify-between items-center">
                      <div>
                        <h3 className="font-extrabold text-slate-900 dark:text-slate-100 text-sm font-heading">Historique des Paiements & Reçus</h3>
                        <p className="text-[11px] text-slate-400">Historique des transactions et reçus certifiés conformes</p>
                      </div>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs border-collapse">
                        <thead>
                          <tr className="bg-slate-50 dark:bg-slate-900/50 text-slate-400 font-bold uppercase tracking-wider text-[10px] border-b border-slate-200 dark:border-slate-700">
                            <th className="p-4">Réf Transaction</th>
                            <th className="p-4">Élève & Classe</th>
                            <th className="p-4">Déposant</th>
                            <th className="p-4">Mode</th>
                            <th className="p-4 text-right">Montant</th>
                            <th className="p-4 text-center">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200">
                          {(() => {
                            const childToView = currentUser.role === 'Parent' || currentUser.role === 'Student'
                              ? (selectedChild || students[0])
                              : (students.find(s => s.id === selectedFinanceStudentId) || students[0]);

                            const filteredPayments = currentUser.role === 'Parent' || currentUser.role === 'Student'
                              ? payments.filter(p => p.studentId === childToView?.id)
                              : payments;
                            if (filteredPayments.length === 0) {
                              return (
                                <tr>
                                  <td colSpan={6} className="p-8 text-center text-slate-400 italic">Aucune transaction enregistrée pour l'instant.</td>
                                </tr>
                              );
                            }
                            return filteredPayments.map((pay) => (
                              <tr key={pay.id} className="hover:bg-slate-50 dark:bg-slate-900/50 transition-colors">
                                <td className="p-4 font-mono font-bold text-slate-700 dark:text-slate-300">{pay.refNumber}</td>
                                <td className="p-4">
                                  <div className="font-bold text-slate-900 dark:text-slate-100">{pay.studentName}</div>
                                  <div className="text-[10px] text-slate-400">{pay.className}</div>
                                </td>
                                <td className="p-4 text-slate-600 dark:text-slate-400 font-medium">{pay.parentName}</td>
                                <td className="p-4">
                                  <span className="bg-slate-100 dark:bg-slate-800/50 text-slate-700 dark:text-slate-300 font-semibold px-2 py-0.5 rounded text-[10px]">
                                    {pay.paymentMethod}
                                  </span>
                                </td>
                                <td className="p-4 text-right font-extrabold text-emerald-600 font-mono">{pay.amount} USD</td>
                                <td className="p-4 text-center">
                                  <div className="inline-flex items-center justify-center gap-2">
                                    <button
                                      id={`btn-open-details-${pay.id}`}
                                      onClick={() => {
                                        setSyncCheckedMsg('');
                                        setIsCheckingSync(false);
                                        setSelectedReceipt(pay);
                                      }}
                                      className="inline-flex items-center gap-1 bg-slate-100 dark:bg-slate-800/50 hover:bg-slate-200 border border-slate-300 text-slate-700 dark:text-slate-300 font-extrabold px-2.5 py-1 rounded text-[10px] transition-colors cursor-pointer"
                                      title="Suivi de la transaction"
                                    >
                                      <Activity className="w-3 h-3 text-primary-500 animate-pulse" />
                                      <span>Détails</span>
                                    </button>
                                    <button
                                      id={`btn-open-receipt-${pay.id}`}
                                      onClick={() => {
                                        setSyncCheckedMsg('');
                                        setIsCheckingSync(false);
                                        setSelectedReceipt(pay);
                                      }}
                                      className="inline-flex items-center gap-1 bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-700 font-extrabold px-2.5 py-1 rounded text-[10px] transition-colors cursor-pointer"
                                      title="Imprimer / PDF"
                                    >
                                      <Printer className="w-3 h-3 text-amber-600" />
                                      <span>Reçu</span>
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            ));
                          })()}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>

                {/* Column 3: School Tuition Roll / Students finance summary */}
                <div className="space-y-6">
                  {/* Summary card */}
                  <div className="bg-gradient-to-br from-slate-900 to-slate-950 text-white rounded-2xl border border-slate-800 shadow-xl p-5 relative overflow-hidden">
                    <div className="absolute right-[-20px] bottom-[-20px] text-slate-800 dark:text-slate-200/10 rotate-12 pointer-events-none">
                      <Coins className="w-40 h-40" />
                    </div>

                    <div className="relative space-y-4">
                      <div className="inline-flex p-2.5 bg-amber-500/10 text-amber-400 rounded-xl border border-amber-500/20">
                        <Coins className="w-5 h-5" />
                      </div>
                      <div className="space-y-1">
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">Trésorerie Scolaire</span>
                        <h4 className="text-lg font-extrabold font-heading">Suivi RDC Kinshasa</h4>
                      </div>
                      <p className="text-xs text-slate-300 leading-relaxed">
                        Conformément à la directive ministérielle, le paiement régulier des frais de scolarité valide la clearance financière et réactive instantanément l'authentification biométrique d'entrée.
                      </p>

                      <div className="pt-2 border-t border-slate-800 flex justify-between items-center text-[10px] text-slate-400">
                        <span>Caisse active</span>
                        <span className="font-mono text-emerald-400 font-bold">FONCTIONNELLE</span>
                      </div>
                    </div>
                  </div>

                  {/* Student Roll Status List */}
                  {currentUser.role !== 'Parent' && currentUser.role !== 'Student' && (
                    <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden">
                      <div className="p-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 flex justify-between items-center">
                        <span className="font-extrabold text-slate-800 dark:text-slate-200 text-xs uppercase tracking-wider">État des Comptes Élèves</span>
                        <span className="bg-slate-200 text-slate-700 dark:text-slate-300 font-extrabold text-[10px] px-2 py-0.5 rounded-full">
                          {students.length} Élèves
                        </span>
                      </div>

                      <div className="divide-y divide-slate-100 max-h-[500px] overflow-y-auto">
                        {students.map((std) => (
                          <button
                            key={std.id}
                            id={`btn-select-fin-std-${std.id}`}
                            onClick={() => setSelectedFinanceStudentId(std.id)}
                            className={`w-full p-3 flex items-center justify-between hover:bg-slate-50 dark:bg-slate-900/50 transition-colors text-left text-xs cursor-pointer ${selectedFinanceStudentId === std.id ? 'bg-primary-50/50' : ''}`}
                          >
                            <div className="space-y-0.5">
                              <p className="font-bold text-slate-900 dark:text-slate-100">{std.fullName}</p>
                              <p className="text-[10px] text-slate-400">{std.className}</p>
                            </div>
                            <div className="text-right">
                              <p className="font-bold text-slate-800 dark:text-slate-200 font-mono">{std.balance ?? 600} USD</p>
                              <span className={`text-[9px] font-extrabold px-1.5 py-0.5 rounded ${std.isFinanciallyCleared ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-800'}`}>
                                {std.isFinanciallyCleared ? 'CLEAR' : 'IMPAYÉ'}
                              </span>
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Fast simulation checklist */}
                  <div className="bg-amber-50/50 border border-amber-200 text-amber-800 rounded-2xl p-5 space-y-3">
                    <h4 className="text-xs font-extrabold uppercase tracking-wider flex items-center gap-1">
                      <Info className="w-4 h-4 text-amber-600" />
                      <span>Mode d'Emploi Finances</span>
                    </h4>
                    <p className="text-[11px] leading-relaxed text-amber-800">
                      1. Connectez-vous en tant que <strong>Parent</strong> pour payer des frais ou voir votre solde.<br />
                      2. Saisissez un montant et effectuez le paiement.<br />
                      3. Un reçu de paiement s'ouvre, cliquez sur <strong>Imprimer / PDF</strong> pour le télécharger.<br />
                      4. L'accès au portail de <strong>Présence Biométrique</strong> sera immédiatement bloqué si l'élève est en retard de paiement, et se débloquera dès que le solde est nul !
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

        </div>
      </main>

      {/* MODAL: PAYMENT RECEIPT PRINT VIEW */}
      {selectedReceipt && (
        <div id="modal-payment-receipt" className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-800 rounded-2xl max-w-4xl w-full border border-slate-200 dark:border-slate-700 overflow-hidden shadow-2xl animate-scale-up p-6 md:p-8 relative">
            <button
              id="btn-close-receipt-modal"
              onClick={() => {
                setSelectedReceipt(null);
                setSyncCheckedMsg('');
                setIsCheckingSync(false);
              }}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 dark:text-slate-400 font-bold cursor-pointer z-10 text-lg"
              title="Fermer"
            >
              ✕
            </button>
            
            <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
              
              {/* LEFT COLUMN: PRINTABLE RECEIPT (Take 5 cols on desktop) */}
              <div className="md:col-span-5">
                <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3 block md:hidden">Aperçu du Reçu Officiel</p>
                <div id="receipt-printable-content" className="p-4 border-2 border-dashed border-slate-300 rounded-xl bg-amber-50/15 font-sans">
                  <div className="text-center pb-4 border-b border-dashed border-slate-200 dark:border-slate-700">
                    <div className="inline-flex items-center gap-1.5 text-primary-600 font-extrabold text-sm mb-1">
                      <Coins className="w-5 h-5 text-amber-500" />
                      <span>EDUSMART ACADÉMIE</span>
                    </div>
                    <p className="text-[10px] text-slate-500">B.P. 4503, Gombe, Kinshasa, RDC</p>
                    <p className="text-[10px] text-slate-400">Tel: +243 812 345 678 | info@edusmart.cd</p>
                    <h4 className="text-sm font-extrabold text-slate-900 dark:text-slate-100 mt-3 tracking-wider uppercase">REÇU OFFICIEL DE PAIEMENT</h4>
                    <p className="text-[10px] font-mono text-slate-500 mt-1">N° {selectedReceipt.refNumber}</p>
                  </div>

                  <div className="py-4 space-y-2 text-xs border-b border-dashed border-slate-200 dark:border-slate-700">
                    <div className="flex justify-between">
                      <span className="text-slate-500">Élève :</span>
                      <span className="font-bold text-slate-900 dark:text-slate-100">{selectedReceipt.studentName}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Classe :</span>
                      <span className="font-semibold text-slate-800 dark:text-slate-200">{selectedReceipt.className}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Payeur :</span>
                      <span className="font-semibold text-slate-800 dark:text-slate-200">{selectedReceipt.parentName}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Date du paiement :</span>
                      <span className="font-mono text-slate-800 dark:text-slate-200">{selectedReceipt.date}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Mode de règlement :</span>
                      <span className="bg-slate-100 dark:bg-slate-800/50 px-2 py-0.5 rounded text-[10px] font-medium text-slate-700 dark:text-slate-300">{selectedReceipt.paymentMethod}</span>
                    </div>
                  </div>

                  <div className="py-4 space-y-2.5">
                    <div className="flex justify-between items-center bg-slate-100 dark:bg-slate-800/50/80 p-2.5 rounded-lg border border-slate-200 dark:border-slate-700">
                      <span className="text-xs font-bold text-slate-700 dark:text-slate-300">MONTANT PAYÉ :</span>
                      <span className="text-base font-extrabold text-emerald-600 font-mono">{selectedReceipt.amount.toLocaleString()} USD</span>
                    </div>
                    
                    {/* Find current student balance */}
                    {(() => {
                      const s = students.find(std => std.id === selectedReceipt.studentId);
                      if (s) {
                        return (
                          <div className="space-y-1.5 text-[11px]">
                            <div className="flex justify-between text-slate-500">
                              <span>Frais annuels totaux :</span>
                              <span className="font-mono text-slate-800 dark:text-slate-200">{s.tuitionFee} USD</span>
                            </div>
                            <div className="flex justify-between text-slate-500">
                              <span>Total payé à ce jour :</span>
                              <span className="font-mono text-emerald-600 font-semibold">{s.paidAmount} USD</span>
                            </div>
                            <div className="flex justify-between border-t border-slate-200 dark:border-slate-700 pt-1.5 font-bold text-slate-900 dark:text-slate-100">
                              <span>Solde restant dû :</span>
                              <span className="font-mono text-red-600">{s.balance} USD</span>
                            </div>
                            <div className="flex justify-between items-center pt-2">
                              <span>Statut Scolarité :</span>
                              <span className={`px-2 py-0.5 rounded text-[9px] font-bold ${s.isFinanciallyCleared ? 'bg-emerald-100 text-emerald-800 border border-emerald-200' : 'bg-red-100 text-red-800 border border-red-200'}`}>
                                {s.isFinanciallyCleared ? 'EN RÈGLE (ACCÈS BIOMÉTRIQUE LIBRE)' : 'IMPAYÉ (ACCÈS BIOMÉTRIQUE BLOQUÉ)'}
                              </span>
                            </div>
                          </div>
                        );
                      }
                      return null;
                    })()}
                  </div>

                  <div className="pt-4 border-t border-dashed border-slate-200 dark:border-slate-700 text-center space-y-3">
                    <p className="text-[10px] text-slate-400 italic">EduSmart - Plateforme de gestion scolaire de confiance en RDC</p>
                    
                    {/* Visual Seal / Seal Sign */}
                    <div className="flex justify-around items-center pt-2 text-[10px]">
                      <div className="text-slate-400 border border-slate-300 rounded p-1 inline-block rotate-[-6deg]">
                        <span className="text-[9px] font-extrabold uppercase text-amber-600/70 block tracking-wider">SCEAU OFFICIEL</span>
                        <span className="text-[7px] text-slate-400">EDUSMART GOMBE</span>
                      </div>
                      <div>
                        <span className="text-slate-500 block underline text-[9px]">Le Comptable</span>
                        <span className="font-mono text-slate-400 text-[8px] italic">Signé Électriquement</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Print button below the receipt */}
                <div className="mt-4 flex gap-3">
                  <button
                    id="btn-print-receipt"
                    onClick={() => {
                      window.print();
                    }}
                    className="w-full bg-primary-600 hover:bg-primary-500 text-white text-xs font-bold py-2.5 rounded-lg transition-colors shadow flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>Imprimer le Reçu / PDF</span>
                  </button>
                </div>
              </div>

              {/* RIGHT COLUMN: TRANSACTION DETAILS & TIMELINE (Take 7 cols on desktop) */}
              <div className="md:col-span-7 bg-slate-50 dark:bg-slate-900/50 p-5 rounded-2xl border border-slate-100 dark:border-slate-800 space-y-5">
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-emerald-700 bg-emerald-100/80 px-2.5 py-1 rounded-full border border-emerald-200 inline-flex items-center gap-1 animate-pulse">
                      <span className="w-2.5 h-2.5 bg-emerald-500 rounded-full"></span>
                      TRAITEMENT CONFIRMÉ
                    </span>
                    <span className="text-[10px] font-mono text-slate-400">Canal Sécurisé</span>
                  </div>
                  <h3 className="text-base font-extrabold text-slate-900 dark:text-slate-100 mt-2 font-heading">Détails du Traitement & Suivi</h3>
                  <p className="text-[11px] text-slate-500">Consultez l'historique de validation de votre scolarité en RDC.</p>
                </div>

                {/* Core transaction metrics */}
                <div className="grid grid-cols-2 gap-3 bg-white dark:bg-slate-800 p-3.5 rounded-xl border border-slate-200 dark:border-slate-700">
                  <div>
                    <span className="text-[10px] text-slate-400 block font-semibold uppercase tracking-wider">Passerelle API</span>
                    <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                      {selectedReceipt.paymentMethod === 'Mobile Money' ? 'Orange/M-Pesa MultiPay' : selectedReceipt.paymentMethod === 'Carte Bancaire' ? 'Rawbank Gateway RDC' : 'Dépôt direct Caisse'}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 block font-semibold uppercase tracking-wider">Code de Conciliation</span>
                    <span className="text-xs font-mono font-bold text-slate-800 dark:text-slate-200">{selectedReceipt.refNumber}</span>
                  </div>
                </div>

                {/* THE TRANSACTION TIMELINE */}
                <div className="space-y-5 relative pl-4 before:content-[''] before:absolute before:left-[21px] before:top-2 before:bottom-2 before:w-0.5 before:border-l-2 before:border-dashed before:border-slate-300">
                  
                  {/* Step 1 */}
                  <div className="relative pl-6">
                    <span className="absolute left-[-1px] top-0.5 w-4 h-4 bg-emerald-500 text-white rounded-full flex items-center justify-center text-[9px] font-bold shadow-sm z-10">✓</span>
                    <div className="space-y-0.5">
                      <p className="text-xs font-bold text-slate-800 dark:text-slate-200">Initiation du Paiement Réussie</p>
                      <p className="text-[10.5px] text-slate-500 leading-relaxed">
                        Versement de <strong className="text-slate-700 dark:text-slate-300">{selectedReceipt.amount} USD</strong> effectué par le parent <strong>{selectedReceipt.parentName}</strong>.
                      </p>
                      <span className="text-[9px] text-slate-400 font-mono block">{selectedReceipt.date}</span>
                    </div>
                  </div>

                  {/* Step 2 */}
                  <div className="relative pl-6">
                    <span className="absolute left-[-1px] top-0.5 w-4 h-4 bg-emerald-500 text-white rounded-full flex items-center justify-center text-[9px] font-bold shadow-sm z-10">✓</span>
                    <div className="space-y-0.5">
                      <p className="text-xs font-bold text-slate-800 dark:text-slate-200">Validation Opérateur & Sécurisation 3D</p>
                      <p className="text-[10.5px] text-slate-500 leading-relaxed">
                        Authentification de l'opérateur validée et transaction autorisée. Clé de session cryptographique enregistrée.
                      </p>
                      <span className="text-[9px] text-slate-400 font-mono block">Réf Opérateur: OP-{(selectedReceipt.refNumber || 'TXN').replace('TXN-', '')}</span>
                    </div>
                  </div>

                  {/* Step 3 */}
                  <div className="relative pl-6">
                    <span className="absolute left-[-1px] top-0.5 w-4 h-4 bg-emerald-500 text-white rounded-full flex items-center justify-center text-[9px] font-bold shadow-sm z-10">✓</span>
                    <div className="space-y-0.5">
                      <p className="text-xs font-bold text-slate-800 dark:text-slate-200">Écriture Comptable & Validation Ledger</p>
                      <p className="text-[10.5px] text-slate-500 leading-relaxed">
                        Fonds conciliés et imputés sur le compte de l'élève <strong>{selectedReceipt.studentName}</strong> (Classe: {selectedReceipt.className}).
                      </p>
                      <span className="text-[9px] text-slate-400 font-mono block">Grand Livre d'Établissement - Traitement instantané</span>
                    </div>
                  </div>

                  {/* Step 4 */}
                  <div className="relative pl-6">
                    <div className="absolute left-[-3px] top-0.5 w-5 h-5 bg-emerald-100 border border-emerald-500 text-emerald-600 rounded-full flex items-center justify-center shadow-sm z-10">
                      <Fingerprint className="w-3.5 h-3.5" />
                    </div>
                    <div className="space-y-0.5">
                      <p className="text-xs font-bold text-emerald-800 flex items-center gap-1.5">
                        <span>Terminal Biométrique Synchronisé</span>
                        <span className="text-[8px] bg-emerald-100 text-emerald-700 font-extrabold px-1.5 py-0.5 rounded-full uppercase">Actif</span>
                      </p>
                      <p className="text-[10.5px] text-slate-500 leading-relaxed">
                        La clearance financière d'accès a été poussée vers le lecteur de présence de Gombe. Le statut d'accès de l'élève a été déverrouillé.
                      </p>
                      <span className="text-[9px] text-emerald-600 font-mono block">✓ Accès biométrique autorisé</span>
                    </div>
                  </div>
                </div>

                {/* INTERACTIVE COMPONENT: SYNC TERMINAL */}
                <div className="pt-3 border-t border-slate-200 dark:border-slate-700">
                  <div className="bg-white dark:bg-slate-800 p-3.5 rounded-xl border border-slate-200 dark:border-slate-700 space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5">
                        <Activity className="w-4 h-4 text-primary-500 animate-pulse" />
                        <span className="text-xs font-bold text-slate-700 dark:text-slate-300">Réseau Local d'Académie</span>
                      </div>
                      <span className="text-[9px] bg-slate-100 dark:bg-slate-800/50 text-slate-500 font-semibold px-2 py-0.5 rounded">Gombe - Kinshasa</span>
                    </div>
                    
                    <button
                      id="btn-trigger-biometric-sync-check"
                      onClick={() => {
                        setIsCheckingSync(true);
                        setSyncCheckedMsg('');
                        setTimeout(() => {
                          setIsCheckingSync(false);
                          setSyncCheckedMsg(`✓ Connexion sécurisée active. Le terminal d'accès de Gombe est à jour à 100% avec l'autorisation de ${selectedReceipt.studentName}.`);
                        }, 1200);
                      }}
                      disabled={isCheckingSync}
                      className="w-full bg-slate-900 hover:bg-slate-800 disabled:bg-slate-400 text-white text-xs font-bold py-2 rounded-lg transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      {isCheckingSync ? (
                        <>
                          <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                          <span>Interrogation du lecteur biométrique...</span>
                        </>
                      ) : (
                        <>
                          <Fingerprint className="w-3.5 h-3.5 text-amber-400" />
                          <span>Vérifier le statut du lecteur biométrique</span>
                        </>
                      )}
                    </button>

                    {syncCheckedMsg && (
                      <p className="text-[10px] text-emerald-700 bg-emerald-50 border border-emerald-200 p-2 rounded-lg leading-relaxed animate-scale-up font-medium">
                        {syncCheckedMsg}
                      </p>
                    )}
                  </div>
                </div>

                <div className="pt-2 flex justify-end">
                  <button
                    id="btn-close-receipt"
                    onClick={() => {
                      setSelectedReceipt(null);
                      setSyncCheckedMsg('');
                      setIsCheckingSync(false);
                    }}
                    className="bg-slate-200 hover:bg-slate-300 text-slate-800 dark:text-slate-200 text-xs font-extrabold px-6 py-2 rounded-lg transition-colors border border-slate-300 cursor-pointer"
                  >
                    Fermer le Suivi
                  </button>
                </div>
              </div>

            </div>

          </div>
        </div>
      )}

      {/* MODAL 1: REGISTER STUDENT FORM */}
      {isRegisteringStudent && (
        <div id="modal-register-student" className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-800 rounded-2xl max-w-xl w-full border border-slate-200 dark:border-slate-700 overflow-hidden shadow-2xl animate-scale-up">
            <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center bg-slate-50 dark:bg-slate-900/50/50">
              <h3 className="font-bold text-slate-900 dark:text-slate-100 text-lg font-heading">Inscrire un Nouvel Élève</h3>
              <button
                id="btn-close-register-modal"
                onClick={() => setIsRegisteringStudent(false)}
                className="text-slate-400 hover:text-slate-600 dark:text-slate-400"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleRegisterStudent} className="p-6 space-y-4 max-h-[480px] overflow-y-auto">
              <div className="grid grid-cols-2 gap-4">
                <div className="col-span-2">
                  <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Nom Complet de l'Élève</label>
                  <input
                    id="new-std-name"
                    type="text"
                    value={newStudentForm.fullName}
                    onChange={(e) => setNewStudentForm({ ...newStudentForm, fullName: e.target.value })}
                    required
                    className="w-full bg-[#F8FAFC] border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-primary-500"
                    placeholder="Jean-Pierre Kabange Jr"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Genre</label>
                  <select
                    id="new-std-gender"
                    value={newStudentForm.gender}
                    onChange={(e) => setNewStudentForm({ ...newStudentForm, gender: e.target.value as 'M' | 'F' })}
                    className="w-full bg-[#F8FAFC] border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-primary-500"
                  >
                    <option value="M">Masculin (Garçon)</option>
                    <option value="F">Féminin (Fille)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Date de Naissance</label>
                  <input
                    id="new-std-dob"
                    type="date"
                    value={newStudentForm.dateOfBirth}
                    onChange={(e) => setNewStudentForm({ ...newStudentForm, dateOfBirth: e.target.value })}
                    className="w-full bg-[#F8FAFC] border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-primary-500"
                  />
                </div>

                <div className="col-span-2">
                  <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Adresse de Résidence</label>
                  <input
                    id="new-std-address"
                    type="text"
                    value={newStudentForm.address}
                    onChange={(e) => setNewStudentForm({ ...newStudentForm, address: e.target.value })}
                    className="w-full bg-[#F8FAFC] border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-primary-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Classe Assignée</label>
                  <select
                    id="new-std-class"
                    value={newStudentForm.className}
                    onChange={(e) => setNewStudentForm({ ...newStudentForm, className: e.target.value })}
                    className="w-full bg-[#F8FAFC] border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-primary-500"
                  >
                    <option value="6ème Primaire A">6ème Primaire A</option>
                    <option value="3ème Humanités Scientifique">3ème Humanités Scientifique</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Photo Profil d'Élève (URL)</label>
                  <input
                    id="new-std-photo"
                    type="text"
                    value={newStudentForm.photo}
                    onChange={(e) => setNewStudentForm({ ...newStudentForm, photo: e.target.value })}
                    className="w-full bg-[#F8FAFC] border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-primary-500"
                  />
                </div>
              </div>

              {/* Parent Information Subsection */}
              <div className="border-t border-slate-100 dark:border-slate-800 pt-4 space-y-4">
                <h4 className="text-xs font-bold text-primary-600 uppercase tracking-wider">Informations Parentales (SMS / Alerte)</h4>
                
                <div className="grid grid-cols-2 gap-4">
                  <div className="col-span-2">
                    <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Nom du Parent / Tuteur</label>
                    <input
                      id="new-std-parent-name"
                      type="text"
                      value={newStudentForm.parentName}
                      onChange={(e) => setNewStudentForm({ ...newStudentForm, parentName: e.target.value })}
                      required
                      placeholder="Papa Dieudonné Kabange"
                      className="w-full bg-[#F8FAFC] border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-primary-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">N° Téléphone Mobile (SMS de l'école)</label>
                    <input
                      id="new-std-parent-phone"
                      type="text"
                      value={newStudentForm.parentPhone}
                      onChange={(e) => setNewStudentForm({ ...newStudentForm, parentPhone: e.target.value })}
                      required
                      placeholder="+243 899 ..."
                      className="w-full bg-[#F8FAFC] border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-primary-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Adresse Email</label>
                    <input
                      id="new-std-parent-email"
                      type="email"
                      value={newStudentForm.parentEmail}
                      onChange={(e) => setNewStudentForm({ ...newStudentForm, parentEmail: e.target.value })}
                      required
                      placeholder="parent@gmail.com"
                      className="w-full bg-[#F8FAFC] border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-primary-500"
                    />
                  </div>
                </div>
              </div>

              <div className="border-t border-slate-100 dark:border-slate-800 pt-4 flex justify-end gap-2">
                <button
                  id="btn-close-register-student"
                  type="button"
                  onClick={() => setIsRegisteringStudent(false)}
                  className="bg-slate-100 dark:bg-slate-800/50 hover:bg-slate-200 text-slate-700 dark:text-slate-300 text-xs font-bold py-2 px-4 rounded-lg transition-colors"
                >
                  Annuler
                </button>
                <button
                  id="btn-submit-register-student"
                  type="submit"
                  className="bg-primary-600 hover:bg-primary-500 text-white text-xs font-bold py-2 px-4 rounded-lg transition-colors"
                >
                  Valider l'Inscription Biométrique
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: ADD GRADE MARKS FORM */}
      {isAddingGrade && (
        <div id="modal-add-grade" className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-800 rounded-2xl max-w-md w-full border border-slate-200 dark:border-slate-700 overflow-hidden shadow-2xl animate-scale-up">
            <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center bg-slate-50 dark:bg-slate-900/50/50">
              <h3 className="font-bold text-slate-900 dark:text-slate-100 text-base font-heading">Saisie d'une Nouvelle Note</h3>
              <button
                onClick={() => setIsAddingGrade(false)}
                className="text-slate-400 hover:text-slate-600 dark:text-slate-400"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleAddGrade} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Sélectionner l'Élève</label>
                <select
                  id="grade-student"
                  value={newGradeForm.studentId}
                  onChange={(e) => setNewGradeForm({ ...newGradeForm, studentId: e.target.value })}
                  className="w-full bg-[#F8FAFC] border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-primary-500"
                >
                  {students.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.fullName} ({s.className})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Matière / Discipline</label>
                <select
                  id="grade-subject"
                  value={newGradeForm.subject}
                  onChange={(e) => setNewGradeForm({ ...newGradeForm, subject: e.target.value })}
                  className="w-full bg-[#F8FAFC] border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-primary-500"
                >
                  <option value="Mathématiques">Mathématiques</option>
                  <option value="Physique">Physique</option>
                  <option value="Chimie">Chimie</option>
                  <option value="Français">Français</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Note Obtenue</label>
                  <input
                    id="grade-marks"
                    type="number"
                    value={newGradeForm.marks}
                    onChange={(e) => setNewGradeForm({ ...newGradeForm, marks: Number(e.target.value) })}
                    className="w-full bg-[#F8FAFC] border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-primary-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Note Maximale (Sur)</label>
                  <input
                    id="grade-max-marks"
                    type="number"
                    value={newGradeForm.maxMarks}
                    onChange={(e) => setNewGradeForm({ ...newGradeForm, maxMarks: Number(e.target.value) })}
                    className="w-full bg-[#F8FAFC] border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-primary-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Examen / Évaluation</label>
                <input
                  id="grade-exam-name"
                  type="text"
                  value={newGradeForm.examName}
                  onChange={(e) => setNewGradeForm({ ...newGradeForm, examName: e.target.value })}
                  placeholder="Ex: Examen Semestriel"
                  className="w-full bg-[#F8FAFC] border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-primary-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Commentaire Pédagogique (Optionnel)</label>
                <textarea
                  id="grade-comment"
                  value={newGradeForm.comment}
                  onChange={(e) => setNewGradeForm({ ...newGradeForm, comment: e.target.value })}
                  rows={2}
                  placeholder="Excellent travail..."
                  className="w-full bg-[#F8FAFC] border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-primary-500"
                />
              </div>

              <div className="border-t border-slate-100 dark:border-slate-800 pt-4 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsAddingGrade(false)}
                  className="bg-slate-100 dark:bg-slate-800/50 hover:bg-slate-200 text-slate-700 dark:text-slate-300 text-xs font-bold py-2 px-4 rounded-lg transition-colors"
                >
                  Annuler
                </button>
                <button
                  id="btn-submit-add-grade"
                  type="submit"
                  className="bg-primary-600 hover:bg-primary-500 text-white text-xs font-bold py-2 px-4 rounded-lg transition-colors"
                >
                  Enregistrer la Note
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 3: ASSIGN CLASS SCHEDULE FORM (Director Only) */}
      {isAssigningClass && (
        <div id="modal-assign-class" className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-800 rounded-2xl max-w-md w-full border border-slate-200 dark:border-slate-700 overflow-hidden shadow-2xl animate-scale-up">
            <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center bg-slate-50 dark:bg-slate-900/50/50">
              <h3 className="font-bold text-slate-900 dark:text-slate-100 text-base font-heading">Assigner un cours / Créer un horaire</h3>
              <button
                onClick={() => setIsAssigningClass(false)}
                className="text-slate-400 hover:text-slate-600 dark:text-slate-400"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleAssignClass} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Classe</label>
                <select
                  id="schedule-class"
                  value={newScheduleForm.className}
                  onChange={(e) => setNewScheduleForm({ ...newScheduleForm, className: e.target.value })}
                  className="w-full bg-[#F8FAFC] border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-primary-500"
                >
                  <option value="6ème Primaire A">6ème Primaire A</option>
                  <option value="3ème Humanités Scientifique">3ème Humanités Scientifique</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Matière / Discipline</label>
                <select
                  id="schedule-subject"
                  value={newScheduleForm.subject}
                  onChange={(e) => setNewScheduleForm({ ...newScheduleForm, subject: e.target.value })}
                  className="w-full bg-[#F8FAFC] border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-primary-500"
                >
                  <option value="Mathématiques">Mathématiques</option>
                  <option value="Physique">Physique</option>
                  <option value="Algèbre">Algèbre</option>
                  <option value="Géométrie">Géométrie</option>
                  <option value="Français">Français</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Enseignant (Professeur)</label>
                <select
                  id="schedule-teacher"
                  value={newScheduleForm.teacherId}
                  onChange={(e) => setNewScheduleForm({ ...newScheduleForm, teacherId: e.target.value })}
                  className="w-full bg-[#F8FAFC] border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-primary-500"
                >
                  {teachers.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.fullName}
                    </option>
                  ))}
                  {teachers.length === 0 && (
                    <option value="usr-teacher">Prof. Jean-Pierre Tshibangu</option>
                  )}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Jour de la semaine</label>
                  <select
                    id="schedule-day"
                    value={newScheduleForm.dayOfWeek}
                    onChange={(e) => setNewScheduleForm({ ...newScheduleForm, dayOfWeek: e.target.value as any })}
                    className="w-full bg-[#F8FAFC] border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-primary-500"
                  >
                    <option value="Lundi">Lundi</option>
                    <option value="Mardi">Mardi</option>
                    <option value="Mercredi">Mercredi</option>
                    <option value="Jeudi">Jeudi</option>
                    <option value="Vendredi">Vendredi</option>
                    <option value="Samedi">Samedi</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Local / Salle de cours</label>
                  <input
                    id="schedule-room"
                    type="text"
                    value={newScheduleForm.room}
                    onChange={(e) => setNewScheduleForm({ ...newScheduleForm, room: e.target.value })}
                    placeholder="Ex: Local A1"
                    className="w-full bg-[#F8FAFC] border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-primary-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Heure de début</label>
                  <input
                    id="schedule-start-time"
                    type="text"
                    value={newScheduleForm.startTime}
                    onChange={(e) => setNewScheduleForm({ ...newScheduleForm, startTime: e.target.value })}
                    placeholder="Ex: 08:00"
                    className="w-full bg-[#F8FAFC] border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-primary-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Heure de fin</label>
                  <input
                    id="schedule-end-time"
                    type="text"
                    value={newScheduleForm.endTime}
                    onChange={(e) => setNewScheduleForm({ ...newScheduleForm, endTime: e.target.value })}
                    placeholder="Ex: 09:30"
                    className="w-full bg-[#F8FAFC] border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-primary-500"
                  />
                </div>
              </div>

              <div className="border-t border-slate-100 dark:border-slate-800 pt-4 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsAssigningClass(false)}
                  className="bg-slate-100 dark:bg-slate-800/50 hover:bg-slate-200 text-slate-700 dark:text-slate-300 text-xs font-bold py-2 px-4 rounded-lg transition-colors"
                >
                  Annuler
                </button>
                <button
                  id="btn-submit-assign"
                  type="submit"
                  className="bg-primary-600 hover:bg-primary-500 text-white text-xs font-bold py-2 px-4 rounded-lg transition-colors"
                >
                  Confirmer l'Assignation
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 4: FILL LESSON REPORT FORM (Teacher Only) */}
      {isReportingLesson && (
        <div id="modal-report-lesson" className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-800 rounded-2xl max-w-md w-full border border-slate-200 dark:border-slate-700 overflow-hidden shadow-2xl animate-scale-up">
            <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center bg-slate-50 dark:bg-slate-900/50/50">
              <h3 className="font-bold text-slate-900 dark:text-slate-100 text-base font-heading">
                {selectedScheduleForReport 
                  ? `Fiche de cours: ${selectedScheduleForReport.subject} (${selectedScheduleForReport.className})` 
                  : 'Fiche de cours / Cahier de Textes'}
              </h3>
              <button
                onClick={() => {
                  setIsReportingLesson(false);
                  setSelectedScheduleForReport(null);
                }}
                className="text-slate-400 hover:text-slate-600 dark:text-slate-400"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmitLessonReport} className="p-6 space-y-4">
              {!selectedScheduleForReport && (
                <>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Classe</label>
                      <select
                        id="report-class"
                        value={newLessonReportForm.className}
                        onChange={(e) => setNewLessonReportForm({ ...newLessonReportForm, className: e.target.value })}
                        className="w-full bg-[#F8FAFC] border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-primary-500"
                      >
                        <option value="6ème Primaire A">6ème Primaire A</option>
                        <option value="3ème Humanités Scientifique">3ème Humanités Scientifique</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Matière</label>
                      <select
                        id="report-subject"
                        value={newLessonReportForm.subject}
                        onChange={(e) => setNewLessonReportForm({ ...newLessonReportForm, subject: e.target.value })}
                        className="w-full bg-[#F8FAFC] border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-primary-500"
                      >
                        <option value="Mathématiques">Mathématiques</option>
                        <option value="Physique">Physique</option>
                        <option value="Algèbre">Algèbre</option>
                        <option value="Géométrie">Géométrie</option>
                        <option value="Français">Français</option>
                      </select>
                    </div>
                  </div>
                </>
              )}

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Date du cours</label>
                  <input
                    id="report-date"
                    type="date"
                    value={newLessonReportForm.date}
                    onChange={(e) => setNewLessonReportForm({ ...newLessonReportForm, date: e.target.value })}
                    required
                    className="w-full bg-[#F8FAFC] border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-primary-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Horaire (Plage horaire)</label>
                  <input
                    id="report-time"
                    type="text"
                    value={newLessonReportForm.time}
                    onChange={(e) => setNewLessonReportForm({ ...newLessonReportForm, time: e.target.value })}
                    placeholder="Ex: 08:00 - 09:30"
                    required
                    className="w-full bg-[#F8FAFC] border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-primary-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Intitulé de la Leçon (Sujet enseigné)</label>
                <input
                  id="report-lesson"
                  type="text"
                  value={newLessonReportForm.lesson}
                  onChange={(e) => setNewLessonReportForm({ ...newLessonReportForm, lesson: e.target.value })}
                  placeholder="Ex: Multiplication de deux nombres décimaux"
                  required
                  className="w-full bg-[#F8FAFC] border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-primary-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Activités Réalisées & Exercices</label>
                <textarea
                  id="report-activity"
                  value={newLessonReportForm.activityDone}
                  onChange={(e) => setNewLessonReportForm({ ...newLessonReportForm, activityDone: e.target.value })}
                  placeholder="Ex: Explication théorique au tableau noir, puis résolution guidée d'exercices d'application par les élèves."
                  required
                  rows={4}
                  className="w-full bg-[#F8FAFC] border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-primary-500"
                />
              </div>

              <div className="border-t border-slate-100 dark:border-slate-800 pt-4 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setIsReportingLesson(false);
                    setSelectedScheduleForReport(null);
                  }}
                  className="bg-slate-100 dark:bg-slate-800/50 hover:bg-slate-200 text-slate-700 dark:text-slate-300 text-xs font-bold py-2 px-4 rounded-lg transition-colors"
                >
                  Annuler
                </button>
                <button
                  id="btn-submit-report"
                  type="submit"
                  className="bg-primary-600 hover:bg-primary-500 text-white text-xs font-bold py-2 px-4 rounded-lg transition-colors"
                >
                  Soumettre le Rapport de cours
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
