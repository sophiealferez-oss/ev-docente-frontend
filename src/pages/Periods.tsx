import { useState, useEffect, useCallback } from 'react';
import { apiClient } from '../services/api';
import type { Period, Program, CreatePeriodRequest } from '../types';
import { useDebounce } from '../hooks/useDebounce';

export default function Periods() {
  const [periods, setPeriods] = useState<Period[]>([]);
  const [programs, setPrograms] = useState<Program[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const filterDefaults = {
    search: '',
    state: 'active',
    programId: '',
  };
  const [filters, setFilters] = useState(filterDefaults);
  const handleFilterChange = (key: keyof typeof filterDefaults, value: string) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
  };
  const debouncedSearch = useDebounce(filters.search, 400);
  const [refreshKey, setRefreshKey] = useState(0);
  const triggerRefresh = () => setRefreshKey((prev) => prev + 1);
  const [formData, setFormData] = useState<CreatePeriodRequest>({
    programId: '',
    periodNumber: 1,
  });

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const queryFilters = {
        Search: debouncedSearch || undefined,
        State: filters.state || 'active',
        ProgramId: filters.programId || undefined,
      };
      const [periodsResponse, programsResponse] = await Promise.all([
        apiClient.getPeriods(1, 1000, queryFilters),
        apiClient.getPrograms(),
      ]);
      setPeriods(periodsResponse.items || []);
      setPrograms(programsResponse.items || []);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Error al cargar datos';
      console.error('Error loading data:', err);
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, filters.state, filters.programId, refreshKey]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingId) {
        await apiClient.updatePeriod(editingId, {
          id: editingId,
          ...formData,
        });
      } else {
        await apiClient.createPeriod(formData);
      }
      resetForm();
      triggerRefresh();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Error al guardar periodo');
    }
  };

  const handleEdit = (period: Period) => {
    setFormData({
      programId: period.programId,
      periodNumber: period.periodNumber,
    });
    setEditingId(period.id);
    setShowForm(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('¿Está seguro de eliminar este periodo?')) return;

    try {
      await apiClient.deletePeriod(id);
      triggerRefresh();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Error al eliminar periodo');
    }
  };

  const resetForm = () => {
    setFormData({
      programId: '',
      periodNumber: 1,
    });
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

  const getProgramName = (programId: string) => {
    const program = programs.find(p => p.id === programId);
    return program?.name || 'N/A';
  };

  return (
    <div className="max-w-6xl mx-auto p-4">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-gray-800">Gestión de Periodos Académicos</h1>
        <button
          onClick={() => setShowForm(!showForm)}
          className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded"
        >
          {showForm ? 'Cancelar' : 'Nuevo Periodo'}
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
                placeholder="Número de periodo"
                className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline"
              />
            </div>
            <div>
              <label className="block text-gray-700 text-sm font-bold mb-2">Programa:</label>
              <select
                value={filters.programId}
                onChange={(e) => handleFilterChange('programId', e.target.value)}
                className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline"
              >
                <option value="">Todos</option>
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
        <div className="mb-4 text-sm text-gray-500">Actualizando periodos...</div>
      )}

      {showForm && (
        <div className="bg-white p-6 rounded-lg shadow-md mb-6">
          <h2 className="text-xl font-semibold mb-4">{editingId ? 'Editar Periodo' : 'Crear Nuevo Periodo'}</h2>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-gray-700 text-sm font-bold mb-2">Programa:</label>
              <select
                value={formData.programId}
                onChange={(e) => setFormData({ ...formData, programId: e.target.value })}
                required
                className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline"
              >
                <option value="">Seleccione un programa</option>
                {programs
                  .filter((p) => !p.isDeleted)
                  .map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
              </select>
            </div>
            <div>
              <label className="block text-gray-700 text-sm font-bold mb-2">Número de Periodo:</label>
              <input
                type="number"
                min="1"
                max="20"
                value={formData.periodNumber}
                onChange={(e) => setFormData({ ...formData, periodNumber: parseInt(e.target.value) || 1 })}
                required
                className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline"
              />
            </div>
            <div className="flex space-x-2">
              <button type="submit" className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded focus:outline-none focus:shadow-outline">
                {editingId ? 'Actualizar' : 'Crear'} Periodo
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
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Programa</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Número de Periodo</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Acciones</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {loading ? (
              <tr>
                <td colSpan={3} className="px-6 py-4 whitespace-nowrap text-center text-sm text-gray-500">
                  Cargando periodos...
                </td>
              </tr>
            ) : periods.length === 0 ? (
              <tr>
                <td colSpan={3} className="px-6 py-4 whitespace-nowrap text-center text-sm text-gray-500">
                  No hay periodos registrados
                </td>
              </tr>
            ) : (
              periods.map((period) => (
                <tr key={period.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{getProgramName(period.programId)}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">Periodo {period.periodNumber}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm">
                    <div className="flex space-x-2">
                      <button
                        onClick={() => handleEdit(period)}
                        className="text-blue-600 hover:text-blue-900 px-3 py-1 rounded hover:bg-blue-100"
                      >
                        Editar
                      </button>
                      <button
                        onClick={() => handleDelete(period.id)}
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
