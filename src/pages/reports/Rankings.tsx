import { useState, useEffect, useMemo } from 'react';
import { apiClient } from '../../services/api';
import type {
  Professor,
  Program,
  EvaluationSession,
  BaseQuestionAnswer,
  ProfessorSubject,
  ModuleSubject,
  Module,
  Period,
} from '../../types';

interface ProfessorRanking {
  professorId: string;
  professorName: string;
  averageScore: number;
  totalEvaluations: number;
  programNames: string[];
}

export default function Rankings() {
  const [professors, setProfessors] = useState<Professor[]>([]);
  const [programs, setPrograms] = useState<Program[]>([]);
  const [sessions, setSessions] = useState<EvaluationSession[]>([]);
  const [answers, setAnswers] = useState<BaseQuestionAnswer[]>([]);
  const [professorSubjects, setProfessorSubjects] = useState<ProfessorSubject[]>([]);
  const [moduleSubjects, setModuleSubjects] = useState<ModuleSubject[]>([]);
  const [modules, setModules] = useState<Module[]>([]);
  const [periods, setPeriods] = useState<Period[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterProgram, setFilterProgram] = useState('');

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [
        profsRes,
        progsRes,
        sessRes,
        answRes,
        psRes,
        msRes,
        modRes,
        perRes,
      ] = await Promise.all([
        apiClient.getProfessors(1, 500),
        apiClient.getPrograms(1, 500),
        apiClient.getEvaluationSessions(1, 500),
        apiClient.getBaseQuestionAnswers(1, 5000),
        apiClient.getProfessorSubjects(1, 500),
        apiClient.getModuleSubjects(1, 500),
        apiClient.getModules(1, 500),
        apiClient.getPeriods(1, 500),
      ]);

      setProfessors(profsRes.items);
      setPrograms(progsRes.items);
      setSessions(sessRes.items);
      setAnswers(answRes.items);
      setProfessorSubjects(psRes.items);
      setModuleSubjects(msRes.items);
      setModules(modRes.items);
      setPeriods(perRes.items);
    } catch (err) {
      console.error('Error cargando datos de rankings:', err);
    } finally {
      setLoading(false);
    }
  };

  // Build a map: moduleSubjectId -> programId
  const moduleSubjectToProgramId = useMemo(() => {
    const map: Record<string, string> = {};
    for (const ms of moduleSubjects) {
      const mod = modules.find(m => m.id === ms.moduleId);
      if (mod) {
        const period = periods.find(p => p.id === mod.periodId);
        if (period) {
          map[ms.id] = period.programId;
        }
      }
    }
    return map;
  }, [moduleSubjects, modules, periods]);

  // Build a map: professorId -> programIds (from professorSubjects)
  const professorProgramIds = useMemo(() => {
    const map: Record<string, Set<string>> = {};
    for (const ps of professorSubjects) {
      if (ps.isDeleted) continue;
      const programId = moduleSubjectToProgramId[ps.moduleSubjectId];
      if (programId) {
        if (!map[ps.professorId]) map[ps.professorId] = new Set();
        map[ps.professorId].add(programId);
      }
    }
    return map;
  }, [professorSubjects, moduleSubjectToProgramId]);

  // Calculate rankings from completed sessions + answers
  const rankings = useMemo(() => {
    const completedSessions = sessions.filter(s => s.status === 'COMPLETED');

    // Group answers by session
    const answersBySession: Record<string, BaseQuestionAnswer[]> = {};
    for (const a of answers) {
      if (!answersBySession[a.evaluationSessionId]) answersBySession[a.evaluationSessionId] = [];
      answersBySession[a.evaluationSessionId].push(a);
    }

    // Aggregate per professor
    const profData: Record<string, { totalScore: number; totalAnswers: number; sessionCount: number }> = {};

    for (const session of completedSessions) {
      const sessionAnswers = answersBySession[session.id] || [];
      const scoredAnswers = sessionAnswers.filter(a => a.score !== null && a.score !== undefined);

      if (scoredAnswers.length === 0) continue;

      if (!profData[session.professorId]) {
        profData[session.professorId] = { totalScore: 0, totalAnswers: 0, sessionCount: 0 };
      }

      for (const a of scoredAnswers) {
        profData[session.professorId].totalScore += a.score!;
        profData[session.professorId].totalAnswers += 1;
      }
      profData[session.professorId].sessionCount += 1;
    }

    // Build ranking list
    const rankingList: ProfessorRanking[] = [];

    for (const prof of professors) {
      if (prof.isDeleted) continue;
      const data = profData[prof.id];
      const avg = data && data.totalAnswers > 0 ? data.totalScore / data.totalAnswers : 0;
      const progIds = professorProgramIds[prof.id] || new Set();
      const progNames = Array.from(progIds)
        .map(pid => programs.find(p => p.id === pid)?.name || '')
        .filter(Boolean);

      rankingList.push({
        professorId: prof.id,
        professorName: prof.fullName || prof.document || 'Sin nombre',
        averageScore: avg,
        totalEvaluations: data?.sessionCount || 0,
        programNames: progNames,
      });
    }

    // Sort by average descending, then by total evaluations descending
    rankingList.sort((a, b) => {
      if (b.averageScore !== a.averageScore) return b.averageScore - a.averageScore;
      return b.totalEvaluations - a.totalEvaluations;
    });

    return rankingList;
  }, [professors, sessions, answers, professorProgramIds, programs]);

  // Filtered rankings
  const filteredRankings = useMemo(() => {
    if (!filterProgram) return rankings;
    return rankings.filter(r =>
      r.programNames.some(pn => {
        const prog = programs.find(p => p.name === pn);
        return prog?.id === filterProgram;
      })
    );
  }, [rankings, filterProgram, programs]);

  const getScoreColor = (score: number) => {
    if (score >= 4) return 'text-green-600';
    if (score >= 3) return 'text-yellow-600';
    if (score > 0) return 'text-red-600';
    return 'text-gray-400';
  };

  const getScoreBar = (score: number) => {
    const pct = (score / 5) * 100;
    let bg = 'bg-gray-200';
    if (score >= 4) bg = 'bg-green-500';
    else if (score >= 3) bg = 'bg-yellow-500';
    else if (score > 0) bg = 'bg-red-500';
    return (
      <div className="w-full bg-gray-100 rounded-full h-2">
        <div className={`${bg} h-2 rounded-full transition-all`} style={{ width: `${pct}%` }} />
      </div>
    );
  };

  const getMedalEmoji = (pos: number) => {
    if (pos === 1) return <span className="text-lg">🥇</span>;
    if (pos === 2) return <span className="text-lg">🥈</span>;
    if (pos === 3) return <span className="text-lg">🥉</span>;
    return <span className="text-sm text-gray-400 font-mono">{pos}</span>;
  };

  const evaluatedCount = filteredRankings.filter(r => r.totalEvaluations > 0).length;
  const avgInstitutional = evaluatedCount > 0
    ? filteredRankings.filter(r => r.totalEvaluations > 0).reduce((s, r) => s + r.averageScore, 0) / evaluatedCount
    : 0;

  return (
    <div className="min-h-screen bg-white pt-16">
      {/* Hero */}
      <section className="relative py-14 md:py-20 flex items-center justify-center overflow-hidden">
        <div className="absolute inset-0 bg-[#030568]" />
        <div className="relative z-10 text-center px-4">
          <p className="text-[#facc15] text-xs tracking-[0.3em] uppercase mb-3">Evaluación docente</p>
          <h1 className="font-display text-3xl sm:text-4xl md:text-5xl tracking-wide text-white leading-tight">
            RANKING DE <span className="text-[#facc15]">PROFESORES</span>
          </h1>
          <p className="mt-3 text-white/60 text-xs tracking-widest uppercase">
            Clasificación basada en evaluaciones estudiantiles
          </p>
        </div>
      </section>

      <div className="max-w-6xl mx-auto px-4 py-8">
        {/* Stats cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          <div className="bg-white border border-gray-200 rounded-lg p-4 text-center">
            <div className="text-2xl font-display text-[#030568]">{professors.filter(p => !p.isDeleted).length}</div>
            <div className="text-xs text-gray-500 uppercase tracking-wider mt-1">Profesores</div>
          </div>
          <div className="bg-white border border-gray-200 rounded-lg p-4 text-center">
            <div className="text-2xl font-display text-[#030568]">{evaluatedCount}</div>
            <div className="text-xs text-gray-500 uppercase tracking-wider mt-1">Evaluados</div>
          </div>
          <div className="bg-white border border-gray-200 rounded-lg p-4 text-center">
            <div className={`text-2xl font-display ${getScoreColor(avgInstitutional)}`}>
              {avgInstitutional > 0 ? avgInstitutional.toFixed(2) : '—'}
            </div>
            <div className="text-xs text-gray-500 uppercase tracking-wider mt-1">Promedio general</div>
          </div>
          <div className="bg-white border border-gray-200 rounded-lg p-4 text-center">
            <div className="text-2xl font-display text-[#030568]">
              {sessions.filter(s => s.status === 'COMPLETED').length}
            </div>
            <div className="text-xs text-gray-500 uppercase tracking-wider mt-1">Evaluaciones</div>
          </div>
        </div>

        {/* Filter by program */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 mb-6">
          <label className="text-sm text-gray-600 font-medium">Filtrar por programa:</label>
          <select
            value={filterProgram}
            onChange={(e) => setFilterProgram(e.target.value)}
            className="border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#030568]/20 focus:border-[#030568] min-w-[200px]"
          >
            <option value="">Todos los programas</option>
            {programs.filter(p => !p.isDeleted).map(p => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>
          {filterProgram && (
            <button
              onClick={() => setFilterProgram('')}
              className="text-xs text-[#030568] hover:underline"
            >
              Limpiar filtro
            </button>
          )}
        </div>

        {/* Rankings table */}
        {loading ? (
          <div className="text-center py-12 text-gray-500">Cargando rankings...</div>
        ) : filteredRankings.length === 0 ? (
          <div className="text-center py-12 text-gray-500">No hay profesores registrados</div>
        ) : (
          <div className="border border-gray-200 rounded-lg overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="bg-gray-50 border-b border-gray-200">
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-16">#</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Profesor</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-32">Promedio</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider hidden md:table-cell">Barra</th>
                    <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider w-28">Evaluaciones</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider hidden lg:table-cell">Programa</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredRankings.map((r, idx) => {
                    const pos = idx + 1;
                    const isTop3 = pos <= 3 && r.totalEvaluations > 0;
                    return (
                      <tr
                        key={r.professorId}
                        className={`border-b border-gray-100 transition-colors ${
                          isTop3 ? 'bg-[#030568]/[0.02]' : 'hover:bg-gray-50'
                        }`}
                      >
                        <td className="px-4 py-3 text-center">
                          {r.totalEvaluations > 0 ? getMedalEmoji(pos) : <span className="text-gray-300">—</span>}
                        </td>
                        <td className="px-4 py-3">
                          <div className={`text-sm ${isTop3 ? 'font-semibold text-gray-900' : 'text-gray-700'}`}>
                            {r.professorName}
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <span className={`text-sm font-mono font-semibold ${getScoreColor(r.averageScore)}`}>
                            {r.totalEvaluations > 0 ? r.averageScore.toFixed(2) : '—'}
                          </span>
                          <span className="text-xs text-gray-400 ml-1">/5</span>
                        </td>
                        <td className="px-4 py-3 hidden md:table-cell w-40">
                          {r.totalEvaluations > 0 ? getScoreBar(r.averageScore) : (
                            <span className="text-xs text-gray-300">Sin evaluar</span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-center">
                          <span className={`inline-flex items-center justify-center min-w-[24px] px-2 py-0.5 rounded-full text-xs font-medium ${
                            r.totalEvaluations > 0 ? 'bg-[#030568]/10 text-[#030568]' : 'bg-gray-100 text-gray-400'
                          }`}>
                            {r.totalEvaluations}
                          </span>
                        </td>
                        <td className="px-4 py-3 hidden lg:table-cell">
                          <div className="flex flex-wrap gap-1">
                            {r.programNames.length > 0 ? r.programNames.map((pn, i) => (
                              <span key={i} className="inline-block bg-gray-100 text-gray-600 text-xs px-2 py-0.5 rounded">
                                {pn}
                              </span>
                            )) : (
                              <span className="text-xs text-gray-300">—</span>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Legend */}
        <div className="mt-6 flex flex-wrap gap-4 text-xs text-gray-500">
          <div className="flex items-center gap-1.5">
            <div className="w-3 h-3 rounded-full bg-green-500" />
            <span>4.0 - 5.0 (Excelente)</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-3 h-3 rounded-full bg-yellow-500" />
            <span>3.0 - 3.9 (Aceptable)</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-3 h-3 rounded-full bg-red-500" />
            <span>1.0 - 2.9 (Por mejorar)</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-3 h-3 rounded-full bg-gray-200" />
            <span>Sin evaluar</span>
          </div>
        </div>
      </div>
    </div>
  );
}
