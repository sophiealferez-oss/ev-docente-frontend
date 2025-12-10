import { useState, useEffect, useCallback } from 'react';
import { apiClient } from '../services/api';
import type { Cut, Subject, ModuleSubject } from '../types';
import { useDebounce } from '../hooks/useDebounce';

interface CreateCutFormData {
  subjectId: string;
  cutNumber: number;
}

export default function Cuts() {
  const [cuts, setCuts] = useState<Cut[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [moduleSubjects, setModuleSubjects] = useState<ModuleSubject[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const filterDefaults = {
    search: '',
    state: 'active',
    subjectId: '',
  };
  const [filters, setFilters] = useState(filterDefaults);
  const handleFilterChange = (key: keyof typeof filterDefaults, value: string) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
  };
  const debouncedSearch = useDebounce(filters.search, 400);
  const [refreshKey, setRefreshKey] = useState(0);
  const triggerRefresh = () => setRefreshKey((prev) => prev + 1);
  const [formData, setFormData] = useState<CreateCutFormData>({
    subjectId: '',
    cutNumber: 1,
  });

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const queryFilters = {
        Search: debouncedSearch || undefined,
        State: filters.state || 'active',
        SubjectId: filters.subjectId || undefined,
      };
      const [cutsResponse, subjectsResponse, moduleSubjectsResponse] = await Promise.all([
        apiClient.getCuts(1, 1000, queryFilters),
        apiClient.getSubjects(),
        apiClient.getModuleSubjects(1, 1000),
      ]);
      setCuts(cutsResponse.items || []);
      setSubjects(subjectsResponse.items || []);
      setModuleSubjects(moduleSubjectsResponse.items || []);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Error al cargar datos';
      console.error('Error loading data:', err);
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, filters.state, filters.subjectId, refreshKey]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      // Buscar el moduleSubjectId correspondiente al subjectId seleccionado
      const selectedModuleSubject = moduleSubjects.find(ms => ms.subjectId === formData.subjectId);

      if (!selectedModuleSubject) {
        alert('No se encontró la relación módulo-materia para la materia seleccionada');
        return;
      }

      // Crear los datos con moduleSubjectId en lugar de subjectId
      const cutData = {
        moduleSubjectId: selectedModuleSubject.id,
        cutNumber: formData.cutNumber
      };

      if (editingId) {
        // Para editar, necesitamos encontrar el corte actual para obtener su moduleSubjectId
        const currentCut = cuts.find(c => c.id === editingId);
        if (!currentCut) {
          alert('No se encontró el corte a editar');
          return;
        }
        await apiClient.updateCut(editingId, {
          id: editingId,
          subjectId: formData.subjectId,
          cutNumber: cutData.cutNumber
        });
      } else {
        await apiClient.createCut({
        subjectId: formData.subjectId,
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
    // Buscar el moduleSubject correspondiente al moduleSubjectId del corte
    const moduleSubject = moduleSubjects.find(ms => ms.id === cut.moduleSubjectId);
    if (moduleSubject) {
      setFormData({ subjectId: moduleSubject.subjectId, cutNumber: cut.cutNumber });
    } else {
      // Si no se encuentra el moduleSubject, usar un valor predeterminado
      setFormData({ subjectId: '', cutNumber: cut.cutNumber });
    }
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
    setFormData({ subjectId: '', cutNumber: 1 });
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
      if (subject && subject.name && subject.name.trim() !== '') {
        return subject.name;
      } else {
        return `Materia ${moduleSubject.subjectNumber || 'N/A'}`;
      }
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
              <label className="block text-gray-700 text-sm font-bold mb-2">Materia:</label>
              <select
                value={filters.subjectId}
                onChange={(e) => handleFilterChange('subjectId', e.target.value)}
                className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline"
              >
                <option value="">Todas</option>
                {subjects
                  .filter((subject) => !subject.isDeleted)
                  .map((subject) => (
                    <option key={subject.id} value={subject.id}>
                      {subject.name || `Materia ${subject.subjectNumber}`}
                    </option>
                  ))}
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
              <label className="block text-gray-700 text-sm font-bold mb-2">Materia:</label>
              <select
                value={formData.subjectId}
                onChange={(e) => setFormData({ ...formData, subjectId: e.target.value })}
                required
                className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline"
              >
                <option value="">Seleccione una materia</option>
                {subjects.filter((s) => !s.isDeleted).map((s) => (
                  <option key={s.id} value={s.id}>{s.name || `Materia ${s.subjectNumber}`}</option>
                ))}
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
    </div>
  );
}
