import { useState, useEffect } from 'react';
import { apiClient } from '../services/api';
import { useNavigate } from 'react-router-dom';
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
  Program
} from '../types';

interface EvaluationDetail {
  session: EvaluationSession;
  student: Student | null;
  professor: Professor | null;
  subject: Subject | null;
  period: Period | null;
  program: Program | null;
  cut: Cut | null;
  baseAnswers: Array<BaseQuestionAnswer & { studentAnswer?: string | null; question?: BaseQuestion }>;
  customAnswers: Array<CustomQuestionAnswer & { question?: CustomQuestion }>;
}

export default function EvaluationResults() {
  const navigate = useNavigate();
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

  // Filters
  const [filterProfessor, setFilterProfessor] = useState('');
  const [filterSubject, setFilterSubject] = useState('');
  const [filterPeriod, setFilterPeriod] = useState('');
  const [filterCut, setFilterCut] = useState('');
  const [filterStatus ] = useState('');
  const [searchStudent, setSearchStudent] = useState('');

  // Selected evaluation for detail view
  const [selectedEvaluation, setSelectedEvaluation] = useState<EvaluationDetail | null>(null);

  useEffect(() => {
    loadData();
  }, []);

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
      ] = await Promise.all([
        apiClient.getEvaluationSessions(1, 1000),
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
    } catch (err) {
      console.error('Error loading data:', err);
    } finally {
      setLoading(false);
    }
  };

  const getFilteredSessions = () => {
    return sessions.filter(session => {
      if (session.status !== 'COMPLETED') return false;
      if (filterProfessor && session.professorId !== filterProfessor) return false;
      if (filterSubject && session.subjectId !== filterSubject) return false;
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
      baseAnswers: sessionBaseAnswers,
      customAnswers: sessionCustomAnswers,
    };
  };

  const getName = (id: string, list: any[], field: string = 'fullName') => {
    const item = list.find(i => i.id === id);
    return item?.[field] || item?.name || 'N/A';
  };

  if (loading) return <div className="max-w-6xl mx-auto p-4">Cargando resultados...</div>;

  const filteredSessions = getFilteredSessions();

  return (
    <div className="max-w-6xl mx-auto p-4">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-gray-800">Resultados de Evaluaciones</h1>
        <button
          onClick={() => navigate('/reports')}
          className="bg-gray-500 hover:bg-gray-600 text-white font-bold py-2 px-4 rounded"
        >
          Ver Gráficas y Análisis
        </button>
      </div>

      {/* Filters Section */}
      <div className="bg-white p-6 rounded-lg mb-6 shadow-md">
        <h3 className="text-lg font-semibold mb-4 text-gray-700">Filtros de Búsqueda</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
          <div>
            <label className="block text-gray-700 text-sm font-bold mb-2">Profesor:</label>
            <select
              value={filterProfessor}
              onChange={(e) => setFilterProfessor(e.target.value)}
              className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline"
            >
              <option value="">Todos los profesores</option>
              {professors.filter(p => !p.isDeleted).map(p => (
                <option key={p.id} value={p.id}>{p.fullName || 'Sin nombre'}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-gray-700 text-sm font-bold mb-2">Materia:</label>
            <select
              value={filterSubject}
              onChange={(e) => setFilterSubject(e.target.value)}
              className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline"
            >
              <option value="">Todas las materias</option>
              {subjects.filter(s => !s.isDeleted).map(s => (
                <option key={s.id} value={s.id}>{s.name || `Materia ${s.subjectNumber}`}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-gray-700 text-sm font-bold mb-2">Periodo:</label>
            <select
              value={filterPeriod}
              onChange={(e) => setFilterPeriod(e.target.value)}
              className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline"
            >
              <option value="">Todos los periodos</option>
              {periods.filter(p => !p.isDeleted).map(p => (
                <option key={p.id} value={p.id}>Periodo {p.periodNumber}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-gray-700 text-sm font-bold mb-2">Corte:</label>
            <select
              value={filterCut}
              onChange={(e) => setFilterCut(e.target.value)}
              className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline"
            >
              <option value="">Todos los cortes</option>
              {cuts.filter(c => !c.isDeleted).map(c => (
                <option key={c.id} value={c.id}>Corte {c.cutNumber}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-gray-700 text-sm font-bold mb-2">Buscar Estudiante:</label>
            <input
              type="text"
              value={searchStudent}
              onChange={(e) => setSearchStudent(e.target.value)}
              placeholder="Nombre o documento..."
              className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline"
            />
          </div>

          {(filterProfessor || filterSubject || filterPeriod || filterCut || searchStudent) && (
            <div className="flex items-end">
              <button
                onClick={() => {
                  setFilterProfessor('');
                  setFilterSubject('');
                  setFilterPeriod('');
                  setFilterCut('');
                  setSearchStudent('');
                }}
                className="bg-gray-500 hover:bg-gray-600 text-white font-bold py-2 px-4 rounded w-full"
              >
                Limpiar Filtros
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
        <div className="p-4 bg-blue-50 rounded-lg text-center">
          <div className="text-3xl font-bold text-blue-700">
            {filteredSessions.length}
          </div>
          <div className="text-sm text-gray-600">Evaluaciones Completadas</div>
        </div>

        <div className="p-4 bg-yellow-50 rounded-lg text-center">
          <div className="text-3xl font-bold text-yellow-700">
            {new Set(filteredSessions.map(s => s.professorId)).size}
          </div>
          <div className="text-sm text-gray-600">Profesores Evaluados</div>
        </div>
      </div>

      {/* Results Table */}
      <div className="bg-white shadow-md rounded-lg overflow-hidden">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Estudiante</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Profesor</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Materia</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Periodo</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Corte</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Fecha</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Acciones</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {filteredSessions.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-6 py-4 whitespace-nowrap text-center text-sm text-gray-500">
                  No hay evaluaciones completadas con los filtros seleccionados
                </td>
              </tr>
            ) : (
              filteredSessions.map(session => (
                <tr key={session.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{getName(session.studentId, students)}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{getName(session.professorId, professors)}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{getName(session.subjectId, subjects, 'name')}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">Periodo {periods.find(p => p.id === session.periodId)?.periodNumber || 'N/A'}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">Corte {cuts.find(c => c.id === session.cutId)?.cutNumber || 'N/A'}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{session.completedAt ? new Date(session.completedAt).toLocaleDateString() : 'N/A'}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm">
                    <button
                      onClick={() => setSelectedEvaluation(getEvaluationDetail(session.id))}
                      className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-1 px-3 rounded text-sm"
                    >
                      Ver Detalle
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Detail Modal */}
      {selectedEvaluation && (
        <div
          className="fixed inset-0 backdrop-blur-sm bg-black bg-opacity-70 flex items-center justify-center z-50 p-4"
          onClick={(e) => {
            // Solo cerrar si se hace clic fuera del contenido del modal
            if (e.target === e.currentTarget) {
              setSelectedEvaluation(null);
            }
          }}
        >
          <div className="bg-white rounded-lg p-6 max-w-3xl w-full max-h-[90vh] overflow-auto">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold text-gray-800">Detalle de Evaluación</h2>
              <button
                onClick={() => setSelectedEvaluation(null)}
                className="text-gray-500 hover:text-gray-700 text-2xl"
              >×</button>
            </div>

            {/* Info Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
              <div className="p-4 bg-gray-50 rounded-lg">
                <div className="text-sm text-gray-500">Estudiante</div>
                <div className="font-bold">{selectedEvaluation.student?.fullName || 'N/A'}</div>
              </div>
              <div className="p-4 bg-gray-50 rounded-lg">
                <div className="text-sm text-gray-500">Profesor</div>
                <div className="font-bold">{selectedEvaluation.professor?.fullName || 'N/A'}</div>
              </div>
              <div className="p-4 bg-gray-50 rounded-lg">
                <div className="text-sm text-gray-500">Materia</div>
                <div className="font-bold">{selectedEvaluation.subject?.name || 'N/A'}</div>
              </div>
              <div className="p-4 bg-gray-50 rounded-lg">
                <div className="text-sm text-gray-500">Corte</div>
                <div className="font-bold">Corte {selectedEvaluation.cut?.cutNumber || 'N/A'}</div>
              </div>
            </div>

            {/* Base Questions Answers */}
            <h3 className="text-lg font-semibold mb-4 text-gray-700">Preguntas Base</h3>
            <div className="mb-6">
              {selectedEvaluation.baseAnswers.map((answer, idx) => (
                <div key={answer.id} className="p-4 bg-gray-50 rounded-lg mb-2">
                  <div className="font-semibold mb-2">
                    {idx + 1}. {answer.question?.statement || 'Pregunta no encontrada'}
                  </div>
                  {answer.score !== null && (
                    <div className="p-3 bg-white rounded text-sm mt-2">
                      <strong>Calificación:</strong> {answer.score}/5
                    </div>
                  )}
                  {answer.studentAnswer && (
                    <div className="p-3 bg-white rounded text-sm mt-2">
                      <strong>Respuesta:</strong> {answer.studentAnswer}
                    </div>
                  )}
                  {answer.question?.category && (
                    <div className="text-sm text-gray-500 mt-2">
                      Categoría: {answer.question.category}
                    </div>
                  )}
                </div>
              ))}
            </div>

            {/* Custom Questions Answers */}
            {selectedEvaluation.customAnswers.length > 0 && (
              <>
                <h3 className="text-lg font-semibold mb-4 text-gray-700">Preguntas Personalizadas (Generadas por IA)</h3>
                <div className="mb-4">
                  {selectedEvaluation.customAnswers.map((answer, idx) => (
                    <div key={answer.id} className="p-4 bg-yellow-50 rounded-lg mb-2 border border-yellow-200">
                      <div className="font-semibold mb-2">
                        {idx + 1}. {answer.question?.statementCustom || 'Pregunta no encontrada'}
                      </div>
                      <div className="p-3 bg-white rounded text-sm">
                        <strong>Respuesta:</strong> {answer.studentAnswer}
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}

            {/* Summary Section */}
            {selectedEvaluation.session.summary && (
              <div className="mb-6">
                <h3 className="text-lg font-semibold mb-4 text-gray-700">Resumen de Evaluación</h3>
                <div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
                  <p className="text-gray-700 whitespace-pre-wrap">{selectedEvaluation.session.summary}</p>
                </div>
              </div>
            )}

            <div className="mt-6 text-right">
              <button
                onClick={() => setSelectedEvaluation(null)}
                className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded"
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
