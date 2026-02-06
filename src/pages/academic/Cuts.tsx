import { useState, useEffect, useCallback } from 'react';
import { apiClient } from '../../services/api';
import type { Cut, Subject, ModuleSubject, Module } from '../../types';
import { useDebounce } from '../../hooks/useDebounce';

interface CreateCutFormData {
  moduleSubjectId: string;
  cutNumber: number;
}

export default function Cuts() {
  const [cuts, setCuts] = useState<Cut[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [moduleSubjects, setModuleSubjects] = useState<ModuleSubject[]>([]);
  const [modules, setModules] = useState<Module[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const filterDefaults = {
    search: '',
    state: 'active',
    moduleSubjectId: '',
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
  const debouncedSearch = useDebounce(filters.search, 400);
  const [refreshKey, setRefreshKey] = useState(0);
  const triggerRefresh = () => setRefreshKey((prev) => prev + 1);
  const [formData, setFormData] = useState<CreateCutFormData>({
    moduleSubjectId: '',
    cutNumber: 1,
  });

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const queryFilters = {
        Search: debouncedSearch || undefined,
        State: filters.state || 'active',
        ModuleSubjectId: filters.moduleSubjectId || undefined,
      };
      const [cutsResponse, subjectsResponse, moduleSubjectsResponse, modulesResponse] = await Promise.all([
        apiClient.getCuts(currentPage, itemsPerPage, queryFilters),
        apiClient.getSubjects(),
        apiClient.getModuleSubjects(1, 1000),
        apiClient.getModules(),
      ]);
      setCuts(cutsResponse.items || []);

      if (cutsResponse.totalCount !== undefined) {
        setTotalItems(cutsResponse.totalCount);
        setTotalPages(Math.ceil(cutsResponse.totalCount / itemsPerPage));
      } else {
        setTotalItems(0);
        setTotalPages(0);
      }
      setSubjects(subjectsResponse.items || []);
      setModuleSubjects(moduleSubjectsResponse.items || []);
      setModules(modulesResponse.items || []);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Error al cargar datos';
      console.error('Error loading data:', err);
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, filters.state, filters.moduleSubjectId, currentPage, refreshKey]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingId) {
        await apiClient.updateCut(editingId, {
          id: editingId,
          moduleSubjectId: formData.moduleSubjectId,
          cutNumber: formData.cutNumber
        });
      } else {
        await apiClient.createCut({
          moduleSubjectId: formData.moduleSubjectId,
          cutNumber: formData.cutNumber
        });
      }
      resetForm();
      triggerRefresh();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Error al guardar corte');
    }
  };

  const handleEdit = (cut: Cut) => {
    setFormData({
      moduleSubjectId: cut.moduleSubjectId,
      cutNumber: cut.cutNumber
    });
    setEditingId(cut.id);
    setShowForm(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('¿Está seguro de eliminar este corte?')) return;
    try {
      await apiClient.deleteCut(id);
      triggerRefresh();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Error al eliminar corte');
    }
  };

  const resetForm = () => {
    setFormData({ moduleSubjectId: '', cutNumber: 1 });
    setEditingId(null);
    setShowForm(false);
  };

  if (error) {
    return (
      <div className="min-h-screen bg-white pt-20 px-4">
        <div className="max-w-6xl mx-auto">
          <div className="bg-red-900/20 border border-red-800 text-red-400 px-6 py-4 rounded-lg">
            <h3 className="font-semibold mb-2">Error al cargar datos</h3>
            <p className="text-sm">{error}</p>
            <button
              onClick={fetchData}
              className="mt-4 bg-[#030568] hover:bg-[#030568]/80 text-white font-medium py-2 px-6 rounded-lg transition-colors"
            >
              Reintentar
            </button>
          </div>
        </div>
      </div>
    );
  }

  const getSubjectName = (moduleSubjectId: string) => {
    const moduleSubject = moduleSubjects.find(ms => ms.id === moduleSubjectId);
    if (moduleSubject) {
      const subject = subjects.find(s => s.id === moduleSubject.subjectId);
      const moduleName = subject?.name || `Materia ${moduleSubject.subjectNumber}`;
      const moduleNumber = modules.find(m => m.id === moduleSubject.moduleId)?.moduleNumber || 'N/A';
      return `${moduleName} - Módulo ${moduleNumber}, Materia #${moduleSubject.subjectNumber}`;
    }
    return 'N/A';
  };

  return (
    <div className="min-h-screen bg-white pt-20 px-4 pb-12">
      {/* Hero Section */}
      <div className="relative mb-12 overflow-hidden rounded-2xl">
        <div
          className="absolute inset-0 bg-cover bg-center"
          style={{
            backgroundImage: `url('https://elements-resized.envatousercontent.com/elements-video-cover-images/b8cf9051-d911-4e0f-afa0-7fafba640e08/video_preview/video_preview_0000.jpg?w=500&cf_fit=cover&q=85&format=auto&s=90532e3d9449b4cc3c4eda45671e72ae423c3a58a6e0ec1b55f732b5382e6200')`,
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#030568] via-[#030568]/95 to-[#030568]/80" />

        <div className="relative z-10 max-w-6xl mx-auto px-8 py-16">
          <p className="text-[10px] md:text-xs tracking-widest text-[#facc15] uppercase mb-3">
            Gestión Académica
          </p>
          <h1 className="font-display text-4xl md:text-6xl tracking-wide text-white mb-4">
            CORTES ACADÉMICOS
          </h1>
          <p className="text-white/70 text-sm max-w-2xl">
            Administrar cortes académicos
          </p>

          <button
            onClick={() => setShowForm(!showForm)}
            className="mt-6 bg-[#030568] hover:bg-[#030568]/80 text-white font-medium py-3 px-6 rounded-lg transition-colors inline-flex items-center gap-2"
          >
            <span>+</span> {showForm ? 'Cancelar' : 'Nuevo Corte'}
          </button>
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
            <div className="grid gap-4 md:grid-cols-3">
              <div>
                <label className="block text-gray-600 text-xs tracking-wide uppercase mb-2">Buscar:</label>
                <input
                  type="text"
                  value={filters.search}
                  onChange={(e) => handleFilterChange('search', e.target.value)}
                  placeholder="Número de corte"
                  className="w-full bg-gray-50 border border-gray-300 rounded-lg py-2.5 px-4 text-gray-900 text-sm placeholder-gray-400 focus:outline-none focus:border-[#030568] transition-colors"
                />
              </div>
              <div>
                <label className="block text-gray-600 text-xs tracking-wide uppercase mb-2">Materia Módulo:</label>
                <select
                  value={filters.moduleSubjectId}
                  onChange={(e) => handleFilterChange('moduleSubjectId', e.target.value)}
                  className="w-full bg-gray-50 border border-gray-300 rounded-lg py-2.5 px-4 text-gray-900 text-sm focus:outline-none focus:border-[#030568] transition-colors"
                >
                  <option value="">Todas</option>
                  {moduleSubjects
                    .filter((moduleSubject) => !moduleSubject.isDeleted)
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
          <div className="mb-4 text-sm text-gray-500">Actualizando cortes...</div>
        )}

        {/* Formulario */}
        {showForm && (
          <div className="bg-white border border-gray-200 rounded-lg p-6 shadow-sm mb-8">
            <h2 className="text-xl font-medium text-gray-900 mb-6">
              {editingId ? 'Editar Corte' : 'Crear Nuevo Corte'}
            </h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-gray-600 text-xs tracking-wide uppercase mb-2">Materia Módulo:</label>
                <select
                  value={formData.moduleSubjectId}
                  onChange={(e) => setFormData({ ...formData, moduleSubjectId: e.target.value })}
                  required
                  className="w-full bg-gray-50 border border-gray-300 rounded-lg py-2.5 px-4 text-gray-900 text-sm focus:outline-none focus:border-[#030568] transition-colors"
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
              <div>
                <label className="block text-gray-600 text-xs tracking-wide uppercase mb-2">Número de Corte:</label>
                <input
                  type="number"
                  min="1"
                  max="10"
                  value={formData.cutNumber}
                  onChange={(e) => setFormData({ ...formData, cutNumber: parseInt(e.target.value) || 1 })}
                  required
                  className="w-full bg-gray-50 border border-gray-300 rounded-lg py-2.5 px-4 text-gray-900 text-sm focus:outline-none focus:border-[#030568] transition-colors"
                />
              </div>
              <div className="flex gap-3 pt-2">
                <button
                  type="submit"
                  className="bg-[#030568] hover:bg-[#030568]/80 text-white font-medium py-2.5 px-6 rounded-lg transition-colors"
                >
                  {editingId ? 'Actualizar' : 'Crear'} Corte
                </button>
                {editingId && (
                  <button
                    type="button"
                    onClick={resetForm}
                    className="bg-gray-700 hover:bg-gray-600 text-gray-900 font-medium py-2.5 px-6 rounded-lg transition-colors"
                  >
                    Cancelar Edición
                  </button>
                )}
              </div>
            </form>
          </div>
        )}

        {/* Tabla */}
        <div className="bg-white border border-gray-200 rounded-lg overflow-hidden shadow-sm">
          <table className="min-w-full">
            <thead>
              <tr className="border-b border-gray-200">
                <th className="px-6 py-4 text-left text-xs font-medium text-gray-600 uppercase tracking-wider">
                  Materia
                </th>
                <th className="px-6 py-4 text-left text-xs font-medium text-gray-600 uppercase tracking-wider">
                  Número de Corte
                </th>
                <th className="px-6 py-4 text-left text-xs font-medium text-gray-600 uppercase tracking-wider">
                  Acciones
                </th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={3} className="px-6 py-8 text-center text-sm text-gray-500">
                    Cargando cortes...
                  </td>
                </tr>
              ) : cuts.length === 0 ? (
                <tr>
                  <td colSpan={3} className="px-6 py-8 text-center text-sm text-gray-500">
                    No hay cortes registrados
                  </td>
                </tr>
              ) : (
                cuts.map((cut) => (
                  <tr key={cut.id} className="border-b border-gray-200 hover:bg-gray-100 transition-colors">
                    <td className="px-6 py-4 text-sm text-gray-900">{getSubjectName(cut.moduleSubjectId)}</td>
                    <td className="px-6 py-4 text-sm">
                      <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-[#030568]/20 text-[#030568] border border-[#030568]/30">
                        Corte {cut.cutNumber}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm">
                      <div className="flex gap-3">
                        <button
                          onClick={() => handleEdit(cut)}
                          className="text-blue-500 hover:text-blue-400 transition-colors inline-flex items-center gap-1"
                        >
                          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                          </svg>
                          Editar
                        </button>
                        <button
                          onClick={() => handleDelete(cut.id)}
                          className="text-red-500 hover:text-red-400 transition-colors inline-flex items-center gap-1"
                        >
                          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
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
