import { useState, useEffect, useCallback } from 'react';
import { apiClient } from '../services/api';
import type { ProfessorSubject, Professor, Subject, CreateProfessorSubjectRequest, ModuleSubject, Module } from '../types';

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
  const itemsPerPage = 10; // Mostrar 10 elementos por página como solicitaste
  const [totalPages, setTotalPages] = useState(0);
  const [totalItems, setTotalItems] = useState(0);
  const [filters, setFilters] = useState(filterDefaults);
  const handleFilterChange = (key: keyof typeof filterDefaults, value: string) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
  };
  const [refreshKey, setRefreshKey] = useState(0);
  const triggerRefresh = () => setRefreshKey((prev) => prev + 1);

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      // Si hay texto de búsqueda, primero obtenemos todas las entidades sin filtros de búsqueda
      // y luego aplicamos la búsqueda del lado del cliente
      let queryFilters: Record<string, string | number | boolean | undefined> = {
        ProfessorId: filters.professorId || undefined,
        ModuleSubjectId: filters.moduleSubjectId || undefined,
        State: filters.state || 'active',
      };

      const [profSubjectsRes, professorsRes, subjectsRes, moduleSubjectsRes, modulesRes] = await Promise.all([
        apiClient.getProfessorSubjects(1, 1000, queryFilters), // Obtener todos sin paginación para búsqueda
        apiClient.getProfessors(1, 1000, { state: 'all' }), // Incluir profesores eliminados
        apiClient.getSubjects(1, 1000, { state: 'all' }), // Incluir materias eliminadas
        apiClient.getModuleSubjects(1, 1000, { state: 'all' }), // Obtener módulo-materias
        apiClient.getModules(1, 1000, { state: 'all' }), // Obtener módulos
      ]);

      // Si hay texto de búsqueda, filtrar del lado del cliente
      let filteredProfessorSubjects = profSubjectsRes.items || [];
      if (filters.search?.trim()) {
        const searchTerm = filters.search.trim().toLowerCase();
        filteredProfessorSubjects = (profSubjectsRes.items || []).filter(ps => {
          // Buscar en el nombre del profesor
          const professor = professorsRes.items.find(p => p.id === ps.professorId);
          const professorName = professor?.fullName?.toLowerCase() || professor?.document?.toLowerCase() || '';

          // Buscar en el nombre de la materia
          const moduleSubject = moduleSubjectsRes.items.find(ms => ms.id === ps.moduleSubjectId);
          const subject = subjectsRes.items.find(s => s.id === moduleSubject?.subjectId);
          const subjectName = subject?.name?.toLowerCase() || `módulo-materia ${moduleSubject?.subjectNumber}`.toLowerCase();

          return professorName.includes(searchTerm) ||
                 subjectName.includes(searchTerm);
        });
      }

      // Aplicar paginación al resultado filtrado
      const startIndex = (currentPage - 1) * itemsPerPage;
      const paginatedProfessorSubjects = filteredProfessorSubjects.slice(startIndex, startIndex + itemsPerPage);

      setProfessorSubjects(paginatedProfessorSubjects);
      setProfessors(professorsRes.items || []);
      setSubjects(subjectsRes.items || []);
      setModuleSubjects(moduleSubjectsRes.items || []);
      setModules(modulesRes.items || []);

      // Actualizar la información de paginación basada en los resultados filtrados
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
      alert(err instanceof Error ? err.message : 'Error al crear asignación');
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('¿Está seguro de eliminar esta asignación?')) return;
    try {
      await apiClient.deleteProfessorSubject(id);
      triggerRefresh();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Error al eliminar asignación');
    }
  };

  const resetForm = () => {
    setFormData({ professorId: '', moduleSubjectId: '' });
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
    if (!moduleSubjectId) return 'No asignada'; // Mostrar un mensaje más descriptivo cuando no hay ID

    // Encontrar el moduleSubject correspondiente
    const moduleSubject = moduleSubjects.find(ms => ms.id === moduleSubjectId);

    if (moduleSubject && moduleSubject.subjectId) {
      // Encontrar la materia correspondiente al moduleSubject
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

  return (
    <div className="max-w-6xl mx-auto p-4">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-gray-800">Asignación de Materias a Profesores</h1>
        <button
          onClick={() => setShowForm(!showForm)}
          className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded"
        >
          {showForm ? 'Cancelar' : 'Nueva Asignación'}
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
              <label className="block text-gray-700 text-sm font-bold mb-2">Profesor:</label>
              <select
                value={filters.professorId}
                onChange={(e) => handleFilterChange('professorId', e.target.value)}
                className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline"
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
              <label className="block text-gray-700 text-sm font-bold mb-2">Módulo-Materia:</label>
              <select
                value={filters.moduleSubjectId}
                onChange={(e) => handleFilterChange('moduleSubjectId', e.target.value)}
                className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline"
              >
                <option value="">Todas</option>
                {moduleSubjects
                  .filter((moduleSubject) => {
                    // Filtrar moduleSubjects que tienen un subjectId válido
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
              <label className="block text-gray-700 text-sm font-bold mb-2">Buscar:</label>
              <input
                type="text"
                value={filters.search}
                onChange={(e) => handleFilterChange('search', e.target.value)}
                placeholder="Buscar por profesor o materia..."
                className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline"
              />
            </div>
            <div>
              <label className="block text-gray-700 text-sm font-bold mb-2">Estado:</label>
              <select
                value={filters.state}
                onChange={(e) => handleFilterChange('state', e.target.value)}
                className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline"
              >
                <option value="active">Activas</option>
                <option value="deleted">Eliminadas (0 registros)</option>
                <option value="all">Todas</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      {loading && (
        <div className="mb-4 text-sm text-gray-500">Actualizando asignaciones...</div>
      )}

      {showForm && (
        <div className="bg-white p-6 rounded-lg shadow-md mb-6">
          <h2 className="text-xl font-semibold mb-4">Crear Nueva Asignación</h2>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-gray-700 text-sm font-bold mb-2">Profesor:</label>
              <select
                value={formData.professorId}
                onChange={(e) => setFormData({ ...formData, professorId: e.target.value })}
                required
                className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline"
              >
                <option value="">Seleccione un profesor</option>
                {professors.filter((p) => !p.isDeleted).map((p) => (
                  <option key={p.id} value={p.id}>{p.fullName || 'Sin nombre'}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-gray-700 text-sm font-bold mb-2">Módulo-Materia:</label>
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
            <button type="submit" className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded focus:outline-none focus:shadow-outline">Crear Asignación</button>
          </form>
        </div>
      )}

      <div className="bg-white shadow-md rounded-lg overflow-hidden">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Profesor</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Materia</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Acciones</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {loading ? (
              <tr>
                <td colSpan={3} className="px-6 py-4 whitespace-nowrap text-center text-sm text-gray-500">
                  Cargando asignaciones...
                </td>
              </tr>
            ) : professorSubjects.length === 0 ? (
              <tr>
                <td colSpan={3} className="px-6 py-4 whitespace-nowrap text-center text-sm text-gray-500">
                  No hay asignaciones registradas
                </td>
              </tr>
            ) : (
              professorSubjects.map((ps) => (
                <tr key={ps.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{getProfessorName(ps.professorId)}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{getSubjectName(ps.moduleSubjectId)}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm">
                    <button
                      onClick={() => handleDelete(ps.id)}
                      className="text-red-600 hover:text-red-900 px-3 py-1 rounded hover:bg-red-100"
                    >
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
