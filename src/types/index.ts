// Types based on the API structure
export interface Shift {
  id: string;
  name: string;
  isDeleted: boolean;
}

export interface Student {
  id: string;
  shiftId: string | null;
  document: string | null;
  phoneNumber: string | null;
  fullName: string | null;
  isDeleted: boolean;
}

export interface Professor {
  id: string;
  shiftId: string | null;
  fullName: string | null;
  document: string | null;
  email: string | null;
  isDeleted: boolean;
}

export interface Program {
  id: string;
  programTypeId: string;
  name: string;
  totalPeriods: number;
  isDeleted: boolean;
}

export interface Period {
  id: string;
  programId: string;
  periodNumber: number;
  isDeleted: boolean;
}

export interface Module {
  id: string;
  periodId: string;
  moduleNumber: number;
  isDeleted: boolean;
}

export interface Subject {
  id: string;
  moduleId: string;
  subjectNumber: number;
  name: string | null;
  isDeleted: boolean;
}

export interface Cut {
  id: string;
  moduleSubjectId: string;
  cutNumber: number;
  status: string;
  isDeleted: boolean;
}

export interface EvaluationSession {
  id: string;
  studentId: string;
  programId: string;
  periodId: string;
  moduleId: string;
  moduleSubjectId: string;
  subjectId?: string | null; // Opcional, ya que no se usa en la API actual
  cutId: string;
  professorId: string;
  status: 'SCHEDULED' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELED';
  scheduledDateTime?: string | null;
  registeredAt: string;
  startedAt?: string;
  completedAt?: string;
  summary?: string | null;
  isDeleted: boolean;
}

export interface BaseQuestion {
  id: string;
  statement: string;
  category: string;
  orderIndex: number;
}

export interface CustomQuestion {
  id: string;
  statementCustom: string;
  evaluationSessionId: string;
  baseQuestionAnswerId: string;
  createdAt: string;
}

export interface BaseQuestionAnswer {
  id:string;
  evaluationSessionId: string;
  baseQuestionId: string;
  score: number | null;
  answeredAt: string;
}

export interface CustomQuestionAnswer {
  id: string;
  evaluationSessionId: string;
  customQuestionId: string;
  studentAnswer: string;
  answeredAt: string;
}

export interface NextStepResponse {
  status: 'SCHEDULED' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELED';
  questionType: 'Base' | 'Custom' | null;
  questionId: string | null;
  questionStatement: string | null;
  baseQuestionId: string | null;
  inputType?: 'score' | 'text' | null;
  summary?: string | null;
}

export interface AnswerBaseQuestionRequest {
  evaluationSessionId: string;
  baseQuestionId: string;
  score?: number | null;
  studentAnswer?: string | null;
}

export interface AnswerCustomQuestionRequest {
  evaluationSessionId: string;
  customQuestionId: string;
  studentAnswer: string;
}

export interface CreateEvaluationSessionRequest {
  studentEnrollmentId: string;
  professorSubjectId: string;
  cutId: string;
}

export interface CreateStudentRequest {
  shiftId: string;
  document: string;
  phoneNumber: string;
  fullName?: string | null;
}

export interface PaginatedResponse<T> {
  items: T[];
  page: number;
  pageSize: number;
  totalCount: number;
}

export interface ShiftSchedule {
  id: string;
  shiftId: string;
  shiftName: string;
  cutId: string;
  cutNumber: number;
  subjectOrder: number;
  scheduledDate: string;
  classStartTime: string; // TimeOnly format "HH:mm:ss"
  classEndTime: string; // TimeOnly format "HH:mm:ss"
  evaluationSendMinutesBefore: number;
  isClosed: boolean;
  createdAt: string;
  closedAt: string | null;
}

export interface CreateShiftScheduleRequest {
  shiftId: string;
  cutId?: string | null;
  subjectOrder: number;
  scheduledDate: string; // "yyyy-MM-dd" format
  classStartTime: string; // "HH:mm:ss" format
  classEndTime: string; // "HH:mm:ss" format
  evaluationSendMinutesBefore?: number;
}

export interface UpdateShiftScheduleRequest {
  cutId?: string | null;
  subjectOrder: number;
  scheduledDate: string;
  classStartTime: string;
  classEndTime: string;
  evaluationSendMinutesBefore: number;
}

export interface CheckEvaluationAvailabilityResponse {
  isAvailable: boolean;
  scheduledDateTime: string | null;
  message: string | null;
}

export interface GetCurrentStatusResponse {
  currentSessionId: string | null;
  currentCutNumber: number | null;
  currentSubjectName: string | null;
  nextEvaluationDateTime: string | null;
  status: string;
  message: string | null;
}

