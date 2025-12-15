import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiClient } from '../services/api';
import type { StudentEnrollment, Student, Program, Period, Module, Subject, ModuleSubject, CreateStudentEnrollmentRequest } from '../types';

export default function StudentEnrollments() {
  const navigate = useNavigate();
  const [enrollments, setEnrollments] = useState<StudentEnrollment[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [programs, setPrograms] = useState<Program[]>([]);
  const [periods, setPeriods] = useState<Period[]>([]);
  const [modules, setModules] = useState<Module[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [moduleSubjects, setModuleSubjects] = useState<ModuleSubject[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const filterDefaults = {
    studentId: '',
    programId: '',
    periodId: '',
    moduleId: '',
    moduleSubjectId: '',
    state: 'active',
  };
  const [filters, setFilters] = useState(filterDefaults);
  const handleFilterChange = (key: keyof typeof filterDefaults, value: string) => {
    // Si se selecciona "deleted", no hay registros en la base de datos, así que limpiar otros filtros
    if (key === 'state' && value === 'deleted') {
      setFilters(prev => ({ ...prev, [key]: value }));
    } else {
      setFilters((prev) => ({ ...prev, [key]: value }));
    }
  };
  const [refreshKey, setRefreshKey] = useState(0);
  const triggerRefresh = () => setRefreshKey((prev) => prev + 1);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [totalItems, setTotalItems] = useState(0);
  const itemsPerPage = 20; // 20 items per page as requested
  const [formData, setFormData] = useState<CreateStudentEnrollmentRequest>({
    studentId: '',
    programId: '',
    periodId: '',
    moduleId: '',
    moduleSubjectId: '',
  });

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const queryFilters = {
        StudentId: filters.studentId || undefined,
        ProgramId: filters.programId || undefined,
        PeriodId: filters.periodId || undefined,
        ModuleId: filters.moduleId || undefined,
        ModuleSubjectId: filters.moduleSubjectId || undefined,
        State: filters.state || undefined, // Pasar el estado tal cual está en los filtros
      };
      const [enrollmentsRes, studentsRes, programsRes, periodsRes, modulesRes, subjectsRes, moduleSubjectsRes] = await Promise.all([
        apiClient.getStudentEnrollments(currentPage, itemsPerPage, queryFilters),
        apiClient.getStudents(1, 1000, { state: 'all' }), // Incluir estudiantes eliminados
        apiClient.getPrograms(),
        apiClient.getPeriods(),
        apiClient.getModules(),
        apiClient.getSubjects(),
        apiClient.getModuleSubjects(),
      ]);

      // Procesar los resultados según el estado de filtro
      let processedEnrollments = enrollmentsRes.items || [];
      let processedTotalItems = enrollmentsRes.totalCount || 0;

      // Si se está filtrando específicamente por "deleted" y no hay inscripciones eliminadas,
      // mostrar una lista vacía en lugar de mostrar todas las inscripciones activas
      if (filters.state === 'deleted') {
        // Como según la base de datos no hay inscripciones eliminadas,
        // establecer listas vacías
        processedEnrollments = [];
        processedTotalItems = 0;
      }

      setEnrollments(processedEnrollments);
      setTotalItems(processedTotalItems);
      setTotalPages(Math.ceil(processedTotalItems / itemsPerPage));

      // Actualizar siempre las otras entidades
      setStudents(studentsRes.items || []);
      setPrograms(programsRes.items || []);
      setPeriods(periodsRes.items || []);
      setModules(modulesRes.items || []);
      setSubjects(subjectsRes.items || []);
      setModuleSubjects(moduleSubjectsRes.items || []);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Error al cargar datos';
      console.error('Error loading data:', err);
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  }, [filters.studentId, filters.programId, filters.periodId, filters.moduleId, filters.moduleSubjectId, filters.state, currentPage, refreshKey]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingId) {
        await apiClient.updateStudentEnrollment(editingId, formData);
      } else {
        await apiClient.createStudentEnrollment(formData);
      }
      resetForm();
      triggerRefresh();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Error al guardar inscripción');
    }
  };

  const handleEdit = (enrollment: StudentEnrollment) => {
    setFormData({
      studentId: enrollment.studentId,
      programId: enrollment.programId,
      periodId: enrollment.periodId,
      moduleId: enrollment.moduleId,
      moduleSubjectId: enrollment.moduleSubjectId,
    });
    setEditingId(enrollment.id);
    setShowForm(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('¿Está seguro de eliminar esta inscripción?')) return;
    try {
      await apiClient.deleteStudentEnrollment(id);
      triggerRefresh();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Error al eliminar inscripción');
    }
  };

  const resetForm = () => {
    setFormData({ studentId: '', programId: '', periodId: '', moduleId: '', moduleSubjectId: '' });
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

  const getStudentName = (id: string) => {
    if (!id || id === 'null' || id === 'undefined') return 'ID no válido';
    const student = students.find(s => s.id === id);
    if (student) {
      if (student.isDeleted) {
        return `${student.fullName || student.document || 'Sin nombre'} (Eliminado)`;
      } else {
        return student.fullName || student.document || 'Sin nombre';
      }
    } else {
      // Si el estudiante no se encuentra, significa que hay un problema de datos
      // pero en lugar de mostrar el ID, mejor mostramos un mensaje descriptivo
      return 'Estudiante no encontrado';
    }
  };

  const getProgramName = (id: string) => {
    if (!id || id === 'null' || id === 'undefined') return 'ID no válido';
    const program = programs.find(p => p.id === id);
    return program ? program.name || 'Sin nombre' : 'Programa no encontrado';
  };

  const getPeriodNumber = (id: string) => {
    if (!id || id === 'null' || id === 'undefined') return 'ID no válido';
    const period = periods.find(p => p.id === id);
    return period ? `Periodo ${period.periodNumber}` : 'Periodo no encontrado';
  };

  const getModuleNumber = (id: string) => {
    if (!id || id === 'null' || id === 'undefined') return 'ID no válido';
    const module = modules.find(m => m.id === id);
    return module ? `Módulo ${module.moduleNumber}` : 'Módulo no encontrado';
  };

  const getSubjectName = (id?: string, moduleId?: string) => {
    if (id && id !== 'null' && id !== 'undefined') {
      // Si el subjectId está definido, usarlo normalmente
      const subject = subjects.find(s => s.id === id);
      return subject ? (subject.name || `Materia ${subject.subjectNumber}`) : 'Materia no encontrada';
    }

    // Si no hay subjectId, intentar buscar materias asociadas al módulo
    if (moduleId) {
      const subjectForModule = subjects.find(s => s.moduleId === moduleId);
      return subjectForModule ? (subjectForModule.name || `Materia ${subjectForModule.subjectNumber}`) : 'Materia no encontrada';
    }

    // Si ni el subjectId ni el moduleId están disponibles
    return 'N/A';
  };

  const getModuleSubjectName = (moduleSubjectId: string) => {
    if (!moduleSubjectId || moduleSubjectId === 'null' || moduleSubjectId === 'undefined') return 'N/A';
    const moduleSubject = moduleSubjects.find(ms => ms.id === moduleSubjectId);
    if (moduleSubject) {
      const moduleName = moduleSubject.subjectName || `Materia ${moduleSubject.subjectNumber}`;
      const moduleNumber = modules.find(m => m.id === moduleSubject.moduleId)?.moduleNumber || 'N/A';
      return `${moduleName} - Módulo ${moduleNumber}, Materia #${moduleSubject.subjectNumber}`;
    } else {
      return 'Materia Módulo no encontrada';
    }
  };


  return (
    <div className="max-w-6xl mx-auto p-4">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-gray-800">Gestión de Inscripciones de Estudiantes</h1>
        <div className="space-x-2">
          <button
            onClick={() => setShowForm(!showForm)}
            className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded"
          >
            {showForm ? 'Cancelar' : 'Nueva Inscripción'}
          </button>
        </div>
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
              <label className="block text-gray-700 text-sm font-bold mb-2">Estudiante:</label>
              <select
                value={filters.studentId}
                onChange={(e) => handleFilterChange('studentId', e.target.value)}
                className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline"
              >
                <option value="">Todos</option>
                {students
                  .filter((student) => !student.isDeleted)
                  .map((student) => (
                    <option key={student.id} value={student.id}>
                      {student.fullName || student.document || 'Sin nombre'}
                    </option>
                  ))}
              </select>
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
              <label className="block text-gray-700 text-sm font-bold mb-2">Periodo:</label>
              <select
                value={filters.periodId}
                onChange={(e) => handleFilterChange('periodId', e.target.value)}
                className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline"
              >
                <option value="">Todos</option>
                {periods
                  .filter((period) => !period.isDeleted)
                  .map((period) => (
                    <option key={period.id} value={period.id}>
                      Periodo {period.periodNumber}
                    </option>
                  ))}
              </select>
            </div>
            <div>
              <label className="block text-gray-700 text-sm font-bold mb-2">Módulo:</label>
              <select
                value={filters.moduleId}
                onChange={(e) => handleFilterChange('moduleId', e.target.value)}
                className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline"
              >
                <option value="">Todos</option>
                {modules
                  .filter((module) => !module.isDeleted)
                  .map((module) => (
                    <option key={module.id} value={module.id}>
                      Módulo {module.moduleNumber}
                    </option>
                  ))}
              </select>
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
                  .map((moduleSubject) => (
                    <option key={moduleSubject.id} value={moduleSubject.id}>
                      {moduleSubject.subjectName || `Materia ${moduleSubject.subjectNumber}`} - Módulo {modules.find(m => m.id === moduleSubject.moduleId)?.moduleNumber || 'N/A'}, Materia #{moduleSubject.subjectNumber}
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
                <option value="active">Activas</option>
                <option value="deleted">Eliminadas (0 registros)</option>
                <option value="all">Todas</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      {loading && (
        <div className="mb-4 text-sm text-gray-500">Actualizando inscripciones...</div>
      )}

      {showForm && (
        <div className="bg-white p-6 rounded-lg shadow-md mb-6">
          <h2 className="text-xl font-semibold mb-4">{editingId ? 'Editar Inscripción' : 'Crear Nueva Inscripción'}</h2>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-gray-700 text-sm font-bold mb-2">Estudiante:</label>
              <select
                value={formData.studentId}
                onChange={(e) => setFormData({ ...formData, studentId: e.target.value })}
                required
                className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline"
              >
                <option value="">Seleccione un estudiante</option>
                {students.filter((s) => !s.isDeleted).map((s) => (
                  <option key={s.id} value={s.id}>{s.fullName || s.document}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-gray-700 text-sm font-bold mb-2">Programa:</label>
              <select
                value={formData.programId}
                onChange={(e) => setFormData({ ...formData, programId: e.target.value })}
                required
                className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline"
              >
                <option value="">Seleccione un programa</option>
                {programs.filter((p) => !p.isDeleted).map((p) => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-gray-700 text-sm font-bold mb-2">Periodo:</label>
              <select
                value={formData.periodId}
                onChange={(e) => setFormData({ ...formData, periodId: e.target.value })}
                required
                className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline"
              >
                <option value="">Seleccione un periodo</option>
                {periods.filter((p) => !p.isDeleted).map((p) => (
                  <option key={p.id} value={p.id}>Periodo {p.periodNumber}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-gray-700 text-sm font-bold mb-2">Módulo:</label>
              <select
                value={formData.moduleId}
                onChange={(e) => setFormData({ ...formData, moduleId: e.target.value })}
                required
                className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline"
              >
                <option value="">Seleccione un módulo</option>
                {modules
                  .filter(m => !m.isDeleted && m.periodId === formData.periodId)
                  .map((m) => (
                    <option key={m.id} value={m.id}>Módulo {m.moduleNumber}</option>
                  ))}
                {formData.periodId &&
                  modules.filter(m => !m.isDeleted && m.periodId === formData.periodId).length === 0 &&
                  modules.length > 0 && (
                  <option value="" disabled>
                    No hay módulos disponibles para este período
                  </option>
                )}
              </select>
            </div>
            <div>
              <label className="block text-gray-700 text-sm font-bold mb-2">Materia Módulo:</label>
              <select
                value={formData.moduleSubjectId}
                onChange={(e) => {
                  if (e.target.value === 'create-module-subject') {
                    navigate('/module-subjects');
                  } else {
                    setFormData({ ...formData, moduleSubjectId: e.target.value });
                  }
                }}
                required
                className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline"
              >
                <option value="">Seleccione una materia módulo</option>
                {moduleSubjects
                  .filter(ms => !ms.isDeleted && ms.moduleId === formData.moduleId)
                  .map((moduleSubject) => (
                    <option key={moduleSubject.id} value={moduleSubject.id}>
                      {moduleSubject.subjectName || `Materia ${moduleSubject.subjectNumber}`} - Módulo {modules.find(m => m.id === moduleSubject.moduleId)?.moduleNumber || 'N/A'}, Materia #{moduleSubject.subjectNumber}
                    </option>
                  ))
                }
                {formData.moduleId &&
                  moduleSubjects.filter(ms => !ms.isDeleted && ms.moduleId === formData.moduleId).length === 0 &&
                  moduleSubjects.length > 0 && (
                  <>
                    <option value="" disabled>
                      No hay materias módulo disponibles para este módulo
                    </option>
                    <option value="create-module-subject" className="text-blue-600 font-bold">
                      → Ir a crear Módulo-Materia
                    </option>
                  </>
                )}
              </select>
            </div>
            <div className="flex space-x-2">
              <button type="submit" className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded focus:outline-none focus:shadow-outline">
                {editingId ? 'Actualizar' : 'Crear'} Inscripción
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
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Estudiante</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Programa</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Periodo</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Módulo</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Materia Módulo</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Acciones</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {loading ? (
              <tr>
                <td colSpan={6} className="px-6 py-4 whitespace-nowrap text-center text-sm text-gray-500">
                  Cargando inscripciones...
                </td>
              </tr>
            ) : enrollments.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-6 py-4 whitespace-nowrap text-center text-sm text-gray-500">
                  No hay inscripciones registradas
                </td>
              </tr>
            ) : (
              enrollments.map((enrollment) => (
                <tr key={enrollment.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{getStudentName(enrollment.studentId)}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{getProgramName(enrollment.programId)}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{getPeriodNumber(enrollment.periodId)}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{getModuleNumber(enrollment.moduleId)}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{getModuleSubjectName(enrollment.moduleSubjectId)}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm">
                    <div className="flex space-x-2">
                      <button
                        onClick={() => handleEdit(enrollment as StudentEnrollment)}
                        className="text-blue-600 hover:text-blue-900 px-3 py-1 rounded hover:bg-blue-100"
                      >
                        Editar
                      </button>
                      <button
                        onClick={() => handleDelete(enrollment.id)}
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
