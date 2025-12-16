import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiClient } from '../services/api';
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
} from '../types';

export default function EvaluationSessions() {
  const navigate = useNavigate();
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
  const itemsPerPage = 10; // Mostrar 10 por página
  const [totalPages, setTotalPages] = useState(0);
  const [totalItems, setTotalItems] = useState(0);

  // Cache para estudiantes que no están en la lista local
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
        apiClient.getEvaluationSessions(currentPage, itemsPerPage), // Usar paginación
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

      // Actualizar la información de paginación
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
    // Primero buscar en la lista local de estudiantes
    const student = students.find((s) => s.id === id);
    if (student) {
      return student.fullName && student.document
        ? `${student.fullName} (${student.document})`
        : student.fullName || student.document || `ID: ${id.substring(0, 8)}`;
    }

    // Si no está en la lista local, buscar en el cache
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

    // Si no está en la lista local ni en el cache, hacer la llamada a la API
    try {
      const fetchedStudent = await apiClient.getStudent(id);
      // Guardar en cache
      studentCache.current[id] = fetchedStudent;
      return fetchedStudent.fullName && fetchedStudent.document
        ? `${fetchedStudent.fullName} (${fetchedStudent.document})`
        : fetchedStudent.fullName || fetchedStudent.document || `ID: ${id.substring(0, 8)}`;
    } catch (error) {
      // Si falla la llamada a la API, guardar null en cache para evitar múltiples intentos fallidos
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
      // Compatibilidad con estados antiguos
      NotStarted: { text: 'No Iniciada', color: 'info' },
      InProgress: { text: 'En Progreso', color: 'warning' },
      Completed: { text: 'Completada', color: 'success' },
    };
    const statusInfo = statusMap[status] || { text: status, color: 'secondary' };
    return statusInfo.text;
  };

  // Componente para mostrar el nombre del estudiante con carga asincrónica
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
      return <span className="text-gray-400">Cargando...</span>;
    }

    return <span>{studentInfo}</span>;
  };


  const canStartEvaluation = (session: EvaluationSession) => {
    // Solo se puede iniciar si está en estado IN_PROGRESS
    if (session.status === 'IN_PROGRESS') {
      return true;
    }

    // Si está programada, verificar que sea el MISMO DÍA y que ya pasó la hora
    if (session.status === 'SCHEDULED' && session.scheduledDateTime) {
      const scheduledDate = new Date(session.scheduledDateTime);
      const now = new Date();
      console.log('scheduledDate', scheduledDate);
      console.log('now', now);
      // Verificar que sea el MISMO DÍA (misma fecha, ignorando horas)
      const scheduledDateOnly = new Date(scheduledDate.getFullYear(), scheduledDate.getMonth(), scheduledDate.getDate());
      const currentDateOnly = new Date(now.getFullYear(), now.getMonth(), now.getDate());

      // Si es OTRO DÍA (futuro), NO permitir acceso
      if (currentDateOnly < scheduledDateOnly) {
        return false;
      }

      // Si es el MISMO DÍA, verificar que ya pasó la hora programada (incluye los 10 minutos de anticipación)
      if (currentDateOnly.getTime() === scheduledDateOnly.getTime()) {
        return now >= scheduledDate;
      }

      // Si es un día pasado, permitir (puede ser una evaluación pendiente del día anterior)
      // Pero solo si ya pasó la hora programada
      return now >= scheduledDate;
    }

    return false;
  };

  const handleStartEvaluation = (session: EvaluationSession) => {
    navigate(`/evaluation/${session.id}?studentId=${session.studentId}`);
  };

  if (loading) return <div className="max-w-6xl mx-auto p-4">Cargando sesiones...</div>;
  if (error) return (
    <div className="max-w-6xl mx-auto p-4">
      <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
        Error: {error}
      </div>
    </div>
  );

  return (
    <div className="max-w-6xl mx-auto p-4">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-gray-800">Sesiones de Evaluación</h1>
        <button
          onClick={() => setShowForm(!showForm)}
          className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded"
        >
          {showForm ? 'Cancelar' : 'Nueva Sesión'}
        </button>
      </div>

      {showForm && (
        <div className="bg-white p-6 rounded-lg shadow-md mb-6">
          <h2 className="text-xl font-semibold mb-4">Crear Nueva Sesión de Evaluación</h2>
          <p className="text-sm text-gray-600 mb-4">
            Seleccione la inscripción del estudiante y la asignación del profesor. El sistema validará que correspondan a la misma asignatura.
          </p>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-gray-700 text-sm font-bold mb-2">Inscripción del Estudiante:</label>
              <select
                value={formData.studentEnrollmentId}
                onChange={(e) => setFormData({ ...formData, studentEnrollmentId: e.target.value })}
                required
                className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline"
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
              <label className="block text-gray-700 text-sm font-bold mb-2">Asignación Profesor-Asignatura:</label>
              <select
                value={formData.professorSubjectId}
                onChange={(e) => setFormData({ ...formData, professorSubjectId: e.target.value })}
                required
                className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline"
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
              <label className="block text-gray-700 text-sm font-bold mb-2">Corte:</label>
              <select
                value={formData.cutId}
                onChange={(e) => setFormData({ ...formData, cutId: e.target.value })}
                required
                className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline"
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
            <button type="submit" className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded focus:outline-none focus:shadow-outline">
              Crear Sesión
            </button>
          </form>
        </div>
      )}

      <div className="bg-white shadow-md rounded-lg overflow-hidden">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Estudiante</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Profesor</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Estado</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Fecha Programada</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Acciones</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {sessions.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-6 py-4 whitespace-nowrap text-center text-sm text-gray-500">
                  No hay sesiones de evaluación
                </td>
              </tr>
            ) : (
              sessions.map((session) => (
                <tr key={session.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    <StudentNameDisplay studentId={session.studentId} />
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{getProfessorName(session.professorId)}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm">
                    <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                      session.status === 'COMPLETED' ? 'bg-green-100 text-green-800' :
                      session.status === 'IN_PROGRESS' ? 'bg-yellow-100 text-yellow-800' :
                      session.status === 'SCHEDULED' ? 'bg-blue-100 text-blue-800' :
                      session.status === 'CANCELED' ? 'bg-red-100 text-red-800' :
                      'bg-gray-100 text-gray-800'
                    }`}>
                      {getStatusBadge(session.status)}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    <div>
                      {session.scheduledDateTime
                        ? new Date(session.scheduledDateTime).toLocaleString('es-ES', {
                            year: 'numeric',
                            month: '2-digit',
                            day: '2-digit',
                            hour: '2-digit',
                            minute: '2-digit',
                            timeZone: 'America/Bogota', // Ajustar a la zona horaria correcta
                          })
                        : 'No programada'}
                    </div>
                    {session.scheduledDateTime && (() => {
                      const scheduledDate = new Date(session.scheduledDateTime);
                      const now = new Date();
                      const scheduledDateOnly = new Date(scheduledDate.getFullYear(), scheduledDate.getMonth(), scheduledDate.getDate());
                      const currentDateOnly = new Date(now.getFullYear(), now.getMonth(), now.getDate());

                      // Si es OTRO DÍA (futuro)
                      if (currentDateOnly < scheduledDateOnly) {
                        const daysDiff = Math.ceil((scheduledDateOnly.getTime() - currentDateOnly.getTime()) / (1000 * 60 * 60 * 24));
                        return (
                          <div className="text-xs text-orange-500 mt-1">
                            (En {daysDiff} día{daysDiff !== 1 ? 's' : ''})
                          </div>
                        );
                      }

                      // Si es el MISMO DÍA
                      if (currentDateOnly.getTime() === scheduledDateOnly.getTime()) {
                        if (now >= scheduledDate) {
                          return (
                            <div className="text-xs text-green-500 mt-1">
                              (Disponible)
                            </div>
                          );
                        } else {
                          const minutesRemaining = Math.ceil((scheduledDate.getTime() - now.getTime()) / (1000 * 60));
                          return (
                            <div className="text-xs text-orange-500 mt-1">
                              (Faltan {minutesRemaining} min)
                            </div>
                          );
                        }
                      }

                      // Si es un día pasado
                      return (
                        <div className="text-xs text-green-500 mt-1">
                          (Disponible)
                        </div>
                      );
                    })()}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm">
                    <button
                      onClick={() => handleStartEvaluation(session)}
                      className={`py-1 px-3 rounded ${
                        (!canStartEvaluation(session) || session.status === 'COMPLETED')
                          ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                          : 'bg-blue-500 hover:bg-blue-600 text-white'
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
                                  return `Aún no es la hora de responder. Faltan ${minutesRemaining} minutos. La evaluación estará disponible ${minutesRemaining} minutos antes del inicio de la clase.`;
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
        <div className="text-sm text-gray-700">
          Mostrando <span className="font-medium">{(currentPage - 1) * itemsPerPage + 1}</span> a <span className="font-medium">{Math.min(currentPage * itemsPerPage, totalItems)}</span> de{' '}
          <span className="font-medium">{totalItems}</span> resultados
        </div>
        <div className="flex space-x-2">
          <button
            onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
            disabled={currentPage === 1}
            className={`px-4 py-2 rounded-md ${currentPage === 1 ? 'bg-gray-200 cursor-not-allowed' : 'bg-blue-500 hover:bg-blue-600 text-white'}`}
          >
            Anterior
          </button>

          <span className="px-4 py-2 text-gray-700">
            Página {currentPage} de {totalPages}
          </span>

          <button
            onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
            disabled={currentPage === totalPages || totalPages === 0}
            className={`px-4 py-2 rounded-md ${currentPage === totalPages || totalPages === 0 ? 'bg-gray-200 cursor-not-allowed' : 'bg-blue-500 hover:bg-blue-600 text-white'}`}
          >
            Siguiente
          </button>
        </div>
      </div>
    </div>
  );
}
