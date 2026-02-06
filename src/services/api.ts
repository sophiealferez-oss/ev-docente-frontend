import type {
  Student,
  Shift,
  Professor,
  Program,
  Period,
  Module,
  Subject,
  Cut,
  EvaluationSession,
  BaseQuestion,
  CustomQuestion,
  NextStepResponse,
  AnswerBaseQuestionRequest,
  AnswerCustomQuestionRequest,
  CreateEvaluationSessionRequest,
  CreateStudentRequest,
  PaginatedResponse,
  ModuleSubject,
  StudentShift,
  CreateStudentShiftRequest,
  UpdateStudentShiftRequest,
} from '../types';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';
const API_KEY = import.meta.env.VITE_API_KEY || '';

type QueryFilters = Record<string, string | number | boolean | undefined | null>;

class ApiClient {
  private async request<T>(
    endpoint: string,
    options?: RequestInit
  ): Promise<T> {
    const url = `${API_BASE_URL}${endpoint}`;

    try {
      const response = await fetch(url, {
        ...options,
        headers: {
          'Content-Type': 'application/json',
          ...(API_KEY ? { 'X-Api-Key': API_KEY } : {}),
          ...options?.headers,
        },
      });

      if (!response.ok) {
        const error = await response.json().catch(() => ({ detail: 'Error desconocido' }));
        // Extract error message from different possible formats
        let errorMessage = error.detail || error.message || error.title || `Error ${response.status}: ${response.statusText}`;

        // Si hay errores de validación, extraer el mensaje del primer error
        if (error.errors && typeof error.errors === 'object') {
          const firstErrorKey = Object.keys(error.errors)[0];
          const firstError = error.errors[firstErrorKey];
          if (Array.isArray(firstError) && firstError.length > 0) {
            errorMessage = firstError[0];
          } else if (typeof firstError === 'string') {
            errorMessage = firstError;
          }
        }

        throw new Error(errorMessage);
      }

      // Handle empty responses
      const text = await response.text();
      if (!text) return null as T;

      const data = JSON.parse(text);

      // Convert backend PaginatedList (PascalCase) to frontend PaginatedResponse (camelCase)
      if (data && typeof data === 'object' && 'Items' in data) {
        // Helper to convert PascalCase keys to camelCase recursively
        const pascalToCamel = (obj: any): any => {
          if (obj === null || obj === undefined) return obj;
          if (Array.isArray(obj)) return obj.map(pascalToCamel);
          if (typeof obj !== 'object') return obj;

          const result: Record<string, any> = {};
          Object.keys(obj).forEach((key) => {
            // convert first letter to lowercase (PascalCase -> camelCase)
            const camelKey = key.charAt(0).toLowerCase() + key.slice(1);
            result[camelKey] = pascalToCamel(obj[key]);
          });
          return result;
        };

        const rawItems = data.Items || [];
        const items = rawItems.map((it: any) => pascalToCamel(it));

        return {
          items,
          page: data.Page || data.page || 1,
          pageSize: data.PageSize || data.pageSize || 0,
          totalCount: data.TotalCount || data.totalCount || 0,
        } as T;
      }

      // Convert backend EvaluationStepResponse (PascalCase) to frontend NextStepResponse (camelCase)
      // Check if this looks like an EvaluationStepResponse by checking for key indicators
      if (data && typeof data === 'object' &&
          ('EvaluationStatus' in data || 'evaluationStatus' in data ||
           'Statement' in data || 'statement' in data ||
           'QuestionType' in data || 'questionType' in data ||
           'questionId' in data || 'QuestionId' in data)) {

        // Try both PascalCase and camelCase - check all possible field names
        const mapped = {
          status: data.EvaluationStatus || data.evaluationStatus || data.status || null,
          questionType: data.QuestionType || data.questionType || null,
          questionId: data.QuestionId || data.questionId || null,
          // Statement can be in different fields
          questionStatement: data.Statement || data.statement ||
                           data.QuestionStatement || data.questionStatement ||
                           data.QuestionText || data.questionText || null,
          baseQuestionId: data.BaseQuestionId || data.baseQuestionId || null,
          inputType: data.InputType || data.inputType || null,
          summary: data.Summary || data.summary || null,
        };

        return mapped as T;
      }

      // For EvaluationSession objects, convert PascalCase to camelCase
      if (data && typeof data === 'object' && 'Id' in data && 'StudentId' in data) {
        const mapped = {
          id: data.Id,
          studentId: data.StudentId,
          programId: data.ProgramId,
          periodId: data.PeriodId,
          moduleId: data.ModuleId,
          subjectId: data.SubjectId,
          cutId: data.CutId,
          professorId: data.ProfessorId,
          status: data.Status,
          scheduledDateTime: data.ScheduledDateTime,
          registeredAt: data.RegisteredAt,
          startedAt: data.StartedAt,
          completedAt: data.CompletedAt,
          summary: data.Summary || data.summary || null,
        };

        return mapped as T;
      }

      return data;
    } catch (error) {
      console.error('API Error:', error);
      console.error('URL:', url);
      throw error;
    }
  }

