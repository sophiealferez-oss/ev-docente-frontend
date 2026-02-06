import { useState, useEffect, useRef } from 'react';
import { apiClient } from '../../services/api';
import type {
  EvaluationSession,
  Student,
  Professor,
  Program,
  Period,
  Module,
  Subject,
  Cut,
  StudentEnrollment,
  ProfessorSubject,
  CreateEvaluationSessionRequest,
  ModuleSubject,
} from '../../types';

export default function EvaluationSessions() {
  const [sessions, setSessions] = useState<EvaluationSession[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [professors, setProfessors] = useState<Professor[]>([]);
  const [programs, setPrograms] = useState<Program[]>([]);
  const [periods, setPeriods] = useState<Period[]>([]);
  const [modules, setModules] = useState<Module[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [cuts, setCuts] = useState<Cut[]>([]);
  const [studentEnrollments, setStudentEnrollments] = useState<StudentEnrollment[]>([]);
  const [professorSubjects, setProfessorSubjects] = useState<ProfessorSubject[]>([]);
  const [moduleSubjects, setModuleSubjects] = useState<ModuleSubject[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState<CreateEvaluationSessionRequest>({
    studentEnrollmentId: '',
    professorSubjectId: '',
    cutId: '',
  });
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;
  const [totalPages, setTotalPages] = useState(0);
  const [totalItems, setTotalItems] = useState(0);

  const studentCache = useRef<Record<string, Student | null>>({});

  useEffect(() => {
    loadData();
  }, [currentPage]);

  const loadData = async () => {
    try {
      setLoading(true);
      setError(null);
      const [
        sessionsRes,
        studentsRes,
        professorsRes,
        programsRes,
        periodsRes,
        modulesRes,
        subjectsRes,
        cutsRes,
        enrollmentsRes,
        professorSubjectsRes,
        moduleSubjectsRes,
      ] = await Promise.all([
        apiClient.getEvaluationSessions(currentPage, itemsPerPage),
        apiClient.getStudents(),
        apiClient.getProfessors(),
        apiClient.getPrograms(),
        apiClient.getPeriods(),
        apiClient.getModules(),
        apiClient.getSubjects(),
        apiClient.getCuts(),
        apiClient.getStudentEnrollments(1, 1000),
        apiClient.getProfessorSubjects(1, 1000),
        apiClient.getModuleSubjects(1, 1000),
      ]);

      setSessions(sessionsRes.items || []);
      setStudents(studentsRes.items || []);
      setProfessors(professorsRes.items || []);
      setPrograms(programsRes.items || []);
      setPeriods(periodsRes.items || []);
      setModules(modulesRes.items || []);
      setSubjects(subjectsRes.items || []);
      setCuts(cutsRes.items || []);
      setStudentEnrollments(enrollmentsRes.items || []);
      setProfessorSubjects(professorSubjectsRes.items || []);
      setModuleSubjects(moduleSubjectsRes.items || []);

      if (sessionsRes.totalCount !== undefined) {
        setTotalItems(sessionsRes.totalCount);
        setTotalPages(Math.ceil(sessionsRes.totalCount / itemsPerPage));
      } else {
        setTotalItems(0);
        setTotalPages(0);
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Error al cargar datos';
      console.error('Error loading data:', err);
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiClient.createEvaluationSession(formData);
      setFormData({
        studentEnrollmentId: '',
        professorSubjectId: '',
        cutId: '',
      });
      setShowForm(false);
      loadData();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Error al crear sesión');
    }
  };

  const getStudentName = async (id: string) => {
    const student = students.find((s) => s.id === id);
    if (student) {
      return student.fullName && student.document
        ? `${student.fullName} (${student.document})`
        : student.fullName || student.document || `ID: ${id.substring(0, 8)}`;
    }

    if (studentCache.current[id]) {
      const cachedStudent = studentCache.current[id];
      if (cachedStudent) {
        return cachedStudent.fullName && cachedStudent.document
          ? `${cachedStudent.fullName} (${cachedStudent.document})`
          : cachedStudent.fullName || cachedStudent.document || `ID: ${id.substring(0, 8)}`;
      } else {
        return `ID: ${id.substring(0, 8)}... (Estudiante no encontrado)`;
      }
    }

    try {
      const fetchedStudent = await apiClient.getStudent(id);
      studentCache.current[id] = fetchedStudent;
      return fetchedStudent.fullName && fetchedStudent.document
        ? `${fetchedStudent.fullName} (${fetchedStudent.document})`
        : fetchedStudent.fullName || fetchedStudent.document || `ID: ${id.substring(0, 8)}`;
    } catch (error) {
      studentCache.current[id] = null;
      return `ID: ${id.substring(0, 8)}... (Estudiante no encontrado)`;
    }
  };

  const getProfessorName = (id: string) => {
    const professor = professors.find((p) => p.id === id);
    return professor ? (professor.fullName || 'Sin nombre') : id;
  };

  const getStatusBadge = (status: string) => {
    const statusMap: Record<string, { text: string; color: string }> = {
      SCHEDULED: { text: 'Programada', color: 'info' },
      IN_PROGRESS: { text: 'En Progreso', color: 'warning' },
      COMPLETED: { text: 'Completada', color: 'success' },
      CANCELED: { text: 'Cancelada', color: 'danger' },
      NotStarted: { text: 'No Iniciada', color: 'info' },
      InProgress: { text: 'En Progreso', color: 'warning' },
      Completed: { text: 'Completada', color: 'success' },
    };
    const statusInfo = statusMap[status] || { text: status, color: 'secondary' };
    return statusInfo.text;
  };

  const StudentNameDisplay = ({ studentId }: { studentId: string }) => {
    const [studentInfo, setStudentInfo] = useState<string | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
      const fetchStudentInfo = async () => {
        setLoading(true);
        const name = await getStudentName(studentId);
        setStudentInfo(name);
        setLoading(false);
      };

      fetchStudentInfo();
    }, [studentId]);

    if (loading) {
      return <span className="text-gray-500">Cargando...</span>;
    }

    return <span>{studentInfo}</span>;
  };

  const canStartEvaluation = (session: EvaluationSession) => {
    if (session.status === 'IN_PROGRESS') {
      return true;
    }

    if (session.status === 'SCHEDULED' && session.scheduledDateTime) {
      const scheduledDate = new Date(session.scheduledDateTime);
      const now = new Date();
      const scheduledDateOnly = new Date(scheduledDate.getFullYear(), scheduledDate.getMonth(), scheduledDate.getDate());
      const currentDateOnly = new Date(now.getFullYear(), now.getMonth(), now.getDate());

      if (currentDateOnly < scheduledDateOnly) {
        return false;
      }

      if (currentDateOnly.getTime() === scheduledDateOnly.getTime()) {
        return now >= scheduledDate;
      }

      return now >= scheduledDate;
    }

    return false;
  };

  const handleStartEvaluation = (session: EvaluationSession) => {
    window.location.href = `/evaluation/${session.id}?studentId=${session.studentId}`;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-white pt-20 px-4">
        <div className="max-w-6xl mx-auto text-center text-gray-600">Cargando sesiones...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-white pt-20 px-4">
        <div className="max-w-6xl mx-auto">
          <div className="bg-red-900/20 border border-red-800 text-red-400 px-6 py-4 rounded-lg">
            <h3 className="font-semibold mb-2">Error al cargar datos</h3>
            <p className="text-sm">{error}</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white pt-20 px-4 pb-12">
      {/* Hero Section */}
      <div className="relative mb-12 overflow-hidden rounded-2xl">
        <div
          className="absolute inset-0 bg-cover bg-center"
          style={{
            backgroundImage: `url('https://images.unsplash.com/photo-1427504494785-3a9ca7044f45?w=1920&q=80')`,
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#030568] via-[#030568]/95 to-[#030568]/80" />

        <div className="relative z-10 max-w-6xl mx-auto px-8 py-16">
          <p className="text-[10px] md:text-xs tracking-widest text-[#facc15] uppercase mb-3">
            Módulo de Evaluación
          </p>
          <h1 className="font-display text-4xl md:text-6xl tracking-wide text-white mb-4">
            SESIONES DE EVALUACIÓN
          </h1>
          <p className="text-white/70 text-sm max-w-2xl">
            Gestiona y accede a las sesiones de evaluación programadas
          </p>

          <button
            onClick={() => setShowForm(!showForm)}
            className="mt-6 bg-[#030568] hover:bg-[#030568]/80 text-white font-medium py-3 px-6 rounded-lg transition-colors inline-flex items-center gap-2"
          >
            <span>{showForm ? '×' : '+'}</span> {showForm ? 'Cancelar' : 'Nueva Sesión'}
          </button>
        </div>
      </div>

      <div className="max-w-6xl mx-auto">
        {/* Formulario */}
        {showForm && (
          <div className="bg-white border border-gray-200 rounded-lg p-6 shadow-sm mb-8">
            <h2 className="text-xl font-medium text-gray-900 mb-4">Crear Nueva Sesión de Evaluación</h2>
            <p className="text-sm text-gray-600 mb-6">
              Seleccione la inscripción del estudiante y la asignación del profesor. El sistema validará que correspondan a la misma asignatura.
            </p>
            <div className="space-y-4">
              <div>
                <label className="block text-gray-600 text-xs tracking-wide uppercase mb-2">
                  Inscripción del Estudiante:
                </label>
                <select
                  value={formData.studentEnrollmentId}
                  onChange={(e) => setFormData({ ...formData, studentEnrollmentId: e.target.value })}
                  required
                  className="w-full bg-gray-50 border border-gray-300 rounded-lg py-2.5 px-4 text-gray-900 text-sm focus:outline-none focus:border-[#030568] transition-colors"
                >
                  <option value="">Seleccione una inscripción...</option>
                  {studentEnrollments
                    .filter((enrollment) => !enrollment.isDeleted)
                    .map((enrollment) => {
                      const student = students.find(s => s.id === enrollment.studentId);
                      const program = programs.find(p => p.id === enrollment.programId);
                      const period = periods.find(p => p.id === enrollment.periodId);
                      const module = modules.find(m => m.id === enrollment.moduleId);
                      const moduleSubject = moduleSubjects.find(ms => ms.id === enrollment.moduleSubjectId);
                      const subject = subjects.find(s => s.id === moduleSubject?.subjectId);
                      const studentName = student ? `${student.document || 'N/A'} - ${student.fullName || 'Sin nombre'}` : 'Estudiante no encontrado';
                      const context = `${program?.name || 'N/A'} - Periodo ${period?.periodNumber || 'N/A'} - Módulo ${module?.moduleNumber || 'N/A'}${subject ? ` - ${subject.name || `Materia ${subject.subjectNumber}`}` : ''}`;
                      return (
                        <option key={enrollment.id} value={enrollment.id}>
                          {studentName} | {context}
                        </option>
                      );
                    })}
                </select>
              </div>
              <div>
                <label className="block text-gray-600 text-xs tracking-wide uppercase mb-2">
                  Asignación Profesor-Asignatura:
                </label>
                <select
                  value={formData.professorSubjectId}
                  onChange={(e) => setFormData({ ...formData, professorSubjectId: e.target.value })}
                  required
                  className="w-full bg-gray-50 border border-gray-300 rounded-lg py-2.5 px-4 text-gray-900 text-sm focus:outline-none focus:border-[#030568] transition-colors"
                >
                  <option value="">Seleccione una asignación...</option>
                  {professorSubjects
                    .filter((ps) => !ps.isDeleted)
                    .map((ps) => {
                      const professor = professors.find(p => p.id === ps.professorId);
                      const moduleSubject = moduleSubjects.find(ms => ms.id === ps.moduleSubjectId);
                      const subject = moduleSubject ? subjects.find(s => s.id === moduleSubject.subjectId) : null;
                      const professorName = professor?.fullName || 'Profesor no encontrado';
                      const subjectName = subject?.name || `Materia ${subject?.subjectNumber || 'N/A'}`;
                      return (
                        <option key={ps.id} value={ps.id}>
                          {professorName} - {subjectName}
                        </option>
                      );
                    })}
                </select>
              </div>
              <div>
                <label className="block text-gray-600 text-xs tracking-wide uppercase mb-2">Corte:</label>
                <select
                  value={formData.cutId}
                  onChange={(e) => setFormData({ ...formData, cutId: e.target.value })}
                  required
                  className="w-full bg-gray-50 border border-gray-300 rounded-lg py-2.5 px-4 text-gray-900 text-sm focus:outline-none focus:border-[#030568] transition-colors"
                >
                  <option value="">Seleccione un corte...</option>
                  {cuts
                    .filter((cut) => !cut.isDeleted)
                    .map((cut) => {
                      const moduleSubject = moduleSubjects.find(ms => ms.id === cut.moduleSubjectId);
                      const subject = moduleSubject ? subjects.find(s => s.id === moduleSubject.subjectId) : null;
                      return (
                        <option key={cut.id} value={cut.id}>
                          Corte {cut.cutNumber} - {subject?.name || `Materia ${subject?.subjectNumber || 'N/A'}`}
                        </option>
                      );
                    })}
                </select>
              </div>
              <button
                onClick={handleSubmit}
                className="bg-[#030568] hover:bg-[#030568]/80 text-white font-medium py-2.5 px-6 rounded-lg transition-colors"
              >
                Crear Sesión
              </button>
            </div>
          </div>
        )}

        {/* Tabla */}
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
                  Estado
                </th>
                <th className="px-6 py-4 text-left text-xs font-medium text-gray-600 uppercase tracking-wider">
                  Fecha Programada
                </th>
                <th className="px-6 py-4 text-left text-xs font-medium text-gray-600 uppercase tracking-wider">
                  Acciones
                </th>
              </tr>
            </thead>
            <tbody>
              {sessions.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-8 text-center text-sm text-gray-500">
                    No hay sesiones de evaluación
                  </td>
                </tr>
              ) : (
                sessions.map((session) => (
                  <tr key={session.id} className="border-b border-gray-200 hover:bg-gray-100 transition-colors">
                    <td className="px-6 py-4 text-sm text-gray-900">
                      <StudentNameDisplay studentId={session.studentId} />
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-600">{getProfessorName(session.professorId)}</td>
                    <td className="px-6 py-4 text-sm">
                      <span className={`px-2.5 py-1 inline-flex text-xs font-medium rounded-full ${
                        session.status === 'COMPLETED' ? 'bg-green-500/20 text-green-400' :
                        session.status === 'IN_PROGRESS' ? 'bg-yellow-500/20 text-yellow-400' :
                        session.status === 'SCHEDULED' ? 'bg-blue-500/20 text-blue-400' :
                        session.status === 'CANCELED' ? 'bg-red-500/20 text-red-400' :
                        'bg-gray-500/20 text-gray-600'
                      }`}>
                        {getStatusBadge(session.status)}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-600">
                      <div>
                        {session.scheduledDateTime
                          ? new Date(session.scheduledDateTime).toLocaleString('es-ES', {
                              year: 'numeric',
                              month: '2-digit',
                              day: '2-digit',
                              hour: '2-digit',
                              minute: '2-digit',
                              timeZone: 'America/Bogota',
                            })
                          : 'No programada'}
                      </div>
                      {session.scheduledDateTime && (() => {
                        const scheduledDate = new Date(session.scheduledDateTime);
                        const now = new Date();
                        const scheduledDateOnly = new Date(scheduledDate.getFullYear(), scheduledDate.getMonth(), scheduledDate.getDate());
                        const currentDateOnly = new Date(now.getFullYear(), now.getMonth(), now.getDate());

                        if (currentDateOnly < scheduledDateOnly) {
                          const daysDiff = Math.ceil((scheduledDateOnly.getTime() - currentDateOnly.getTime()) / (1000 * 60 * 60 * 24));
                          return (
                            <div className="text-xs text-orange-400 mt-1">
                              (En {daysDiff} día{daysDiff !== 1 ? 's' : ''})
                            </div>
                          );
                        }

                        if (currentDateOnly.getTime() === scheduledDateOnly.getTime()) {
                          if (now >= scheduledDate) {
                            return (
                              <div className="text-xs text-green-400 mt-1">
                                (Disponible)
                              </div>
                            );
                          } else {
                            const minutesRemaining = Math.ceil((scheduledDate.getTime() - now.getTime()) / (1000 * 60));
                            return (
                              <div className="text-xs text-orange-400 mt-1">
                                (Faltan {minutesRemaining} min)
                              </div>
                            );
                          }
                        }

                        return (
                          <div className="text-xs text-green-400 mt-1">
                            (Disponible)
                          </div>
                        );
                      })()}
                    </td>
                    <td className="px-6 py-4 text-sm">
                      <button
                        onClick={() => handleStartEvaluation(session)}
                        className={`py-2 px-4 rounded-lg text-sm font-medium transition-colors ${
                          (!canStartEvaluation(session) || session.status === 'COMPLETED')
                            ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                            : 'bg-[#030568] hover:bg-[#030568]/80 text-white'
                        }`}
                        disabled={!canStartEvaluation(session) || session.status === 'COMPLETED'}
                        title={
                          !canStartEvaluation(session)
                            ? session.status === 'SCHEDULED' && session.scheduledDateTime
                              ? (() => {
                                  const scheduledDate = new Date(session.scheduledDateTime);
                                  const now = new Date();
                                  const scheduledDateOnly = new Date(scheduledDate.getFullYear(), scheduledDate.getMonth(), scheduledDate.getDate());
                                  const currentDateOnly = new Date(now.getFullYear(), now.getMonth(), now.getDate());

                                  if (currentDateOnly < scheduledDateOnly) {
                                    return 'Aún no es la fecha de responder. La evaluación está programada para otro día.';
                                  } else if (currentDateOnly.getTime() === scheduledDateOnly.getTime()) {
                                    const minutesRemaining = Math.ceil((scheduledDate.getTime() - now.getTime()) / (1000 * 60));
                                    return `Aún no es la hora de responder. Faltan ${minutesRemaining} minutos.`;
                                  }
                                  return 'Aún no es la fecha de responder.';
                                })()
                              : 'No se puede iniciar la evaluación con el estado actual'
                            : 'Iniciar evaluación'
                        }
                      >
                        {session.status === 'COMPLETED'
                          ? 'Finalizada'
                          : !canStartEvaluation(session)
                          ? 'No disponible'
                          : 'Evaluar'}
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
            <span className="text-gray-900 font-medium">{Math.min(currentPage * itemsPerPage, totalItems)}</span> de{' '}
            <span className="text-gray-900 font-medium">{totalItems}</span> resultados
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
              Página <span className="text-gray-900">{currentPage}</span> de <span className="text-gray-900">{totalPages}</span>
            </span>

            <button
              onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
              disabled={currentPage === totalPages || totalPages === 0}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                currentPage === totalPages || totalPages === 0
                  ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                  : 'bg-white text-gray-900 border border-gray-200 hover:border-[#030568]'
              }`}
            >
              Siguiente →
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
