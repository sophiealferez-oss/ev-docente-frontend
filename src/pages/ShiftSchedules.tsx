import { useState, useEffect, useCallback } from 'react';
import { apiClient } from '../services/api';
import type { ShiftSchedule, Shift, CreateShiftScheduleRequest, UpdateShiftScheduleRequest, Cut, Subject, ModuleSubject } from '../types';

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

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10; // Mostrar 10 por página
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
        apiClient.getShiftSchedules(currentPage, itemsPerPage), // Usar paginación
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

      // Actualizar la información de paginación
      if (schedulesRes.totalCount !== undefined) {
        setTotalItems(schedulesRes.totalCount);
        setTotalPages(Math.ceil(schedulesRes.totalCount / itemsPerPage));
      } else {
        setTotalItems(0);
        setTotalPages(0);
      }

      // Debug information to console
      console.log(`Loaded ${schedulesRes.items.length} schedules, ${shiftsRes.items.length} shifts, ${cutsRes.items.length} cuts, ${subjectsRes.items.length} subjects, ${moduleSubjectsRes.items.length} module subjects`);
      console.log(`First few subject IDs: ${subjectsRes.items.slice(0, 5).map(s => s.id)}`);
      console.log(`First few cut moduleSubject IDs: ${cutsRes.items.slice(0, 5).map(c => c.moduleSubjectId)}`);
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
      triggerRefresh(); // Refresh data with current filters and pagination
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
      triggerRefresh(); // Refresh data with current filters and pagination
    } catch (err: any) {
      setError(err.message || 'Error al cerrar el horario');
    } finally {
      setClosingId(null);
    }
  };

  if (loading) {
    return <div className="max-w-6xl mx-auto p-4">Cargando...</div>;
  }

  return (
    <div className="max-w-6xl mx-auto p-4">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-gray-800">Gestión de Horarios por Jornada</h1>
        <button
          onClick={() => setShowForm(true)}
          className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded"
        >
          Crear Nuevo Horario
        </button>
      </div>

      {/* Remove filters section since shift schedules API doesn't support search filtering */}

      {error && (
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
          {error}
        </div>
      )}

      {loading && (
        <div className="mb-4 text-sm text-gray-500">Actualizando horarios...</div>
      )}

      {showForm && (
        <div className="bg-white p-6 rounded-lg shadow-md mb-6">
          <h2 className="text-xl font-semibold mb-4">{editingId ? 'Editar' : 'Crear'} Horario</h2>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-gray-700 text-sm font-bold mb-2">Jornada:</label>
              <select
                value={formData.shiftId}
                onChange={(e) => setFormData({ ...formData, shiftId: e.target.value })}
                required
                disabled={!!editingId}
                className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline"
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
              <label className="block text-gray-700 text-sm font-bold mb-2">Corte academico:</label>
              <select
                value={formData.cutId ?? ''}
                onChange={(e) => setFormData({ ...formData, cutId: e.target.value })}
                className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline"
              >
                <option value="">Usar corte vigente</option>
                {cuts.map((cut) => {
                  // Find the moduleSubject that corresponds to this cut
                  const moduleSubject = moduleSubjects.find(ms => ms.id === cut.moduleSubjectId);
                  let subjectName = `Corte ${cut.cutNumber} - Materia ID: ${cut.moduleSubjectId.substring(0, 8)}`;

                  if (moduleSubject) {
                    // Find the subject that corresponds to this moduleSubject
                    const subject = subjects.find(s => s.id === moduleSubject.subjectId);
                    if (subject && subject.name && subject.name.trim() !== '') {
                      subjectName = `Corte ${cut.cutNumber} - ${subject.name}`;
                    } else {
                      subjectName = `Corte ${cut.cutNumber} - Materia ${moduleSubject.subjectNumber || 'N/A'}`;
                    }
                  } else {
                    // Log the missing relationship for debugging
                    console.log(`Missing moduleSubject for cut with moduleSubjectId: ${cut.moduleSubjectId}`);
                    subjectName = `Corte ${cut.cutNumber} - Materia ID no disponible (corte.moduleSubjectId: ${cut.moduleSubjectId.substring(0, 8)})`;
                  }
                  return (
                    <option key={cut.id} value={cut.id}>
                      {subjectName}
                    </option>
                  );
                })}
              </select>
              <small className="text-gray-500 text-xs">
                Si no seleccionas un corte, se usará el corte vigente del sistema.
              </small>
            </div>

            <div>
              <label className="block text-gray-700 text-sm font-bold mb-2">Fecha programada:</label>
              <input
                type="date"
                value={formData.scheduledDate}
                onChange={(e) => setFormData({ ...formData, scheduledDate: e.target.value })}
                required
                className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline"
              />
            </div>

            <div>
              <label className="block text-gray-700 text-sm font-bold mb-2">Orden de Materia:</label>
              <input
                type="number"
                min="1"
                max="2"
                value={formData.subjectOrder}
                onChange={(e) => setFormData({ ...formData, subjectOrder: parseInt(e.target.value) || 1 })}
                required
                className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline"
              />
              <small className="text-gray-500 text-xs">
                Solo se permiten valores 1 o 2 (cada módulo tiene exactamente 2 materias)
              </small>
            </div>

            <div>
              <label className="block text-gray-700 text-sm font-bold mb-2">Hora de Inicio de Clase:</label>
              <input
                type="time"
                value={formData.classStartTime ? formData.classStartTime.substring(0, 5) : '08:00'}
                onChange={(e) => setFormData({ ...formData, classStartTime: e.target.value + ':00' })}
                required
                className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline"
              />
            </div>

            <div>
              <label className="block text-gray-700 text-sm font-bold mb-2">Hora de Fin de Clase:</label>
              <input
                type="time"
                value={formData.classEndTime ? formData.classEndTime.substring(0, 5) : '10:00'}
                onChange={(e) => setFormData({ ...formData, classEndTime: e.target.value + ':00' })}
                required
                className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline"
              />
            </div>

            <div>
              <label className="block text-gray-700 text-sm font-bold mb-2">Minutos antes de clase para enviar evaluación:</label>
              <input
                type="number"
                min="5"
                max="10"
                value={formData.evaluationSendMinutesBefore || 10}
                onChange={(e) => setFormData({ ...formData, evaluationSendMinutesBefore: parseInt(e.target.value) || 10 })}
                required
                className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline"
              />
              <small className="text-gray-500 text-xs">
                Debe estar entre 5 y 10 minutos
              </small>
            </div>

            <div className="flex space-x-2 pt-4">
              <button
                type="submit"
                className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded focus:outline-none focus:shadow-outline"
              >
                {editingId ? 'Actualizar' : 'Crear'}
              </button>
              <button
                type="button"
                onClick={handleCancel}
                className="bg-gray-500 hover:bg-gray-600 text-white font-bold py-2 px-4 rounded focus:outline-none focus:shadow-outline"
              >
                Cancelar
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="bg-white shadow-md rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Jornada</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Corte</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Orden Materia</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Fecha</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Hora Inicio</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Hora Fin</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Estado</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Cierre</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Minutos Antes</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Acciones</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {schedules.map((schedule) => (
              <tr key={schedule.id} className="hover:bg-gray-50 ">
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{schedule.shiftName}</td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                  {(() => {
                    const cut = cuts.find(c => c.id === schedule.cutId);
                    if (!cut) {
                      return `Corte ${schedule.cutNumber || 'N/A'} - Corte no encontrado`;
                    }
                    // Find the moduleSubject that corresponds to this cut
                    const moduleSubject = moduleSubjects.find(ms => ms.id === cut.moduleSubjectId);
                    let subjectName = `Corte ${schedule.cutNumber || 'N/A'} - Materia ID: ${cut.moduleSubjectId.substring(0, 8)}`;

                    if (moduleSubject) {
                      // Find the subject that corresponds to this moduleSubject
                      const subject = subjects.find(s => s.id === moduleSubject.subjectId);
                      if (subject && subject.name && subject.name.trim() !== '') {
                        subjectName = `Corte ${schedule.cutNumber || 'N/A'} - ${subject.name}`;
                      } else {
                        subjectName = `Corte ${schedule.cutNumber || 'N/A'} - Materia ${moduleSubject.subjectNumber || 'N/A'}`;
                      }
                    } else {
                      subjectName = `Corte ${schedule.cutNumber || 'N/A'} - Materia ID no disponible (corte.moduleSubjectId: ${cut.moduleSubjectId.substring(0, 8)})`;
                    }
                    return subjectName;
                  })()}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{schedule.subjectOrder}</td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                  {(() => {
                    if (!schedule.scheduledDate) return '—';
                    const [year, month, day] = schedule.scheduledDate.split('-');
                    return new Date(parseInt(year), parseInt(month) - 1, parseInt(day)).toLocaleDateString();
                  })()}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{schedule.classStartTime ? schedule.classStartTime.substring(0, 5) : '—'}</td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{schedule.classEndTime ? schedule.classEndTime.substring(0, 5) : '—'}</td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                  {schedule.isClosed ? 'Cerrado' : 'Abierto'}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                  {schedule.closedAt ? new Date(schedule.closedAt).toLocaleString() : '—'}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{schedule.evaluationSendMinutesBefore}</td>
                <td className="px-6 py-4 whitespace-nowrap text-sm">
                  <button
                    onClick={() => handleEdit(schedule)}
                    className="text-blue-600 hover:text-blue-900 mr-3"
                  >
                    Editar
                  </button>
                  {!schedule.isClosed && (
                    <button
                      onClick={() => handleClose(schedule.id)}
                      disabled={closingId === schedule.id}
                      className="text-green-600 hover:text-green-800"
                    >
                      {closingId === schedule.id ? 'Cerrando...' : 'Cerrar'}
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        </div>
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