  private buildPaginatedEndpoint(
    endpoint: string,
    pagination?: { page?: number; pageSize?: number },
    filters?: QueryFilters
  ): string {
    const params = new URLSearchParams();
    const page = pagination?.page ?? 1;
    const pageSize = pagination?.pageSize ?? 100;

    params.append('Page', page.toString());
    params.append('PageSize', pageSize.toString());

    if (filters) {
      Object.entries(filters).forEach(([key, value]) => {
        if (value === undefined || value === null) {
          return;
        }

        const stringValue =
          typeof value === 'boolean' ? String(value) : value.toString();

        if (stringValue.trim() === '') {
          return;
        }

        params.append(key, stringValue);
      });
    }

    const queryString = params.toString();
    return `${endpoint}?${queryString}`;
  }

  // Students
  async getStudents(
    page: number = 1,
    pageSize: number = 100,
    filters?: QueryFilters
  ): Promise<PaginatedResponse<Student>> {
    const endpoint = this.buildPaginatedEndpoint('/Students', { page, pageSize }, filters);
    return this.request<PaginatedResponse<Student>>(endpoint);
  }

  async getStudent(id: string): Promise<Student> {
    return this.request<Student>(`/Students/${id}`);
  }

  async createStudent(data: CreateStudentRequest): Promise<string> {
    return this.request<string>('/Students', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  // Professors
  async getProfessors(
    page: number = 1,
    pageSize: number = 100,
    filters?: QueryFilters
  ): Promise<PaginatedResponse<Professor>> {
    const endpoint = this.buildPaginatedEndpoint('/Professors', { page, pageSize }, filters);
    return this.request<PaginatedResponse<Professor>>(endpoint);
  }

  // Programs
  async getPrograms(
    page: number = 1,
    pageSize: number = 100,
    filters?: QueryFilters
  ): Promise<PaginatedResponse<Program>> {
    const endpoint = this.buildPaginatedEndpoint('/Programs', { page, pageSize }, filters);
    return this.request<PaginatedResponse<Program>>(endpoint);
  }

  // Periods
  async getPeriods(
    page: number = 1,
    pageSize: number = 100,
    filters?: QueryFilters
  ): Promise<PaginatedResponse<Period>> {
    const endpoint = this.buildPaginatedEndpoint('/Periods', { page, pageSize }, filters);
    return this.request<PaginatedResponse<Period>>(endpoint);
  }

  // Modules
  async getModules(
    page: number = 1,
    pageSize: number = 100,
    filters?: QueryFilters
  ): Promise<PaginatedResponse<Module>> {
    const endpoint = this.buildPaginatedEndpoint('/Modules', { page, pageSize }, filters);
    return this.request<PaginatedResponse<Module>>(endpoint);
  }

  // Subjects
  async getSubjects(
    page: number = 1,
    pageSize: number = 100,
    filters?: QueryFilters
  ): Promise<PaginatedResponse<Subject>> {
    const endpoint = this.buildPaginatedEndpoint('/Subjects', { page, pageSize }, filters);
    return this.request<PaginatedResponse<Subject>>(endpoint);
  }

  // Cuts
  async getCuts(
    page: number = 1,
    pageSize: number = 100,
    filters?: QueryFilters
  ): Promise<PaginatedResponse<Cut>> {
    const endpoint = this.buildPaginatedEndpoint('/Cuts', { page, pageSize }, filters);
    return this.request<PaginatedResponse<Cut>>(endpoint);
  }

  // Shifts
  async getShifts(page: number = 1, pageSize: number = 100): Promise<PaginatedResponse<Shift>> {
    return this.request<PaginatedResponse<Shift>>(`/Shifts?Page=${page}&PageSize=${pageSize}`);
  }

  // Evaluation Sessions
  async getEvaluationSessions(
    page: number = 1,
    pageSize: number = 100,
    filters?: QueryFilters
  ): Promise<PaginatedResponse<EvaluationSession>> {
    const endpoint = this.buildPaginatedEndpoint('/EvaluationSession', { page, pageSize }, filters);
    return this.request<PaginatedResponse<EvaluationSession>>(endpoint);
  }

  async getEvaluationSession(id: string): Promise<EvaluationSession> {
    return this.request<EvaluationSession>(`/EvaluationSession/${id}`);
  }

  async createEvaluationSession(data: CreateEvaluationSessionRequest): Promise<string> {
    const backendData = {
      StudentEnrollmentId: data.studentEnrollmentId,
      ProfessorSubjectId: data.professorSubjectId,
      CutId: data.cutId,
    };
    return this.request<string>('/EvaluationSession', {
      method: 'POST',
      body: JSON.stringify(backendData),
    });
  }

  // Base Questions
  async getBaseQuestions(
    page: number = 1,
    pageSize: number = 100,
    filters?: QueryFilters
  ): Promise<PaginatedResponse<BaseQuestion>> {
    const endpoint = this.buildPaginatedEndpoint('/BaseQuestions', { page, pageSize }, filters);
    return this.request<PaginatedResponse<BaseQuestion>>(endpoint);
  }

  // Custom Questions
  async getCustomQuestions(
    page: number = 1,
    pageSize: number = 100,
    evaluationSessionId?: string
  ): Promise<PaginatedResponse<CustomQuestion>> {
    const filters: QueryFilters = {};
    if (evaluationSessionId) {
      filters.evaluationSessionId = evaluationSessionId;
    }
    const endpoint = this.buildPaginatedEndpoint('/CustomQuestions', { page, pageSize }, filters);
    return this.request<PaginatedResponse<CustomQuestion>>(endpoint);
  }

  // Evaluation Flow
  async getNextStep(studentId: string, evaluationSessionId: string): Promise<NextStepResponse> {
    const response = await this.request<any>(
      `/evaluations/next-step?StudentId=${studentId}&EvaluationSessionId=${evaluationSessionId}`
    );

    // Explicit mapping for EvaluationStepResponse
    if (response && typeof response === 'object') {
      const mapped: NextStepResponse = {
        status: response.EvaluationStatus || response.evaluationStatus || response.status || null,
        questionType: response.QuestionType || response.questionType || null,
        questionId: response.QuestionId || response.questionId || null,
        questionStatement: response.Statement || response.statement ||
                          response.QuestionStatement || response.questionStatement ||
                          response.QuestionText || response.questionText || null,
        baseQuestionId: response.BaseQuestionId || response.baseQuestionId || null,
        inputType: response.InputType || response.inputType || null,
      };

      return mapped;
    }

    return response as NextStepResponse;
  }

  async answerBaseQuestion(data: AnswerBaseQuestionRequest): Promise<string> {
    // Convert camelCase to PascalCase for backend
    const backendData = {
      EvaluationSessionId: data.evaluationSessionId,
      BaseQuestionId: data.baseQuestionId,
      Score: data.score,
      StudentAnswer: data.studentAnswer,
    };

    return this.request<string>('/evaluations/answer-base-question', {
      method: 'POST',
      body: JSON.stringify(backendData),
    });
  }

  async answerCustomQuestion(data: AnswerCustomQuestionRequest): Promise<string> {
    // Convert camelCase to PascalCase for backend
    const backendData = {
      EvaluationSessionId: data.evaluationSessionId,
      CustomQuestionId: data.customQuestionId,
      StudentAnswer: data.studentAnswer,
    };

    return this.request<string>('/evaluations/answer-custom-question', {
      method: 'POST',
      body: JSON.stringify(backendData),
    });
  }

  // Shift Schedules
  async getShiftSchedules(page: number = 1, pageSize: number = 100): Promise<PaginatedResponse<import('../types').ShiftSchedule>> {
    return this.request<PaginatedResponse<import('../types').ShiftSchedule>>(`/shift-schedules?Page=${page}&PageSize=${pageSize}`);
  }

  async getShiftSchedule(id: string): Promise<import('../types').ShiftSchedule> {
    return this.request<import('../types').ShiftSchedule>(`/shift-schedules/${id}`);
  }

  async createShiftSchedule(data: import('../types').CreateShiftScheduleRequest): Promise<string> {
    // Convert to backend format
    const backendData = {
      ShiftId: data.shiftId,
      CutId: data.cutId || null,
      SubjectOrder: data.subjectOrder,
      ScheduledDate: data.scheduledDate,
      ClassStartTime: data.classStartTime,
      ClassEndTime: data.classEndTime,
      EvaluationSendMinutesBefore: data.evaluationSendMinutesBefore || 30,
    };
    return this.request<string>('/shift-schedules', {
      method: 'POST',
      body: JSON.stringify(backendData),
    });
  }

  async updateShiftSchedule(id: string, data: import('../types').UpdateShiftScheduleRequest): Promise<void> {
    const backendData = {
      CutId: data.cutId || null,
      SubjectOrder: data.subjectOrder,
      ScheduledDate: data.scheduledDate,
      ClassStartTime: data.classStartTime,
      ClassEndTime: data.classEndTime,
      EvaluationSendMinutesBefore: data.evaluationSendMinutesBefore,
    };
    return this.request<void>(`/shift-schedules/${id}`, {
      method: 'PUT',
      body: JSON.stringify(backendData),
    });
  }

  async closeShiftSchedule(id: string): Promise<void> {
    return this.request<void>(`/shift-schedules/${id}/close`, {
      method: 'POST',
    });
  }

  // Evaluation Availability
  async checkEvaluationAvailability(studentId: string, cutId: string): Promise<import('../types').CheckEvaluationAvailabilityResponse> {
    return this.request<import('../types').CheckEvaluationAvailabilityResponse>(
      `/evaluations/check-availability/${studentId}/${cutId}`
    );
  }

  async getCurrentStatus(studentId: string): Promise<import('../types').GetCurrentStatusResponse> {
    return this.request<import('../types').GetCurrentStatusResponse>(
      `/evaluations/current-status/${studentId}`
    );
  }

  // Complete CRUD operations for all entities

  // Professors CRUD
  async getProfessor(id: string): Promise<Professor> {
    return this.request<Professor>(`/Professors/${id}`);
  }

  async createProfessor(data: import('../types').CreateProfessorRequest): Promise<string> {
    const backendData = {
      ShiftId: data.shiftId,
      FullName: data.fullName,
      Document: data.document,
      Email: data.email || null,
    };
    return this.request<string>('/Professors', {
      method: 'POST',
      body: JSON.stringify(backendData),
    });
  }

  async updateProfessor(id: string, data: import('../types').UpdateProfessorRequest): Promise<void> {
    const backendData = {
      Id: id,
      ShiftId: data.shiftId,
      FullName: data.fullName,
      Document: data.document,
      Email: data.email || null,
    };
    return this.request<void>(`/Professors/${id}`, {
      method: 'PUT',
      body: JSON.stringify(backendData),
    });
  }

  async deleteProfessor(id: string): Promise<void> {
    return this.request<void>(`/Professors/${id}`, {
      method: 'DELETE',
    });
  }

  // Programs CRUD
  async getProgram(id: string): Promise<Program> {
    return this.request<Program>(`/Programs/${id}`);
  }

  async createProgram(data: import('../types').CreateProgramRequest): Promise<string> {
    const backendData = {
      ProgramTypeId: data.programTypeId,
      Name: data.name,
      TotalPeriods: data.totalPeriods,
    };
    return this.request<string>('/Programs', {
      method: 'POST',
      body: JSON.stringify(backendData),
    });
  }

  async updateProgram(id: string, data: import('../types').UpdateProgramRequest): Promise<void> {
    const backendData = {
      Id: id,
      ProgramTypeId: data.programTypeId,
      Name: data.name,
      TotalPeriods: data.totalPeriods,
    };
    return this.request<void>(`/Programs/${id}`, {
      method: 'PUT',
      body: JSON.stringify(backendData),
    });
  }

  async deleteProgram(id: string): Promise<void> {
    return this.request<void>(`/Programs/${id}`, {
      method: 'DELETE',
    });
  }

  // Periods CRUD
  async getPeriod(id: string): Promise<Period> {
    return this.request<Period>(`/Periods/${id}`);
  }

  async createPeriod(data: import('../types').CreatePeriodRequest): Promise<string> {
    const backendData = {
      ProgramId: data.programId,
      PeriodNumber: data.periodNumber,
    };
    return this.request<string>('/Periods', {
      method: 'POST',
      body: JSON.stringify(backendData),
    });
  }

  async updatePeriod(id: string, data: import('../types').UpdatePeriodRequest): Promise<void> {
    const backendData = {
      Id: id,
      ProgramId: data.programId,
      PeriodNumber: data.periodNumber,
    };
    return this.request<void>(`/Periods/${id}`, {
      method: 'PUT',
      body: JSON.stringify(backendData),
    });
  }

  async deletePeriod(id: string): Promise<void> {
    return this.request<void>(`/Periods/${id}`, {
      method: 'DELETE',
    });
  }

  // Modules CRUD
  async getModule(id: string): Promise<Module> {
    return this.request<Module>(`/Modules/${id}`);
  }

  async createModule(data: import('../types').CreateModuleRequest): Promise<string> {
    const backendData = {
      PeriodId: data.periodId,
      ModuleNumber: data.moduleNumber,
    };
    return this.request<string>('/Modules', {
      method: 'POST',
      body: JSON.stringify(backendData),
    });
  }

  async updateModule(id: string, data: import('../types').UpdateModuleRequest): Promise<void> {
    const backendData = {
      Id: id,
      PeriodId: data.periodId,
      ModuleNumber: data.moduleNumber,
    };
    return this.request<void>(`/Modules/${id}`, {
      method: 'PUT',
      body: JSON.stringify(backendData),
    });
  }

  async deleteModule(id: string): Promise<void> {
    return this.request<void>(`/Modules/${id}`, {
      method: 'DELETE',
    });
  }

  // Subjects CRUD
  async getSubject(id: string): Promise<Subject> {
    return this.request<Subject>(`/Subjects/${id}`);
  }

  async createSubject(data: import('../types').CreateSubjectRequest): Promise<string> {
    const backendData = {
      ModuleId: data.moduleId,
      SubjectNumber: data.subjectNumber,
      Name: data.name,
    };
    return this.request<string>('/Subjects', {
      method: 'POST',
      body: JSON.stringify(backendData),
    });
  }

  async updateSubject(id: string, data: import('../types').UpdateSubjectRequest): Promise<void> {
    const backendData = {
      Id: id,
      ModuleId: data.moduleId,
      SubjectNumber: data.subjectNumber,
      Name: data.name,
    };
    return this.request<void>(`/Subjects/${id}`, {
      method: 'PUT',
      body: JSON.stringify(backendData),
    });
  }

  async deleteSubject(id: string): Promise<void> {
    return this.request<void>(`/Subjects/${id}`, {
      method: 'DELETE',
    });
  }

  // Cuts CRUD
  async getCut(id: string): Promise<Cut> {
    return this.request<Cut>(`/Cuts/${id}`);
  }

  async createCut(data: import('../types').CreateCutRequest): Promise<string> {
    const backendData = {
      ModuleSubjectId: data.moduleSubjectId,
      CutNumber: data.cutNumber,
    };
    return this.request<string>('/Cuts', {
      method: 'POST',
      body: JSON.stringify(backendData),
    });
  }

  async updateCut(id: string, data: import('../types').UpdateCutRequest): Promise<void> {
    const backendData = {
      Id: id,
      ModuleSubjectId: data.moduleSubjectId,
      CutNumber: data.cutNumber,
    };
    return this.request<void>(`/Cuts/${id}`, {
      method: 'PUT',
      body: JSON.stringify(backendData),
    });
  }

  async deleteCut(id: string): Promise<void> {
    return this.request<void>(`/Cuts/${id}`, {
      method: 'DELETE',
    });
  }

  // Shifts CRUD
  async getShift(id: string): Promise<Shift> {
    return this.request<Shift>(`/Shifts/${id}`);
  }

  async createShift(data: import('../types').CreateShiftRequest): Promise<string> {
    const backendData = {
      Name: data.name,
    };
    return this.request<string>('/Shifts', {
      method: 'POST',
      body: JSON.stringify(backendData),
    });
  }

  async updateShift(id: string, data: import('../types').UpdateShiftRequest): Promise<void> {
    const backendData = {
      Id: id,
      Name: data.name,
    };
    return this.request<void>(`/Shifts/${id}`, {
      method: 'PUT',
      body: JSON.stringify(backendData),
    });
  }

  async deleteShift(id: string): Promise<void> {
    return this.request<void>(`/Shifts/${id}`, {
      method: 'DELETE',
    });
  }

  // Base Questions CRUD
  async getBaseQuestion(id: string): Promise<BaseQuestion> {
    return this.request<BaseQuestion>(`/BaseQuestions/${id}`);
  }

  async createBaseQuestion(data: import('../types').CreateBaseQuestionRequest): Promise<string> {
    const backendData = {
      Statement: data.statement,
      Category: data.category,
      OrderIndex: data.orderIndex,
    };
    return this.request<string>('/BaseQuestions', {
      method: 'POST',
      body: JSON.stringify(backendData),
    });
  }

  async updateBaseQuestion(id: string, data: import('../types').UpdateBaseQuestionRequest): Promise<void> {
    const backendData = {
      Id: id,
      Statement: data.statement,
      Category: data.category,
      OrderIndex: data.orderIndex,
    };
    return this.request<void>(`/BaseQuestions/${id}`, {
      method: 'PUT',
      body: JSON.stringify(backendData),
    });
  }

  async deleteBaseQuestion(id: string): Promise<void> {
    return this.request<void>(`/BaseQuestions/${id}`, {
      method: 'DELETE',
    });
  }

  // Students Update and Delete (already have create and get)
  async updateStudent(id: string, data: import('../types').UpdateStudentRequest): Promise<void> {
    const backendData = {
      Id: id,
      ShiftId: data.shiftId,
      Document: data.document,
      PhoneNumber: data.phoneNumber,
      FullName: data.fullName,
    };
    return this.request<void>(`/Students/${id}`, {
      method: 'PUT',
      body: JSON.stringify(backendData),
    });
  }

  async deleteStudent(id: string): Promise<void> {
    return this.request<void>(`/Students/${id}`, {
      method: 'DELETE',
    });
  }

  // Program Types
  async getProgramTypes(page: number = 1, pageSize: number = 100): Promise<PaginatedResponse<import('../types').ProgramType>> {
    return this.request<PaginatedResponse<import('../types').ProgramType>>(`/ProgramTypes?Page=${page}&PageSize=${pageSize}`);
  }

  async getProgramType(id: string): Promise<import('../types').ProgramType> {
    return this.request<import('../types').ProgramType>(`/ProgramTypes/${id}`);
  }

  async createProgramType(data: import('../types').CreateProgramTypeRequest): Promise<string> {
    const backendData = {
      Code: data.code,
    };
    return this.request<string>('/ProgramTypes', {
      method: 'POST',
      body: JSON.stringify(backendData),
    });
  }

  async deleteProgramType(id: string): Promise<void> {
    return this.request<void>(`/ProgramTypes/${id}`, {
      method: 'DELETE',
    });
  }

  // Student Enrollments
  async getStudentEnrollments(
    page: number = 1,
    pageSize: number = 100,
    filters?: QueryFilters
  ): Promise<PaginatedResponse<import('../types').StudentEnrollment>> {
    const endpoint = this.buildPaginatedEndpoint('/StudentEnrollments', { page, pageSize }, filters);
    return this.request<PaginatedResponse<import('../types').StudentEnrollment>>(endpoint);
  }

  async getStudentEnrollment(id: string): Promise<import('../types').StudentEnrollment> {
    return this.request<import('../types').StudentEnrollment>(`/StudentEnrollments/${id}`);
  }

  async createStudentEnrollment(data: import('../types').CreateStudentEnrollmentRequest): Promise<string> {
    const backendData = {
      StudentId: data.studentId,
      ProgramId: data.programId,
      PeriodId: data.periodId,
      ModuleId: data.moduleId,
      ModuleSubjectId: data.moduleSubjectId,
      StudentShiftId: (data as any).studentShiftId || null,
    };
    return this.request<string>('/StudentEnrollments', {
      method: 'POST',
      body: JSON.stringify(backendData),
    });
  }

  async updateStudentEnrollment(id: string, data: import('../types').UpdateStudentEnrollmentRequest): Promise<void> {
    const backendData = {
      StudentId: data.studentId,
      ProgramId: data.programId,
      PeriodId: data.periodId,
      ModuleId: data.moduleId,
      ModuleSubjectId: data.moduleSubjectId,
      StudentShiftId: (data as any).studentShiftId || null,
    };
    return this.request<void>(`/StudentEnrollments/${id}`, {
      method: 'PUT',
      body: JSON.stringify(backendData),
    });
  }

  async deleteStudentEnrollment(id: string): Promise<void> {
    return this.request<void>(`/StudentEnrollments/${id}`, {
      method: 'DELETE',
    });
  }

  // Professor Subjects
  async getProfessorSubjects(
    page: number = 1,
    pageSize: number = 100,
    filters?: QueryFilters
  ): Promise<PaginatedResponse<import('../types').ProfessorSubject>> {
    const endpoint = this.buildPaginatedEndpoint('/ProfessorSubjects', { page, pageSize }, filters);
    return this.request<PaginatedResponse<import('../types').ProfessorSubject>>(endpoint);
  }

  async getProfessorSubject(id: string): Promise<import('../types').ProfessorSubject> {
    return this.request<import('../types').ProfessorSubject>(`/ProfessorSubjects/${id}`);
  }

  async createProfessorSubject(data: import('../types').CreateProfessorSubjectRequest): Promise<string> {
    const backendData = {
      ProfessorId: data.professorId,
      ModuleSubjectId: data.moduleSubjectId,
    };
    return this.request<string>('/ProfessorSubjects', {
      method: 'POST',
      body: JSON.stringify(backendData),
    });
  }

  async deleteProfessorSubject(id: string): Promise<void> {
    return this.request<void>(`/ProfessorSubjects/${id}`, {
      method: 'DELETE',
    });
  }

  // Module Subjects
  async getModuleSubjects(
    page: number = 1,
    pageSize: number = 100,
    filters?: QueryFilters
  ): Promise<PaginatedResponse<ModuleSubject>> {
    const endpoint = this.buildPaginatedEndpoint('/ModuleSubjects', { page, pageSize }, filters);
    return this.request<PaginatedResponse<ModuleSubject>>(endpoint);
  }

  async createModuleSubject(data: import('../types').CreateModuleSubjectRequest): Promise<string> {
    const backendData = {
      SubjectId: data.subjectId,
      ModuleId: data.moduleId,
      SubjectNumber: data.subjectNumber,
    };
    return this.request<string>('/ModuleSubjects', {
      method: 'POST',
      body: JSON.stringify(backendData),
    });
  }

  async updateModuleSubject(data: import('../types').UpdateModuleSubjectRequest): Promise<void> {
    const backendData = {
      SubjectId: data.subjectId,
      ModuleId: data.moduleId,
      SubjectNumber: data.subjectNumber,
    };
    return this.request<void>(`/ModuleSubjects/${data.id}`, {
      method: 'PUT',
      body: JSON.stringify(backendData),
    });
  }

  async deleteModuleSubject(id: string): Promise<void> {
    return this.request<void>(`/ModuleSubjects/${id}`, {
      method: 'DELETE',
    });
  }

  // Delete Evaluation Session (already have get and create)
  async deleteEvaluationSession(id: string): Promise<void> {
    return this.request<void>(`/EvaluationSession/${id}`, {
      method: 'DELETE',
    });
  }

  // Delete Shift Schedule (already have get, create, update)
  async deleteShiftSchedule(id: string): Promise<void> {
    return this.request<void>(`/shift-schedules/${id}`, {
      method: 'DELETE',
    });
  }

  // Base Question Answers - Get answers for evaluation
  async getBaseQuestionAnswers(
    page: number = 1,
    pageSize: number = 100,
    evaluationSessionId?: string
  ): Promise<PaginatedResponse<import('../types').BaseQuestionAnswer>> {
    const filters: QueryFilters = {};
    if (evaluationSessionId) {
      filters.evaluationSessionId = evaluationSessionId;
    }
    const endpoint = this.buildPaginatedEndpoint('/BaseQuestionAnswers', { page, pageSize }, filters);
    return this.request<PaginatedResponse<import('../types').BaseQuestionAnswer>>(endpoint);
  }

  async getBaseQuestionAnswer(id: string): Promise<import('../types').BaseQuestionAnswer> {
    return this.request<import('../types').BaseQuestionAnswer>(`/BaseQuestionAnswers/${id}`);
  }

  // Custom Question Answers - Get custom answers for evaluation
  async getCustomQuestionAnswers(
    page: number = 1,
    pageSize: number = 100,
    evaluationSessionId?: string
  ): Promise<PaginatedResponse<import('../types').CustomQuestionAnswer>> {
    const filters: QueryFilters = {};
    if (evaluationSessionId) {
      filters.evaluationSessionId = evaluationSessionId;
    }
    const endpoint = this.buildPaginatedEndpoint('/CustomQuestionAnswers', { page, pageSize }, filters);
    return this.request<PaginatedResponse<import('../types').CustomQuestionAnswer>>(endpoint);
  }

  async getCustomQuestionAnswer(id: string): Promise<import('../types').CustomQuestionAnswer> {
    return this.request<import('../types').CustomQuestionAnswer>(`/CustomQuestionAnswers/${id}`);
  }

  // Student by ID
  async getStudentById(id: string): Promise<Student> {
    return this.request<Student>(`/Students/${id}`);
  }

  // Cut Summaries - Get cut summaries for reports
  async getCutSummaries(
    page: number = 1,
    pageSize: number = 100,
    filters?: QueryFilters
  ): Promise<PaginatedResponse<import('../types').CutSummary>> {
    const endpoint = this.buildPaginatedEndpoint('/CutSummaries', { page, pageSize }, filters);
    return this.request<PaginatedResponse<import('../types').CutSummary>>(endpoint);
  }

  // Subject Summaries - Get subject summaries for reports
  async getSubjectSummaries(
    page: number = 1,
    pageSize: number = 100,
    filters?: QueryFilters
  ): Promise<PaginatedResponse<import('../types').SubjectSummary>> {
    const endpoint = this.buildPaginatedEndpoint('/SubjectSummaries', { page, pageSize }, filters);
    return this.request<PaginatedResponse<import('../types').SubjectSummary>>(endpoint);
  }

  // Generate missing subject summary
  async generateMissingSubjectSummary(data: {
    subjectId: string;
    professorId: string;
    moduleId: string;
    programId: string;
    periodId: string;
  }) {
    // Convert camelCase to PascalCase to match backend record properties
    const backendData = {
      SubjectId: data.subjectId,
      ProfessorId: data.professorId,
      ModuleId: data.moduleId,
      ProgramId: data.programId,
      PeriodId: data.periodId
    };

    const endpoint = `/SubjectSummaryGenerator/generate-missing`;
    return this.request<null>(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(backendData)
    });
  }

  // Student Shifts
  async getStudentShifts(
    page: number = 1,
    pageSize: number = 100,
    filters?: QueryFilters
  ): Promise<PaginatedResponse<StudentShift>> {
    const endpoint = this.buildPaginatedEndpoint('/StudentShifts', { page, pageSize }, filters);
    return this.request<PaginatedResponse<StudentShift>>(endpoint);
  }

  async getStudentShift(id: string): Promise<StudentShift> {
    return this.request<StudentShift>(`/StudentShifts/${id}`);
  }

  async createStudentShift(data: CreateStudentShiftRequest): Promise<string> {
    const backendData = {
      StudentId: data.studentId,
      ShiftId: data.shiftId,
    };
    return this.request<string>('/StudentShifts', {
      method: 'POST',
      body: JSON.stringify(backendData),
    });
  }

  async updateStudentShift(id: string, data: UpdateStudentShiftRequest): Promise<void> {
    const backendData = {
      Id: data.id,
      StudentId: data.studentId,
      ShiftId: data.shiftId,
    };
    return this.request<void>(`/StudentShifts/${id}`, {
      method: 'PUT',
      body: JSON.stringify(backendData),
    });
  }

  async deleteStudentShift(id: string): Promise<void> {
    return this.request<void>(`/StudentShifts/${id}`, {
      method: 'DELETE',
    });
  }

  // Schedule Suggestions (AI)
  async getScheduleSuggestion(shiftId: string, cutId: string): Promise<{
    shiftName: string;
    cutNumber: number;
    cutStatus: string;
    totalStudents: number;
    subjects: string[];
    existingSchedulesCount: number;
    aiSuggestion: string;
  }> {
    return this.request(`/ScheduleSuggestions/suggest`, {
      method: 'POST',
      body: JSON.stringify({ ShiftId: shiftId, CutId: cutId }),
    });
  }

  async getScheduleStatus(shiftId: string): Promise<{
    shiftName: string;
    schedules: {
      active: number;
      closed: number;
      total: number;
      details: Array<{
        id: string;
        scheduledDate: string;
        subjectOrder: number;
        classStartTime: string;
        classEndTime: string;
        evaluationMinutesBefore: number;
      }>;
    };
    evaluationSessions: {
      scheduled: number;
      inProgress: number;
      completed: number;
      canceled: number;
      total: number;
    };
    completionRate: number;
  }> {
    return this.request(`/ScheduleSuggestions/status/${shiftId}`);
  }

  // Congratulations (Top Professors)
  async getTopProfessors(minScore: number = 4.0, limit: number = 10): Promise<{
    totalTopProfessors: number;
    minScoreThreshold: number;
    professors: Array<{
      professorId: string;
      professorName: string;
      email: string | null;
      document: string;
      averageScore: number;
      totalEvaluations: number;
      subjects: string;
      programs: string;
      categoryScores: Record<string, number>;
      hasEmail: boolean;
    }>;
  }> {
    return this.request(`/Congratulations/top-professors?minScore=${minScore}&limit=${limit}`);
  }

  async sendCongratulations(professorIds: string[]): Promise<{
    totalRequested: number;
    totalSent: number;
    totalSkipped: number;
    totalErrors: number;
    results: Array<{
      professorId: string;
      professorName?: string;
      email?: string;
      averageScore?: number;
      status: string;
      message: string;
    }>;
  }> {
    return this.request(`/Congratulations/send`, {
      method: 'POST',
      body: JSON.stringify({ ProfessorIds: professorIds }),
    });
  }

  async previewCongratulation(professorId: string): Promise<{
    professorName: string;
    email: string;
    averageScore: number;
    totalEvaluations: number;
    subjects: string;
    program: string;
    categoryScores: Record<string, number>;
    htmlPreview: string;
  }> {
    return this.request(`/Congratulations/preview/${professorId}`, {
      method: 'POST',
    });
  }

  // Sentiment Analysis (AI)
  async analyzeProfessorSentiment(professorId: string): Promise<{
    professorId: string;
    professorName: string;
    totalTextResponses: number;
    analyzedResponses: number;
    averageScore: number;
    subject: string;
    sentimentAnalysis: string;
  }> {
    return this.request(`/SentimentAnalysis/professor/${professorId}`, {
      method: 'POST',
    });
  }

  async getSentimentAlerts(lowScoreThreshold: number = 2.5, minEvaluations: number = 3): Promise<{
    totalAlerts: number;
    highAlerts: number;
    mediumAlerts: number;
    lowScoreThreshold: number;
    minEvaluations: number;
    alerts: Array<{
      professorId: string;
      professorName: string;
      email: string | null;
      averageScore: number;
      totalEvaluations: number;
      subjects: string;
      alertLevel: string;
      message: string;
    }>;
  }> {
    return this.request(`/SentimentAnalysis/alerts?lowScoreThreshold=${lowScoreThreshold}&minEvaluations=${minEvaluations}`);
  }

  async getProfessorTrends(professorId: string): Promise<{
    professorId: string;
    professorName: string;
    trend: string;
    dataPoints: number;
    overallAverage: number;
    highestScore: number;
    lowestScore: number;
    trendData: Array<{
      date: string;
      averageScore: number;
      questionsAnswered: number;
      subject: string;
    }>;
  }> {
    return this.request(`/SentimentAnalysis/trends/${professorId}`);
  }
}

export const apiClient = new ApiClient();
