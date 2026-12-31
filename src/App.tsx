// @ts-nocheck
import { useState, useEffect, useCallback, useRef, lazy, Suspense, ErrorInfo, Component, ReactNode } from 'react';
import {
  BookOpen,
  CalendarDays,
  CalendarRange,
  ChartNoAxesCombined,
  ClipboardCheck,
  ClipboardList,
  FilePlus2,
  FileText,
  LayoutDashboard,
  Mail,
  Menu,
  NotebookPen,
  Presentation,
  School,
  Settings,
  UserRoundCog,
  UserRoundPlus,
  UsersRound,
  X
} from 'lucide-react';
import { TeacherDutyForm, DutyReportPrint, AdminRegisteredStudents } from './components/DutyReport';
// Big screens are loaded only when they are opened, so the first page appears faster.
const TimetableSubsystem = lazy(() => import('./components/TimetableSubsystem').then(m => ({ default: m.TimetableSubsystem })));
const LessonPlan = lazy(() => import('./components/LessonPlan').then(m => ({ default: m.LessonPlan })));
const NotesSlides = lazy(() => import('./components/NotesSlides').then(m => ({ default: m.NotesSlides })));
const LogBook = lazy(() => import('./components/LogBook').then(m => ({ default: m.LogBook })));
// Weka true kuirudisha Notes & Slides kwa admin na walimu.
const SHOW_NOTES_SLIDES = false;
const PageLoading = () => <div className="p-10 text-center text-sm text-slate-500">Loading…</div>;
import { PromoteStudents } from './components/PromoteStudents';
import { ClassManager } from './components/ClassManager';
import { LoginScreen } from './components/LoginScreen';
import { WelcomeBanner } from './components/WelcomeBanner';
import { Gender, TeacherMetaMap, defaultTitle, formalTitleFor, nameCount, properName, readTeacherMeta, saveTeacherMeta, TITLES_KEY } from './utils/teacherTitle';
import './theme.css';
import { PromotionPlan, remainingNames, withBaseForms, baseOf, displayClass, canonicalClass, sortClasses } from './utils/promotion';
import * as cloud from './lib/cloud';
import { getDistrictLogo, letterheadOpen, letterheadClose } from './utils/letterhead';
import { TT_PRINT_CSS, TT_FIT_SCRIPT } from './utils/timetablePrint';
import { evaluateMark, gradeForPercentage, remarkForPercentage, sortStudentsForMarkEntry } from './utils/markEntry';
import { rankResultsByAverage } from './utils/resultsRanking';
import { assignedSubjectTeacherName, buildScoreSheetData, createScoreSheetsHtml, type ScoreSheetData } from './utils/scoreSheet';
import { getAcademicReportCardComment, getHeadmasterReportCardComment } from './utils/reportCardComments';
import { createReportCardPrintDocument, formatReportCardPosition, trimSignatureDataUrl } from './utils/reportCardPrint';
import { classLevel, isPracticalSubject, practicalFinalPercentage, practicalModeFromScores, PRACTICAL_MAX, THEORY_MAX } from './utils/practical';
import { hasUnsavedExamScoreChanges, subjectsForClass } from './utils/teachingAssignments';
import { offeredSubjectsForClass, submittedSubjectsForClass, upsertClassSubjectSubmission, type ExamSubjectSubmission } from './utils/resultSubmissions';

// Permanent (default) subjects: cannot be deleted. The admin can only enable/disable them.
// Disabled subjects are hidden from the system but ALL their data (scores, assignments) is kept.
// Subject code for printed timetables: admin-configured code first, then the subject's own code.
const ttSubjectCode = (subject: any): string => {
  if (!subject) return '';
  try {
    const codes = JSON.parse(localStorage.getItem('sms_subject_codes') || '{}');
    if (codes && codes[subject.name]) return codes[subject.name];
  } catch {}
  return subject.code || String(subject.name || '').substring(0, 4).toUpperCase();
};
const DEFAULT_SCHOOL_SUBJECTS: string[] = ['Biology', 'Business studies', 'Chemistry', 'Civics', 'Computer Science', 'English', 'Geography', 'History', 'Kiswahili', 'Literature', 'Mathematics', 'Physics', 'historia ya tanzania na maadili'];
const DISABLED_SUBJECTS_KEY = 'sms_disabled_subjects';
// Stored as {"disabled":[...]} (never an empty []/{} so cloud sync never treats "all enabled" as "no data")
const readStoredDisabledSubjects = (): string[] | null => {
  try {
    const raw = localStorage.getItem(DISABLED_SUBJECTS_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    const list = Array.isArray(parsed) ? parsed : parsed?.disabled;
    return Array.isArray(list) ? list.filter((s: any) => typeof s === 'string' && DEFAULT_SCHOOL_SUBJECTS.includes(s)) : [];
  } catch { return []; }
};

// Safe image component that won't crash
function SafeImg({ src, alt, className }: { src: string; alt: string; className?: string }) {
  if (!src) return null;
  return <img src={src} alt={alt} className={className} onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }} />;
}

