import { useState, useEffect, useCallback } from 'react';
import { apiClient } from '../services/api';
import type { Cut, Subject, ModuleSubject, Module } from '../types';
import { useDebounce } from '../hooks/useDebounce';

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
  const itemsPerPage = 10; // Mostrar 10 por página
  const [totalPages, setTotalPages] = useState(0);
  const [totalItems, setTotalItems] = useState(0);
  const [filters, setFilters] = useState(filterDefaults);
  const handleFilterChange = (key: keyof typeof filterDefaults, value: string) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
    // Reiniciar a la primera página cuando se cambia un filtro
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
      // Solo incluir parámetros con valores válidos
      const queryFilters: Record<string, string | number | boolean | undefined> = {};

      if (debouncedSearch && debouncedSearch.trim()) {
        queryFilters.Search = debouncedSearch.trim();
      }

      if (filters.state && filters.state !== '') {
        queryFilters.State = filters.state;
      }

      if (filters.subjectId && filters.subjectId !== '') {
        queryFilters.SubjectId = filters.subjectId;
      }
      const [cutsResponse, subjectsResponse, moduleSubjectsResponse] = await Promise.all([
        apiClient.getCuts(currentPage, itemsPerPage, queryFilters), // Usar paginación
      const queryFilters = {
        Search: debouncedSearch || undefined,
        State: filters.state || 'active',
        ModuleSubjectId: filters.moduleSubjectId || undefined,
      };
      const [cutsResponse, subjectsResponse, moduleSubjectsResponse, modulesResponse] = await Promise.all([
        apiClient.getCuts(1, 1000, queryFilters),
        apiClient.getSubjects(),
        apiClient.getModuleSubjects(1, 1000),
        apiClient.getModules(),
      ]);
      setCuts(cutsResponse.items || []);
      setSubjects(subjectsResponse.items || []);
      setModuleSubjects(moduleSubjectsResponse.items || []);

      // Actualizar la información de paginación
      if (cutsResponse.totalCount !== undefined) {
        setTotalItems(cutsResponse.totalCount);
        setTotalPages(Math.ceil(cutsResponse.totalCount / itemsPerPage));
      } else {
        setTotalItems(0);
        setTotalPages(0);
      }
      setModules(modulesResponse.items || []);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Error al cargar datos';
      console.error('Error loading data:', err);
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, filters.state, filters.subjectId, currentPage, refreshKey]);
  }, [debouncedSearch, filters.state, filters.moduleSubjectId, refreshKey]);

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
      <div className="max-w-6xl mx-auto p-4">
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
          <h3>Error al cargar datos</h3>
          <p>{error}</p>
          <button
            onClick={fetchData}
            className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded mt-4"
          >
            Reintentar
          </button>
        </div>
      </div>
    );
  }

  const getSubjectName = (moduleSubjectId: string) => {
    const moduleSubject = moduleSubjects.find(ms => ms.id === moduleSubjectId);
    if (moduleSubject) {
      // Find the subject that corresponds to this moduleSubject
      const subject = subjects.find(s => s.id === moduleSubject.subjectId);
      const moduleName = subject?.name || `Materia ${moduleSubject.subjectNumber}`;
      const moduleNumber = modules.find(m => m.id === moduleSubject.moduleId)?.moduleNumber || 'N/A';
      return `${moduleName} - Módulo ${moduleNumber}, Materia #${moduleSubject.subjectNumber}`;
    }
    return 'N/A';
  };

  return (
    <div className="max-w-6xl mx-auto p-4">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-gray-800">Gestión de Cortes Académicos</h1>
        <button
          onClick={() => setShowForm(!showForm)}
          className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded"
        >
          {showForm ? 'Cancelar' : 'Nuevo Corte'}
        </button>
      </div>

      <div className="mb-6">
        <div className="bg-white p-4 rounded-lg shadow-md">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-800">Filtros</h2>
            <button
              type="button"
              onClick={() => setFilters({ ...filterDefaults })}
              className="text-sm text-blue-600 hover:text-blue-800"
            >
              Limpiar filtros
            </button>
          </div>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className="block text-gray-700 text-sm font-bold mb-2">Buscar:</label>
              <input
                type="text"
                value={filters.search}
                onChange={(e) => handleFilterChange('search', e.target.value)}
                placeholder="Número de corte"
                className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline"
              />
            </div>
            <div>
              <label className="block text-gray-700 text-sm font-bold mb-2">Materia Módulo:</label>
              <select
                value={filters.moduleSubjectId}
                onChange={(e) => handleFilterChange('moduleSubjectId', e.target.value)}
                className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline"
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
              <label className="block text-gray-700 text-sm font-bold mb-2">Estado:</label>
              <select
                value={filters.state}
                onChange={(e) => handleFilterChange('state', e.target.value)}
                className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline"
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

      {showForm && (
        <div className="bg-white p-6 rounded-lg shadow-md mb-6">
          <h2 className="text-xl font-semibold mb-4">{editingId ? 'Editar Corte' : 'Crear Nuevo Corte'}</h2>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-gray-700 text-sm font-bold mb-2">Materia Módulo:</label>
              <select
                value={formData.moduleSubjectId}
                onChange={(e) => setFormData({ ...formData, moduleSubjectId: e.target.value })}
                required
                className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline"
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
              <label className="block text-gray-700 text-sm font-bold mb-2">Número de Corte:</label>
              <input
                type="number"
                min="1"
                max="10"
                value={formData.cutNumber}
                onChange={(e) => setFormData({ ...formData, cutNumber: parseInt(e.target.value) || 1 })}
                required
                className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline"
              />
            </div>
            <div className="flex space-x-2">
              <button type="submit" className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded focus:outline-none focus:shadow-outline">
                {editingId ? 'Actualizar' : 'Crear'} Corte
              </button>
              {editingId && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="bg-gray-500 hover:bg-gray-600 text-white font-bold py-2 px-4 rounded focus:outline-none focus:shadow-outline"
                >
                  Cancelar Edición
                </button>
              )}
            </div>
          </form>
        </div>
      )}

      <div className="bg-white shadow-md rounded-lg overflow-hidden">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Materia</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Número de Corte</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Acciones</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {loading ? (
              <tr>
                <td colSpan={3} className="px-6 py-4 whitespace-nowrap text-center text-sm text-gray-500">
                  Cargando cortes...
                </td>
              </tr>
            ) : cuts.length === 0 ? (
              <tr>
                <td colSpan={3} className="px-6 py-4 whitespace-nowrap text-center text-sm text-gray-500">
                  No hay cortes registrados
                </td>
              </tr>
            ) : (
              cuts.map((cut) => (
                <tr key={cut.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{getSubjectName(cut.moduleSubjectId)}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">Corte {cut.cutNumber}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm">
                    <div className="flex space-x-2">
                      <button
                        onClick={() => handleEdit(cut)}
                        className="text-blue-600 hover:text-blue-900 px-3 py-1 rounded hover:bg-blue-100"
                      >
                        Editar
                      </button>
                      <button
                        onClick={() => handleDelete(cut.id)}
                        className="text-red-600 hover:text-red-900 px-3 py-1 rounded hover:bg-red-100"
                      >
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
        <div className="text-sm text-gray-700">
          Mostrando <span className="font-medium">{(currentPage - 1) * itemsPerPage + 1}</span> a <span className="font-medium">{Math.min(currentPage * itemsPerPage, totalItems)}</span> de{' '}
          <span className="font-medium">{totalItems}</span> resultados
        </div>
        <div className="flex space-x-2">
          <button
            onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
            disabled={currentPage === 1}
            className={`px-4 py-2 rounded-md ${currentPage === 1 ? 'bg-gray-200 cursor-not-allowed' : 'bg-blue-500 hover:bg-blue-600 text-white'}`}
          >
            Anterior
          </button>

          <span className="px-4 py-2 text-gray-700">
            Página {currentPage} de {totalPages}
          </span>

          <button
            onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
            disabled={currentPage === totalPages || totalPages === 0}
            className={`px-4 py-2 rounded-md ${currentPage === totalPages || totalPages === 0 ? 'bg-gray-200 cursor-not-allowed' : 'bg-blue-500 hover:bg-blue-600 text-white'}`}
          >
            Siguiente
          </button>
        </div>
      </div>
    </div>
  );
}
