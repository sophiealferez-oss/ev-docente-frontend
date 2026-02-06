import { useState, useEffect } from 'react';
import { apiClient } from '../../services/api';
import type {
  EvaluationSession,
  BaseQuestionAnswer,
  CustomQuestionAnswer,
  BaseQuestion,
  CustomQuestion,
  Professor,
  Subject,
  Student,
  Period,
  Cut,
  Program,
  ModuleSubject,
  Module
} from '../../types';

interface EvaluationDetail {
  session: EvaluationSession;
  student: Student | null;
  professor: Professor | null;
  subject: Subject | null;
  period: Period | null;
  program: Program | null;
  cut: Cut | null;
  moduleSubject: ModuleSubject | null;
  module: Module | null;
  baseAnswers: Array<BaseQuestionAnswer & { studentAnswer?: string | null; question?: BaseQuestion }>;
  customAnswers: Array<CustomQuestionAnswer & { question?: CustomQuestion }>;
}

export default function EvaluationResults() {
  const [loading, setLoading] = useState(true);
  const [sessions, setSessions] = useState<EvaluationSession[]>([]);
  const [baseAnswers, setBaseAnswers] = useState<BaseQuestionAnswer[]>([]);
  const [customAnswers, setCustomAnswers] = useState<CustomQuestionAnswer[]>([]);
  const [baseQuestions, setBaseQuestions] = useState<BaseQuestion[]>([]);
  const [customQuestions, setCustomQuestions] = useState<CustomQuestion[]>([]);
  const [professors, setProfessors] = useState<Professor[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [periods, setPeriods] = useState<Period[]>([]);
  const [programs, setPrograms] = useState<Program[]>([]);
  const [cuts, setCuts] = useState<Cut[]>([]);
  const [modules, setModules] = useState<Module[]>([]);
  const [moduleSubjects, setModuleSubjects] = useState<ModuleSubject[]>([]);

  const [filterProfessor, setFilterProfessor] = useState('');
  const [filterSubject, setFilterSubject] = useState('');
  const [filterModuleSubject, setFilterModuleSubject] = useState('');
  const [filterPeriod, setFilterPeriod] = useState('');
  const [filterCut, setFilterCut] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [searchStudent, setSearchStudent] = useState('');
  const [selectedEvaluation, setSelectedEvaluation] = useState<EvaluationDetail | null>(null);

  // Function to create filters object for API call
  const getFiltersForApi = () => {
    const filters: Record<string, string> = {};

    // Only add status filter if a specific status is selected, otherwise default to 'COMPLETED'
    if (filterStatus) {
      filters['status'] = filterStatus;
    } else {
      filters['status'] = 'COMPLETED'; // Default to COMPLETED if no status filter selected
    }

    if (filterProfessor) filters['ProfessorId'] = filterProfessor;
    if (filterSubject) filters['SubjectId'] = filterSubject;
    if (filterPeriod) filters['PeriodId'] = filterPeriod;
    if (filterCut) filters['CutId'] = filterCut;
    if (searchStudent) filters['SearchStudent'] = searchStudent;

    return filters;
  };

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  useEffect(() => {
    setCurrentPage(1); // Reset to first page when filters change
  }, [filterProfessor, filterSubject, filterPeriod, filterCut, filterStatus, searchStudent]);

  useEffect(() => {
    loadData();
  }, [currentPage, filterProfessor, filterSubject, filterPeriod, filterCut, filterStatus, searchStudent]); // Add currentPage and filters to dependency array

  const loadData = async () => {
    try {
      setLoading(true);
      const [
        sessionsRes,
        baseAnswersRes,
        customAnswersRes,
        baseQuestionsRes,
        customQuestionsRes,
        professorsRes,
        subjectsRes,
        studentsRes,
        periodsRes,
        programsRes,
        cutsRes,
        modulesRes,
        moduleSubjectsRes,
      ] = await Promise.all([
        apiClient.getEvaluationSessions(currentPage, itemsPerPage, getFiltersForApi()), // Apply pagination and filters
        apiClient.getBaseQuestionAnswers(1, 10000),
        apiClient.getCustomQuestionAnswers(1, 10000),
        apiClient.getBaseQuestions(1, 1000),
        apiClient.getCustomQuestions(),
        apiClient.getProfessors(1, 1000),
        apiClient.getSubjects(1, 1000),
        apiClient.getStudents(1, 1000),
        apiClient.getPeriods(1, 1000),
        apiClient.getPrograms(1, 1000),
        apiClient.getCuts(1, 1000),
        apiClient.getModules(),
        apiClient.getModuleSubjects(),
      ]);

      setSessions(sessionsRes.items || []);
      setBaseAnswers(baseAnswersRes.items || []);
      setCustomAnswers(customAnswersRes.items || []);
      setBaseQuestions(baseQuestionsRes.items || []);
      setCustomQuestions(customQuestionsRes.items || []);
      setProfessors(professorsRes.items || []);
      setSubjects(subjectsRes.items || []);
      setStudents(studentsRes.items || []);
      setPeriods(periodsRes.items || []);
      setPrograms(programsRes.items || []);
      setCuts(cutsRes.items || []);
      setModules(modulesRes.items || []);
      setModuleSubjects(moduleSubjectsRes.items || []);
    } catch (err) {
      console.error('Error loading data:', err);
    } finally {
      setLoading(false);
    }
  };

  // Since we now filter on the API side, we just return the sessions
  const getFilteredSessions = () => {
    return sessions.filter(session => {
      if (session.status !== 'COMPLETED') return false;
      if (filterProfessor && session.professorId !== filterProfessor) return false;
      if (filterModuleSubject && (session as any).moduleSubjectId !== filterModuleSubject) return false;
      if (filterPeriod && session.periodId !== filterPeriod) return false;
      if (filterCut && session.cutId !== filterCut) return false;
      if (filterStatus && session.status !== filterStatus) return false;

      if (searchStudent) {
        const student = students.find(s => s.id === session.studentId);
        const searchLower = searchStudent.toLowerCase();
        if (!student?.fullName?.toLowerCase().includes(searchLower) &&
            !student?.document?.toLowerCase().includes(searchLower)) {
          return false;
        }
      }

      return true;
    });
  };

  const getEvaluationDetail = (sessionId: string): EvaluationDetail | null => {
    const session = sessions.find(s => s.id === sessionId);
    if (!session) return null;

    const sessionBaseAnswers = baseAnswers
      .filter(a => a.evaluationSessionId === sessionId)
      .map(answer => ({
        ...answer,
        question: baseQuestions.find(q => q.id === answer.baseQuestionId)
      }));

    const sessionCustomAnswers = customAnswers
      .filter(a => a.evaluationSessionId === sessionId)
      .map(answer => ({
        ...answer,
        question: customQuestions.find(q => q.id === answer.customQuestionId)
      }));

    return {
      session,
      student: students.find(s => s.id === session.studentId) || null,
      professor: professors.find(p => p.id === session.professorId) || null,
      subject: subjects.find(s => s.id === session.subjectId) || null,
      period: periods.find(p => p.id === session.periodId) || null,
      program: programs.find(p => p.id === session.programId) || null,
      cut: cuts.find(c => c.id === session.cutId) || null,
      moduleSubject: moduleSubjects.find(ms => ms.id === (session as any).moduleSubjectId) || null,
      module: modules.find(m => m.id === session.moduleId) || null,
      baseAnswers: sessionBaseAnswers,
      customAnswers: sessionCustomAnswers,
    };
  };

  // Función auxiliar para obtener nombre o valor de un elemento en una lista
  const getName = (id: string, list: any[], field: string = 'fullName') => {
    if (!id) return 'N/A'; // Si no hay ID, retornar N/A directamente
    const item = list.find(i => i.id === id);
    return item?.[field] || item?.name || 'N/A';
  };

  const getModuleSubjectName = (moduleSubjectId: string) => {
    if (!moduleSubjectId || moduleSubjectId === 'null' || moduleSubjectId === 'undefined') return 'N/A';
    const moduleSubject = moduleSubjects.find(ms => ms.id === moduleSubjectId);
    if (moduleSubject) {
      const moduleName = moduleSubject.subjectName || `Materia ${moduleSubject.subjectNumber}`;
      const moduleNumber = modules.find(m => m.id === moduleSubject.moduleId)?.moduleNumber || 'N/A';
      return `${moduleName} - Módulo ${moduleNumber}, Materia #${moduleSubject.subjectNumber}`;
    } else {
      return 'Materia Módulo no encontrada';
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-white pt-20 px-4">
        <div className="max-w-6xl mx-auto text-center text-gray-600">Cargando resultados...</div>
      </div>
    );
  }

  const filteredSessions = getFilteredSessions();

  return (
    <div className="min-h-screen bg-white pt-20 px-4 pb-12">
      {/* Hero Section */}
      <div className="relative mb-12 overflow-hidden rounded-2xl">
        <div
          className="absolute inset-0 bg-cover bg-center"
          style={{
            backgroundImage: `url('https://images.unsplash.com/photo-1434030216411-0b793f4b4173?w=1920&q=80')`,
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#030568] via-[#030568]/95 to-[#030568]/80" />

        <div className="relative z-10 max-w-6xl mx-auto px-8 py-16">
          <p className="text-[10px] md:text-xs tracking-widest text-[#facc15] uppercase mb-3">
            Módulo de Evaluación
          </p>
          <h1 className="font-display text-4xl md:text-6xl tracking-wide text-white mb-4">
            RESULTADOS DE EVALUACIONES
          </h1>
          <p className="text-white/70 text-sm max-w-2xl">
            Consulta y analiza los resultados de las evaluaciones completadas
          </p>
        </div>
      </div>

      <div className="max-w-6xl mx-auto">
        {/* Filters Section */}
        <div className="mb-8">
          <div className="bg-white border border-gray-200 rounded-lg p-6 shadow-sm">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xs tracking-widest uppercase text-gray-600">Filtros de Búsqueda</h2>
              {(filterProfessor || filterSubject || filterModuleSubject || filterPeriod || filterCut || filterStatus || searchStudent) && (
                <button
                  onClick={() => {
                    setFilterProfessor('');
                    setFilterSubject('');
                    setFilterModuleSubject('');
                    setFilterPeriod('');
                    setFilterCut('');
                    setFilterStatus('');
                    setSearchStudent('');
                    setCurrentPage(1); // Reset to first page when clearing filters
                  }}
                  className="text-xs text-[#030568] hover:text-[#030568]/80 transition-colors"
                >
                  × Limpiar filtros
                </button>
              )}
            </div>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              <div>
                <label className="block text-gray-600 text-xs tracking-wide uppercase mb-2">Profesor:</label>
                <select
                  value={filterProfessor}
                  onChange={(e) => {
                    setFilterProfessor(e.target.value);
                    setCurrentPage(1); // Reset to first page when filter changes
                  }}
                  className="w-full bg-gray-50 border border-gray-300 rounded-lg py-2.5 px-4 text-gray-900 text-sm focus:outline-none focus:border-[#030568] transition-colors"
                >
                  <option value="">Todos los profesores</option>
                  {professors.filter(p => !p.isDeleted).map(p => (
                    <option key={p.id} value={p.id}>{p.fullName || 'Sin nombre'}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-gray-600 text-xs tracking-wide uppercase mb-2">Materia Módulo:</label>
                <select
                  value={filterModuleSubject}
                  onChange={(e) => setFilterModuleSubject(e.target.value)}
                  className="w-full bg-gray-50 border border-gray-300 rounded-lg py-2.5 px-4 text-gray-900 text-sm focus:outline-none focus:border-[#030568] transition-colors"
                >
                  <option value="">Todas las materias módulo</option>
                  {moduleSubjects
                    .filter((moduleSubject) => !moduleSubject.isDeleted)
                    .map((moduleSubject) => (
                      <option key={moduleSubject.id} value={moduleSubject.id}>
                        {moduleSubject.subjectName || `Materia ${moduleSubject.subjectNumber}`} - Módulo {modules.find(m => m.id === moduleSubject.moduleId)?.moduleNumber || 'N/A'}, Materia #{moduleSubject.subjectNumber}
                      </option>
                    ))}
                </select>
              </div>

              <div>
                <label className="block text-gray-600 text-xs tracking-wide uppercase mb-2">Periodo:</label>
                <select
                  value={filterPeriod}
                  onChange={(e) => {
                    setFilterPeriod(e.target.value);
                    setCurrentPage(1); // Reset to first page when filter changes
                  }}
                  className="w-full bg-gray-50 border border-gray-300 rounded-lg py-2.5 px-4 text-gray-900 text-sm focus:outline-none focus:border-[#030568] transition-colors"
                >
                  <option value="">Todos los periodos</option>
                  {periods.filter(p => !p.isDeleted).map(p => (
                    <option key={p.id} value={p.id}>Periodo {p.periodNumber}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-gray-600 text-xs tracking-wide uppercase mb-2">Corte:</label>
                <select
                  value={filterCut}
                  onChange={(e) => {
                    setFilterCut(e.target.value);
                    setCurrentPage(1); // Reset to first page when filter changes
                  }}
                  className="w-full bg-gray-50 border border-gray-300 rounded-lg py-2.5 px-4 text-gray-900 text-sm focus:outline-none focus:border-[#030568] transition-colors"
                >
                  <option value="">Todos los cortes</option>
                  {cuts.filter(c => !c.isDeleted).map(c => (
                    <option key={c.id} value={c.id}>Corte {c.cutNumber}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-gray-600 text-xs tracking-wide uppercase mb-2">Estado:</label>
                <select
                  value={filterStatus}
                  onChange={(e) => {
                    setFilterStatus(e.target.value);
                    setCurrentPage(1); // Reset to first page when filter changes
                  }}
                  className="w-full bg-gray-50 border border-gray-300 rounded-lg py-2.5 px-4 text-gray-900 text-sm focus:outline-none focus:border-[#030568] transition-colors"
                >
                  <option value="">Todos los estados</option>
                  <option value="PENDING">Pendiente</option>
                  <option value="IN_PROGRESS">En Progreso</option>
                  <option value="COMPLETED">Completado</option>
                  <option value="CANCELLED">Cancelado</option>
                </select>
              </div>

              <div>
                <label className="block text-gray-600 text-xs tracking-wide uppercase mb-2">Buscar Estudiante:</label>
                <input
                  type="text"
                  value={searchStudent}
                  onChange={(e) => {
                    setSearchStudent(e.target.value);
                    setCurrentPage(1); // Reset to first page when filter changes
                  }}
                  placeholder="Nombre o documento..."
                  className="w-full bg-gray-50 border border-gray-300 rounded-lg py-2.5 px-4 text-gray-900 text-sm placeholder-gray-400 focus:outline-none focus:border-[#030568] transition-colors"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-8">
          <div className="bg-white border border-gray-200 rounded-lg p-6 shadow-sm text-center">
            <div className="text-4xl font-bold text-[#030568] mb-2">
              {filteredSessions.length}
            </div>
            <div className="text-xs tracking-wide uppercase text-gray-600">Evaluaciones Completadas</div>
          </div>

          <div className="bg-white border border-gray-200 rounded-lg p-6 shadow-sm text-center">
            <div className="text-4xl font-bold text-[#030568] mb-2">
              {new Set(filteredSessions.map(s => s.professorId)).size}
            </div>
            <div className="text-xs tracking-wide uppercase text-gray-600">Profesores Evaluados</div>
          </div>
        </div>

        {/* Results Table */}
        <div className="bg-white border border-gray-200 rounded-lg overflow-hidden shadow-sm">
          <table className="min-w-full">
            <thead>
              <tr className="border-b border-gray-200">
                <th className="px-6 py-4 text-left text-xs font-medium text-gray-600 uppercase tracking-wider">
                  Estudiante
                </th>
                <th className="px-6 py-4 text-left text-xs font-medium text-gray-600 uppercase tracking-wider">
                  Profesor
                </th>
                <th className="px-6 py-4 text-left text-xs font-medium text-gray-600 uppercase tracking-wider">
                  Materia Módulo
                </th>
                <th className="px-6 py-4 text-left text-xs font-medium text-gray-600 uppercase tracking-wider">
                  Periodo
                </th>
                <th className="px-6 py-4 text-left text-xs font-medium text-gray-600 uppercase tracking-wider">
                  Corte
                </th>
                <th className="px-6 py-4 text-left text-xs font-medium text-gray-600 uppercase tracking-wider">
                  Fecha
                </th>
                <th className="px-6 py-4 text-left text-xs font-medium text-gray-600 uppercase tracking-wider">
                  Acciones
                </th>
              </tr>
            </thead>
            <tbody>
              {filteredSessions.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-8 text-center text-sm text-gray-500">
                    No hay evaluaciones completadas con los filtros seleccionados
                  </td>
                </tr>
              ) : (
                filteredSessions.map(session => (
                  <tr key={session.id} className="border-b border-gray-200 hover:bg-gray-100 transition-colors">
                    <td className="px-6 py-4 text-sm text-gray-900">{getName(session.studentId, students)}</td>
                    <td className="px-6 py-4 text-sm text-gray-600">{getName(session.professorId, professors)}</td>
                    <td className="px-6 py-4 text-sm text-gray-600">{getModuleSubjectName((session as any).moduleSubjectId)}</td>
                    <td className="px-6 py-4 text-sm text-gray-600">Periodo {periods.find(p => p.id === session.periodId)?.periodNumber || 'N/A'}</td>
                    <td className="px-6 py-4 text-sm text-gray-600">Corte {cuts.find(c => c.id === session.cutId)?.cutNumber || 'N/A'}</td>
                    <td className="px-6 py-4 text-sm text-gray-600">{session.completedAt ? new Date(session.completedAt).toLocaleDateString() : session.registeredAt ? new Date(session.registeredAt).toLocaleDateString() : 'N/A'}</td>
                    <td className="px-6 py-4 text-sm">
                      <button
                        onClick={() => setSelectedEvaluation(getEvaluationDetail(session.id))}
                        className="text-[#030568] hover:text-[#030568]/80 transition-colors inline-flex items-center gap-1"
                      >
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                        </svg>
                        Ver Detalle
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Paginación */}
        <div className="mt-6 flex items-center justify-between">
          <div className="text-sm text-gray-600">
            Mostrando <span className="text-gray-900 font-medium">{(currentPage - 1) * itemsPerPage + 1}</span> a{' '}
            <span className="text-gray-900 font-medium">{Math.min(currentPage * itemsPerPage, filteredSessions.length)}</span> de{' '}
            <span className="text-gray-900 font-medium">{filteredSessions.length}</span> resultados
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
              disabled={currentPage === 1}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                currentPage === 1
                  ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                  : 'bg-white text-gray-900 border border-gray-200 hover:border-[#030568]'
              }`}
            >
              ← Anterior
            </button>

            <span className="px-4 py-2 text-sm text-gray-600">
              Página <span className="text-gray-900">{currentPage}</span> de <span className="text-gray-900">{Math.ceil(filteredSessions.length / itemsPerPage)}</span>
            </span>

            <button
              onClick={() => setCurrentPage(Math.min(Math.ceil(filteredSessions.length / itemsPerPage), currentPage + 1))}
              disabled={currentPage === Math.ceil(filteredSessions.length / itemsPerPage) || filteredSessions.length === 0}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                currentPage === Math.ceil(filteredSessions.length / itemsPerPage) || filteredSessions.length === 0
                  ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                  : 'bg-white text-gray-900 border border-gray-200 hover:border-[#030568]'
              }`}
            >
              Siguiente →
            </button>
          </div>
        </div>
      </div>

      {/* Detail Modal */}
      {selectedEvaluation && (
        <div
          className="fixed inset-0 backdrop-blur-sm bg-black bg-opacity-70 flex items-center justify-center z-50 p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setSelectedEvaluation(null);
            }
          }}
        >
          <div className="bg-white border border-gray-200 rounded-lg p-6 shadow-sm max-w-3xl w-full max-h-[90vh] overflow-auto">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-medium text-gray-900">Detalle de Evaluación</h2>
              <button
                onClick={() => setSelectedEvaluation(null)}
                className="text-gray-600 hover:text-gray-900 text-2xl transition-colors"
              >×</button>
            </div>

            {/* Info Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
              <div className="p-4 bg-white border border-gray-200 rounded-lg">
                <div className="text-xs tracking-wide uppercase text-gray-600 mb-1">Estudiante</div>
                <div className="font-medium text-gray-900">{selectedEvaluation.student?.fullName || 'N/A'}</div>
              </div>
              <div className="p-4 bg-white border border-gray-200 rounded-lg">
                <div className="text-xs tracking-wide uppercase text-gray-600 mb-1">Profesor</div>
                <div className="font-medium text-gray-900">{selectedEvaluation.professor?.fullName || 'N/A'}</div>
              </div>
              <div className="p-4 bg-white border border-gray-200 rounded-lg">
                <div className="text-xs tracking-wide uppercase text-gray-600 mb-1">Materia Módulo</div>
                <div className="font-medium text-gray-900">{selectedEvaluation.moduleSubject ?
                  `${selectedEvaluation.moduleSubject.subjectName || `Materia ${selectedEvaluation.moduleSubject.subjectNumber}`} - Módulo ${selectedEvaluation.module?.moduleNumber || 'N/A'}, Materia #${selectedEvaluation.moduleSubject.subjectNumber}`
                  : getModuleSubjectName((selectedEvaluation.session as any).moduleSubjectId)}</div>
              </div>
              <div className="p-4 bg-white border border-gray-200 rounded-lg">
                <div className="text-xs tracking-wide uppercase text-gray-600 mb-1">Corte</div>
                <div className="font-medium text-gray-900">Corte {selectedEvaluation.cut?.cutNumber || 'N/A'}</div>
              </div>
            </div>

            {/* Base Questions Answers */}
            <h3 className="text-lg font-medium text-gray-900 mb-4">Preguntas base</h3>
            <div className="mb-6 space-y-3">
              {selectedEvaluation.baseAnswers.map((answer, idx) => (
                <div key={answer.id} className="p-4 bg-white border border-gray-200 rounded-lg">
                  <div className="font-medium text-gray-900 mb-3">
                    {idx + 1}. {answer.question?.statement || 'Pregunta no encontrada'}
                  </div>
                  {answer.score !== null && (
                    <div className="p-3 bg-white rounded text-sm mb-2">
                      <span className="text-gray-600">Calificación:</span>{' '}
                      <span className="text-[#030568] font-medium">{answer.score}/5</span>
                    </div>
                  )}
                  {answer.studentAnswer && (
                    <div className="p-3 bg-white rounded text-sm mb-2">
                      <span className="text-gray-600">Respuesta:</span>{' '}
                      <span className="text-gray-900">{answer.studentAnswer}</span>
                    </div>
                  )}
                  {answer.question?.category && (
                    <div className="text-xs text-gray-500 mt-2">
                      Categoría: {answer.question.category}
                    </div>
                  )}
                </div>
              ))}
            </div>

            {/* Custom Questions Answers */}
            {selectedEvaluation.customAnswers.length > 0 && (
              <>
                <h3 className="text-lg font-medium text-gray-900 mb-4">Preguntas Personalizadas (Generadas por IA)</h3>
                <div className="mb-6 space-y-3">
                  {selectedEvaluation.customAnswers.map((answer, idx) => (
                    <div key={answer.id} className="p-4 bg-[#030568]/10 border border-[#030568]/20 rounded-lg">
                      <div className="font-medium text-gray-900 mb-3">
                        {idx + 1}. {answer.question?.statementCustom || 'Pregunta no encontrada'}
                      </div>
                      <div className="p-3 bg-white rounded text-sm">
                        <span className="text-gray-600">Respuesta:</span>{' '}
                        <span className="text-gray-900">{answer.studentAnswer}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}

            {/* Summary Section */}
            {selectedEvaluation.session.summary && (
              <div className="mb-6">
                <h3 className="text-lg font-medium text-gray-900 mb-4">Resumen de Evaluación</h3>
                <div className="p-4 bg-blue-500/10 border border-blue-500/20 rounded-lg">
                  <p className="text-gray-600 whitespace-pre-wrap text-sm">{selectedEvaluation.session.summary}</p>
                </div>
              </div>
            )}

            <div className="mt-6 text-right">
              <button
                onClick={() => setSelectedEvaluation(null)}
                className="bg-[#030568] hover:bg-[#030568]/80 text-white font-medium py-2.5 px-6 rounded-lg transition-colors"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
