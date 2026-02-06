import { useState, useEffect, useCallback } from 'react';
import { apiClient } from '../../services/api';
import type { ModuleSubject, Module, Subject, Period, CreateModuleSubjectRequest, UpdateModuleSubjectRequest } from '../../types';
import { useDebounce } from '../../hooks/useDebounce';

interface FormData {
  periodId: string;
  moduleId: string;
  subjectId: string;
  subjectNumber: number;
}

export default function ModuleSubjects() {
  const [moduleSubjects, setModuleSubjects] = useState<ModuleSubject[]>([]);
  const [modules, setModules] = useState<Module[]>([]);
  const [periods, setPeriods] = useState<Period[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const filterDefaults = {
    search: '',
    state: 'active',
    moduleId: '',
    subjectId: '',
    periodId: '',
  };
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 13; // Número similar a otras páginas
  const [totalPages, setTotalPages] = useState(0);
  const [totalItems, setTotalItems] = useState(0);
  const [filters, setFilters] = useState(filterDefaults);
  const handleFilterChange = (key: keyof typeof filterDefaults, value: string) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
    setCurrentPage(1); // Reiniciar a la primera página al cambiar filtros
  };
  const debouncedSearch = useDebounce(filters.search, 400);
  const [refreshKey, setRefreshKey] = useState(0);
  const triggerRefresh = () => setRefreshKey((prev) => prev + 1);
  const [formData, setFormData] = useState<FormData>({
    periodId: '',
    moduleId: '',
    subjectId: '',
    subjectNumber: 1,
  });

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      // Obtener las relaciones de materias por módulo con paginación
      const moduleSubjectsResponse = await apiClient.getModuleSubjects(currentPage, itemsPerPage, {
        search: debouncedSearch,
        state: filters.state,
        moduleId: filters.moduleId,
        subjectId: filters.subjectId,
      });

      // Obtener otros datos sin paginación (usualmente son pocos elementos)
      const [periodsResponse, modulesResponse, subjectsResponse] = await Promise.all([
        apiClient.getPeriods(1, 100),
        apiClient.getModules(1, 100),
        apiClient.getSubjects(1, 100),
      ]);

      setModuleSubjects(moduleSubjectsResponse.items);
      setPeriods(periodsResponse.items.filter(p => !p.isDeleted));
      setModules(modulesResponse.items.filter(m => !m.isDeleted));
      setSubjects(subjectsResponse.items.filter(s => !s.isDeleted));

      // Actualizar información de paginación
      if (moduleSubjectsResponse.totalCount !== undefined) {
        setTotalItems(moduleSubjectsResponse.totalCount);
        setTotalPages(Math.ceil(moduleSubjectsResponse.totalCount / itemsPerPage));
      } else {
        setTotalItems(0);
        setTotalPages(0);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al cargar los datos');
      console.error('Error loading data:', err);
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, filters.state, filters.moduleId, filters.subjectId, currentPage, refreshKey]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const resetForm = () => {
    setFormData({
      periodId: '',
      moduleId: '',
      subjectId: '',
      subjectNumber: 1,
    });
    setEditingId(null);
    setShowForm(false);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;

    if (name === 'periodId') {
      setFormData(prev => ({
        ...prev,
        periodId: value,
        moduleId: '',
      }));
    } else {
      setFormData(prev => ({
        ...prev,
        [name]: name === 'subjectNumber' ? parseInt(value, 10) : value
      }));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.moduleId) {
      setError('Debe seleccionar un módulo');
      return;
    }

    try {
      if (editingId) {
        const updateData: UpdateModuleSubjectRequest = {
          id: editingId,
          moduleId: formData.moduleId,
          subjectId: formData.subjectId,
          subjectNumber: formData.subjectNumber,
        };
        await apiClient.updateModuleSubject(updateData);
      } else {
        const createData: CreateModuleSubjectRequest = {
          moduleId: formData.moduleId,
          subjectId: formData.subjectId,
          subjectNumber: formData.subjectNumber,
        };
        await apiClient.createModuleSubject(createData);
      }

      resetForm();
      triggerRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al guardar');
      console.error('Error saving module subject:', err);
    }
  };

  const handleEdit = (moduleSubject: ModuleSubject) => {
    const module = modules.find(m => m.id === moduleSubject.moduleId);
    setFormData({
      periodId: module ? module.periodId : '',
      moduleId: moduleSubject.moduleId,
      subjectId: moduleSubject.subjectId,
      subjectNumber: moduleSubject.subjectNumber,
    });
    setEditingId(moduleSubject.id);
    setShowForm(true);
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('¿Está seguro de que desea eliminar esta relación de materia por módulo?')) {
      return;
    }

    try {
      await apiClient.deleteModuleSubject(id);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al eliminar');
      console.error('Error deleting module subject:', err);
    }
  };

  const filteredModuleSubjects = moduleSubjects.filter(ms => {
    const module = modules.find(m => m.id === ms.moduleId);

    const matchesSearch = filters.search === '' ||
      ms.id.toLowerCase().includes(filters.search.toLowerCase()) ||
      (modules.find(m => m.id === ms.moduleId)?.moduleNumber.toString() || '').includes(filters.search) ||
      (subjects.find(s => s.id === ms.subjectId)?.name?.toLowerCase() || '').includes(filters.search.toLowerCase());

    const matchesState = filters.state === 'all' ||
      (filters.state === 'active' && !ms.isDeleted) ||
      (filters.state === 'deleted' && ms.isDeleted);

    const matchesModule = filters.moduleId === '' || ms.moduleId === filters.moduleId;
    const matchesSubject = filters.subjectId === '' || ms.subjectId === filters.subjectId;
    const matchesPeriod = filters.periodId === '' || (module && module.periodId === filters.periodId);

    return matchesSearch && matchesState && matchesModule && matchesSubject && matchesPeriod;
  });

  useEffect(() => {
    if (editingId) {
      const moduleSubject = moduleSubjects.find(ms => ms.id === editingId);
      if (moduleSubject) {
        const module = modules.find(m => m.id === moduleSubject.moduleId);
        setFormData(prev => ({
          ...prev,
          periodId: module ? module.periodId : '',
          moduleId: moduleSubject.moduleId,
          subjectId: moduleSubject.subjectId,
          subjectNumber: moduleSubject.subjectNumber,
        }));
      }
    }
  }, [editingId, moduleSubjects]);

  if (loading && moduleSubjects.length === 0) {
    return (
      <div className="min-h-screen bg-white pt-20 px-4">
        <div className="max-w-6xl mx-auto text-center text-gray-600">Cargando relaciones...</div>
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
            backgroundImage: `url('https://images.unsplash.com/photo-1509062522246-3755977927d7?w=1920&q=80')`,
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#030568] via-[#030568]/95 to-[#030568]/80" />

        <div className="relative z-10 max-w-6xl mx-auto px-8 py-16">
          <p className="text-[10px] md:text-xs tracking-widest text-[#facc15] uppercase mb-3">
            Módulo Académico
          </p>
          <h1 className="font-display text-4xl md:text-6xl tracking-wide text-white mb-4">
            MATERIAS POR MÓDULO
          </h1>
          <p className="text-white/70 text-sm max-w-2xl">
            Gestiona las relaciones entre módulos y asignaturas
          </p>

          {!showForm && (
            <button
              onClick={() => setShowForm(true)}
              className="mt-6 bg-[#030568] hover:bg-[#030568]/80 text-white font-medium py-3 px-6 rounded-lg transition-colors inline-flex items-center gap-2"
            >
              <span>+</span> Agregar Nueva Relación
            </button>
          )}
        </div>
      </div>

      <div className="max-w-6xl mx-auto">
        {/* Filtros */}
        <div className="mb-8">
          <div className="bg-white border border-gray-200 rounded-lg p-6 shadow-sm">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xs tracking-widest uppercase text-gray-600">Filtros</h2>
              <button
                type="button"
                onClick={() => setFilters({ ...filterDefaults })}
                className="text-xs text-[#030568] hover:text-[#030568]/80 transition-colors"
              >
                × Limpiar filtros
              </button>
            </div>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-5">
              <div>
                <label className="block text-gray-600 text-xs tracking-wide uppercase mb-2">Buscar:</label>
                <input
                  type="text"
                  value={filters.search}
                  onChange={(e) => handleFilterChange('search', e.target.value)}
                  placeholder="Buscar..."
                  className="w-full bg-gray-50 border border-gray-300 rounded-lg py-2.5 px-4 text-gray-900 text-sm placeholder-gray-400 focus:outline-none focus:border-[#030568] transition-colors"
                />
              </div>

              <div>
                <label className="block text-gray-600 text-xs tracking-wide uppercase mb-2">Estado:</label>
                <select
                  value={filters.state}
                  onChange={(e) => handleFilterChange('state', e.target.value)}
                  className="w-full bg-gray-50 border border-gray-300 rounded-lg py-2.5 px-4 text-gray-900 text-sm focus:outline-none focus:border-[#030568] transition-colors"
                >
                  <option value="active">Activo</option>
                  <option value="deleted">Eliminado</option>
                  <option value="all">Todos</option>
                </select>
              </div>

              <div>
                <label className="block text-gray-600 text-xs tracking-wide uppercase mb-2">Periodo:</label>
                <select
                  value={filters.periodId}
                  onChange={(e) => handleFilterChange('periodId', e.target.value)}
                  className="w-full bg-gray-50 border border-gray-300 rounded-lg py-2.5 px-4 text-gray-900 text-sm focus:outline-none focus:border-[#030568] transition-colors"
                >
                  <option value="">Todos</option>
                  {periods.map(period => (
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
                >
                  <option value="">Todos</option>
                  {modules
                    .filter(module => filters.periodId ? module.periodId === filters.periodId : true)
                    .map(module => (
                    <option key={module.id} value={module.id}>
                      Módulo {module.moduleNumber}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-gray-600 text-xs tracking-wide uppercase mb-2">Asignatura:</label>
                <select
                  value={filters.subjectId}
                  onChange={(e) => handleFilterChange('subjectId', e.target.value)}
                  className="w-full bg-gray-50 border border-gray-300 rounded-lg py-2.5 px-4 text-gray-900 text-sm focus:outline-none focus:border-[#030568] transition-colors"
                >
                  <option value="">Todos</option>
                  {subjects.map(subject => (
                    <option key={subject.id} value={subject.id}>
                      {subject.name || `Asignatura ${subject.subjectNumber}`}
                    </option>
                  ))}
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
          <div className="bg-white border border-gray-200 rounded-lg p-6 shadow-sm mb-8">
            <h2 className="text-xl font-medium text-gray-900 mb-6">
              {editingId ? 'Editar relación de materia por módulo' : 'Nueva relación de materia por módulo'}
            </h2>
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div>
                  <label className="block text-gray-600 text-xs tracking-wide uppercase mb-2">Periodo:</label>
                  <select
                    name="periodId"
                    value={formData.periodId}
                    onChange={handleInputChange}
                    className="w-full bg-gray-50 border border-gray-300 rounded-lg py-2.5 px-4 text-gray-900 text-sm focus:outline-none focus:border-[#030568] transition-colors"
                  >
                    <option value="">Seleccione un periodo</option>
                    {periods.map(period => (
                      <option key={period.id} value={period.id}>
                        Periodo {period.periodNumber}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-gray-600 text-xs tracking-wide uppercase mb-2">Módulo:</label>
                  <select
                    name="moduleId"
                    value={formData.moduleId}
                    onChange={handleInputChange}
                    required
                    className="w-full bg-gray-50 border border-gray-300 rounded-lg py-2.5 px-4 text-gray-900 text-sm focus:outline-none focus:border-[#030568] transition-colors"
                  >
                    <option value="">Seleccione un módulo</option>
                    {modules
                      .filter(module => formData.periodId ? module.periodId === formData.periodId : true)
                      .map(module => (
                      <option key={module.id} value={module.id}>
                        Módulo {module.moduleNumber}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-gray-600 text-xs tracking-wide uppercase mb-2">Asignatura:</label>
                  <select
                    name="subjectId"
                    value={formData.subjectId}
                    onChange={handleInputChange}
                    required
                    className="w-full bg-gray-50 border border-gray-300 rounded-lg py-2.5 px-4 text-gray-900 text-sm focus:outline-none focus:border-[#030568] transition-colors"
                  >
                    <option value="">Seleccione una asignatura</option>
                    {subjects.map(subject => (
                      <option key={subject.id} value={subject.id}>
                        {subject.name || `Asignatura ${subject.subjectNumber}`}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-gray-600 text-xs tracking-wide uppercase mb-2">Número de Asignatura:</label>
                  <input
                    type="number"
                    name="subjectNumber"
                    value={formData.subjectNumber}
                    onChange={handleInputChange}
                    min="1"
                    className="w-full bg-gray-50 border border-gray-300 rounded-lg py-2.5 px-4 text-gray-900 text-sm focus:outline-none focus:border-[#030568] transition-colors"
                  />
                </div>
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  onClick={handleSubmit}
                  className="bg-[#030568] hover:bg-[#030568]/80 text-white font-medium py-2.5 px-6 rounded-lg transition-colors"
                >
                  {editingId ? 'Actualizar' : 'Guardar'}
                </button>
                <button
                  type="button"
                  onClick={resetForm}
                  className="bg-gray-700 hover:bg-gray-600 text-gray-900 font-medium py-2.5 px-6 rounded-lg transition-colors"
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
                <th className="px-6 py-4 text-left text-xs font-medium text-gray-600 uppercase tracking-wider">ID</th>
                <th className="px-6 py-4 text-left text-xs font-medium text-gray-600 uppercase tracking-wider">Módulo</th>
                <th className="px-6 py-4 text-left text-xs font-medium text-gray-600 uppercase tracking-wider">Asignatura</th>
                <th className="px-6 py-4 text-left text-xs font-medium text-gray-600 uppercase tracking-wider">Número</th>
                <th className="px-6 py-4 text-left text-xs font-medium text-gray-600 uppercase tracking-wider">Estado</th>
                <th className="px-6 py-4 text-left text-xs font-medium text-gray-600 uppercase tracking-wider">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {filteredModuleSubjects.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-8 text-center text-sm text-gray-500">
                    No se encontraron relaciones de materias por módulo
                  </td>
                </tr>
              ) : (
                filteredModuleSubjects.map((moduleSubject) => {
                  const module = modules.find(m => m.id === moduleSubject.moduleId);
                  const subject = subjects.find(s => s.id === moduleSubject.subjectId);

                  return (
                    <tr key={moduleSubject.id} className="border-b border-gray-200 hover:bg-gray-100 transition-colors">
                      <td className="px-6 py-4 text-sm text-gray-500">{moduleSubject.id}</td>
                      <td className="px-6 py-4 text-sm text-gray-900">
                        {module ? `Módulo ${module.moduleNumber}` : 'N/A'}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-600">
                        {subject?.name || `Asignatura ${subject?.subjectNumber}`}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-600">{moduleSubject.subjectNumber}</td>
                      <td className="px-6 py-4 text-sm">
                        <span className={`px-2.5 py-1 inline-flex text-xs font-medium rounded-full ${
                          moduleSubject.isDeleted
                            ? 'bg-red-500/20 text-red-400'
                            : 'bg-green-500/20 text-green-400'
                        }`}>
                          {moduleSubject.isDeleted ? 'Eliminado' : 'Activo'}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-sm">
                        <div className="flex gap-3">
                          <button
                            onClick={() => handleEdit(moduleSubject)}
                            className="text-blue-500 hover:text-blue-400 transition-colors"
                            title="Editar"
                          >
                            <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                              <path d="M13.586 3.586a2 2 0 112.828 2.828l-.793.793-2.828-2.828.793-.793zM11.379 5.793L3 14.172V17h2.828l8.38-8.379-2.83-2.828z" />
                            </svg>
                          </button>
                          <button
                            onClick={() => handleDelete(moduleSubject.id)}
                            className="text-red-500 hover:text-red-400 transition-colors"
                            title="Eliminar"
                          >
                            <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                              <path fillRule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd" />
                            </svg>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Paginación */}
        <div className="mt-6 flex items-center justify-between">
          <div className="text-sm text-gray-600">
            Mostrando <span className="text-gray-900 font-medium">{(currentPage - 1) * itemsPerPage + 1}</span> a{' '}
            <span className="text-gray-900 font-medium">{Math.min(currentPage * itemsPerPage, totalItems)}</span> de{' '}
            <span className="text-gray-900 font-medium">{totalItems}</span> resultados
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
              disabled={currentPage === 1}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                currentPage === 1
                  ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                  : 'bg-white text-gray-900 border border-gray-200 hover:border-[#030568]'
              }`}
            >
              ← Anterior
            </button>

            <span className="px-4 py-2 text-sm text-gray-600">
              Página <span className="text-gray-900">{currentPage}</span> de <span className="text-gray-900">{totalPages}</span>
            </span>

            <button
              onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
              disabled={currentPage === totalPages || totalPages === 0}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                currentPage === totalPages || totalPages === 0
                  ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                  : 'bg-white text-gray-900 border border-gray-200 hover:border-[#030568]'
              }`}
            >
              Siguiente →
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
