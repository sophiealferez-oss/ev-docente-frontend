import { useState, useEffect, useCallback } from 'react';
import { apiClient } from '../services/api';
import type { ModuleSubject, Module, Subject, Period, CreateModuleSubjectRequest, UpdateModuleSubjectRequest } from '../types';
import { useDebounce } from '../hooks/useDebounce';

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
  const [filters, setFilters] = useState(filterDefaults);
  const handleFilterChange = (key: keyof typeof filterDefaults, value: string) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
  };
  const debouncedSearch = useDebounce(filters.search, 400);

  // Fetch all data
  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const [moduleSubjectsResponse, periodsResponse, modulesResponse, subjectsResponse] = await Promise.all([
        apiClient.getModuleSubjects(1, 100, {
          search: debouncedSearch,
          state: filters.state,
          moduleId: filters.moduleId,
          subjectId: filters.subjectId,
        }),
        apiClient.getPeriods(1, 100),
        apiClient.getModules(1, 100),
        apiClient.getSubjects(1, 100),
      ]);

      setModuleSubjects(moduleSubjectsResponse.items);
      setPeriods(periodsResponse.items.filter(p => !p.isDeleted));
      setModules(modulesResponse.items.filter(m => !m.isDeleted));
      setSubjects(subjectsResponse.items.filter(s => !s.isDeleted));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al cargar los datos');
      console.error('Error loading data:', err);
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, filters.state, filters.moduleId, filters.subjectId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Reset form when closing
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

  const [formData, setFormData] = useState<FormData>({
    periodId: '',
    moduleId: '',
    subjectId: '',
    subjectNumber: 1,
  });

  // Handle form input changes
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;

    if (name === 'periodId') {
      // When period changes, reset the module selection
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

  // Handle form submission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Validate that a module is selected
    if (!formData.moduleId) {
      setError('Debe seleccionar un módulo');
      return;
    }

    try {
      if (editingId) {
        // Update existing module subject
        const updateData: UpdateModuleSubjectRequest = {
          id: editingId,
          moduleId: formData.moduleId,
          subjectId: formData.subjectId,
          subjectNumber: formData.subjectNumber,
        };
        await apiClient.updateModuleSubject(updateData);
      } else {
        // Create new module subject
        const createData: CreateModuleSubjectRequest = {
          moduleId: formData.moduleId,
          subjectId: formData.subjectId,
          subjectNumber: formData.subjectNumber,
        };
        await apiClient.createModuleSubject(createData);
      }

      await loadData();
      resetForm();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al guardar');
      console.error('Error saving module subject:', err);
    }
  };

  // Handle edit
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

  // Handle delete
  const handleDelete = async (id: string) => {
    if (!window.confirm('¿Está seguro de que desea eliminar esta relación módulo-asignatura?')) {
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

  // Filter module subjects based on filters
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

  // Set form data when editing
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
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Relaciones Módulo-Asignatura</h1>
          <p className="text-gray-600 mt-1">
            Gestiona las relaciones entre módulos y asignaturas
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white p-4 rounded-lg shadow border">
        <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Buscar</label>
            <input
              type="text"
              value={filters.search}
              onChange={(e) => handleFilterChange('search', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="Buscar..."
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Estado</label>
            <select
              value={filters.state}
              onChange={(e) => handleFilterChange('state', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="active">Activo</option>
              <option value="deleted">Eliminado</option>
              <option value="all">Todos</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Período</label>
            <select
              value={filters.periodId}
              onChange={(e) => handleFilterChange('periodId', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">Todos</option>
              {periods.map(period => (
                <option key={period.id} value={period.id}>
                  Período {period.periodNumber} (Programa: {period.programId})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Módulo</label>
            <select
              value={filters.moduleId}
              onChange={(e) => handleFilterChange('moduleId', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">Todos</option>
              {modules
                .filter(module => filters.periodId ? module.periodId === filters.periodId : true)
                .map(module => (
                <option key={module.id} value={module.id}>
                  {module.moduleNumber} (Período: {module.periodId})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Asignatura</label>
            <select
              value={filters.subjectId}
              onChange={(e) => handleFilterChange('subjectId', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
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

      {/* Error message */}
      {error && (
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded relative" role="alert">
          <span className="block sm:inline">{error}</span>
        </div>
      )}

      {/* Data table */}
      <div className="bg-white shadow rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  ID
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Módulo
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Asignatura
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Número de Asignatura
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Estado
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Acciones
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredModuleSubjects.map((moduleSubject) => {
                const module = modules.find(m => m.id === moduleSubject.moduleId);
                const subject = subjects.find(s => s.id === moduleSubject.subjectId);

                return (
                  <tr key={moduleSubject.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {moduleSubject.id}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                      {module ? `Módulo ${module.moduleNumber}` : 'N/A'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {subject?.name || `Asignatura ${subject?.subjectNumber}`}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {moduleSubject.subjectNumber}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full
                        ${moduleSubject.isDeleted
                          ? 'bg-red-100 text-red-800'
                          : 'bg-green-100 text-green-800'}`}
                      >
                        {moduleSubject.isDeleted ? 'Eliminado' : 'Activo'}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                      <div className="flex justify-end space-x-2">
                        <button
                          onClick={() => handleEdit(moduleSubject)}
                          className="text-blue-600 hover:text-blue-900"
                          title="Editar"
                        >
                          <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                            <path d="M13.586 3.586a2 2 0 112.828 2.828l-.793.793-2.828-2.828.793-.793zM11.379 5.793L3 14.172V17h2.828l8.38-8.379-2.83-2.828z" />
                          </svg>
                        </button>
                        <button
                          onClick={() => handleDelete(moduleSubject.id)}
                          className="text-red-600 hover:text-red-900"
                          title="Eliminar"
                        >
                          <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                            <path fillRule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd" />
                          </svg>
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {filteredModuleSubjects.length === 0 && (
          <div className="text-center py-8 text-gray-500">
            No se encontraron relaciones módulo-asignatura
          </div>
        )}
      </div>

      {/* Button to toggle form visibility */}
      {!showForm && (
        <div className="mb-4">
          <button
            type="button"
            onClick={() => setShowForm(true)}
            className="bg-blue-600 text-gray-900 px-4 py-2 rounded-md hover:bg-blue-700 transition-colors"
          >
            Agregar Nueva Relación
          </button>
        </div>
      )}

      {/* Form below table */}
      {showForm && (
      <div className="bg-white p-6 rounded-lg shadow border">
        <h2 className="text-xl font-semibold text-gray-800 mb-4">
          {editingId ? 'Editar Relación Módulo-Asignatura' : 'Nueva Relación Módulo-Asignatura'}
        </h2>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Período *
              </label>
              <select
                name="periodId"
                value={formData.periodId}
                onChange={handleInputChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">Seleccione un período</option>
                {periods.map(period => (
                  <option key={period.id} value={period.id}>
                    Período {period.periodNumber}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Módulo *
              </label>
              <select
                name="moduleId"
                value={formData.moduleId}
                onChange={handleInputChange}
                required
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">Seleccione un módulo</option>
                {modules
                  .filter(module => {
                    // Only show modules that belong to the selected period
                    return formData.periodId ? module.periodId === formData.periodId : true;
                  })
                  .map(module => (
                  <option key={module.id} value={module.id}>
                    {module.moduleNumber}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Asignatura *
              </label>
              <select
                name="subjectId"
                value={formData.subjectId}
                onChange={handleInputChange}
                required
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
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
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Número de Asignatura
              </label>
              <input
                type="number"
                name="subjectNumber"
                value={formData.subjectNumber}
                onChange={handleInputChange}
                min="1"
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          <div className="flex justify-end space-x-3 pt-4">
            <button
              type="button"
              onClick={resetForm}
              className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-200 rounded-md hover:bg-gray-300 focus:outline-none focus:ring-2 focus:ring-gray-500"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-sm font-medium text-gray-900 bg-blue-600 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              {editingId ? 'Actualizar' : 'Guardar'}
            </button>
          </div>
        </form>
      </div>
      )}
    </div>
  );
}