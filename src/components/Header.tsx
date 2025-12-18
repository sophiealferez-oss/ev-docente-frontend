import { Link, useLocation } from 'react-router-dom';
import { useState } from 'react';

export default function Header() {
  const location = useLocation();
  const [showMenu, setShowMenu] = useState(false);

  const isActive = (path: string) => {
    return location.pathname === path ? 'text-[#ff5722]' : 'text-gray-400 hover:text-white';
  };

  return (
    <header className="bg-[#0a0a0a] border-b border-gray-800 fixed w-full top-0 z-50">
      <nav className="container mx-auto px-4">
        <div className="flex justify-between items-center h-16">
          <div className="flex items-center">
            <Link to="/" className="w-9 h-9 mr-3">
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" className="w-full h-full">
                <rect width="64" height="64" rx="12" fill="#000"></rect>
                <path d="M22 18a6 6 0 1 1 0 12a6 6 0 0 1 0-12zm12 2h14v4H34v-4zm0 8h14v4H34v-4zm-12 8h26v4H22v-4z" fill="#ff5a1f"></path>
              </svg>
            </Link>
            <Link to="/" className="font-display text-xl tracking-wide text-white">
              EVALUACIÓN <span className="text-[#ff5722]">DOCENTE</span>
            </Link>
          </div>

          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center space-x-1">
            <Link
              to="/"
              className={`px-3 py-2 text-xs tracking-widest uppercase font-medium transition-colors ${isActive('/')}`}
            >
              Inicio
            </Link>

            {/* Academic Dropdown */}
            <div className="relative group">
              <button className="px-3 py-2 text-xs tracking-widest uppercase font-medium text-gray-400 hover:text-white transition-colors">
                Académico
              </button>
              <div className="absolute left-0 right-0 h-2"></div>
              <div className="absolute hidden group-hover:block bg-[#111111] border border-gray-800 rounded-md w-56 z-10 shadow-lg">
                <Link to="/professors" className={`block px-4 py-2 text-xs hover:bg-[#1a1a1a] first:rounded-t-md transition-colors ${isActive('/professors')}`}>
                  Profesores
                </Link>
                <Link to="/students" className={`block px-4 py-2 text-xs hover:bg-[#1a1a1a] transition-colors ${isActive('/students')}`}>
                  Estudiantes
                </Link>
                <Link to="/programs" className={`block px-4 py-2 text-xs hover:bg-[#1a1a1a] transition-colors ${isActive('/programs')}`}>
                  Programas
                </Link>
                <Link to="/program-types" className={`block px-4 py-2 text-xs hover:bg-[#1a1a1a] transition-colors ${isActive('/program-types')}`}>
                  Tipos de Programa
                </Link>
                <Link to="/periods" className={`block px-4 py-2 text-xs hover:bg-[#1a1a1a] transition-colors ${isActive('/periods')}`}>
                  Periodos
                </Link>
                <Link to="/modules" className={`block px-4 py-2 text-xs hover:bg-[#1a1a1a] transition-colors ${isActive('/modules')}`}>
                  Módulos
                </Link>
                <Link to="/subjects" className={`block px-4 py-2 text-xs hover:bg-[#1a1a1a] transition-colors ${isActive('/subjects')}`}>
                  Materias
                </Link>
                <Link to="/cuts" className={`block px-4 py-2 text-xs hover:bg-[#1a1a1a] last:rounded-b-md transition-colors ${isActive('/cuts')}`}>
                  Cortes
                </Link>
              </div>
            </div>

            {/* Assignments Dropdown */}
            <div className="relative group">
              <button className="px-3 py-2 text-xs tracking-widest uppercase font-medium text-gray-400 hover:text-white transition-colors">
                Asignaciones
              </button>
              <div className="absolute left-0 right-0 h-2"></div>
              <div className="absolute hidden group-hover:block bg-[#111111] border border-gray-800 rounded-md w-56 z-10 shadow-lg">
                <Link to="/student-enrollments" className={`block px-4 py-2 text-xs hover:bg-[#1a1a1a] first:rounded-t-md transition-colors ${isActive('/student-enrollments')}`}>
                  Inscripciones
                </Link>
                <Link to="/professor-subjects" className={`block px-4 py-2 text-xs hover:bg-[#1a1a1a] transition-colors ${isActive('/professor-subjects')}`}>
                  Profesor-Materia
                </Link>
                <Link to="/module-subjects" className={`block px-4 py-2 text-xs hover:bg-[#1a1a1a] last:rounded-b-md transition-colors ${isActive('/module-subjects')}`}>
                  Módulo-Materia
                </Link>
              </div>
            </div>

            {/* Settings Dropdown */}
            <div className="relative group">
              <button className="px-3 py-2 text-xs tracking-widest uppercase font-medium text-gray-400 hover:text-white transition-colors">
                Configuración
              </button>
              <div className="absolute left-0 right-0 h-2"></div>
              <div className="absolute hidden group-hover:block bg-[#111111] border border-gray-800 rounded-md w-56 z-10 shadow-lg">
                <Link to="/base-questions" className={`block px-4 py-2 text-xs hover:bg-[#1a1a1a] first:rounded-t-md transition-colors ${isActive('/base-questions')}`}>
                  Preguntas Base
                </Link>
                <Link to="/shifts" className={`block px-4 py-2 text-xs hover:bg-[#1a1a1a] transition-colors ${isActive('/shifts')}`}>
                  Jornadas
                </Link>
                <Link to="/student-shifts" className={`block px-4 py-2 text-xs hover:bg-[#1a1a1a] transition-colors ${isActive('/student-shifts')}`}>
                  Estudiantes-Jornadas
                </Link>
                <Link to="/shift-schedules" className={`block px-4 py-2 text-xs hover:bg-[#1a1a1a] last:rounded-b-md transition-colors ${isActive('/shift-schedules')}`}>
                  Horarios
                </Link>
              </div>
            </div>

            {/* Evaluations Dropdown */}
            <div className="relative group">
              <button className="px-3 py-2 text-xs tracking-widest uppercase font-medium text-gray-400 hover:text-white transition-colors">
                Evaluaciones
              </button>
              <div className="absolute left-0 right-0 h-2"></div>
              <div className="absolute hidden group-hover:block bg-[#111111] border border-gray-800 rounded-md w-56 z-10 shadow-lg">
                <Link to="/sessions" className={`block px-4 py-2 text-xs hover:bg-[#1a1a1a] first:rounded-t-md transition-colors ${isActive('/sessions')}`}>
                  Sesiones de Evaluación
                </Link>
                <Link to="/evaluation-results" className={`block px-4 py-2 text-xs hover:bg-[#1a1a1a] last:rounded-b-md transition-colors ${isActive('/evaluation-results')}`}>
                  Resultados Detallados
                </Link>
              </div>
            </div>

            {/* Reports Dropdown */}
            <div className="relative group">
              <button className="px-3 py-2 text-xs tracking-widest uppercase font-medium text-gray-400 hover:text-white transition-colors">
                Reportes
              </button>
              <div className="absolute left-0 right-0 h-2"></div>
              <div className="absolute hidden group-hover:block bg-[#111111] border border-gray-800 rounded-md w-56 z-10 shadow-lg">
                <Link to="/reports" className={`block px-4 py-2 text-xs hover:bg-[#1a1a1a] first:rounded-t-md transition-colors ${isActive('/reports')}`}>
                  Reportes Generales
                </Link>
                <Link to="/individual-student-report" className={`block px-4 py-2 text-xs hover:bg-[#1a1a1a] transition-colors ${isActive('/individual-student-report')}`}>
                  Evaluación Individual
                </Link>
                <Link to="/cut-summaries" className={`block px-4 py-2 text-xs hover:bg-[#1a1a1a] transition-colors ${isActive('/cut-summaries')}`}>
                  Resúmenes de Corte
                </Link>
                <Link to="/subject-summaries" className={`block px-4 py-2 text-xs hover:bg-[#1a1a1a] transition-colors ${isActive('/subject-summaries')}`}>
                  Resúmenes de Asignatura
                </Link>
                <Link to="/generate-subject-summary" className={`block px-4 py-2 text-xs hover:bg-[#1a1a1a] last:rounded-b-md transition-colors ${isActive('/generate-subject-summary')}`}>
                  Generar Resumen
                </Link>
              </div>
            </div>
          </div>

          {/* Mobile menu button */}
          <div className="md:hidden">
            <button
              onClick={() => setShowMenu(!showMenu)}
              className="text-gray-400 hover:text-white focus:outline-none"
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

        {/* Mobile Navigation Drawer */}
        <div
          className={`fixed inset-0 z-40 bg-black/70 transition-opacity duration-300 ease-in-out ${showMenu ? 'opacity-100 visible' : 'opacity-0 invisible'}`}
          onClick={() => setShowMenu(false)}
        ></div>

        <div
          className={`fixed top-0 right-0 h-full w-80 max-w-[80%] z-50 bg-[#111111] border-l border-gray-800 transform transition-transform duration-300 ease-in-out ${
            showMenu ? 'translate-x-0' : 'translate-x-full'
          }`}
        >
          <div className="p-4 border-b border-gray-800 flex justify-between items-center">
            <div className="flex items-center">
              <Link to="/" className="w-6 h-6 mr-2">
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" className="w-full h-full">
                  <rect width="64" height="64" rx="12" fill="#000"></rect>
                  <path d="M22 18a6 6 0 1 1 0 12a6 6 0 0 1 0-12zm12 2h14v4H34v-4zm0 8h14v4H34v-4zm-12 8h26v4H22v-4z" fill="#ff5a1f"></path>
                </svg>
              </Link>
              <Link to="/" className="font-display text-lg tracking-wide text-white">
                EVALUACIÓN <span className="text-[#ff5722]">DOCENTE</span>
              </Link>
            </div>
            <button
              onClick={() => setShowMenu(false)}
              className="text-gray-400 hover:text-white"
            >
              <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          <nav className="py-4 overflow-y-auto h-[calc(100vh-73px)]">
            <Link
              to="/"
              className={`block px-6 py-3 text-sm font-medium transition-colors ${isActive('/')} ${
                location.pathname === '/' ? 'bg-[#ff5722]/10 border-r-4 border-[#ff5722]' : ''
              }`}
              onClick={() => setShowMenu(false)}
            >
              Inicio
            </Link>

            <div className="pt-2">
              {/* Académico Section */}
              <div className="border-t border-gray-800 my-2"></div>
              <h3 className="px-6 py-2 text-xs font-medium text-gray-500 tracking-widest uppercase">Académico</h3>
              <Link to="/professors" className={`block px-6 py-3 text-sm hover:bg-[#1a1a1a] transition-colors ${isActive('/professors')}`} onClick={() => setShowMenu(false)}>
                Profesores
              </Link>
              <Link to="/students" className={`block px-6 py-3 text-sm hover:bg-[#1a1a1a] transition-colors ${isActive('/students')}`} onClick={() => setShowMenu(false)}>
                Estudiantes
              </Link>
              <Link to="/programs" className={`block px-6 py-3 text-sm hover:bg-[#1a1a1a] transition-colors ${isActive('/programs')}`} onClick={() => setShowMenu(false)}>
                Programas
              </Link>
              <Link to="/program-types" className={`block px-6 py-3 text-sm hover:bg-[#1a1a1a] transition-colors ${isActive('/program-types')}`} onClick={() => setShowMenu(false)}>
                Tipos de Programa
              </Link>
              <Link to="/periods" className={`block px-6 py-3 text-sm hover:bg-[#1a1a1a] transition-colors ${isActive('/periods')}`} onClick={() => setShowMenu(false)}>
                Periodos
              </Link>
              <Link to="/modules" className={`block px-6 py-3 text-sm hover:bg-[#1a1a1a] transition-colors ${isActive('/modules')}`} onClick={() => setShowMenu(false)}>
                Módulos
              </Link>
              <Link to="/subjects" className={`block px-6 py-3 text-sm hover:bg-[#1a1a1a] transition-colors ${isActive('/subjects')}`} onClick={() => setShowMenu(false)}>
                Materias
              </Link>
              <Link to="/cuts" className={`block px-6 py-3 text-sm hover:bg-[#1a1a1a] transition-colors ${isActive('/cuts')}`} onClick={() => setShowMenu(false)}>
                Cortes
              </Link>
            </div>

            <div className="pt-2">
              {/* Asignaciones Section */}
              <div className="border-t border-gray-800 my-2"></div>
              <h3 className="px-6 py-2 text-xs font-medium text-gray-500 tracking-widest uppercase">Asignaciones</h3>
              <Link to="/student-enrollments" className={`block px-6 py-3 text-sm hover:bg-[#1a1a1a] transition-colors ${isActive('/student-enrollments')}`} onClick={() => setShowMenu(false)}>
                Inscripciones
              </Link>
              <Link to="/professor-subjects" className={`block px-6 py-3 text-sm hover:bg-[#1a1a1a] transition-colors ${isActive('/professor-subjects')}`} onClick={() => setShowMenu(false)}>
                Profesor-Materia
              </Link>
              <Link to="/module-subjects" className={`block px-6 py-3 text-sm hover:bg-[#1a1a1a] transition-colors ${isActive('/module-subjects')}`} onClick={() => setShowMenu(false)}>
                Módulo-Materia
              </Link>
            </div>

            <div className="pt-2">
              {/* Configuración Section */}
              <div className="border-t border-gray-800 my-2"></div>
              <h3 className="px-6 py-2 text-xs font-medium text-gray-500 tracking-widest uppercase">Configuración</h3>
              <Link to="/base-questions" className={`block px-6 py-3 text-sm hover:bg-[#1a1a1a] transition-colors ${isActive('/base-questions')}`} onClick={() => setShowMenu(false)}>
                Preguntas Base
              </Link>
              <Link to="/shifts" className={`block px-6 py-3 text-sm hover:bg-[#1a1a1a] transition-colors ${isActive('/shifts')}`} onClick={() => setShowMenu(false)}>
                Jornadas
              </Link>
              <Link to="/student-shifts" className={`block px-6 py-3 text-sm hover:bg-[#1a1a1a] transition-colors ${isActive('/student-shifts')}`} onClick={() => setShowMenu(false)}>
                Estudiantes-Jornadas
              </Link>
              <Link to="/shift-schedules" className={`block px-6 py-3 text-sm hover:bg-[#1a1a1a] transition-colors ${isActive('/shift-schedules')}`} onClick={() => setShowMenu(false)}>
                Horarios
              </Link>
            </div>

            <div className="pt-2">
              {/* Evaluaciones Section */}
              <div className="border-t border-gray-800 my-2"></div>
              <h3 className="px-6 py-2 text-xs font-medium text-gray-500 tracking-widest uppercase">Evaluaciones</h3>
              <Link to="/sessions" className={`block px-6 py-3 text-sm hover:bg-[#1a1a1a] transition-colors ${isActive('/sessions')}`} onClick={() => setShowMenu(false)}>
                Sesiones de Evaluación
              </Link>
              <Link to="/evaluation-results" className={`block px-6 py-3 text-sm hover:bg-[#1a1a1a] transition-colors ${isActive('/evaluation-results')}`} onClick={() => setShowMenu(false)}>
                Resultados Detallados
              </Link>
            </div>

            <div className="pt-2">
              {/* Reportes Section */}
              <div className="border-t border-gray-800 my-2"></div>
              <h3 className="px-6 py-2 text-xs font-medium text-gray-500 tracking-widest uppercase">Reportes</h3>
              <Link to="/reports" className={`block px-6 py-3 text-sm hover:bg-[#1a1a1a] transition-colors ${isActive('/reports')}`} onClick={() => setShowMenu(false)}>
                Reportes Generales
              </Link>
              <Link to="/individual-student-report" className={`block px-6 py-3 text-sm hover:bg-[#1a1a1a] transition-colors ${isActive('/individual-student-report')}`} onClick={() => setShowMenu(false)}>
                Evaluación Individual
              </Link>
              <Link to="/cut-summaries" className={`block px-6 py-3 text-sm hover:bg-[#1a1a1a] transition-colors ${isActive('/cut-summaries')}`} onClick={() => setShowMenu(false)}>
                Resúmenes de Corte
              </Link>
              <Link to="/subject-summaries" className={`block px-6 py-3 text-sm hover:bg-[#1a1a1a] transition-colors ${isActive('/subject-summaries')}`} onClick={() => setShowMenu(false)}>
                Resúmenes de Asignatura
              </Link>
              <Link to="/generate-subject-summary" className={`block px-6 py-3 text-sm hover:bg-[#1a1a1a] transition-colors ${isActive('/generate-subject-summary')}`} onClick={() => setShowMenu(false)}>
                Generar Resumen
              </Link>
            </div>
          </nav>
        </div>
      </nav>
    </header>
  );
}
