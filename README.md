# Evaluacion Docente - Frontend

Frontend del Sistema de Evaluacion Docente para la **Universitaria de Colombia**. Aplicacion React + TypeScript que permite gestionar y ejecutar evaluaciones de profesores con inteligencia artificial integrada.

---

## Stack Tecnologico

| Componente | Tecnologia |
|---|---|
| Framework | React 19 + TypeScript |
| Build Tool | Vite 7 |
| Routing | React Router DOM 7 |
| Estilos | Tailwind CSS 4 |
| Graficos | Recharts |
| Exportacion | ExcelJS, jsPDF |
| Deploy | Docker + Railway.app |

---

## Estructura del Proyecto

```
frontend-evaluacion-docente/
├── src/
│   ├── components/              # Componentes reutilizables
│   │   ├── Header.tsx           # Navegacion responsive (desktop + mobile)
│   │   ├── Modal.tsx            # Dialogo modal generico
│   │   ├── SectionHub.tsx       # Grid layout para hubs
│   │   ├── AnimatedCounter.tsx  # Contadores animados del dashboard
│   │   ├── CarouselSteps.tsx    # Carrusel de pasos
│   │   └── ScrollButton.tsx     # Boton volver arriba
│   ├── pages/                   # Paginas organizadas por modulo
│   │   ├── Dashboard.tsx        # Inicio con estadisticas
│   │   ├── academic/            # Gestion academica (CRUD)
│   │   ├── assignments/         # Asignaciones
│   │   ├── evaluations/         # Flujo de evaluacion
│   │   ├── reports/             # Reportes y rankings
│   │   ├── settings/            # Configuracion
│   │   ├── ai/                  # Funciones de IA
│   │   └── hubs/                # Paginas hub de navegacion
│   ├── services/api.ts          # Cliente API centralizado
│   ├── types/index.ts           # Interfaces TypeScript
│   ├── hooks/useDebounce.ts     # Hook de debounce
│   ├── routes/AppRoutes.tsx     # Configuracion de rutas
│   └── style/index.css          # Estilos globales + Tailwind
├── Dockerfile                   # Build multi-stage (Node 20)
├── docker-compose.yml           # Setup Docker
└── .env.example                 # Variables de entorno ejemplo
```

---

## Modulos

### Dashboard
- Estadisticas en tiempo real con contadores animados
- Totales de profesores, estudiantes, programas, sesiones, inscripciones

### Gestion Academica
- CRUD completo: Profesores, Estudiantes, Programas, Materias, Modulos, Periodos, Cortes
- Filtrado jerarquico: Programa > Periodo > Modulo > Materia

### Asignaciones
- Profesor-Materia, Inscripciones de estudiantes, Materia-Modulo

### Evaluaciones
- Flujo interactivo de evaluacion con IA
- Preguntas base (escala 1-5) + preguntas custom generadas por IA para puntajes bajos
- Gestion de sesiones y resultados detallados

### Reportes
- Rankings de profesores con medallas y barras de progreso
- Reportes individuales por estudiante
- Resumenes de corte y asignatura generados por IA
- Exportacion a Excel y PDF

### Inteligencia Artificial
- Analisis de sentimiento de respuestas textuales
- Alertas tempranas para profesores con puntajes bajos
- Tendencias de rendimiento a lo largo del tiempo
- Sugerencias de horarios optimizados
- Felicitaciones personalizadas por IA

### Ajustes
- Jornadas y horarios de evaluacion
- Preguntas base del sistema
- Configuracion de periodos y cortes

---

## Configuracion Local

### Requisitos
- Node.js 18+
- Backend corriendo en `http://localhost:5000`

### Variables de Entorno

Crear archivo `.env` en la raiz:

```
VITE_API_BASE_URL=http://localhost:5000/api
VITE_API_KEY=tu-api-key
```

### Ejecucion

```bash
npm install
npm run dev
```

La aplicacion estara disponible en `http://localhost:5173`

### Build Produccion

```bash
npm run build
```

Los archivos se generan en `dist/`.

### Docker

```bash
docker build -t ev-docente-frontend .
docker run -p 3000:3000 ev-docente-frontend
```

---

## Navegacion (Rutas)

| Hub | Ruta | Paginas |
|---|---|---|
| Dashboard | `/` | Estadisticas generales |
| Gestion | `/gestion` | Profesores, Estudiantes, Programas, Materias, Modulos |
| Evaluaciones | `/evaluaciones` | Sesiones, Evaluacion interactiva, Resultados |
| Reportes | `/reportes` | Rankings, Reportes, Resumenes de corte/asignatura |
| IA | `/ia` | Sentimiento, Sugerencias, Felicitaciones |
| Ajustes | `/ajustes` | Jornadas, Horarios, Preguntas base |

---

## Identidad Visual

- Colores: Navy `#030568`, Dorado `#facc15`, Blanco `#ffffff`
- Diseño responsive (desktop + mobile con drawer)
- Idioma: Espanol
