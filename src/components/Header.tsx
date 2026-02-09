import { Link, useLocation } from 'react-router-dom';
import { useState } from 'react';

const sectionRoutes: Record<string, string[]> = {
  '/gestion': ['/professors', '/students', '/programs', '/subjects', '/modules', '/professor-subjects', '/student-enrollments'],
  '/evaluaciones': ['/sessions', '/evaluation-results', '/base-questions'],
  '/reportes': ['/rankings', '/reports', '/individual-student-report', '/cut-summaries', '/subject-summaries', '/generate-subject-summary'],
  '/ia': ['/schedule-suggestions', '/congratulations', '/sentiment-analysis'],
  '/ajustes': ['/periods', '/cuts', '/shifts', '/student-shifts', '/shift-schedules', '/program-types', '/module-subjects'],
};

export default function Header() {
  const location = useLocation();
  const [showMenu, setShowMenu] = useState(false);

  const isActive = (path: string) => {
    if (path === '/') {
      return location.pathname === '/' ? 'text-[#facc15]' : 'text-white/80 hover:text-white';
    }
    const childRoutes = sectionRoutes[path] || [];
    const isMatch = location.pathname === path || childRoutes.some((r) => location.pathname === r || location.pathname.startsWith(r + '/'));
    return isMatch ? 'text-[#facc15]' : 'text-white/80 hover:text-white';
  };

  const isActiveMobile = (path: string) => {
    if (path === '/') {
      return location.pathname === '/' ? 'text-[#030568] font-semibold' : 'text-gray-700 hover:text-[#030568]';
    }
    const childRoutes = sectionRoutes[path] || [];
    const isMatch = location.pathname === path || childRoutes.some((r) => location.pathname === r || location.pathname.startsWith(r + '/'));
    return isMatch ? 'text-[#030568] font-semibold' : 'text-gray-700 hover:text-[#030568]';
  };

  const isMobileActive = (path: string) => {
    if (path === '/') return location.pathname === '/';
    const childRoutes = sectionRoutes[path] || [];
    return location.pathname === path || childRoutes.some((r) => location.pathname === r || location.pathname.startsWith(r + '/'));
  };

  const navLinks = [
    { path: '/', label: 'Inicio' },
    { path: '/gestion', label: 'Gestión' },
    { path: '/evaluaciones', label: 'Evaluaciones' },
    { path: '/reportes', label: 'Reportes' },
    { path: '/ia', label: 'IA', gold: true },
    { path: '/ajustes', label: 'Ajustes' },
  ];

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
            {navLinks.map((link) => (
              <Link
                key={link.path}
                to={link.path}
                className={`px-3 py-2 text-xs tracking-widest uppercase font-medium transition-colors ${
                  link.gold && !isActive(link.path).includes('facc15')
                    ? 'text-[#facc15]/70 hover:text-[#facc15]'
                    : isActive(link.path)
                }`}
              >
                {link.label}
              </Link>
            ))}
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
            {navLinks.map((link) => (
              <Link
                key={link.path}
                to={link.path}
                className={`block px-6 py-3 text-sm font-medium transition-colors ${isActiveMobile(link.path)} ${
                  isMobileActive(link.path) ? 'bg-[#030568]/10 border-r-4 border-[#030568]' : ''
                }`}
                onClick={() => setShowMenu(false)}
              >
                {link.label}
              </Link>
            ))}
          </nav>
        </div>
      </nav>
    </header>
  );
}
