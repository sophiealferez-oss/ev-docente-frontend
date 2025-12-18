import { Link } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { apiClient } from '../services/api';
import AnimatedCounter from '../components/AnimatedCounter';
import CarouselSteps from '../components/CarouselSteps';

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

  const managementModules = [
    { title: "Profesores", desc: "Gestionar profesores del sistema", path: "/professors", image: "1524178232363-1fb2b075b655" },
    { title: "Estudiantes", desc: "Gestionar estudiantes y registros", path: "/students", image: "1522202176988-66273c2fd55f" },
    { title: "Programas", desc: "Administrar programas académicos", path: "/programs", image: "1523240795612-9a054b0db644" },
    { title: "Tipos de Programa", desc: "Gestionar tipos de programa", path: "/program-types", image: "1427504494785-3a9ca7044f45" },
    { title: "Periodos", desc: "Gestionar periodos académicos", path: "/periods", image: "1434030216411-0b793f4b4173" },
    { title: "Módulos", desc: "Administrar módulos", path: "/modules", image: "1456513080510-7bf3a84b82f8" },
    { title: "Materias", desc: "Gestionar materias y asignaturas", path: "/subjects", image: "1503676260728-1c00da094a0b" },
    { title: "Cortes", desc: "Administrar cortes académicos", path: "/cuts", image: "1524178232363-1fb2b075b655" },
    { title: "Jornadas", desc: "Gestionar jornadas y turnos", path: "/shifts", image: "1501504905252-473c47e087f8" },
    { title: "Estudiantes-Jornadas", desc: "Relación estudiantes-jornadas", path: "/student-shifts", image: "1522071820081-009f0129c71c" },
    { title: "Horarios", desc: "Configurar horarios por jornada", path: "/shift-schedules", image: "1495364141860-b0d03eccd065" },
    { title: "Preguntas Base", desc: "Preguntas de evaluación", path: "/base-questions", image: "1516979187457-637abb4f9353" },
  ];

  const assignmentModules = [
    { title: "Inscripciones", desc: "Gestionar inscripciones", path: "/student-enrollments", image: "1456324504439-367cee3b3c32" },
    { title: "Profesor-Materia", desc: "Asignar materias a profesores", path: "/professor-subjects", image: "1522071820081-009f0129c71c" },
    { title: "Módulo-Materia", desc: "Asociar materias a módulos", path: "/module-subjects", image: "1503676260728-1c00da094a0b" },
  ];

  const evaluationModules = [
    { title: "Sesiones", desc: "Crear y administrar sesiones", path: "/sessions" },
    { title: "Resultados Detallados", desc: "Ver resultados detallados", path: "/evaluation-results" },
    { title: "Reportes y Análisis", desc: "Visualizar estadísticas", path: "/reports" },
    { title: "Resúmenes de Corte", desc: "Resúmenes generados con IA", path: "/cut-summaries" },
    { title: "Resúmenes de Asignatura", desc: "Resúmenes consolidados", path: "/subject-summaries" },
    { title: "Generar Resumen", desc: "Generar resumen manualmente", path: "/generate-subject-summary" },
  ];

  const features = [
    { text: "Gestión Académica Completa", link: "#gestion-academica" },
    { text: "Evaluaciones con IA", link: "#evaluaciones" },
    { text: "Reportes Detallados", link: "#reportes" }
  ];

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white">
      {/* Hero Section */}
      <section className="relative min-h-[100vh] flex items-center justify-center overflow-hidden">
        <div
          className="absolute inset-0 bg-[#0a0a0a]"
        />

        <div className="relative z-10 text-center px-4 md:px-6">
          <h1 className="font-display text-5xl sm:text-6xl md:text-8xl lg:text-9xl tracking-wide text-white leading-[0.9]">
            EVALUACIÓN
            <br />
            <span className="text-[#ff5722]">DOCENTE</span>
          </h1>
          <p className="mt-4 md:mt-6 text-gray-400 text-[10px] md:text-xs tracking-[0.2em] uppercase">
            Sistema con Inteligencia Artificial
          </p>
        </div>

        {/* Bottom Features */}
        <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-[#0a0a0a] via-[#0a0a0a]/95 to-transparent">
          <div className="max-w-7xl mx-auto px-4 md:px-6 py-8 md:py-12">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-8">
              {features.map((feature) => (
                <div key={feature.text} className="border-t border-gray-800 pt-4 md:pt-6">
                  <p className="text-[10px] md:text-xs text-gray-500 mb-2 md:mb-3 leading-relaxed">
                    Sistema integral para la evaluación y seguimiento del desempeño docente.
                  </p>
                  <a href={feature.link} className="inline-flex items-center gap-2 text-[10px] md:text-xs tracking-widest uppercase text-white hover:text-[#ff5722] transition-colors">
                    {feature.text} <span className="text-[#ff5722]">→</span>
                  </a>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="py-12 md:py-20 bg-[#0a0a0a]">
        <div className="max-w-7xl mx-auto px-4 md:px-6">
          <p className="text-center text-[10px] md:text-xs tracking-widest text-gray-500 uppercase mb-2">
            Estadísticas del Sistema
          </p>
          <h2 className="font-display text-3xl md:text-4xl lg:text-5xl text-center tracking-wide mb-8 md:mb-16 text-white">
            RESUMEN GENERAL
          </h2>

          {stats.loading ? (
            <div className="text-center text-gray-500">Cargando estadísticas...</div>
          ) : (
            <div className="grid grid-cols-3 md:grid-cols-6 gap-3 md:gap-6">
              {statsData.map((stat) => (
                <div
                  key={stat.label}
                  className="text-center p-3 md:p-6 bg-[#111111] border border-gray-800 hover:border-[#ff5722]/50 transition-colors"
                >
                  <div className="font-display text-2xl md:text-4xl text-[#ff5722]">
                    <AnimatedCounter value={stat.value} />
                  </div>
                  <div className="text-[8px] md:text-xs tracking-widest text-gray-500 uppercase mt-1 md:mt-2">{stat.label}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Management Modules Grid */}
      <section id="gestion-academica" className="py-12 md:py-20 bg-[#0f0f0f]">
        <div className="max-w-7xl mx-auto px-4 md:px-6">
          <p className="text-center text-[10px] md:text-xs tracking-widest text-gray-500 uppercase mb-2">
            Gestión Académica
          </p>
          <h2 className="font-display text-3xl md:text-4xl lg:text-5xl text-center tracking-wide mb-8 md:mb-16 text-white">
            MÓDULOS PRINCIPALES
          </h2>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-1">
            {managementModules.map((mod, i) => (
              <Link
                key={mod.title}
                to={mod.path}
                className="group relative aspect-[4/3] md:aspect-square overflow-hidden cursor-pointer"
              >
                <div
                  className="absolute inset-0 bg-cover bg-center transition-transform duration-700 group-hover:scale-110"
                  style={{
                    backgroundImage: `url('https://images.unsplash.com/photo-${mod.image}?w=600&q=80')`,
                  }}
                />
                <div className="absolute inset-0 bg-[#0a0a0a]/80 group-hover:bg-[#0a0a0a]/60 transition-colors" />
                <div className="absolute inset-0 flex flex-col justify-end p-4 md:p-6">
                  <span className="text-[10px] tracking-widest text-[#ff5722] uppercase mb-1">
                    Módulo {String(i + 1).padStart(2, "0")}
                  </span>
                  <h3 className="font-display text-lg md:text-2xl tracking-wide text-white">{mod.title}</h3>
                  <p className="text-[10px] md:text-xs text-gray-400 mt-1 md:mt-2 line-clamp-2">{mod.desc}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Assignments Section */}
      <section className="py-12 md:py-20 bg-[#0a0a0a]">
        <div className="max-w-7xl mx-auto px-4 md:px-6">
          <p className="text-center text-[10px] md:text-xs tracking-widest text-gray-500 uppercase mb-2">
            Asignaciones y Relaciones
          </p>
          <h2 className="font-display text-3xl md:text-4xl lg:text-5xl text-center tracking-wide mb-8 md:mb-16 text-white">
            RELACIONES
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-1">
            {assignmentModules.map((mod, i) => (
              <Link
                key={mod.title}
                to={mod.path}
                className="group relative aspect-[4/3] overflow-hidden cursor-pointer"
              >
                <div
                  className="absolute inset-0 bg-cover bg-center transition-transform duration-700 group-hover:scale-110"
                  style={{
                    backgroundImage: `url('https://images.unsplash.com/photo-${mod.image}?w=600&q=80')`,
                  }}
                />
                <div className="absolute inset-0 bg-[#0a0a0a]/80 group-hover:bg-[#0a0a0a]/60 transition-colors" />
                <div className="absolute inset-0 flex flex-col justify-end p-4 md:p-6">
                  <span className="text-[10px] tracking-widest text-[#ff5722] uppercase mb-1">
                    Relación {String(i + 1).padStart(2, "0")}
                  </span>
                  <h3 className="font-display text-lg md:text-2xl tracking-wide text-white">{mod.title}</h3>
                  <p className="text-[10px] md:text-xs text-gray-400 mt-1 md:mt-2">{mod.desc}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Evaluations Section */}
      <section id="evaluaciones" className="relative py-16 md:py-32 bg-[#0f0f0f]">
        <div className="relative z-10 max-w-7xl mx-auto px-4 md:px-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-16">
            <div>
              <h2 className="font-display text-4xl md:text-5xl lg:text-7xl tracking-wide leading-[0.9] mb-6 md:mb-8 text-white">
                EVALUACIONES
                <br />
                <span className="text-[#ff5722]">Y REPORTES</span>
              </h2>

              <p className="text-gray-400 text-xs md:text-sm leading-relaxed mb-6 md:mb-8">
                Sistema completo para crear, administrar y analizar evaluaciones docentes con inteligencia artificial integrada que genera preguntas personalizadas basadas en calificaciones bajas.
              </p>

              <div className="grid grid-cols-2 gap-3 md:gap-4">
                {evaluationModules.slice(0, 3).map((item) => (
                  <Link
                    key={item.title}
                    to={item.path}
                    className="p-3 md:p-4 border border-gray-800 hover:border-[#ff5722]/50 bg-[#111111]/50 backdrop-blur-sm transition-colors cursor-pointer"
                  >
                    <h4 className="text-xs md:text-sm font-medium mb-1 text-white">{item.title}</h4>
                    <p className="text-[10px] md:text-xs text-gray-400">{item.desc}</p>
                  </Link>
                ))}
              </div>
            </div>

            {/* Right side image for evaluations */}
            <div className="flex items-center justify-center">
              <div className="relative w-full h-64 md:h-80">
                <div
                  className="w-full h-full bg-cover bg-center rounded-lg"
                  style={{
                    backgroundImage: `url('https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=600&q=80')`,
                  }}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0a0a0a]/80 to-transparent rounded-lg"></div>
              </div>
            </div>
          </div>

          {/* Reportes section below */}
          <div className="mt-16 grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-16">
            <div id="reportes">
              <h2 className="font-display text-3xl md:text-4xl tracking-wide mb-6 text-white">
                <span className="text-[#ff5722]">REPORTES</span> DETALLADOS
              </h2>

              <p className="text-gray-400 text-xs md:text-sm leading-relaxed mb-6">
                Generación de reportes detallados con IA que proporcionan insights sobre el desempeño docente y tendencias académicas.
              </p>

              <div className="grid grid-cols-2 gap-3 md:gap-4">
                {evaluationModules.slice(3).map((item) => (
                  <Link
                    key={item.title}
                    to={item.path}
                    className="p-3 md:p-4 border border-gray-800 hover:border-[#ff5722]/50 bg-[#111111]/50 backdrop-blur-sm transition-colors cursor-pointer"
                  >
                    <h4 className="text-xs md:text-sm font-medium mb-1 text-white">{item.title}</h4>
                    <p className="text-[10px] md:text-xs text-gray-400">{item.desc}</p>
                  </Link>
                ))}
              </div>
            </div>

            {/* Right side image for reports */}
            <div className="flex items-center justify-center">
              <div className="relative w-full h-64 md:h-80">
                <div
                  className="w-full h-full bg-cover bg-center rounded-lg"
                  style={{
                    backgroundImage: `url('https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=600&q=80')`,
                  }}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0a0a0a]/80 to-transparent rounded-lg"></div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How it Works */}
      <section className="py-12 md:py-20 bg-[#0a0a0a]">
        <div className="max-w-4xl mx-auto px-4 md:px-6">
          <h2 className="font-display text-3xl md:text-4xl tracking-wide mb-8 text-center text-white">
            CÓMO FUNCIONA
          </h2>

          <CarouselSteps steps={[
            { step: "01", title: "Gestión de Jornadas", desc: "Crea jornadas (diurna, nocturna, fines de semana) para diferenciar horarios y grupos de estudiantes" },
            { step: "02", title: "Asociación Estudiante-Jornada", desc: "Vincula cada estudiante a una jornada específica para gestionar horarios y evaluaciones por turno" },
            { step: "03", title: "Creación de Materias y Módulos", desc: "Define materias y organiza en módulos académicos según programas educativos" },
            { step: "04", title: "Configuración de Horarios", desc: "Programa horarios específicos para cada jornada mediante ShiftSchedule (fecha, hora de inicio y fin)" },
            { step: "05", title: "Asignación de Profesores", desc: "Relaciona profesores a materias y jornadas específicas, permitiendo docencia en múltiples turnos" },
            { step: "06", title: "Inscripción de Estudiantes", desc: "Inscribe estudiantes en materias según su jornada, módulo y período académico" },
            { step: "07", title: "Evaluación por Cortes", desc: "Sistema automatizado de evaluación en 3 cortes académicos con preguntas base personalizadas" },
            { step: "08", title: "IA en Evaluaciones", desc: "Generación automática de preguntas específicas por IA cuando las calificaciones son bajas (< 2)" },
            { step: "09", title: "Generación de Reportes", desc: "Reportes consolidados por estudiante, corte académico y materia con análisis de IA" },
          ]} />
        </div>
      </section>

      {/* Footer Info */}
      <section className="py-10 md:py-16 bg-[#0f0f0f] border-t border-gray-800">
        <div className="max-w-7xl mx-auto px-4 md:px-6">
          <div className="flex flex-col md:flex-row justify-between items-start gap-6 md:gap-8">
            <div>
              <h3 className="font-display text-xl md:text-2xl tracking-wide mb-3 md:mb-4 text-white">CONFIGURACIÓN</h3>
              <div className="space-y-2 text-xs md:text-sm text-gray-400">
                <p>Backend: <span className="text-white font-mono text-[10px] md:text-xs">http://localhost:5000</span></p>
                <p>API Key: <span className="text-white font-mono text-[10px] md:text-xs">appsettings.json</span></p>
              </div>
            </div>

            <div className="md:text-right">
              <p className="text-[10px] md:text-xs tracking-widest text-gray-500 uppercase mb-1 md:mb-2">Sistema de</p>
              <p className="font-display text-lg md:text-xl tracking-wide text-white">Evaluación Docente IA</p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
