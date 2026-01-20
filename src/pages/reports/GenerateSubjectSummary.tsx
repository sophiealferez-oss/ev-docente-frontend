import { useState, useEffect } from 'react';
import { apiClient } from '../../services/api';
import type { Subject, Professor, CutSummary, Module, Program, Period } from '../../types';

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

      const [subjectsResponse, professorsResponse, cutSummariesResponse, modulesResponse, programsResponse, periodsResponse] = await Promise.all([
        apiClient.getSubjects(1, 1000),
        apiClient.getProfessors(1, 1000),
        apiClient.getCutSummaries(1, 1000),
        apiClient.getModules(1, 1000),
        apiClient.getPrograms(1, 1000),
        apiClient.getPeriods(1, 1000)
      ]);

      setSubjects(subjectsResponse.items);
      setProfessors(professorsResponse.items);
      setCutSummaries(cutSummariesResponse.items);
      setModules(modulesResponse.items);
      setPrograms(programsResponse.items);
      setPeriods(periodsResponse.items);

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

        if (parts.length !== 5) {
          console.error("❌ Key mal formada:", group.key);
          return null;
        }

        const [subjectId, professorId, moduleId, programId, periodId] = parts;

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

      const commandData = {
        subjectId: subjectData.subjectId,
        professorId: subjectData.professorId,
        moduleId: subjectData.moduleId,
        programId: subjectData.programId,
        periodId: subjectData.periodId
      };

      console.log('Enviando datos al endpoint:', commandData);
      console.log(
        "📤 Cuerpo que será enviado al backend:",
        JSON.stringify(commandData, null, 2)
      );

      if (!commandData.subjectId || !commandData.professorId || !commandData.moduleId ||
          !commandData.programId || !commandData.periodId) {
        throw new Error('Uno o más campos requeridos están vacíos');
      }

      await apiClient.generateMissingSubjectSummary(commandData);

      setSuccess(
        `Resumen generado exitosamente para ${subjectData.subjectName} - ${subjectData.professorName}`
      );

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
    return (
      <div className="min-h-screen bg-[#0a0a0a] pt-20 px-4">
        <div className="max-w-6xl mx-auto text-center text-gray-400">Cargando datos...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0a0a0a] pt-20 px-4 pb-12">
      {/* Hero Section */}
      <div className="relative mb-12 overflow-hidden rounded-2xl">
        <div
          className="absolute inset-0 bg-cover bg-center"
          style={{
            backgroundImage: `url('https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?w=1920&q=80')`,
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#0a0a0a] via-[#0a0a0a]/95 to-[#0a0a0a]/80" />

        <div className="relative z-10 max-w-6xl mx-auto px-8 py-16">
          <p className="text-[10px] md:text-xs tracking-widest text-[#ff5722] uppercase mb-3">
            Módulo de Evaluación
          </p>
          <h1 className="font-display text-4xl md:text-6xl tracking-wide text-white mb-4">
            GENERAR RESUMEN DE ASIGNATURA
          </h1>
          <p className="text-gray-400 text-sm max-w-2xl">
            Esta página identifica asignaturas que tienen los 3 cortes completos con sus resúmenes, pero aún no tienen un resumen de asignatura generado.
          </p>
        </div>
      </div>

      <div className="max-w-6xl mx-auto">
        {/* Alertas */}
        {error && (
          <div className="mb-6 p-4 bg-red-900/20 border border-red-800 text-red-400 rounded-lg">
            {error}
          </div>
        )}

        {success && (
          <div className="mb-6 p-4 bg-green-900/20 border border-green-800 text-green-400 rounded-lg">
            {success}
          </div>
        )}

        {loadingGeneration && (
          <div className="mb-6 p-4 bg-blue-900/20 border border-blue-800 text-blue-400 rounded-lg">
            Generando resumen, por favor espere...
          </div>
        )}

        {/* Info Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
          <div className="bg-[#111111] border border-gray-800 rounded-lg p-4">
            <div className="text-xs tracking-wide uppercase text-gray-400 mb-1">Datos Cargados</div>
            <div className="text-sm text-white">
              {subjects.length} asignaturas, {professors.length} profesores, {cutSummaries.length} resúmenes
            </div>
          </div>
          <div className="bg-[#111111] border border-gray-800 rounded-lg p-4">
            <div className="text-xs tracking-wide uppercase text-gray-400 mb-1">Módulos y Programas</div>
            <div className="text-sm text-white">
              {modules.length} módulos, {programs.length} programas, {periods.length} periodos
            </div>
          </div>
          <div className="bg-[#111111] border border-gray-800 rounded-lg p-4">
            <div className="text-xs tracking-wide uppercase text-gray-400 mb-1">Asignaturas Pendientes</div>
            <div className="text-2xl font-bold text-[#ff5722]">
              {subjectsNeedingSummary.length}
            </div>
          </div>
        </div>

        {/* Tabla */}
        <div className="bg-[#111111] border border-gray-800 rounded-lg overflow-hidden">
          <table className="min-w-full">
            <thead>
              <tr className="border-b border-gray-800">
                <th className="px-6 py-4 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
                  Asignatura
                </th>
                <th className="px-6 py-4 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
                  Profesor
                </th>
                <th className="px-6 py-4 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
                  Módulo
                </th>
                <th className="px-6 py-4 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
                  Programa
                </th>
                <th className="px-6 py-4 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
                  Periodo
                </th>
                <th className="px-6 py-4 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
                  Cortes Completados
                </th>
                <th className="px-6 py-4 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
                  Acción
                </th>
              </tr>
            </thead>
            <tbody>
              {subjectsNeedingSummary.length > 0 ? (
                subjectsNeedingSummary.map((subjectData, index) => (
                  <tr key={index} className="border-b border-gray-800 hover:bg-[#1a1a1a] transition-colors">
                    <td className="px-6 py-4 text-sm text-white">
                      {subjectData.subjectName}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-400">
                      {subjectData.professorName}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-400">
                      {subjectData.moduleName}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-400">
                      {subjectData.programName}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-400">
                      Periodo {subjectData.periodNumber}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-400">
                      {subjectData.cutSummaries.length} de 3 cortes completados
                    </td>
                    <td className="px-6 py-4 text-sm">
                      <button
                        onClick={() => handleGenerateSummary(subjectData)}
                        disabled={loadingGeneration}
                        className="bg-[#ff5722] hover:bg-[#ff5722]/80 text-white font-medium py-2 px-4 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        Generar Resumen
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={7} className="px-6 py-8 text-center text-sm text-gray-500">
                    No hay asignaturas con los 3 cortes completos que necesiten resumen
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Botón de Recargar */}
        <div className="mt-8">
          <button
            onClick={loadAllData}
            className="bg-[#111111] hover:bg-[#1a1a1a] border border-gray-800 text-white font-medium py-2.5 px-6 rounded-lg transition-colors"
          >
            Recargar Datos
          </button>
        </div>
      </div>
    </div>
  );
}
