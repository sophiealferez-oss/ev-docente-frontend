import { useState, useEffect, useCallback } from 'react';
import { apiClient } from '../services/api';
import type { Program, ProgramType, CreateProgramRequest } from '../types';
import { useDebounce } from '../hooks/useDebounce';

export default function Programs() {
  const [programs, setPrograms] = useState<Program[]>([]);
  const [programTypes, setProgramTypes] = useState<ProgramType[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const filterDefaults = {
    search: '',
    state: 'active',
    programTypeId: '',
  };
  const [filters, setFilters] = useState(filterDefaults);
  const handleFilterChange = (key: keyof typeof filterDefaults, value: string) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
  };
  const debouncedSearch = useDebounce(filters.search, 400);
  const [refreshKey, setRefreshKey] = useState(0);
  const triggerRefresh = () => setRefreshKey((prev) => prev + 1);
  const [formData, setFormData] = useState<CreateProgramRequest>({
    programTypeId: '',
    name: '',
    totalPeriods: 1,
  });

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const queryFilters = {
        Search: debouncedSearch || undefined,
        State: filters.state || 'active',
        ProgramTypeId: filters.programTypeId || undefined,
      };
      const [programsResponse, programTypesResponse] = await Promise.all([
        apiClient.getPrograms(1, 1000, queryFilters),
        apiClient.getProgramTypes(),
      ]);
      setPrograms(programsResponse.items || []);
      setProgramTypes(programTypesResponse.items || []);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Error al cargar datos';
      console.error('Error loading data:', err);
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, filters.state, filters.programTypeId, refreshKey]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingId) {
        await apiClient.updateProgram(editingId, {
          id: editingId,
          ...formData,
        });
      } else {
        await apiClient.createProgram(formData);
      }
      resetForm();
      triggerRefresh();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Error al guardar programa');
    }
  };

  const handleEdit = (program: Program) => {
    setFormData({
      programTypeId: program.programTypeId,
      name: program.name,
      totalPeriods: program.totalPeriods,
    });
    setEditingId(program.id);
    setShowForm(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('¿Está seguro de eliminar este programa?')) return;

    try {
      await apiClient.deleteProgram(id);
      triggerRefresh();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Error al eliminar programa');
    }
  };

  const resetForm = () => {
    setFormData({
      programTypeId: '',
      name: '',
      totalPeriods: 1,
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

  const getProgramTypeName = (programTypeId: string) => {
    const programType = programTypes.find(pt => pt.id === programTypeId);
    return programType?.code || 'N/A';
  };

  return (
    <div className="max-w-6xl mx-auto p-4">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-gray-800">Gestión de Programas Académicos</h1>
        <button
          onClick={() => setShowForm(!showForm)}
          className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded"
        >
          {showForm ? 'Cancelar' : 'Nuevo Programa'}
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
                placeholder="Nombre del programa"
                className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline"
              />
            </div>
            <div>
              <label className="block text-gray-700 text-sm font-bold mb-2">Tipo de Programa:</label>
              <select
                value={filters.programTypeId}
                onChange={(e) => handleFilterChange('programTypeId', e.target.value)}
                className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline"
              >
                <option value="">Todos</option>
                {programTypes
                  .filter((pt) => !pt.isDeleted)
                  .map((pt) => (
                    <option key={pt.id} value={pt.id}>
                      {pt.code}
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
        <div className="mb-4 text-sm text-gray-500">Actualizando programas...</div>
      )}

      {showForm && (
        <div className="bg-white p-6 rounded-lg shadow-md mb-6">
          <h2 className="text-xl font-semibold mb-4">{editingId ? 'Editar Programa' : 'Crear Nuevo Programa'}</h2>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-gray-700 text-sm font-bold mb-2">Tipo de Programa:</label>
              <select
                value={formData.programTypeId}
                onChange={(e) => setFormData({ ...formData, programTypeId: e.target.value })}
                required
                className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline"
              >
                <option value="">Seleccione un tipo</option>
                {programTypes
                  .filter((pt) => !pt.isDeleted)
                  .map((pt) => (
                    <option key={pt.id} value={pt.id}>
                      {pt.code}
                    </option>
                  ))}
              </select>
            </div>
            <div>
              <label className="block text-gray-700 text-sm font-bold mb-2">Nombre del Programa:</label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                required
                className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline"
              />
            </div>
            <div>
              <label className="block text-gray-700 text-sm font-bold mb-2">Total de Periodos:</label>
              <input
                type="number"
                min="1"
                max="20"
                value={formData.totalPeriods}
                onChange={(e) => setFormData({ ...formData, totalPeriods: parseInt(e.target.value) || 1 })}
                required
                className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline"
              />
            </div>
            <div className="flex space-x-2">
              <button type="submit" className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded focus:outline-none focus:shadow-outline">
                {editingId ? 'Actualizar' : 'Crear'} Programa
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
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Nombre</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Tipo</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Total Periodos</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Acciones</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {loading ? (
              <tr>
                <td colSpan={4} className="px-6 py-4 whitespace-nowrap text-center text-sm text-gray-500">
                  Cargando programas...
                </td>
              </tr>
            ) : programs.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-6 py-4 whitespace-nowrap text-center text-sm text-gray-500">
                  No hay programas registrados
                </td>
              </tr>
            ) : (
              programs.map((program) => (
                <tr key={program.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{program.name}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{getProgramTypeName(program.programTypeId)}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{program.totalPeriods}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm">
                    <div className="flex space-x-2">
                      <button
                        onClick={() => handleEdit(program)}
                        className="text-blue-600 hover:text-blue-900 px-3 py-1 rounded hover:bg-blue-100"
                      >
                        Editar
                      </button>
                      <button
                        onClick={() => handleDelete(program.id)}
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