// Additional types for complete CRUD operations

export interface ProgramType {
  id: string;
  code: string;
  isDeleted: boolean;
}

export interface StudentEnrollment {
  id: string;
  studentId: string;
  programId: string;
  periodId: string;
  moduleId: string;
  moduleSubjectId: string;
  isDeleted: boolean;
}

export interface ProfessorSubject {
  id: string;
  professorId: string;
  moduleSubjectId: string;
  isDeleted: boolean;
}

// Create/Update request types

export interface CreateProfessorRequest {
  shiftId: string;
  fullName: string;
  document: string;
  email: string;
}

export interface UpdateProfessorRequest {
  id: string;
  shiftId: string;
  fullName: string;
  document: string;
  email: string;
}

export interface CreateProgramRequest {
  programTypeId: string;
  name: string;
  totalPeriods: number;
}

export interface UpdateProgramRequest {
  id: string;
  programTypeId: string;
  name: string;
  totalPeriods: number;
}

export interface CreatePeriodRequest {
  programId: string;
  periodNumber: number;
}

export interface UpdatePeriodRequest {
  id: string;
  programId: string;
  periodNumber: number;
}

export interface CreateModuleRequest {
  periodId: string;
  moduleNumber: number;
}

export interface UpdateModuleRequest {
  id: string;
  periodId: string;
  moduleNumber: number;
}

export interface CreateSubjectRequest {
  moduleId: string;
  subjectNumber: number;
  name: string;
}

export interface UpdateSubjectRequest {
  id: string;
  moduleId: string;
  subjectNumber: number;
  name: string;
}

export interface CreateCutRequest {
  moduleSubjectId: string;
  cutNumber: number;
}

export interface UpdateCutRequest {
  id: string;
  moduleSubjectId: string;
  cutNumber: number;
}

export interface CreateShiftRequest {
  name: string;
}

export interface UpdateShiftRequest {
  id: string;
  name: string;
}

export interface CreateBaseQuestionRequest {
  statement: string;
  category: string;
  orderIndex: number;
}

export interface UpdateBaseQuestionRequest {
  id: string;
  statement: string;
  category: string;
  orderIndex: number;
}

export interface CreateProgramTypeRequest {
  code: string;
}

export interface CreateStudentEnrollmentRequest {
  studentId: string;
  programId: string;
  periodId: string;
  moduleId: string;
  moduleSubjectId: string;
  studentShiftId?: string | null;
}

export interface UpdateStudentEnrollmentRequest {
  studentId: string;
  programId: string;
  periodId: string;
  moduleId: string;
  moduleSubjectId: string;
  studentShiftId?: string | null;
}

export interface CreateProfessorSubjectRequest {
  professorId: string;
  moduleSubjectId: string;
}

export interface UpdateStudentRequest {
  id: string;
  shiftId: string;
  document: string;
  phoneNumber: string;
  fullName?: string | null;
}

// Module Subject type
export interface ModuleSubject {
  id: string;
  subjectId: string;
  subjectName?: string;
  moduleId: string;
  subjectNumber: number;
  isDeleted: boolean;
}

export interface CreateModuleSubjectRequest {
  subjectId: string;
  moduleId: string;
  subjectNumber: number;
}

export interface UpdateModuleSubjectRequest {
  id: string;
  subjectId: string;
  moduleId: string;
  subjectNumber: number;
}

// Summary types

export interface CutSummary {
  id: string;
  cutId: string;
  professorId: string;
  subjectId: string;
  moduleId: string;
  programId: string;
  periodId: string;
  summary: string;
  totalTokens: number;
  createdAt: string;
  cut?: Cut;
  professor?: Professor;
  subject?: Subject;
  module?: Module;
  program?: Program;
  period?: Period;
}

export interface SubjectSummary {
  id: string;
  subjectId: string;
  professorId: string;
  moduleId: string;
  programId: string;
  periodId: string;
  cutSummary1Id?: string | null;
  cutSummary2Id?: string | null;
  cutSummary3Id?: string | null;
  finalSummary: string;
  totalTokens: number;
  createdAt: string;
  subject?: Subject;
  professor?: Professor;
  module?: Module;
  program?: Program;
  period?: Period;
  cutSummary1?: CutSummary;
  cutSummary2?: CutSummary;
  cutSummary3?: CutSummary;
}

// Student Shift type
export interface StudentShift {
  id: string;
  studentId: string;
  shiftId: string;
}

export interface CreateStudentShiftRequest {
  studentId: string;
  shiftId: string;
}

export interface UpdateStudentShiftRequest {
  id: string;
  studentId: string;
  shiftId: string;
}
