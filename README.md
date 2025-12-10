# Frontend - Sistema de Evaluación Docente con IA

Frontend independiente desarrollado en React + TypeScript + Vite para el sistema de evaluación docente con inteligencia artificial.

## Características

- **Gestión de Estudiantes**: Crear y visualizar estudiantes
- **Sesiones de Evaluación**: Crear y administrar sesiones de evaluación
- **Flujo de Evaluación Completo**:
  - Responder preguntas base con calificaciones de 1 a 5
  - Preguntas personalizadas generadas por IA cuando la calificación es baja (< 3.6)
  - Justificaciones de respuestas para preguntas personalizadas
  - Validación de respuestas duplicadas
  - Límite de 3 preguntas custom por pregunta base

## Requisitos Previos

- Node.js 18+ instalado
- Backend (MicroServicio-Evaluacion-Docente) corriendo
- API Key de OpenAI configurada en el backend

## Configuración

### 1. Configurar Variables de Entorno

Crea un archivo `.env` en la raíz del proyecto (o copia `.env.example`):

```bash
cp .env.example .env
```

Edita el archivo `.env` con la URL de tu API:

```env
# URL base del API del backend
VITE_API_BASE_URL=http://localhost:5000/api
```

**Valores por entorno:**
- **Desarrollo local**: `http://localhost:5000/api`
- **Producción**: `https://tu-dominio.com/api`

### 2. Instalar Dependencias

```bash
npm install
```

## Ejecución

```bash
# Modo desarrollo
npm run dev

# La aplicación estará disponible en http://localhost:5173
```

## Build para Producción

```bash
# Generar build de producción
npm run build

# Previsualizar build
npm run preview
```

Los archivos de producción se generarán en la carpeta `dist/`.

## Estructura del Proyecto

```
frontend-evaluacion-docente/
├── src/
│   ├── components/      # Componentes reutilizables
│   ├── pages/           # Páginas principales
│   │   ├── Dashboard.tsx
│   │   ├── Students.tsx
│   │   ├── EvaluationSessions.tsx
│   │   └── Evaluation.tsx
│   ├── services/        # Servicios API
│   │   └── api.ts
│   ├── types/           # Tipos TypeScript
│   │   └── index.ts
│   ├── App.tsx          # Componente principal con rutas
│   ├── App.css          # Estilos principales
│   └── main.tsx         # Punto de entrada
├── .env                 # Variables de entorno (no incluido en git)
├── .env.example         # Ejemplo de variables de entorno
├── package.json
└── vite.config.ts
```

## Uso

### 1. Crear un Estudiante

1. Navega a la sección "Estudiantes"
2. Haz clic en "Nuevo Estudiante"
3. Completa el formulario con:
   - Nombres
   - Apellidos
   - Email
   - Código de estudiante
4. Haz clic en "Crear Estudiante"

### 2. Crear una Sesión de Evaluación

1. Navega a la sección "Sesiones"
2. Haz clic en "Nueva Sesión"
3. Selecciona:
   - Estudiante
   - Profesor
   - Programa
   - Periodo
   - Módulo
   - Materia
   - Corte
4. Haz clic en "Crear Sesión"

### 3. Realizar una Evaluación

1. En la lista de sesiones, haz clic en "Evaluar"
2. Responde cada pregunta base seleccionando una calificación (1-5)
3. Si la calificación es baja (< 3.6):
   - La IA generará automáticamente una pregunta personalizada
   - Espera unos segundos mientras se procesa
   - Responde la pregunta personalizada con una justificación detallada
4. Continúa hasta completar todas las preguntas

## Flujo de Evaluación con IA

### Preguntas Base
- El estudiante califica aspectos del docente con puntajes de 1 a 5
- Cada pregunta base aborda un aspecto específico (dominio de materia, claridad, puntualidad, etc.)

### Preguntas Personalizadas (Custom)
- Se generan automáticamente cuando la calificación es < 3.6
- La IA crea preguntas específicas basadas en la pregunta base
- Máximo 3 preguntas custom por cada pregunta base mal calificada
- Si la justificación es suficiente, avanza a la siguiente pregunta base
- Si la justificación es insuficiente (ej: "no sé", "..."), genera otra pregunta custom

### Análisis de IA
- **Análisis de Score**: Determina si se debe generar una pregunta custom
- **Análisis de Justificación**: Evalúa si la respuesta del estudiante es suficiente
- **Generación de Preguntas**: Crea preguntas personalizadas y contextualizadas
- Todos los análisis se registran en logs con métricas de tokens utilizados

## Endpoints del Backend

La aplicación se comunica con los siguientes endpoints:

- `GET /api/students` - Listar estudiantes
- `POST /api/students` - Crear estudiante
- `GET /api/evaluationsession` - Listar sesiones
- `POST /api/evaluationsession` - Crear sesión
- `GET /api/evaluations/next-step` - Obtener siguiente pregunta
- `POST /api/evaluations/answer-base-question` - Responder pregunta base
- `POST /api/evaluations/answer-custom-question` - Responder pregunta custom

## Validaciones

- No se puede responder la misma pregunta base dos veces en una sesión
- No se puede responder la misma pregunta custom dos veces en una sesión
- Máximo 3 preguntas custom por pregunta base
- Las calificaciones deben estar entre 1 y 5
- Las justificaciones deben tener al menos 10 caracteres

## Características Técnicas

- **React 19** con hooks modernos
- **TypeScript** para type safety
- **React Router** para navegación
- **Vite** para desarrollo rápido
- **Fetch API** para comunicación con backend
- **CSS modular** con diseño responsive
- **Estado local** con useState y useEffect

## Build para Producción

```bash
npm run build
```

Los archivos de producción se generarán en la carpeta `dist/`.

## Notas de Desarrollo

- El backend debe estar corriendo antes de iniciar el frontend
- La API Key de OpenAI debe estar configurada en el backend
- Las preguntas custom pueden tardar 2-5 segundos en generarse
- Los errores 409 indican respuestas duplicadas (comportamiento esperado)

## Soporte

Para reportar problemas o sugerencias, consulta la guía de pruebas en `GUIA_PRUEBAS_POSTMAN.md` en la raíz del proyecto.
