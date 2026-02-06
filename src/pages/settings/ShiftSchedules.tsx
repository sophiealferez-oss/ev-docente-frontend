import { useState, useEffect, useCallback } from 'react';
import { apiClient } from '../../services/api';
import type { ShiftSchedule, Shift, CreateShiftScheduleRequest, UpdateShiftScheduleRequest, Cut, Subject, ModuleSubject } from '../../types';

export default function ShiftSchedules() {
  const [schedules, setSchedules] = useState<ShiftSchedule[]>([]);
  const [shifts, setShifts] = useState<Shift[]>([]);
  const [cuts, setCuts] = useState<Cut[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [moduleSubjects, setModuleSubjects] = useState<ModuleSubject[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [closingId, setClosingId] = useState<string | null>(null);

  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;
  const [totalPages, setTotalPages] = useState(0);
  const [totalItems, setTotalItems] = useState(0);

  const [refreshKey, setRefreshKey] = useState(0);
  const triggerRefresh = () => setRefreshKey((prev) => prev + 1);

  const defaultDate = new Date().toISOString().substring(0, 10);
  const [formData, setFormData] = useState<CreateShiftScheduleRequest>({
    shiftId: '',
    cutId: '',
    subjectOrder: 1,
    scheduledDate: defaultDate,
    classStartTime: '08:00:00',
    classEndTime: '10:00:00',
    evaluationSendMinutesBefore: 10,
  });

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const [schedulesRes, shiftsRes, cutsRes, subjectsRes, moduleSubjectsRes] = await Promise.all([
        apiClient.getShiftSchedules(currentPage, itemsPerPage),
        apiClient.getShifts(),
        apiClient.getCuts(),
        apiClient.getSubjects(),
        apiClient.getModuleSubjects(1, 1000),
      ]);
      setSchedules(schedulesRes.items || []);
      setShifts(shiftsRes.items || []);
      setCuts(cutsRes.items || []);
      setSubjects(subjectsRes.items || []);
      setModuleSubjects(moduleSubjectsRes.items || []);

      if (schedulesRes.totalCount !== undefined) {
        setTotalItems(schedulesRes.totalCount);
        setTotalPages(Math.ceil(schedulesRes.totalCount / itemsPerPage));
      } else {
        setTotalItems(0);
        setTotalPages(0);
      }

      console.log(`Loaded ${schedulesRes.items.length} schedules, ${shiftsRes.items.length} shifts, ${cutsRes.items.length} cuts, ${subjectsRes.items.length} subjects, ${moduleSubjectsRes.items.length} module subjects`);
    } catch (err: any) {
      setError(err.message || 'Error al cargar datos');
    } finally {
      setLoading(false);
    }
  }, [currentPage, refreshKey]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    console.log("⏳ Hora seleccionada:");
    console.log("Hora de inicio:", formData.classStartTime);
    console.log("Hora de fin:", formData.classEndTime);

    try {
      setError(null);
      if (editingId) {
        const updateData: UpdateShiftScheduleRequest = {
          cutId: formData.cutId || undefined,
          subjectOrder: formData.subjectOrder,
          scheduledDate: formData.scheduledDate,
          classStartTime: formData.classStartTime,
          classEndTime: formData.classEndTime,
          evaluationSendMinutesBefore: formData.evaluationSendMinutesBefore || 10,
        };
        await apiClient.updateShiftSchedule(editingId, updateData);
      } else {
        await apiClient.createShiftSchedule({
          ...formData,
          cutId: formData.cutId || undefined,
        });
      }
      setShowForm(false);
      setEditingId(null);
      setFormData({
        shiftId: '',
        cutId: '',
        subjectOrder: 1,
        scheduledDate: defaultDate,
        classStartTime: '08:00:00',
        classEndTime: '10:00:00',
        evaluationSendMinutesBefore: 10,
      });
      triggerRefresh();
    } catch (err: any) {
      setError(err.message || 'Error al guardar horario');
    }
  };

  const handleEdit = (schedule: ShiftSchedule) => {
    setEditingId(schedule.id);
    setFormData({
      shiftId: schedule.shiftId,
      cutId: schedule.cutId,
      subjectOrder: schedule.subjectOrder,
      scheduledDate: schedule.scheduledDate,
      classStartTime: schedule.classStartTime,
      classEndTime: schedule.classEndTime,
      evaluationSendMinutesBefore: schedule.evaluationSendMinutesBefore,
    });
    setShowForm(true);
  };

  const handleCancel = () => {
    setShowForm(false);
    setEditingId(null);
    setFormData({
      shiftId: '',
      cutId: '',
      subjectOrder: 1,
      scheduledDate: defaultDate,
      classStartTime: '08:00:00',
      classEndTime: '10:00:00',
      evaluationSendMinutesBefore: 10,
    });
  };

  const handleClose = async (scheduleId: string) => {
    try {
      setError(null);
      setClosingId(scheduleId);
      await apiClient.closeShiftSchedule(scheduleId);
      triggerRefresh();
    } catch (err: any) {
      setError(err.message || 'Error al cerrar el horario');
    } finally {
      setClosingId(null);
    }
  };

  if (loading && schedules.length === 0) {
    return (
      <div className="min-h-screen bg-white pt-20 px-4">
        <div className="max-w-6xl mx-auto text-center text-gray-600">Cargando horarios...</div>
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
            backgroundImage: `url('https://images.unsplash.com/photo-1434030216411-0b793f4b4173?w=1920&q=80')`,
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#030568] via-[#030568]/95 to-[#030568]/80" />

        <div className="relative z-10 max-w-6xl mx-auto px-8 py-16">
          <p className="text-[10px] md:text-xs tracking-widest text-[#facc15] uppercase mb-3">
            Programación Académica
          </p>
          <h1 className="font-display text-4xl md:text-6xl tracking-wide text-white mb-4">
            HORARIOS POR JORNADA
          </h1>
          <p className="text-white/70 text-sm max-w-2xl">
            Administra los horarios y evaluaciones programadas por jornada
          </p>

          {!showForm && (
            <button
              onClick={() => setShowForm(true)}
              className="mt-6 bg-[#030568] hover:bg-[#030568]/80 text-white font-medium py-3 px-6 rounded-lg transition-colors inline-flex items-center gap-2 cursor-pointer"
            >
              <span>+</span> Crear Nuevo Horario
            </button>
          )}
        </div>
      </div>

      <div className="max-w-6xl mx-auto">
        {/* Error */}
        {error && (
          <div className="mb-6 p-4 bg-red-900/20 border border-red-800 text-red-400 rounded-lg">
            {error}
          </div>
        )}

        {/* Formulario */}
        {showForm && (
          <div className="bg-white border border-gray-200 rounded-lg p-6 shadow-sm mb-8">
            <h2 className="text-xl font-medium text-gray-900 mb-6">
              {editingId ? 'Editar Horario' : 'Nuevo Horario'}
            </h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-gray-600 text-xs tracking-wide uppercase mb-2">Jornada:</label>
                  <select
                    value={formData.shiftId}
                    onChange={(e) => setFormData({ ...formData, shiftId: e.target.value })}
                    required
                    disabled={!!editingId}
                    className="w-full bg-gray-50 border border-gray-300 rounded-lg py-2.5 px-4 text-gray-900 text-sm focus:outline-none focus:border-[#030568] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <option value="">Seleccione una jornada</option>
                    {shifts.map((shift) => (
                      <option key={shift.id} value={shift.id}>
                        {shift.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-gray-600 text-xs tracking-wide uppercase mb-2">Corte Académico:</label>
                  <select
                    value={formData.cutId ?? ''}
                    onChange={(e) => setFormData({ ...formData, cutId: e.target.value })}
                    className="w-full bg-gray-50 border border-gray-300 rounded-lg py-2.5 px-4 text-gray-900 text-sm focus:outline-none focus:border-[#030568] transition-colors"
                  >
                    <option value="">Usar corte vigente</option>
                    {cuts.map((cut) => {
                      const moduleSubject = moduleSubjects.find(ms => ms.id === cut.moduleSubjectId);
                      let subjectName = `Corte ${cut.cutNumber} - Materia ID: ${cut.moduleSubjectId.substring(0, 8)}`;

                      if (moduleSubject) {
                        const subject = subjects.find(s => s.id === moduleSubject.subjectId);
                        if (subject && subject.name && subject.name.trim() !== '') {
                          subjectName = `Corte ${cut.cutNumber} - ${subject.name}`;
                        } else {
                          subjectName = `Corte ${cut.cutNumber} - Materia ${moduleSubject.subjectNumber || 'N/A'}`;
                        }
                      }
                      return (
                        <option key={cut.id} value={cut.id}>
                          {subjectName}
                        </option>
                      );
                    })}
                  </select>
                  <small className="text-gray-500 text-xs mt-1 block">
                    Si no seleccionas un corte, se usará el corte vigente del sistema
                  </small>
                </div>

                <div>
                  <label className="block text-gray-600 text-xs tracking-wide uppercase mb-2">Fecha Programada:</label>
                  <input
                    type="date"
                    value={formData.scheduledDate}
                    onChange={(e) => setFormData({ ...formData, scheduledDate: e.target.value })}
                    required
                    className="w-full bg-gray-50 border border-gray-300 rounded-lg py-2.5 px-4 text-gray-900 text-sm focus:outline-none focus:border-[#030568] transition-colors"
                  />
                </div>

                <div>
                  <label className="block text-gray-600 text-xs tracking-wide uppercase mb-2">Orden de Materia:</label>
                  <input
                    type="number"
                    min="1"
                    max="2"
                    value={formData.subjectOrder}
                    onChange={(e) => setFormData({ ...formData, subjectOrder: parseInt(e.target.value) || 1 })}
                    required
                    className="w-full bg-gray-50 border border-gray-300 rounded-lg py-2.5 px-4 text-gray-900 text-sm focus:outline-none focus:border-[#030568] transition-colors"
                  />
                  <small className="text-gray-500 text-xs mt-1 block">
                    Solo valores 1 o 2 (cada módulo tiene 2 materias)
                  </small>
                </div>

                <div>
                  <label className="block text-gray-600 text-xs tracking-wide uppercase mb-2">Hora de Inicio:</label>
                  <input
                    type="time"
                    value={formData.classStartTime ? formData.classStartTime.substring(0, 5) : '08:00'}
                    onChange={(e) => setFormData({ ...formData, classStartTime: e.target.value + ':00' })}
                    required
                    className="w-full bg-gray-50 border border-gray-300 rounded-lg py-2.5 px-4 text-gray-900 text-sm focus:outline-none focus:border-[#030568] transition-colors"
                  />
                </div>

                <div>
                  <label className="block text-gray-600 text-xs tracking-wide uppercase mb-2">Hora de Fin:</label>
                  <input
                    type="time"
                    value={formData.classEndTime ? formData.classEndTime.substring(0, 5) : '10:00'}
                    onChange={(e) => setFormData({ ...formData, classEndTime: e.target.value + ':00' })}
                    required
                    className="w-full bg-gray-50 border border-gray-300 rounded-lg py-2.5 px-4 text-gray-900 text-sm focus:outline-none focus:border-[#030568] transition-colors"
                  />
                </div>

                <div>
                  <label className="block text-gray-600 text-xs tracking-wide uppercase mb-2">Minutos Antes de Clase:</label>
                  <input
                    type="number"
                    min="5"
                    max="10"
                    value={formData.evaluationSendMinutesBefore || 10}
                    onChange={(e) => setFormData({ ...formData, evaluationSendMinutesBefore: parseInt(e.target.value) || 10 })}
                    required
                    className="w-full bg-gray-50 border border-gray-300 rounded-lg py-2.5 px-4 text-gray-900 text-sm focus:outline-none focus:border-[#030568] transition-colors"
                  />
                  <small className="text-gray-500 text-xs mt-1 block">
                    Para enviar evaluación (entre 5 y 10 minutos)
                  </small>
                </div>
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="submit"
                  className="bg-[#030568] hover:bg-[#030568]/80 text-white font-medium py-2.5 px-6 rounded-lg transition-colors cursor-pointer"
                >
                  {editingId ? 'Actualizar' : 'Crear'}
                </button>
                <button
                  type="button"
                  onClick={handleCancel}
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
          <div className="overflow-x-auto">
            <table className="min-w-full">
              <thead>
                <tr className="border-b border-gray-200">
                  <th className="px-6 py-4 text-left text-xs font-medium text-gray-600 uppercase tracking-wider">Jornada</th>
                  <th className="px-6 py-4 text-left text-xs font-medium text-gray-600 uppercase tracking-wider">Corte</th>
                  <th className="px-6 py-4 text-left text-xs font-medium text-gray-600 uppercase tracking-wider">Orden</th>
                  <th className="px-6 py-4 text-left text-xs font-medium text-gray-600 uppercase tracking-wider">Fecha</th>
                  <th className="px-6 py-4 text-left text-xs font-medium text-gray-600 uppercase tracking-wider">Inicio</th>
                  <th className="px-6 py-4 text-left text-xs font-medium text-gray-600 uppercase tracking-wider">Fin</th>
                  <th className="px-6 py-4 text-left text-xs font-medium text-gray-600 uppercase tracking-wider">Estado</th>
                  <th className="px-6 py-4 text-left text-xs font-medium text-gray-600 uppercase tracking-wider">Cierre</th>
                  <th className="px-6 py-4 text-left text-xs font-medium text-gray-600 uppercase tracking-wider">Min. Antes</th>
                  <th className="px-6 py-4 text-left text-xs font-medium text-gray-600 uppercase tracking-wider">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {schedules.length === 0 ? (
                  <tr>
                    <td colSpan={10} className="px-6 py-8 text-center text-sm text-gray-500">
                      No hay horarios registrados
                    </td>
                  </tr>
                ) : (
                  schedules.map((schedule) => (
                    <tr key={schedule.id} className="border-b border-gray-200 hover:bg-gray-100 transition-colors">
                      <td className="px-6 py-4 text-sm text-gray-900">{schedule.shiftName}</td>
                      <td className="px-6 py-4 text-sm text-gray-600">
                        {(() => {
                          const cut = cuts.find(c => c.id === schedule.cutId);
                          if (!cut) {
                            return `Corte ${schedule.cutNumber || 'N/A'} - No encontrado`;
                          }
                          const moduleSubject = moduleSubjects.find(ms => ms.id === cut.moduleSubjectId);
                          let subjectName = `Corte ${schedule.cutNumber || 'N/A'}`;

                          if (moduleSubject) {
                            const subject = subjects.find(s => s.id === moduleSubject.subjectId);
                            if (subject && subject.name && subject.name.trim() !== '') {
                              subjectName = `${subjectName} - ${subject.name}`;
                            } else {
                              subjectName = `${subjectName} - Materia ${moduleSubject.subjectNumber || 'N/A'}`;
                            }
                          }
                          return subjectName;
                        })()}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-600">{schedule.subjectOrder}</td>
                      <td className="px-6 py-4 text-sm text-gray-600">
                        {(() => {
                          if (!schedule.scheduledDate) return '—';
                          const [year, month, day] = schedule.scheduledDate.split('-');
                          return new Date(parseInt(year), parseInt(month) - 1, parseInt(day)).toLocaleDateString();
                        })()}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-600">{schedule.classStartTime ? schedule.classStartTime.substring(0, 5) : '—'}</td>
                      <td className="px-6 py-4 text-sm text-gray-600">{schedule.classEndTime ? schedule.classEndTime.substring(0, 5) : '—'}</td>
                      <td className="px-6 py-4 text-sm">
                        <span className={`px-2.5 py-1 inline-flex text-xs font-medium rounded-full ${
                          schedule.isClosed
                            ? 'bg-red-500/20 text-red-400'
                            : 'bg-green-500/20 text-green-400'
                        }`}>
                          {schedule.isClosed ? 'Cerrado' : 'Abierto'}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-600">
                        {schedule.closedAt ? new Date(schedule.closedAt).toLocaleString() : '—'}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-600">{schedule.evaluationSendMinutesBefore}</td>
                      <td className="px-6 py-4 text-sm">
                        <div className="flex gap-3">
                          <button
                            onClick={() => handleEdit(schedule)}
                            className="text-blue-500 hover:text-blue-400 transition-colors inline-flex items-center gap-1.5 cursor-pointer"
                          >
                            <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                              <path d="M13.586 3.586a2 2 0 112.828 2.828l-.793.793-2.828-2.828.793-.793zM11.379 5.793L3 14.172V17h2.828l8.38-8.379-2.83-2.828z" />
                            </svg>
                            Editar
                          </button>
                          {!schedule.isClosed && (
                            <button
                              onClick={() => handleClose(schedule.id)}
                              disabled={closingId === schedule.id}
                              className="text-green-500 hover:text-green-400 transition-colors inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                              <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                                <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                              </svg>
                              {closingId === schedule.id ? 'Cerrando...' : 'Cerrar'}
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Paginación */}
        <div className="mt-6 flex items-center justify-between bg-white border border-gray-200 rounded-lg p-4">
          <div className="text-sm text-gray-600">
            Mostrando <span className="font-medium text-gray-900">{(currentPage - 1) * itemsPerPage + 1}</span> a <span className="font-medium text-gray-900">{Math.min(currentPage * itemsPerPage, totalItems)}</span> de{' '}
            <span className="font-medium text-gray-900">{totalItems}</span> resultados
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
              disabled={currentPage === 1}
              className={`px-4 py-2 rounded-lg font-medium transition-colors cursor-pointer ${
                currentPage === 1
                  ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                  : 'bg-[#030568] hover:bg-[#030568]/80 text-white'
              }`}
            >
              Anterior
            </button>

            <span className="px-4 py-2 text-sm text-gray-600">
              Página <span className="text-gray-900 font-medium">{currentPage}</span> de <span className="text-gray-900 font-medium">{totalPages}</span>
            </span>

            <button
              onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
              disabled={currentPage === totalPages || totalPages === 0}
              className={`px-4 py-2 rounded-lg font-medium transition-colors cursor-pointer ${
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