function AppSidebar({ items, activeMenu, open, onClose, onSelect, heading, subtitle, logo, details }: any) {
  return (
    <>
      {open && <button type="button" aria-label="Close navigation" onClick={onClose} className="fixed inset-0 z-40 bg-slate-950/45 lg:hidden" />}
      <aside
        aria-label={`${heading} navigation`}
        className={`fixed inset-y-0 left-0 z-50 flex w-64 max-w-[85vw] flex-col bg-slate-900 text-white shadow-xl transition-transform duration-200 lg:shadow-none ${open ? 'translate-x-0' : '-translate-x-full'}`}
      >
        <div className="flex min-h-[76px] items-center gap-3 border-b border-slate-700 px-4 py-3">
          {logo
            ? <SafeImg src={logo} alt="School logo" className="h-11 w-11 shrink-0 rounded-full bg-white p-0.5 object-contain" />
            : <School size={24} strokeWidth={2} className="shrink-0 text-indigo-300" />}
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-bold leading-tight">{heading}</p>
            <p className="mt-1 truncate text-xs text-slate-400">{subtitle}</p>
            {details && <p className="mt-1 truncate text-[11px] text-slate-400">{details}</p>}
          </div>
          <button type="button" aria-label="Close navigation" onClick={onClose} className="rounded-lg p-2 text-slate-300 hover:bg-slate-800 hover:text-white lg:hidden">
            <X size={20} />
          </button>
        </div>
        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-3">
          {items.map((item: any) => {
            const Icon = item.icon;
            const active = activeMenu === item.id;
            return (
              <button
                type="button"
                key={item.id}
                title={item.label}
                aria-current={active ? 'page' : undefined}
                onClick={() => onSelect(item.id)}
                className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm leading-5 transition-colors ${active
                  ? 'bg-indigo-600 font-semibold text-white shadow-sm'
                  : 'text-slate-200 hover:bg-slate-800 hover:text-white'}`}
              >
                <Icon size={20} strokeWidth={2} aria-hidden="true" className="shrink-0" />
                <span className="min-w-0 whitespace-normal break-words">{item.label}</span>
              </button>
            );
          })}
        </nav>
      </aside>
    </>
  );
}

function normalizeStudentName(name: string): string {
  return String(name || '').normalize('NFKC').trim().replace(/\s+/g, ' ').toLowerCase();
}

function legacyStudentId(className: string, name: string, position: number): string {
  return `legacy:${encodeURIComponent(normalizeStudentName(className))}:${encodeURIComponent(normalizeStudentName(name))}:${position}`;
}

function normalizeStudentRoster(saved: any, defaultSubjects: string[]) {
  if (!saved || typeof saved !== 'object' || Array.isArray(saved)) return {};
  const normalized: Record<string, any[]> = {};
  Object.entries(saved).forEach(([className, list]: [string, any]) => {
    if (!Array.isArray(list)) return;
    normalized[className] = list.map((student: any, position: number) => {
      if (typeof student === 'string') {
        return {
          id: legacyStudentId(className, student, position),
          name: student,
          subjects: [...defaultSubjects],
          phone: ''
        };
      }
      if (!student || typeof student !== 'object') return student;
      return {
        ...student,
        id: student.id || legacyStudentId(className, student.name || '', position),
        name: student.name || '',
        subjects: Array.isArray(student.subjects) ? student.subjects : [...defaultSubjects],
        phone: student.phone || ''
      };
    }).filter(Boolean);
  });
  return normalized;
}

// Error boundary to prevent white screen
class ErrorBoundary extends Component<{ children: ReactNode }, { hasError: boolean; errorMsg: string }> {
  constructor(props: { children: ReactNode }) { super(props); this.state = { hasError: false, errorMsg: '' }; }
  static getDerivedStateFromError(error: Error) { return { hasError: true, errorMsg: error.message }; }
  componentDidCatch(error: Error, info: ErrorInfo) { console.error('App error:', error, info); }
  render() {
    if (this.state.hasError) {
      return <div className="p-8 text-center"><h2 className="text-xl font-bold text-red-600 mb-4">Something went wrong</h2><p className="text-sm text-slate-600 mb-4 bg-slate-100 p-3 rounded">{this.state.errorMsg}</p><button onClick={() => { Object.keys(localStorage).filter(key => key.startsWith('sms_') || key.startsWith('tt_')).forEach(key => localStorage.removeItem(key)); window.location.reload(); }} className="px-6 py-3 bg-indigo-600 text-white rounded-xl font-semibold">Clear App Data & Reload</button></div>;
    }
    return this.props.children;
  }
}

export default function App() {
  return <ErrorBoundary><AppInner /></ErrorBoundary>;
}

function AppInner() {
  const [screen, setScreen] = useState('login');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [studentSaveStatus, setStudentSaveStatus] = useState('');
  const [roleAssignmentSyncStatuses, setRoleAssignmentSyncStatuses] = useState<Record<string, 'pending' | 'saved' | 'error'>>({});
  useEffect(() => {
    const onSyncStatus = (event: Event) => {
      const { key, status } = (event as CustomEvent).detail || {};
      if (key === 'sms_students') {
        setStudentSaveStatus(status === 'saved' ? 'Saved' : status === 'error' ? 'Not saved yet, will retry' : 'Saving…');
        return;
      }
      if (key !== 'sms_class_teachers' && key !== 'sms_teaching_assignments') return;
      setRoleAssignmentSyncStatuses(prev => ({ ...prev, [key]: status }));
      if (status === 'saved') {
        setTimeout(() => {
          setRoleAssignmentSyncStatuses(prev => {
            if (prev[key] !== 'saved') return prev;
            const next = { ...prev };
            delete next[key];
            return next;
          });
        }, 5000);
      }
    };
    window.addEventListener('app-data-sync-status', onSyncStatus);
    return () => window.removeEventListener('app-data-sync-status', onSyncStatus);
  }, []);
  const [schoolLogo, setSchoolLogo] = useState('');
  const [districtLogo, setDistrictLogo] = useState('');
  const [academicName, setAcademicName] = useState('');
  const [headmasterName, setHeadmasterName] = useState('Saidi Mpambika');
  const [academicSig, setAcademicSig] = useState('');
  const [headmasterSig, setHeadmasterSig] = useState('');
  const [schoolNameSetting, setSchoolNameSetting] = useState('NAMBAWALA SECONDARY SCHOOL');
  const [schoolAddress, setSchoolAddress] = useState('P.O. Box 51, Ruangwa - Lindi');
  const [districtName, setDistrictName] = useState('RUANGWA DISTRICT COUNCIL');
  const [schoolMotto, setSchoolMotto] = useState('Honor All Build Together');

  // Load settings AFTER mount (prevents CSP crash)
  useEffect(() => {
    const loadLogo = () => {
      try {
        setSchoolLogo(localStorage.getItem('sms_school_logo') || '');
        setDistrictLogo(localStorage.getItem('sms_district_logo') || '');
        setAcademicName(localStorage.getItem('sms_academic_name') || '');
        setHeadmasterName(localStorage.getItem('sms_headmaster_name') || 'Saidi Mpambika');
        setAcademicSig(localStorage.getItem('sms_academic_sig') || '');
        setHeadmasterSig(localStorage.getItem('sms_headmaster_sig') || '');
        setSchoolNameSetting(localStorage.getItem('sms_school_name_setting') || 'NAMBAWALA SECONDARY SCHOOL');
        setSchoolAddress(localStorage.getItem('sms_school_address') || 'P.O. Box 51, Ruangwa - Lindi');
        setDistrictName(localStorage.getItem('sms_district_name') || 'RUANGWA DISTRICT COUNCIL');
        setSchoolMotto(localStorage.getItem('sms_school_motto') || 'Honor All Build Together');
      } catch {}
    };
    loadLogo();
    window.addEventListener('cloud-sync-complete', loadLogo);
    window.addEventListener('focus', loadLogo);
    return () => { window.removeEventListener('cloud-sync-complete', loadLogo); window.removeEventListener('focus', loadLogo); };
  }, []);

  const handleDistrictLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 300000) alert('Logo is large (' + Math.round(file.size/1024) + 'KB). Try to use < 150KB for best display on all phones.');
    const reader = new FileReader();
    reader.onloadend = () => {
      const base64 = reader.result as string;
      localStorage.setItem('sms_district_logo', base64);
      setDistrictLogo(base64);
      if (cloud.isCloudMode()) {
        cloud.markAppDataKeyDirty('sms_district_logo', base64);
        setTimeout(() => cloud.syncToCloud().catch(error => console.error('District logo sync failed:', error)), 300);
      }
      alert('District Council logo updated! It will appear on all printed documents on every device after sync.');
    };
    reader.readAsDataURL(file);
  };

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    // compress: warn if > 150KB for Opera Mini
    if (file.size > 300000) alert('Logo is large (' + Math.round(file.size/1024) + 'KB). Try to use < 150KB for best display on all phones. Opera Mini may hide large logos.');
    const reader = new FileReader();
    reader.onloadend = () => {
      const base64 = reader.result as string;
      localStorage.setItem('sms_school_logo', base64);
      setSchoolLogo(base64);
      if (cloud.isCloudMode()) {
        cloud.markAppDataKeyDirty('sms_school_logo', base64);
        setTimeout(() => cloud.syncToCloud().catch(error => console.error('School logo sync failed:', error)), 300);
      }
      alert('School logo updated! It will appear on login after sync (5 sec) on all devices.');
    };
    reader.readAsDataURL(file);
  };

  const [users, setUsers] = useState<any[]>([]);
  const [scores, setScores] = useState<any[]>([]);
  const [duties, setDuties] = useState<any[]>([]);
  const [released, setReleased] = useState<string[]>([]);
  const [examSubmissions, setExamSubmissions] = useState<ExamSubjectSubmission[]>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('sms_exam_submissions') || '[]');
      return Array.isArray(saved) ? saved : [];
    } catch { return []; }
  });
  useEffect(() => {
    const refreshSubmissions = () => {
      try {
        const fresh = JSON.parse(localStorage.getItem('sms_exam_submissions') || '[]');
        if (Array.isArray(fresh)) setExamSubmissions(prev => JSON.stringify(prev) !== JSON.stringify(fresh) ? fresh : prev);
      } catch {}
    };
    window.addEventListener('cloud-sync-complete', refreshSubmissions);
    window.addEventListener('storage', refreshSubmissions);
    return () => {
      window.removeEventListener('cloud-sync-complete', refreshSubmissions);
      window.removeEventListener('storage', refreshSubmissions);
    };
  }, []);

  // Class teachers: { className: teacherId }
  const [classTeachers, setClassTeachers] = useState<Record<string, string>>(() => {
    try { return JSON.parse(localStorage.getItem('sms_class_teachers') || '{}'); } catch { return {}; }
  });

  // Students: { className: [{ name, subjects, phone }, ...] }
  const [students, setStudents] = useState<Record<string, { id: string; name: string; subjects: string[]; phone?: string; gender?: 'female' | 'male'; updatedAt?: string; previousNames?: string[] }[]>>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('sms_students') || '{}');
      const savedSubjects = JSON.parse(localStorage.getItem('sms_school_subjects') || '[]');
      const defaults = Array.isArray(savedSubjects) && savedSubjects.length
        ? savedSubjects
        : [...DEFAULT_SCHOOL_SUBJECTS];
      return normalizeStudentRoster(saved, defaults);
    } catch { return {}; }
  });

  // Teaching assignments: { teacherId: [{ cls: 'Form IA', sub: 'Mathematics' }, ...] }
  const [teachingAssignments, setTeachingAssignments] = useState<Record<string, { cls: string; sub: string }[]>>(() => {
    try { return JSON.parse(localStorage.getItem('sms_teaching_assignments') || '{}'); } catch { return {}; }
  });

  useEffect(() => {
    const classTeachersValue = JSON.stringify(classTeachers);
    const teachingAssignmentsValue = JSON.stringify(teachingAssignments);
    const previousClassTeachers = localStorage.getItem('sms_class_teachers');
    const previousTeachingAssignments = localStorage.getItem('sms_teaching_assignments');
    localStorage.setItem('sms_class_teachers', classTeachersValue);
    localStorage.setItem('sms_teaching_assignments', teachingAssignmentsValue);
    const classTeachersChanged = previousClassTeachers !== null && previousClassTeachers !== classTeachersValue;
    const teachingAssignmentsChanged = previousTeachingAssignments !== null && previousTeachingAssignments !== teachingAssignmentsValue;
    const changedKeys = [
      ...(classTeachersChanged ? ['sms_class_teachers'] : []),
      ...(teachingAssignmentsChanged ? ['sms_teaching_assignments'] : [])
    ];
    if (changedKeys.length > 0) {
      const timestamp = String(Date.now());
      for (const key of changedKeys) localStorage.setItem(`${key}_ts`, timestamp);
    }
    if (cloud.isCloudMode() && user?.role === 'admin' && changedKeys.length > 0) {
      void cloud.syncRoleAssignmentsToCloud(classTeachers, teachingAssignments, changedKeys).catch(error => {
        console.error('Role assignment cloud sync failed; it will retry:', error);
      });
    }
  }, [classTeachers, teachingAssignments, user?.role]);
  useEffect(() => {
    const value = JSON.stringify(students);
    const previous = localStorage.getItem('sms_students');
    localStorage.setItem('sms_students', value);
    const changed = previous !== null && previous !== value;
    if (cloud.isCloudMode() && changed) {
      localStorage.setItem('sms_students_ts', String(Date.now()));
      cloud.markAppDataKeyDirty('sms_students', value);
      const t = setTimeout(() => {
        cloud.syncToCloud().catch(error => console.error('Student registration sync failed:', error));
      }, 400);
      return () => clearTimeout(t);
    }
  }, [students]);

  const [assignNotice, setAssignNotice] = useState('');

  // One teacher per subject per class: returns a message when somebody already teaches it
  const findSubjectOwner = (cls: string, sub: string): { id: string; name: string } | null => {
    const wantCls = displayClass(cls);
    const wantSub = sub.trim().toLowerCase();
    const liveIds = new Set((users as any[]).filter((u: any) => u.role === 'teacher').map((u: any) => u.id));
    for (const [tid, list] of Object.entries(teachingAssignments)) {
      if (liveIds.size > 0 && !liveIds.has(tid)) continue;   // assignments of deleted teachers do not block
      if ((list || []).some(a => displayClass(a.cls) === wantCls && a.sub.trim().toLowerCase() === wantSub)) {
        const owner = (users as any[]).find((u: any) => u.id === tid);
        return { id: tid, name: owner?.name || tid };
      }
    }
    return null;
  };

  const addTeachingAssignment = (teacherId: string, cls: string, sub: string): boolean => {
    if (!cls || !sub) return false;
    const owner = findSubjectOwner(cls, sub);
    if (owner) {
      setAssignNotice(owner.id === teacherId
        ? `${sub} (${displayClass(cls)}) is already assigned to this teacher.`
        : `${sub} (${displayClass(cls)}) already has a teacher: ${owner.name}. Remove it from ${owner.name} first (click ✕) if you want to assign another teacher.`);
      return false;
    }
    setAssignNotice('');
    setTeachingAssignments(prev => {
      const existing = prev[teacherId] || [];
      if (existing.some(a => a.cls === cls && a.sub.trim().toLowerCase() === sub.trim().toLowerCase())) return prev;
      return { ...prev, [teacherId]: [...existing, { cls, sub }] };
    });
    return true;
  };

  const removeTeachingAssignment = (teacherId: string, cls: string, sub: string) => {
    setTeachingAssignments(prev => ({
      ...prev,
      [teacherId]: (prev[teacherId] || []).filter(a => !(a.cls === cls && a.sub === sub))
    }));
  };

  // Get classes this teacher teaches
  const getTeacherClasses = (teacherId: string): string[] => {
    return [...new Set((teachingAssignments[teacherId] || []).map(a => a.cls))];
  };

  // Get subjects this teacher teaches in a specific class
  const getTeacherSubjectsForClass = (teacherId: string, cls: string): string[] => {
    return subjectsForClass(teachingAssignments[teacherId] || [], cls).filter(s => !disabledSubjects.includes(s));
  };

  const assignClassTeacher = (className: string, teacherId: string) => {
    setClassTeachers(prev => ({ ...prev, [className]: teacherId }));
  };

  const refreshRoleAssignments = async () => {
    const roles = await cloud.getRoleAssignmentsFromCloud();
    if (!roles) return;
    setClassTeachers(prev => JSON.stringify(prev) === JSON.stringify(roles.classTeachers) ? prev : roles.classTeachers);
    setTeachingAssignments(prev => JSON.stringify(prev) === JSON.stringify(roles.teachingAssignments) ? prev : roles.teachingAssignments);
  };

  const [newStudentName, setNewStudentName] = useState('');
  const [newStudentGender, setNewStudentGender] = useState<'female' | 'male' | ''>('');
  const [studentRegistrationError, setStudentRegistrationError] = useState('');
  const [editingStudentId, setEditingStudentId] = useState('');
  const [openStudentIds, setOpenStudentIds] = useState<Record<string, boolean>>({});
  const [openBehaviorIds, setOpenBehaviorIds] = useState<Record<string, boolean>>({});
  const [studentSearch, setStudentSearch] = useState('');
  const [editStudentName, setEditStudentName] = useState('');
  const [editStudentGender, setEditStudentGender] = useState<'female' | 'male' | ''>('');
  const [editStudentSubjects, setEditStudentSubjects] = useState<string[]>([]);
  const [studentEditError, setStudentEditError] = useState('');
  const [studentEditSaving, setStudentEditSaving] = useState(false);
  const [selectedParentExam, setSelectedParentExam] = useState('');

  // Messaging system
  const [messages, setMessages] = useState<any[]>(() => {
    try { return JSON.parse(localStorage.getItem('sms_messages') || '[]'); } catch { return []; }
  });
  useEffect(() => { cloud.saveAppDataKeyLocally('sms_messages', JSON.stringify(messages)); }, [messages]);

  const [msgText, setMsgText] = useState('');
  const [msgSubject, setMsgSubject] = useState('');
  const [msgTarget, setMsgTarget] = useState('all'); // 'all', class name, or comma-separated classes

  const sendMessage = (senderName: string) => {
    if (!msgText.trim() || !msgSubject.trim()) { alert('Write subject and message'); return; }
    // Find target parent phones
    let targetPhones: string[] = [];
    if (msgTarget === 'all') {
      Object.values(students).forEach(list => list.forEach(s => { if (s.phone) targetPhones.push(s.phone); }));
    } else {
      const targetClasses = msgTarget.split(',').map(c => c.trim());
      targetClasses.forEach(cls => {
        // Check if it's a form level (e.g. "Form I") or specific stream (e.g. "Form IA")
        Object.entries(students).forEach(([className, list]) => {
          if (className === cls || className.startsWith(cls)) {
            list.forEach(s => { if (s.phone) targetPhones.push(s.phone); });
          }
        });
      });
    }
    targetPhones = [...new Set(targetPhones)];
    if (targetPhones.length === 0) { alert('No parents found for this selection'); return; }

    const msg = {
      id: 'msg-' + Date.now(),
      subject: msgSubject,
      text: msgText,
      sender: senderName,
      target: msgTarget,
      targetPhones,
      date: new Date().toISOString(),
      readBy: [] as string[]
    };
    setMessages(prev => [msg, ...prev]);
    setMsgText('');
    setMsgSubject('');
    alert(`Message sent to ${targetPhones.length} parent(s)!`);
  };
  const [editingTeacherId, setEditingTeacherId] = useState<string | null>(null);
  const [editUsername, setEditUsername] = useState<string>('');
  const [editGender, setEditGender] = useState<Gender | ''>('');
  const [editTitle, setEditTitle] = useState<string>('');
  const [editTitleEdited, setEditTitleEdited] = useState(false);
  const [editSubjects, setEditSubjects] = useState<string[]>([]);
  const [editTeacherName, setEditTeacherName] = useState<string>('');

  const startEditSubjects = (teacher: any) => {
    const meta = teacherMeta[teacher.id] || {};
    setEditingTeacherId(teacher.id);
    setEditSubjects(teacher.subjects || []);
    setEditTeacherName(teacher.name || '');
    setEditUsername(teacher.username || '');
    setEditGender(meta.gender || '');
    setEditTitle(meta.title || defaultTitle(teacher.name || '', meta.gender || ''));
    setEditTitleEdited(!!meta.title && meta.title !== defaultTitle(teacher.name || '', meta.gender || ''));
  };
  // full name or gender changed in the edit box: the system proposes the title again until the admin types one by hand
  const changeEditProfile = (patch: { name?: string; gender?: Gender | '' }) => {
    const name = patch.name !== undefined ? patch.name : editTeacherName;
    const gender = patch.gender !== undefined ? patch.gender : editGender;
    if (patch.name !== undefined) setEditTeacherName(patch.name);
    if (patch.gender !== undefined) setEditGender(patch.gender);
    if (!editTitleEdited) setEditTitle(defaultTitle(name, gender));
  };

  const toggleEditSubject = (sub: string) => {
    setEditSubjects(prev => prev.includes(sub) ? prev.filter(s => s !== sub) : [...prev, sub]);
  };

  const saveEditSubjects = async () => {
    if (!editingTeacherId) return;
    if (!editTeacherName.trim()) { alert('Teacher name required'); return; }
    const newUsername = editUsername.trim();
    if (!newUsername) { alert('Username required'); return; }
    if (users.some((u: any) => u.id !== editingTeacherId && String(u.username).toLowerCase() === newUsername.toLowerCase())) { alert('Username taken!'); return; }
    if (!editGender) { alert('Choose Male or Female so the system knows if the title is Mr. or Madame.'); return; }
    setLoading(true);
    // Update in cloud/localStorage: full name, username, subjects (title and gender are kept in their own synced key)
    const updatedUsers = users.map((u: any) => u.id === editingTeacherId ? { ...u, name: properName(editTeacherName), username: newUsername, subjects: editSubjects } : u);
    const finalTitle = editTitle.trim() || defaultTitle(editTeacherName, editGender);
    updateTeacherMeta({ ...teacherMeta, [editingTeacherId]: { gender: editGender, title: finalTitle } });
    // Save to cloud if available
    try {
      const teacher = updatedUsers.find((u: any) => u.id === editingTeacherId);
      if (teacher) await cloud.updateUser(editingTeacherId, teacher);
    } catch (e) { console.error('Edit subjects error:', e); }
    // Update localStorage
    localStorage.setItem('sms_users', JSON.stringify(updatedUsers));
    setUsers(updatedUsers);
    setEditingTeacherId(null);
    setEditSubjects([]);
    await loadData();
    setLoading(false);
    alert('Teacher updated!');
  };

  const persistStudents = (next: typeof students) => {
    if (cloud.isCloudMode()) {
      const value = JSON.stringify(next);
      cloud.markAppDataKeyDirty('sms_students', value);
      localStorage.setItem('sms_students_ts', String(Date.now()));
      setTimeout(() => {
        cloud.syncToCloud().catch(error => console.error('Student registration sync failed:', error));
      }, 400);
    }
    setStudents(next);
  };

  const removeStudent = (cls: string, student: { id?: string; name: string }) => {
    if (cloud.isCloudMode()) cloud.markStudentDeleted(cls, student);
    persistStudents({
      ...students,
      [cls]: (students[cls] || []).filter(s => student.id ? s.id !== student.id : s.name !== student.name)
    });
  };

  const hasStudentSubjectMarks = (cls: string, studentName: string, subject: string): boolean =>
    scores.some(score => score.class_name === cls && score.student_name === studentName && score.subject === subject);

  // Yearly promotion: only the student lists change. Exam results (scores) are never touched.
  const applyPromotion = async (plan: PromotionPlan): Promise<boolean> => {
    // 1. every existing exam keeps the class lists and the year it was written in
    const rosterSnapshot: Record<string, string[]> = {};
    const rosterFull: Record<string, any[]> = {};
    Object.entries(students).forEach(([cls, rows]) => { rosterSnapshot[cls] = rows.map(s => s.name); rosterFull[cls] = rows.map(s => ({ id: s.id, name: s.name, gender: s.gender, subjects: s.subjects })); });
    saveExams(exams.map((exam: any) => ({
      ...exam,
      rosterSnapshot: exam.rosterSnapshot || rosterSnapshot,
      rosterFull: exam.rosterFull || (exam.rosterSnapshot ? undefined : rosterFull),
      academicYear: exam.academicYear || new Date(exam.createdAt || Date.now()).getFullYear()
    })));
    // 2. old class records are removed so the cloud merge cannot bring them back
    if (cloud.isCloudMode()) plan.deleted.forEach(item => cloud.markStudentDeleted(item.cls, { id: item.id, name: item.name }));
    // 3. students move up; Form IV leave; new Form I are empty
    persistStudents(plan.next as typeof students);
    let savedToCloud = true;
    // 4. behaviour stays with the students that remain; leavers' behaviour is removed.
    // Fetch the newest cloud copy first, keep a safety copy, and merge it with what is on screen so nothing is lost.
    if (cloud.isCloudMode()) { try { await cloud.refreshAppDataKey('sms_behavior'); } catch (error) { console.error('Behavior refresh before promotion failed:', error); } }
    let storedBehavior: Record<string, Record<string, string>> = {};
    try { storedBehavior = JSON.parse(localStorage.getItem('sms_behavior') || '{}'); } catch { /* ignore */ }
    const mergedBehavior: Record<string, Record<string, string>> = { ...storedBehavior };
    Object.entries(behaviorData).forEach(([name, ratings]) => { mergedBehavior[name] = { ...(mergedBehavior[name] || {}), ...ratings }; });
    try { localStorage.setItem('sms_behavior_before_promotion', JSON.stringify({ savedAt: new Date().toISOString(), data: mergedBehavior })); } catch { /* ignore */ }
    const keep = remainingNames(plan.next);
    const leavers = new Set(plan.graduates.flatMap(g => g.students.map(s => s.name)).filter(name => !keep.has(name)));
    setBehaviorData(Object.fromEntries(Object.entries(mergedBehavior).filter(([name]) => !leavers.has(name))));
    // 5. registered counts follow their class
    void cloud.getRegisteredStudents().then(registered => {
      const nextRegistered: Record<string, { regB: number; regG: number }> = {};
      Object.entries(registered || {}).forEach(([cls, counts]) => {
        const target = plan.registeredTo[cls];
        if (target) nextRegistered[target] = counts as { regB: number; regG: number };
      });
      Object.keys(plan.next).forEach(cls => {
        if (!nextRegistered[cls] && !(cls in plan.registeredTo && plan.registeredTo[cls] === cls)) nextRegistered[cls] = { regB: 0, regG: 0 };
      });
      return cloud.saveRegisteredStudents(nextRegistered);
    }).catch(error => console.error('Registered counts update failed:', error));
    // 6. make sure the new class lists reached the cloud so class teachers on other devices see them
    if (cloud.isCloudMode()) {
      try {
        await cloud.syncToCloud();
        savedToCloud = !localStorage.getItem('sms_students_cloud_pending');
      } catch (error) {
        console.error('Promotion cloud sync failed:', error);
        savedToCloud = false;
      }
    }
    return savedToCloud;
  };

  const toggleStudentSubject = (cls: string, student: typeof students[string][number], subject: string) => {
    if (student.subjects.includes(subject) && hasStudentSubjectMarks(cls, student.name, subject)) {
      alert(`This student already has results in ${subject}. Results are kept. Ask the admin to remove those results first if you really want to remove the subject.`);
      return;
    }
    persistStudents({
      ...students,
      [cls]: (students[cls] || []).map(s => s.id === student.id ? {
        ...s,
        subjects: s.subjects.includes(subject) ? s.subjects.filter(sub => sub !== subject) : [...s.subjects, subject],
        updatedAt: new Date().toISOString()
      } : s)
    });
  };

  const beginStudentEdit = (student: typeof students[string][number]) => {
    setEditingStudentId(student.id);
    setEditStudentName(student.name);
    setEditStudentGender(student.gender || '');
    setEditStudentSubjects([...student.subjects]);
    setStudentEditError('');
  };

  const saveStudentEdit = async (className: string, student: typeof students[string][number]) => {
    const name = editStudentName.trim().replace(/\s+/g, ' ');
    if (!name) { setStudentEditError('Enter the student’s name.'); return; }
    if (!editStudentGender) { setStudentEditError('Select Female or Male.'); return; }
    const sameNameStudents = (students[className] || []).filter(item =>
      normalizeStudentName(item.name) === normalizeStudentName(student.name)
    );
    if (name !== student.name && sameNameStudents.length > 1) {
      setStudentEditError('This student shares a name with another student in this class. Ask the administrator to resolve the duplicate before renaming.');
      return;
    }
    if ((students[className] || []).some(item =>
      item.id !== student.id && normalizeStudentName(item.name) === normalizeStudentName(name)
    )) {
      setStudentEditError('A student with this name is already registered in this class.');
      return;
    }

    const removedSubjects = student.subjects.filter(subject => !editStudentSubjects.includes(subject));
    const subjectWithMarks = removedSubjects.find(subject => hasStudentSubjectMarks(className, student.name, subject));
    if (subjectWithMarks) {
      setStudentEditError(`This student already has results in ${subjectWithMarks}. Results are kept. Ask the admin to remove those results first if you really want to remove the subject.`);
      return;
    }

    setStudentEditSaving(true);
    setStudentEditError('');
    const nextStudents = {
      ...students,
      [className]: (students[className] || []).map(item => item.id === student.id
        ? {
            ...item,
            id: student.id,
            name,
            gender: editStudentGender,
            subjects: [...editStudentSubjects],
            updatedAt: new Date().toISOString(),
            previousNames: name !== student.name
              ? [...new Set([...(student.previousNames || []), student.name])]
              : student.previousNames
          }
        : item)
    };
    try {
      if (name !== student.name) {
        await cloud.renameStudent(className, student.name, name, JSON.stringify(nextStudents));
        setScores(JSON.parse(localStorage.getItem('sms_scores') || '[]'));
        setBehaviorData(JSON.parse(localStorage.getItem('sms_behavior') || '{}'));
      } else {
        persistStudents(nextStudents);
      }
      setStudents(JSON.parse(localStorage.getItem('sms_students') || JSON.stringify(nextStudents)));
      setEditingStudentId('');
    } catch (error: any) {
      try {
        setStudents(JSON.parse(localStorage.getItem('sms_students') || JSON.stringify(students)));
        setScores(JSON.parse(localStorage.getItem('sms_scores') || '[]'));
        setBehaviorData(JSON.parse(localStorage.getItem('sms_behavior') || '{}'));
      } catch {}
      console.error('Student edit failed:', error);
      const failureMessage = error?.renameStage === 'scores'
        ? 'The score update failed, so this rename was not applied. It will retry automatically.'
        : error?.renameStage === 'students'
          ? 'Scores were updated, but the student record is not saved yet. The rename is pending and will retry automatically.'
          : 'The student and scores were saved, but behavior data is still syncing and will retry automatically.';
      setStudentEditError(`${failureMessage} ${error?.message || error}`);
    } finally {
      setStudentEditSaving(false);
    }
  };

  // Helper: get student names taking a specific subject in a class (sorted A-Z)
  const getStudentsForSubject = (cls: string, subject: string): string[] => {
    return (students[cls] || []).filter(s => s.subjects.includes(subject)).map(s => s.name).sort((a, b) => a.localeCompare(b));
  };

  // Helper: get all student names in a class (sorted A-Z)
  // After a yearly promotion every older exam keeps the class list it had, so its results stay as they were.
  // The students an exam belongs to. After a yearly promotion the current class list holds different students,
  // so older exams use the saved class list, or (for exams saved before promotion was added) the students who have marks.
  type RosterStudent = { id: string; name: string; subjects: string[]; phone?: string; gender?: 'female' | 'male'; updatedAt?: string; previousNames?: string[] };
  const examRoster = (cls: string, exam: any): RosterStudent[] => {
    const current: RosterStudent[] = students[cls] || [];
    if (!exam) return current;
    const full = exam.rosterFull?.[cls];
    const snapshotNames: string[] | null = Array.isArray(exam.rosterSnapshot?.[cls]) ? exam.rosterSnapshot[cls] : null;
    const rows = scores.filter((sc: any) => sc.exam_id === exam.id && sc.class_name === cls);
    const subjectsOf = (name: string) => [...new Set(rows.filter((sc: any) => sc.student_name === name).map((sc: any) => String(sc.subject)))];
    const genderOf = (name: string) => {
      for (const list of Object.values(students)) { const f = (list as RosterStudent[]).find(x => x.name === name); if (f?.gender) return f.gender; }
      return undefined;
    };
    const stub = (name: string, fallback?: RosterStudent): RosterStudent => ({
      id: fallback?.id || `old-${exam.id}-${name}`, name,
      gender: fallback?.gender || genderOf(name),
      subjects: [...new Set([...(fallback?.subjects || []), ...subjectsOf(name)])]
    });
    if (Array.isArray(full)) return (full as RosterStudent[]).map(st => ({ ...st, subjects: [...new Set([...(st.subjects || []), ...subjectsOf(st.name)])] }));
    const scoredNames = [...new Set(rows.map((sc: any) => String(sc.student_name)))];
    if (snapshotNames) return snapshotNames.map(n => stub(n));
    const currentNames = new Set(current.map(x => x.name));
    const promotedAway = scoredNames.length > 0 && !scoredNames.some(n => currentNames.has(n));
    if (promotedAway) return scoredNames.map(n => stub(n));
    return [...current, ...scoredNames.filter(n => !currentNames.has(n)).map(n => stub(n))];
  };
  const getStudentNames = (cls: string, examId?: string): string[] => {
    const exam = examId ? exams.find((e: any) => e.id === examId) : null;
    return examRoster(cls, exam).map(x => x.name).sort((a, b) => a.localeCompare(b));
  };

  // ==================== EXAM SYSTEM ====================
  // Exam: { id, name, term, deadline, extensions: { teacherId: newDeadline }, createdAt }
  const [exams, setExams] = useState<any[]>(() => {
    try { return JSON.parse(localStorage.getItem('sms_exams') || '[]'); } catch { return []; }
  });
  useEffect(() => {
    localStorage.setItem('sms_exams', JSON.stringify(exams));
  }, [exams]);

  const saveExams = (updatedExams: any[]) => {
    const value = JSON.stringify(updatedExams);
    localStorage.setItem('sms_exams', value);
    setExams(updatedExams);
    if (cloud.isCloudMode()) {
      void cloud.syncAppDataKeyToCloud('sms_exams', value).catch(error => console.error('Exam sync failed:', error));
    }
  };

  const [newExam, setNewExam] = useState({ name: '', term: 'Term I', deadline: '', academicYear: String(new Date().getFullYear()) });
  // Exam labels: results show "Name Term Year"; report cards show "Name Muhula wa ..." in Swahili
  const examYearOf = (ex: any): string => String(ex?.academicYear || ex?.academic_year || new Date(ex?.createdAt || Date.now()).getFullYear());
  const termSwahili = (term: string): string => {
    const t = String(term || '').trim().toLowerCase().replace(/\s+/g, ' ');
    if (t === 'term i' || t === 'term 1') return 'Muhula wa Kwanza';
    if (t === 'term ii' || t === 'term 2') return 'Muhula wa Pili';
    return term;
  };
  const examLabel = (ex: any): string => `${ex?.name || ''} ${ex?.term || ''} ${examYearOf(ex)}`.replace(/\s+/g, ' ').trim();
  const examCardTitle = (ex: any): string => `${ex?.name || ''} - ${termSwahili(ex?.term)} ${examYearOf(ex)}`.trim();
  // Release status is per term AND year for exams created with a year; older exams keep the plain term key.
  const releaseKeyOf = (ex: any): string => ex?.perYear ? `${ex.term} ${examYearOf(ex)}` : ex?.term;
  const isReleasedEx = (ex: any): boolean => !!ex && released.includes(releaseKeyOf(ex));
  const [openExamIds, setOpenExamIds] = useState<Record<string, boolean>>({});

  const createExam = () => {
    if (!newExam.name || !newExam.deadline) return;
    const newEx = {
      id: 'ex-' + Date.now(),
      name: newExam.name,
      term: newExam.term,
      academicYear: newExam.academicYear || String(new Date().getFullYear()),
      perYear: true,
      deadline: newExam.deadline,
      extensions: {},
      createdAt: new Date().toISOString()
    };
    saveExams([...exams, newEx]);
    setNewExam({ name: '', term: 'Term I', deadline: '', academicYear: newExam.academicYear });
    alert('Exam created!');
  };

  const deleteExam = (id: string) => {
    saveExams(exams.filter(e => e.id !== id));
  };

  const extendDeadline = (examId: string, teacherId: string, newDeadline: string) => {
    saveExams(exams.map(e => e.id === examId ? { ...e, extensions: { ...e.extensions, [teacherId]: newDeadline } } : e));
    alert('Deadline extended!');
  };

  const parseExamDeadline = (deadline: string): Date => {
    if (/^\d{4}-\d{2}-\d{2}$/.test(deadline)) {
      return new Date(`${deadline}T23:59:59.999+03:00`);
    }
    if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?$/.test(deadline)) {
      return new Date(`${deadline}+03:00`);
    }
    return new Date(deadline);
  };

  const formatExamDeadline = (deadline: string): string =>
    parseExamDeadline(deadline).toLocaleString('sw-TZ', { timeZone: 'Africa/Dar_es_Salaam' });

  // Get teacher's deadline for an exam (personal extension or global)
  const getTeacherDeadline = (exam: any, teacherId: string): string => {
    return exam.extensions?.[teacherId] || exam.deadline;
  };

  // Check if exam is still open for a teacher
  const isExamOpen = (exam: any, teacherId: string): boolean => {
    const deadline = getTeacherDeadline(exam, teacherId);
    return parseExamDeadline(deadline) > new Date();
  };

  const teacherHasExamAssignment = (_exam: any, teacherId: string): boolean => {
    return (teachingAssignments[teacherId] || []).length > 0;
  };

  const activeTeacherExams = exams.filter(ex => teacherHasExamAssignment(ex, user?.id));
  const noActiveExamMessage = (): string => {
    if (exams.length === 0) return 'Hakuna mtihani.';
    const assignedExams = exams.filter(ex => teacherHasExamAssignment(ex, user?.id));
    if (assignedExams.length === 0) return 'Huna somo/darasa ulilopangiwa.';
    return `Mtihani umeisha (deadline ${assignedExams.map(ex => `${ex.name}: ${formatExamDeadline(getTeacherDeadline(ex, user?.id))}`).join('; ')}).`;
  };

  // Get remaining time string
  const getTimeRemaining = (deadline: string): string => {
    const diff = parseExamDeadline(deadline).getTime() - Date.now();
    if (diff <= 0) return 'Expired';
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    const mins = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    if (days > 0) return `${days} day${days > 1 ? 's' : ''} ${hours}h remaining`;
    if (hours > 0) return `${hours}h ${mins}m remaining`;
    return `${mins}m remaining`;
  };

  // Timer update + cloud sync + POLL for exams/scores — so device nyingine inaona mara moja
  const [, setTick] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => setTick(t => t + 1), 60000);
    const poll = async (forceMetadata = false) => {
      if (user && cloud.isCloudMode() && !document.hidden) {
        if (user.role === 'teacher' && activeMenuRef.current === 'exams') return;
        try {
          await cloud.syncFromCloud(forceMetadata);
        } catch (syncError) {
          console.error('Cloud sync failed; pending local changes will retry:', syncError);
        }
        try {
          const freshExams = JSON.parse(localStorage.getItem('sms_exams') || '[]');
          setExams(prev => {
            if (Array.isArray(freshExams) && freshExams.length === 0 && Array.isArray(prev) && prev.length > 0) return prev;
            return JSON.stringify(prev) !== JSON.stringify(freshExams) ? freshExams : prev;
          });
        } catch {}
        try {
          const freshCT = JSON.parse(localStorage.getItem('sms_class_teachers') || '{}');
          setClassTeachers((prev: any) => JSON.stringify(prev) !== JSON.stringify(freshCT) ? freshCT : prev);
        } catch {}
        try {
          const freshST = normalizeStudentRoster(JSON.parse(localStorage.getItem('sms_students') || '{}'), ALL_SUBJECTS);
          setStudents((prev: any) => JSON.stringify(prev) !== JSON.stringify(freshST) ? freshST : prev);
        } catch {}
        try {
          const freshTA = JSON.parse(localStorage.getItem('sms_teaching_assignments') || '{}');
          setTeachingAssignments((prev: any) => JSON.stringify(prev) !== JSON.stringify(freshTA) ? freshTA : prev);
        } catch {}
        try {
          const freshSubmissions = JSON.parse(localStorage.getItem('sms_exam_submissions') || '[]');
          if (Array.isArray(freshSubmissions)) {
            setExamSubmissions(prev => JSON.stringify(prev) !== JSON.stringify(freshSubmissions) ? freshSubmissions : prev);
          }
        } catch {}
        try {
          const freshSubjects = JSON.parse(localStorage.getItem('sms_school_subjects') || '[]');
          if (freshSubjects.length) setSchoolSubjects(prev => JSON.stringify(prev) !== JSON.stringify(freshSubjects) ? freshSubjects : prev);
        } catch {}
        try {
          const freshDisabled = readStoredDisabledSubjects();
          if (freshDisabled) setDisabledSubjects(prev => JSON.stringify(prev) !== JSON.stringify(freshDisabled) ? freshDisabled : prev);
        } catch {}
        try {
          const freshCodes = JSON.parse(localStorage.getItem('sms_subject_codes') || '{}');
          if (freshCodes && Object.keys(freshCodes).length) setSchoolSubjectCodes(prev => JSON.stringify(prev) !== JSON.stringify(freshCodes) ? freshCodes : prev);
        } catch {}
        try {
          const freshClasses = JSON.parse(localStorage.getItem('sms_school_classes') || '[]');
          const ts = localStorage.getItem('sms_school_classes_ts');
          const isRecent = ts && (Date.now() - parseInt(ts, 10) < 15000);
          if (isRecent) {
            // admin just edited (add/delete), don't overwrite — let syncToCloud push local
          } else if (Array.isArray(freshClasses) && freshClasses.length) {
            setSchoolClasses((prev: any) => { const fixed = withBaseForms(Array.isArray(freshClasses) ? freshClasses : []); return JSON.stringify(prev) !== JSON.stringify(fixed) ? fixed : prev; });
          } else if (Array.isArray(freshClasses) && freshClasses.length === 0) {
            setSchoolClasses([]);
          }
        } catch {}
        await loadData();
      }
    };
    const stopPolling = user ? cloud.startVisiblePolling(() => poll(), 60000, () => poll(true)) : () => {};
    const onOnline = () => { void poll(true); };
    window.addEventListener('online', onOnline);
    if (user) void poll(true);
    return () => { clearInterval(timer); stopPolling(); window.removeEventListener('online', onOnline); };
  }, [user?.id]);

  // Scores are the only cross-device data that must appear promptly for admins.
  useEffect(() => {
    if (!cloud.isCloudMode() || (user?.role !== 'admin' && user?.role !== 'teacher')) return;
    let active = true;
    const refreshScores = async () => {
      if (!document.hidden && user?.role === 'admin') {
        const freshScores = await cloud.getScores().catch(() => null);
        if (active && Array.isArray(freshScores)) setScores(freshScores);
      }
    };
    const refreshExams = async () => {
      if (document.hidden) return;
      await cloud.refreshAppDataKey('sms_exams', true);
      if (!active) return;
      try {
        const freshExams = JSON.parse(localStorage.getItem('sms_exams') || '[]');
        setExams(prev => JSON.stringify(prev) !== JSON.stringify(freshExams) ? freshExams : prev);
      } catch {}
    };
    refreshScores();
    const stopScorePolling = cloud.startVisiblePolling(refreshScores, 30000, refreshScores);
    const unsubscribeScores = user?.role === 'admin' ? cloud.subscribeToScoreChanges(refreshScores) : () => {};
    const unsubscribeExams = cloud.subscribeToAppDataChanges('sms_exams', refreshExams);
    return () => { active = false; stopScorePolling(); unsubscribeScores(); unsubscribeExams(); };
  }, [user?.role]);

  // Score entry state for exam mode
  const [selectedExam, setSelectedExam] = useState<any>(null);
  const [examScoreClass, setExamScoreClass] = useState('');
  const [examScoreSubject, setExamScoreSubject] = useState('');
  const [examScores, setExamScores] = useState<Record<string, string>>({});
  const [examPracticalScores, setExamPracticalScores] = useState<Record<string, { theory: string; practical: string }>>({});
  const [examPracticalModeChoice, setExamPracticalModeChoice] = useState<boolean | null>(null);

  const hasUnsavedExamMarkChanges = () => {
    return hasUnsavedExamScoreChanges(
      scores,
      selectedExam?.id,
      examScoreClass,
      examScoreSubject,
      examScores,
      examPracticalScores
    );
  };

  const confirmExamEntrySwitch = () =>
    !hasUnsavedExamMarkChanges() ||
    window.confirm('You have unsaved marks. Discard them and switch?');

  const resetExamMarkEntry = () => {
    setExamScores({});
    setExamPracticalScores({});
    setExamPracticalModeChoice(null);
  };

  useEffect(() => {
    const assignments = getTeacherSubjectsForClass(user?.id, examScoreClass);
    if (assignments.length === 1 && examScoreSubject !== assignments[0]) {
      setExamScoreSubject(assignments[0]);
    } else if (assignments.length !== 1 && examScoreSubject && !assignments.includes(examScoreSubject)) {
      setExamScoreSubject('');
    }
  }, [examScoreClass, examScoreSubject, user?.id, teachingAssignments]);

  // Admin result viewing
  const [viewExamId, setViewExamId] = useState('');
  const [viewClass, setViewClass] = useState('');

  // Archive filters
  const currentYear = new Date().getFullYear();
  const [filterYear, setFilterYear] = useState(String(currentYear));
  const [filterMonth, setFilterMonth] = useState('');
  const availableYears: string[] = [String(currentYear)];
  try {
    duties.forEach((d: any) => { const y = d.date?.substring(0, 4); if (y && !availableYears.includes(y)) availableYears.push(y); });
  } catch {}
  availableYears.sort().reverse();

  // Print orientation selected per-click via buttons

  const recordSubmittedSubject = async (examId: string, className: string, subject: string) => {
    let current: ExamSubjectSubmission[] = [];
    try {
      const saved = JSON.parse(localStorage.getItem('sms_exam_submissions') || '[]');
      if (Array.isArray(saved)) current = saved;
    } catch {}
    const updated = upsertClassSubjectSubmission(current, {
      exam_id: examId,
      class_name: className,
      subject,
      teacher_id: user?.id,
      submitted_at: new Date().toISOString()
    });
    const value = JSON.stringify(updated);
    localStorage.setItem('sms_exam_submissions', value);
    setExamSubmissions(updated);
    await cloud.syncAppDataKeyToCloud('sms_exam_submissions', value);
  };

  const saveExamScores = async () => {
    if (!selectedExam || !examScoreClass || !examScoreSubject) return;
    const assigned = (teachingAssignments[user?.id] || []).some(a => a.cls === examScoreClass && a.sub === examScoreSubject);
    if (!assigned || !isExamOpen(selectedExam, user?.id)) {
      alert('This class/subject is not assigned to you or the deadline has passed.');
      setSelectedExam(null);
      return;
    }
    const practicalModeEligible = [3, 4].includes(classLevel(examScoreClass) || 0) && isPracticalSubject(examScoreSubject);
    const selectedScores = scores.filter((savedScore: any) =>
      savedScore.exam_id === selectedExam.id &&
      savedScore.class_name === examScoreClass &&
      savedScore.subject === examScoreSubject
    );
    const savedMode = practicalModeFromScores(selectedScores);
    const practicalMode = practicalModeEligible && (savedMode ?? examPracticalModeChoice) === true;
    if (practicalModeEligible && (savedMode ?? examPracticalModeChoice) === null) {
      alert('Choose whether this subject has a practical for this exam before saving.');
      return;
    }
    const studentList = getStudentsForSubject(examScoreClass, examScoreSubject);
    if (practicalMode) {
      const prepared = studentList.flatMap(student => {
        const values = examPracticalScores[student] || { theory: '', practical: '' };
        if (values.theory === '' && values.practical === '') return [];
        if (values.theory === '' || values.practical === '') return [];
        const theory = Number(values.theory);
        const practical = Number(values.practical);
        if (!Number.isFinite(theory) || theory < 0 || theory > THEORY_MAX) {
          return [{ student, error: `Enter Theory between 0 and ${THEORY_MAX} for ${student}.` }];
        }
        if (!Number.isFinite(practical) || practical < 0 || practical > PRACTICAL_MAX) {
          return [{ student, error: `Enter Practical between 0 and ${PRACTICAL_MAX} for ${student}.` }];
        }
        return [{ student, theory, practical }];
      });
      const invalid = prepared.find((item: any) => item.error);
      if (invalid) {
        alert(invalid.error);
        return;
      }
      setLoading(true);
      let saved = 0;
      let failed = 0;
      let lastError = '';
      const savedNames = new Set<string>();
      for (const item of prepared as { student: string; theory: number; practical: number }[]) {
        const existing = selectedScores.find((savedScore: any) => savedScore.student_name === item.student);
        try {
          await cloud.addScore({
            id: existing?.id || `sc-${selectedExam.id}-${user?.id}-${examScoreClass}-${examScoreSubject}-${item.student}`.replace(/[^a-zA-Z0-9_-]/g, '_'),
            teacher_name: user?.name,
            student_name: item.student,
            subject: examScoreSubject,
            class_name: examScoreClass,
            score: practicalFinalPercentage(item.theory, item.practical),
            max_score: 100,
            theory_score: item.theory,
            practical_score: item.practical,
            term: selectedExam.term,
            exam_name: selectedExam.name,
            exam_id: selectedExam.id,
            teacher_id: user?.id
          });
          saved++;
          savedNames.add(item.student);
        } catch (error: any) {
          failed++;
          lastError = error?.message || String(error);
          console.error('addScore failed for', item.student, error);
        }
      }
      await loadData();
      setLoading(false);
      setExamScores({});
      setExamPracticalScores(previous => {
        const remaining = { ...previous };
        for (const student of savedNames) delete remaining[student];
        return remaining;
      });
      let submissionError = '';
      if (failed === 0 && saved > 0) {
        try { await recordSubmittedSubject(selectedExam.id, examScoreClass, examScoreSubject); }
        catch (error: any) {
          submissionError = error?.message || String(error);
          console.error('Practical subject submission sync failed:', error);
        }
      }
      if (failed === 0 && !submissionError) alert(`✅ Practical scores saved! (${saved} students) — sent to admin`);
      else if (failed === 0) alert(`⚠️ Scores saved, but the subject submission is not synced yet. It will retry automatically.\n${submissionError}`);
      else alert(`⚠️ Saved ${saved}, failed ${failed} — ${lastError}\nCheck the scores table migration and Supabase configuration.`);
      return;
    }
    const invalidStudent = studentList.find(student => {
      const rawScore = examScores[student];
      if (rawScore === '' || rawScore == null) return false;
      const existing = scores.find((savedScore: any) => savedScore.exam_id === selectedExam.id && savedScore.student_name === student && savedScore.class_name === examScoreClass && savedScore.subject === examScoreSubject);
      const maxScore = Number(existing?.max_score) || 100;
      const score = Number(rawScore);
      return !Number.isFinite(score) || score < 0 || score > maxScore;
    });
    if (invalidStudent) {
      alert(`Enter a mark between 0 and the maximum score for ${invalidStudent}.`);
      return;
    }
    setLoading(true);
    let saved = 0;
    let failed = 0;
    let lastError = '';
    // use stable timestamp base to avoid duplicate ids in fast loop
    const base = Date.now();
    for (let i = 0; i < studentList.length; i++) {
      const student = studentList[i];
      const score = examScores[student];
      if (score !== '' && score != null && Number(score) >= 0) {
        try {
          const existing = scores.find((savedScore: any) => savedScore.exam_id === selectedExam.id && savedScore.student_name === student && savedScore.class_name === examScoreClass && savedScore.subject === examScoreSubject);
          await cloud.addScore({
            id: existing?.id || `sc-${selectedExam.id}-${user?.id}-${examScoreClass}-${examScoreSubject}-${student}`.replace(/[^a-zA-Z0-9_-]/g, '_'),
            teacher_name: user?.name,
            student_name: student,
            subject: examScoreSubject,
            class_name: examScoreClass,
            score: Number(score),
            max_score: Number(existing?.max_score) || 100,
            term: selectedExam.term,
            exam_name: selectedExam.name,
            exam_id: selectedExam.id,
            teacher_id: user?.id
          });
          saved++;
        } catch (e: any) {
          failed++;
          lastError = e?.message || String(e);
          console.error('addScore failed for', student, e);
        }
      }
    }
    await loadData();
    setLoading(false);
    setExamScores({});
    let submissionError = '';
    if (failed === 0 && saved > 0) {
      try { await recordSubmittedSubject(selectedExam.id, examScoreClass, examScoreSubject); }
      catch (error: any) {
        submissionError = error?.message || String(error);
        console.error('Subject submission sync failed:', error);
      }
    }
    if (failed === 0 && !submissionError) alert('✅ Scores saved! (' + saved + ' students) — sent to admin');
    else if (failed === 0) alert(`⚠️ Scores saved, but the subject submission is not synced yet. It will retry automatically.\n${submissionError}`);
    else alert('⚠️ Saved ' + saved + ', failed ' + failed + ' — ' + lastError + '\nCheck: Supabase Table Editor → scores → does exam_id column exist? And Netlify env vars VITE_SUPABASE_URL/KEY correct?');
  };

  const printScoreSheets = (sheets: ScoreSheetData[]) => {
    if (sheets.length === 0) return;
    const popup = window.open('', '_blank');
    if (!popup) {
      alert(`Allow pop-ups to print ${sheets.length === 1 ? 'the Score Sheet' : 'Score Sheets'}.`);
      return;
    }

    popup.document.open();
    popup.document.write(createScoreSheetsHtml(sheets));
    popup.document.close();
    popup.setTimeout(() => {
      popup.focus();
      popup.print();
    }, 350);
  };

  const printScoreSheet = () => {
    if (!selectedExam || !examScoreClass || !examScoreSubject) return;
    const roster = sortStudentsForMarkEntry(examRoster(examScoreClass, selectedExam)
      .filter(student => student.subjects.includes(examScoreSubject)));
    const savedRows = scores.filter((score: any) =>
      score.exam_id === selectedExam.id &&
      score.class_name === examScoreClass &&
      score.subject === examScoreSubject
    );
    const savedPracticalMode = practicalModeFromScores(savedRows);
    const practicalMode = [3, 4].includes(classLevel(examScoreClass) || 0) &&
      isPracticalSubject(examScoreSubject) &&
      (savedPracticalMode ?? examPracticalModeChoice) === true;
    printScoreSheets([buildScoreSheetData({
      schoolName: schoolNameSetting,
      councilName: districtName,
      schoolLogo,
      districtLogo,
      className: examScoreClass,
      subject: examScoreSubject,
      examName: selectedExam.name || 'Exam',
      term: selectedExam.term || '',
      academicYear: String(selectedExam.academicYear || selectedExam.academic_year || new Date().getFullYear()),
      teacherName: user?.name || '',
      printedAt: new Date().toLocaleDateString(),
      practicalMode,
    }, roster, savedRows)]);
  };

  const buildAdminScoreSheet = (className: string, subject: string, exam: any): ScoreSheetData => {
    const savedRows = scores.filter((score: any) =>
      score.exam_id === exam.id &&
      score.class_name === className &&
      score.subject === subject
    );
    const teacherName = assignedSubjectTeacherName(className, subject, teachingAssignments, users, savedRows);
    const practicalMode = [3, 4].includes(classLevel(className) || 0) &&
      isPracticalSubject(subject) &&
      practicalModeFromScores(savedRows) === true;
    const roster = sortStudentsForMarkEntry(examRoster(className, exam)
      .filter(student => student.subjects.includes(subject)));

    return buildScoreSheetData({
      schoolName: schoolNameSetting,
      councilName: districtName,
      schoolLogo,
      districtLogo,
      className,
      subject,
      examName: exam.name || 'Exam',
      term: exam.term || '',
      academicYear: String(exam.academicYear || exam.academic_year || new Date().getFullYear()),
      teacherName,
      printedAt: new Date().toLocaleDateString(),
      practicalMode
    }, roster, savedRows);
  };

  const [schoolSubjects, setSchoolSubjects] = useState<string[]>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('sms_school_subjects') || '[]');
      return saved.length > 0 ? saved : [...DEFAULT_SCHOOL_SUBJECTS];
    } catch { return [...DEFAULT_SCHOOL_SUBJECTS]; }
  });
  // ✅ Subject codes: admin must provide code (e.g., MATH) - stored in sms_subject_codes
  const [schoolSubjectCodes, setSchoolSubjectCodes] = useState<Record<string,string>>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('sms_subject_codes') || '{}');
      if (Object.keys(saved).length > 0) {
        // Historia ya Tanzania na Maadili must not share History's code (HIST) -> HTM. Only the display code changes; data is keyed by subject name.
        const htm = 'historia ya tanzania na maadili';
        if (saved[htm] && saved[htm] === saved['History']) return { ...saved, [htm]: 'HTM' };
        return saved;
      }
      // defaults from name -> code
      const def: Record<string,string> = {};
      DEFAULT_SCHOOL_SUBJECTS.forEach(n=>{
        let c = n.substring(0,4).toUpperCase().replace(' ','');
        if (n==='Business studies') c='BS';
        if (n==='Computer Science') c='COMP';
        if (n==='historia ya tanzania na maadili') c='HTM';
        def[n]=c;
      });
      return def;
    } catch { return {}; }
  });
  useEffect(() => { 
    const value = JSON.stringify(schoolSubjects);
    const previous = localStorage.getItem('sms_school_subjects');
    localStorage.setItem('sms_school_subjects', value);
    if (cloud.isCloudMode() && previous !== null && previous !== value) {
      cloud.markAppDataKeyDirty('sms_school_subjects', value);
      const t = setTimeout(() => { cloud.syncToCloud().catch(error => console.error('School subject sync failed:', error)); }, 400);
      return () => clearTimeout(t);
    }
  }, [schoolSubjects]);
  useEffect(() => {
    const value = JSON.stringify(schoolSubjectCodes);
    const previous = localStorage.getItem('sms_subject_codes');
    localStorage.setItem('sms_subject_codes', value);
    // sync to timetable shared
    try {
      const mapped = schoolSubjects.map(name => ({ name, code: schoolSubjectCodes[name] || name.substring(0,4).toUpperCase().replace(' ','') }));
      localStorage.setItem('tt_shared_subjects_codes', JSON.stringify(mapped));
    } catch {}
    // Admin is the source of the codes: push whenever the cloud copy differs from what this device shows.
    if (cloud.isCloudMode() && user?.role === 'admin' && localStorage.getItem('sms_subject_codes_cloud_confirmed_value') !== value) {
      cloud.markAppDataKeyDirty('sms_subject_codes', value);
      const t = setTimeout(() => { cloud.syncToCloud().catch(error => console.error('Subject codes sync failed:', error)); }, 400);
      return () => clearTimeout(t);
    }
  }, [schoolSubjectCodes, schoolSubjects, user]);

  // Admin: change a subject's code. Only the display code changes — scores, assignments and students are keyed by subject NAME.
  const editSubjectCode = (name: string) => {
    const current = schoolSubjectCodes[name] || name.substring(0,4).toUpperCase().replace(' ','');
    const input = window.prompt(`New code for "${name}" (2-6 letters/numbers). Only the code changes; no data is affected.`, current);
    if (input === null) return;
    const code = input.trim().toUpperCase().replace(/\s+/g, '');
    if (code === current) return;
    if (!/^[A-Z0-9]{2,6}$/.test(code)) { alert('Code must be 2-6 letters/numbers (e.g., MATH, HTM)'); return; }
    const clash = [...new Set([...DEFAULT_SCHOOL_SUBJECTS, ...schoolSubjects])].find(s => s !== name && (schoolSubjectCodes[s] || s.substring(0,4).toUpperCase().replace(' ','')).toUpperCase() === code);
    if (clash) { alert(`Code ${code} is already used by "${clash}".`); return; }
    setSchoolSubjectCodes(prev => ({ ...prev, [name]: code }));
  };
  const getSubjectCode = (name: string) => schoolSubjectCodes[name] || name.substring(0,4).toUpperCase().replace(' ','');
  const ALL_SUBJECTS = schoolSubjects;

  // ---- Default subject enable/disable (tick) ----
  const [disabledSubjects, setDisabledSubjects] = useState<string[]>(() => {
    const stored = readStoredDisabledSubjects();
    if (stored) return stored;
    // First run: every default subject is enabled.
    return [];
  });
  const disabledBootstrapped = useRef(false);
  const isSubjectDisabled = (name: string) => disabledSubjects.includes(name);
  const customSubjects = schoolSubjects.filter(s => !DEFAULT_SCHOOL_SUBJECTS.includes(s));

  // Admin: pick up the value already in the cloud (if any), otherwise save the first-run value.
  useEffect(() => {
    if (user?.role !== 'admin' || disabledBootstrapped.current) return;
    disabledBootstrapped.current = true;
    (async () => {
      try {
        if (localStorage.getItem(DISABLED_SUBJECTS_KEY) === null && cloud.isCloudMode()) {
          await cloud.refreshAppDataKey(DISABLED_SUBJECTS_KEY, true);
        }
      } catch {}
      const stored = readStoredDisabledSubjects();
      if (stored) {
        setDisabledSubjects(prev => JSON.stringify(prev) !== JSON.stringify(stored) ? stored : prev);
      } else {
        const value = JSON.stringify({ disabled: disabledSubjects });
        localStorage.setItem(DISABLED_SUBJECTS_KEY, value);
        if (cloud.isCloudMode()) {
          cloud.markAppDataKeyDirty(DISABLED_SUBJECTS_KEY, value);
          cloud.syncToCloud().catch(error => console.error('Disabled subjects sync failed:', error));
        }
      }
    })();
  }, [user]);

  // Admin: save changes of the disabled list.
  useEffect(() => {
    if (user?.role !== 'admin' || !disabledBootstrapped.current) return;
    const value = JSON.stringify({ disabled: disabledSubjects });
    const previous = localStorage.getItem(DISABLED_SUBJECTS_KEY);
    if (previous === null) return; // bootstrap effect saves the first value
    let previousList: string[] = [];
    try { const p = JSON.parse(previous); previousList = (Array.isArray(p) ? p : p?.disabled) || []; } catch {}
    if (JSON.stringify(previousList) === JSON.stringify(disabledSubjects)) return;
    localStorage.setItem(DISABLED_SUBJECTS_KEY, value);
    if (cloud.isCloudMode()) {
      cloud.markAppDataKeyDirty(DISABLED_SUBJECTS_KEY, value);
      const t = setTimeout(() => { cloud.syncToCloud().catch(error => console.error('Disabled subjects sync failed:', error)); }, 400);
      return () => clearTimeout(t);
    }
  }, [disabledSubjects]);

  // Admin: a disabled default subject must never sit in the active list (e.g. re-created from the timetable).
  useEffect(() => {
    if (user?.role !== 'admin') return;
    if (schoolSubjects.some(s => disabledSubjects.includes(s))) {
      setSchoolSubjects(prev => prev.filter(s => !disabledSubjects.includes(s)));
    }
    const missing = DEFAULT_SCHOOL_SUBJECTS.filter(s => !disabledSubjects.includes(s) && !schoolSubjects.includes(s));
    if (missing.length > 0) setSchoolSubjects(prev => [...new Set([...prev, ...missing])].sort());
  }, [schoolSubjects, disabledSubjects, user]);

  // Teacher "qualified subjects" may hold old spellings ("Business Studies" vs "Business studies") or removed subjects.
  // Display-only helpers: nothing stored is changed.
  const subjectKey = (name: string) => String(name || '').trim().toLowerCase().replace(/\s+/g, ' ');
  const canonicalSubject = (name: string): string | null => schoolSubjects.find(s => subjectKey(s) === subjectKey(name)) || null;
  // unique (ignoring upper/lower case), shown with the school's official spelling when it exists
  const uniqueSubjectNames = (subs: string[]): string[] => {
    const seen = new Set<string>();
    const out: string[] = [];
    for (const s of subs || []) {
      const k = subjectKey(s);
      if (!k || seen.has(k)) continue;
      seen.add(k);
      out.push(canonicalSubject(s) || s);
    }
    return out;
  };
  // only subjects that are currently active at the school (no duplicates, no disabled/removed ones)
  const activeSubjectOptions = (subs: string[]): string[] =>
    uniqueSubjectNames(subs).filter(s => !!canonicalSubject(s));

  // Subjects that still have teacher assignments / marks saved but are not in the school's subject list.
  const orphanSubjects = (() => {
    const known = new Set([...schoolSubjects, ...DEFAULT_SCHOOL_SUBJECTS].map(s => subjectKey(s)));
    const found = new Map<string, { name: string; assignments: number; marks: number }>();
    const bump = (raw: any, field: 'assignments' | 'marks') => {
      const name = String(raw || '').trim();
      const k = subjectKey(name);
      if (!k || known.has(k)) return;
      const row = found.get(k) || { name, assignments: 0, marks: 0 };
      row[field] += 1;
      found.set(k, row);
    };
    Object.values(teachingAssignments || {}).forEach((list: any) => (Array.isArray(list) ? list : []).forEach((x: any) => bump(x?.sub, 'assignments')));
    (Array.isArray(scores) ? scores : []).forEach((x: any) => bump(x?.subject, 'marks'));
    return [...found.values()].sort((x, y) => x.name.localeCompare(y.name));
  })();
  const restoreOrphanSubject = (name: string) => {
    const suggested = name.replace(/[^A-Za-z0-9]/g, '').substring(0, 4).toUpperCase();
    const input = window.prompt(`Add "${name}" back as a school subject. Code (2-6 letters/numbers):`, suggested);
    if (input === null) return;
    const code = input.trim().toUpperCase().replace(/\s+/g, '');
    if (!/^[A-Z0-9]{2,6}$/.test(code)) { alert('Code must be 2-6 letters/numbers'); return; }
    const clash = Object.entries(schoolSubjectCodes).find(([s, c]) => s !== name && String(c).toUpperCase() === code && schoolSubjects.includes(s));
    if (clash) { alert(`Code ${code} is already used by "${clash[0]}".`); return; }
    setSchoolSubjects(prev => prev.includes(name) ? prev : [...prev, name].sort());
    setSchoolSubjectCodes(prev => ({ ...prev, [name]: code }));
  };

  const toggleDefaultSubject = (name: string) => {
    if (!DEFAULT_SCHOOL_SUBJECTS.includes(name)) return;
    if (disabledSubjects.includes(name)) {
      setDisabledSubjects(prev => prev.filter(s => s !== name));
      setSchoolSubjects(prev => prev.includes(name) ? prev : [...prev, name].sort());
    } else {
      if (!window.confirm(`Disable "${name}"? It will be hidden from timetable, teacher assignments and results. No data is deleted — enabling it again brings everything back.`)) return;
      setDisabledSubjects(prev => prev.includes(name) ? prev : [...prev, name]);
      setSchoolSubjects(prev => prev.filter(s => s !== name));
    }
  };
  const [newSubjectName, setNewSubjectName] = useState('');
  const [newSubjectCode, setNewSubjectCode] = useState('');

  const addSchoolSubject = () => {
    if (!newSubjectName.trim() || !newSubjectCode.trim()) { alert('Enter subject name and code (e.g., Mathematics / MATH)'); return; }
    const name = newSubjectName.trim();
    const code = newSubjectCode.trim().toUpperCase().replace(/\s+/g,'');
    if (schoolSubjects.includes(name)) { alert('Subject already exists'); return; }
    if (DEFAULT_SCHOOL_SUBJECTS.includes(name) || disabledSubjects.includes(name)) { alert('This is a default subject. Tick it in the Default Subjects list instead.'); return; }
    if (Object.values(schoolSubjectCodes).includes(code)) { alert('Code already exists'); return; }
    if (code.length < 2 || code.length > 6) { alert('Code must be 2-6 letters (e.g., MATH, BIO, KISW)'); return; }
    setSchoolSubjects(prev => [...prev, name].sort());
    setSchoolSubjectCodes(prev => ({...prev, [name]: code}));
    setNewSubjectName('');
    setNewSubjectCode('');
  };

  const removeSchoolSubject = (sub: string) => {
    if (DEFAULT_SCHOOL_SUBJECTS.includes(sub)) { alert('Default subjects cannot be deleted. Untick it to hide it instead.'); return; }
    setSchoolSubjects(prev => prev.filter(s => s !== sub));
    setSchoolSubjectCodes(prev => { const n={...prev}; delete n[sub]; return n; });
  };

  // Formal titles and gender of teachers (kept in the synced key sms_teacher_titles)
  const [teacherMeta, setTeacherMeta] = useState<TeacherMetaMap>(() => readTeacherMeta());
  const updateTeacherMeta = (next: TeacherMetaMap) => { setTeacherMeta(next); saveTeacherMeta(next); };
  useEffect(() => {
    const reload = () => setTeacherMeta(readTeacherMeta());
    window.addEventListener('cloud-sync-complete', reload);
    const unsubscribe = cloud.subscribeToAppDataChanges(TITLES_KEY, reload);
    return () => { window.removeEventListener('cloud-sync-complete', reload); try { unsubscribe && unsubscribe(); } catch {} };
  }, []);

  // Duty reports of earlier years are deleted when the new year begins (admin session, once per visit)
  const dutyPurgedRef = useRef(false);
  useEffect(() => {
    if (dutyPurgedRef.current || user?.role !== 'admin') return;
    dutyPurgedRef.current = true;
    const startOfYear = `${new Date().getFullYear()}-01-01`;
    cloud.purgeOldDutyReports().then(() => {
      setDuties(prev => prev.filter((d: any) => !d?.date || String(d.date) >= startOfYear));
    }).catch(() => undefined);
  }, [user]);

  // Teacher full names are written with a capital first letter only (done once for names saved earlier)
  const namesFixedRef = useRef(false);
  useEffect(() => {
    if (namesFixedRef.current || user?.role !== 'admin' || users.length === 0) return;
    namesFixedRef.current = true;
    const wrong = users.filter((u: any) => u.role === 'teacher' && u.name && u.name !== properName(u.name));
    if (wrong.length === 0) return;
    const fixed = users.map((u: any) => wrong.some((w: any) => w.id === u.id) ? { ...u, name: properName(u.name) } : u);
    localStorage.setItem('sms_users', JSON.stringify(fixed));
    setUsers(fixed);
    wrong.forEach((w: any) => { cloud.updateUser(w.id, { ...w, name: properName(w.name) }).catch(() => undefined); });
  }, [users, user]);

  // Sync subjects and teachers to timetable system via localStorage
  useEffect(() => {
    // Share registered subjects with timetable
    localStorage.setItem('tt_shared_subjects', JSON.stringify(schoolSubjects));
    // Share registered teachers with timetable
    // The timetable shows the formal title (Mr. Kijida); everything else uses the full name.
    localStorage.setItem('tt_shared_teachers', JSON.stringify(users.filter((u: any) => u.role === 'teacher').map((t: any) => ({ id: t.id, name: formalTitleFor(t.id, t.name, teacherMeta), fullName: t.name, subjects: t.subjects }))));
    window.dispatchEvent(new Event('admin-teachers-updated'));
  }, [schoolSubjects, users, teacherMeta]);

  const [newTeacher, setNewTeacher] = useState({ name: '', username: '', password: '', subjects: [] as string[], gender: '' as Gender | '', title: '', titleEdited: false });
  const resetNewTeacher = () => setNewTeacher({ name: '', username: '', password: '', subjects: [], gender: '', title: '', titleEdited: false });
  // name or gender typed: the system proposes the title until the admin types a title by hand
  const changeNewTeacher = (patch: Partial<typeof newTeacher>) => setNewTeacher(prev => {
    const next = { ...prev, ...patch };
    if (!next.titleEdited) next.title = defaultTitle(next.name, next.gender);
    return next;
  });

  const toggleSubject = (sub: string) => {
    setNewTeacher(prev => ({
      ...prev,
      subjects: prev.subjects.includes(sub) ? prev.subjects.filter(s => s !== sub) : [...prev.subjects, sub]
    }));
  };
  // newScore removed - using exam-based score entry now
  const [printReport, setPrintReport] = useState<any>(null);

  const loadData = useCallback(async () => {
    try {
      const [u, s, d, r] = await Promise.all([
        cloud.getUsers().catch(() => []),
        cloud.getScores().catch(() => []),
        cloud.getDutyReportsFull().catch(() => []),
        cloud.getReleased().catch(() => [])
      ]);
      // Preserve teachers if cloud temporarily empty (prevents "no teacher registered" flash)
      setUsers(prev => {
        if (Array.isArray(u) && u.length > 0) return u;
        if (Array.isArray(prev) && prev.length > 0 && Array.isArray(u) && u.length === 0) return prev;
        return Array.isArray(u) ? u : prev;
      });
      // Scores: empty is valid (no scores yet) but preserve if we had scores and cloud returned empty due to network
      setScores(prev => {
        if (Array.isArray(s) && s.length > 0) return s;
        if (Array.isArray(prev) && prev.length > 0 && Array.isArray(s) && s.length === 0) {
          // keep previous, background will retry
          return prev;
        }
        return Array.isArray(s) ? s : prev;
      });
      setDuties(Array.isArray(d) ? d : []);
      setReleased(Array.isArray(r) ? r : []);
    } catch { /* silent */ }
  }, []);

  // restore session on refresh - don't logout on reload
  useEffect(() => {
    try {
      const savedUser = localStorage.getItem('sms_current_user');
      const savedScreen = localStorage.getItem('sms_session_screen');
      if (savedUser && !user) {
        const parsed = JSON.parse(savedUser);
        setUser(parsed);
        if (savedScreen) setScreen(savedScreen);
        else if (parsed.role === 'admin') setScreen('admin');
        else if (parsed.role === 'parent') setScreen('parent');
        else setScreen('teacher');
      }
    } catch {}
  }, []);

  const login = async () => {
    setLoading(true);
    setError('');
    try {
      let allUsers: any[] = [];
      // Opera Mini + slow network: timeout getUsers in 4s, fallback to local cache immediately
      const getUsersWithTimeout = async (): Promise<any[]> => {
        try {
          const timeout = new Promise<any[]>((_, rej) => setTimeout(() => rej(new Error('timeout')), 4000));
          const fetchP = cloud.getUsers();
          return await Promise.race([fetchP, timeout]);
        } catch { return []; }
      };
      try {
        // if Opera Mini, prefer local cache first
        if ((cloud as any).isOperaMini && (cloud as any).isOperaMini()) {
          try { const cached = JSON.parse(localStorage.getItem('sms_users') || '[]'); if (cached.length > 0) allUsers = cached; } catch {}
          // try cloud in background but don't block
          getUsersWithTimeout().then(u => { if (u.length > allUsers.length) localStorage.setItem('sms_users', JSON.stringify(u)); }).catch(()=>{});
          if (allUsers.length === 0) { try { allUsers = await getUsersWithTimeout(); } catch {} }
        } else {
          allUsers = await getUsersWithTimeout();
        }
      } catch { allUsers = []; }
      // also check local cache if cloud empty
      if (allUsers.length === 0) {
        try { const cached = JSON.parse(localStorage.getItem('sms_users') || '[]'); if (cached.length > 0) allUsers = cached; } catch {}
      }
      const found = allUsers.find((u: any) => u.username?.trim() === username.trim() && u.password === password);
      if (found) {
        // persist immediately so refresh doesn't logout
        localStorage.setItem('sms_current_user', JSON.stringify(found));
        localStorage.setItem('sms_session_screen', found.role === 'admin' ? 'admin' : found.role === 'parent' ? 'parent' : 'teacher');
        setUser(found);
        if (found.role === 'admin') { setScreen('admin'); setActiveMenu('dashboard'); }
        else if (found.role === 'parent') { setScreen('parent'); setActiveMenu('report_cards'); }
        else { setScreen('teacher'); setActiveMenu('my_timetable'); }
        setLoading(false);
        // background sync - don't block login
        (async () => {
          try { if ((cloud as any).syncScoresToCloud) await (cloud as any).syncScoresToCloud(); } catch {}
        })();
        return;
      } else {
        if (username.trim() === 'admin' && password === 'admin123') {
          const fallback = { id: 'admin-1', name: 'Academic Admin', username: 'admin', role: 'admin', subjects: [] };
          localStorage.setItem('sms_current_user', JSON.stringify(fallback));
          localStorage.setItem('sms_session_screen', 'admin');
          setUser(fallback);
          setScreen('admin');
          setActiveMenu('dashboard');
          setLoading(false);
          return;
        } else {
          setError('Wrong credentials. Admin: admin / admin123');
        }
      }
    } catch (e) {
      console.error('Login error:', e);
      if (username.trim() === 'admin' && password === 'admin123') {
        const fallback = { id: 'admin-1', name: 'Academic Admin', username: 'admin', role: 'admin', subjects: [] };
        localStorage.setItem('sms_current_user', JSON.stringify(fallback));
        setUser(fallback);
        setScreen('admin');
        setActiveMenu('dashboard');
      } else {
        setError('Connection error. Please try again.');
      }
    }
    setLoading(false);
  };

  const logout = () => {
    // instant logout - background sync, keep cache for next login
    if (cloud.isCloudMode()) { cloud.syncToCloud().catch(()=>{}); }
    localStorage.removeItem('sms_current_user');
    localStorage.removeItem('sms_session_screen');
    setUser(null);
    setScreen('login');
    setUsername('');
    setPassword('');
    setError('');
    setLoading(false);
  };

  const createTeacher = async () => {
    if (!newTeacher.name.trim() || !newTeacher.username.trim()) return;
    if (nameCount(newTeacher.name) < 2) { alert('Write the full name of the teacher (three names, e.g. Rajabu Ibrahim Kijida).'); return; }
    if (!newTeacher.gender) { alert('Choose Male or Female so the system knows if the title is Mr. or Madame.'); return; }
    if (nameCount(newTeacher.name) < 3 && !window.confirm('This name has only two words. Full names should have three names. Continue anyway?')) return;
    const allUsers = await cloud.getUsers();
    if (allUsers.some((u: any) => u.username === newTeacher.username)) { alert('Username taken!'); return; }
    setLoading(true);
    const newId = 't-' + Date.now();
    await cloud.createUser({
      id: newId,
      name: properName(newTeacher.name),
      username: newTeacher.username,
      password: 'Teacher@123',
      role: 'teacher',
      subjects: newTeacher.subjects
    });
    updateTeacherMeta({ ...teacherMeta, [newId]: { gender: newTeacher.gender as Gender, title: newTeacher.title.trim() || defaultTitle(newTeacher.name, newTeacher.gender) } });
    resetNewTeacher();
    await loadData();
    setLoading(false);
    alert('Teacher created!');
  };

  const deleteTeacher = async (id: string) => {
    setLoading(true);
    await cloud.deleteUser(id);
    await loadData();
    setLoading(false);
  };

  // Exam mode is now the primary score entry method
  void saveExamScores;

  const saveDuty = async (data: any) => {
    setLoading(true);
    await cloud.addDutyReport(data);
    await loadData();
    setLoading(false);
    alert('Duty report submitted!');
  };

  const releaseResults = async (term: string) => {
    setLoading(true);
    await cloud.releaseTerm(term, user?.name || 'Admin');
    await loadData();
    setLoading(false);
  };

  const teachers = users.filter((u: any) => u.role === 'teacher');
  const [schoolClassesReady, setSchoolClassesReady] = useState(!cloud.isCloudMode());
  const [schoolClasses, setSchoolClasses] = useState<string[]>(() => {
    try {
      const savedValue = localStorage.getItem('sms_school_classes');
      if (savedValue !== null) {
        const saved = JSON.parse(savedValue);
        if (Array.isArray(saved)) return withBaseForms(saved);
      }
    } catch {}
    return withBaseForms([]);
  });
  useEffect(() => {
    if (user) setSchoolClassesReady(true);
  }, [user?.id]);
  useEffect(() => {
    const value = JSON.stringify(schoolClasses);
    const previous = localStorage.getItem('sms_school_classes');
    localStorage.setItem('sms_school_classes', value);
    localStorage.setItem('tt_shared_classes', value);
    // ✅ FIX: sync classes to Supabase immediately so admin changes appear for teachers
    if (cloud.isCloudMode() && schoolClassesReady && previous !== null && previous !== value) {
      cloud.markAppDataKeyDirty('sms_school_classes', value);
      cloud.markAppDataKeyDirty('tt_shared_classes', value);
      const t = setTimeout(() => { cloud.syncToCloud().catch(error => console.error('School class sync failed:', error)); }, 400);
      return () => clearTimeout(t);
    }
  }, [schoolClasses]);
  const CLASSES = schoolClasses;
  const [newClassName, setNewClassName] = useState('');

  // Find which class this teacher is class teacher of
  // A teacher can be class teacher of one class or of several classes (e.g. Form IA, Form IB and Form III).
  const classTeacherClasses: string[] = user
    ? sortClasses(Array.from(new Set(Object.entries(classTeachers).filter(([_, tid]) => tid === user.id).map(([cls]) => canonicalClass(cls, schoolClasses)))))
    : [];
  const myClass = classTeacherClasses.length === 1 ? classTeacherClasses[0] : null;
  const myClassesLabel = classTeacherClasses.map(c => displayClass(c)).join(', ');
  // With several classes the teacher must say which class a page is for, every time the page is opened.
  const [pickedClass, setPickedClass] = useState<{ students: string; behavior: string }>({ students: '', behavior: '' });
  const classFor = (page: 'students' | 'behavior'): string | null =>
    classTeacherClasses.length === 1 ? classTeacherClasses[0] : (classTeacherClasses.includes(pickedClass[page]) ? pickedClass[page] : null);
  const classPicker = (page: 'students' | 'behavior') => (
    <div className="bg-white p-6 rounded-2xl border">
      <h2 className="font-bold text-lg mb-1">{page === 'students' ? 'Register Students' : 'Student Behavior Assessment'}</h2>
      <p className="text-sm text-slate-600 mb-4">You are class teacher of {classTeacherClasses.length} classes. {page === 'students' ? 'Which class do you want to register a student in?' : 'Which class do you want to assess?'}</p>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {classTeacherClasses.map(c => (
          <button key={c} type="button" onClick={() => setPickedClass(prev => ({ ...prev, [page]: c }))} className="border-2 rounded-xl px-4 py-3 text-left hover:border-indigo-500 hover:bg-indigo-50">
            <span className="block font-bold text-slate-900">{displayClass(c)}</span>
            <span className="block text-xs text-slate-500">{(students[c] || []).length} students</span>
          </button>
        ))}
      </div>
    </div>
  );
  const classSwitcher = (page: 'students' | 'behavior') => classTeacherClasses.length > 1 ? (
    <div className="flex items-center gap-2 mb-3 text-sm">
      <span className="text-xs font-semibold text-slate-600">Class:</span>
      <select value={pickedClass[page]} onChange={e => setPickedClass(prev => ({ ...prev, [page]: e.target.value }))} className="border px-2 py-1.5 rounded-lg text-sm bg-white">
        {classTeacherClasses.map(c => <option key={c} value={c}>{displayClass(c)}</option>)}
      </select>
    </div>
  ) : null;
  // Admin: an assignment saved as "Form 4" while the class list says "Form IV" is renamed to the list's name.
  useEffect(() => {
    if (user?.role !== 'admin' || schoolClasses.length === 0) return;
    const fixed: Record<string, string> = {};
    let changed = false;
    Object.entries(classTeachers).forEach(([cls, tid]) => {
      const canon = canonicalClass(cls, schoolClasses);
      if (canon !== cls && !(canon in classTeachers) && !(canon in fixed)) { fixed[canon] = tid as string; changed = true; }
      else fixed[cls] = tid as string;
    });
    if (changed) setClassTeachers(fixed);
  }, [classTeachers, schoolClasses, user?.role]);
  const terms = ['Term I', 'Term II'];
  const mode = cloud.isCloudMode() ? '🟢 Cloud Database' : '🟡 Local Storage';

  // Show/hide password & change password & sidebar & recovery
  const [welcomeOpen, setWelcomeOpen] = useState(true);
  useEffect(() => { if (screen !== 'login') setWelcomeOpen(true); }, [screen, user?.id]);
  const [showChangePassword, setShowChangePassword] = useState(false);
  const [showRecovery, setShowRecovery] = useState(false);
  const [recoveryCode, setRecoveryCode] = useState('');
  const [activeMenu, setActiveMenu] = useState('dashboard');
  // class teachers with several classes are asked again which class a page is for whenever they open it
  useEffect(() => { setPickedClass({ students: '', behavior: '' }); }, [activeMenu]);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const activeMenuRef = useRef(activeMenu);
  useEffect(() => { activeMenuRef.current = activeMenu; }, [activeMenu]);

  useEffect(() => {
    if (!cloud.isCloudMode() || user?.role !== 'teacher' || activeMenu !== 'exams') return;
    let active = true;
    let inFlight = false;
    const refreshExams = async () => {
      if (!active || document.hidden || inFlight) return;
      inFlight = true;
      try {
        await cloud.refreshAppDataKey('sms_exams', true);
        if (!active) return;
        const freshExams = JSON.parse(localStorage.getItem('sms_exams') || '[]');
        setExams(prev => JSON.stringify(prev) !== JSON.stringify(freshExams) ? freshExams : prev);
      } catch (error) {
        console.error('Exam refresh failed:', error);
      } finally {
        inFlight = false;
      }
    };
    const onVisibilityChange = () => { if (!document.hidden) void refreshExams(); };
    void refreshExams();
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      active = false;
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [activeMenu, user?.id, user?.role]);

  const resetAdminPassword = async () => {
    if (recoveryCode !== 'RAJABU2026') {
      alert('Wrong recovery code!');
      return;
    }
    const updatedUsers = users.map((u: any) => u.id === 'admin-1' || u.username === 'admin' ? { ...u, password: 'admin123' } : u);
    localStorage.setItem('sms_users', JSON.stringify(updatedUsers));
    try { if (cloud.isCloudMode()) { await cloud.deleteUser('admin-1'); await cloud.createUser(updatedUsers.find((u: any) => u.username === 'admin')); } } catch {}
    setRecoveryCode('');
    setShowRecovery(false);
    alert('Admin password has been reset to: admin123');
    window.location.reload();
  };
  const [oldPass, setOldPass] = useState('');
  const [newPass, setNewPass] = useState('');
  const [confirmPass, setConfirmPass] = useState('');

  const changePassword = async () => {
    if (!user) return;
    if (oldPass !== user.password) { alert('Current password is wrong'); return; }
    if (newPass.length < 4) { alert('New password must be at least 4 characters'); return; }
    if (newPass !== confirmPass) { alert('New passwords do not match'); return; }
    const updatedUsers = users.map((u: any) => u.id === user.id ? { ...u, password: newPass } : u);
    try {
      if (cloud.isCloudMode()) {
        await cloud.deleteUser(user.id);
        const updated = updatedUsers.find((u: any) => u.id === user.id);
        if (updated) await cloud.createUser(updated);
      }
    } catch (e) { console.error('Change password error:', e); }
    localStorage.setItem('sms_users', JSON.stringify(updatedUsers));
    setUsers(updatedUsers);
    setUser({ ...user, password: newPass });
    setOldPass(''); setNewPass(''); setConfirmPass('');
    setShowChangePassword(false);
    alert('Password changed successfully!');
  };

  // Behavior assessment hooks (must be before any return)
  const BEHAVIOR_CATEGORIES = ['Discipline', 'Punctuality', 'Attendance', 'Respectfulness', 'Responsibility', 'Class Participation', 'Cooperation', 'Neatness', 'Self-Control', 'Leadership & Initiative'];
  const BEHAVIOR_RATINGS = ['Excellent', 'Very Good', 'Good', 'Satisfactory', 'Needs Improvement'];
  const [behaviorData, setBehaviorData] = useState<Record<string, Record<string, string>>>(() => {
    try { return JSON.parse(localStorage.getItem('sms_behavior') || '{}'); } catch { return {}; }
  });
  useEffect(() => {
    const value = JSON.stringify(behaviorData);
    const previous = localStorage.getItem('sms_behavior');
    localStorage.setItem('sms_behavior', value);
    if (cloud.isCloudMode() && previous !== null && previous !== value) {
      cloud.markAppDataKeyDirty('sms_behavior', value);
      cloud.syncToCloud().catch(error => console.error('Behavior sync failed:', error));
    }
  }, [behaviorData]);
  useEffect(() => {
    if (!cloud.isCloudMode() || (user?.role !== 'admin' && user?.role !== 'teacher')) return;
    const refreshBehavior = async () => {
      if (document.hidden) return;
      await cloud.refreshAppDataKey('sms_behavior');
      try {
        const fresh = JSON.parse(localStorage.getItem('sms_behavior') || '{}');
        setBehaviorData(prev => JSON.stringify(prev) === JSON.stringify(fresh) ? prev : fresh);
      } catch {}
    };
    const unsubscribe = cloud.subscribeToAppDataChanges('sms_behavior', refreshBehavior);
    const refreshBehaviorFromLocal = () => {
      try {
        const fresh = JSON.parse(localStorage.getItem('sms_behavior') || '{}');
        setBehaviorData(prev => JSON.stringify(prev) === JSON.stringify(fresh) ? prev : fresh);
      } catch {}
    };
    window.addEventListener('cloud-sync-complete', refreshBehaviorFromLocal);
    return () => { unsubscribe(); window.removeEventListener('cloud-sync-complete', refreshBehaviorFromLocal); };
  }, [user?.role]);
  useEffect(() => {
    if (!cloud.isCloudMode() || (user?.role !== 'admin' && user?.role !== 'teacher')) return;
    const refreshUsers = async () => {
      if (document.hidden) return;
      const fresh = await cloud.getUsers().catch(() => null);
      if (!Array.isArray(fresh)) return;
      setUsers(fresh);
      const current = user && fresh.find((item: any) => item.id === user.id);
      if (current) {
        setUser(current);
        localStorage.setItem('sms_current_user', JSON.stringify(current));
      }
    };
    const unsubscribe = cloud.subscribeToUserChanges(refreshUsers);
    const stopPolling = cloud.startVisiblePolling(refreshUsers, 60000, refreshUsers);
    return () => { unsubscribe(); stopPolling(); };
  }, [user?.id, user?.role]);
  useEffect(() => {
    if (!cloud.isCloudMode() || (user?.role !== 'admin' && user?.role !== 'teacher')) return;
    const refreshRoles = async () => {
      if (document.hidden) return;
      const roles = await cloud.getRoleAssignmentsFromCloud();
      if (!roles) return;
      setClassTeachers(prev => JSON.stringify(prev) === JSON.stringify(roles.classTeachers) ? prev : roles.classTeachers);
      setTeachingAssignments(prev => JSON.stringify(prev) === JSON.stringify(roles.teachingAssignments) ? prev : roles.teachingAssignments);
    };
    const unsubscribeClassTeachers = cloud.subscribeToAppDataChanges('sms_class_teachers', refreshRoles);
    const unsubscribeTeachingAssignments = cloud.subscribeToAppDataChanges('sms_teaching_assignments', refreshRoles);
    const refreshRolesFromLocal = () => {
      try { setClassTeachers(JSON.parse(localStorage.getItem('sms_class_teachers') || '{}')); } catch {}
      try { setTeachingAssignments(JSON.parse(localStorage.getItem('sms_teaching_assignments') || '{}')); } catch {}
    };
    window.addEventListener('cloud-sync-complete', refreshRolesFromLocal);
    return () => {
      unsubscribeClassTeachers();
      unsubscribeTeachingAssignments();
      window.removeEventListener('cloud-sync-complete', refreshRolesFromLocal);
    };
  }, [user?.role]);
  const setBehavior = (student: string, category: string, rating: string) => {
    setBehaviorData(prev => ({ ...prev, [student]: { ...(prev[student] || {}), [category]: rating } }));
  };

  if (screen === 'login') {
    return (
      <LoginScreen
        schoolLogo={schoolLogo}
        schoolName={schoolNameSetting}
        districtName={districtName}
        mode={mode}
        username={username}
        password={password}
        error={error}
        loading={loading}
        showRecovery={showRecovery}
        recoveryCode={recoveryCode}
        onUsername={setUsername}
        onPassword={setPassword}
        onLogin={login}
        onToggleRecovery={() => setShowRecovery(!showRecovery)}
        onRecoveryCode={setRecoveryCode}
        onResetAdmin={resetAdminPassword}
      />
    );
  }

  // Timetable now handled inside admin sidebar

  const adminMenus = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'subjects', label: 'Subjects', icon: BookOpen },
    { id: 'classes', label: 'Classes & Streams', icon: School },
    { id: 'teachers', label: 'Teacher Accounts', icon: UserRoundCog },
    { id: 'assignments', label: 'Teaching Assignments', icon: ClipboardList },
    { id: 'class_teachers', label: 'Class Teachers', icon: UsersRound },
    { id: 'registered', label: 'Registered Students', icon: UserRoundPlus },
    { id: 'exams', label: 'Exam Management', icon: FilePlus2 },
    { id: 'results', label: 'Results & Approval', icon: ChartNoAxesCombined },
    ...(SHOW_NOTES_SLIDES ? [{ id: 'notes_slides', label: 'Notes & Slides', icon: Presentation }] : []),
    { id: 'duty', label: 'Duty Reports', icon: ClipboardCheck },
    { id: 'timetable', label: 'Timetable Schedule', icon: CalendarRange },
    { id: 'settings', label: 'School Settings', icon: Settings },
  ];

  // Behavior assessment (moved here so hooks are before any return)

  const teacherMenus = [
    { id: 'my_timetable', label: 'My Timetable', icon: CalendarDays },
    { id: 'lesson_plan', label: 'Lesson Plan', icon: NotebookPen },
    { id: 'logbook', label: 'Log Book', icon: BookOpen },
    ...(SHOW_NOTES_SLIDES ? [{ id: 'notes_slides', label: 'Notes & Slides', icon: Presentation }] : []),
    ...(classTeacherClasses.length > 0 ? [{ id: 'students', label: myClass ? `Register Students (${displayClass(myClass)})` : 'Register Students', icon: UserRoundPlus }] : []),
    ...(classTeacherClasses.length > 0 ? [{ id: 'behavior', label: 'Behavior Assessment', icon: ClipboardCheck }] : []),
    { id: 'exams', label: 'Exams & Scores', icon: ChartNoAxesCombined },
    { id: 'duty', label: 'Duty Report', icon: ClipboardList },
    { id: 'settings', label: 'My Account', icon: Settings },
  ];

  if (screen === 'admin') {
    if (activeMenu === 'timetable') {
      return (<div className="relative"><button onClick={() => setActiveMenu('dashboard')} className="fixed top-4 right-4 z-50 px-5 py-2.5 rounded-xl bg-slate-900 text-white text-sm font-semibold shadow-lg">← Back</button><Suspense fallback={<PageLoading />}><TimetableSubsystem /></Suspense></div>);
    }

    return (
      <div className="min-h-screen bg-slate-100">
        <AppSidebar
          items={adminMenus}
          activeMenu={activeMenu}
          open={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
          onSelect={(menuId: string) => {
            setActiveMenu(menuId);
            if (window.innerWidth < 1024) setSidebarOpen(false);
          }}
          heading={schoolNameSetting}
          subtitle="Admin Panel"
          logo={schoolLogo}
        />

        {/* Main Content */}
        <div className={`min-h-screen transition-[margin] duration-200 ${sidebarOpen ? 'lg:ml-64' : ''}`}>
          <div className="bg-white border-b px-6 py-3 flex justify-between items-center sticky top-0 z-30">
            <div className="flex items-center gap-2">
              <button type="button" aria-label={sidebarOpen ? 'Close navigation' : 'Open navigation'} onClick={() => setSidebarOpen(!sidebarOpen)} className="rounded-lg p-2 text-slate-700 hover:bg-slate-100">
                <Menu size={20} />
              </button>
              <span className="text-sm font-bold">{adminMenus.find(m => m.id === activeMenu)?.label}</span>
              <span className="text-xs text-slate-400">— {mode}</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-500">Welcome, <strong>{user?.name}</strong></span>
              <button onClick={() => setShowChangePassword(!showChangePassword)} className="px-2 py-1.5 bg-slate-100 text-slate-700 rounded-lg text-xs font-semibold">🔑</button>
              <button onClick={logout} className="px-3 py-1.5 bg-red-500 text-white rounded-lg text-xs font-semibold">Logout</button>
            </div>
          </div>
        {Object.values(roleAssignmentSyncStatuses).some(status => status === 'pending' || status === 'error') && (
          <div role="status" className={`border-b px-6 py-2 text-sm font-semibold ${Object.values(roleAssignmentSyncStatuses).includes('error') ? 'border-red-200 bg-red-50 text-red-800' : 'border-amber-200 bg-amber-50 text-amber-800'}`}>
            {Object.values(roleAssignmentSyncStatuses).includes('error')
              ? 'Not saved to the cloud yet. The app will retry automatically.'
              : 'Saving assignments to the cloud…'}
          </div>
        )}
        {Object.values(roleAssignmentSyncStatuses).length > 0 && Object.values(roleAssignmentSyncStatuses).every(status => status === 'saved') && (
          <div role="status" className="border-b border-emerald-200 bg-emerald-50 px-6 py-2 text-sm font-semibold text-emerald-800">
            Saved to cloud
          </div>
        )}
        {showChangePassword && (
          <div className="bg-amber-50 border-b border-amber-200 px-6 py-4">
            <div className="max-w-md mx-auto space-y-2">
              <h3 className="font-bold text-sm">Change Password</h3>
              <input type="password" placeholder="Current password" value={oldPass} onChange={e => setOldPass(e.target.value)} className="w-full border px-3 py-2 rounded-xl text-sm" />
              <input type="password" placeholder="New password" value={newPass} onChange={e => setNewPass(e.target.value)} className="w-full border px-3 py-2 rounded-xl text-sm" />
              <input type="password" placeholder="Confirm new password" value={confirmPass} onChange={e => setConfirmPass(e.target.value)} className="w-full border px-3 py-2 rounded-xl text-sm" />
              <div className="flex gap-2">
                <button onClick={changePassword} className="bg-indigo-600 text-white px-4 py-2 rounded-xl text-xs font-semibold">Save New Password</button>
                <button onClick={() => { setShowChangePassword(false); setOldPass(''); setNewPass(''); setConfirmPass(''); }} className="bg-slate-200 text-slate-700 px-4 py-2 rounded-xl text-xs font-semibold">Cancel</button>
              </div>
            </div>
          </div>
        )}
        <div className="p-6 max-w-6xl mx-auto space-y-6">
          {welcomeOpen && <WelcomeBanner name={user?.role === 'teacher' ? formalTitleFor(user?.id || '', user?.name || '', teacherMeta) : (user?.name || '')} onClose={() => setWelcomeOpen(false)} />}

          {/* DASHBOARD */}
          {activeMenu === 'dashboard' && (
            <div className="space-y-6">
              <div className="bg-white p-6 rounded-2xl border">
                <h2 className="font-bold text-xl mb-2">📊 Admin Dashboard</h2>
                <p className="text-sm text-slate-500">Welcome to {schoolNameSetting} Management System</p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
                <div className="bg-white p-5 rounded-2xl border cursor-pointer hover:shadow-md" onClick={() => setActiveMenu('classes')}><p className="text-xs uppercase text-slate-500">Classes</p><p className="text-3xl font-bold">{schoolClasses.length}</p></div>
                <div className="bg-white p-5 rounded-2xl border cursor-pointer hover:shadow-md" onClick={() => setActiveMenu('subjects')}><p className="text-xs uppercase text-slate-500">Subjects</p><p className="text-3xl font-bold">{schoolSubjects.length}</p></div>
                <div className="bg-white p-5 rounded-2xl border cursor-pointer hover:shadow-md" onClick={() => setActiveMenu('teachers')}><p className="text-xs uppercase text-slate-500">Teachers</p><p className="text-3xl font-bold">{teachers.length}</p></div>
                <div className="bg-white p-5 rounded-2xl border cursor-pointer hover:shadow-md" onClick={() => setActiveMenu('results')}><p className="text-xs uppercase text-slate-500">Scores</p><p className="text-3xl font-bold">{scores.length}</p></div>
                <div className="bg-white p-5 rounded-2xl border cursor-pointer hover:shadow-md" onClick={() => setActiveMenu('duty')}><p className="text-xs uppercase text-slate-500">Duty Reports</p><p className="text-3xl font-bold">{duties.length}</p></div>
              </div>
            </div>
          )}

          {/* SETTINGS */}
          {SHOW_NOTES_SLIDES && activeMenu === 'notes_slides' && (
            <Suspense fallback={<PageLoading />}><NotesSlides schoolName={schoolNameSetting} teacherName={user?.name || ""} /></Suspense>
          )}

          {activeMenu === 'settings' && (<div className="space-y-4">

          {/* School Info */}
          <div className="bg-white p-6 rounded-2xl border space-y-4">
            <h2 className="font-bold text-lg">School Information</h2>
            <p className="text-xs text-slate-500">These details appear on all printed documents (report cards, duty reports, timetables, general results).</p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-semibold text-slate-500 uppercase mb-1 block">School Name</label>
                <input value={schoolNameSetting} onChange={e => { setSchoolNameSetting(e.target.value); cloud.saveAppDataKeyLocally('sms_school_name_setting', e.target.value); }} className="w-full border px-3 py-2 rounded-xl text-sm font-semibold" />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-500 uppercase mb-1 block">District / Council Name</label>
                <input value={districtName} onChange={e => { setDistrictName(e.target.value); cloud.saveAppDataKeyLocally('sms_district_name', e.target.value); }} className="w-full border px-3 py-2 rounded-xl text-sm" />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-500 uppercase mb-1 block">School Address (Report Card)</label>
                <input value={schoolAddress} onChange={e => { setSchoolAddress(e.target.value); cloud.saveAppDataKeyLocally('sms_school_address', e.target.value); }} className="w-full border px-3 py-2 rounded-xl text-sm" placeholder="e.g. P.O. Box 51, Ruangwa - Lindi" />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-500 uppercase mb-1 block">School Motto</label>
                <input value={schoolMotto} onChange={e => { setSchoolMotto(e.target.value); cloud.saveAppDataKeyLocally('sms_school_motto', e.target.value); }} className="w-full border px-3 py-2 rounded-xl text-sm" placeholder="e.g. Honor All Build Together" />
              </div>
            </div>
          </div>

          {/* Logo */}
          <div className="bg-white p-4 rounded-2xl border flex items-center justify-between">
            <div className="flex items-center gap-4">
              {schoolLogo ? <SafeImg src={schoolLogo} alt="Logo" className="w-16 h-16 object-contain border rounded-xl p-1" /> : <div className="w-16 h-16 bg-slate-100 rounded-xl flex items-center justify-center text-2xl">🏫</div>}
              <div>
                <h3 className="font-bold text-sm">School Logo</h3>
                <p className="text-xs text-slate-500">Upload your school logo</p>
              </div>
            </div>
            <label className="px-4 py-2 bg-indigo-600 text-white rounded-xl text-sm font-semibold cursor-pointer hover:bg-indigo-700">
              Upload Logo
              <input type="file" accept="image/*" onChange={handleLogoUpload} className="hidden" />
            </label>
          </div>

          {/* District Council logo (printed on the LEFT of every document; school logo on the RIGHT) */}
          <div className="bg-white p-4 rounded-2xl border flex items-center justify-between">
            <div className="flex items-center gap-4">
              {districtLogo ? <SafeImg src={districtLogo} alt="District Council Logo" className="w-16 h-16 object-contain border rounded-xl p-1" /> : <div className="w-16 h-16 bg-slate-100 rounded-xl flex items-center justify-center text-2xl">🏛️</div>}
              <div>
                <h3 className="font-bold text-sm">District Council Logo</h3>
                <p className="text-xs text-slate-500">Printed on the left of every document; the school logo is printed on the right.</p>
              </div>
            </div>
            <label className="px-4 py-2 bg-indigo-600 text-white rounded-xl text-sm font-semibold cursor-pointer hover:bg-indigo-700">
              {districtLogo ? 'Change Logo' : 'Upload Logo'}
              <input type="file" accept="image/*" onChange={handleDistrictLogoUpload} className="hidden" />
            </label>
          </div>

          {/* Officials */}
          <div className="bg-white p-6 rounded-2xl border space-y-4">
            <h2 className="font-bold text-lg">School Officials</h2>
            <p className="text-xs text-slate-500">Names and signatures appear on report cards and duty reports.</p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-3 border rounded-xl p-4">
                <h3 className="font-bold text-sm">Academic Master</h3>
                <input placeholder="Academic Master Name" value={academicName} onChange={e => { setAcademicName(e.target.value); cloud.saveAppDataKeyLocally('sms_academic_name', e.target.value); }} className="w-full border px-3 py-2 rounded-xl text-sm" />
                <div className="flex items-center gap-3">
                  {academicSig ? <SafeImg src={academicSig} alt="Signature" className="h-12 border rounded p-1" /> : <span className="text-xs text-slate-400">No signature</span>}
                  <label className="px-3 py-1.5 bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold cursor-pointer">Upload Signature<input type="file" accept="image/*" onChange={e => { const f = e.target.files?.[0]; if (!f) return; const r = new FileReader(); r.onloadend = async () => { const b = await trimSignatureDataUrl(r.result as string); if (!b) { alert('Picha ya sahihi haina wino unaoonekana. Tumia picha nyingine.'); return; } try { cloud.saveAppDataKeyLocally('sms_academic_sig', b); } catch {} if (localStorage.getItem('sms_academic_sig') !== b) { alert('Sahihi haikuhifadhiwa (kumbukumbu ya browser imejaa). Futa data zisizohitajika kisha ujaribu tena.'); return; } setAcademicSig(b); }; r.readAsDataURL(f); }} className="hidden" /></label>
                </div>
              </div>
              <div className="space-y-3 border rounded-xl p-4">
                <h3 className="font-bold text-sm">Headmaster</h3>
                <input placeholder="Headmaster Name" value={headmasterName} onChange={e => { setHeadmasterName(e.target.value); cloud.saveAppDataKeyLocally('sms_headmaster_name', e.target.value); }} className="w-full border px-3 py-2 rounded-xl text-sm" />
                <div className="flex items-center gap-3">
                  {headmasterSig ? <SafeImg src={headmasterSig} alt="Signature" className="h-12 border rounded p-1" /> : <span className="text-xs text-slate-400">No signature</span>}
                  <label className="px-3 py-1.5 bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold cursor-pointer">Upload Signature<input type="file" accept="image/*" onChange={e => { const f = e.target.files?.[0]; if (!f) return; const r = new FileReader(); r.onloadend = async () => { const b = await trimSignatureDataUrl(r.result as string); if (!b) { alert('Picha ya sahihi haina wino unaoonekana. Tumia picha nyingine.'); return; } try { cloud.saveAppDataKeyLocally('sms_headmaster_sig', b); } catch {} if (localStorage.getItem('sms_headmaster_sig') !== b) { alert('Sahihi haikuhifadhiwa (kumbukumbu ya browser imejaa). Futa data zisizohitajika kisha ujaribu tena.'); return; } setHeadmasterSig(b); }; r.readAsDataURL(f); }} className="hidden" /></label>
                </div>
              </div>
            </div>
          </div>
          </div>)}

          {/* Subject Management */}
          {activeMenu === 'subjects' && (<>
          <div className="bg-white p-6 rounded-2xl border">
            <h2 className="font-bold text-lg mb-2">School Subjects ({schoolSubjects.length} active)</h2>
            <p className="text-xs text-slate-500 mb-3">Tick the default subjects that exist at your school. Unticking a subject only hides it (timetable, teacher assignments, student registration, results) — <b>no data is deleted</b>, and ticking it again brings back all scores and assignments. Default subjects cannot be deleted.</p>
            <h3 className="font-semibold text-sm mb-2">Default Subjects</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2 mb-5">
              {DEFAULT_SCHOOL_SUBJECTS.map(sub => {
                const enabled = !disabledSubjects.includes(sub);
                return (
                  <div key={sub} className={`flex items-center gap-2 px-3 py-2 rounded-xl border text-sm font-semibold ${enabled ? 'bg-indigo-50 border-indigo-300 text-indigo-800' : 'bg-slate-50 border-slate-200 text-slate-400'}`}>
                    <label className="flex items-center gap-2 cursor-pointer flex-1 min-w-0">
                      <input type="checkbox" checked={enabled} onChange={() => toggleDefaultSubject(sub)} className="w-4 h-4 accent-indigo-600" />
                      <span className={enabled ? '' : 'line-through'}>{sub}</span>
                    </label>
                    <button type="button" onClick={() => editSubjectCode(sub)} title="Edit code" className="bg-white px-1.5 py-0.5 rounded font-mono text-[11px] border hover:border-indigo-500 text-slate-700">{getSubjectCode(sub)} ✎</button>
                  </div>
                );
              })}
            </div>
            <h3 className="font-semibold text-sm mb-1">Add Another Subject</h3>
            <p className="text-xs text-slate-500 mb-2">Add subjects with code (e.g., Agriculture — <b>AGRI</b>). Only subjects added here can be deleted.</p>
            <div className="flex gap-2 mb-3">
              <input placeholder="Subject name (e.g. Agriculture)" value={newSubjectName} onChange={e => setNewSubjectName(e.target.value)} className="flex-1 border px-3 py-2 rounded-xl text-sm" />
              <input placeholder="Code (e.g. AGRI)" value={newSubjectCode} onChange={e => setNewSubjectCode(e.target.value.toUpperCase())} className="w-28 border px-3 py-2 rounded-xl text-sm font-mono font-bold" maxLength={6} />
              <button onClick={addSchoolSubject} className="bg-indigo-600 text-white px-4 py-2 rounded-xl text-sm font-semibold">+ Add</button>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {customSubjects.map(sub => (
                <span key={sub} className="inline-flex items-center gap-1 px-3 py-1.5 bg-emerald-100 text-emerald-800 rounded-lg text-xs font-semibold border">
                  <button type="button" onClick={() => editSubjectCode(sub)} title="Edit code" className="bg-white px-1.5 py-0.5 rounded font-mono text-[11px] border hover:border-emerald-600">{getSubjectCode(sub)} ✎</button> {sub}
                  <button onClick={() => { if (window.confirm(`Delete "${sub}"? Added subjects are removed from the list.`)) removeSchoolSubject(sub); }} className="text-red-500 font-bold hover:text-red-700 ml-1">✕</button>
                </span>
              ))}
            </div>
            {customSubjects.length === 0 && <p className="text-xs text-slate-400">No added subjects yet.</p>}
            {orphanSubjects.length > 0 && (
              <div className="mt-5 p-3 rounded-xl border border-amber-300 bg-amber-50">
                <p className="text-xs font-semibold text-amber-800 mb-2">Subjects with saved data that are not in the subject list:</p>
                <div className="flex flex-wrap gap-2">
                  {orphanSubjects.map(o => (
                    <span key={o.name} className="inline-flex items-center gap-2 px-3 py-1.5 bg-white border border-amber-300 rounded-lg text-xs">
                      <b>{o.name}</b> <span className="text-slate-500">{o.assignments} assignment(s), {o.marks} mark(s)</span>
                      <button type="button" onClick={() => restoreOrphanSubject(o.name)} className="text-indigo-600 font-bold hover:underline">Add back</button>
                    </span>
                  ))}
                </div>
                <p className="text-[11px] text-amber-700 mt-2">"Add back" restores the subject with all its existing assignments and marks.</p>
              </div>
            )}
          </div>
          </>)}

          {/* Class Management */}
          {activeMenu === 'classes' && (<>
          <PromoteStudents
            students={students as any}
            schoolClasses={schoolClasses}
            onApply={applyPromotion}
          />
          <ClassManager
            schoolClasses={schoolClasses}
            studentCounts={Object.fromEntries(Object.entries(students).map(([cls, rows]) => [cls, (rows as any[]).length]))}
            onSave={(updatedClasses: string[], moves: { from: string; to: string }[]) => {
              if (moves.length > 0) {
                // students of a removed stream join the class they were moved to (new ids, old records deleted)
                const stamp = Date.now().toString(36);
                let n = 0;
                const nextStudents: any = { ...students };
                moves.forEach(({ from, to }) => {
                  const rows: any[] = (students as any)[from] || [];
                  nextStudents[to] = [...(nextStudents[to] || []), ...rows.map(s => ({ ...s, id: `mv-${stamp}-${(n++).toString(36)}`, updatedAt: new Date().toISOString() }))];
                  nextStudents[from] = [];
                  if (cloud.isCloudMode()) rows.forEach(s => cloud.markStudentDeleted(from, { id: s.id, name: s.name }));
                });
                persistStudents(nextStudents);
              }
              const value = JSON.stringify(updatedClasses);
              localStorage.setItem('sms_school_classes', value);
              localStorage.setItem('tt_shared_classes', value);
              localStorage.setItem('sms_school_classes_ts', String(Date.now()));
              if (cloud.isCloudMode()) {
                cloud.markAppDataKeyDirty('sms_school_classes', value);
                cloud.markAppDataKeyDirty('tt_shared_classes', value);
              }
              setSchoolClasses(updatedClasses);
              if (cloud.isCloudMode()) cloud.syncToCloud().catch(() => {});
            }}
          />
          </>)}

          {activeMenu === 'teachers' && (<>
          <div className="bg-white p-6 rounded-2xl border">
            <h2 className="font-bold text-lg mb-4">Create Teacher Account</h2>
            <p className="text-xs text-slate-500 mb-3">Default password for all new teachers: <strong className="font-mono bg-slate-100 px-2 py-0.5 rounded">Teacher@123</strong></p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <input placeholder="Full Name (three names, e.g. Rajabu Ibrahim Kijida)" value={newTeacher.name} onChange={e => changeNewTeacher({ name: e.target.value })} onBlur={() => changeNewTeacher({ name: properName(newTeacher.name) })} className="border px-3 py-2.5 rounded-xl" />
              <input placeholder="Username" value={newTeacher.username} onChange={e => setNewTeacher({...newTeacher, username: e.target.value})} className="border px-3 py-2.5 rounded-xl" />
              <select value={newTeacher.gender} onChange={e => changeNewTeacher({ gender: e.target.value as Gender | '' })} className="border px-3 py-2.5 rounded-xl bg-white">
                <option value="">-- Male or Female --</option>
                <option value="male">Male (Mr.)</option>
                <option value="female">Female (Madame)</option>
              </select>
              <div>
                <input placeholder="Formal title (filled by the system)" value={newTeacher.title} onChange={e => setNewTeacher(prev => ({ ...prev, title: e.target.value, titleEdited: e.target.value.trim() !== '' }))} className="w-full border px-3 py-2.5 rounded-xl" />
                <p className="text-[11px] text-slate-500 mt-1">Used on the timetable and in the welcome message. You can change it, e.g. Mr. Kijida or Madame Lulanje. Printed documents use the full name.</p>
              </div>
            </div>
            <div className="mt-3">
              <p className="text-xs font-semibold text-slate-500 uppercase mb-2">Select Subjects for this Teacher:</p>
              <div className="flex flex-wrap gap-2">
                {ALL_SUBJECTS.map(sub => (
                  <button key={sub} type="button" onClick={() => toggleSubject(sub)} className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all ${newTeacher.subjects.includes(sub) ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-white text-slate-700 border-slate-300 hover:border-indigo-400'}`}>
                    {newTeacher.subjects.includes(sub) ? '✓ ' : ''}{sub} ({getSubjectCode(sub)})
                  </button>
                ))}
              </div>
              {newTeacher.subjects.length > 0 && <p className="text-xs text-indigo-600 mt-2 font-semibold">Selected: {newTeacher.subjects.join(', ')}</p>}
            </div>
            <button onClick={createTeacher} disabled={loading} className="mt-4 bg-indigo-600 text-white px-6 py-2.5 rounded-xl font-semibold disabled:opacity-50">{loading ? 'Creating...' : 'Create Teacher'}</button>
          </div>
          <div className="bg-white p-6 rounded-2xl border">
            <h2 className="font-bold text-lg mb-3">Teachers ({teachers.length})</h2>
            {teachers.length === 0 ? <p className="text-sm text-slate-500">No teachers yet.</p> : teachers.map((t: any) => {
              const assignedClass = sortClasses(Object.entries(classTeachers).filter(([_, tid]) => tid === t.id).map(([cls]) => cls)).map(c => displayClass(c)).join(', ');
              const isEditing = editingTeacherId === t.id;
              return (
                <div key={t.id} className="border-b py-3">
                  <div className="flex justify-between items-center">
                    <div>
                      <p className="font-semibold">{t.name}</p>
                      <p className="text-xs text-slate-500">
                        Formal title: {teacherMeta[t.id]?.title ? <strong>{teacherMeta[t.id]?.title}</strong> : <span className="text-amber-700 font-semibold">not set (press Edit and choose Male or Female)</span>}
                      </p>
                      <p className="text-xs text-slate-500">Username: {t.username}{assignedClass ? ` | Class Teacher: ${assignedClass}` : ''}</p>
                      <p className="text-xs text-slate-500">Subjects: {uniqueSubjectNames(t.subjects || []).join(', ')||'None'}</p>
                    </div>
                    <div className="flex gap-2">
                      <button onClick={() => isEditing ? setEditingTeacherId(null) : startEditSubjects(t)} className="px-3 py-1 bg-indigo-50 text-indigo-600 rounded-lg text-xs font-semibold border border-indigo-200">
                        {isEditing ? 'Cancel' : '✏️ Edit'}
                      </button>
                      <button onClick={async () => {
                        const updated = users.map((u: any) => u.id === t.id ? { ...u, password: 'Teacher@123' } : u);
                        localStorage.setItem('sms_users', JSON.stringify(updated));
                        setUsers(updated);
                        try { if (cloud.isCloudMode()) { await cloud.deleteUser(t.id); await cloud.createUser(updated.find((u: any) => u.id === t.id)); } } catch {}
                        alert(`Password reset to Teacher@123 for ${t.name}`);
                      }} className="px-3 py-1 bg-amber-50 text-amber-700 rounded-lg text-xs font-semibold border border-amber-200">🔑 Reset Password</button>
                      <button onClick={() => { if (window.confirm(`Are you sure you want to remove the teacher "${t.name}"?`)) deleteTeacher(t.id); }} className="px-3 py-1 bg-red-50 text-red-600 rounded-lg text-xs font-semibold border border-red-200">Remove</button>
                    </div>
                  </div>
                  {isEditing && (
                    <div className="mt-3 p-3 bg-indigo-50 rounded-xl border border-indigo-200 space-y-3">
                      <div>
                        <p className="text-xs font-semibold text-indigo-700 mb-1">Full name (three names):</p>
                        <input value={editTeacherName} onChange={e=>changeEditProfile({ name: e.target.value })} onBlur={()=>changeEditProfile({ name: properName(editTeacherName) })} placeholder="Full Name" className="w-full border px-3 py-2 rounded-xl text-sm bg-white" />
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <p className="text-xs font-semibold text-indigo-700 mb-1">Username:</p>
                          <input value={editUsername} onChange={e=>setEditUsername(e.target.value)} placeholder="Username" className="w-full border px-3 py-2 rounded-xl text-sm bg-white" />
                        </div>
                        <div>
                          <p className="text-xs font-semibold text-indigo-700 mb-1">Male or Female:</p>
                          <select value={editGender} onChange={e=>changeEditProfile({ gender: e.target.value as Gender | '' })} className="w-full border px-3 py-2 rounded-xl text-sm bg-white">
                            <option value="">-- Select --</option>
                            <option value="male">Male (Mr.)</option>
                            <option value="female">Female (Madame)</option>
                          </select>
                        </div>
                      </div>
                      <div>
                        <p className="text-xs font-semibold text-indigo-700 mb-1">Formal title (timetable and welcome message):</p>
                        <div className="flex gap-2">
                          <input value={editTitle} onChange={e=>{ setEditTitle(e.target.value); setEditTitleEdited(true); }} placeholder="e.g. Mr. Kijida" className="flex-1 border px-3 py-2 rounded-xl text-sm bg-white" />
                          <button type="button" onClick={()=>{ setEditTitleEdited(false); setEditTitle(defaultTitle(editTeacherName, editGender)); }} className="px-3 py-2 rounded-xl border bg-white text-xs font-semibold text-indigo-700">Use system title</button>
                        </div>
                        <p className="text-[11px] text-slate-500 mt-1">The system proposes: {defaultTitle(editTeacherName, editGender) || 'choose Male or Female first'}. Printed documents use the full name.</p>
                      </div>
                      <div>
                        <p className="text-xs font-semibold text-indigo-700 mb-2">Edit subjects for {editTeacherName || t.name}:</p>
                        <div className="flex flex-wrap gap-1.5">
                          {ALL_SUBJECTS.map(sub => (
                            <button key={sub} type="button" onClick={() => toggleEditSubject(sub)} className={`px-2.5 py-1 rounded-lg text-xs font-semibold border transition-all ${editSubjects.includes(sub) ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-white text-slate-700 border-slate-300'}`}>
                              {editSubjects.includes(sub) ? '✓ ' : ''}{sub} <span className="opacity-60 text-[10px]">({getSubjectCode(sub)})</span>
                            </button>
                          ))}
                        </div>
                      </div>
                      <button onClick={saveEditSubjects} disabled={loading} className="bg-indigo-600 text-white px-4 py-1.5 rounded-lg text-xs font-semibold disabled:opacity-50">
                        {loading ? 'Saving...' : 'Save Changes'}
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
          </>)}

          {/* Assign Class Teachers */}
          {activeMenu === 'class_teachers' && (
          <div className="bg-white p-6 rounded-2xl border">
            <h2 className="font-bold text-lg mb-2">Assign Class Teachers</h2>
            <p className="text-xs text-slate-500 mb-4">Select a teacher for each class. Only class teachers can register students. One teacher can be class teacher of several classes (for example Form IA, Form IB and Form III); then the teacher chooses the class each time.</p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {CLASSES.map(cls => (
                <div key={cls} className="flex items-center gap-3 border rounded-xl p-3">
                  <span className="font-bold text-sm min-w-[80px]">{displayClass(cls)}</span>
                  <select value={classTeachers[cls] || ''} onChange={e => assignClassTeacher(cls, e.target.value)} className="flex-1 border px-2 py-1.5 rounded-lg text-sm">
                    <option value="">-- Not Assigned --</option>
                    {teachers.map((t: any) => <option key={t.id} value={t.id}>{t.name}</option>)}
                  </select>
                </div>
              ))}
            </div>
          </div>
          )}

          {/* Assign Teaching Classes & Subjects */}
          {activeMenu === 'assignments' && (
          <div className="bg-white p-6 rounded-2xl border">
            <h2 className="font-bold text-lg mb-2">Assign Classes & Subjects to Teachers</h2>
            <p className="text-xs text-slate-500 mb-4">Assign which class and subject each teacher teaches. Teachers will only see their assigned classes when entering scores.</p>
            {assignNotice && (
              <div className="mb-3 p-3 rounded-xl bg-amber-50 border border-amber-300 text-sm text-amber-900 flex items-start justify-between gap-3">
                <span>{assignNotice}</span>
                <button onClick={() => setAssignNotice('')} className="font-bold text-amber-700" aria-label="Close">✕</button>
              </div>
            )}
            {(() => {
              // subjects that already have more than one teacher in the same class (older data)
              const owners: Record<string, string[]> = {};
              const liveIds = new Set((users as any[]).filter((u: any) => u.role === 'teacher').map((u: any) => u.id));
              const orphanIds = users.length > 0 ? Object.keys(teachingAssignments).filter(tid => !liveIds.has(tid) && (teachingAssignments[tid] || []).length > 0) : [];
              Object.entries(teachingAssignments).forEach(([tid, list]) => (liveIds.has(tid) ? (list || []) : []).forEach(a => {
                const k = `${displayClass(a.cls)} — ${a.sub.trim()}`;
                const nm = (users as any[]).find((u: any) => u.id === tid)?.name || tid;
                (owners[k] = owners[k] || []).push(nm);
              }));
              const dup = Object.entries(owners).filter(([, n]) => n.length > 1);
              return (
                <>
                  {orphanIds.length > 0 && (
                    <div className="mb-3 p-3 rounded-xl bg-slate-50 border border-slate-300 text-xs text-slate-700 flex flex-wrap items-center justify-between gap-2">
                      <span>Found {orphanIds.reduce((n, id) => n + (teachingAssignments[id] || []).length, 0)} old assignment(s) that belong to teachers who no longer exist. They are ignored, but you can clear them.</span>
                      <button
                        onClick={() => setTeachingAssignments(prev => { const next = { ...prev }; orphanIds.forEach(id => { delete next[id]; }); return next; })}
                        className="px-3 py-1.5 rounded-lg bg-slate-700 text-white font-semibold"
                      >Clear old assignments</button>
                    </div>
                  )}
                  {dup.length > 0 && (
                    <div className="mb-3 p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 space-y-0.5">
                      <p className="font-bold">These subjects have more than one teacher. Keep one teacher and remove the others (✕):</p>
                      {dup.map(([k, n]) => <p key={k}>{k}: {n.join(', ')}</p>)}
                    </div>
                  )}
                </>
              );
            })()}
            {teachers.length === 0 ? <p className="text-sm text-slate-500">Create teachers first.</p> :
              teachers.map((t: any) => {
                const assignments = teachingAssignments[t.id] || [];
                return (
                  <div key={t.id} className="border rounded-xl p-4 mb-3">
                    <p className="font-bold text-sm">{t.name}</p>
                    <p className="text-xs text-slate-500 mb-2">Qualified: {uniqueSubjectNames(t.subjects || []).join(', ') || 'None'}</p>

                    {/* Current assignments */}
                    {assignments.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 mb-3">
                        {assignments.map((a, i) => (
                          <span key={i} className="inline-flex items-center gap-1 px-2.5 py-1 bg-indigo-100 text-indigo-800 rounded-lg text-xs font-semibold">
                            {displayClass(a.cls)} — {a.sub}
                            <button onClick={() => { if (window.confirm(`Are you sure you want to remove ${a.sub} (${displayClass(a.cls)}) from ${t.name}?`)) removeTeachingAssignment(t.id, a.cls, a.sub); }} className="text-red-500 font-bold hover:text-red-700 ml-1">✕</button>
                          </span>
                        ))}
                      </div>
                    )}

                    {/* Add new assignment */}
                    <div className="flex gap-2 items-end">
                      <select id={`cls-${t.id}`} className="border px-2 py-1.5 rounded-lg text-xs flex-1">
                        <option value="">Class...</option>
                        {CLASSES.map(c => <option key={c} value={c}>{displayClass(c)}</option>)}
                      </select>
                      <select id={`sub-${t.id}`} className="border px-2 py-1.5 rounded-lg text-xs flex-1">
                        <option value="">Subject...</option>
                        {activeSubjectOptions(t.subjects || []).map((s: string) => <option key={s}>{s}</option>)}
                      </select>
                      <button onClick={() => {
                        const clsEl = document.getElementById(`cls-${t.id}`) as HTMLSelectElement;
                        const subEl = document.getElementById(`sub-${t.id}`) as HTMLSelectElement;
                        if (clsEl?.value && subEl?.value) {
                          if (addTeachingAssignment(t.id, clsEl.value, subEl.value)) {
                            clsEl.value = '';
                            subEl.value = '';
                          }
                        }
                      }} className="bg-indigo-600 text-white px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap">+ Add</button>
                    </div>
                  </div>
                );
              })
            }
          </div>
          )}

          {activeMenu === 'registered' && <AdminRegisteredStudents />}

          {/* Exam Management */}
          {activeMenu === 'exams' && (
          <div className="bg-white p-6 rounded-2xl border">
            <h2 className="font-bold text-lg mb-2">Exam Management</h2>
            <p className="text-xs text-slate-500 mb-4">Create exams with deadlines. Teachers will see these exams and enter scores before the deadline.</p>
            <div className="grid grid-cols-1 md:grid-cols-5 gap-3 mb-4">
              <input placeholder="Exam name (e.g. Mid-Term Exam)" value={newExam.name} onChange={e => setNewExam({...newExam, name: e.target.value})} className="border px-3 py-2.5 rounded-xl" />
              <select value={newExam.term} onChange={e => setNewExam({...newExam, term: e.target.value})} className="border px-3 py-2.5 rounded-xl">
                {terms.map(t => <option key={t}>{t}</option>)}
              </select>
              <select value={newExam.academicYear} onChange={e => setNewExam({...newExam, academicYear: e.target.value})} aria-label="Academic year" className="border px-3 py-2.5 rounded-xl">
                {[new Date().getFullYear() - 1, new Date().getFullYear(), new Date().getFullYear() + 1].map(y => <option key={y} value={String(y)}>{y}</option>)}
              </select>
              <input type="datetime-local" value={newExam.deadline} onChange={e => setNewExam({...newExam, deadline: e.target.value})} className="border px-3 py-2.5 rounded-xl" />
              <button onClick={createExam} className="bg-indigo-600 text-white px-4 py-2.5 rounded-xl font-semibold">Create Exam</button>
            </div>

            {exams.length === 0 ? <p className="text-sm text-slate-500">No exams created yet.</p> :
              exams.map((ex: any) => {
                const timeLeft = getTimeRemaining(ex.deadline);
                const isOpen = parseExamDeadline(ex.deadline) > new Date();
                // Find teachers who submitted scores for this exam
                const submittedTeachers = [...new Set(scores.filter((s: any) => s.exam_id === ex.id).map((s: any) => s.teacher_name))];
                const notSubmitted = teachers.filter((t: any) => !submittedTeachers.includes(t.name));

                const expanded = !!openExamIds[ex.id];
                return (
                  <div key={ex.id} className={`border rounded-xl mb-2 ${isOpen ? 'border-emerald-200 bg-emerald-50/30' : 'border-red-200 bg-red-50/30'}`}>
                    <div className="flex items-center gap-2 px-3 py-2.5">
                      <button type="button" onClick={() => setOpenExamIds(prev => ({ ...prev, [ex.id]: !prev[ex.id] }))} aria-expanded={expanded} className="flex-1 min-w-0 flex items-center gap-3 text-left">
                        <span className={`text-slate-400 text-xs transition-transform ${expanded ? 'rotate-90' : ''}`}>▶</span>
                        <span className="min-w-0">
                          <span className="block font-bold text-slate-900 truncate">{ex.name}</span>
                          <span className="block text-xs text-slate-500">{ex.term} {examYearOf(ex)} | Deadline: {formatExamDeadline(ex.deadline)}</span>
                        </span>
                      </button>
                      <span className={`hidden sm:inline text-xs font-semibold whitespace-nowrap ${isOpen ? 'text-emerald-600' : 'text-red-600'}`}>
                        {isOpen ? `⏰ ${timeLeft}` : '❌ Expired'}
                      </span>
                      <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-white border text-slate-600 whitespace-nowrap">{submittedTeachers.length}/{teachers.length}</span>
                      <button onClick={() => { if (window.confirm(`Are you sure you want to delete the exam "${ex.name || ex.term || 'this exam'}"?`)) deleteExam(ex.id); }} className="px-2 py-1 bg-red-50 text-red-600 rounded-lg text-xs font-semibold border border-red-200">Delete</button>
                    </div>
                    <p className={`sm:hidden px-3 pb-2 -mt-1 text-xs font-semibold ${isOpen ? 'text-emerald-600' : 'text-red-600'}`}>{isOpen ? `⏰ ${timeLeft}` : '❌ Expired'}</p>

                    {/* Submission status: shown only when the exam is opened */}
                    {expanded && (
                      <div className="px-4 pb-4 pt-1 text-xs border-t border-slate-200/70">
                        <p className="font-semibold text-slate-700 mt-2">Submitted: {submittedTeachers.length}/{teachers.length}</p>
                        {notSubmitted.length > 0 ? (
                          <div className="mt-2">
                            <p className="text-slate-500 mb-1">Not submitted:</p>
                            {notSubmitted.map((t: any) => {
                              const ext = ex.extensions?.[t.id];
                              return (
                                <div key={t.id} className="flex flex-wrap items-center gap-2 mb-1">
                                  <span className="text-red-600">{t.name}</span>
                                  {ext && <span className="text-xs text-indigo-600">Extended to: {new Date(ext).toLocaleString()}</span>}
                                  <input type="datetime-local" className="border px-1 py-0.5 rounded text-xs" onChange={e => { if (e.target.value) extendDeadline(ex.id, t.id, e.target.value); }} />
                                  <span className="text-slate-400 text-[10px]">Extend</span>
                                </div>
                              );
                            })}
                          </div>
                        ) : <p className="mt-2 text-emerald-700 font-semibold">All teachers have submitted.</p>}
                      </div>
                    )}
                  </div>
                );
              })
            }
          </div>
          )}

          {activeMenu === 'results' && (
          <div className="bg-white p-6 rounded-2xl border">
            <h2 className="font-bold text-lg mb-3">Result Approval & Viewing</h2>

            {/* Select Exam and Class */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-4">
              <div>
                <label className="text-xs font-semibold text-slate-500 uppercase mb-1 block">Select Exam</label>
                <select value={viewExamId} onChange={e => { setViewExamId(e.target.value); setViewClass(''); }} className="w-full border px-3 py-2.5 rounded-xl">
                  <option value="">-- Select Exam --</option>
                  {exams.map((ex: any) => <option key={ex.id} value={ex.id}>{examLabel(ex)}</option>)}
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-500 uppercase mb-1 block">View Mode</label>
                <select value={viewClass} onChange={e => setViewClass(e.target.value)} className="w-full border px-3 py-2.5 rounded-xl">
                  <option value="">-- All Classes (General) --</option>
                  {[...new Set(CLASSES.map(c => baseOf(c)))].map(form => (
                    <option key={form} value={`__${form.replace(/\s/g, '_')}`}>{displayClass(form)} (All Streams)</option>
                  ))}
                  {CLASSES.filter(c => baseOf(c) !== c).map(c => <option key={c} value={c}>{displayClass(c)} (Stream)</option>)}
                </select>
              </div>
              <div className="flex items-end">
                {/* Approval */}
                {viewExamId && (() => {
                  const ex = exams.find((e: any) => e.id === viewExamId);
                  if (!ex) return null;
                  const classesInScope = viewClass === ''
                    ? CLASSES
                    : viewClass.startsWith('__')
                      ? CLASSES.filter(cls => baseOf(cls).toLowerCase() === viewClass.slice(2).replace(/_/g, ' ').toLowerCase())
                      : [viewClass];
                  const submittedSubjects = [...new Set(classesInScope.flatMap(cls =>
                    submittedSubjectsForClass(viewExamId, cls, scores, examSubmissions)
                  ))];
                  const offeredSubjects = [...new Set(classesInScope.flatMap(cls =>
                    offeredSubjectsForClass(cls, teachingAssignments).filter(s => !disabledSubjects.includes(s))
                  ))];
                  const canApprove = offeredSubjects.length > 0 && submittedSubjects.length >= offeredSubjects.length;
                  const subjectsRemaining = Math.max(0, offeredSubjects.length - submittedSubjects.length);
                  const isReleased = isReleasedEx(ex);

                  return isReleased ? (
                    <div className="w-full text-center">
                      <span className="text-xs bg-emerald-100 text-emerald-700 px-4 py-2.5 rounded-xl font-semibold w-full block">✅ {ex.term} {examYearOf(ex)} Released</span>
                      <p className="text-[10px] text-slate-400 mt-1">{submittedSubjects.length}/{offeredSubjects.length} subjects submitted</p>
                    </div>
                  ) : (
                    <div className="w-full">
                      <button onClick={() => { if (canApprove) releaseResults(releaseKeyOf(ex)); else alert(`Cannot approve! Only ${submittedSubjects.length}/${offeredSubjects.length} subjects submitted for this class selection.`); }} disabled={loading || !canApprove} className={`w-full px-4 py-2.5 rounded-xl font-semibold text-sm ${canApprove ? 'bg-emerald-600 text-white' : 'bg-slate-200 text-slate-500 cursor-not-allowed'}`}>
                        {canApprove ? 'Approve & Release' : `Need ${subjectsRemaining} more subjects`}
                      </button>
                      <p className="text-[10px] text-slate-400 mt-1 text-center">{submittedSubjects.length}/{offeredSubjects.length} subjects submitted</p>
                    </div>
                  );
                })()}
              </div>
            </div>

            {/* Results Table */}
            {(() => {
              if (!viewExamId) return <p className="text-sm text-slate-500">Select an exam to view results.</p>;

              let filtered = scores.filter((s: any) => s.exam_id === viewExamId);
              const examName = examLabel(exams.find((e: any) => e.id === viewExamId)) || '';
              const examCardName = examCardTitle(exams.find((e: any) => e.id === viewExamId));

              const classesToShow = viewClass === ''
                ? CLASSES
                : viewClass.startsWith('__')
                  ? CLASSES.filter(cls => baseOf(cls).toLowerCase() === viewClass.slice(2).replace(/_/g, ' ').toLowerCase())
                  : [viewClass];

              // Get all students and scores for these classes
              let allStudentRows: { student: string; cls: string; scores: Record<string, number | null>; total: number; avg: number; hasResults: boolean; rank?: number | '-'; rankedClassTotal?: number }[] = [];
              const viewedExam = exams.find((e: any) => e.id === viewExamId);
              // Exams written before a yearly promotion: every subject that has marks counts as submitted
              const submittedByClass = new Map(classesToShow.map(cls => {
                const base = submittedSubjectsForClass(viewExamId, cls, filtered, examSubmissions);
                const extra = viewedExam?.rosterSnapshot
                  ? [...new Set(filtered.filter((sc: any) => sc.class_name === cls).map((sc: any) => String(sc.subject)))]
                  : [];
                return [cls, [...new Set([...base, ...extra])]] as [string, string[]];
              }));
              const allSubjects = [...new Set([...submittedByClass.values()].flat())].filter(s => !disabledSubjects.includes(s)).sort();
              const selectedExamData = exams.find((exam: any) => exam.id === viewExamId);
              const sheetGroups = classesToShow
                .map(cls => ({ cls, subjects: (submittedByClass.get(cls) || []).filter(sub => !disabledSubjects.includes(sub)).sort() }))
                .filter(g => g.subjects.length > 0);

              classesToShow.forEach(cls => {
                const studentNames = getStudentNames(cls, viewExamId);
                const classScores = filtered.filter((s: any) => s.class_name === cls);
                const submittedForClass = new Set(submittedByClass.get(cls) || []);

                studentNames.forEach(student => {
                  const sScores: Record<string, number | null> = {};
                  allSubjects.forEach(sub => {
                    const sc = submittedForClass.has(sub)
                      ? classScores.find((s: any) => s.student_name === student && s.subject === sub)
                      : undefined;
                    sScores[sub] = sc ? Number(sc.score) : null;
                  });
                  const valid = Object.values(sScores).filter((value): value is number => value !== null && Number.isFinite(value));
                  const total = valid.reduce((a, b) => a + b, 0);
                  const avg = valid.length > 0 ? total / valid.length : 0;
                  allStudentRows.push({ student, cls, scores: sScores, total, avg, hasResults: valid.length > 0 });
                });
              });

              // Grading system
              const getGrade = gradeForPercentage;
              const getPoint = (score: number): number => score >= 75 ? 1 : score >= 65 ? 2 : score >= 45 ? 3 : score >= 30 ? 4 : 5;
              const getDivision = (totalPoints: number): string => {
                if (totalPoints >= 7 && totalPoints <= 17) return 'I';
                if (totalPoints >= 18 && totalPoints <= 21) return 'II';
                if (totalPoints >= 22 && totalPoints <= 25) return 'III';
                if (totalPoints >= 26 && totalPoints <= 33) return 'IV';
                return '0';
              };

              // Calculate points and division for each student
              allStudentRows.forEach(r => {
                const validScores = Object.values(r.scores).filter((value): value is number => value !== null && Number.isFinite(value));
                const points = validScores.map(s => getPoint(s));
                // Best 7 subjects (lowest points = best)
                const best7 = points.sort((a, b) => a - b).slice(0, 7);
                (r as any).totalPoints = best7.reduce((a, b) => a + b, 0);
                (r as any).division = validScores.length >= 7 ? getDivision((r as any).totalPoints) : '-';
                (r as any).letterGrade = r.hasResults ? getGrade(r.avg) : '-';
              });

              allStudentRows = rankResultsByAverage(allStudentRows, 1);

              if (allStudentRows.length === 0) return <p className="text-sm text-slate-500">No students found for this selection.</p>;

              const printResults = (orientation: string) => {
                const pw = window.open('', '', 'width=1000,height=800');
                if (!pw) return;
                const logo = localStorage.getItem('sms_school_logo') || '';
                const useA3 = allSubjects.length > 8;
                const size = useA3 ? `A3 ${orientation}` : `A4 ${orientation}`;
                const fontSize = orientation === 'portrait' ? '11px' : '12px';
                const thFontSize = orientation === 'portrait' ? '10px' : '11px';
                pw.document.write(`<!DOCTYPE html><html><head><title>\u00A0</title><style>
                  @page { size: ${size}; margin: 8mm 10mm 6mm 10mm; }
                  @page { @top-left { content: ''; } @top-right { content: ''; } @bottom-left { content: ''; } @bottom-right { content: ''; } }
                  * { margin:0; padding:0; box-sizing:border-box; }
                  body { font-family: 'Arial', 'Helvetica', sans-serif; font-size: ${fontSize}; color: #000; }
                  table { width:100%; border-collapse:collapse; page-break-inside:auto; }
                  tr { page-break-inside:avoid; page-break-after:auto; }
                  thead { display:table-header-group; }
                  th,td { border:1px solid #000; padding:3px 4px; text-align:center; font-size: ${thFontSize}; }
                  .total-row td { font-weight:bold; border:2px solid #000; }
                  .header { text-align:center; margin-bottom:8px; border-bottom:2px solid #000; padding-bottom:6px; }
                  .header img { height:50px; margin-bottom:3px; }
                  .pass { color: #000; font-weight:bold; } .fail { color: red; font-weight:bold; }
                  @media print { body { -webkit-print-color-adjust:exact; print-color-adjust:exact; } }
                </style></head><body><div class="header">`);
                pw.document.write(letterheadOpen(getDistrictLogo()));
                pw.document.write(`<div style="font-size:14px;font-weight:bold;letter-spacing:1px">${districtName}</div>
                  <div style="font-size:18px;font-weight:bold;letter-spacing:1px">${schoolNameSetting}</div>
                  <div style="font-size:14px;font-weight:bold;text-decoration:underline;margin:3px 0">${examName} — GENERAL RESULTS</div>
                  <div style="font-size:12px">${viewClass.startsWith('__') ? viewClass.replace('__', '').replace(/_/g, ' ') : viewClass || 'All Classes'}</div>${letterheadClose(logo)}</div>`);
                // Table header - subject columns show score AND grade
                pw.document.write(`<table><thead><tr style="background:#d9d9d9">`);
                pw.document.write(`<th style="font-size:${thFontSize}" rowspan="2">S/N</th>`);
                pw.document.write(`<th style="text-align:left;font-size:${thFontSize}" rowspan="2">Student Name</th>`);
                allSubjects.forEach(s => pw.document.write(`<th style="font-size:8px" colspan="2">${getSubjectCode(s)}</th>`));
                pw.document.write(`<th style="font-size:${thFontSize}" rowspan="2">Total<br/>Points</th>`);
                pw.document.write(`<th style="font-size:${thFontSize}" rowspan="2">Student<br/>Average</th>`);
                pw.document.write(`<th style="font-size:${thFontSize}" rowspan="2">Letter<br/>Grade</th>`);
                pw.document.write(`<th style="font-size:${thFontSize}" rowspan="2">Position</th>`);
                pw.document.write(`<th style="font-size:${thFontSize}" rowspan="2">Points</th>`);
                pw.document.write(`<th style="font-size:${thFontSize}" rowspan="2">Division</th>`);
                pw.document.write(`</tr><tr style="background:#d9d9d9">`);
                allSubjects.forEach(() => pw.document.write(`<th style="font-size:7px">100</th><th style="font-size:7px"></th>`));
                pw.document.write(`</tr></thead><tbody>`);
                allStudentRows.forEach((r, index) => {
                  const rr = r as any;
                  pw.document.write(`<tr><td style="font-weight:bold">${index + 1}</td><td style="text-align:left;font-weight:bold;white-space:nowrap">${r.student}${r.hasResults ? '' : ' — No results'}</td>`);
                  allSubjects.forEach(sub => {
                    const v = r.scores[sub];
                    if (v !== null) {
                      const g = getGrade(v);
                      const deco = v >= 45 ? '' : 'font-weight:bold;text-decoration:underline;';
                      pw.document.write(`<td style="${deco}">${v}</td><td style="font-weight:bold;${deco}">${g}</td>`);
                    } else {
                      pw.document.write(`<td style="color:#888">—</td><td></td>`);
                    }
                  });
                  pw.document.write(`<td style="font-weight:bold">${r.total.toFixed(2)}</td>`);
                  pw.document.write(`<td style="font-weight:bold">${r.hasResults ? r.avg.toFixed(1) : 'No results'}</td>`);
                  pw.document.write(`<td style="font-weight:bold">${rr.letterGrade}</td>`);
                  pw.document.write(`<td style="font-weight:bold">${r.rank}</td>`);
                  pw.document.write(`<td style="font-weight:bold">${rr.totalPoints}</td>`);
                  pw.document.write(`<td style="font-weight:bold">${rr.division}</td>`);
                  pw.document.write(`</tr>`);
                });
                pw.document.write(`</tbody></table>`);

                // SUMMARY TABLES
                pw.document.write(`<div style="display:flex;gap:20px;margin-top:15px;page-break-inside:avoid">`);

                // SUBJECT PERFORMANCE TABLE with GPA and RANK
                const subjectStats = allSubjects.map(sub => {
                  const subScores = allStudentRows.map(r => r.scores[sub]).filter(v => v !== null) as number[];
                  const total = subScores.length;
                  const passCount = subScores.filter(s => s >= 30).length;
                  const failCount = subScores.filter(s => s < 30).length;
                  const aCount = subScores.filter(s => s >= 75).length;
                  const bCount = subScores.filter(s => s >= 65 && s < 75).length;
                  const cCount = subScores.filter(s => s >= 45 && s < 65).length;
                  const dCount = subScores.filter(s => s >= 30 && s < 45).length;
                  const fCount = subScores.filter(s => s < 30).length;
                  const gpa = total > 0 ? (subScores.reduce((a, b) => a + getPoint(b), 0) / total) : 0;
                  return { sub, total, passCount, failCount, aCount, bCount, cCount, dCount, fCount, gpa };
                }).filter(s => s.total > 0).sort((a, b) => a.gpa - b.gpa);

                pw.document.write(`<div style="display:flex;gap:15px;margin-top:12px;page-break-inside:avoid">`);
                pw.document.write(`<div style="flex:2"><table><thead><tr style="background:#d9d9d9"><th colspan="10" style="text-align:left;font-size:12px;font-weight:bold">SUBJECT PERFORMANCE</th></tr><tr style="background:#ececec"><th style="text-align:left;font-size:10px">SUBJECT NAME</th><th style="font-size:10px">PASS</th><th style="font-size:10px">FAIL</th><th style="font-size:10px">A</th><th style="font-size:10px">B</th><th style="font-size:10px">C</th><th style="font-size:10px">D</th><th style="font-size:10px">F</th><th style="font-size:10px">GPA</th><th style="font-size:10px">RANK</th></tr></thead><tbody>`);
                subjectStats.forEach((s, idx) => {
                  const passPct = s.total > 0 ? ((s.passCount / s.total) * 100).toFixed(0) : '0';
                  const failPct = s.total > 0 ? ((s.failCount / s.total) * 100).toFixed(0) : '0';
                  pw.document.write(`<tr><td style="text-align:left;font-size:10px;font-weight:bold">${s.sub.toUpperCase()}</td><td style="font-size:10px">${passPct}%</td><td style="font-size:10px">${failPct}%</td><td style="font-size:10px;color:#000">${s.aCount}</td><td style="font-size:10px;color:#000">${s.bCount}</td><td style="font-size:10px">${s.cCount}</td><td style="font-size:10px;color:orange">${s.dCount}</td><td style="font-size:10px;color:red">${s.fCount}</td><td style="font-size:10px;font-weight:bold">${s.gpa.toFixed(1)}</td><td style="font-size:10px;font-weight:bold">${idx + 1}</td></tr>`);
                });
                pw.document.write(`</tbody></table></div>`);

                // DIVISION PERFORMANCE TABLE - ABS = students with 0 exams
                const divI = allStudentRows.filter(r => (r as any).division === 'I').length;
                const divII = allStudentRows.filter(r => (r as any).division === 'II').length;
                const divIII = allStudentRows.filter(r => (r as any).division === 'III').length;
                const divIV = allStudentRows.filter(r => (r as any).division === 'IV').length;
                const div0 = allStudentRows.filter(r => (r as any).division === '0').length;
                // ABS = students registered but didn't do any exam (all scores null)
                const divAbs = allStudentRows.filter(r => Object.values(r.scores).every(v => v === null)).length;
                const divTotal = allStudentRows.length;

                pw.document.write(`<div style="flex:1"><table><thead><tr style="background:#d9d9d9"><th colspan="8" style="text-align:left;font-size:12px;font-weight:bold">DIVISION PERFORMANCE</th></tr><tr style="background:#ececec"><th style="font-size:10px">DIV I</th><th style="font-size:10px">DIV II</th><th style="font-size:10px">DIV III</th><th style="font-size:10px">DIV IV</th><th style="font-size:10px">DIV 0</th><th style="font-size:10px">ABS</th><th style="font-size:10px">TOTAL</th></tr></thead><tbody>`);
                pw.document.write(`<tr><td style="font-size:12px;font-weight:bold;color:#000">${divI}</td><td style="font-size:12px;font-weight:bold">${divII}</td><td style="font-size:12px;font-weight:bold">${divIII}</td><td style="font-size:12px;font-weight:bold">${divIV}</td><td style="font-size:12px;font-weight:bold;color:red">${div0}</td><td style="font-size:12px;font-weight:bold">${divAbs}</td><td style="font-size:12px;font-weight:bold">${divTotal}</td></tr>`);
                pw.document.write(`</tbody></table></div></div>`);

                pw.document.write(`<div style="text-align:center;margin-top:15px;font-size:11px;color:#222;font-style:italic;border-top:1px solid #888;padding-top:8px">${schoolNameSetting}: ${schoolMotto}</div></body></html>`);
                pw.document.close();
                setTimeout(() => { pw.focus(); pw.print(); }, 500);
              };

              const buildReportCardHtml = (row: typeof allStudentRows[0], imageUrls: { logo: string; districtLogo: string; acSig: string; hmSig: string }, pageBreakAfter: boolean) => {
                let reportHtml = '';
                const pw: any = { document: { write: (html: string) => { reportHtml += html; } } };
                const { logo, acSig, hmSig } = imageUrls;
                const acName = localStorage.getItem('sms_academic_name') || '';
                const hmName = localStorage.getItem('sms_headmaster_name') || 'Saidi Mpambika';
                const rr = row as any;
                const grade = gradeForPercentage;
                const point = (score: number) => score >= 75 ? 1 : score >= 65 ? 2 : score >= 45 ? 3 : score >= 30 ? 4 : 5;
                const remark = remarkForPercentage;
                const classTotal = row.rankedClassTotal || 0;

                const firstName = row.student.split(' ')[0];
                const acComment = getAcademicReportCardComment(firstName, rr.division, row.avg);
                const hmComment = getHeadmasterReportCardComment(firstName, rr.division, row.avg);
                const validCount = Object.values(row.scores).filter(v => v !== null).length;
                const compactCard = validCount >= 11;
                const longComments = acComment.length + hmComment.length > 700;
                const cardClasses = [
                  'report-card',
                  pageBreakAfter ? 'page-break' : '',
                  compactCard ? 'report-card--compact' : '',
                  longComments ? 'report-card--long-comments' : ''
                ].filter(Boolean).join(' ');

                pw.document.write(`<section class="${cardClasses}"><div class="header">`);
                pw.document.write(letterheadOpen(imageUrls.districtLogo));
                pw.document.write(`<div class="council-name" style="font-size:14px;font-weight:bold">HALMASHAURI YA WILAYA YA RUANGWA</div>
                  <div class="school-name" style="font-size:22px;font-weight:bold;margin:3px 0">SHULE YA SEKONDARI NAMBAWALA</div>
                  <div style="font-size:11px;margin-bottom:4px;font-weight:bold">S.L.P 51 RUANGWA-LINDI</div>
                  <div class="report-title" style="font-size:16px;font-weight:bold;text-decoration:underline;margin-top:4px">RIPOTI YA MAENDELEO YA MWANAFUNZI</div>
                  <div class="exam-name" style="font-size:13px;margin-top:3px">${examCardName}</div>${letterheadClose(logo)}</div>`);

                // Student info grid — KISWAHILI
                pw.document.write(`<div class="info-grid">
                  <div class="info-cell"><span class="info-label">Jina la Mwanafunzi: </span><strong class="info-value" style="font-size:14px">${row.student}</strong></div>
                  <div class="info-cell"><span class="info-label">Darasa: </span><strong class="info-value" style="font-size:14px">${row.cls}</strong></div>
                  <div class="info-cell"><span class="info-label">Nafasi: </span><strong class="info-value" style="font-size:14px">${row.hasResults ? formatReportCardPosition(row.rank, classTotal) : '-'}</strong></div>
                  <div class="info-cell"><span class="info-label">Daraja: </span><strong class="info-value" style="font-size:14px">${rr.division}</strong> | <span class="info-label">Pointi: </span><strong class="info-value" style="font-size:14px">${rr.totalPoints}</strong></div>
                </div>`);

                // Scores table — KISWAHILI
                pw.document.write(`<table class="subjects-table"><thead><tr><th style="text-align:left">SOMO</th><th>ALAMA</th><th>GREDI</th><th>POINTI</th><th>MAELEZO</th></tr></thead><tbody>`);
                allSubjects.forEach(sub => {
                  const v = row.scores[sub];
                  if (v !== null) {
                    const g = grade(v);
                    const p = point(v);
                    const r = remark(v);
                    const color = '#000';
                    const gradeClass = g === 'D' || g === 'F' ? 'grade-low' : '';
                    pw.document.write(`<tr><td style="text-align:left;font-weight:bold">${sub}</td><td style="text-align:center;color:${color};font-weight:bold;font-size:14px">${v}</td><td style="text-align:center;font-weight:bold;color:${color};font-size:14px"><span class="${gradeClass}">${g}</span></td><td style="text-align:center;font-size:13px">${p}</td><td style="text-align:center">${r}</td></tr>`);
                  }
                });
                const averageGrade = grade(row.avg);
                const averageGradeClass = averageGrade === 'D' || averageGrade === 'F' ? 'grade-low' : '';
                pw.document.write(`<tr style="font-weight:bold;background:#d9d9d9"><td style="text-align:left">JUMLA (Masomo ${validCount})</td><td style="text-align:center;font-size:14px">${row.total}</td><td style="text-align:center;font-size:14px"><span class="${averageGradeClass}">${averageGrade}</span></td><td style="text-align:center;font-size:13px">${rr.totalPoints}</td><td style="text-align:center">${remark(row.avg)}</td></tr>`);
                pw.document.write(`</tbody></table>`);

                // Overall box — KISWAHILI
                pw.document.write(`<div class="grade-box"><strong style="font-size:14px">${row.hasResults ? `Wastani: ${row.avg.toFixed(1)}% | Gredi: <span class="${averageGradeClass}">${averageGrade}</span> | Pointi: ${rr.totalPoints} | Daraja: ${rr.division} | Nafasi: ${row.rank} / ${classTotal}` : 'No results | Nafasi: -'}</strong></div>`);

                // Behavior Assessment
                const bData = JSON.parse(localStorage.getItem('sms_behavior') || '{}');
                const studentBehavior = bData[row.student] || {};
                const classTeacherId = Object.entries(classTeachers).find(([c]) => c === row.cls)?.[1];
                const classTeacherObj = users.find((u: any) => u.id === classTeacherId);
                const ctName = classTeacherObj?.name || '';

                const behaviorCats = ['Nidhamu', 'Kuwahi', 'Mahudhurio', 'Heshima', 'Uwajibikaji', 'Ushiriki Darasani', 'Ushirikiano', 'Usafi', 'Kujidhibiti', 'Uongozi'];
                if (Object.keys(studentBehavior).length > 0) {
                  pw.document.write(`<div style="margin:8px 0"><table class="behavior-table"><thead><tr><th colspan="10" style="text-align:left;font-size:12px;background:#e3e3e3">TATHMINI YA TABIA — Mwalimu wa Darasa: <strong>${ctName}</strong></th></tr><tr style="background:#e3e3e3">`);
                  behaviorCats.forEach(c => pw.document.write(`<th style="font-size:9px;padding:4px;background:#e3e3e3">${c}</th>`));
                  pw.document.write(`</tr></thead><tbody><tr>`);
                  const engCats = ['Discipline', 'Punctuality', 'Attendance', 'Respectfulness', 'Responsibility', 'Class Participation', 'Cooperation', 'Neatness', 'Self-Control', 'Leadership & Initiative'];
                  const swValMap: Record<string,string> = { 'Excellent':'Bora Sana', 'Very Good':'Vizuri Sana', 'Good':'Vizuri', 'Satisfactory':'Wastani', 'Needs Improvement':'Inahitaji Kuboreshwa' };
                  behaviorCats.forEach((c, idx) => {
                    const engKey = engCats[idx];
                    const raw = studentBehavior[engKey] || studentBehavior[c] || '-';
                    const val = (swValMap as any)[raw] || raw;
                    const color = '#000';
                    pw.document.write(`<td style="font-size:10px;text-align:center;color:${color};padding:4px;font-weight:bold">${val}</td>`);
                  });
                  pw.document.write(`</tr></tbody></table></div>`);
                }

                // Comments — KISWAHILI
                pw.document.write(`<div class="comments-row">`);
                pw.document.write(`<div class="comment-box" style="flex:1"><div class="comment-title">MAONI YA MWALIMU WA TAALUMA:</div><div class="comment-text">${acComment}</div><div class="sig-row"><span>Jina:&nbsp;<strong>${acName || '________________'}</strong></span><span>${acSig ? `<img src="${acSig}" class="sig-img" />` : 'Sahihi: ________________'}</span></div></div>`);
                pw.document.write(`<div class="comment-box" style="flex:1"><div class="comment-title">MAONI YA MKUU WA SHULE:</div><div class="comment-text">${hmComment}</div><div class="sig-row"><span>Jina:&nbsp;<strong>${hmName}</strong></span><span>${hmSig ? `<img src="${hmSig}" class="sig-img" />` : 'Sahihi: ________________'}</span></div></div>`);
                pw.document.write(`</div>`);

                // Footer
                pw.document.write(`<div class="footer" style="text-align:center;margin-top:12px;font-size:11px;color:#222;font-style:italic;border-top:2px solid #888;padding-top:6px"><strong>${schoolNameSetting}</strong>: ${schoolMotto}</div>`);
                pw.document.write(`</section>`);
                return reportHtml;
              };

              const printReportCards = async (rows: typeof allStudentRows, skippedNames: string[] = []) => {
                const printWindow = window.open('', '', 'width=800,height=1000');
                if (!printWindow) {
                  alert('Print window imezuiwa na browser. Ruhusu pop-ups kisha ujaribu tena.');
                  return;
                }

                const signatureSources = [...new Set([
                  localStorage.getItem('sms_academic_sig') || '',
                  localStorage.getItem('sms_headmaster_sig') || ''
                ].filter(Boolean))];
                const trimmedSignatures = new Map(await Promise.all(
                  signatureSources.map(async source => [source, await trimSignatureDataUrl(source)] as const)
                ));
                const academicSignature = trimmedSignatures.get(localStorage.getItem('sms_academic_sig') || '') || '';
                const headmasterSignature = trimmedSignatures.get(localStorage.getItem('sms_headmaster_sig') || '') || '';

                const objectUrls: string[] = [];
                const toObjectUrl = (dataUrl: string): string => {
                  const match = dataUrl.match(/^data:([^;,]+);base64,(.+)$/);
                  if (!match || typeof URL.createObjectURL !== 'function') return '';
                  try {
                    const binary = atob(match[2]);
                    const bytes = new Uint8Array(binary.length);
                    for (let index = 0; index < binary.length; index++) bytes[index] = binary.charCodeAt(index);
                    const url = URL.createObjectURL(new Blob([bytes], { type: match[1] }));
                    objectUrls.push(url);
                    return url;
                  } catch { return ''; }
                };
                const imageUrls = {
                  logo: toObjectUrl(localStorage.getItem('sms_school_logo') || ''),
                  districtLogo: toObjectUrl(getDistrictLogo()),
                  acSig: toObjectUrl(academicSignature),
                  hmSig: toObjectUrl(headmasterSignature)
                };
                let cleaned = false;
                const cleanup = () => {
                  if (cleaned) return;
                  cleaned = true;
                  objectUrls.forEach(url => URL.revokeObjectURL(url));
                };
                printWindow.addEventListener('beforeunload', cleanup);
                printWindow.addEventListener('afterprint', () => {
                  cleanup();
                  if (skippedNames.length > 0) {
                    window.alert(`Print imekamilika. Wanafunzi hawa hawakuwa na alama: ${skippedNames.join(', ')}`);
                  }
                }, { once: true });

                const cardsHtml = rows.map((row, index) =>
                  buildReportCardHtml(row, imageUrls, index < rows.length - 1)
                ).join('');
                printWindow.document.write(createReportCardPrintDocument(cardsHtml));
                printWindow.document.close();
                const imageLoads = Array.from(printWindow.document.images).map((image: HTMLImageElement) => {
                  if (image.complete) {
                    if (image.classList.contains('sig-img') && image.naturalWidth === 0) image.style.display = 'none';
                    return Promise.resolve();
                  }
                  return new Promise<void>(resolve => {
                    image.onload = resolve;
                    image.onerror = () => {
                      if (image.classList.contains('sig-img')) image.style.display = 'none';
                      resolve();
                    };
                  });
                });
                void Promise.all(imageLoads).then(() => {
                  setTimeout(() => { printWindow.focus(); printWindow.print(); }, 100);
                });
              };

              const printReportCard = (row: typeof allStudentRows[0]) => printReportCards([row]);

              const printClassReportCards = () => {
                if (!viewExamId || !CLASSES.includes(viewClass)) return;
                if (!selectedExamData) return;
                if (!isReleasedEx(selectedExamData) && !confirm(`${termSwahili(selectedExamData.term)} ${examYearOf(selectedExamData)} haijaidhinishwa. Uendelee kuchapisha report cards?`)) return;

                const classRows = allStudentRows.filter(row => row.cls === viewClass);
                const skippedNames = classRows
                  .filter(row => !Object.values(row.scores).some(score => score !== null))
                  .map(row => row.student);
                const printableRows = classRows.filter(row => Object.values(row.scores).some(score => score !== null));
                if (printableRows.length === 0) {
                  alert(`Hakuna mwanafunzi mwenye alama za ${selectedExamData.name}. Waliokosa alama: ${skippedNames.join(', ') || 'hakuna wanafunzi'}`);
                  return;
                }
                printReportCards(printableRows, skippedNames);
              };

              return (
                <div>
                  <div className="flex justify-between items-center mb-3 flex-wrap gap-2">
                    <p className="text-xs text-slate-500 font-semibold">{examName} — {allStudentRows.length} students — {allSubjects.length} subjects</p>
                    <div className="flex gap-2">
                      <button onClick={() => printResults('landscape')} className="px-3 py-1.5 bg-slate-900 text-white rounded-lg text-xs font-semibold">🖨️ Landscape</button>
                      <button onClick={() => printResults('portrait')} className="px-3 py-1.5 bg-slate-700 text-white rounded-lg text-xs font-semibold">🖨️ Portrait</button>
                      <button onClick={printClassReportCards} disabled={!CLASSES.includes(viewClass)} title={!CLASSES.includes(viewClass) ? 'Chagua darasa moja kwanza' : 'Print report cards za darasa hili'} className="px-3 py-1.5 bg-emerald-700 text-white rounded-lg text-xs font-semibold disabled:opacity-40">Print Class Report Cards</button>
                    </div>
                  </div>
                  {selectedExamData && sheetGroups.length > 0 && (
                    <section aria-label="Submitted subject score sheets" className="mb-3 rounded-xl border border-slate-200 bg-slate-50 p-3">
                      <p className="mb-2 text-xs font-semibold text-slate-600">Submitted subject score sheets</p>
                      <div className="space-y-3">
                        {sheetGroups.map(group => (
                          <div key={group.cls}>
                            {sheetGroups.length > 1 && <p className="mb-1 text-[11px] font-bold text-slate-500">{displayClass(group.cls)}</p>}
                            <div className="flex flex-wrap gap-2">
                              <button
                                onClick={() => printScoreSheets(group.subjects.map(subject => buildAdminScoreSheet(group.cls, subject, selectedExamData)))}
                                className="rounded-lg bg-indigo-700 px-3 py-2 text-xs font-semibold text-white hover:bg-indigo-800"
                              >
                                Print all subject score sheets{sheetGroups.length > 1 ? ` — ${displayClass(group.cls)}` : ''}
                              </button>
                              {group.subjects.map(subject => (
                                <button
                                  key={subject}
                                  aria-label={`Print ${subject} score sheet`}
                                  onClick={() => printScoreSheets([buildAdminScoreSheet(group.cls, subject, selectedExamData)])}
                                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                                >
                                  🖨 {subject}
                                </button>
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>
                    </section>
                  )}
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm border">
                      <thead>
                        <tr className="bg-emerald-50 border-b">
                          <th className="p-1 border text-xs">S/N</th>
                          <th className="text-left p-1 border text-xs">Student Name</th>
                          {allSubjects.map(sub => <th key={sub} className="text-center p-1 border text-[9px]">{getSubjectCode(sub)}</th>)}
                          <th className="p-1 border font-bold text-[9px]">Total Pts</th>
                          <th className="p-1 border font-bold text-[9px]">Avg</th>
                          <th className="p-1 border font-bold text-[9px]">Grade</th>
                          <th className="p-1 border font-bold text-[9px]">Pos</th>
                          <th className="p-1 border font-bold text-[9px]">Pts</th>
                          <th className="p-1 border font-bold text-[9px]">Div</th>
                          <th className="p-1 border text-[9px]">📄</th>
                        </tr>
                      </thead>
                      <tbody>
                        {allStudentRows.map((r, i) => {
                          const rr = r as any;
                          return (
                            <tr key={i} className="border-b hover:bg-slate-50">
                              <td className="p-1 border text-center font-bold text-xs">{i + 1}</td>
                              <td className="p-1 border font-medium text-xs whitespace-nowrap">{r.student}</td>
                              {allSubjects.map(sub => {
                                const v = r.scores[sub];
                                return <td key={sub} className={`p-1 border text-center text-[10px] ${v === null ? 'text-slate-300' : v >= 45 ? 'text-emerald-700' : 'text-red-600'}`}>{v !== null ? `${v} ${getGrade(v)}` : '—'}</td>;
                              })}
                              <td className="p-1 border text-center font-bold text-xs">{r.total}</td>
                              <td className="p-1 border text-center font-bold text-xs">{r.hasResults ? r.avg.toFixed(1) : <span className="text-slate-400">No results</span>}</td>
                              <td className="p-1 border text-center font-bold text-xs">{rr.letterGrade}</td>
                              <td className="p-1 border text-center font-bold text-xs">{r.rank}</td>
                              <td className="p-1 border text-center font-bold text-xs">{rr.totalPoints}</td>
                              <td className={`p-1 border text-center font-bold text-xs ${rr.division === 'I' ? 'text-emerald-700' : rr.division === '0' ? 'text-red-600' : ''}`}>{rr.division}</td>
                              <td className="p-1 border text-center"><button onClick={() => printReportCard(r)} className="text-[10px] text-indigo-600 font-semibold hover:underline">📄</button></td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              );
            })()}
          </div>
          )}

          {activeMenu === 'duty' && (
          <div className="bg-white p-6 rounded-2xl border">
            <div className="flex justify-between items-center mb-3 flex-wrap gap-2">
              <div>
                <h2 className="font-bold text-lg">Duty Reports Archive</h2>
                <p className="text-[11px] text-slate-500">Only the reports of the current year are kept. Reports of earlier years are deleted automatically when a new year begins, so print what you need before then.</p>
              </div>
              <div className="flex gap-2">
                <select value={filterYear} onChange={e => setFilterYear(e.target.value)} className="border px-2 py-1 rounded-lg text-xs">
                  {availableYears.map(y => <option key={y} value={y}>{y}</option>)}
                </select>
                <select value={filterMonth} onChange={e => setFilterMonth(e.target.value)} className="border px-2 py-1 rounded-lg text-xs">
                  <option value="">All Months</option>
                  {['01','02','03','04','05','06','07','08','09','10','11','12'].map(m => <option key={m} value={m}>{new Date(2000, Number(m)-1).toLocaleString('default', {month:'long'})}</option>)}
                </select>
              </div>
            </div>
            {(() => {
              let filtered = duties;
              if (filterYear) filtered = filtered.filter((d: any) => d.date?.startsWith(filterYear));
              if (filterMonth) filtered = filtered.filter((d: any) => d.date?.substring(5,7) === filterMonth);
              return filtered.length === 0 ? <p className="text-sm text-slate-500">No reports for this period.</p> : filtered.map((d: any) => (
              <div key={d.id} className="border-b py-3 flex justify-between items-start">
                <div>
                  <p className="font-semibold">{d.date} — {d.teacher_name}</p>
                  <p className="text-xs text-slate-500 mt-1">
                    {d.attendance ? `${d.attendance.length} classes recorded` : 'Legacy format'}
                    {d.tod_comment && ` | TOD: ${d.tod_comment.substring(0, 50)}...`}
                  </p>
                </div>
                <button onClick={() => setPrintReport(d)} className="px-3 py-1.5 bg-indigo-50 text-indigo-600 rounded-lg text-xs font-semibold border border-indigo-200">🖨️ Print</button>
              </div>
            ));
            })()}
          </div>
          )}

          {printReport && <DutyReportPrint report={printReport} onClose={() => setPrintReport(null)} />}
        </div>
        </div>
      </div>
    );
  }

  if (screen === 'teacher') {
    return (
      <div className="min-h-screen bg-slate-100">
        <AppSidebar
          items={teacherMenus}
          activeMenu={activeMenu}
          open={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
          onSelect={(menuId: string) => {
            setActiveMenu(menuId);
            if (window.innerWidth < 1024) setSidebarOpen(false);
          }}
          heading={schoolNameSetting}
          subtitle="Teacher Panel"
          logo={schoolLogo}
          details={user?.name}
        />

        <div className={`min-h-screen transition-[margin] duration-200 ${sidebarOpen ? 'lg:ml-64' : ''}`}>
        <div className="bg-white border-b px-6 py-3 flex justify-between items-center sticky top-0 z-30">
          <div className="flex items-center gap-2">
            <button type="button" aria-label={sidebarOpen ? 'Close navigation' : 'Open navigation'} onClick={() => setSidebarOpen(!sidebarOpen)} className="rounded-lg p-2 text-slate-700 hover:bg-slate-100">
              <Menu size={20} />
            </button>
            <span className="text-sm font-bold">{teacherMenus.find(m => m.id === activeMenu)?.label || 'Teacher Panel'}</span>
            <span className="text-xs text-slate-400">{user?.name}{classTeacherClasses.length > 0 ? ` — Class Teacher: ${myClassesLabel}` : ''}</span>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={() => setShowChangePassword(!showChangePassword)} className="px-2 py-1.5 bg-slate-100 text-slate-700 rounded-lg text-xs font-semibold">🔑</button>
            <button onClick={logout} className="px-3 py-1.5 bg-red-500 text-white rounded-lg text-xs font-semibold">Logout</button>
          </div>
        </div>
        {showChangePassword && (
          <div className="bg-amber-50 border-b border-amber-200 px-6 py-4">
            <div className="max-w-md mx-auto space-y-2">
              <h3 className="font-bold text-sm">Change Password</h3>
              <input type="password" placeholder="Current password" value={oldPass} onChange={e => setOldPass(e.target.value)} className="w-full border px-3 py-2 rounded-xl text-sm" />
              <input type="password" placeholder="New password" value={newPass} onChange={e => setNewPass(e.target.value)} className="w-full border px-3 py-2 rounded-xl text-sm" />
              <input type="password" placeholder="Confirm new password" value={confirmPass} onChange={e => setConfirmPass(e.target.value)} className="w-full border px-3 py-2 rounded-xl text-sm" />
              <div className="flex gap-2">
                <button onClick={changePassword} className="bg-indigo-600 text-white px-4 py-2 rounded-xl text-xs font-semibold">Save New Password</button>
                <button onClick={() => { setShowChangePassword(false); setOldPass(''); setNewPass(''); setConfirmPass(''); }} className="bg-slate-200 text-slate-700 px-4 py-2 rounded-xl text-xs font-semibold">Cancel</button>
              </div>
            </div>
          </div>
        )}
        <div className="p-6 max-w-4xl mx-auto space-y-6">
          {welcomeOpen && <WelcomeBanner name={user?.role === 'teacher' ? formalTitleFor(user?.id || '', user?.name || '', teacherMeta) : (user?.name || '')} onClose={() => setWelcomeOpen(false)} />}

          {activeMenu === 'lesson_plan' && user?.role === 'teacher' && (
            <Suspense fallback={<PageLoading />}><LessonPlan
              teacherName={user?.name || ''}
              assignments={teachingAssignments[user?.id] || []}
              schoolName={schoolNameSetting}
              districtName={districtName}
              schoolLogo={schoolLogo}
            /></Suspense>
          )}

          {SHOW_NOTES_SLIDES && activeMenu === 'notes_slides' && user?.role === 'teacher' && (
            <Suspense fallback={<PageLoading />}><NotesSlides schoolName={schoolNameSetting} teacherName={user?.name || ""} /></Suspense>
          )}

          {activeMenu === 'logbook' && user?.role === 'teacher' && (
            <Suspense fallback={<PageLoading />}><LogBook
              teacherId={user?.id || ''}
              teacherName={user?.name || ''}
              assignments={teachingAssignments[user?.id] || []}
              schoolName={schoolNameSetting}
              districtName={districtName}
              schoolLogo={schoolLogo}
            /></Suspense>
          )}

          {/* Teacher Dashboard */}
          {activeMenu === 'my_timetable' && (<>
          {/* My Teaching Timetable */}
          {(() => {
            try {
              const ttData = JSON.parse(localStorage.getItem('tt_timetableData') || 'null');
              const ttDays = JSON.parse(localStorage.getItem('tt_days') || '["Monday","Tuesday","Wednesday","Thursday","Friday"]');
              const ttSlots = JSON.parse(localStorage.getItem('tt_timeSlots') || '[]');
              const ttSubjects = JSON.parse(localStorage.getItem('tt_subjects') || '[]');
              const ttClasses = JSON.parse(localStorage.getItem('tt_classes') || '[]');
              if (!ttData?.schedule) return null;

              // Find all periods for this teacher
              const myPeriods: { day: string; period: any; cell: any }[] = [];
              Object.keys(ttData.schedule).forEach(classId => {
                ttDays.forEach((day: string) => {
                  Object.keys(ttData.schedule[classId][day] || {}).forEach(periodId => {
                    const cell = ttData.schedule[classId][day][periodId];
                    if (cell && (cell.teacherId === user?.id || cell.secondTeacherId === user?.id)) {
                      myPeriods.push({ day, period: ttSlots.find((s: any) => s.id === periodId), cell: { ...cell, classId } });
                    }
                  });
                });
              });

              if (myPeriods.length === 0) return (
                <div className="bg-white p-6 rounded-2xl border">
                  <h2 className="font-bold text-lg mb-2">📅 My Teaching Timetable</h2>
                  <p className="text-sm text-slate-500">No timetable generated yet or you have no assigned periods. Contact admin.</p>
                </div>
              );

              const activePeriods = ttSlots.filter((s: any) => !s.isBreak);
              const isDoubleStart = (day: string, periodId: string, cell: any) => {
                if (!cell?.isDouble || cell.isDoubleSpan) return false;
                const slotIndex = ttSlots.findIndex((slot: any) => slot.id === periodId);
                const nextSlot = ttSlots[slotIndex + 1];
                if (!nextSlot || nextSlot.isBreak || nextSlot.isActivity) return false;
                return true;
              };
              const isDoubleContinuation = (day: string, periodId: string) => {
                const slotIndex = ttSlots.findIndex((slot: any) => slot.id === periodId);
                const previousSlot = ttSlots[slotIndex - 1];
                if (!previousSlot || previousSlot.isBreak || previousSlot.isActivity) return false;
                return Object.keys(ttData.schedule).some(classId => {
                  const previousCell = ttData.schedule[classId]?.[day]?.[previousSlot.id];
                  return previousCell?.isDouble && !previousCell.isDoubleSpan &&
                    (previousCell.teacherId === user?.id || previousCell.secondTeacherId === user?.id);
                });
              };
              const timetableCounts = ttDays.reduce((totals: { periods: number; sessions: number }, day: string) => {
                ttSlots.forEach((slot: any) => {
                  if (slot.isBreak || slot.isActivity || slot.id === 'act' || isDoubleContinuation(day, slot.id)) return;
                  const entry = myPeriods.find(mp => mp.day === day && mp.period?.id === slot.id);
                  if (!entry) return;
                  totals.sessions += 1;
                  totals.periods += isDoubleStart(day, slot.id, entry.cell) ? 2 : 1;
                });
                return totals;
              }, { periods: 0, sessions: 0 });

              const printMyTimetable = () => {
                const pw = window.open('', '', 'width=1200,height=800');
                if (!pw) return;
                const logo = localStorage.getItem('sms_school_logo') || '';
                const sName = localStorage.getItem('sms_school_name_setting') || 'NAMBAWALA SECONDARY SCHOOL';
                const dName = localStorage.getItem('sms_district_name') || 'RUANGWA DISTRICT COUNCIL';
                const addr = localStorage.getItem('sms_school_address') || 'P.O. Box 51, Ruangwa - Lindi';
                const title = `${formalTitleFor(user?.id || '', user?.name || '', teacherMeta)} Teaching Timetable`;
                let html = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${title}</title><style>${TT_PRINT_CSS}</style></head><body><div class="header">`;
                html += letterheadOpen(getDistrictLogo());
                html += `<div style="font-size:12px;font-weight:700;letter-spacing:1px">${dName}</div><h1>${sName}</h1><div style="font-size:10px;color:#333">${addr}</div><h2>${title}</h2><p>Weekly Teaching Timetable \u2022 Teacher \u2022 A4 Landscape \u2022 ${new Date().toLocaleDateString()}</p>`;
                html += letterheadClose(logo) + `</div>`;
                html += `<table><thead><tr><th style="width:90px">Day / Time</th>`;
                ttSlots.forEach((p: any) => {
                  const time = p.startTime && p.endTime ? `${p.startTime}-${p.endTime}` : '';
                  if (p.isBreak) {
                    const isLunch = p.id === 'lunch' || p.name?.toLowerCase().includes('lunch');
                    const breakName = isLunch ? 'Lunch' : 'Morning Break';
                    const breakTime = time || (isLunch ? '14:30-15:30' : '10:40-11:10');
                    html += `<th class="breakCell"><div>${breakName}</div><div style="font-weight:400;font-size:8px">${breakTime}</div></th>`;
                  } else {
                    html += `<th><div>${p.name}</div><div style="font-weight:400;font-size:8px;opacity:.85">${time}</div></th>`;
                  }
                });
                html += `</tr></thead><tbody>`;
                ttDays.forEach((d: string) => {
                  html += `<tr><td class="dayCol">${d}</td>`;
                  ttSlots.forEach((p: any) => {
                    if (p.isBreak) {
                      const isLunch = p.id === 'lunch' || p.name?.toLowerCase().includes('lunch');
                      const breakName = isLunch ? 'Lunch' : 'Morning Break';
                      html += `<td class="breakCell">${breakName}</td>`;
                      return;
                    }
                    if (isDoubleContinuation(d, p.id)) return;
                    const found = myPeriods.find(mp => mp.day === d && mp.period?.id === p.id);
                    if (!found) { html += `<td></td>`; return; }
                    const sub = ((found.cell.subjectName ? ttSubjects.find((s: any) => s.name === found.cell.subjectName) : undefined) || ttSubjects.find((s: any) => s.id === found.cell.subjectId));
                    const secondSub = ((found.cell.secondSubjectName ? ttSubjects.find((s: any) => s.name === found.cell.secondSubjectName) : undefined) || ttSubjects.find((s: any) => s.id === found.cell.secondSubjectId));
                    const subjectDisplay = found.cell.isCombined && secondSub
                      ? `${ttSubjectCode(sub)}/${ttSubjectCode(secondSub)}`
                      : ttSubjectCode(sub);
                    const cls = ttClasses.find((c: any) => c.id === found.cell.classId);
                    const dbl = isDoubleStart(d, p.id, found.cell);
                    html += `<td${dbl ? ' colspan="2"' : ''}><div class="subject">${subjectDisplay}</div><div class="subteacher">${cls?.name || ''}</div></td>`;
                  });
                  html += `</tr>`;
                });
                html += `</tbody></table><div class="ttfoot">${sName}: ${localStorage.getItem('sms_school_motto') || 'Honor All Build Together'}</div>${TT_FIT_SCRIPT}</body></html>`;
                pw.document.write(html);
                pw.document.close();
                setTimeout(() => { pw.focus(); pw.print(); }, 500);
              };

              return (
                <div className="bg-white p-6 rounded-2xl border">
                  <div className="flex justify-between items-center mb-4">
                    <h2 className="font-bold text-lg">📅 My Teaching Timetable</h2>
                    <button onClick={printMyTimetable} className="px-4 py-2 bg-slate-900 text-white rounded-xl text-xs font-semibold">🖨️ Print My Timetable</button>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs border-collapse border border-slate-300">
                      <thead>
                        <tr className="bg-slate-100">
                          <th className="border border-slate-300 p-2 text-left">Time</th>
                          {ttDays.map((d: string) => <th key={d} className="border border-slate-300 p-2">{d}</th>)}
                        </tr>
                      </thead>
                      <tbody>
                        {ttSlots.map((p: any) => {
                          if (p.isBreak) return (
                            <tr key={p.id} className="bg-slate-50">
                              <td className="border border-slate-300 p-1 text-xs font-bold">{p.name}</td>
                              <td colSpan={ttDays.length} className="border border-slate-300 p-1 text-center text-slate-400 text-xs italic">☕ {p.name}</td>
                            </tr>
                          );
                          if (p.isActivity || p.id === 'act' || p.name?.trim().toLowerCase() === 'activity') return (
                            <tr key={p.id} className="bg-indigo-50">
                              <td className="border border-slate-300 p-1 text-xs font-bold">Activity<br/><span className="text-[10px] text-slate-400">{p.startTime}-{p.endTime}</span></td>
                              <td colSpan={ttDays.length} className="border border-slate-300 p-1 text-center text-indigo-700 text-xs font-bold">Activity</td>
                            </tr>
                          );
                          return (
                            <tr key={p.id}>
                              <td className="border border-slate-300 p-1 font-bold text-xs whitespace-nowrap">{p.name}<br/><span className="text-[10px] text-slate-400">{p.startTime}-{p.endTime}</span></td>
                              {ttDays.map((d: string) => {
                                if (isDoubleContinuation(d, p.id)) return null;
                                const found = myPeriods.find(mp => mp.day === d && mp.period?.id === p.id);
                                if (!found) return <td key={d} className="border border-slate-300 p-1 text-center text-slate-300">—</td>;
                                const sub = ((found.cell.subjectName ? ttSubjects.find((s: any) => s.name === found.cell.subjectName) : undefined) || ttSubjects.find((s: any) => s.id === found.cell.subjectId));
                                const secondSub = ((found.cell.secondSubjectName ? ttSubjects.find((s: any) => s.name === found.cell.secondSubjectName) : undefined) || ttSubjects.find((s: any) => s.id === found.cell.secondSubjectId));
                                const subjectDisplay = found.cell.isCombined && secondSub
                                  ? `${ttSubjectCode(sub)}/${ttSubjectCode(secondSub)}`
                                  : ttSubjectCode(sub);
                                const cls = ttClasses.find((c: any) => c.id === found.cell.classId);
                                const doubleSpan = isDoubleStart(d, p.id, found.cell);
                                return (
                                  <td key={d} rowSpan={doubleSpan ? 2 : undefined} className="border border-slate-300 p-1 text-center bg-indigo-50">
                                    <div className="font-bold text-indigo-800">{subjectDisplay}</div>
                                    <div className="text-[10px] text-slate-600">{cls?.name}</div>
                                  </td>
                                );
                              })}
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                  <p className="text-xs text-slate-400 mt-2">{timetableCounts.periods} teaching periods per week ({timetableCounts.sessions} sessions)</p>
                </div>
              );
            } catch { return null; }
          })()}

          </>)}

          {/* Student Registration (only for class teachers) */}
          {activeMenu === 'students' && classTeacherClasses.length > 0 && (() => {
            const myClass = classFor('students');
            if (!myClass) return classPicker('students');
            return (
            <div className="bg-white p-6 rounded-2xl border">
                {classSwitcher('students')}
                <div className="flex items-center justify-between mb-2">
                  <h2 className="font-bold text-lg">Register Students — {displayClass(myClass)}</h2>
                  {studentSaveStatus && <span role="status" className={`text-xs font-medium ${studentSaveStatus === 'Saved' ? 'text-emerald-700' : studentSaveStatus.startsWith('Not saved') ? 'text-red-600' : 'text-amber-600'}`}>{studentSaveStatus}</span>}
                </div>
                <p className="text-xs text-slate-500 mb-4">Register students for this class. Student records remain here until you delete them.</p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-4">
                <input placeholder="Student full name" value={newStudentName} onChange={e => setNewStudentName(e.target.value.toLocaleUpperCase())} style={{ textTransform: 'uppercase' }} className="border px-3 py-2.5 rounded-xl" />
                <div className="flex gap-2">
                  {(['female', 'male'] as const).map(gender => (
                    <button key={gender} type="button" aria-pressed={newStudentGender === gender} onClick={() => { setNewStudentGender(gender); setStudentRegistrationError(''); }} className={`flex-1 border rounded-xl px-3 py-2.5 text-sm font-medium ${newStudentGender === gender ? 'border-indigo-600 bg-indigo-50 text-indigo-700' : 'border-slate-200 text-slate-600'}`}>
                      {gender === 'female' ? 'Female' : 'Male'}
                    </button>
                  ))}
                </div>
                <div className="md:col-span-2">
                  <button onClick={async () => {
                  const name = newStudentName.trim().replace(/\s+/g, ' ').toLocaleUpperCase();
                  if (!name) { setStudentRegistrationError('Enter the student’s name.'); return; }
                  if (!newStudentGender) { setStudentRegistrationError('Select Female or Male.'); return; }
                  if ((students[myClass] || []).some(student => student.name.trim().replace(/\s+/g, ' ').toLocaleLowerCase() === name.toLocaleLowerCase())) {
                    setStudentRegistrationError('A student with this name is already registered in this class.');
                    return;
                  }
                  setStudentRegistrationError('');
                  const newStudent = {
                    id: typeof crypto !== 'undefined' && crypto.randomUUID
                      ? crypto.randomUUID()
                      : `student-${Date.now()}-${Math.random().toString(36).slice(2)}`,
                    name,
                    gender: newStudentGender,
                    subjects: [...ALL_SUBJECTS],
                    updatedAt: new Date().toISOString()
                  };
                  persistStudents({ ...students, [myClass]: [...(students[myClass] || []), newStudent] });

                  await loadData();
                  setNewStudentName('');
                  setNewStudentGender('');
                }} className="bg-indigo-600 text-white px-4 py-2.5 rounded-xl font-semibold">Add Student</button>
                  {studentRegistrationError && <p role="alert" className="mt-2 text-sm text-red-600">{studentRegistrationError}</p>}
                </div>
              </div>
              <div>
                <h3 className="font-bold text-sm mb-2">Students in {displayClass(myClass)} ({(students[myClass] || []).length})</h3>
                {(students[myClass] || []).length > 8 && (
                  <input value={studentSearch} onChange={e => setStudentSearch(e.target.value)} placeholder="Search student name..." className="w-full border px-3 py-2 rounded-xl text-sm mb-2" />
                )}
                {(students[myClass] || []).length === 0 ? <p className="text-sm text-slate-500">No students registered yet.</p> :
                  <div className="space-y-1.5">
                    {(students[myClass] || []).map((s, i) => ({ s, i })).filter(({ s }) => !studentSearch.trim() || String(s.name).toLowerCase().includes(studentSearch.trim().toLowerCase())).map(({ s, i }) => {
                      const sid = String(s.id || i);
                      const showDetails = !!openStudentIds[sid] || editingStudentId === s.id;
                      return (
                      <div key={s.id || i} className="border rounded-xl px-3 py-2">
                        <div className="flex justify-between items-center gap-2">
                          <button type="button" onClick={() => setOpenStudentIds(prev => ({ ...prev, [sid]: !prev[sid] }))} aria-expanded={showDetails} className="flex-1 min-w-0 flex items-center gap-2 text-left">
                            <span className={`text-slate-400 text-[10px] transition-transform ${showDetails ? 'rotate-90' : ''}`}>▶</span>
                            <span className="font-semibold text-sm truncate">{i + 1}. {s.name}</span>
                            <span className={`shrink-0 inline-flex rounded-full px-2 py-0.5 text-[10px] font-semibold ${s.gender ? 'bg-slate-100 text-slate-600' : 'bg-amber-100 text-amber-800'}`}>
                              {s.gender ? (s.gender === 'female' ? 'Female' : 'Male') : 'Gender not set'}
                            </span>
                          </button>
                          <div className="flex gap-2 shrink-0">
                            <button onClick={() => { setOpenStudentIds(prev => ({ ...prev, [sid]: true })); beginStudentEdit(s); }} className="text-indigo-600 text-xs font-bold hover:text-indigo-800">Edit</button>
                            <button onClick={() => { if (window.confirm(`Are you sure you want to remove ${s.name} from ${displayClass(myClass)}?`)) removeStudent(myClass, s); }} className="text-red-500 text-xs font-bold hover:text-red-700">✕</button>
                          </div>
                        </div>
                        {showDetails && (<div className="mt-2">
                        {editingStudentId === s.id ? (
                          <div className="mt-3 space-y-3 rounded-lg bg-slate-50 p-3">
                            <label className="block text-xs font-semibold text-slate-600">
                              Student name
                              <input value={editStudentName} onChange={e => setEditStudentName(e.target.value)} className="mt-1 w-full border px-3 py-2 rounded-lg text-sm font-normal" />
                            </label>
                            <div>
                              <p className="text-xs font-semibold text-slate-600 mb-1">Gender</p>
                              <div className="flex gap-2">
                                {(['female', 'male'] as const).map(gender => (
                                  <button key={gender} type="button" aria-pressed={editStudentGender === gender} onClick={() => { setEditStudentGender(gender); setStudentEditError(''); }} className={`flex-1 border rounded-lg px-3 py-2 text-sm ${editStudentGender === gender ? 'border-indigo-600 bg-indigo-50 text-indigo-700' : 'border-slate-200 bg-white text-slate-600'}`}>
                                    {gender === 'female' ? 'Female' : 'Male'}
                                  </button>
                                ))}
                              </div>
                            </div>
                            <fieldset>
                              <legend className="text-xs font-semibold text-slate-600 mb-1">Subjects</legend>
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1">
                                {ALL_SUBJECTS.map(subject => {
                                  const selected = editStudentSubjects.includes(subject);
                                  const blocked = selected && hasStudentSubjectMarks(myClass, s.name, subject);
                                  return (
                                    <label key={subject} className={`flex items-center gap-2 rounded border bg-white px-2 py-1.5 text-xs ${blocked ? 'text-slate-400' : 'text-slate-700'}`}>
                                      <input
                                        type="checkbox"
                                        checked={selected}
                                        onChange={() => {
                                          if (selected && blocked) {
                                            setStudentEditError(`This student already has results in ${subject}. Results are kept. Ask the admin to remove those results first if you really want to remove the subject.`);
                                            return;
                                          }
                                          setStudentEditError('');
                                          setEditStudentSubjects(current => selected
                                            ? current.filter(item => item !== subject)
                                            : [...current, subject]);
                                        }}
                                      />
                                      <span>{subject}</span>
                                      {blocked && <span className="ml-auto text-[10px]">Has results</span>}
                                    </label>
                                  );
                                })}
                              </div>
                            </fieldset>
                            {studentEditError && <p role="alert" className="text-sm text-red-600">{studentEditError}</p>}
                            <div className="flex justify-end gap-2">
                              <button onClick={() => { setEditingStudentId(''); setStudentEditError(''); }} disabled={studentEditSaving} className="rounded-lg border px-3 py-2 text-xs font-semibold text-slate-600 disabled:opacity-50">Cancel</button>
                              <button onClick={() => void saveStudentEdit(myClass, s)} disabled={studentEditSaving} className="rounded-lg bg-indigo-600 px-3 py-2 text-xs font-semibold text-white disabled:opacity-50">{studentEditSaving ? 'Saving…' : 'Save'}</button>
                            </div>
                          </div>
                        ) : (
                          <>
                            <div className="flex flex-wrap gap-1">
                              {ALL_SUBJECTS.map(sub => (
                                <button key={sub} onClick={() => toggleStudentSubject(myClass, s, sub)} className={`px-2 py-0.5 rounded text-[10px] font-semibold border ${s.subjects.includes(sub) ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-slate-100 text-slate-400 border-slate-200 line-through'}`}>
                                  {s.subjects.includes(sub) ? '✓' : '✕'} {sub}
                                </button>
                              ))}
                            </div>
                            <p className="text-[10px] text-slate-400 mt-1">{s.subjects.length} subjects</p>
                          </>
                        )}
                        </div>)}
                      </div>
                      );
                    })}
                  </div>
                }
              </div>
            </div>
            );
          })()}

          {/* Behavior Assessment */}
          {activeMenu === 'behavior' && classTeacherClasses.length > 0 && (() => {
            const myClass = classFor('behavior');
            if (!myClass) return classPicker('behavior');
            return (
            <div className="bg-white p-6 rounded-2xl border">
              {classSwitcher('behavior')}
              <h2 className="font-bold text-lg mb-2">📋 Student Behavior Assessment — {displayClass(myClass)}</h2>
              <p className="text-xs text-slate-500 mb-2">Assess each student's behavior. This appears on their report card.</p>
              <div className="mb-4 flex flex-wrap items-center gap-2">
                <label className="cursor-pointer rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-50">
                  ♻️ Restore behavior from backup file
                  <input type="file" accept=".json,application/json" className="hidden" onChange={async e => {
                    const file = e.target.files?.[0]; e.target.value = '';
                    if (!file) return;
                    try {
                      const parsed = JSON.parse(await file.text());
                      const source = parsed?.data?.sms_behavior ?? parsed?.sms_behavior ?? parsed?.data ?? parsed;
                      if (!source || typeof source !== 'object') throw new Error('no behavior');
                      const names = new Set(Object.values(students).flat().map((x: any) => x.name));
                      let restored = 0;
                      setBehaviorData(prev => {
                        const next = { ...prev };
                        Object.entries(source as Record<string, Record<string, string>>).forEach(([name, ratings]) => {
                          if (!names.has(name) || !ratings || typeof ratings !== 'object') return;
                          const merged = { ...(ratings as Record<string, string>), ...(next[name] || {}) };
                          if (JSON.stringify(merged) !== JSON.stringify(next[name] || {})) { next[name] = merged; restored++; }
                        });
                        return next;
                      });
                      setTimeout(() => alert(restored > 0 ? `Behavior restored for ${restored} students.` : 'No behavior found in that file for the students currently registered.'), 50);
                    } catch { alert('Could not read that file. Choose the backup (.json) file downloaded before promotion.'); }
                  }} />
                </label>
                <span className="text-[10px] text-slate-400">Fills only what is empty; existing ratings are not overwritten.</span>
              </div>
              {(students[myClass] || []).length === 0 ? <p className="text-sm text-slate-500">No students registered. Register students first.</p> :
                <div className="space-y-2">
                  {[...(students[myClass] || [])].sort((a, b) => a.name.localeCompare(b.name)).map((s, i) => {
                    const done = BEHAVIOR_CATEGORIES.filter(cat => !!behaviorData[s.name]?.[cat]).length;
                    const assessed = done === BEHAVIOR_CATEGORIES.length;
                    const bid = myClass + '|' + s.name;
                    const open = !!openBehaviorIds[bid];
                    return (
                    <div key={s.name + i} className="border rounded-xl overflow-hidden">
                      <button type="button" onClick={() => setOpenBehaviorIds(prev => ({ ...prev, [bid]: !prev[bid] }))}
                        className="w-full flex items-center justify-between gap-2 p-3 text-left hover:bg-slate-50">
                        <span className="font-bold text-sm">{i + 1}. {s.name}</span>
                        <span className="flex items-center gap-2 shrink-0">
                          {!open && (assessed
                            ? <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-green-100 text-green-700">Assessed</span>
                            : <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-red-100 text-red-600">Not assessed{done > 0 ? ` (${done}/${BEHAVIOR_CATEGORIES.length})` : ''}</span>)}
                          <span className="text-slate-400 text-xs">{open ? '▲' : '▼'}</span>
                        </span>
                      </button>
                      {open && (
                        <div className="p-3 pt-0 border-t bg-slate-50/50">
                          <div className="flex items-center gap-2 py-2">
                            {assessed
                              ? <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-green-100 text-green-700">Assessed</span>
                              : <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-red-100 text-red-600">Not assessed ({done}/{BEHAVIOR_CATEGORIES.length})</span>}
                          </div>
                          <div className="grid grid-cols-2 md:grid-cols-5 gap-1">
                            {BEHAVIOR_CATEGORIES.map(cat => (
                              <div key={cat}>
                                <label className="text-[9px] text-slate-500 block">{cat}</label>
                                <select value={behaviorData[s.name]?.[cat] || ''} onChange={e => setBehavior(s.name, cat, e.target.value)} className="w-full border px-1 py-1 rounded text-[10px]">
                                  <option value="">--</option>
                                  {BEHAVIOR_RATINGS.map(r => <option key={r} value={r}>{r}</option>)}
                                </select>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                    );
                  })}
                </div>
              }
              <p className="text-xs text-emerald-600 mt-3 font-semibold">✅ Changes saved automatically</p>
            </div>
            );
          })()}

          {/* Exams & Score Entry */}
          {activeMenu === 'exams' && (
          <div className="bg-white p-6 rounded-2xl border">
            <h2 className="font-bold text-lg mb-4">📝 Exams & Score Entry</h2>

            {/* Assigned exams remain available for printing after their deadlines. */}
            {activeTeacherExams.length === 0 ? (
              <p className="text-sm text-slate-500 italic">{noActiveExamMessage()}</p>
            ) : (
              <div className="space-y-3 mb-4">
                {activeTeacherExams.map((ex: any) => {
                  const deadline = getTeacherDeadline(ex, user?.id);
                  const timeLeft = getTimeRemaining(deadline);
                  const isSelected = selectedExam?.id === ex.id;

                  return (
                    <div key={ex.id} className={`border rounded-xl p-4 cursor-pointer transition-all ${isSelected ? 'border-indigo-500 bg-indigo-50' : 'border-slate-200 hover:border-indigo-300'}`} onClick={() => {
                      if (!confirmExamEntrySwitch()) return;
                      setSelectedExam(isSelected ? null : ex);
                      setExamScoreClass('');
                      setExamScoreSubject('');
                      resetExamMarkEntry();
                    }}>
                      <div className="flex justify-between items-center">
                        <div>
                          <p className="font-bold">{ex.name}</p>
                          <p className="text-xs text-slate-500">{ex.term} {examYearOf(ex)}</p>
                        </div>
                        <div className="text-right">
                          <p className="text-xs font-semibold text-amber-600">⏰ {timeLeft}</p>
                          <p className="text-[10px] text-slate-400">Deadline: {formatExamDeadline(deadline)}</p>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Score entry form when an assigned exam is selected */}
            {selectedExam && teacherHasExamAssignment(selectedExam, user?.id) && (() => {
              const myAssignments = teachingAssignments[user?.id] || [];
              const myClasses = getTeacherClasses(user?.id);
              const mySubjectsForClass = examScoreClass ? getTeacherSubjectsForClass(user?.id, examScoreClass) : [];
              const examOpen = isExamOpen(selectedExam, user?.id);
              const practicalModeEligible = [3, 4].includes(classLevel(examScoreClass) || 0) && isPracticalSubject(examScoreSubject);
              const selectedSavedScores = scores.filter((score: any) =>
                score.exam_id === selectedExam.id &&
                score.class_name === examScoreClass &&
                score.subject === examScoreSubject
              );
              const savedPracticalMode = practicalModeFromScores(selectedSavedScores);
              const effectivePracticalMode = savedPracticalMode ?? examPracticalModeChoice;

              return (
              <div className="border-t pt-4 mt-4">
                <h3 className="font-bold mb-3">{examOpen ? 'Enter Scores' : 'Saved Scores'} — {selectedExam.name}</h3>
                {!examOpen && <p className="mb-3 rounded-lg bg-amber-50 p-2 text-xs text-amber-700">The deadline has passed. Score entry is read-only; saved marks can still be printed.</p>}

                {myAssignments.length === 0 ? (
                  <p className="text-sm text-amber-600 bg-amber-50 p-3 rounded-xl">⚠️ No classes assigned to you yet. Contact admin to assign your teaching classes and subjects.</p>
                ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-4">
                  <div>
                    <label className="text-xs font-semibold text-slate-500 uppercase mb-1 block">Class (Your assigned classes)</label>
                    <select value={examScoreClass} onChange={e => {
                      if (!confirmExamEntrySwitch()) return;
                      setExamScoreClass(e.target.value);
                      setExamScoreSubject('');
                      resetExamMarkEntry();
                    }} className="w-full border px-3 py-2.5 rounded-xl">
                      <option value="">-- Select Class --</option>
                      {myClasses.map(c => <option key={c} value={c}>{displayClass(c)}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-500 uppercase mb-1 block">Subject</label>
                    {mySubjectsForClass.length === 1 ? (
                      <div className="border px-3 py-2.5 rounded-xl bg-slate-50 font-semibold text-sm">{mySubjectsForClass[0]}</div>
                    ) : mySubjectsForClass.length > 1 ? (
                      <select value={examScoreSubject} onChange={e => {
                        if (!confirmExamEntrySwitch()) return;
                        setExamScoreSubject(e.target.value);
                        resetExamMarkEntry();
                      }} className="w-full border px-3 py-2.5 rounded-xl">
                        <option value="">-- Select Subject --</option>
                        {mySubjectsForClass.map(s => <option key={s}>{s}</option>)}
                      </select>
                    ) : (
                      <div className="border px-3 py-2.5 rounded-xl bg-slate-50 text-slate-400 text-sm italic">
                        {examScoreClass ? 'No subjects assigned for this class' : 'Select a class first'}
                      </div>
                    )}
                  </div>
                </div>
                )}

                {practicalModeEligible && examScoreClass && examScoreSubject && (
                  <fieldset className="mb-4 rounded-xl border border-slate-200 p-3">
                    <legend className="px-1 text-sm font-semibold">Does this subject have a practical for this exam?</legend>
                    <div className="flex flex-wrap gap-5">
                      <label className="flex items-center gap-2 text-sm">
                        <input
                          type="radio"
                          name="exam-practical-mode"
                          checked={effectivePracticalMode === true}
                          disabled={savedPracticalMode === false || !examOpen}
                          onChange={() => { setExamPracticalModeChoice(true); setExamScores({}); setExamPracticalScores({}); }}
                        />
                        Yes
                      </label>
                      <label className="flex items-center gap-2 text-sm">
                        <input
                          type="radio"
                          name="exam-practical-mode"
                          checked={effectivePracticalMode === false}
                          disabled={savedPracticalMode === true || !examOpen}
                          onChange={() => { setExamPracticalModeChoice(false); setExamScores({}); setExamPracticalScores({}); }}
                        />
                        No
                      </label>
                    </div>
                    {savedPracticalMode === true && <p className="mt-2 text-xs text-amber-700">Practical marks are already saved for this exam, so the mode cannot be changed to No.</p>}
                    {savedPracticalMode === false && <p className="mt-2 text-xs text-amber-700">Single marks are already saved for this exam, so practical mode cannot be enabled.</p>}
                    {effectivePracticalMode === null && <p className="mt-2 text-xs text-slate-500">Choose Yes or No before entering marks.</p>}
                  </fieldset>
                )}

                {examScoreClass && examScoreSubject && (() => {
                  const savedRows = selectedSavedScores.filter((score: any) =>
                    score.score !== null && score.score !== undefined && score.score !== ''
                  );
                  if (savedRows.length === 0) return null;
                  const pendingChanges = hasUnsavedExamMarkChanges();
                  return (
                    <div className="mb-4">
                      <button onClick={printScoreSheet} className="rounded-xl border border-slate-400 bg-white px-4 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50">
                        Print Score Sheet
                      </button>
                      {pendingChanges && <p className="mt-1 text-xs text-amber-700">Unsaved marks are not included. Save first to include them.</p>}
                    </div>
                  );
                })()}

                {/* Student score table */}
                {examOpen && examScoreClass && examScoreSubject && (!practicalModeEligible || effectivePracticalMode !== null) && (() => {
                  const subjectStudents = sortStudentsForMarkEntry(examRoster(examScoreClass, selectedExam)
                    .filter(student => student.subjects.includes(examScoreSubject)));
                  return (
                  <div>
                    {subjectStudents.length === 0 ? (
                      <p className="text-sm text-slate-500">No students taking {examScoreSubject} in {displayClass(examScoreClass)}.</p>
                    ) : (
                      <>
                        <p className="text-xs text-slate-500 mb-2">{subjectStudents.length} students taking {examScoreSubject} in {displayClass(examScoreClass)}</p>
                        {effectivePracticalMode ? (
                        <div className="overflow-x-auto">
                          <table className="min-w-[640px] w-full table-fixed border text-[11px] sm:text-sm">
                            <colgroup>
                              <col style={{ width: '6%' }} />
                              <col style={{ width: '26%' }} />
                              <col style={{ width: '14%' }} />
                              <col style={{ width: '14%' }} />
                              <col style={{ width: '12%' }} />
                              <col style={{ width: '11%' }} />
                              <col style={{ width: '17%' }} />
                            </colgroup>
                            <thead>
                              <tr className="bg-slate-100 border-b">
                                <th className="px-1 py-2 text-center">#</th>
                                <th className="px-1 py-2 text-left">Student</th>
                                <th className="px-1 py-2 text-center">Theory /100</th>
                                <th className="px-1 py-2 text-center">Practical /50</th>
                                <th className="px-1 py-2 text-center">Final %</th>
                                <th className="px-1 py-2 text-center text-[10px] sm:text-sm">Grade</th>
                                <th className="px-1 py-2 text-left text-[10px] sm:text-sm">Remarks</th>
                              </tr>
                            </thead>
                            <tbody>
                              {subjectStudents.map((student, i) => {
                                const studentName = student.name;
                                const existing = selectedSavedScores.find((score: any) => score.student_name === studentName);
                                const values = examPracticalScores[studentName] || {
                                  theory: existing?.theory_score == null ? '' : String(existing.theory_score),
                                  practical: existing?.practical_score == null ? '' : String(existing.practical_score)
                                };
                                const theory = Number(values.theory);
                                const practical = Number(values.practical);
                                const theoryValid = values.theory !== '' && Number.isFinite(theory) && theory >= 0 && theory <= THEORY_MAX;
                                const practicalValid = values.practical !== '' && Number.isFinite(practical) && practical >= 0 && practical <= PRACTICAL_MAX;
                                const final = theoryValid && practicalValid ? practicalFinalPercentage(theory, practical) : null;
                                const details = final === null
                                  ? { grade: '-', remark: '-' }
                                  : evaluateMark(String(final), 100);
                                const partial = (values.theory === '' && values.practical !== '') ||
                                  (values.theory !== '' && values.practical === '');
                                return (
                                  <tr key={student.id || `${studentName}-${i}`} className="border-b">
                                    <td className="px-1 py-2 text-center text-slate-400">{i + 1}</td>
                                    <td className="break-words px-1 py-2 font-medium">
                                      {studentName.trim().replace(/\s+/g, ' ')}
                                      {!student.gender && <span className="mt-0.5 block text-[9px] font-normal text-amber-700">Gender not set</span>}
                                    </td>
                                    <td className="px-1 py-1">
                                      <input type="number" min={0} max={THEORY_MAX} value={values.theory}
                                        onChange={event => setExamPracticalScores(previous => ({ ...previous, [studentName]: { ...values, theory: event.target.value } }))}
                                        className={`w-full min-w-0 rounded border px-1 py-1 text-center ${values.theory !== '' && !theoryValid ? 'border-red-500' : ''}`}
                                        aria-label={`Theory for ${studentName}`} />
                                      {values.theory !== '' && !theoryValid && <span className="block text-[9px] text-red-600">0–{THEORY_MAX}</span>}
                                    </td>
                                    <td className="px-1 py-1">
                                      <input type="number" min={0} max={PRACTICAL_MAX} value={values.practical}
                                        onChange={event => setExamPracticalScores(previous => ({ ...previous, [studentName]: { ...values, practical: event.target.value } }))}
                                        className={`w-full min-w-0 rounded border px-1 py-1 text-center ${values.practical !== '' && !practicalValid ? 'border-red-500' : ''}`}
                                        aria-label={`Practical for ${studentName}`} />
                                      {values.practical !== '' && !practicalValid && <span className="block text-[9px] text-red-600">0–{PRACTICAL_MAX}</span>}
                                    </td>
                                    <td className="px-1 py-2 text-center font-semibold">{final === null ? '-' : `${final.toFixed(1)}%`}</td>
                                    <td className="px-1 py-2 text-center font-semibold">{details.grade}</td>
                                    <td className="break-words px-1 py-2 text-[10px] leading-tight sm:text-xs">
                                      {details.remark}
                                      {partial && <span className="block text-[9px] font-normal text-amber-700">Enter both marks; this row will not be saved.</span>}
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                        ) : (
                        <table className="w-full table-fixed border text-[11px] sm:text-sm">
                          <colgroup>
                            <col style={{ width: '5%' }} />
                            <col style={{ width: '28%' }} />
                            <col style={{ width: '15%' }} />
                            <col style={{ width: '11%' }} />
                            <col style={{ width: '12%' }} />
                            <col style={{ width: '29%' }} />
                          </colgroup>
                          <thead>
                            <tr className="bg-slate-100 border-b">
                              <th className="text-center px-1 py-2">#</th>
                              <th className="text-left px-1 py-2">Student</th>
                              <th className="text-center px-1 py-2">Mark</th>
                              <th className="text-center px-1 py-2 text-[10px] sm:text-sm">Max</th>
                              <th className="text-center px-1 py-2 text-[10px] sm:text-sm">Grade</th>
                              <th className="text-left px-1 py-2 text-[10px] sm:text-sm">Remarks</th>
                            </tr>
                          </thead>
                          <tbody>
                            {subjectStudents.map((student, i) => {
                              const studentName = student.name;
                              const existing = scores.find((sc: any) => sc.exam_id === selectedExam.id && sc.student_name === studentName && sc.class_name === examScoreClass && sc.subject === examScoreSubject);
                              const maxScore = Number(existing?.max_score) || 100;
                              const rawScore = examScores[studentName] ?? (existing ? String(existing.score) : '');
                              const markDetails = evaluateMark(rawScore, maxScore);
                              return (
                                <tr key={student.id || `${studentName}-${i}`} className="border-b">
                                  <td className="px-1 py-2 text-center text-slate-400">{i + 1}</td>
                                  <td className="break-words px-1 py-2 font-medium">
                                    {studentName.trim().replace(/\s+/g, ' ')}
                                    {!student.gender && <span className="mt-0.5 block text-[9px] font-normal text-amber-700">Gender not set</span>}
                                  </td>
                                  <td className="px-1 py-1">
                                    <input
                                      type="number"
                                      min={0}
                                      max={maxScore}
                                      value={rawScore}
                                      onChange={e => setExamScores(prev => ({ ...prev, [studentName]: e.target.value }))}
                                      className={`w-full min-w-0 rounded border px-1 py-1 text-center ${markDetails.invalid ? 'border-red-500' : ''}`}
                                      aria-label={`Mark for ${studentName}`}
                                    />
                                    {markDetails.invalid && <span className="block text-[9px] leading-tight text-red-600">0–{maxScore}</span>}
                                  </td>
                                  <td className="px-1 py-2 text-center text-slate-500">{maxScore}</td>
                                  <td className="px-1 py-2 text-center font-semibold">
                                    {markDetails.grade}
                                  </td>
                                  <td className="break-words px-1 py-2 text-[10px] leading-tight sm:text-xs">
                                    {markDetails.remark}
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                        )}
                        <button onClick={saveExamScores} disabled={loading} className="mt-4 bg-indigo-600 text-white px-6 py-2.5 rounded-xl font-semibold disabled:opacity-50 w-full">
                          {loading ? 'Saving...' : `Save All Scores — ${selectedExam.name}`}
                        </button>
                      </>
                    )}
                  </div>
                  );
                })()}
              </div>
            );
            })()}

            {/* My submitted scores */}
            <div className="mt-6 border-t pt-4">
              <h3 className="font-bold mb-2">My Submitted Scores</h3>
              {scores.filter((s: any) => (s.teacher_id === user?.id || (!s.teacher_id && s.teacher_name === user?.name)) && exams.some((ex: any) => ex.id === s.exam_id && isExamOpen(ex, user?.id))).length === 0 ? <p className="text-sm text-slate-500">No scores yet.</p> : <div className="overflow-x-auto"><table className="w-full text-sm"><thead><tr className="border-b text-slate-500 text-left"><th className="py-2">Student</th><th>Class</th><th>Subject</th><th>Score</th><th>Exam</th></tr></thead><tbody>{scores.filter((s: any) => (s.teacher_id === user?.id || (!s.teacher_id && s.teacher_name === user?.name)) && exams.some((ex: any) => ex.id === s.exam_id && isExamOpen(ex, user?.id))).map((s: any) => (<tr key={s.id} className="border-b border-slate-100"><td className="py-2">{s.student_name}</td><td>{s.class_name}</td><td>{s.subject}</td><td>{s.score}/{s.max_score}</td><td>{s.exam_name || s.term}</td></tr>))}</tbody></table></div>}
            </div>
          </div>
          )}

          {activeMenu === 'duty' && (
            <TeacherDutyForm teacherName={user?.name || ''} onSubmit={saveDuty} loading={loading} />
          )}

          {activeMenu === 'settings' && (
            <div className="bg-white p-6 rounded-2xl border">
              <h2 className="font-bold text-lg mb-4">My Account</h2>
              <p className="text-sm text-slate-600 mb-4">Name: <strong>{user?.name}</strong> | Username: <strong>{user?.username}</strong></p>
              <p className="text-sm text-slate-600 mb-4">Subjects: <strong>{(user?.subjects || []).join(', ') || 'None'}</strong></p>
              {classTeacherClasses.length > 0 && <p className="text-sm text-slate-600 mb-4">Class Teacher of: <strong>{myClassesLabel}</strong></p>}
              <button onClick={() => setShowChangePassword(true)} className="bg-indigo-600 text-white px-4 py-2 rounded-xl text-sm font-semibold">🔑 Change Password</button>
            </div>
          )}

          {printReport && <DutyReportPrint report={printReport} onClose={() => setPrintReport(null)} />}
        </div>
        </div>
      </div>
    );
  }

  // PARENT SCREEN
  if (screen === 'parent') {
    // Find student linked to this parent
    const parentPhone = user?.username || '';
    let parentStudentName = user?.studentName || '';
    let parentStudentClass = user?.studentClass || '';
    const linkedStudent = Object.entries(students).flatMap(([cls, list]) =>
      list.filter(student =>
        (user?.studentId && student.id === user.studentId) ||
        (parentStudentName && (!parentStudentClass || parentStudentClass === cls) &&
          (student.name === parentStudentName || student.previousNames?.includes(parentStudentName))) ||
        (!parentStudentName && student.phone === parentPhone)
      ).map(student => ({ cls, student }))
    )[0];
    if (linkedStudent) {
      parentStudentName = linkedStudent.student.name;
      parentStudentClass = linkedStudent.cls;
    }

    const parentMenus = [
      { id: 'report_cards', label: 'Report Cards', icon: FileText },
      { id: 'inbox', label: `Inbox (${messages.filter((m: any) => m.targetPhones?.includes(parentPhone)).length})`, icon: Mail },
      { id: 'settings', label: 'My Account', icon: Settings },
    ];

    // Get available exams (only released terms)
    const parentExams = exams;

    return (
      <div className="min-h-screen bg-slate-100">
        <AppSidebar
          items={parentMenus}
          activeMenu={activeMenu}
          open={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
          onSelect={(menuId: string) => {
            setActiveMenu(menuId);
            if (window.innerWidth < 1024) setSidebarOpen(false);
          }}
          heading="Parent Portal"
          subtitle={parentStudentName}
        />

        <div className={`min-h-screen transition-[margin] duration-200 ${sidebarOpen ? 'lg:ml-64' : ''}`}>
          <div className="bg-white border-b px-6 py-3 flex justify-between items-center sticky top-0 z-30">
            <div className="flex min-w-0 items-center gap-2">
              <button type="button" aria-label={sidebarOpen ? 'Close navigation' : 'Open navigation'} onClick={() => setSidebarOpen(!sidebarOpen)} className="shrink-0 rounded-lg p-2 text-slate-700 hover:bg-slate-100">
                <Menu size={20} />
              </button>
              <span className="truncate text-sm font-bold">Parent: {user?.name}</span>
              <span className="text-xs text-slate-400 ml-2">Student: {parentStudentName} ({parentStudentClass})</span>
            </div>
            <button onClick={logout} className="px-3 py-1.5 bg-red-500 text-white rounded-lg text-xs font-semibold">Logout</button>
          </div>

          {showChangePassword && (
            <div className="bg-amber-50 border-b border-amber-200 px-6 py-4">
              <div className="max-w-md mx-auto space-y-2">
                <h3 className="font-bold text-sm">Change Password</h3>
                <input type="password" placeholder="Current password" value={oldPass} onChange={e => setOldPass(e.target.value)} className="w-full border px-3 py-2 rounded-xl text-sm" />
                <input type="password" placeholder="New password" value={newPass} onChange={e => setNewPass(e.target.value)} className="w-full border px-3 py-2 rounded-xl text-sm" />
                <input type="password" placeholder="Confirm new password" value={confirmPass} onChange={e => setConfirmPass(e.target.value)} className="w-full border px-3 py-2 rounded-xl text-sm" />
                <div className="flex gap-2">
                  <button onClick={changePassword} className="bg-indigo-600 text-white px-4 py-2 rounded-xl text-xs font-semibold">Save</button>
                  <button onClick={() => { setShowChangePassword(false); setOldPass(''); setNewPass(''); setConfirmPass(''); }} className="bg-slate-200 text-slate-700 px-4 py-2 rounded-xl text-xs font-semibold">Cancel</button>
                </div>
              </div>
            </div>
          )}

          <div className="p-6 max-w-4xl mx-auto space-y-6">
          {welcomeOpen && <WelcomeBanner name={user?.role === 'teacher' ? formalTitleFor(user?.id || '', user?.name || '', teacherMeta) : (user?.name || '')} onClose={() => setWelcomeOpen(false)} />}
            {activeMenu === 'report_cards' && (
              <div className="bg-white p-6 rounded-2xl border">
                <h2 className="font-bold text-lg mb-4">📄 Report Cards — {parentStudentName}</h2>
                <p className="text-sm text-slate-500 mb-4">Select an exam to view your child's report card.</p>

                <select value={selectedParentExam} onChange={e => setSelectedParentExam(e.target.value)} className="w-full border px-3 py-2.5 rounded-xl mb-4">
                  <option value="">-- Select Exam --</option>
                  {parentExams.map((ex: any) => {
                    const isReleased = isReleasedEx(ex);
                    const hasClassSubmissions = parentStudentClass &&
                      submittedSubjectsForClass(ex.id, parentStudentClass, scores, examSubmissions).length > 0;
                    return isReleased && hasClassSubmissions ? <option key={ex.id} value={ex.id}>{examLabel(ex)}</option> : null;
                  })}
                </select>

                {selectedParentExam && (() => {
                  const ex = exams.find((e: any) => e.id === selectedParentExam);
                  if (!ex) return <p className="text-sm text-slate-500">Exam not found.</p>;
                  if (!isReleasedEx(ex)) return <p className="text-sm text-amber-600">Results for {ex.term} {examYearOf(ex)} have not been released yet.</p>;

                  const classSubmittedSubjects = new Set(parentStudentClass
                    ? submittedSubjectsForClass(selectedParentExam, parentStudentClass, scores, examSubmissions)
                    : []);
                  const examScoresAll = scores.filter((s: any) =>
                    s.exam_id === selectedParentExam &&
                    s.student_name === parentStudentName &&
                    s.class_name === parentStudentClass &&
                    classSubmittedSubjects.has(s.subject) &&
                    !disabledSubjects.includes(s.subject)
                  );
                  if (examScoresAll.length === 0) return <p className="text-sm text-slate-500">No results found for this exam.</p>;

                  const getGradeP = gradeForPercentage;
                  const getPointP = (score: number) => score >= 75 ? 1 : score >= 65 ? 2 : score >= 45 ? 3 : score >= 30 ? 4 : 5;
                  const getRemarkP = remarkForPercentage;
                  const totalScore = examScoresAll.reduce((a: number, s: any) => a + s.score, 0);
                  const avg = examScoresAll.length > 0 ? totalScore / examScoresAll.length : 0;
                  const points = examScoresAll.map((s: any) => getPointP(s.score)).sort((a: number, b: number) => a - b).slice(0, 7);
                  const totalPts = points.reduce((a: number, b: number) => a + b, 0);
                  const div = totalPts >= 7 && totalPts <= 17 ? 'I' : totalPts >= 18 && totalPts <= 21 ? 'II' : totalPts >= 22 && totalPts <= 25 ? 'III' : totalPts >= 26 && totalPts <= 33 ? 'IV' : '0';

                  // Auto-generate comments — KISWAHILI, 4 kwa kila daraja kulingana na wastani, kila comment inataja jina
                  const firstName = parentStudentName.split(' ')[0];
                  const avgP = avg;
                  const divP = div;
                  function getAcademicCommentSwP(name: string, division: string, av: number): string {
                    const a = av.toFixed(1);
                    if (division === 'I') {
                      if (av >= 80) return `Hongera sana ${name}! Umefanya vizuri sana kwa Daraja la I wastani ${a}%. Endelea na moyo huo huo na uwe mfano kwa wenzako.`;
                      if (av >= 70) return `Hongera ${name} kwa Daraja la I! Wastani ${a}% unaonyesha juhudi kubwa. Zingatia masomo dhaifu ili upande zaidi.`;
                      if (av >= 60) return `Vizuri sana ${name}! Daraja la I wastani ${a}% ni mafanikio makubwa. Usibweteke, endelea kupanga muda vizuri.`;
                      return `Hongera ${name} kwa Daraja la I wastani ${a}%. Umeonyesha uwezo. Jitahidi kuongeza bidii ili wastani uongezeke.`;
                    }
                    if (division === 'II') {
                      if (av >= 65) return `Hongera sana ${name}! Daraja la II wastani ${a}% ni juhudi nzuri sana. Uko karibu na Daraja la I.`;
                      if (av >= 55) return `Vizuri sana ${name}! Daraja la II wastani ${a}% linaonyesha uwezo. Endelea kusoma kwa mpangilio.`;
                      if (av >= 45) return `Hongera ${name} kwa Daraja la II! Wastani ${a}% ni wa kuridhisha. Kuna masomo bado — yape kipaumbele.`;
                      return `Hongera ${name} kwa Daraja la II wastani ${a}%. Bado una nafasi kubwa ya kuboresha. Punguza utoro.`;
                    }
                    if (division === 'III') {
                      if (av >= 55) return `Hongera ${name}! Daraja la III wastani ${a}% — uko njia sahihi. Ongeza extra hours utapanda Daraja la II.`;
                      if (av >= 45) return `Vizuri ${name}, Daraja la III wastani ${a}% ni hatua nzuri. Tambua masomo uliyofeli na yafanyie kazi.`;
                      if (av >= 35) return `${name}, Daraja la III wastani ${a}% linaonyesha wastani. Usikate tamaa — weka ratiba ya kusoma kila siku.`;
                      return `${name}, Daraja la III wastani ${a}%. Bado unahitaji juhudi zaidi. Anza mapema kujiandaa.`;
                    }
                    if (division === 'IV') {
                      if (av >= 45) return `${name}, Daraja la IV wastani ${a}% — umefaulu lakini chini. Unaweza kupanda Daraja la III kama utaongeza bidii.`;
                      if (av >= 35) return `${name}, Daraja la IV wastani ${a}%. Hii ni ishara ya kujituma zaidi. Hudhuria masomo yote.`;
                      if (av >= 25) return `${name}, Daraja la IV wastani ${a}% linahitaji jitihada za ziada. Usikate tamaa — kila hatua ni muhimu.`;
                      return `${name}, Daraja la IV wastani ${a}% linaonyesha changamoto. Lakini una nafasi ya kubadilika.`;
                    }
                    if (av >= 30) return `Pole sana ${name}, Daraja 0 wastani ${a}%. Uko karibu kufaulu — ongeza juhudi maradufu.`;
                    if (av >= 20) return `${name}, Daraja 0 wastani ${a}% ni changamoto, lakini si mwisho. Weka malengo madogo ya kila wiki.`;
                    if (av >= 10) return `${name}, Daraja 0 wastani ${a}%. Hii ni wito wa kuamka — acha kukata tamaa, anza upya kwa nidhamu.`;
                    return `${name}, Daraja 0 wastani ${a}% linahitaji msaada wa haraka. Shule iko tayari kukusaidia.`;
                  }
                  function getHeadmasterCommentSwP(name: string, division: string, av: number): string {
                    const a = av.toFixed(1);
                    if (division === 'I') {
                      if (av >= 80) return `${name} ni fahari ya shule! Daraja la I wastani ${a}% linaonyesha nidhamu kubwa. Endelea kuwa kiongozi mwema.`;
                      if (av >= 70) return `Hongera sana ${name}! Shule inajivunia Daraja la I wastani ${a}%. Endelea na moyo wa kujifunza.`;
                      if (av >= 60) return `${name} hongera kwa Daraja la I! Wastani ${a}% unaonyesha juhudi zinalipa. Shule inakutia moyo.`;
                      return `Hongera ${name} kwa Daraja la I wastani ${a}%. Shule inatambua juhudi zako na inakuhimiza zaidi.`;
                    }
                    if (division === 'II') {
                      if (av >= 65) return `${name}, Daraja la II wastani ${a}% ni hatua kubwa. Shule inaamini unaweza kufika Daraja la I.`;
                      if (av >= 55) return `Hongera ${name}! Daraja la II wastani ${a}% linaonyesha unasonga mbele vizuri.`;
                      if (av >= 45) return `${name}, Daraja la II wastani ${a}% — shule inaona juhudi zako. Endelea kushirikiana na walimu.`;
                      return `${name}, Daraja la II wastani ${a}% linaonyesha umejitahidi. Shule inakushauri kupunguza utoro.`;
                    }
                    if (division === 'III') {
                      if (av >= 55) return `${name}, Daraja la III wastani ${a}% — shule inakupa hongera. Umeonyesha maendeleo.`;
                      if (av >= 45) return `Hongera ${name} kwa Daraja la III! Wastani ${a}% unaonyesha wastani. Tumia maktaba zaidi.`;
                      if (av >= 35) return `${name}, Daraja la III wastani ${a}% — shule inakuhimiza kujituma zaidi. Epuka marafiki wanaokupotezea muda.`;
                      return `${name}, Daraja la III wastani ${a}% linahitaji mabadiliko ya mtindo wa kusoma. Shule iko tayari kukusaidia.`;
                    }
                    if (division === 'IV') {
                      if (av >= 45) return `${name}, Daraja la IV wastani ${a}% — shule inakutia moyo. Bado una nafasi ya kupanda.`;
                      if (av >= 35) return `Pole ${name} kwa Daraja la IV wastani ${a}%. Shule inakushauri kuongeza nidhamu.`;
                      if (av >= 25) return `${name}, Daraja la IV wastani ${a}% — shule inakukumbusha kila siku ni nafasi mpya.`;
                      return `${name}, Daraja la IV wastani ${a}% linahitaji juhudi za dharura. Tuko pamoja kukusaidia.`;
                    }
                    if (av >= 30) return `Pole sana ${name}, Daraja 0 wastani ${a}%. Shule haijakata tamaa kwako.`;
                    if (av >= 20) return `${name}, Daraja 0 wastani ${a}% — shule inakuhimiza uanze upya leo.`;
                    if (av >= 10) return `${name}, Daraja 0 wastani ${a}% — shule inakualika kwenye ushauri wa kitaaluma.`;
                    return `${name}, Daraja 0 wastani ${a}% — shule bado inakuamini. Elimu ni safari.`;
                  }
                  let acCommentP = getAcademicCommentSwP(firstName, divP, avgP);
                  let hmCommentP = getHeadmasterCommentSwP(firstName, divP, avgP);

                  // Behavior
                  const bDataP = JSON.parse(localStorage.getItem('sms_behavior') || '{}');
                  const studentBehaviorP = bDataP[parentStudentName] || {};
                  const behaviorCatsP = ['Discipline','Punctuality','Attendance','Respectfulness','Responsibility','Class Participation','Cooperation','Neatness','Self-Control','Leadership & Initiative'];
                  const ctIdP = Object.entries(classTeachers).find(([c]) => c === parentStudentClass)?.[1];
                  const ctNameP = users.find((u: any) => u.id === ctIdP)?.name || '';
                  const acNameP = localStorage.getItem('sms_academic_name') || '';
                  const hmNameP = localStorage.getItem('sms_headmaster_name') || '';
                  const schoolNameP = localStorage.getItem('sms_school_name_setting') || '';
                  const mottoP = localStorage.getItem('sms_school_motto') || '';

                  // Print function
                  const printParentReport = () => {
                    const pw = window.open('', '', 'width=800,height=1000');
                    if (!pw) return;
                    const logo = localStorage.getItem('sms_school_logo') || '';
                    const addr = localStorage.getItem('sms_school_address') || '';
                    const dist = localStorage.getItem('sms_district_name') || '';
                    const acSigP = localStorage.getItem('sms_academic_sig') || '';
                    const hmSigP = localStorage.getItem('sms_headmaster_sig') || '';
                    pw.document.write(`<!DOCTYPE html><html><head><title>\u00A0</title><style>@page{size:A4 portrait;margin:10mm 12mm 8mm 12mm;}*{margin:0;padding:0;box-sizing:border-box;}body{font-family:Arial,sans-serif;font-size:13px;color:#000;}table{width:100%;border-collapse:collapse;margin:6px 0;}th,td{border:1px solid #000;padding:5px 8px;font-size:12px;}th{background:#d9d9d9;font-size:12px;}.header{text-align:center;margin-bottom:8px;border-bottom:3px double #000;padding-bottom:6px;}.header img{height:55px;margin-bottom:3px;}.info-grid{display:grid;grid-template-columns:1fr 1fr;border:2px solid #000;margin-bottom:8px;font-size:13px;}.info-cell{padding:6px 10px;border:1px solid #000;}.grade-box{border:3px solid #000;padding:8px;text-align:center;margin:8px 0;background:#d9d9d9;border-radius:6px;}.comment-box{border:1px solid #000;padding:8px;border-radius:6px;margin-bottom:6px;}.comment-title{font-size:11px;font-weight:bold;text-decoration:underline;margin-bottom:3px;}.comment-text{font-size:11px;line-height:1.4;}.sig-row{display:flex;justify-content:space-between;margin-top:6px;font-size:11px;}.sig-img{height:50px; max-width:170px; object-fit:contain; display:block;}@media print{body{-webkit-print-color-adjust:exact;print-color-adjust:exact;}}</style></head><body><div class="header">`);
                    pw.document.write(letterheadOpen(getDistrictLogo()));
                    pw.document.write(`<div style="font-size:14px;font-weight:bold">${dist}</div><div style="font-size:20px;font-weight:bold;margin:2px 0">${schoolNameP}</div><div style="font-size:10px">${addr}</div><div style="font-size:15px;font-weight:bold;text-decoration:underline;margin-top:4px">RIPOTI YA MAENDELEO YA MWANAFUNZI</div><div style="font-size:12px;margin-top:2px">${ex.name}</div>${letterheadClose(logo)}</div>`);
                    pw.document.write(`<div class="info-grid"><div class="info-cell">Jina la Mwanafunzi: <strong>${parentStudentName}</strong></div><div class="info-cell">Darasa: <strong>${parentStudentClass}</strong></div><div class="info-cell">Daraja: <strong>${div}</strong> | Pointi: <strong>${totalPts}</strong></div><div class="info-cell">Nafasi: <strong>—</strong></div></div>`);
                    pw.document.write(`<table><thead><tr><th style="text-align:left">Somo</th><th>Alama</th><th>Gredi</th><th>Pointi</th><th>Maelezo</th></tr></thead><tbody>`);
                    examScoresAll.forEach((s: any) => {
                      const c = '#000';
                      pw.document.write(`<tr><td style="text-align:left;font-weight:bold">${s.subject}</td><td style="text-align:center;color:${c};font-weight:bold">${s.score}</td><td style="text-align:center;font-weight:bold;color:${c}">${getGradeP(s.score)}</td><td style="text-align:center">${getPointP(s.score)}</td><td style="text-align:center">${getRemarkP(s.score)}</td></tr>`);
                    });
                    pw.document.write(`<tr style="font-weight:bold;background:#d9d9d9"><td style="text-align:left">TOTAL (${examScoresAll.length})</td><td style="text-align:center">${totalScore}</td><td style="text-align:center">${getGradeP(avg)}</td><td style="text-align:center">${totalPts}</td><td style="text-align:center">${getRemarkP(avg)}</td></tr></tbody></table>`);
                    pw.document.write(`<div class="grade-box"><strong style="font-size:13px">Wastani: ${avg.toFixed(1)}% | Gredi: ${getGradeP(avg)} | Pointi: ${totalPts} | Daraja: ${div}</strong></div>`);
                    if (Object.keys(studentBehaviorP).length > 0) {
                      pw.document.write(`<table><thead><tr><th colspan="11" style="text-align:left;font-size:11px;background:#e3e3e3">TATHMINI YA TABIA — Mwalimu wa Darasa: ${ctNameP}</th></tr><tr style="background:#e3e3e3">`);
                      behaviorCatsP.forEach(c => pw.document.write(`<th style="font-size:8px;padding:3px;background:#e3e3e3">${c}</th>`));
                      pw.document.write(`</tr></thead><tbody><tr>`);
                      behaviorCatsP.forEach(c => { const v = studentBehaviorP[c]||'-'; pw.document.write(`<td style="font-size:9px;text-align:center;font-weight:bold;color:${v==='Excellent'?'#000':v==='Needs Improvement'?'#000':'#000'}">${v}</td>`); });
                      pw.document.write(`</tr></tbody></table>`);
                    }
                    pw.document.write(`<div style="display:flex;gap:8px;margin-top:6px"><div class="comment-box" style="flex:1"><div class="comment-title">ACADEMIC MASTER:</div><div class="comment-text">${acCommentP}</div><div class="sig-row"><span>Name: <strong>${acNameP||'____'}</strong></span><span>${acSigP?`<img src="${acSigP}" class="sig-img"/>`:' Sign:____'}</span></div></div><div class="comment-box" style="flex:1"><div class="comment-title">HEADMASTER:</div><div class="comment-text">${hmCommentP}</div><div class="sig-row"><span>Name: <strong>${hmNameP}</strong></span><span>${hmSigP?`<img src="${hmSigP}" class="sig-img"/>`:' Sign:____'}</span></div></div></div>`);
                    pw.document.write(`<div style="text-align:center;margin-top:10px;font-size:10px;color:#222;font-style:italic;border-top:2px solid #888;padding-top:5px"><strong>${schoolNameP}</strong>: ${mottoP}</div></body></html>`);
                    pw.document.close();
                    setTimeout(() => { pw.focus(); pw.print(); }, 500);
                  };

                  return (
                    <div className="border rounded-xl p-4">
                      <div className="text-center mb-4">
                        <h3 className="font-bold text-lg">{examCardTitle(ex)}</h3>
                        <p className="text-sm text-slate-500">{parentStudentName} — {parentStudentClass}</p>
                      </div>
                      <table className="w-full text-sm border mb-4">
                        <thead><tr className="bg-emerald-50"><th className="text-left p-2 border">Subject</th><th className="p-2 border">Score</th><th className="p-2 border">Grade</th><th className="p-2 border">Points</th><th className="p-2 border">Remark</th></tr></thead>
                        <tbody>
                          {examScoresAll.map((s: any) => (
                            <tr key={s.id} className="border-b">
                              <td className="p-2 border font-medium">{s.subject}</td>
                              <td className={`p-2 border text-center font-bold ${s.score >= 45 ? 'text-green-700' : 'text-red-600'}`}>{s.score}</td>
                              <td className="p-2 border text-center font-bold">{getGradeP(s.score)}</td>
                              <td className="p-2 border text-center">{getPointP(s.score)}</td>
                              <td className="p-2 border text-center text-xs">{getRemarkP(s.score)}</td>
                            </tr>
                          ))}
                          <tr className="bg-slate-100 font-bold">
                            <td className="p-2 border">TOTAL ({examScoresAll.length} subjects)</td>
                            <td className="p-2 border text-center">{totalScore}</td>
                            <td className="p-2 border text-center">{getGradeP(avg)}</td>
                            <td className="p-2 border text-center">{totalPts}</td>
                            <td className="p-2 border text-center">{getRemarkP(avg)}</td>
                          </tr>
                        </tbody>
                      </table>
                      <div className="bg-emerald-50 border-2 border-emerald-300 rounded-xl p-4 text-center mb-4">
                        <p className="font-bold text-lg">Average: {avg.toFixed(1)}% | Division: {div} | Points: {totalPts}</p>
                      </div>
                      {/* Behavior */}
                      {Object.keys(studentBehaviorP).length > 0 && (
                        <div className="mb-4 overflow-x-auto">
                          <table className="w-full text-xs border"><thead><tr><th colSpan={11} className="text-left p-2 bg-amber-50 border">Behavior — Class Teacher: {ctNameP}</th></tr><tr className="bg-amber-50">{behaviorCatsP.map(c => <th key={c} className="border p-1 text-[9px]">{c}</th>)}</tr></thead>
                          <tbody><tr>{behaviorCatsP.map(c => <td key={c} className={`border p-1 text-center text-[10px] font-bold ${studentBehaviorP[c]==='Excellent'?'text-green-700':studentBehaviorP[c]==='Needs Improvement'?'text-red-600':''}`}>{studentBehaviorP[c]||'-'}</td>)}</tr></tbody></table>
                        </div>
                      )}
                      {/* Comments */}
                      <div className="grid grid-cols-2 gap-3 mb-4">
                        <div className="border rounded-xl p-3"><p className="text-xs font-bold mb-1">Academic Master:</p><p className="text-xs text-slate-700">{acCommentP}</p><p className="text-xs text-slate-400 mt-2">{acNameP}</p></div>
                        <div className="border rounded-xl p-3"><p className="text-xs font-bold mb-1">Headmaster:</p><p className="text-xs text-slate-700">{hmCommentP}</p><p className="text-xs text-slate-400 mt-2">{hmNameP}</p></div>
                      </div>
                      <button onClick={printParentReport} className="w-full bg-indigo-600 text-white py-3 rounded-xl font-semibold">🖨️ Download / Print Report Card</button>
                    </div>
                  );
                })()}
              </div>
            )}

            {/* Parent Inbox */}
            {activeMenu === 'inbox' && (
              <div className="bg-white p-6 rounded-2xl border">
                <h2 className="font-bold text-lg mb-4">✉️ Inbox</h2>
                {(() => {
                  const myMessages = messages.filter((m: any) => m.targetPhones?.includes(parentPhone));
                  if (myMessages.length === 0) return <p className="text-sm text-slate-500">No messages yet.</p>;
                  return myMessages.map((m: any) => (
                    <div key={m.id} className="border rounded-xl p-4 mb-3 hover:bg-slate-50">
                      <div className="flex justify-between items-start mb-2">
                        <h3 className="font-bold text-sm">{m.subject}</h3>
                        <span className="text-xs text-slate-400">{new Date(m.date).toLocaleDateString()}</span>
                      </div>
                      <p className="text-sm text-slate-700 leading-relaxed">{m.text}</p>
                      <p className="text-xs text-slate-400 mt-2">From: {m.sender}</p>
                    </div>
                  ));
                })()}
              </div>
            )}

            {activeMenu === 'settings' && (
              <div className="bg-white p-6 rounded-2xl border">
                <h2 className="font-bold text-lg mb-4">My Account</h2>
                <p className="text-sm text-slate-600 mb-2">Name: <strong>{user?.name}</strong></p>
                <p className="text-sm text-slate-600 mb-2">Phone (Username): <strong>{user?.username}</strong></p>
                <p className="text-sm text-slate-600 mb-4">Student: <strong>{parentStudentName}</strong> ({parentStudentClass})</p>
                <button onClick={() => setShowChangePassword(true)} className="bg-indigo-600 text-white px-4 py-2 rounded-xl text-sm font-semibold">🔑 Change Password</button>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  return null;
}
