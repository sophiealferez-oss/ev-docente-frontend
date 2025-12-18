import { useState, useEffect, useCallback } from 'react';
import { apiClient } from '../../services/api';
import type { ProfessorSubject, Professor, Subject, CreateProfessorSubjectRequest, ModuleSubject, Module } from '../../types';

export default function ProfessorSubjects() {
  const [professorSubjects, setProfessorSubjects] = useState<ProfessorSubject[]>([]);
  const [professors, setProfessors] = useState<Professor[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [moduleSubjects, setModuleSubjects] = useState<ModuleSubject[]>([]);
  const [modules, setModules] = useState<Module[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState<CreateProfessorSubjectRequest>({
    professorId: '',
    moduleSubjectId: '',
  });
  const filterDefaults = {
    professorId: '',
    moduleSubjectId: '',
    state: 'active',
    search: '',
  };
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;
  const [totalPages, setTotalPages] = useState(0);
  const [totalItems, setTotalItems] = useState(0);
  const [filters, setFilters] = useState(filterDefaults);
  const handleFilterChange = (key: keyof typeof filterDefaults, value: string) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
    setCurrentPage(1);
  };
  const [refreshKey, setRefreshKey] = useState(0);
  const triggerRefresh = () => setRefreshKey((prev) => prev + 1);

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      let queryFilters: Record<string, string | number | boolean | undefined> = {
        ProfessorId: filters.professorId || undefined,
        ModuleSubjectId: filters.moduleSubjectId || undefined,
        State: filters.state || 'active',
      };

      const [profSubjectsRes, professorsRes, subjectsRes, moduleSubjectsRes, modulesRes] = await Promise.all([
        apiClient.getProfessorSubjects(1, 1000, queryFilters),
        apiClient.getProfessors(1, 1000, { state: 'all' }),
        apiClient.getSubjects(1, 1000, { state: 'all' }),
        apiClient.getModuleSubjects(1, 1000, { state: 'all' }),
        apiClient.getModules(1, 1000, { state: 'all' }),
      ]);

      let filteredProfessorSubjects = profSubjectsRes.items || [];
      if (filters.search?.trim()) {
        const searchTerm = filters.search.trim().toLowerCase();
        filteredProfessorSubjects = (profSubjectsRes.items || []).filter(ps => {
          const professor = professorsRes.items.find(p => p.id === ps.professorId);
          const professorName = professor?.fullName?.toLowerCase() || professor?.document?.toLowerCase() || '';

          const moduleSubject = moduleSubjectsRes.items.find(ms => ms.id === ps.moduleSubjectId);
          const subject = subjectsRes.items.find(s => s.id === moduleSubject?.subjectId);
          const subjectName = subject?.name?.toLowerCase() || `módulo-materia ${moduleSubject?.subjectNumber}`.toLowerCase();

          return professorName.includes(searchTerm) ||
                 subjectName.includes(searchTerm);
        });
      }

      const startIndex = (currentPage - 1) * itemsPerPage;
      const paginatedProfessorSubjects = filteredProfessorSubjects.slice(startIndex, startIndex + itemsPerPage);

      setProfessorSubjects(paginatedProfessorSubjects);
      setProfessors(professorsRes.items || []);
      setSubjects(subjectsRes.items || []);
      setModuleSubjects(moduleSubjectsRes.items || []);
      setModules(modulesRes.items || []);

      setTotalItems(filteredProfessorSubjects.length);
      setTotalPages(Math.ceil(filteredProfessorSubjects.length / itemsPerPage));
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Error al cargar datos';
      console.error('Error loading data:', err);
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  }, [filters.professorId, filters.moduleSubjectId, filters.state, filters.search, currentPage, refreshKey]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiClient.createProfessorSubject({
        professorId: formData.professorId,
        moduleSubjectId: formData.moduleSubjectId,
      });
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
    setFormData({ professorId: '', moduleSubjectId: '' });
    setShowForm(false);
  };

  const getProfessorName = (id: string) => {
    if (!id) return 'ID no válido';
    const professor = professors.find(p => p.id === id);
    if (professor) {
      if (professor.isDeleted) {
        return `${professor.fullName || professor.document || 'Sin nombre'} (Eliminado)`;
      } else {
        return professor.fullName || professor.document || 'Sin nombre';
      }
    } else {
      return 'Profesor no encontrado';
    }
  };

  const getSubjectName = (moduleSubjectId: string) => {
    if (!moduleSubjectId) return 'No asignada';

    const moduleSubject = moduleSubjects.find(ms => ms.id === moduleSubjectId);

    if (moduleSubject && moduleSubject.subjectId) {
      const subject = subjects.find(s => s.id === moduleSubject.subjectId);
      if (subject) {
        if (subject.isDeleted) {
          return `${subject.name || `Materia ${subject.subjectNumber}`} (Eliminado)`;
        } else {
          return subject.name || `Materia ${subject.subjectNumber}`;
        }
      } else {
        return 'Materia no encontrada';
      }
    } else {
      return 'No asignada';
    }
  };

  if (loading && professorSubjects.length === 0) {
    return (
      <div className="min-h-screen bg-[#0a0a0a] pt-20 px-4">
        <div className="max-w-6xl mx-auto text-center text-gray-400">Cargando asignaciones...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0a0a0a] pt-20 px-4 pb-12">
      {/* Hero Section */}
      <div className="relative mb-12 overflow-hidden rounded-2xl">
        <div
          className="absolute inset-0 bg-cover bg-center"
          style={{
            backgroundImage: `url('https://images.unsplash.com/photo-1524178232363-1fb2b075b655?w=1920&q=80')`,
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#0a0a0a] via-[#0a0a0a]/95 to-[#0a0a0a]/80" />

        <div className="relative z-10 max-w-6xl mx-auto px-8 py-16">
          <p className="text-[10px] md:text-xs tracking-widest text-[#ff5722] uppercase mb-3">
            Gestión Docente
          </p>
          <h1 className="font-display text-4xl md:text-6xl tracking-wide text-white mb-4">
            ASIGNACIÓN DE MATERIAS
          </h1>
          <p className="text-gray-400 text-sm max-w-2xl">
            Asigna materias a los profesores del programa
          </p>

          {!showForm && (
            <button
              onClick={() => setShowForm(true)}
              className="mt-6 bg-[#ff5722] hover:bg-[#ff5722]/80 text-white font-medium py-3 px-6 rounded-lg transition-colors inline-flex items-center gap-2 cursor-pointer"
            >
              <span>+</span> Nueva Asignación
            </button>
          )}
        </div>
      </div>

      <div className="max-w-6xl mx-auto">
        {/* Filtros */}
        <div className="mb-8">
          <div className="bg-[#111111] border border-gray-800 rounded-lg p-6">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xs tracking-widest uppercase text-gray-400">Filtros</h2>
              <button
                type="button"
                onClick={() => setFilters({ ...filterDefaults })}
                className="text-xs text-[#ff5722] hover:text-[#ff5722]/80 transition-colors cursor-pointer"
              >
                × Limpiar filtros
              </button>
            </div>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
              <div>
                <label className="block text-gray-400 text-xs tracking-wide uppercase mb-2">Profesor:</label>
                <select
                  value={filters.professorId}
                  onChange={(e) => handleFilterChange('professorId', e.target.value)}
                  className="w-full bg-[#0a0a0a] border border-gray-800 rounded-lg py-2.5 px-4 text-white text-sm focus:outline-none focus:border-[#ff5722] transition-colors"
                >
                  <option value="">Todos</option>
                  {professors
                    .filter((professor) => !professor.isDeleted)
                    .map((professor) => (
                      <option key={professor.id} value={professor.id}>
                        {professor.fullName || professor.document || 'Sin nombre'}
                      </option>
                    ))}
                </select>
              </div>

              <div>
                <label className="block text-gray-400 text-xs tracking-wide uppercase mb-2">Módulo-Materia:</label>
                <select
                  value={filters.moduleSubjectId}
                  onChange={(e) => handleFilterChange('moduleSubjectId', e.target.value)}
                  className="w-full bg-[#0a0a0a] border border-gray-800 rounded-lg py-2.5 px-4 text-white text-sm focus:outline-none focus:border-[#ff5722] transition-colors"
                >
                  <option value="">Todas</option>
                  {moduleSubjects
                    .filter((moduleSubject) => {
                      const subject = subjects.find(s => s.id === moduleSubject.subjectId);
                      return subject && !subject.isDeleted && !moduleSubject.isDeleted;
                    })
                    .map((moduleSubject) => {
                      const subject = subjects.find(s => s.id === moduleSubject.subjectId);
                      return (
                        <option key={moduleSubject.id} value={moduleSubject.id}>
                          {subject?.name || `Módulo-Materia ${moduleSubject.subjectNumber}`}
                        </option>
                      );
                    })}
                </select>
              </div>

              <div>
                <label className="block text-gray-400 text-xs tracking-wide uppercase mb-2">Buscar:</label>
                <input
                  type="text"
                  value={filters.search}
                  onChange={(e) => handleFilterChange('search', e.target.value)}
                  placeholder="Buscar..."
                  className="w-full bg-[#0a0a0a] border border-gray-800 rounded-lg py-2.5 px-4 text-white text-sm placeholder-gray-600 focus:outline-none focus:border-[#ff5722] transition-colors"
                />
              </div>

              <div>
                <label className="block text-gray-400 text-xs tracking-wide uppercase mb-2">Estado:</label>
                <select
                  value={filters.state}
                  onChange={(e) => handleFilterChange('state', e.target.value)}
                  className="w-full bg-[#0a0a0a] border border-gray-800 rounded-lg py-2.5 px-4 text-white text-sm focus:outline-none focus:border-[#ff5722] transition-colors"
                >
                  <option value="active">Activas</option>
                  <option value="deleted">Eliminadas</option>
                  <option value="all">Todas</option>
                </select>
              </div>
            </div>
          </div>
        </div>

        {/* Error */}
        {error && (
          <div className="mb-6 p-4 bg-red-900/20 border border-red-800 text-red-400 rounded-lg">
            {error}
          </div>
        )}

        {/* Formulario */}
        {showForm && (
          <div className="bg-[#111111] border border-gray-800 rounded-lg p-6 mb-8">
            <h2 className="text-xl font-medium text-white mb-6">
              Nueva Asignación
            </h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-gray-400 text-xs tracking-wide uppercase mb-2">Profesor:</label>
                  <select
                    value={formData.professorId}
                    onChange={(e) => setFormData({ ...formData, professorId: e.target.value })}
                    required
                    className="w-full bg-[#0a0a0a] border border-gray-800 rounded-lg py-2.5 px-4 text-white text-sm focus:outline-none focus:border-[#ff5722] transition-colors"
                  >
                    <option value="">Seleccione un profesor</option>
                    {professors.filter((p) => !p.isDeleted).map((p) => (
                      <option key={p.id} value={p.id}>{p.fullName || 'Sin nombre'}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-gray-400 text-xs tracking-wide uppercase mb-2">Módulo-Materia:</label>
                  <select
                    value={formData.moduleSubjectId}
                    onChange={(e) => setFormData({ ...formData, moduleSubjectId: e.target.value })}
                    required
                    className="w-full bg-[#0a0a0a] border border-gray-800 rounded-lg py-2.5 px-4 text-white text-sm focus:outline-none focus:border-[#ff5722] transition-colors"
                  >
                    <option value="">Seleccione una materia módulo</option>
                    {moduleSubjects
                      .filter(ms => !ms.isDeleted)
                      .map((moduleSubject) => {
                        const subject = subjects.find(s => s.id === moduleSubject.subjectId);
                        return (
                          <option key={moduleSubject.id} value={moduleSubject.id}>
                            {subject?.name || `Materia ${moduleSubject.subjectNumber}`} - Módulo {modules.find(m => m.id === moduleSubject.moduleId)?.moduleNumber || 'N/A'}, Materia #{moduleSubject.subjectNumber}
                          </option>
                        );
                      })}
                  </select>
                </div>
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="submit"
                  className="bg-[#ff5722] hover:bg-[#ff5722]/80 text-white font-medium py-2.5 px-6 rounded-lg transition-colors cursor-pointer"
                >
                  Crear Asignación
                </button>
                <button
                  type="button"
                  onClick={resetForm}
                  className="bg-gray-700 hover:bg-gray-600 text-white font-medium py-2.5 px-6 rounded-lg transition-colors cursor-pointer"
                >
                  Cancelar
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Tabla */}
        <div className="bg-[#111111] border border-gray-800 rounded-lg overflow-hidden">
          <table className="min-w-full">
            <thead>
              <tr className="border-b border-gray-800">
                <th className="px-6 py-4 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">Profesor</th>
                <th className="px-6 py-4 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">Materia</th>
                <th className="px-6 py-4 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={3} className="px-6 py-8 text-center text-sm text-gray-500">
                    Cargando asignaciones...
                  </td>
                </tr>
              ) : professorSubjects.length === 0 ? (
                <tr>
                  <td colSpan={3} className="px-6 py-8 text-center text-sm text-gray-500">
                    No hay asignaciones registradas
                  </td>
                </tr>
              ) : (
                professorSubjects.map((ps) => (
                  <tr key={ps.id} className="border-b border-gray-800 hover:bg-[#1a1a1a] transition-colors">
                    <td className="px-6 py-4 text-sm text-white">{getProfessorName(ps.professorId)}</td>
                    <td className="px-6 py-4 text-sm text-gray-400">{getSubjectName(ps.moduleSubjectId)}</td>
                    <td className="px-6 py-4 text-sm">
                      <button
                        onClick={() => handleDelete(ps.id)}
                        className="text-red-500 hover:text-red-400 transition-colors inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd" />
                        </svg>
                        Eliminar
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Paginación */}
        <div className="mt-6 flex items-center justify-between bg-[#111111] border border-gray-800 rounded-lg p-4">
          <div className="text-sm text-gray-400">
            Mostrando <span className="font-medium text-white">{(currentPage - 1) * itemsPerPage + 1}</span> a <span className="font-medium text-white">{Math.min(currentPage * itemsPerPage, totalItems)}</span> de{' '}
            <span className="font-medium text-white">{totalItems}</span> resultados
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
              disabled={currentPage === 1}
              className={`px-4 py-2 rounded-lg font-medium transition-colors cursor-pointer ${
                currentPage === 1
                  ? 'bg-gray-800 text-gray-600 cursor-not-allowed'
                  : 'bg-[#ff5722] hover:bg-[#ff5722]/80 text-white'
              }`}
            >
              Anterior
            </button>

            <span className="px-4 py-2 text-sm text-gray-400">
              Página <span className="text-white font-medium">{currentPage}</span> de <span className="text-white font-medium">{totalPages}</span>
            </span>

            <button
              onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
              disabled={currentPage === totalPages || totalPages === 0}
              className={`px-4 py-2 rounded-lg font-medium transition-colors cursor-pointer ${
                currentPage === totalPages || totalPages === 0
                  ? 'bg-gray-800 text-gray-600 cursor-not-allowed'
                  : 'bg-[#ff5722] hover:bg-[#ff5722]/80 text-white'
              }`}
            >
              Siguiente
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
