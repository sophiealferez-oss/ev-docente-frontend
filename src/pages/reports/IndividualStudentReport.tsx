import { useState, useEffect } from 'react';
import { apiClient } from '../../services/api';
import type { Program, Period, Module, Subject, Cut, Student, EvaluationSession, BaseQuestion, BaseQuestionAnswer, CustomQuestion, CustomQuestionAnswer } from '../../types';

interface FilterOptions {
  programId: string;
  periodId: string;
  moduleId: string;
  subjectId: string;
  cutId: string;
  studentId: string;
}

export default function IndividualStudentReport() {
  const [filters, setFilters] = useState<FilterOptions>({
    programId: '',
    periodId: '',
    moduleId: '',
    subjectId: '',
    cutId: '',
    studentId: ''
  });
  
  const [loading, setLoading] = useState(false);
  const [programs, setPrograms] = useState<Program[]>([]);
  const [periods, setPeriods] = useState<Period[]>([]);
  const [modules, setModules] = useState<Module[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [cuts, setCuts] = useState<Cut[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [evaluationSession, setEvaluationSession] = useState<EvaluationSession | null>(null);
  const [baseQuestionAnswers, setBaseQuestionAnswers] = useState<BaseQuestionAnswer[]>([]);
  const [customQuestions, setCustomQuestions] = useState<CustomQuestion[]>([]);
  const [customQuestionAnswers, setCustomQuestionAnswers] = useState<CustomQuestionAnswer[]>([]);
  const [baseQuestions, setBaseQuestions] = useState<BaseQuestion[]>([]);

  useEffect(() => {
    loadPrograms();
  }, []);

  useEffect(() => {
    if (filters.programId) {
      loadPeriods(filters.programId);
    }
  }, [filters.programId]);

  useEffect(() => {
    if (filters.periodId) {
      loadModules(filters.periodId);
    }
  }, [filters.periodId]);

  useEffect(() => {
    if (filters.moduleId) {
      loadSubjects(filters.moduleId);
    }
  }, [filters.moduleId]);

  useEffect(() => {
    if (filters.subjectId) {
      loadCuts(filters.subjectId);
    }
  }, [filters.subjectId]);

  useEffect(() => {
    if (filters.cutId) {
      loadStudents(filters.cutId);
    }
  }, [filters.cutId]);

  const loadPrograms = async () => {
    try {
      setLoading(true);
      const response = await apiClient.getPrograms(1, 1000);
      setPrograms(response.items || []);
    } catch (error) {
      console.error('Error loading programs:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadPeriods = async (programId: string) => {
    try {
      setLoading(true);
      const response = await apiClient.getPeriods(1, 1000, { programId });
      setPeriods(response.items || []);
      setFilters(prev => ({ ...prev, periodId: '', moduleId: '', subjectId: '', cutId: '', studentId: '' }));
    } catch (error) {
      console.error('Error loading periods:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadModules = async (periodId: string) => {
    try {
      setLoading(true);
      const response = await apiClient.getModules(1, 1000, { periodId });
      setModules(response.items || []);
      setFilters(prev => ({ ...prev, moduleId: '', subjectId: '', cutId: '', studentId: '' }));
    } catch (error) {
      console.error('Error loading modules:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadSubjects = async (moduleId: string) => {
    try {
      setLoading(true);
      const response = await apiClient.getSubjects(1, 1000, { moduleId });
      setSubjects(response.items || []);
      setFilters(prev => ({ ...prev, subjectId: '', cutId: '', studentId: '' }));
    } catch (error) {
      console.error('Error loading subjects:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadCuts = async (subjectId: string) => {
    try {
      setLoading(true);

      // Encontramos el moduleSubject correspondiente a esta materia
      const moduleSubjectsResponse = await apiClient.getModuleSubjects(1, 1000);
      const moduleSubjects = moduleSubjectsResponse.items || [];

      // Buscamos el moduleSubject que contiene esta materia
      const moduleSubject = moduleSubjects.find(ms => ms.subjectId === subjectId);
      if (!moduleSubject) {
        setCuts([]);
        setFilters(prev => ({ ...prev, cutId: '', studentId: '' }));
        return;
      }

      // Obtenemos cortes asociados a este moduleSubject
      const cutsResponse = await apiClient.getCuts(1, 1000, { moduleSubjectId: moduleSubject.id });
      setCuts(cutsResponse.items || []);
      setFilters(prev => ({ ...prev, cutId: '', studentId: '' }));
    } catch (error) {
      console.error('Error loading cuts:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadStudents = async (cutId: string) => {
    try {
      setLoading(true);

      // Primero obtenemos la sesión de evaluación con este corte para identificar estudiantes
      const sessionsResponse = await apiClient.getEvaluationSessions(1, 1000);
      const sessions = sessionsResponse.items || [];

      // Filtrar sesiones por cutId
      const filteredSessions = sessions.filter(session => session.cutId === cutId);

      // Obtener IDs únicos de estudiantes
      const uniqueStudentIds = Array.from(new Set(filteredSessions.map(session => session.studentId)));

      // Obtener detalles de estudiantes
      const studentPromises = uniqueStudentIds.map(studentId =>
        apiClient.getStudentById(studentId)
      );

      const studentResults = await Promise.allSettled(studentPromises);
      const students = studentResults
        .filter(result => result.status === 'fulfilled')
        .map(result => (result as PromiseFulfilledResult<Student>).value);

      setStudents(students);
      setFilters(prev => ({ ...prev, studentId: '' }));
    } catch (error) {
      console.error('Error loading students:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleFilterChange = (field: keyof FilterOptions, value: string) => {
    setFilters(prev => {
      // Resetear filtros siguientes al cambiar uno
      const nextState = { ...prev, [field]: value };
      
      switch(field) {
        case 'programId':
          nextState.periodId = '';
          nextState.moduleId = '';
          nextState.subjectId = '';
          nextState.cutId = '';
          nextState.studentId = '';
          break;
        case 'periodId':
          nextState.moduleId = '';
          nextState.subjectId = '';
          nextState.cutId = '';
          nextState.studentId = '';
          break;
        case 'moduleId':
          nextState.subjectId = '';
          nextState.cutId = '';
          nextState.studentId = '';
          break;
        case 'subjectId':
          nextState.cutId = '';
          nextState.studentId = '';
          break;
        case 'cutId':
          nextState.studentId = '';
          break;
      }
      
      return nextState;
    });
  };

  const loadEvaluationData = async () => {
    if (!filters.studentId || !filters.cutId) return;
    
    try {
      setLoading(true);
      
      // Buscar la sesión de evaluación específica
      const sessionsResponse = await apiClient.getEvaluationSessions(1, 1000);
      const allSessions = sessionsResponse.items || [];
      
      const session = allSessions.find(
        s => s.studentId === filters.studentId && s.cutId === filters.cutId
      );
      
      if (session) {
        setEvaluationSession(session);
        
        // Cargar preguntas base
        const baseQuestionsResponse = await apiClient.getBaseQuestions(1, 1000);
        setBaseQuestions(baseQuestionsResponse.items || []);
        
        // Cargar respuestas a preguntas base
        const baseAnswersResponse = await apiClient.getBaseQuestionAnswers(1, 1000, session.id);
        setBaseQuestionAnswers(baseAnswersResponse.items || []);
        
        // Cargar preguntas personalizadas
        const customQuestionsResponse = await apiClient.getCustomQuestions(1, 1000, session.id);
        setCustomQuestions(customQuestionsResponse.items || []);
        
        // Cargar respuestas a preguntas personalizadas
        const customAnswersResponse = await apiClient.getCustomQuestionAnswers(1, 1000, session.id);
        setCustomQuestionAnswers(customAnswersResponse.items || []);
      } else {
        setEvaluationSession(null);
        setBaseQuestionAnswers([]);
        setCustomQuestions([]);
        setCustomQuestionAnswers([]);
        setBaseQuestions([]);
      }
    } catch (error) {
      console.error('Error loading evaluation data:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (filters.studentId && filters.cutId) {
      loadEvaluationData();
    }
  }, [filters.studentId, filters.cutId]);

  const getSelectedStudentName = () => {
    const student = students.find(s => s.id === filters.studentId);
    return student ? student.fullName || student.document || 'Estudiante' : 'Seleccionar estudiante';
  };

  const getSelectedSubjectName = () => {
    const subject = subjects.find(s => s.id === filters.subjectId);
    return subject ? subject.name || 'Asignatura' : 'Seleccionar asignatura';
  };

  const getSelectedCutName = () => {
    const cut = cuts.find(c => c.id === filters.cutId);
    return cut ? `Corte ${cut.cutNumber}` : 'Seleccionar corte';
  };

  return (
    <div className="min-h-screen bg-white pt-20 px-4 pb-12">
      {/* Hero Section */}
      <div className="relative mb-12 overflow-hidden rounded-2xl">
        <div
          className="absolute inset-0 bg-cover bg-center"
          style={{
            backgroundImage: `url('https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=1920&q=80')`,
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#030568] via-[#030568]/95 to-[#030568]/80" />

        <div className="relative z-10 max-w-6xl mx-auto px-8 py-16">
          <p className="text-[10px] md:text-xs tracking-widest text-[#facc15] uppercase mb-3">
            Reporte Individual
          </p>
          <h1 className="font-display text-4xl md:text-6xl tracking-wide text-white mb-4">
            EVALUACIÓN INDIVIDUAL
          </h1>
          <p className="text-white/70 text-sm max-w-2xl">
            Visualiza la evaluación detallada de un estudiante específico
          </p>
        </div>
      </div>

      <div className="max-w-6xl mx-auto">
        {/* Filtros */}
        <div className="bg-white border border-gray-200 p-6 rounded-lg mb-8">
          <h2 className="text-xl font-semibold text-gray-900 mb-6">Filtros de Búsqueda</h2>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {/* Carrera */}
            <div>
              <label className="block text-sm font-medium text-gray-600 mb-2">Carrera</label>
              <select
                value={filters.programId}
                onChange={(e) => handleFilterChange('programId', e.target.value)}
                className="w-full bg-gray-100 border border-gray-700 rounded-lg px-4 py-3 text-gray-900 focus:ring-2 focus:ring-[#030568] focus:border-transparent"
              >
                <option value="">Seleccionar carrera</option>
                {programs.map(program => (
                  <option key={program.id} value={program.id}>
                    {program.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Periodo */}
            <div>
              <label className="block text-sm font-medium text-gray-600 mb-2">Periodo</label>
              <select
                value={filters.periodId}
                onChange={(e) => handleFilterChange('periodId', e.target.value)}
                disabled={!filters.programId}
                className={`w-full bg-gray-100 border border-gray-700 rounded-lg px-4 py-3 text-gray-900 focus:ring-2 focus:ring-[#030568] focus:border-transparent ${
                  !filters.programId ? 'opacity-50 cursor-not-allowed' : ''
                }`}
              >
                <option value="">Seleccionar periodo</option>
                {periods.map(period => (
                  <option key={period.id} value={period.id}>
                    Periodo {period.periodNumber}
                  </option>
                ))}
              </select>
            </div>

            {/* Módulo */}
            <div>
              <label className="block text-sm font-medium text-gray-600 mb-2">Módulo</label>
              <select
                value={filters.moduleId}
                onChange={(e) => handleFilterChange('moduleId', e.target.value)}
                disabled={!filters.periodId}
                className={`w-full bg-gray-100 border border-gray-700 rounded-lg px-4 py-3 text-gray-900 focus:ring-2 focus:ring-[#030568] focus:border-transparent ${
                  !filters.periodId ? 'opacity-50 cursor-not-allowed' : ''
                }`}
              >
                <option value="">Seleccionar módulo</option>
                {modules.map(module => (
                  <option key={module.id} value={module.id}>
                    Módulo {module.moduleNumber}
                  </option>
                ))}
              </select>
            </div>

            {/* Materia */}
            <div>
              <label className="block text-sm font-medium text-gray-600 mb-2">Materia</label>
              <select
                value={filters.subjectId}
                onChange={(e) => handleFilterChange('subjectId', e.target.value)}
                disabled={!filters.moduleId}
                className={`w-full bg-gray-100 border border-gray-700 rounded-lg px-4 py-3 text-gray-900 focus:ring-2 focus:ring-[#030568] focus:border-transparent ${
                  !filters.moduleId ? 'opacity-50 cursor-not-allowed' : ''
                }`}
              >
                <option value="">Seleccionar materia</option>
                {subjects.map(subject => (
                  <option key={subject.id} value={subject.id}>
                    {subject.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Corte */}
            <div>
              <label className="block text-sm font-medium text-gray-600 mb-2">Corte</label>
              <select
                value={filters.cutId}
                onChange={(e) => handleFilterChange('cutId', e.target.value)}
                disabled={!filters.subjectId}
                className={`w-full bg-gray-100 border border-gray-700 rounded-lg px-4 py-3 text-gray-900 focus:ring-2 focus:ring-[#030568] focus:border-transparent ${
                  !filters.subjectId ? 'opacity-50 cursor-not-allowed' : ''
                }`}
              >
                <option value="">Seleccionar corte</option>
                {cuts.map(cut => (
                  <option key={cut.id} value={cut.id}>
                    Corte {cut.cutNumber}
                  </option>
                ))}
              </select>
            </div>

            {/* Estudiante */}
            <div>
              <label className="block text-sm font-medium text-gray-600 mb-2">Estudiante</label>
              <select
                value={filters.studentId}
                onChange={(e) => handleFilterChange('studentId', e.target.value)}
                disabled={!filters.cutId}
                className={`w-full bg-gray-100 border border-gray-700 rounded-lg px-4 py-3 text-gray-900 focus:ring-2 focus:ring-[#030568] focus:border-transparent ${
                  !filters.cutId ? 'opacity-50 cursor-not-allowed' : ''
                }`}
              >
                <option value="">Seleccionar estudiante</option>
                {students.map(student => (
                  <option key={student.id} value={student.id}>
                    {student.fullName || student.document}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Resultado de la Evaluación */}
        {(filters.studentId && filters.cutId) && (
          <div className="bg-white border border-gray-200 rounded-lg overflow-hidden shadow-sm mb-8">
            <div className="p-6 border-b border-gray-200">
              <h2 className="text-xl font-semibold text-gray-900">
                Evaluación de {getSelectedStudentName()} - {getSelectedSubjectName()} - {getSelectedCutName()}
              </h2>
              {evaluationSession && (
                <p className="text-sm text-gray-600 mt-2">
                  Estado: <span className={`px-2 py-1 rounded-full text-xs ${
                    evaluationSession.status === 'COMPLETED' ? 'bg-green-500/20 text-green-400' :
                    evaluationSession.status === 'IN_PROGRESS' ? 'bg-yellow-500/20 text-yellow-400' :
                    evaluationSession.status === 'SCHEDULED' ? 'bg-blue-500/20 text-blue-400' :
                    'bg-red-500/20 text-red-400'
                  }`}>
                    {evaluationSession.status === 'COMPLETED' ? 'Completada' :
                     evaluationSession.status === 'IN_PROGRESS' ? 'En progreso' :
                     evaluationSession.status === 'SCHEDULED' ? 'Programada' : 'Cancelada'}
                  </span>
                </p>
              )}
            </div>

            {loading ? (
              <div className="p-8 text-center text-gray-600">Cargando evaluación...</div>
            ) : evaluationSession ? (
              <div className="p-6">
                {/* Resumen de la Evaluación */}
                <div className="mb-8">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">Resumen de la Evaluación</h3>
                  
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                    <div className="bg-gray-100 p-4 rounded-lg">
                      <p className="text-gray-600 text-sm">Fecha de Registro</p>
                      <p className="text-gray-900">
                        {new Date(evaluationSession.registeredAt).toLocaleDateString()}
                      </p>
                    </div>
                    <div className="bg-gray-100 p-4 rounded-lg">
                      <p className="text-gray-600 text-sm">Inicio</p>
                      <p className="text-gray-900">
                        {evaluationSession.startedAt 
                          ? new Date(evaluationSession.startedAt).toLocaleString() 
                          : 'No iniciada'}
                      </p>
                    </div>
                    <div className="bg-gray-100 p-4 rounded-lg">
                      <p className="text-gray-600 text-sm">Finalización</p>
                      <p className="text-gray-900">
                        {evaluationSession.completedAt 
                          ? new Date(evaluationSession.completedAt).toLocaleString() 
                          : 'No completada'}
                      </p>
                    </div>
                  </div>
                  
                  {evaluationSession.summary && (
                    <div className="bg-gray-100 p-4 rounded-lg mb-6">
                      <h4 className="text-md font-medium text-gray-900 mb-2">Resumen de la Evaluación:</h4>
                      <p className="text-gray-600">{evaluationSession.summary}</p>
                    </div>
                  )}
                </div>

                {/* Preguntas base */}
                <div className="mb-8">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">Preguntas base</h3>
                  
                  {baseQuestions.length > 0 ? (
                    <div className="space-y-4">
                      {baseQuestions.map(question => {
                        const answer = baseQuestionAnswers.find(ans => ans.baseQuestionId === question.id);
                        
                        return (
                          <div key={question.id} className="bg-gray-100 p-4 rounded-lg border border-gray-700">
                            <div className="flex justify-between items-start">
                              <p className="text-gray-600 mb-2">{question.statement}</p>
                              {answer && (
                                <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                                  answer.score === 5 ? 'bg-green-500/20 text-green-400' :
                                  answer.score === 4 ? 'bg-blue-500/20 text-blue-400' :
                                  answer.score === 3 ? 'bg-yellow-500/20 text-yellow-400' :
                                  answer.score === 2 ? 'bg-orange-500/20 text-orange-400' :
                                  answer.score === 1 ? 'bg-red-500/20 text-red-400' :
                                  'bg-gray-500/20 text-gray-600'
                                }`}>
                                  {answer.score} / 5
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-gray-500">Categoría: {question.category}</p>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="text-gray-500 italic">No hay preguntas base registradas para esta evaluación.</p>
                  )}
                </div>

                {/* Preguntas Personalizadas */}
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">Preguntas Personalizadas</h3>
                  
                  {customQuestions.length > 0 ? (
                    <div className="space-y-4">
                      {customQuestions.map(question => {
                        const answer = customQuestionAnswers.find(ans => ans.customQuestionId === question.id);
                        
                        return (
                          <div key={question.id} className="bg-gray-100 p-4 rounded-lg border border-gray-700">
                            <p className="text-gray-600 mb-2">{question.statementCustom}</p>
                            {answer && (
                              <div className="mt-2">
                                <p className="text-gray-900 text-sm"><strong>Respuesta:</strong> {answer.studentAnswer}</p>
                                <p className="text-xs text-gray-500 mt-1">Respondida: {new Date(answer.answeredAt).toLocaleString()}</p>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="text-gray-500 italic">No hay preguntas personalizadas para esta evaluación.</p>
                  )}
                </div>
              </div>
            ) : (
              <div className="p-8 text-center text-gray-600">
                {filters.studentId && filters.cutId 
                  ? 'No se encontró una evaluación para este estudiante y corte.' 
                  : 'Seleccione un estudiante y un corte para ver la evaluación.'}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}