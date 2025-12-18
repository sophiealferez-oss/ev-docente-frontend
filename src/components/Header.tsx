import { Link, useLocation } from 'react-router-dom';
import { useState } from 'react';

export default function Header() {
  const location = useLocation();
  const [showMenu, setShowMenu] = useState(false);

  const isActive = (path: string) => {
    return location.pathname === path ? 'bg-blue-600 text-white' : 'text-gray-700 hover:bg-blue-100';
  };

  return (
    <header className="bg-white shadow-md">
      <nav className="container mx-auto px-4">
        <div className="flex justify-between items-center h-16">
          <div className="flex items-center">
            <h1 className="text-xl font-bold text-blue-600">Evaluación Docente IA</h1>
          </div>

          {/* Desktop Navigation */}
          <div className="hidden md:flex space-x-1">
            <Link
              to="/"
              className={`px-3 py-2 rounded-md text-sm font-medium ${isActive('/')}`}
            >
              Inicio
            </Link>

            {/* Academic Dropdown */}
            <div className="relative group">
              <button className="px-3 py-2 rounded-md text-sm font-medium text-gray-700 hover:bg-blue-100">
                Académico
              </button>
              {/* Espacio invisible para mantener el hover */}
              <div className="absolute left-0 right-0 h-2"></div>
              <div className="absolute hidden group-hover:block bg-white shadow-lg rounded-md w-48 z-10 border border-gray-200">
                <Link to="/professors" className={`block px-4 py-2 text-sm hover:bg-blue-100 first:rounded-t-md ${isActive('/professors')}`}>
                  Profesores
                </Link>
                <Link to="/students" className={`block px-4 py-2 text-sm hover:bg-blue-100 ${isActive('/students')}`}>
                  Estudiantes
                </Link>
                <Link to="/programs" className={`block px-4 py-2 text-sm hover:bg-blue-100 ${isActive('/programs')}`}>
                  Programas
                </Link>
                <Link to="/program-types" className={`block px-4 py-2 text-sm hover:bg-blue-100 ${isActive('/program-types')}`}>
                  Tipos de Programa
                </Link>
                <Link to="/periods" className={`block px-4 py-2 text-sm hover:bg-blue-100 ${isActive('/periods')}`}>
                  Periodos
                </Link>
                <Link to="/modules" className={`block px-4 py-2 text-sm hover:bg-blue-100 ${isActive('/modules')}`}>
                  Módulos
                </Link>
                <Link to="/subjects" className={`block px-4 py-2 text-sm hover:bg-blue-100 ${isActive('/subjects')}`}>
                  Materias
                </Link>
                <Link to="/cuts" className={`block px-4 py-2 text-sm hover:bg-blue-100 last:rounded-b-md ${isActive('/cuts')}`}>
                  Cortes
                </Link>
              </div>
            </div>

            {/* Assignments Dropdown */}
            <div className="relative group">
              <button className="px-3 py-2 rounded-md text-sm font-medium text-gray-700 hover:bg-blue-100">
                Asignaciones
              </button>
              <div className="absolute left-0 right-0 h-2"></div>
              <div className="absolute hidden group-hover:block bg-white shadow-lg rounded-md w-48 z-10 border border-gray-200">
                <Link to="/student-enrollments" className={`block px-4 py-2 text-sm hover:bg-blue-100 first:rounded-t-md ${isActive('/student-enrollments')}`}>
                  Inscripciones
                </Link>
                <Link to="/professor-subjects" className={`block px-4 py-2 text-sm hover:bg-blue-100 ${isActive('/professor-subjects')}`}>
                  Profesor-Materia
                </Link>
                <Link to="/module-subjects" className={`block px-4 py-2 text-sm hover:bg-blue-100 last:rounded-b-md ${isActive('/module-subjects')}`}>
                  Módulo-Materia
                </Link>
              </div>
            </div>

            {/* Settings Dropdown */}
            <div className="relative group">
              <button className="px-3 py-2 rounded-md text-sm font-medium text-gray-700 hover:bg-blue-100">
                Configuración
              </button>
              <div className="absolute left-0 right-0 h-2"></div>
              <div className="absolute hidden group-hover:block bg-white shadow-lg rounded-md w-48 z-10 border border-gray-200">
                <Link to="/base-questions" className={`block px-4 py-2 text-sm hover:bg-blue-100 first:rounded-t-md ${isActive('/base-questions')}`}>
                  Preguntas Base
                </Link>
                <Link to="/shifts" className={`block px-4 py-2 text-sm hover:bg-blue-100 ${isActive('/shifts')}`}>
                  Jornadas
                </Link>
                <Link to="/student-shifts" className={`block px-4 py-2 text-sm hover:bg-blue-100 ${isActive('/student-shifts')}`}>
                  Estudiantes-Jornadas
                </Link>
                <Link to="/shift-schedules" className={`block px-4 py-2 text-sm hover:bg-blue-100 last:rounded-b-md ${isActive('/shift-schedules')}`}>
                  Horarios
                </Link>
              </div>
            </div>

            {/* Evaluations Dropdown */}
            <div className="relative group">
              <button className="px-3 py-2 rounded-md text-sm font-medium text-gray-700 hover:bg-blue-100">
                Evaluaciones
              </button>
              <div className="absolute left-0 right-0 h-2"></div>
              <div className="absolute hidden group-hover:block bg-white shadow-lg rounded-md w-48 z-10 border border-gray-200">
                <Link to="/sessions" className={`block px-4 py-2 text-sm hover:bg-blue-100 first:rounded-t-md ${isActive('/sessions')}`}>
                  Sesiones de Evaluación
                </Link>
                <Link to="/evaluation-results" className={`block px-4 py-2 text-sm hover:bg-blue-100 last:rounded-b-md ${isActive('/evaluation-results')}`}>
                  Resultados Detallados
                </Link>
              </div>
            </div>

            {/* Reports Dropdown */}
            <div className="relative group">
              <button className="px-3 py-2 rounded-md text-sm font-medium text-gray-700 hover:bg-blue-100">
                Reportes
              </button>
              <div className="absolute left-0 right-0 h-2"></div>
              <div className="absolute hidden group-hover:block bg-white shadow-lg rounded-md w-48 z-10 border border-gray-200">
                <Link to="/reports" className={`block px-4 py-2 text-sm hover:bg-blue-100 first:rounded-t-md ${isActive('/reports')}`}>
                  Reportes Generales
                </Link>
                <Link to="/cut-summaries" className={`block px-4 py-2 text-sm hover:bg-blue-100 ${isActive('/cut-summaries')}`}>
                  Resúmenes de Corte
                </Link>
                <Link to="/subject-summaries" className={`block px-4 py-2 text-sm hover:bg-blue-100 ${isActive('/subject-summaries')}`}>
                  Resúmenes de Asignatura
                </Link>
                <Link to="/generate-subject-summary" className={`block px-4 py-2 text-sm hover:bg-blue-100 last:rounded-b-md ${isActive('/generate-subject-summary')}`}>
                  Generar Resumen de Asignatura
                </Link>
              </div>
            </div>
          </div>

          {/* Mobile menu button */}
          <div className="md:hidden">
            <button
              onClick={() => setShowMenu(!showMenu)}
              className="text-gray-700 hover:text-blue-600 focus:outline-none"
            >
              <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                {showMenu ? (
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                ) : (
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                )}
              </svg>
            </button>
          </div>
        </div>

        {/* Mobile Navigation */}
        {showMenu && (
          <div className="md:hidden py-2">
            <Link
              to="/"
              className={`block px-3 py-2 rounded-md text-base font-medium ${isActive('/')} mb-1`}
              onClick={() => setShowMenu(false)}
            >
              Inicio
            </Link>

            <div className="border-t border-gray-200 my-2"></div>

            <details className="mb-1">
              <summary className="px-3 py-2 rounded-md text-base font-medium text-gray-700 hover:bg-blue-100 cursor-pointer">
                Académico
              </summary>
              <div className="ml-4 mt-1 space-y-1">
                <Link to="/professors" className={`block px-3 py-2 rounded-md text-sm hover:bg-blue-100 ${isActive('/professors')}`} onClick={() => setShowMenu(false)}>
                  Profesores
                </Link>
                <Link to="/students" className={`block px-3 py-2 rounded-md text-sm hover:bg-blue-100 ${isActive('/students')}`} onClick={() => setShowMenu(false)}>
                  Estudiantes
                </Link>
                <Link to="/programs" className={`block px-3 py-2 rounded-md text-sm hover:bg-blue-100 ${isActive('/programs')}`} onClick={() => setShowMenu(false)}>
                  Programas
                </Link>
                <Link to="/program-types" className={`block px-3 py-2 rounded-md text-sm hover:bg-blue-100 ${isActive('/program-types')}`} onClick={() => setShowMenu(false)}>
                  Tipos de Programa
                </Link>
                <Link to="/periods" className={`block px-3 py-2 rounded-md text-sm hover:bg-blue-100 ${isActive('/periods')}`} onClick={() => setShowMenu(false)}>
                  Periodos
                </Link>
                <Link to="/modules" className={`block px-3 py-2 rounded-md text-sm hover:bg-blue-100 ${isActive('/modules')}`} onClick={() => setShowMenu(false)}>
                  Módulos
                </Link>
                <Link to="/subjects" className={`block px-3 py-2 rounded-md text-sm hover:bg-blue-100 ${isActive('/subjects')}`} onClick={() => setShowMenu(false)}>
                  Materias
                </Link>
                <Link to="/cuts" className={`block px-3 py-2 rounded-md text-sm hover:bg-blue-100 ${isActive('/cuts')}`} onClick={() => setShowMenu(false)}>
                  Cortes
                </Link>
              </div>
            </details>

            <details className="mb-1">
              <summary className="px-3 py-2 rounded-md text-base font-medium text-gray-700 hover:bg-blue-100 cursor-pointer">
                Asignaciones
              </summary>
              <div className="ml-4 mt-1 space-y-1">
                <Link to="/student-enrollments" className={`block px-3 py-2 rounded-md text-sm hover:bg-blue-100 ${isActive('/student-enrollments')}`} onClick={() => setShowMenu(false)}>
                  Inscripciones
                </Link>
                <Link to="/professor-subjects" className={`block px-3 py-2 rounded-md text-sm hover:bg-blue-100 ${isActive('/professor-subjects')}`} onClick={() => setShowMenu(false)}>
                  Profesor-Materia
                </Link>
                <Link to="/module-subjects" className={`block px-3 py-2 rounded-md text-sm hover:bg-blue-100 ${isActive('/module-subjects')}`} onClick={() => setShowMenu(false)}>
                  Módulo-Materia
                </Link>
              </div>
            </details>

            <details className="mb-1">
              <summary className="px-3 py-2 rounded-md text-base font-medium text-gray-700 hover:bg-blue-100 cursor-pointer">
                Configuración
              </summary>
              <div className="ml-4 mt-1 space-y-1">
                <Link to="/base-questions" className={`block px-3 py-2 rounded-md text-sm hover:bg-blue-100 ${isActive('/base-questions')}`} onClick={() => setShowMenu(false)}>
                  Preguntas Base
                </Link>
                <Link to="/shifts" className={`block px-3 py-2 rounded-md text-sm hover:bg-blue-100 ${isActive('/shifts')}`} onClick={() => setShowMenu(false)}>
                  Jornadas
                </Link>
                <Link to="/student-shifts" className={`block px-3 py-2 rounded-md text-sm hover:bg-blue-100 ${isActive('/student-shifts')}`} onClick={() => setShowMenu(false)}>
                  Estudiantes-Jornadas
                </Link>
                <Link to="/shift-schedules" className={`block px-3 py-2 rounded-md text-sm hover:bg-blue-100 ${isActive('/shift-schedules')}`} onClick={() => setShowMenu(false)}>
                  Horarios
                </Link>
              </div>
            </details>

            <details className="mb-1">
              <summary className="px-3 py-2 rounded-md text-base font-medium text-gray-700 hover:bg-blue-100 cursor-pointer">
                Evaluaciones
              </summary>
              <div className="ml-4 mt-1 space-y-1">
                <Link to="/sessions" className={`block px-3 py-2 rounded-md text-sm hover:bg-blue-100 ${isActive('/sessions')}`} onClick={() => setShowMenu(false)}>
                  Sesiones de Evaluación
                </Link>
                <Link to="/evaluation-results" className={`block px-3 py-2 rounded-md text-sm hover:bg-blue-100 ${isActive('/evaluation-results')}`} onClick={() => setShowMenu(false)}>
                  Resultados Detallados
                </Link>
              </div>
            </details>

            <details className="mb-1">
              <summary className="px-3 py-2 rounded-md text-base font-medium text-gray-700 hover:bg-blue-100 cursor-pointer">
                Reportes
              </summary>
              <div className="ml-4 mt-1 space-y-1">
                <Link to="/reports" className={`block px-3 py-2 rounded-md text-sm hover:bg-blue-100 ${isActive('/reports')}`} onClick={() => setShowMenu(false)}>
                  Reportes Generales
                </Link>
                <Link to="/cut-summaries" className={`block px-3 py-2 rounded-md text-sm hover:bg-blue-100 ${isActive('/cut-summaries')}`} onClick={() => setShowMenu(false)}>
                  Resúmenes de Corte
                </Link>
                <Link to="/subject-summaries" className={`block px-3 py-2 rounded-md text-sm hover:bg-blue-100 ${isActive('/subject-summaries')}`} onClick={() => setShowMenu(false)}>
                  Resúmenes de Asignatura
                </Link>
                <Link to="/generate-subject-summary" className={`block px-3 py-2 rounded-md text-sm hover:bg-blue-100 ${isActive('/generate-subject-summary')}`} onClick={() => setShowMenu(false)}>
                  Generar Resumen de Asignatura
                </Link>
              </div>
            </details>
          </div>
        )}
      </nav>
    </header>
  );
}
