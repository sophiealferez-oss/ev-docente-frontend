import { useState, useEffect, useCallback } from 'react';
import { apiClient } from '../../services/api';
import type { StudentShift, Student, Shift, CreateStudentShiftRequest } from '../../types';
import { useDebounce } from '../../hooks/useDebounce';

export default function StudentShifts() {
  const [studentShifts, setStudentShifts] = useState<StudentShift[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [shifts, setShifts] = useState<Shift[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const filterDefaults = {
    search: '',
    studentId: '',
    shiftId: '',
  };
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 13;
  const [totalPages, setTotalPages] = useState(0);
  const [totalItems, setTotalItems] = useState(0);
  const [filters, setFilters] = useState(filterDefaults);
  const handleFilterChange = (key: keyof typeof filterDefaults, value: string) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
    setCurrentPage(1);
  };
  const debouncedSearch = useDebounce(filters.search, 400);
  const debouncedStudentId = useDebounce(filters.studentId, 400);
  const debouncedShiftId = useDebounce(filters.shiftId, 400);
  const [refreshKey, setRefreshKey] = useState(0);
  const triggerRefresh = () => setRefreshKey((prev) => prev + 1);
  const [formData, setFormData] = useState<CreateStudentShiftRequest>({
    studentId: '',
    shiftId: '',
  });

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const queryFilters: Record<string, string | number | boolean | undefined> = {};

      if (debouncedSearch && debouncedSearch.trim()) {
        queryFilters.Search = debouncedSearch.trim();
      }

      if (debouncedStudentId && debouncedStudentId.trim()) {
        queryFilters.StudentId = debouncedStudentId.trim();
      }

      if (debouncedShiftId && debouncedShiftId.trim()) {
        queryFilters.ShiftId = debouncedShiftId.trim();
      }

      const [studentShiftsResponse, studentsResponse, shiftsResponse] = await Promise.all([
        apiClient.getStudentShifts(currentPage, itemsPerPage, queryFilters),
        apiClient.getStudents(),
        apiClient.getShifts(),
      ]);
      setStudentShifts(studentShiftsResponse.items || []);
      const initialStudents = studentsResponse.items || [];
      setStudents(initialStudents);

      // Ensure we have student records for all studentShifts shown in the current page.
      // Sometimes the students list is paginated and the related student may be outside the first page.
      try {
        const missingIds = (studentShiftsResponse.items || [])
          .map((ss: any) => ss.studentId)
          .filter((id: string | undefined) => !!id && !initialStudents.some((s) => s.id === id));

        const uniqueMissing = Array.from(new Set(missingIds));
        if (uniqueMissing.length > 0) {
          const fetchedMissing = await Promise.all(
            uniqueMissing.map((id) => apiClient.getStudent(id).catch(() => null))
          );
          const validFetched = fetchedMissing.filter(Boolean) as Student[];
          if (validFetched.length > 0) {
            setStudents((prev) => [...prev, ...validFetched]);
          }
        }
      } catch (err) {
        console.warn('No se pudieron obtener estudiantes faltantes', err);
      }
      setShifts(shiftsResponse.items || []);

      if (studentShiftsResponse.totalCount !== undefined) {
        setTotalItems(studentShiftsResponse.totalCount);
        setTotalPages(Math.ceil(studentShiftsResponse.totalCount / itemsPerPage));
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
  }, [debouncedSearch, debouncedStudentId, debouncedShiftId, currentPage, refreshKey]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiClient.createStudentShift(formData);
      setFormData({
        studentId: '',
        shiftId: '',
      });
      setShowForm(false);
      triggerRefresh();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Error al crear relación estudiante-turno');
    }
  };

  if (loading && studentShifts.length === 0) {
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
            backgroundImage: `url('https://www.shutterstock.com/image-photo/high-school-graduates-silhouetted-sunset-260nw-2605092973.jpg')`,
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#030568] via-[#030568]/95 to-[#030568]/80" />

        <div className="relative z-10 max-w-6xl mx-auto px-8 py-16">
          <p className="text-[10px] md:text-xs tracking-widest text-[#facc15] uppercase mb-3">
            Configuración del Sistema
          </p>
          <h1 className="font-display text-4xl md:text-6xl tracking-wide text-white mb-4">
            ESTUDIANTES POR JORNADA
          </h1>
          <p className="text-white/70 text-sm max-w-2xl">
            Administra las relaciones entre estudiantes y jornadas académicas
          </p>

          {!showForm && (
            <button
              onClick={() => setShowForm(true)}
              className="mt-6 bg-[#030568] hover:bg-[#030568]/80 text-white font-medium py-3 px-6 rounded-lg transition-colors inline-flex items-center gap-2 cursor-pointer"
            >
              <span>+</span> Nueva Relación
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
                  placeholder="Buscar por ID"
                  className="w-full bg-gray-50 border border-gray-300 rounded-lg py-2.5 px-4 text-gray-900 text-sm placeholder-gray-400 focus:outline-none focus:border-[#030568] transition-colors"
                />
              </div>
              <div>
                <label className="block text-gray-600 text-xs tracking-wide uppercase mb-2">Estudiante:</label>
                <select
                  value={filters.studentId}
                  onChange={(e) => handleFilterChange('studentId', e.target.value)}
                  className="w-full bg-gray-50 border border-gray-300 rounded-lg py-2.5 px-4 text-gray-900 text-sm focus:outline-none focus:border-[#030568] transition-colors"
                >
                  <option value="">Todos</option>
                  {students
                    .filter((student) => !student.isDeleted && student.document)
                    .map((student) => (
                      <option key={student.id} value={student.id}>
                        {student.fullName || student.document}
                      </option>
                    ))}
                </select>
              </div>
              <div>
                <label className="block text-gray-600 text-xs tracking-wide uppercase mb-2">Jornada:</label>
                <select
                  value={filters.shiftId}
                  onChange={(e) => handleFilterChange('shiftId', e.target.value)}
                  className="w-full bg-gray-50 border border-gray-300 rounded-lg py-2.5 px-4 text-gray-900 text-sm focus:outline-none focus:border-[#030568] transition-colors"
                >
                  <option value="">Todas</option>
                  {shifts
                    .filter((shift) => !shift.isDeleted)
                    .map((shift) => (
                      <option key={shift.id} value={shift.id}>
                        {shift.name}
                      </option>
                    ))}
                </select>
              </div>
            </div>
          </div>
        </div>

        {loading && (
          <div className="mb-4 text-sm text-gray-500">Actualizando relaciones...</div>
        )}

        {/* Formulario */}
        {showForm && (
          <div className="bg-white border border-gray-200 rounded-lg p-6 shadow-sm mb-8">
            <h2 className="text-xl font-medium text-gray-900 mb-6">Nueva Relación Estudiante-Jornada</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-gray-600 text-xs tracking-wide uppercase mb-2">Estudiante:</label>
                <select
                  value={formData.studentId}
                  onChange={(e) => setFormData({ ...formData, studentId: e.target.value })}
                  required
                  className="w-full bg-gray-50 border border-gray-300 rounded-lg py-2.5 px-4 text-gray-900 text-sm focus:outline-none focus:border-[#030568] transition-colors"
                >
                  <option value="">Seleccione un estudiante</option>
                  {students
                    .filter((student) => !student.isDeleted && student.document)
                    .map((student) => (
                      <option key={student.id} value={student.id}>
                        {student.fullName || student.document}
                      </option>
                    ))}
                </select>
              </div>
              <div>
                <label className="block text-gray-600 text-xs tracking-wide uppercase mb-2">Jornada:</label>
                <select
                  value={formData.shiftId}
                  onChange={(e) => setFormData({ ...formData, shiftId: e.target.value })}
                  required
                  className="w-full bg-gray-50 border border-gray-300 rounded-lg py-2.5 px-4 text-gray-900 text-sm focus:outline-none focus:border-[#030568] transition-colors"
                >
                  <option value="">Seleccione una jornada</option>
                  {shifts
                    .filter((shift) => !shift.isDeleted)
                    .map((shift) => (
                      <option key={shift.id} value={shift.id}>
                        {shift.name}
                      </option>
                    ))}
                </select>
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  onClick={(e) => {
                    e.preventDefault();
                    handleSubmit(e);
                  }}
                  className="bg-[#030568] hover:bg-[#030568]/80 text-white font-medium py-2.5 px-6 rounded-lg transition-colors cursor-pointer"
                >
                  Crear Relación
                </button>
                <button
                  onClick={() => setShowForm(false)}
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
          <div className="overflow-x-auto">
            <table className="min-w-full">
              <thead>
                <tr className="border-b border-gray-200">
                  <th className="px-6 py-4 text-left text-xs font-medium text-gray-600 uppercase tracking-wider">ID Relación</th>
                  <th className="px-6 py-4 text-left text-xs font-medium text-gray-600 uppercase tracking-wider">ID Estudiante</th>
                  <th className="px-6 py-4 text-left text-xs font-medium text-gray-600 uppercase tracking-wider">Nombre Estudiante</th>
                  <th className="px-6 py-4 text-left text-xs font-medium text-gray-600 uppercase tracking-wider">ID Jornada</th>
                  <th className="px-6 py-4 text-left text-xs font-medium text-gray-600 uppercase tracking-wider">Nombre Jornada</th>
                </tr>
              </thead>
              <tbody>
                {loading && studentShifts.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-6 py-8 text-center text-sm text-gray-500">
                      Cargando relaciones...
                    </td>
                  </tr>
                ) : studentShifts.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-6 py-8 text-center text-sm text-gray-500">
                      No hay relaciones estudiante-jornada registradas
                    </td>
                  </tr>
                ) : (
                  studentShifts.map((studentShift) => {
                    // More robust student lookup with trimmed IDs to handle potential whitespace issues
                    const student = students.find(s =>
                      s.id?.trim().toLowerCase() === studentShift.studentId?.trim().toLowerCase()
                    );

                    const shift = shifts.find(s =>
                      s.id?.trim().toLowerCase() === studentShift.shiftId?.trim().toLowerCase()
                    );

                    return (
                      <tr key={studentShift.id} className="border-b border-gray-200 hover:bg-gray-100 transition-colors">
                        <td className="px-6 py-4 text-sm text-gray-900">{studentShift.id}</td>
                        <td className="px-6 py-4 text-sm text-gray-900">{student?.id || studentShift.studentId}</td>
                        <td className="px-6 py-4 text-sm text-gray-900">{student?.fullName || student?.document || 'Nombre no disponible'}</td>
                        <td className="px-6 py-4 text-sm text-gray-900">{shift?.id || studentShift.shiftId}</td>
                        <td className="px-6 py-4 text-sm text-gray-900">{shift?.name || 'Sin jornada'}</td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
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
