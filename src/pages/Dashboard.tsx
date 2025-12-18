import { Link } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { apiClient } from '../services/api';
import type { StudentEnrollment } from '../types';

export default function Dashboard() {
  const [stats, setStats] = useState({
    professors: 0,
    students: 0,
    programs: 0,
    subjects: 0,
    sessions: 0,
    enrollments: 0,
    loading: true,
  });

  useEffect(() => {
    loadStats();
  }, []);

  const loadStats = async () => {
    try {
      const [professors, students, programs, subjects, sessions, enrollments] = await Promise.all([
        apiClient.getProfessors(1, 1),
        apiClient.getStudents(1, 1),
        apiClient.getPrograms(1, 1),
        apiClient.getSubjects(1, 1),
        apiClient.getEvaluationSessions(1, 1),
        apiClient.getStudentEnrollments(1, 1),
      ]);

      setStats({
        professors: professors.totalCount,
        students: students.totalCount,
        programs: programs.totalCount,
        subjects: subjects.totalCount,
        sessions: sessions.totalCount,
        enrollments: enrollments.totalCount,
        loading: false,
      });
    } catch (err) {
      console.error('Error loading stats:', err);
      setStats((prev) => ({ ...prev, loading: false }));
    }
  };

  return (
    <div className="bg-white rounded-xl shadow-lg p-6 max-w-6xl mx-auto">
      <h1 className="text-3xl md:text-4xl font-bold text-center text-gray-800 mb-8">Sistema de Evaluación Docente con IA</h1>

      {!stats.loading && (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-4 mb-8">
          <div className="p-4 bg-blue-50 rounded-lg text-center">
            <div className="text-2xl font-bold text-blue-600">{stats.professors}</div>
            <div className="text-sm text-gray-600">Profesores</div>
          </div>
          <div className="p-4 bg-green-50 rounded-lg text-center">
            <div className="text-2xl font-bold text-green-600">{stats.students}</div>
            <div className="text-sm text-gray-600">Estudiantes</div>
          </div>
          <div className="p-4 bg-yellow-50 rounded-lg text-center">
            <div className="text-2xl font-bold text-yellow-600">{stats.programs}</div>
            <div className="text-sm text-gray-600">Programas</div>
          </div>
          <div className="p-4 bg-purple-50 rounded-lg text-center">
            <div className="text-2xl font-bold text-purple-600">{stats.subjects}</div>
            <div className="text-sm text-gray-600">Materias</div>
          </div>
          <div className="p-4 bg-red-50 rounded-lg text-center">
            <div className="text-2xl font-bold text-red-600">{stats.sessions}</div>
            <div className="text-sm text-gray-600">Sesiones</div>
          </div>
          <div className="p-4 bg-indigo-50 rounded-lg text-center">
            <div className="text-2xl font-bold text-indigo-600">{stats.enrollments}</div>
            <div className="text-sm text-gray-600">Inscripciones</div>
          </div>
        </div>
      )}

      <h2 className="text-xl font-bold text-gray-800 mb-4">Gestión Académica</h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 mb-8">
        <Link to="/professors" className="bg-white rounded-xl p-6 text-center shadow-md hover:shadow-lg transition-shadow duration-300 border border-gray-200">
          <div className="text-3xl mb-3">👨‍🏫</div>
          <h3 className="text-lg font-semibold text-gray-800 mb-2">Profesores</h3>
          <p className="text-gray-600">Gestionar profesores del sistema</p>
        </Link>

        <Link to="/students" className="bg-white rounded-xl p-6 text-center shadow-md hover:shadow-lg transition-shadow duration-300 border border-gray-200">
          <div className="text-3xl mb-3">👥</div>
          <h3 className="text-lg font-semibold text-gray-800 mb-2">Estudiantes</h3>
          <p className="text-gray-600">Gestionar estudiantes y crear registros</p>
        </Link>

        <Link to="/programs" className="bg-white rounded-xl p-6 text-center shadow-md hover:shadow-lg transition-shadow duration-300 border border-gray-200">
          <div className="text-3xl mb-3">🎓</div>
          <h3 className="text-lg font-semibold text-gray-800 mb-2">Programas</h3>
          <p className="text-gray-600">Administrar programas académicos</p>
        </Link>

        <Link to="/program-types" className="bg-white rounded-xl p-6 text-center shadow-md hover:shadow-lg transition-shadow duration-300 border border-gray-200">
          <div className="text-3xl mb-3">🏷️</div>
          <h3 className="text-lg font-semibold text-gray-800 mb-2">Tipos de Programa</h3>
          <p className="text-gray-600">Gestionar tipos de programa académico</p>
        </Link>

        <Link to="/periods" className="bg-white rounded-xl p-6 text-center shadow-md hover:shadow-lg transition-shadow duration-300 border border-gray-200">
          <div className="text-3xl mb-3">📅</div>
          <h3 className="text-lg font-semibold text-gray-800 mb-2">Periodos</h3>
          <p className="text-gray-600">Gestionar periodos académicos</p>
        </Link>

        <Link to="/modules" className="bg-white rounded-xl p-6 text-center shadow-md hover:shadow-lg transition-shadow duration-300 border border-gray-200">
          <div className="text-3xl mb-3">📚</div>
          <h3 className="text-lg font-semibold text-gray-800 mb-2">Módulos</h3>
          <p className="text-gray-600">Administrar módulos de aprendizaje</p>
        </Link>

        <Link to="/subjects" className="bg-white rounded-xl p-6 text-center shadow-md hover:shadow-lg transition-shadow duration-300 border border-gray-200">
          <div className="text-3xl mb-3">📖</div>
          <h3 className="text-lg font-semibold text-gray-800 mb-2">Materias</h3>
          <p className="text-gray-600">Gestionar materias y asignaturas</p>
        </Link>

        <Link to="/cuts" className="bg-white rounded-xl p-6 text-center shadow-md hover:shadow-lg transition-shadow duration-300 border border-gray-200">
          <div className="text-3xl mb-3">✂️</div>
          <h3 className="text-lg font-semibold text-gray-800 mb-2">Cortes</h3>
          <p className="text-gray-600">Administrar cortes académicos</p>
        </Link>

        <Link to="/shifts" className="bg-white rounded-xl p-6 text-center shadow-md hover:shadow-lg transition-shadow duration-300 border border-gray-200">
          <div className="text-3xl mb-3">🕐</div>
          <h3 className="text-lg font-semibold text-gray-800 mb-2">Jornadas</h3>
          <p className="text-gray-600">Gestionar jornadas y turnos</p>
        </Link>

        <Link to="/student-shifts" className="bg-white rounded-xl p-6 text-center shadow-md hover:shadow-lg transition-shadow duration-300 border border-gray-200">
          <div className="text-3xl mb-3"> ↔️ </div>
          <h3 className="text-lg font-semibold text-gray-800 mb-2">Estudiantes-Jornadas</h3>
          <p className="text-gray-600">Gestionar relación estudiantes-jornadas</p>
        </Link>

        <Link to="/shift-schedules" className="bg-white rounded-xl p-6 text-center shadow-md hover:shadow-lg transition-shadow duration-300 border border-gray-200">
          <div className="text-3xl mb-3">⏰</div>
          <h3 className="text-lg font-semibold text-gray-800 mb-2">Horarios</h3>
          <p className="text-gray-600">Configurar horarios por jornada</p>
        </Link>

        <Link to="/base-questions" className="bg-white rounded-xl p-6 text-center shadow-md hover:shadow-lg transition-shadow duration-300 border border-gray-200">
          <div className="text-3xl mb-3">❓</div>
          <h3 className="text-lg font-semibold text-gray-800 mb-2">Preguntas Base</h3>
          <p className="text-gray-600">Configurar preguntas de evaluación</p>
        </Link>
      </div>

      <h2 className="text-xl font-bold text-gray-800 mt-8 mb-4">Asignaciones y Relaciones</h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 mb-8">
        <Link to="/student-enrollments" className="bg-white rounded-xl p-6 text-center shadow-md hover:shadow-lg transition-shadow duration-300 border border-gray-200">
          <div className="text-3xl mb-3">📝</div>
          <h3 className="text-lg font-semibold text-gray-800 mb-2">Inscripciones</h3>
          <p className="text-gray-600">Gestionar inscripciones de estudiantes</p>
        </Link>

        <Link to="/professor-subjects" className="bg-white rounded-xl p-6 text-center shadow-md hover:shadow-lg transition-shadow duration-300 border border-gray-200">
          <div className="text-3xl mb-3">👨‍🏫📖</div>
          <h3 className="text-lg font-semibold text-gray-800 mb-2">Profesor-Materia</h3>
          <p className="text-gray-600">Asignar materias a profesores</p>
        </Link>

        <Link to="/module-subjects" className="bg-white rounded-xl p-6 text-center shadow-md hover:shadow-lg transition-shadow duration-300 border border-gray-200">
          <div className="text-3xl mb-3">📚📖</div>
          <h3 className="text-lg font-semibold text-gray-800 mb-2">Módulo-Materia</h3>
          <p className="text-gray-600">Asociar materias a módulos</p>
        </Link>
      </div>

      <h2 className="text-xl font-bold text-gray-800 mt-8 mb-4">Evaluaciones y Reportes</h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 mb-8">
        <Link to="/sessions" className="bg-white rounded-xl p-6 text-center shadow-md hover:shadow-lg transition-shadow duration-300 border border-gray-200">
          <div className="text-3xl mb-3">📋</div>
          <h3 className="text-lg font-semibold text-gray-800 mb-2">Sesiones de Evaluación</h3>
          <p className="text-gray-600">Crear y administrar sesiones de evaluación</p>
        </Link>

        <Link to="/evaluation-results" className="bg-white rounded-xl p-6 text-center shadow-md hover:shadow-lg transition-shadow duration-300 border border-gray-200">
          <div className="text-3xl mb-3">📈</div>
          <h3 className="text-lg font-semibold text-gray-800 mb-2">Resultados Detallados</h3>
          <p className="text-gray-600">Ver resultados detallados de evaluaciones</p>
        </Link>

        <Link to="/reports" className="bg-white rounded-xl p-6 text-center shadow-md hover:shadow-lg transition-shadow duration-300 border border-gray-200">
          <div className="text-3xl mb-3">📊</div>
          <h3 className="text-lg font-semibold text-gray-800 mb-2">Reportes y Análisis</h3>
          <p className="text-gray-600">Visualizar estadísticas y gráficas</p>
        </Link>

        <Link to="/cut-summaries" className="bg-white rounded-xl p-6 text-center shadow-md hover:shadow-lg transition-shadow duration-300 border border-gray-200">
          <div className="text-3xl mb-3">📋</div>
          <h3 className="text-lg font-semibold text-gray-800 mb-2">Resúmenes de Corte</h3>
          <p className="text-gray-600">Ver resúmenes de cortes generados con IA</p>
        </Link>

        <Link to="/subject-summaries" className="bg-white rounded-xl p-6 text-center shadow-md hover:shadow-lg transition-shadow duration-300 border border-gray-200">
          <div className="text-3xl mb-3">🎓</div>
          <h3 className="text-lg font-semibold text-gray-800 mb-2">Resúmenes de Asignatura</h3>
          <p className="text-gray-600">Ver resúmenes consolidados de asignaturas</p>
        </Link>

        <Link to="/generate-subject-summary" className="bg-white rounded-xl p-6 text-center shadow-md hover:shadow-lg transition-shadow duration-300 border border-gray-200">
          <div className="text-3xl mb-3">⚡</div>
          <h3 className="text-lg font-semibold text-gray-800 mb-2">Generar Resumen</h3>
          <p className="text-gray-600">Generar resumen de asignatura manualmente</p>
        </Link>

        <div className="bg-white rounded-xl p-6 text-center shadow-md border border-gray-200">
          <div className="text-3xl mb-3">🤖</div>
          <h3 className="text-lg font-semibold text-gray-800 mb-2">IA Integrada</h3>
          <p className="text-gray-600">
            Sistema con inteligencia artificial que genera preguntas personalizadas basadas en calificaciones bajas
          </p>
        </div>
      </div>

      <div className="bg-gray-50 p-6 rounded-lg mb-8">
        <h2 className="text-xl font-bold text-gray-800 mb-4">Cómo funciona</h2>
        <ol className="list-decimal pl-6 space-y-2 text-gray-700">
          <li>
            <strong>Crear o seleccionar un estudiante</strong> - Registra estudiantes en el sistema
          </li>
          <li>
            <strong>Crear una sesión de evaluación</strong> - Asigna profesor, periodo, materia, etc.
          </li>
          <li>
            <strong>Iniciar evaluación</strong> - Responde preguntas base con calificaciones de 1 a 5
          </li>
          <li>
            <strong>Preguntas personalizadas</strong> - Si la calificación es baja (&lt; 3.6), la IA genera preguntas
            de seguimiento
          </li>
          <li>
            <strong>Justificación</strong> - Responde las preguntas personalizadas con justificaciones detalladas
          </li>
          <li>
            <strong>Finalizar</strong> - Completa todas las preguntas para finalizar la evaluación
          </li>
        </ol>
      </div>

      <div className="bg-orange-50 border border-orange-200 p-6 rounded-lg">
        <h3 className="text-lg font-bold text-orange-800 mb-2">Configuración del Backend</h3>
        <p className="text-orange-700 mb-2">
          Asegúrate de que el backend esté corriendo en: <code className="bg-orange-100 px-2 py-1 rounded">http://localhost:5000</code>
        </p>
        <p className="text-orange-700">
          Verifica que la API Key de OpenAI esté configurada en <code className="bg-orange-100 px-2 py-1 rounded">appsettings.json</code>
        </p>
      </div>
    </div>
  );
}
