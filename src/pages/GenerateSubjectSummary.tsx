import { useState, useEffect } from 'react';
import { apiClient } from '../services/api';
import type { Subject, Professor, CutSummary, Module, Program, Period } from '../types';

interface SubjectWithCompleteCuts {
  subjectId: string;
  subjectName: string;
  professorId: string;
  professorName: string;
  moduleId: string;
  moduleName: string;
  programId: string;
  programName: string;
  periodId: string;
  periodNumber: number;
  cutSummaries: CutSummary[];
}

export default function GenerateSubjectSummary() {
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [professors, setProfessors] = useState<Professor[]>([]);
  const [cutSummaries, setCutSummaries] = useState<CutSummary[]>([]);
  const [modules, setModules] = useState<Module[]>([]);
  const [programs, setPrograms] = useState<Program[]>([]);
  const [periods, setPeriods] = useState<Period[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingGeneration, setLoadingGeneration] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [subjectsNeedingSummary, setSubjectsNeedingSummary] = useState<SubjectWithCompleteCuts[]>([]);

  useEffect(() => {
    loadAllData();
  }, []);

  const loadAllData = async () => {
    try {
      setLoading(true);
      setError(null);

      // Load all required data
      const [subjectsResponse, professorsResponse, cutSummariesResponse, modulesResponse, programsResponse, periodsResponse] = await Promise.all([
        apiClient.getSubjects(1, 1000),  // Get all subjects
        apiClient.getProfessors(1, 1000), // Get all professors
        apiClient.getCutSummaries(1, 1000), // Get all cut summaries
        apiClient.getModules(1, 1000), // Get all modules
        apiClient.getPrograms(1, 1000), // Get all programs
        apiClient.getPeriods(1, 1000) // Get all periods
      ]);

      setSubjects(subjectsResponse.items);
      setProfessors(professorsResponse.items);
      setCutSummaries(cutSummariesResponse.items);
      setModules(modulesResponse.items);
      setPrograms(programsResponse.items);
      setPeriods(periodsResponse.items);

      // Calculate subjects needing summary after data is loaded
      calculateSubjectsNeedingSummary(
        subjectsResponse.items,
        professorsResponse.items,
        cutSummariesResponse.items,
        modulesResponse.items,
        programsResponse.items,
        periodsResponse.items
      );
    } catch (err) {
      setError('Error al cargar los datos: ' + (err as Error).message);
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const calculateSubjectsNeedingSummary = (
    subjects: Subject[],
    professors: Professor[],
    cutSummaries: CutSummary[],
    modules: Module[],
    programs: Program[],
    periods: Period[]
  ) => {
    const groupedByContext: Record<string, CutSummary[]> = {};

    cutSummaries.forEach(summary => {
      // 🔥 FIX: usar "|||" como separador más seguro
      const key = [
        summary.subjectId,
        summary.professorId,
        summary.moduleId,
        summary.programId,
        summary.periodId
      ].join("|||");

      if (!groupedByContext[key]) {
        groupedByContext[key] = [];
      }
      groupedByContext[key].push(summary);
    });

    const completedGroups = Object.entries(groupedByContext)
      .filter(([_, summaries]) => summaries.length === 3)
      .map(([key, summaries]) => ({ key, summaries }));

    const result: SubjectWithCompleteCuts[] = completedGroups
      .map(group => {
        const parts = group.key.split("|||");

        // 🔥 VALIDACIÓN: Verificar que tengamos exactamente 5 partes
        if (parts.length !== 5) {
          console.error("❌ Key mal formada:", group.key);
          return null;
        }

        const [subjectId, professorId, moduleId, programId, periodId] = parts;

        // 🔥 VALIDACIÓN: Verificar que todos los IDs sean GUIDs válidos
        const guidPattern = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;

        if (!guidPattern.test(subjectId)) {
          console.error("❌ Subject ID inválido:", subjectId, "desde key:", group.key);
          return null;
        }
        if (!guidPattern.test(professorId)) {
          console.error("❌ Professor ID inválido:", professorId);
          return null;
        }
        if (!guidPattern.test(moduleId)) {
          console.error("❌ Module ID inválido:", moduleId);
          return null;
        }
        if (!guidPattern.test(programId)) {
          console.error("❌ Program ID inválido:", programId);
          return null;
        }
        if (!guidPattern.test(periodId)) {
          console.error("❌ Period ID inválido:", periodId);
          return null;
        }

        const subject = subjects.find(s => s.id === subjectId);
        const professor = professors.find(p => p.id === professorId);
        const module = modules.find(m => m.id === moduleId);
        const program = programs.find(p => p.id === programId);
        const period = periods.find(p => p.id === periodId);

        return {
          subjectId,
          subjectName: subject?.name || `Asignatura ${subjectId.substring(0, 8)}`,
          professorId,
          professorName: professor?.fullName || `Profesor ${professorId.substring(0, 8)}`,
          moduleId,
          moduleName: module ? `Módulo ${module.moduleNumber}` : `Módulo ${moduleId.substring(0, 8)}`,
          programId,
          programName: program?.name || `Programa ${programId.substring(0, 8)}`,
          periodId,
          periodNumber: period?.periodNumber || 0,
          cutSummaries: group.summaries
        };
      })
      .filter((item): item is SubjectWithCompleteCuts => item !== null);

    console.log("✅ Asignaturas válidas encontradas:", result.length);
    setSubjectsNeedingSummary(result);
  };

  const handleGenerateSummary = async (subjectData: SubjectWithCompleteCuts) => {
    try {
      setLoadingGeneration(true);
      setSuccess(null);
      setError(null);

      // Validate that all IDs are valid GUIDs before sending
      const idPattern = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;

      if (!idPattern.test(subjectData.subjectId)) {
        throw new Error(`Subject ID no es un GUID válido: ${subjectData.subjectId}`);
      }
      if (!idPattern.test(subjectData.professorId)) {
        throw new Error(`Professor ID no es un GUID válido: ${subjectData.professorId}`);
      }
      if (!idPattern.test(subjectData.moduleId)) {
        throw new Error(`Module ID no es un GUID válido: ${subjectData.moduleId}`);
      }
      if (!idPattern.test(subjectData.programId)) {
        throw new Error(`Program ID no es un GUID válido: ${subjectData.programId}`);
      }
      if (!idPattern.test(subjectData.periodId)) {
        throw new Error(`Period ID no es un GUID válido: ${subjectData.periodId}`);
      }

      // Prepare the command data for the API call (matching the TypeScript interface)
      const commandData = {
        subjectId: subjectData.subjectId,
        professorId: subjectData.professorId,
        moduleId: subjectData.moduleId,
        programId: subjectData.programId,
        periodId: subjectData.periodId
      };

      console.log('Enviando datos al endpoint:', commandData); // Debug log
      console.log(
        "📤 Cuerpo que será enviado al backend:",
        JSON.stringify(commandData, null, 2)
      );
      // Additional validation - make sure all values are defined and not empty
      if (!commandData.subjectId || !commandData.professorId || !commandData.moduleId ||
          !commandData.programId || !commandData.periodId) {
        throw new Error('Uno o más campos requeridos están vacíos');
      }

      // Call the API endpoint to generate the subject summary
      await apiClient.generateMissingSubjectSummary(commandData);

      setSuccess(
        `Resumen generado exitosamente para ${subjectData.subjectName} - ${subjectData.professorName}`
      );

      // Reload data to update the list
      await loadAllData();
    } catch (err) {
      const errorMessage = 'Error al generar el resumen: ' + (err as Error).message;
      setError(errorMessage);
      console.error('Error en handleGenerateSummary:', err);
    } finally {
      setLoadingGeneration(false);
    }
  };

  if (loading) {
    return <div className="p-4">Cargando datos...</div>;
  }

  return (
    <div className="p-4">
      <h1 className="text-2xl font-bold text-gray-800 mb-6">Generar Resumen de Asignatura</h1>

      {error && <div className="mb-4 p-3 bg-red-100 text-red-700 rounded">{error}</div>}
      {success && <div className="mb-4 p-3 bg-green-100 text-green-700 rounded">{success}</div>}

      <div className="mb-6">
        <p className="text-gray-600">
          Esta página identifica asignaturas que tienen los 3 cortes completos con sus resúmenes,
          pero aún no tienen un resumen de asignatura generado. Puedes generar el resumen de asignatura
          para aquellas que no lo tengan.
        </p>
        <div className="mt-2 text-sm text-gray-500">
          <p>Datos cargados: {subjects.length} asignaturas, {professors.length} profesores, {cutSummaries.length} resúmenes de corte</p>
          <p>Asignaturas con cortes completos que necesitan resumen: {subjectsNeedingSummary.length}</p>
        </div>
      </div>

      {loadingGeneration && (
        <div className="mb-4 p-3 bg-blue-100 text-blue-700 rounded">
          Generando resumen, por favor espere...
        </div>
      )}

      <div className="bg-white shadow-md rounded-lg overflow-hidden">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Asignatura</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Profesor</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Módulo</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Programa</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Periodo</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Cortes Completados</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Acción</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {subjectsNeedingSummary.length > 0 ? (
              subjectsNeedingSummary.map((subjectData, index) => (
                <tr key={index}>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {subjectData.subjectName}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {subjectData.professorName}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {subjectData.moduleName}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {subjectData.programName}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {`Periodo ${subjectData.periodNumber}`}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {subjectData.cutSummaries.length} de 3 cortes completados
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm">
                    <button
                      onClick={() => handleGenerateSummary(subjectData)}
                      disabled={loadingGeneration}
                      className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      Generar Resumen
                    </button>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={7} className="px-6 py-4 text-center text-sm text-gray-500">
                  No hay asignaturas con los 3 cortes completos que necesiten resumen
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="mt-8">
        <button
          onClick={loadAllData}
          className="px-4 py-2 bg-gray-600 text-white rounded hover:bg-gray-700"
        >
          Recargar Datos
        </button>
      </div>

      <div className="mt-8 text-sm text-gray-500">
        <p>Datos cargados: {subjects.length} asignaturas, {professors.length} profesores, {cutSummaries.length} resúmenes de corte, {modules.length} módulos, {programs.length} programas, {periods.length} periodos</p>
        <p>Asignaturas con cortes completos que necesitan resumen: {subjectsNeedingSummary.length}</p>
      </div>
    </div>
  );
}