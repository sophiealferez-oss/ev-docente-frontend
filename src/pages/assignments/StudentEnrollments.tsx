import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiClient } from '../../services/api';
import type { StudentEnrollment, Student, Program, Period, Module, ModuleSubject, CreateStudentEnrollmentRequest, Shift, StudentShift } from '../../types';

export default function StudentEnrollments() {
  const navigate = useNavigate();
  const [enrollments, setEnrollments] = useState<StudentEnrollment[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [programs, setPrograms] = useState<Program[]>([]);
  const [periods, setPeriods] = useState<Period[]>([]);
  const [modules, setModules] = useState<Module[]>([]);
  const [moduleSubjects, setModuleSubjects] = useState<ModuleSubject[]>([]);
  const [shifts, setShifts] = useState<Shift[]>([]);
  const [studentShifts, setStudentShifts] = useState<StudentShift[]>([]);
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
  const itemsPerPage = 20;
  const [formData, setFormData] = useState<CreateStudentEnrollmentRequest>({
    studentId: '',
    programId: '',
    periodId: '',
    moduleId: '',
    moduleSubjectId: '',
  });

  const [selectedStudentShiftId, setSelectedStudentShiftId] = useState<string>('');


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
        State: filters.state || undefined,
      };
      const [enrollmentsRes, studentsRes, programsRes, periodsRes, modulesRes, moduleSubjectsRes, shiftsRes, studentShiftsRes] = await Promise.all([
        apiClient.getStudentEnrollments(currentPage, itemsPerPage, queryFilters),
        apiClient.getStudents(1, 1000, { state: 'all' }),
        apiClient.getPrograms(),
        apiClient.getPeriods(),
        apiClient.getModules(),
        apiClient.getModuleSubjects(),
        apiClient.getShifts(),
        apiClient.getStudentShifts(),
      ]);

      let processedEnrollments = enrollmentsRes.items || [];
      let processedTotalItems = enrollmentsRes.totalCount || 0;

      if (filters.state === 'deleted') {
        processedEnrollments = [];
        processedTotalItems = 0;
      }

      setEnrollments(processedEnrollments);
      setTotalItems(processedTotalItems);
      setTotalPages(Math.ceil(processedTotalItems / itemsPerPage));

      setStudents(studentsRes.items || []);
      setPrograms(programsRes.items || []);
      setPeriods(periodsRes.items || []);
      setModules(modulesRes.items || []);
      setModuleSubjects(moduleSubjectsRes.items || []);
      setShifts(shiftsRes.items || []);
      setStudentShifts(studentShiftsRes.items || []);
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
        // Para actualizaciones, usamos el método estándar
        await apiClient.updateStudentEnrollment(editingId, formData);
      } else {
        // Para creaciones, necesitamos manejar la posibilidad de enviar también el studentShiftId
        // Solo enviamos studentShiftId si el ID seleccionado es válido (existe y no está eliminado)
        const validStudentShift = studentShifts.find(ss =>
          ss.id === selectedStudentShiftId &&
          ss.studentId === formData.studentId
        );

        // Creamos el objeto de inscripción con los campos estándar
        const enrollmentData = {
          studentId: formData.studentId,
          programId: formData.programId,
          periodId: formData.periodId,
          moduleId: formData.moduleId,
          moduleSubjectId: formData.moduleSubjectId,
          // Agregamos el studentShiftId si se ha seleccionado una relación válida
          ...(validStudentShift && { studentShiftId: selectedStudentShiftId })
        };

        // Enviamos la inscripción al backend
        await apiClient.createStudentEnrollment(enrollmentData);
      }
      resetForm();
      // Limpiar también la selección de estudiante-turno
      setSelectedStudentShiftId('');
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
    setSelectedStudentShiftId('');
    setEditingId(null);
    setShowForm(false);
  };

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

  const getStudentShiftName = (studentId: string) => {
    if (!studentId || studentId === 'null' || studentId === 'undefined') return 'N/A';
    // First try to get shift from the student's shiftId property
    const student = students.find(s => s.id === studentId);
    if (student && student.shiftId) {
      const shift = shifts.find(shift => shift.id === student.shiftId);
      return shift ? shift.name : 'Turno no encontrado';
    }

    // If not found in student object, try to find in studentShifts relationship
    const studentShift = studentShifts.find(ss => ss.studentId === studentId);
    if (studentShift) {
      const shift = shifts.find(shift => shift.id === studentShift.shiftId);
      return shift ? shift.name : 'Turno no encontrado';
    }

    return 'Sin turno';
  };

  if (loading && enrollments.length === 0) {
    return (
      <div className="min-h-screen bg-white pt-20 px-4">
        <div className="max-w-6xl mx-auto text-center text-gray-600">Cargando inscripciones...</div>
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
            backgroundImage: `url('https://images.unsplash.com/photo-1523240795612-9a054b0db644?w=1920&q=80')`,
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#030568] via-[#030568]/95 to-[#030568]/80" />

        <div className="relative z-10 max-w-6xl mx-auto px-8 py-16">
          <p className="text-[10px] md:text-xs tracking-widest text-[#facc15] uppercase mb-3">
            Gestión Académica
          </p>
          <h1 className="font-display text-4xl md:text-6xl tracking-wide text-white mb-4">
            INSCRIPCIONES DE ESTUDIANTES
          </h1>
          <p className="text-white/70 text-sm max-w-2xl">
            Administra las inscripciones de estudiantes a programas, períodos y materias
          </p>

          {!showForm && (
            <button
              onClick={() => setShowForm(true)}
              className="mt-6 bg-[#030568] hover:bg-[#030568]/80 text-white font-medium py-3 px-6 rounded-lg transition-colors inline-flex items-center gap-2 cursor-pointer"
            >
              <span>+</span> Nueva Inscripción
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
                <label className="block text-gray-600 text-xs tracking-wide uppercase mb-2">Estudiante:</label>
                <select
                  value={filters.studentId}
                  onChange={(e) => handleFilterChange('studentId', e.target.value)}
                  className="w-full bg-gray-50 border border-gray-300 rounded-lg py-2.5 px-4 text-gray-900 text-sm focus:outline-none focus:border-[#030568] transition-colors"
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
                <label className="block text-gray-600 text-xs tracking-wide uppercase mb-2">Programa:</label>
                <select
                  value={filters.programId}
                  onChange={(e) => handleFilterChange('programId', e.target.value)}
                  className="w-full bg-gray-50 border border-gray-300 rounded-lg py-2.5 px-4 text-gray-900 text-sm focus:outline-none focus:border-[#030568] transition-colors"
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
                <label className="block text-gray-600 text-xs tracking-wide uppercase mb-2">Periodo:</label>
                <select
                  value={filters.periodId}
                  onChange={(e) => handleFilterChange('periodId', e.target.value)}
                  className="w-full bg-gray-50 border border-gray-300 rounded-lg py-2.5 px-4 text-gray-900 text-sm focus:outline-none focus:border-[#030568] transition-colors"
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
                <label className="block text-gray-600 text-xs tracking-wide uppercase mb-2">Módulo:</label>
                <select
                  value={filters.moduleId}
                  onChange={(e) => handleFilterChange('moduleId', e.target.value)}
                  className="w-full bg-gray-50 border border-gray-300 rounded-lg py-2.5 px-4 text-gray-900 text-sm focus:outline-none focus:border-[#030568] transition-colors"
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
                <label className="block text-gray-600 text-xs tracking-wide uppercase mb-2">Materia Módulo:</label>
                <select
                  value={filters.moduleSubjectId}
                  onChange={(e) => handleFilterChange('moduleSubjectId', e.target.value)}
                  className="w-full bg-gray-50 border border-gray-300 rounded-lg py-2.5 px-4 text-gray-900 text-sm focus:outline-none focus:border-[#030568] transition-colors"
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
                <label className="block text-gray-600 text-xs tracking-wide uppercase mb-2">Estado:</label>
                <select
                  value={filters.state}
                  onChange={(e) => handleFilterChange('state', e.target.value)}
                  className="w-full bg-gray-50 border border-gray-300 rounded-lg py-2.5 px-4 text-gray-900 text-sm focus:outline-none focus:border-[#030568] transition-colors"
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

        {/* Formulario */}
        {showForm && (
          <div className="bg-white border border-gray-200 rounded-lg p-6 shadow-sm mb-8">
            <h2 className="text-xl font-medium text-gray-900 mb-6">
              {editingId ? 'Editar Inscripción' : 'Nueva Inscripción'}
            </h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-gray-600 text-xs tracking-wide uppercase mb-2">Estudiante:</label>
                <select
                  value={formData.studentId}
                  onChange={(e) => setFormData({ ...formData, studentId: e.target.value })}
                  required
                  className="w-full bg-gray-50 border border-gray-300 rounded-lg py-2.5 px-4 text-gray-900 text-sm focus:outline-none focus:border-[#030568] transition-colors"
                >
                  <option value="">Seleccione un estudiante</option>
                  {students.filter((s) => !s.isDeleted).map((s) => (
                    <option key={s.id} value={s.id}>{s.fullName || s.document}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-gray-600 text-xs tracking-wide uppercase mb-2">Estudiante Jornada:</label>
                <select
                  value={selectedStudentShiftId}
                  onChange={(e) => {
                    setSelectedStudentShiftId(e.target.value);
                  }}
                  className="w-full bg-gray-50 border border-gray-300 rounded-lg py-2.5 px-4 text-gray-900 text-sm focus:outline-none focus:border-[#030568] transition-colors"
                >
                  <option value="">Sin jornada asignada</option>
                  {studentShifts
                    .filter(ss => ss.studentId === formData.studentId && !shifts.find(shift => shift.id === ss.shiftId)?.isDeleted)
                    .map((ss) => {
                      const shift = shifts.find(shift => shift.id === ss.shiftId);
                      const student = students.find(s => s.id === ss.studentId);
                      return (
                        <option key={ss.id} value={ss.id}>
                          {student?.fullName || student?.document} - {shift?.name}
                        </option>
                      );
                    })}
                </select>
              </div>
              <div>
                <label className="block text-gray-600 text-xs tracking-wide uppercase mb-2">Programa:</label>
                <select
                  value={formData.programId}
                  onChange={(e) => setFormData({ ...formData, programId: e.target.value })}
                  required
                  className="w-full bg-gray-50 border border-gray-300 rounded-lg py-2.5 px-4 text-gray-900 text-sm focus:outline-none focus:border-[#030568] transition-colors"
                >
                  <option value="">Seleccione un programa</option>
                  {programs.filter((p) => !p.isDeleted).map((p) => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-gray-600 text-xs tracking-wide uppercase mb-2">Periodo:</label>
                <select
                  value={formData.periodId}
                  onChange={(e) => setFormData({ ...formData, periodId: e.target.value })}
                  required
                  className="w-full bg-gray-50 border border-gray-300 rounded-lg py-2.5 px-4 text-gray-900 text-sm focus:outline-none focus:border-[#030568] transition-colors"
                >
                  <option value="">Seleccione un periodo</option>
                  {periods.filter((p) => !p.isDeleted).map((p) => (
                    <option key={p.id} value={p.id}>Periodo {p.periodNumber}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-gray-600 text-xs tracking-wide uppercase mb-2">Módulo:</label>
                <select
                  value={formData.moduleId}
                  onChange={(e) => setFormData({ ...formData, moduleId: e.target.value })}
                  required
                  className="w-full bg-gray-50 border border-gray-300 rounded-lg py-2.5 px-4 text-gray-900 text-sm focus:outline-none focus:border-[#030568] transition-colors"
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
                <label className="block text-gray-600 text-xs tracking-wide uppercase mb-2">Materia Módulo:</label>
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
                  className="w-full bg-gray-50 border border-gray-300 rounded-lg py-2.5 px-4 text-gray-900 text-sm focus:outline-none focus:border-[#030568] transition-colors"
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
                      <option value="create-module-subject" className="text-[#030568] font-bold">
                        → Ir a crear Materias por módulo
                      </option>
                    </>
                  )}
                </select>
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="submit"
                  className="bg-[#030568] hover:bg-[#030568]/80 text-white font-medium py-2.5 px-6 rounded-lg transition-colors cursor-pointer"
                >
                  {editingId ? 'Actualizar' : 'Crear'} Inscripción
                </button>
                <button
                  type="button"
                  onClick={resetForm}
                  className="bg-gray-700 hover:bg-gray-600 text-gray-900 font-medium py-2.5 px-6 rounded-lg transition-colors cursor-pointer"
                >
                  Cancelar
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Tabla */}
        <div className="bg-white border border-gray-200 rounded-lg overflow-hidden shadow-sm">
          <table className="min-w-full">
            <thead>
              <tr className="border-b border-gray-200">
                <th className="px-6 py-4 text-left text-xs font-medium text-gray-600 uppercase tracking-wider">Estudiante</th>
                <th className="px-6 py-4 text-left text-xs font-medium text-gray-600 uppercase tracking-wider">Turno</th>
                <th className="px-6 py-4 text-left text-xs font-medium text-gray-600 uppercase tracking-wider">Programa</th>
                <th className="px-6 py-4 text-left text-xs font-medium text-gray-600 uppercase tracking-wider">Periodo</th>
                <th className="px-6 py-4 text-left text-xs font-medium text-gray-600 uppercase tracking-wider">Módulo</th>
                <th className="px-6 py-4 text-left text-xs font-medium text-gray-600 uppercase tracking-wider">Materia Módulo</th>
                <th className="px-6 py-4 text-left text-xs font-medium text-gray-600 uppercase tracking-wider">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {loading && enrollments.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-8 text-center text-sm text-gray-500">
                    Cargando inscripciones...
                  </td>
                </tr>
              ) : enrollments.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-8 text-center text-sm text-gray-500">
                    No hay inscripciones registradas
                  </td>
                </tr>
              ) : (
                enrollments.map((enrollment) => (
                  <tr key={enrollment.id} className="border-b border-gray-200 hover:bg-gray-100 transition-colors">
                    <td className="px-6 py-4 text-sm text-gray-900">{getStudentName(enrollment.studentId)}</td>
                    <td className="px-6 py-4 text-sm text-gray-900">{getStudentShiftName(enrollment.studentId)}</td>
                    <td className="px-6 py-4 text-sm text-gray-900">{getProgramName(enrollment.programId)}</td>
                    <td className="px-6 py-4 text-sm text-gray-900">{getPeriodNumber(enrollment.periodId)}</td>
                    <td className="px-6 py-4 text-sm text-gray-900">{getModuleNumber(enrollment.moduleId)}</td>
                    <td className="px-6 py-4 text-sm text-gray-900">{getModuleSubjectName(enrollment.moduleSubjectId)}</td>
                    <td className="px-6 py-4 text-sm">
                      <div className="flex gap-3">
                        <button
                          onClick={() => handleEdit(enrollment as StudentEnrollment)}
                          className="text-blue-500 hover:text-blue-400 transition-colors inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                            <path d="M13.586 3.586a2 2 0 112.828 2.828l-.793.793-2.828-2.828.793-.793zM11.379 5.793L3 14.172V17h2.828l8.38-8.379-2.83-2.828z" />
                          </svg>
                          Editar
                        </button>
                        <button
                          onClick={() => handleDelete(enrollment.id)}
                          className="text-red-500 hover:text-red-400 transition-colors inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd" />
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
