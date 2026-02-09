import { useState, useEffect } from 'react';
import { apiClient } from '../services/api';
import AnimatedCounter from '../components/AnimatedCounter';

export default function Dashboard() {
  const [stats, setStats] = useState({
    professors: 0,
    students: 0,
    programs: 0,
    subjects: 0,
    sessions: 0,
    enrollments: 0,
    loading: true,
  });

  useEffect(() => {
    loadStats();
  }, []);

  const loadStats = async () => {
    try {
      const [professors, students, programs, subjects, sessions, enrollments] = await Promise.all([
        apiClient.getProfessors(1, 1),
        apiClient.getStudents(1, 1),
        apiClient.getPrograms(1, 1),
        apiClient.getSubjects(1, 1),
        apiClient.getEvaluationSessions(1, 1),
        apiClient.getStudentEnrollments(1, 1),
      ]);

      setStats({
        professors: professors.totalCount,
        students: students.totalCount,
        programs: programs.totalCount,
        subjects: subjects.totalCount,
        sessions: sessions.totalCount,
        enrollments: enrollments.totalCount,
        loading: false,
      });
    } catch (err) {
      console.error('Error loading stats:', err);
      setStats((prev) => ({ ...prev, loading: false }));
    }
  };

  const statsData = [
    { value: stats.professors, label: "Profesores" },
    { value: stats.students, label: "Estudiantes" },
    { value: stats.programs, label: "Programas" },
    { value: stats.subjects, label: "Materias" },
    { value: stats.sessions, label: "Sesiones" },
    { value: stats.enrollments, label: "Inscripciones" },
  ];

  return (
    <div className="min-h-screen bg-white text-gray-900 flex flex-col">
      {/* Hero Section */}
      <section className="relative min-h-[50vh] flex items-center justify-center overflow-hidden">
        <div className="absolute inset-0 bg-[#030568]" />

        <div className="relative z-10 text-center px-4 md:px-6">
          <p className="text-[#facc15] text-xs md:text-sm tracking-[0.3em] uppercase mb-4">Universitaria de Colombia</p>
          <h1 className="font-display text-5xl sm:text-6xl md:text-7xl lg:text-8xl tracking-wide text-white leading-[0.9]">
            EVALUACIÓN
            <br />
            <span className="text-[#facc15]">DOCENTE</span>
          </h1>
          <p className="mt-4 text-white/70 text-[10px] md:text-xs tracking-[0.2em] uppercase">
            Sistema con inteligencia artificial
          </p>
        </div>
      </section>

      {/* Stats Section */}
      <section className="py-10 md:py-16 bg-white flex-grow">
        <div className="max-w-5xl mx-auto px-4 md:px-6">
          {stats.loading ? (
            <div className="text-center text-gray-500 text-sm">Cargando estadísticas...</div>
          ) : (
            <div className="grid grid-cols-3 md:grid-cols-6 gap-3 md:gap-4">
              {statsData.map((stat) => (
                <div
                  key={stat.label}
                  className="text-center p-3 md:p-5 bg-white border border-gray-200 rounded-lg hover:border-[#030568]/40 transition-colors"
                >
                  <div className="font-display text-2xl md:text-3xl text-[#030568]">
                    <AnimatedCounter value={stat.value} />
                  </div>
                  <div className="text-[8px] md:text-xs tracking-widest text-gray-500 uppercase mt-1">{stat.label}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Footer */}
      <footer className="py-8 bg-gray-50 border-t border-gray-200 mt-auto">
        <div className="max-w-5xl mx-auto px-4 md:px-6 text-center">
          <p className="text-[10px] md:text-xs tracking-widest text-gray-400 uppercase">
            Sistema de evaluación docente con IA — Universitaria de Colombia
          </p>
        </div>
      </footer>
    </div>
  );
}
