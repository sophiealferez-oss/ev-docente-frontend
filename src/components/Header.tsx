import { Link, useLocation } from 'react-router-dom';
import { useState } from 'react';

export default function Header() {
  const location = useLocation();
  const [showMenu, setShowMenu] = useState(false);

  const isActive = (path: string) => {
    return location.pathname === path ? 'text-[#facc15]' : 'text-white/80 hover:text-white';
  };

  const isActiveDropdown = (path: string) => {
    return location.pathname === path ? 'text-[#030568] font-semibold' : 'text-gray-700 hover:text-[#030568]';
  };

  const isActiveMobile = (path: string) => {
    return location.pathname === path ? 'text-[#030568] font-semibold' : 'text-gray-700 hover:text-[#030568]';
  };

  return (
    <header className="bg-[#030568] border-b border-[#030568] fixed w-full top-0 z-50 shadow-md">
      <nav className="container mx-auto px-4">
        <div className="flex justify-between items-center h-16">
          <div className="flex items-center">
            <Link to="/" className="w-9 h-9 mr-3">
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" className="w-full h-full">
                <rect width="64" height="64" rx="12" fill="#030568"></rect>
                <path d="M22 18a6 6 0 1 1 0 12a6 6 0 0 1 0-12zm12 2h14v4H34v-4zm0 8h14v4H34v-4zm-12 8h26v4H22v-4z" fill="#facc15"></path>
              </svg>
            </Link>
            <Link to="/" className="font-display text-xl tracking-wide text-white">
              EVALUACIÓN <span className="text-[#facc15]">DOCENTE</span>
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

            {/* Gestión Dropdown */}
            <div className="relative group">
              <button className="px-3 py-2 text-xs tracking-widest uppercase font-medium text-white/80 hover:text-white transition-colors">
                Gestión
              </button>
              <div className="absolute left-0 right-0 h-2"></div>
              <div className="absolute hidden group-hover:block bg-white border border-gray-200 rounded-md w-56 z-10 shadow-lg">
                <Link to="/professors" className={`block px-4 py-2 text-xs hover:bg-gray-100 first:rounded-t-md transition-colors ${isActiveDropdown('/professors')}`}>
                  Profesores
                </Link>
                <Link to="/students" className={`block px-4 py-2 text-xs hover:bg-gray-100 transition-colors ${isActiveDropdown('/students')}`}>
                  Estudiantes
                </Link>
                <Link to="/programs" className={`block px-4 py-2 text-xs hover:bg-gray-100 transition-colors ${isActiveDropdown('/programs')}`}>
                  Programas
                </Link>
                <Link to="/subjects" className={`block px-4 py-2 text-xs hover:bg-gray-100 transition-colors ${isActiveDropdown('/subjects')}`}>
                  Materias
                </Link>
                <Link to="/modules" className={`block px-4 py-2 text-xs hover:bg-gray-100 transition-colors ${isActiveDropdown('/modules')}`}>
                  Módulos
                </Link>
                <Link to="/professor-subjects" className={`block px-4 py-2 text-xs hover:bg-gray-100 transition-colors ${isActiveDropdown('/professor-subjects')}`}>
                  Profesores y materias
                </Link>
                <Link to="/student-enrollments" className={`block px-4 py-2 text-xs hover:bg-gray-100 last:rounded-b-md transition-colors ${isActiveDropdown('/student-enrollments')}`}>
                  Inscripciones
                </Link>
              </div>
            </div>

            {/* Evaluaciones Dropdown */}
            <div className="relative group">
              <button className="px-3 py-2 text-xs tracking-widest uppercase font-medium text-white/80 hover:text-white transition-colors">
                Evaluaciones
              </button>
              <div className="absolute left-0 right-0 h-2"></div>
              <div className="absolute hidden group-hover:block bg-white border border-gray-200 rounded-md w-56 z-10 shadow-lg">
                <Link to="/sessions" className={`block px-4 py-2 text-xs hover:bg-gray-100 first:rounded-t-md transition-colors ${isActiveDropdown('/sessions')}`}>
                  Sesiones
                </Link>
                <Link to="/evaluation-results" className={`block px-4 py-2 text-xs hover:bg-gray-100 transition-colors ${isActiveDropdown('/evaluation-results')}`}>
                  Resultados
                </Link>
                <Link to="/base-questions" className={`block px-4 py-2 text-xs hover:bg-gray-100 last:rounded-b-md transition-colors ${isActiveDropdown('/base-questions')}`}>
                  Preguntas base
                </Link>
              </div>
            </div>

            {/* Reportes Dropdown */}
            <div className="relative group">
              <button className="px-3 py-2 text-xs tracking-widest uppercase font-medium text-white/80 hover:text-white transition-colors">
                Reportes
              </button>
              <div className="absolute left-0 right-0 h-2"></div>
              <div className="absolute hidden group-hover:block bg-white border border-gray-200 rounded-md w-56 z-10 shadow-lg">
                <Link to="/rankings" className={`block px-4 py-2 text-xs hover:bg-gray-100 first:rounded-t-md transition-colors ${isActiveDropdown('/rankings')}`}>
                  Rankings de profesores
                </Link>
                <Link to="/reports" className={`block px-4 py-2 text-xs hover:bg-gray-100 transition-colors ${isActiveDropdown('/reports')}`}>
                  Reportes generales
                </Link>
                <Link to="/individual-student-report" className={`block px-4 py-2 text-xs hover:bg-gray-100 transition-colors ${isActiveDropdown('/individual-student-report')}`}>
                  Evaluación individual
                </Link>
                <Link to="/cut-summaries" className={`block px-4 py-2 text-xs hover:bg-gray-100 transition-colors ${isActiveDropdown('/cut-summaries')}`}>
                  Resúmenes de corte
                </Link>
                <Link to="/subject-summaries" className={`block px-4 py-2 text-xs hover:bg-gray-100 transition-colors ${isActiveDropdown('/subject-summaries')}`}>
                  Resúmenes de asignatura
                </Link>
                <Link to="/generate-subject-summary" className={`block px-4 py-2 text-xs hover:bg-gray-100 last:rounded-b-md transition-colors ${isActiveDropdown('/generate-subject-summary')}`}>
                  Generar resumen
                </Link>
              </div>
            </div>

            {/* IA Dropdown */}
            <div className="relative group">
              <button className="px-3 py-2 text-xs tracking-widest uppercase font-medium text-[#facc15] hover:text-[#facc15]/80 transition-colors">
                IA
              </button>
              <div className="absolute left-0 right-0 h-2"></div>
              <div className="absolute hidden group-hover:block bg-white border border-gray-200 rounded-md w-56 z-10 shadow-lg">
                <Link to="/schedule-suggestions" className={`block px-4 py-2 text-xs hover:bg-gray-100 first:rounded-t-md transition-colors ${isActiveDropdown('/schedule-suggestions')}`}>
                  Sugerencias de horario
                </Link>
                <Link to="/congratulations" className={`block px-4 py-2 text-xs hover:bg-gray-100 transition-colors ${isActiveDropdown('/congratulations')}`}>
                  Felicitaciones
                </Link>
                <Link to="/sentiment-analysis" className={`block px-4 py-2 text-xs hover:bg-gray-100 last:rounded-b-md transition-colors ${isActiveDropdown('/sentiment-analysis')}`}>
                  Analisis de sentimiento
                </Link>
              </div>
            </div>

            {/* Configuración Dropdown */}
            <div className="relative group">
              <button className="px-3 py-2 text-xs tracking-widest uppercase font-medium text-white/80 hover:text-white transition-colors">
                Ajustes
              </button>
              <div className="absolute left-0 right-0 h-2"></div>
              <div className="absolute hidden group-hover:block bg-white border border-gray-200 rounded-md w-56 z-10 shadow-lg right-0 left-auto">
                <Link to="/periods" className={`block px-4 py-2 text-xs hover:bg-gray-100 first:rounded-t-md transition-colors ${isActiveDropdown('/periods')}`}>
                  Periodos
                </Link>
                <Link to="/cuts" className={`block px-4 py-2 text-xs hover:bg-gray-100 transition-colors ${isActiveDropdown('/cuts')}`}>
                  Cortes
                </Link>
                <Link to="/shifts" className={`block px-4 py-2 text-xs hover:bg-gray-100 transition-colors ${isActiveDropdown('/shifts')}`}>
                  Jornadas
                </Link>
                <Link to="/student-shifts" className={`block px-4 py-2 text-xs hover:bg-gray-100 transition-colors ${isActiveDropdown('/student-shifts')}`}>
                  Estudiantes por jornada
                </Link>
                <Link to="/shift-schedules" className={`block px-4 py-2 text-xs hover:bg-gray-100 transition-colors ${isActiveDropdown('/shift-schedules')}`}>
                  Horarios
                </Link>
                <Link to="/program-types" className={`block px-4 py-2 text-xs hover:bg-gray-100 transition-colors ${isActiveDropdown('/program-types')}`}>
                  Tipos de programa
                </Link>
                <Link to="/module-subjects" className={`block px-4 py-2 text-xs hover:bg-gray-100 last:rounded-b-md transition-colors ${isActiveDropdown('/module-subjects')}`}>
                  Materias por módulo
                </Link>
              </div>
            </div>
          </div>

          {/* Mobile menu button */}
          <div className="md:hidden">
            <button
              onClick={() => setShowMenu(!showMenu)}
              className="text-white/80 hover:text-white focus:outline-none"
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
          className={`fixed inset-0 z-40 bg-black/40 transition-opacity duration-300 ease-in-out ${showMenu ? 'opacity-100 visible' : 'opacity-0 invisible'}`}
          onClick={() => setShowMenu(false)}
        ></div>

        <div
          className={`fixed top-0 right-0 h-full w-80 max-w-[80%] z-50 bg-white border-l border-gray-200 transform transition-transform duration-300 ease-in-out ${
            showMenu ? 'translate-x-0' : 'translate-x-full'
          }`}
        >
          <div className="p-4 border-b border-gray-200 flex justify-between items-center">
            <div className="flex items-center">
              <Link to="/" className="w-6 h-6 mr-2">
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" className="w-full h-full">
                  <rect width="64" height="64" rx="12" fill="#000"></rect>
                  <path d="M22 18a6 6 0 1 1 0 12a6 6 0 0 1 0-12zm12 2h14v4H34v-4zm0 8h14v4H34v-4zm-12 8h26v4H22v-4z" fill="#030568"></path>
                </svg>
              </Link>
              <Link to="/" className="font-display text-lg tracking-wide text-gray-900">
                EVALUACIÓN <span className="text-[#030568]">DOCENTE</span>
              </Link>
            </div>
            <button
              onClick={() => setShowMenu(false)}
              className="text-gray-600 hover:text-gray-900"
            >
              <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          <nav className="py-4 overflow-y-auto h-[calc(100vh-73px)]">
            <Link
              to="/"
              className={`block px-6 py-3 text-sm font-medium transition-colors ${isActiveMobile('/')} ${
                location.pathname === '/' ? 'bg-[#030568]/10 border-r-4 border-[#030568]' : ''
              }`}
              onClick={() => setShowMenu(false)}
            >
              Inicio
            </Link>

            <div className="pt-2">
              <div className="border-t border-gray-200 my-2"></div>
              <h3 className="px-6 py-2 text-xs font-medium text-gray-500 tracking-widest uppercase">Gestión</h3>
              <Link to="/professors" className={`block px-6 py-3 text-sm hover:bg-gray-100 transition-colors ${isActiveMobile('/professors')}`} onClick={() => setShowMenu(false)}>
                Profesores
              </Link>
              <Link to="/students" className={`block px-6 py-3 text-sm hover:bg-gray-100 transition-colors ${isActiveMobile('/students')}`} onClick={() => setShowMenu(false)}>
                Estudiantes
              </Link>
              <Link to="/programs" className={`block px-6 py-3 text-sm hover:bg-gray-100 transition-colors ${isActiveMobile('/programs')}`} onClick={() => setShowMenu(false)}>
                Programas
              </Link>
              <Link to="/subjects" className={`block px-6 py-3 text-sm hover:bg-gray-100 transition-colors ${isActiveMobile('/subjects')}`} onClick={() => setShowMenu(false)}>
                Materias
              </Link>
              <Link to="/modules" className={`block px-6 py-3 text-sm hover:bg-gray-100 transition-colors ${isActiveMobile('/modules')}`} onClick={() => setShowMenu(false)}>
                Módulos
              </Link>
              <Link to="/professor-subjects" className={`block px-6 py-3 text-sm hover:bg-gray-100 transition-colors ${isActiveMobile('/professor-subjects')}`} onClick={() => setShowMenu(false)}>
                Profesores y materias
              </Link>
              <Link to="/student-enrollments" className={`block px-6 py-3 text-sm hover:bg-gray-100 transition-colors ${isActiveMobile('/student-enrollments')}`} onClick={() => setShowMenu(false)}>
                Inscripciones
              </Link>
            </div>

            <div className="pt-2">
              <div className="border-t border-gray-200 my-2"></div>
              <h3 className="px-6 py-2 text-xs font-medium text-gray-500 tracking-widest uppercase">Evaluaciones</h3>
              <Link to="/sessions" className={`block px-6 py-3 text-sm hover:bg-gray-100 transition-colors ${isActiveMobile('/sessions')}`} onClick={() => setShowMenu(false)}>
                Sesiones
              </Link>
              <Link to="/evaluation-results" className={`block px-6 py-3 text-sm hover:bg-gray-100 transition-colors ${isActiveMobile('/evaluation-results')}`} onClick={() => setShowMenu(false)}>
                Resultados
              </Link>
              <Link to="/base-questions" className={`block px-6 py-3 text-sm hover:bg-gray-100 transition-colors ${isActiveMobile('/base-questions')}`} onClick={() => setShowMenu(false)}>
                Preguntas base
              </Link>
            </div>

            <div className="pt-2">
              <div className="border-t border-gray-200 my-2"></div>
              <h3 className="px-6 py-2 text-xs font-medium text-gray-500 tracking-widest uppercase">Reportes</h3>
              <Link to="/rankings" className={`block px-6 py-3 text-sm hover:bg-gray-100 transition-colors ${isActiveMobile('/rankings')}`} onClick={() => setShowMenu(false)}>
                Rankings de profesores
              </Link>
              <Link to="/reports" className={`block px-6 py-3 text-sm hover:bg-gray-100 transition-colors ${isActiveMobile('/reports')}`} onClick={() => setShowMenu(false)}>
                Reportes generales
              </Link>
              <Link to="/individual-student-report" className={`block px-6 py-3 text-sm hover:bg-gray-100 transition-colors ${isActiveMobile('/individual-student-report')}`} onClick={() => setShowMenu(false)}>
                Evaluación individual
              </Link>
              <Link to="/cut-summaries" className={`block px-6 py-3 text-sm hover:bg-gray-100 transition-colors ${isActiveMobile('/cut-summaries')}`} onClick={() => setShowMenu(false)}>
                Resúmenes de corte
              </Link>
              <Link to="/subject-summaries" className={`block px-6 py-3 text-sm hover:bg-gray-100 transition-colors ${isActiveMobile('/subject-summaries')}`} onClick={() => setShowMenu(false)}>
                Resúmenes de asignatura
              </Link>
              <Link to="/generate-subject-summary" className={`block px-6 py-3 text-sm hover:bg-gray-100 transition-colors ${isActiveMobile('/generate-subject-summary')}`} onClick={() => setShowMenu(false)}>
                Generar resumen
              </Link>
            </div>

            <div className="pt-2">
              <div className="border-t border-gray-200 my-2"></div>
              <h3 className="px-6 py-2 text-xs font-medium text-[#030568] tracking-widest uppercase">Inteligencia Artificial</h3>
              <Link to="/schedule-suggestions" className={`block px-6 py-3 text-sm hover:bg-gray-100 transition-colors ${isActiveMobile('/schedule-suggestions')}`} onClick={() => setShowMenu(false)}>
                Sugerencias de horario
              </Link>
              <Link to="/congratulations" className={`block px-6 py-3 text-sm hover:bg-gray-100 transition-colors ${isActiveMobile('/congratulations')}`} onClick={() => setShowMenu(false)}>
                Felicitaciones
              </Link>
              <Link to="/sentiment-analysis" className={`block px-6 py-3 text-sm hover:bg-gray-100 transition-colors ${isActiveMobile('/sentiment-analysis')}`} onClick={() => setShowMenu(false)}>
                Analisis de sentimiento
              </Link>
            </div>

            <div className="pt-2">
              <div className="border-t border-gray-200 my-2"></div>
              <h3 className="px-6 py-2 text-xs font-medium text-gray-500 tracking-widest uppercase">Ajustes</h3>
              <Link to="/periods" className={`block px-6 py-3 text-sm hover:bg-gray-100 transition-colors ${isActiveMobile('/periods')}`} onClick={() => setShowMenu(false)}>
                Periodos
              </Link>
              <Link to="/cuts" className={`block px-6 py-3 text-sm hover:bg-gray-100 transition-colors ${isActiveMobile('/cuts')}`} onClick={() => setShowMenu(false)}>
                Cortes
              </Link>
              <Link to="/shifts" className={`block px-6 py-3 text-sm hover:bg-gray-100 transition-colors ${isActiveMobile('/shifts')}`} onClick={() => setShowMenu(false)}>
                Jornadas
              </Link>
              <Link to="/student-shifts" className={`block px-6 py-3 text-sm hover:bg-gray-100 transition-colors ${isActiveMobile('/student-shifts')}`} onClick={() => setShowMenu(false)}>
                Estudiantes por jornada
              </Link>
              <Link to="/shift-schedules" className={`block px-6 py-3 text-sm hover:bg-gray-100 transition-colors ${isActiveMobile('/shift-schedules')}`} onClick={() => setShowMenu(false)}>
                Horarios
              </Link>
              <Link to="/program-types" className={`block px-6 py-3 text-sm hover:bg-gray-100 transition-colors ${isActiveMobile('/program-types')}`} onClick={() => setShowMenu(false)}>
                Tipos de programa
              </Link>
              <Link to="/module-subjects" className={`block px-6 py-3 text-sm hover:bg-gray-100 transition-colors ${isActiveMobile('/module-subjects')}`} onClick={() => setShowMenu(false)}>
                Materias por módulo
              </Link>
            </div>
          </nav>
        </div>
      </nav>
    </header>
  );
}
