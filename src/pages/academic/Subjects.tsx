import { useState, useEffect, useCallback } from 'react';
import { apiClient } from '../../services/api';
import type { Subject, Module, Program, Period, CreateSubjectRequest } from '../../types';
import { useDebounce } from '../../hooks/useDebounce';

export default function Subjects() {
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [modules, setModules] = useState<Module[]>([]);
  const [programs, setPrograms] = useState<Program[]>([]);
  const [periods, setPeriods] = useState<Period[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const filterDefaults = {
    search: '',
    state: 'active',
    moduleId: '',
    programId: '',
    periodId: '',
  };
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;
  const [totalPages, setTotalPages] = useState(0);
  const [totalItems, setTotalItems] = useState(0);
  const [filters, setFilters] = useState(filterDefaults);
  const handleFilterChange = (key: keyof typeof filterDefaults, value: string) => {
    setFilters((prev) => {
      const newFilters = { ...prev, [key]: value };

      // When changing program, reset period and module filters
      if (key === 'programId') {
        if (value === '') {
          newFilters.periodId = '';
          newFilters.moduleId = '';
        } else {
          newFilters.periodId = '';
          newFilters.moduleId = '';
        }
      }

      // When changing period, reset module filter
      if (key === 'periodId') {
        if (value === '') {
          newFilters.moduleId = '';
        } else {
          newFilters.moduleId = '';
        }
      }

      return newFilters;
    });
    setCurrentPage(1);
  };
  const debouncedSearch = useDebounce(filters.search, 400);
  const [refreshKey, setRefreshKey] = useState(0);
  const triggerRefresh = () => setRefreshKey((prev) => prev + 1);
  const [formData, setFormData] = useState<CreateSubjectRequest>({
    moduleId: '',
    subjectNumber: 1,
    name: '',
  });

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const queryFilters: Record<string, string | number | boolean | undefined> = {};

      if (debouncedSearch && debouncedSearch.trim()) {
        queryFilters.Search = debouncedSearch.trim();
      }

      if (filters.state && filters.state !== '') {
        queryFilters.State = filters.state;
      }

      if (filters.moduleId && filters.moduleId !== '') {
        queryFilters.ModuleId = filters.moduleId;
      }

      const [subjectsResponse, modulesResponse, programsResponse, periodsResponse] = await Promise.all([
        apiClient.getSubjects(currentPage, itemsPerPage, queryFilters),
        apiClient.getModules(),
        apiClient.getPrograms(),
        apiClient.getPeriods(),
      ]);
      setSubjects(subjectsResponse.items || []);
      setModules(modulesResponse.items || []);
      setPrograms(programsResponse.items || []);
      setPeriods(periodsResponse.items || []);

      if (subjectsResponse.totalCount !== undefined) {
        setTotalItems(subjectsResponse.totalCount);
        setTotalPages(Math.ceil(subjectsResponse.totalCount / itemsPerPage));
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
  }, [debouncedSearch, filters.state, filters.moduleId, currentPage, refreshKey]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      // Validate required fields
      if (!formData.moduleId || !formData.name.trim()) {
        alert('Por favor complete todos los campos requeridos: Módulo y Nombre de la Materia');
        return;
      }

      if (editingId) {
        await apiClient.updateSubject(editingId, { id: editingId, ...formData });
      } else {
        await apiClient.createSubject(formData);
      }
      resetForm();
      triggerRefresh();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Error al guardar materia');
    }
  };

  const handleEdit = (subject: Subject) => {
    setFormData({ moduleId: subject.moduleId, subjectNumber: subject.subjectNumber, name: subject.name || '' });

    // Find the corresponding module, period, and program for the subject
    const module = modules.find(m => m.id === subject.moduleId);
    const period = module ? periods.find(p => p.id === module.periodId) : null;
    const program = period ? programs.find(prog => prog.id === period.programId) : null;

    // Set the appropriate filters to match the subject's context
    if (period) {
      setFilters(prev => ({
        ...prev,
        programId: program?.id || '',
        periodId: period.id,
        moduleId: subject.moduleId
      }));
    }

    setEditingId(subject.id);
    setShowForm(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('¿Está seguro de eliminar esta materia?')) return;
    try {
      await apiClient.deleteSubject(id);
      triggerRefresh();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Error al eliminar materia');
    }
  };

  const resetForm = () => {
    setFormData({ moduleId: '', subjectNumber: 1, name: '' });
    setEditingId(null);
    setShowForm(false);
  };

  const getModuleInfo = (moduleId: string) => {
    const module = modules.find(m => m.id === moduleId);
    if (!module) return 'N/A';

    const period = periods.find(p => p.id === module.periodId);
    const program = programs.find(p => p.id === period?.programId);

    return program && period ?
      `Carrera: ${program.name}, Período: ${period.periodNumber}, Módulo: ${module.moduleNumber}` :
      `Módulo ${module.moduleNumber}`;
  };

  const getProgramIdForModule = (moduleId: string) => {
    const module = modules.find(m => m.id === moduleId);
    if (!module) return '';

    const period = periods.find(p => p.id === module.periodId);
    return period ? period.programId : '';
  };

  if (loading && subjects.length === 0) {
    return (
      <div className="min-h-screen bg-white pt-20 px-4">
        <div className="max-w-6xl mx-auto text-center text-gray-600">Cargando materias...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white pt-20 px-4 pb-12">
      {/* Hero Section */}
      <div className="relative mb-12 overflow-hidden rounded-2xl">
        <div
          className="absolute inset-0 bg-cover bg-center"
          style={{
            backgroundImage: `url('https://images.unsplash.com/photo-1456513080510-7bf3a84b82f8?w=1920&q=80')`,
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#030568] via-[#030568]/95 to-[#030568]/80" />

        <div className="relative z-10 max-w-6xl mx-auto px-8 py-16">
          <p className="text-[10px] md:text-xs tracking-widest text-[#facc15] uppercase mb-3">
            Configuración Académica
          </p>
          <h1 className="font-display text-4xl md:text-6xl tracking-wide text-white mb-4">
            GESTIÓN DE MATERIAS
          </h1>
          <p className="text-white/70 text-sm max-w-2xl">
            Administra las materias asociadas a cada módulo del programa
          </p>

          {!showForm && (
            <button
              onClick={() => setShowForm(true)}
              className="mt-6 bg-[#030568] hover:bg-[#030568]/80 text-white font-medium py-3 px-6 rounded-lg transition-colors inline-flex items-center gap-2 cursor-pointer"
            >
              <span>+</span> Nueva Materia
            </button>
          )}
        </div>
      </div>

      <div className="max-w-6xl mx-auto">
        {/* Error */}
        {error && (
          <div className="mb-6 p-4 bg-red-900/20 border border-red-800 text-red-400 rounded-lg">
            <h3 className="font-medium mb-1">Error al cargar datos</h3>
            <p className="text-sm">{error}</p>
            <button
              onClick={fetchData}
              className="mt-3 bg-red-800 hover:bg-red-700 text-gray-900 font-medium py-2 px-4 rounded-lg transition-colors cursor-pointer"
            >
              Reintentar
            </button>
          </div>
        )}

        {/* Filtros */}
        <div className="mb-8">
          <div className="bg-white border border-gray-200 rounded-lg p-6 shadow-sm">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-lg font-medium text-gray-900">Filtros</h2>
              <button
                type="button"
                onClick={() => setFilters({ ...filterDefaults })}
                className="text-sm text-[#030568] hover:text-[#030568]/80 transition-colors cursor-pointer"
              >
                Limpiar filtros
              </button>
            </div>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              <div>
                <label className="block text-gray-600 text-xs tracking-wide uppercase mb-2">Buscar:</label>
                <input
                  type="text"
                  value={filters.search}
                  onChange={(e) => handleFilterChange('search', e.target.value)}
                  placeholder="Nombre o número"
                  className="w-full bg-gray-50 border border-gray-300 rounded-lg py-2.5 px-4 text-gray-900 text-sm placeholder-gray-400 focus:outline-none focus:border-[#030568] transition-colors"
                />
              </div>
              <div>
                <label className="block text-gray-600 text-xs tracking-wide uppercase mb-2">Carrera:</label>
                <select
                  value={filters.programId}
                  onChange={(e) => handleFilterChange('programId', e.target.value)}
                  className="w-full bg-gray-50 border border-gray-300 rounded-lg py-2.5 px-4 text-gray-900 text-sm focus:outline-none focus:border-[#030568] transition-colors"
                >
                  <option value="">Todas</option>
                  {programs
                    .filter((program) => !program.isDeleted)
                    .map((program) => (
                      <option key={program.id} value={program.id}>
                        {program.name}
                      </option>
                    ))}
                </select>
              </div>
              <div>
                <label className="block text-gray-600 text-xs tracking-wide uppercase mb-2">Periodo:</label>
                <select
                  value={filters.periodId}
                  onChange={(e) => handleFilterChange('periodId', e.target.value)}
                  className="w-full bg-gray-50 border border-gray-300 rounded-lg py-2.5 px-4 text-gray-900 text-sm focus:outline-none focus:border-[#030568] transition-colors"
                  disabled={!filters.programId}
                >
                  <option value="">Todos</option>
                  {periods
                    .filter((period) => !period.isDeleted && (!filters.programId || period.programId === filters.programId))
                    .map((period) => (
                      <option key={period.id} value={period.id}>
                        Periodo {period.periodNumber}
                      </option>
                    ))}
                </select>
              </div>
              <div>
                <label className="block text-gray-600 text-xs tracking-wide uppercase mb-2">Módulo:</label>
                <select
                  value={filters.moduleId}
                  onChange={(e) => handleFilterChange('moduleId', e.target.value)}
                  className="w-full bg-gray-50 border border-gray-300 rounded-lg py-2.5 px-4 text-gray-900 text-sm focus:outline-none focus:border-[#030568] transition-colors"
                  disabled={!filters.periodId}
                >
                  <option value="">Todos</option>
                  {modules
                    .filter((module) => !module.isDeleted && (!filters.periodId || module.periodId === filters.periodId))
                    .map((module) => (
                      <option key={module.id} value={module.id}>
                        Módulo {module.moduleNumber}
                      </option>
                    ))}
                </select>
              </div>
              <div>
                <label className="block text-gray-600 text-xs tracking-wide uppercase mb-2">Estado:</label>
                <select
                  value={filters.state}
                  onChange={(e) => handleFilterChange('state', e.target.value)}
                  className="w-full bg-gray-50 border border-gray-300 rounded-lg py-2.5 px-4 text-gray-900 text-sm focus:outline-none focus:border-[#030568] transition-colors"
                >
                  <option value="active">Activos</option>
                  <option value="deleted">Eliminados</option>
                  <option value="all">Todos</option>
                </select>
              </div>
            </div>
          </div>
        </div>

        {loading && (
          <div className="mb-4 text-sm text-gray-500">Actualizando materias...</div>
        )}

        {/* Formulario */}
        {showForm && (
          <div className="bg-white border border-gray-200 rounded-lg p-6 shadow-sm mb-8">
            <h2 className="text-xl font-medium text-gray-900 mb-6">
              {editingId ? 'Editar Materia' : 'Nueva Materia'}
            </h2>
            <div className="space-y-4">
              <div>
                <label className="block text-gray-600 text-xs tracking-wide uppercase mb-2">Carrera:</label>
                <select
                  value={getProgramIdForModule(formData.moduleId)}
                  onChange={(e) => {
                    // When changing program, reset period and module in form
                    setFormData(prev => ({
                      ...prev,
                      moduleId: '' // Reset module
                    }));
                    // Update filters to match the selected program
                    handleFilterChange('programId', e.target.value);
                  }}
                  className="w-full bg-gray-50 border border-gray-300 rounded-lg py-2.5 px-4 text-gray-900 text-sm focus:outline-none focus:border-[#030568] transition-colors"
                  disabled={editingId ? true : false} // Disable when editing to maintain consistency
                >
                  <option value="">Seleccione una carrera</option>
                  {programs.filter((p) => !p.isDeleted).map((p) => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-gray-600 text-xs tracking-wide uppercase mb-2">Periodo:</label>
                <select
                  value={formData.moduleId ? modules.find(m => m.id === formData.moduleId)?.periodId || '' : filters.periodId || ''}
                  onChange={(e) => {
                    // When changing period, reset module in form
                    setFormData(prev => ({
                      ...prev,
                      moduleId: '' // Reset module
                    }));
                    // Update filters to match the selected period
                    handleFilterChange('periodId', e.target.value);
                  }}
                  className="w-full bg-gray-50 border border-gray-300 rounded-lg py-2.5 px-4 text-gray-900 text-sm focus:outline-none focus:border-[#030568] transition-colors"
                  disabled={editingId || !filters.programId ? true : false} // Disable when editing or no program selected
                >
                  <option value="">Seleccione un periodo</option>
                  {periods
                    .filter((p) => !p.isDeleted && p.programId === filters.programId)
                    .map((p) => (
                      <option key={p.id} value={p.id}>Periodo {p.periodNumber}</option>
                    ))}
                </select>
              </div>
              <div>
                <label className="block text-gray-600 text-xs tracking-wide uppercase mb-2">Módulo:</label>
                <select
                  value={formData.moduleId}
                  onChange={(e) => setFormData({ ...formData, moduleId: e.target.value })}
                  required
                  className="w-full bg-gray-50 border border-gray-300 rounded-lg py-2.5 px-4 text-gray-900 text-sm focus:outline-none focus:border-[#030568] transition-colors"
                  disabled={editingId || !filters.periodId ? true : false} // Disable when editing or no period selected
                >
                  <option value="">Seleccione un módulo</option>
                  {modules
                    .filter((m) => !m.isDeleted && m.periodId === filters.periodId)
                    .map((m) => (
                      <option key={m.id} value={m.id}>Módulo {m.moduleNumber}</option>
                    ))}
                  {filters.periodId &&
                    modules.filter(m => !m.isDeleted && m.periodId === filters.periodId).length === 0 &&
                    modules.length > 0 && (
                    <option value="" disabled>
                      No hay módulos disponibles para este período
                    </option>
                  )}
                </select>
              </div>
              <div>
                <label className="block text-gray-600 text-xs tracking-wide uppercase mb-2">Nombre de la Materia:</label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  required
                  className="w-full bg-gray-50 border border-gray-300 rounded-lg py-2.5 px-4 text-gray-900 text-sm placeholder-gray-400 focus:outline-none focus:border-[#030568] transition-colors"
                />
              </div>
              <div>
                <label className="block text-gray-600 text-xs tracking-wide uppercase mb-2">Número de Materia:</label>
                <input
                  type="number"
                  min="1"
                  max="50"
                  value={formData.subjectNumber}
                  onChange={(e) => setFormData({ ...formData, subjectNumber: parseInt(e.target.value) || 1 })}
                  required
                  className="w-full bg-gray-50 border border-gray-300 rounded-lg py-2.5 px-4 text-gray-900 text-sm placeholder-gray-400 focus:outline-none focus:border-[#030568] transition-colors"
                />
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  onClick={(e) => {
                    e.preventDefault();
                    handleSubmit(e);
                  }}
                  className="bg-[#030568] hover:bg-[#030568]/80 text-white font-medium py-2.5 px-6 rounded-lg transition-colors cursor-pointer"
                >
                  {editingId ? 'Actualizar' : 'Crear'} Materia
                </button>
                <button
                  onClick={resetForm}
                  className="bg-gray-700 hover:bg-gray-600 text-gray-900 font-medium py-2.5 px-6 rounded-lg transition-colors cursor-pointer"
                >
                  Cancelar
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Tabla */}
        <div className="bg-white border border-gray-200 rounded-lg overflow-hidden shadow-sm">
          <table className="min-w-full">
            <thead>
              <tr className="border-b border-gray-200">
                <th className="px-6 py-4 text-left text-xs font-medium text-gray-600 uppercase tracking-wider">Carrera / Período / Módulo</th>
                <th className="px-6 py-4 text-left text-xs font-medium text-gray-600 uppercase tracking-wider">Nombre</th>
                <th className="px-6 py-4 text-left text-xs font-medium text-gray-600 uppercase tracking-wider">Número</th>
                <th className="px-6 py-4 text-left text-xs font-medium text-gray-600 uppercase tracking-wider">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {loading && subjects.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-6 py-8 text-center text-sm text-gray-500">
                    Cargando materias...
                  </td>
                </tr>
              ) : subjects.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-6 py-8 text-center text-sm text-gray-500">
                    No hay materias registradas
                  </td>
                </tr>
              ) : (
                subjects.map((subject) => (
                  <tr key={subject.id} className="border-b border-gray-200 hover:bg-gray-100 transition-colors">
                    <td className="px-6 py-4 text-sm text-gray-900">{getModuleInfo(subject.moduleId)}</td>
                    <td className="px-6 py-4 text-sm text-gray-900">{subject.name || 'Sin nombre'}</td>
                    <td className="px-6 py-4 text-sm text-gray-900">{subject.subjectNumber}</td>
                    <td className="px-6 py-4 text-sm">
                      <div className="flex gap-3">
                        <button
                          onClick={() => handleEdit(subject)}
                          className="text-blue-500 hover:text-blue-400 transition-colors inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                            <path d="M13.586 3.586a2 2 0 112.828 2.828l-.793.793-2.828-2.828.793-.793zM11.379 5.793L3 14.172V17h2.828l8.38-8.379-2.83-2.828z" />
                          </svg>
                          Editar
                        </button>
                        <button
                          onClick={() => handleDelete(subject.id)}
                          className="text-red-500 hover:text-red-400 transition-colors inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd" />
                          </svg>
                          Eliminar
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Paginación */}
        <div className="mt-6 flex items-center justify-between">
          <div className="text-sm text-gray-600">
            Mostrando <span className="font-medium text-gray-900">{(currentPage - 1) * itemsPerPage + 1}</span> a <span className="font-medium text-gray-900">{Math.min(currentPage * itemsPerPage, totalItems)}</span> de{' '}
            <span className="font-medium text-gray-900">{totalItems}</span> resultados
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
              disabled={currentPage === 1}
              className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                currentPage === 1
                  ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                  : 'bg-[#030568] hover:bg-[#030568]/80 text-white'
              }`}
            >
              Anterior
            </button>

            <span className="px-4 py-2 text-gray-600">
              Página <span className="text-gray-900 font-medium">{currentPage}</span> de <span className="text-gray-900 font-medium">{totalPages}</span>
            </span>

            <button
              onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
              disabled={currentPage === totalPages || totalPages === 0}
              className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                currentPage === totalPages || totalPages === 0
                  ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                  : 'bg-[#030568] hover:bg-[#030568]/80 text-white'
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
