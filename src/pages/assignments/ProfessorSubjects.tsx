import { useState, useEffect, useCallback, useMemo } from 'react';
import { apiClient } from '../../services/api';
import type { ProfessorSubject, Professor, Subject, CreateProfessorSubjectRequest, ModuleSubject, Module, Program, Period } from '../../types';

export default function ProfessorSubjects() {
  const [allProfessorSubjects, setAllProfessorSubjects] = useState<ProfessorSubject[]>([]);
  const [professors, setProfessors] = useState<Professor[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [moduleSubjects, setModuleSubjects] = useState<ModuleSubject[]>([]);
  const [modules, setModules] = useState<Module[]>([]);
  const [programs, setPrograms] = useState<Program[]>([]);
  const [periods, setPeriods] = useState<Period[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState<CreateProfessorSubjectRequest & { programId: string }>({
    professorId: '',
    moduleSubjectId: '',
    programId: '',
  });

  const filterDefaults = {
    programId: '',
    professorId: '',
    search: '',
    state: 'active',
  };
  const [filters, setFilters] = useState(filterDefaults);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;
  const [refreshKey, setRefreshKey] = useState(0);
  const triggerRefresh = () => setRefreshKey((prev) => prev + 1);

  const handleFilterChange = (key: keyof typeof filterDefaults, value: string) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
    setCurrentPage(1);
  };

  // Helper: get the program for a moduleSubject by traversing the chain
  const getModuleSubjectProgram = useCallback((msId: string) => {
    const ms = moduleSubjects.find(m => m.id === msId);
    if (!ms) return null;
    const mod = modules.find(m => m.id === ms.moduleId);
    if (!mod) return null;
    const period = periods.find(p => p.id === mod.periodId);
    if (!period) return null;
    return programs.find(pr => pr.id === period.programId) || null;
  }, [moduleSubjects, modules, periods, programs]);

  const getModuleSubjectModule = useCallback((msId: string) => {
    const ms = moduleSubjects.find(m => m.id === msId);
    if (!ms) return null;
    return modules.find(m => m.id === ms.moduleId) || null;
  }, [moduleSubjects, modules]);

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const queryFilters: Record<string, string | number | boolean | undefined> = {
        State: filters.state || 'active',
      };

      const [profSubjectsRes, professorsRes, subjectsRes, moduleSubjectsRes, modulesRes, programsRes, periodsRes] = await Promise.all([
        apiClient.getProfessorSubjects(1, 1000, queryFilters),
        apiClient.getProfessors(1, 1000, { state: 'all' }),
        apiClient.getSubjects(1, 1000, { state: 'all' }),
        apiClient.getModuleSubjects(1, 1000, { state: 'all' }),
        apiClient.getModules(1, 1000, { state: 'all' }),
        apiClient.getPrograms(1, 1000, { state: 'all' }),
        apiClient.getPeriods(1, 1000, { state: 'all' }),
      ]);

      setProfessors(professorsRes.items || []);
      setSubjects(subjectsRes.items || []);
      setModuleSubjects(moduleSubjectsRes.items || []);
      setModules(modulesRes.items || []);
      setPrograms(programsRes.items || []);
      setPeriods(periodsRes.items || []);
      setAllProfessorSubjects(profSubjectsRes.items || []);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Error al cargar datos';
      console.error('Error loading data:', err);
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  }, [filters.state, refreshKey]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Filtered and paginated results
  const filteredResults = useMemo(() => {
    let items = allProfessorSubjects;

    // Filter by program
    if (filters.programId) {
      const programPeriods = periods.filter(p => p.programId === filters.programId);
      const programModules = modules.filter(m => programPeriods.some(p => p.id === m.periodId));
      const programMs = moduleSubjects.filter(ms => programModules.some(m => m.id === ms.moduleId));
      items = items.filter(ps => programMs.some(ms => ms.id === ps.moduleSubjectId));
    }

    // Filter by professor
    if (filters.professorId) {
      items = items.filter(ps => ps.professorId === filters.professorId);
    }

    // Filter by search
    if (filters.search?.trim()) {
      const term = filters.search.trim().toLowerCase();
      items = items.filter(ps => {
        const prof = professors.find(p => p.id === ps.professorId);
        const profName = (prof?.fullName || prof?.document || '').toLowerCase();
        const ms = moduleSubjects.find(m => m.id === ps.moduleSubjectId);
        const subj = ms ? subjects.find(s => s.id === ms.subjectId) : null;
        const subjName = (subj?.name || '').toLowerCase();
        return profName.includes(term) || subjName.includes(term);
      });
    }

    return items;
  }, [allProfessorSubjects, filters, periods, modules, moduleSubjects, professors, subjects]);

  const totalItems = filteredResults.length;
  const totalPages = Math.ceil(totalItems / itemsPerPage);
  const paginatedItems = useMemo(() =>
    filteredResults.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage),
    [filteredResults, currentPage]
  );

  // Form: module subjects filtered by selected program
  const formModuleSubjects = useMemo(() => {
    if (!formData.programId) return [];
    const programPeriods = periods.filter(p => p.programId === formData.programId && !p.isDeleted);
    const programModules = modules.filter(m => programPeriods.some(p => p.id === m.periodId) && !m.isDeleted);
    return moduleSubjects.filter(ms => programModules.some(m => m.id === ms.moduleId) && !ms.isDeleted);
  }, [formData.programId, periods, modules, moduleSubjects]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setError(null);
      await apiClient.createProfessorSubject({
        professorId: formData.professorId,
        moduleSubjectId: formData.moduleSubjectId,
      });
      setSuccessMsg('Asignación creada correctamente');
      setTimeout(() => setSuccessMsg(null), 3000);
      resetForm();
      triggerRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al crear asignación');
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('¿Está seguro de eliminar esta asignación?')) return;
    try {
      await apiClient.deleteProfessorSubject(id);
      triggerRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al eliminar asignación');
    }
  };

  const resetForm = () => {
    setFormData({ professorId: '', moduleSubjectId: '', programId: '' });
    setShowForm(false);
  };

  const getProfessorName = (id: string) => {
    const professor = professors.find(p => p.id === id);
    if (!professor) return 'No encontrado';
    const name = professor.fullName || professor.document || 'Sin nombre';
    return professor.isDeleted ? `${name} (eliminado)` : name;
  };

  const getSubjectName = (moduleSubjectId: string) => {
    const ms = moduleSubjects.find(m => m.id === moduleSubjectId);
    if (!ms) return 'No asignada';
    const subject = subjects.find(s => s.id === ms.subjectId);
    if (!subject) return 'Materia no encontrada';
    const name = subject.name || `Materia ${subject.subjectNumber}`;
    return subject.isDeleted ? `${name} (eliminado)` : name;
  };

  const getModuleLabel = (msId: string) => {
    const mod = getModuleSubjectModule(msId);
    return mod ? `Módulo ${mod.moduleNumber}` : '—';
  };

  const getProgramLabel = (msId: string) => {
    const prog = getModuleSubjectProgram(msId);
    return prog ? prog.name : '—';
  };

  if (loading && allProfessorSubjects.length === 0) {
    return (
      <div className="min-h-screen bg-white pt-20 px-4">
        <div className="max-w-6xl mx-auto text-center text-gray-600">Cargando asignaciones...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white pt-20 px-4 pb-12">
      {/* Hero Section */}
      <div className="relative mb-10 overflow-hidden rounded-2xl">
        <div
          className="absolute inset-0 bg-cover bg-center"
          style={{ backgroundImage: `url('https://images.unsplash.com/photo-1524178232363-1fb2b075b655?w=1920&q=80')` }}
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#030568] via-[#030568]/95 to-[#030568]/80" />
        <div className="relative z-10 max-w-6xl mx-auto px-8 py-14">
          <p className="text-[10px] md:text-xs tracking-widest text-[#facc15] uppercase mb-3">Gestión docente</p>
          <h1 className="font-display text-4xl md:text-6xl tracking-wide text-white mb-3">
            PROFESORES Y MATERIAS
          </h1>
          <p className="text-white/70 text-sm max-w-2xl">
            Asigna materias a los profesores filtrando por programa académico.
          </p>
          {!showForm && (
            <button
              onClick={() => setShowForm(true)}
              className="mt-5 bg-white/10 hover:bg-white/20 border border-white/30 text-white font-medium py-2.5 px-6 rounded-lg transition-colors inline-flex items-center gap-2 cursor-pointer text-sm"
            >
              <span className="text-lg leading-none">+</span> Nueva asignación
            </button>
          )}
        </div>
      </div>

      <div className="max-w-6xl mx-auto">
        {/* Messages */}
        {error && (
          <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm">
            {error}
          </div>
        )}
        {successMsg && (
          <div className="mb-4 p-3 bg-green-50 border border-green-200 text-green-700 rounded-lg text-sm">
            {successMsg}
          </div>
        )}

        {/* Form */}
        {showForm && (
          <div className="bg-white border border-gray-200 rounded-lg p-6 shadow-sm mb-8">
            <h2 className="text-lg font-medium text-gray-900 mb-5">Nueva asignación</h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Step 1: Program */}
              <div>
                <label className="block text-gray-600 text-xs tracking-wide uppercase mb-2">
                  1. Programa académico
                </label>
                <select
                  value={formData.programId}
                  onChange={(e) => setFormData({ ...formData, programId: e.target.value, moduleSubjectId: '' })}
                  required
                  className="w-full bg-gray-50 border border-gray-300 rounded-lg py-2.5 px-4 text-gray-900 text-sm focus:outline-none focus:border-[#030568] transition-colors"
                >
                  <option value="">Seleccione un programa</option>
                  {programs.filter(p => !p.isDeleted).map(p => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Step 2: Subject (filtered by program) */}
                <div>
                  <label className="block text-gray-600 text-xs tracking-wide uppercase mb-2">
                    2. Materia
                    {formData.programId && (
                      <span className="text-gray-400 normal-case ml-1">
                        ({formModuleSubjects.length} disponibles)
                      </span>
                    )}
                  </label>
                  <select
                    value={formData.moduleSubjectId}
                    onChange={(e) => setFormData({ ...formData, moduleSubjectId: e.target.value })}
                    required
                    disabled={!formData.programId}
                    className="w-full bg-gray-50 border border-gray-300 rounded-lg py-2.5 px-4 text-gray-900 text-sm focus:outline-none focus:border-[#030568] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <option value="">
                      {formData.programId ? 'Seleccione una materia' : 'Primero seleccione un programa'}
                    </option>
                    {formModuleSubjects.map((ms) => {
                      const subject = subjects.find(s => s.id === ms.subjectId);
                      const mod = modules.find(m => m.id === ms.moduleId);
                      return (
                        <option key={ms.id} value={ms.id}>
                          {subject?.name || `Materia ${ms.subjectNumber}`}
                          {mod ? ` — Módulo ${mod.moduleNumber}` : ''}
                        </option>
                      );
                    })}
                  </select>
                </div>

                {/* Step 3: Professor */}
                <div>
                  <label className="block text-gray-600 text-xs tracking-wide uppercase mb-2">
                    3. Profesor
                  </label>
                  <select
                    value={formData.professorId}
                    onChange={(e) => setFormData({ ...formData, professorId: e.target.value })}
                    required
                    className="w-full bg-gray-50 border border-gray-300 rounded-lg py-2.5 px-4 text-gray-900 text-sm focus:outline-none focus:border-[#030568] transition-colors"
                  >
                    <option value="">Seleccione un profesor</option>
                    {professors.filter(p => !p.isDeleted).map(p => (
                      <option key={p.id} value={p.id}>{p.fullName || p.document || 'Sin nombre'}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="submit"
                  disabled={!formData.professorId || !formData.moduleSubjectId}
                  className="bg-[#030568] hover:bg-[#030568]/80 text-white font-medium py-2.5 px-6 rounded-lg transition-colors cursor-pointer text-sm disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Crear asignación
                </button>
                <button
                  type="button"
                  onClick={resetForm}
                  className="bg-gray-100 hover:bg-gray-200 text-gray-700 font-medium py-2.5 px-6 rounded-lg transition-colors cursor-pointer text-sm"
                >
                  Cancelar
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Filters */}
        <div className="mb-6">
          <div className="bg-white border border-gray-200 rounded-lg p-5 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xs tracking-widest uppercase text-gray-500">Filtros</h2>
              <button
                type="button"
                onClick={() => { setFilters({ ...filterDefaults }); setCurrentPage(1); }}
                className="text-xs text-[#030568] hover:text-[#030568]/80 transition-colors cursor-pointer"
              >
                Limpiar filtros
              </button>
            </div>
            <div className="grid gap-4 md:grid-cols-4">
              <div>
                <label className="block text-gray-500 text-xs tracking-wide uppercase mb-1.5">Programa</label>
                <select
                  value={filters.programId}
                  onChange={(e) => handleFilterChange('programId', e.target.value)}
                  className="w-full bg-gray-50 border border-gray-300 rounded-lg py-2 px-3 text-gray-900 text-sm focus:outline-none focus:border-[#030568] transition-colors"
                >
                  <option value="">Todos</option>
                  {programs.filter(p => !p.isDeleted).map(p => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-gray-500 text-xs tracking-wide uppercase mb-1.5">Profesor</label>
                <select
                  value={filters.professorId}
                  onChange={(e) => handleFilterChange('professorId', e.target.value)}
                  className="w-full bg-gray-50 border border-gray-300 rounded-lg py-2 px-3 text-gray-900 text-sm focus:outline-none focus:border-[#030568] transition-colors"
                >
                  <option value="">Todos</option>
                  {professors.filter(p => !p.isDeleted).map(p => (
                    <option key={p.id} value={p.id}>{p.fullName || p.document || 'Sin nombre'}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-gray-500 text-xs tracking-wide uppercase mb-1.5">Buscar</label>
                <input
                  type="text"
                  value={filters.search}
                  onChange={(e) => handleFilterChange('search', e.target.value)}
                  placeholder="Nombre o materia..."
                  className="w-full bg-gray-50 border border-gray-300 rounded-lg py-2 px-3 text-gray-900 text-sm placeholder-gray-400 focus:outline-none focus:border-[#030568] transition-colors"
                />
              </div>

              <div>
                <label className="block text-gray-500 text-xs tracking-wide uppercase mb-1.5">Estado</label>
                <select
                  value={filters.state}
                  onChange={(e) => handleFilterChange('state', e.target.value)}
                  className="w-full bg-gray-50 border border-gray-300 rounded-lg py-2 px-3 text-gray-900 text-sm focus:outline-none focus:border-[#030568] transition-colors"
                >
                  <option value="active">Activas</option>
                  <option value="deleted">Eliminadas</option>
                  <option value="all">Todas</option>
                </select>
              </div>
            </div>
          </div>
        </div>

        {/* Table */}
        <div className="bg-white border border-gray-200 rounded-lg overflow-hidden shadow-sm">
          <table className="min-w-full">
            <thead>
              <tr className="border-b border-gray-200 bg-gray-50">
                <th className="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Profesor</th>
                <th className="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Materia</th>
                <th className="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider hidden md:table-cell">Programa</th>
                <th className="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider hidden lg:table-cell">Módulo</th>
                <th className="px-5 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-5 py-8 text-center text-sm text-gray-500">
                    Cargando...
                  </td>
                </tr>
              ) : paginatedItems.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-5 py-8 text-center text-sm text-gray-500">
                    No hay asignaciones registradas
                  </td>
                </tr>
              ) : (
                paginatedItems.map((ps) => (
                  <tr key={ps.id} className="border-b border-gray-100 hover:bg-gray-50 transition-colors">
                    <td className="px-5 py-3 text-sm text-gray-900">{getProfessorName(ps.professorId)}</td>
                    <td className="px-5 py-3 text-sm text-gray-700">{getSubjectName(ps.moduleSubjectId)}</td>
                    <td className="px-5 py-3 text-sm text-gray-500 hidden md:table-cell">{getProgramLabel(ps.moduleSubjectId)}</td>
                    <td className="px-5 py-3 text-sm text-gray-500 hidden lg:table-cell">{getModuleLabel(ps.moduleSubjectId)}</td>
                    <td className="px-5 py-3 text-sm text-right">
                      {!ps.isDeleted && (
                        <button
                          onClick={() => handleDelete(ps.id)}
                          className="text-red-500 hover:text-red-700 transition-colors cursor-pointer text-xs"
                        >
                          Eliminar
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="mt-4 flex items-center justify-between bg-white border border-gray-200 rounded-lg p-3">
            <div className="text-xs text-gray-500">
              {(currentPage - 1) * itemsPerPage + 1}–{Math.min(currentPage * itemsPerPage, totalItems)} de {totalItems}
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                disabled={currentPage === 1}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                  currentPage === 1
                    ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                    : 'bg-[#030568] hover:bg-[#030568]/80 text-white'
                }`}
              >
                Anterior
              </button>
              <span className="px-3 py-1.5 text-xs text-gray-500">
                {currentPage} / {totalPages}
              </span>
              <button
                onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
                disabled={currentPage === totalPages}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                  currentPage === totalPages
                    ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                    : 'bg-[#030568] hover:bg-[#030568]/80 text-white'
                }`}
              >
                Siguiente
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
