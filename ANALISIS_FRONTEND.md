# 📊 Análisis Frontend - Geo Proyect Frontend

> **Análisis completo del frontend Nuxt 3 del proyecto GeoInformática**  
> Fecha: 21 de enero de 2026

---

## 🎯 Propósito General del Frontend

**Geo Proyect Frontend** es una aplicación web SPA (Single Page Application) construida con **Nuxt 3** que proporciona una interfaz interactiva para la búsqueda, recomendación y análisis de propiedades inmobiliarias en Santiago de Chile.

### Objetivos Principales

1. **Sistema de Recomendaciones ML Avanzado** - Chatbot conversacional que guía al usuario en la configuración de preferencias detalladas
2. **Visualización Geoespacial** - Mapas interactivos con Leaflet mostrando propiedades y servicios cercanos
3. **Predicción de Satisfacción** - Integración con modelo LightGBM (R²=0.86) para estimar satisfacción de venta
4. **Análisis Comparativo** - Dashboard y herramientas para comparar múltiples propiedades

---

## 🏗️ Arquitectura del Frontend

### Stack Tecnológico

```json
{
  "framework": "Nuxt 3.15.2 (Vue 3)",
  "rendering": "CSR (Client-Side Rendering)",
  "state_management": "Pinia 2.3.1",
  "ui_framework": "TailwindCSS 3.4 + PrimeVue 4.4",
  "maps": "Leaflet 1.9.4",
  "charts": "Chart.js 4.5.1",
  "icons": "PrimeIcons 7.0 + Heroicons 2.2",
  "language": "TypeScript"
}
```

### Configuración Clave (`nuxt.config.ts`)

```typescript
export default defineNuxtConfig({
  ssr: false,  // ⚠️ CSR puro (sin Server-Side Rendering)
  
  runtimeConfig: {
    public: {
      apiBase: "http://localhost:3000",
      predictionApiUrl: "http://localhost:8000/api/v1"  // Backend FastAPI
    }
  },
  
  modules: ['@nuxtjs/tailwindcss', '@pinia/nuxt'],
  
  css: [
    '~/assets/css/main.css',
    'leaflet/dist/leaflet.css'
  ]
})
```

**URLs del Backend:**
- **Interno (Docker):** `http://backend:8000/api/v1`
- **Externo (Desarrollo):** `http://localhost:8000/api/v1`

---

## 📁 Estructura del Proyecto

```
geo-proyect-frontend/
├── pages/                    # Páginas/Rutas de Nuxt
│   ├── index.vue            # Landing page
│   ├── dashboard.vue        # Dashboard principal
│   ├── recomendacionesML.vue ⭐ # Sistema ML avanzado
│   ├── chatRecommendations.vue # Chatbot legacy
│   ├── propertySearch.vue   # Búsqueda tradicional
│   └── satisfaccion.vue     # Predicción de satisfacción
│
├── components/              # Componentes reutilizables
│   ├── ChatBotML.vue ⭐     # Chatbot conversacional ML
│   ├── Map.vue ⭐           # Mapa interactivo con Leaflet
│   ├── PropiedadCardML.vue  # Card de propiedad (lista)
│   ├── ImportanceSlider.vue # Slider de preferencias (-10 a +10)
│   ├── MapLocationPicker.vue # Selector de ubicación
│   └── NavBar.vue / Footer.vue
│
├── services/ ⭐             # Capa de servicios (API calls)
│   ├── recommendationMLService.ts
│   ├── satisfaccionService.ts
│   ├── predictionService.ts
│   ├── dashboardService.ts
│   └── pointsOfInterestService.ts
│
├── composables/             # Lógica reutilizable
│   └── (vacío actualmente)
│
├── assets/css/              # Estilos globales
│   └── main.css
│
├── public/                  # Archivos estáticos
│   └── (favicon, etc.)
│
├── nuxt.config.ts           # Configuración Nuxt
├── tailwind.config.js       # Configuración Tailwind
├── tsconfig.json            # TypeScript config
└── package.json             # Dependencias
```

---

## 🎯 Vista Principal: `recomendacionesML.vue`

### Propósito

Página principal del sistema de recomendaciones ML que permite al usuario:
1. Configurar preferencias detalladas mediante chatbot conversacional
2. Visualizar propiedades recomendadas en un mapa interactivo
3. Ver detalles completos de cada propiedad (scoring, satisfacción ML, distancias)
4. Comparar múltiples propiedades

### Layout de la Vista

```
┌────────────────────────────────────────────────────────┐
│                     NavBar                             │
├──────────────────┬─────────────────────────────────────┤
│                  │                                     │
│   ChatBotML      │   - Card Info Propiedad (sticky)   │
│   (Columna Izq)  │   - Mapa Leaflet (todas props)     │
│                  │   (Columna Derecha)                 │
│   - Mensajes     │                                     │
│   - Preferencias │   * Marcadores con cluster         │
│   - Sliders      │   * Popup al hacer clic            │
│   - Multi-select │   * POIs cercanos (opcional)       │
│                  │   * Radio de búsqueda              │
│                  │                                     │
└──────────────────┴─────────────────────────────────────┘
```

### Estados Reactivos Principales

```typescript
// Estado de búsqueda
const todasLasRecomendaciones = ref<PropiedadRecomendadaML[]>([])
const buscandoPropiedades = ref(false)
const paginaActual = ref(1)
const propiedadesPorPagina = 25

// Propiedad seleccionada (del mapa)
const propiedadSeleccionada = ref<PropiedadRecomendadaML | null>(null)

// Metadata del modelo ML
const metadataML = ref<any>(null)

// UI
const mostrarModalDetalles = ref(false)
const showToast = ref(false)
const toastMessage = ref('')
```

### Flujo de Interacción Usuario

```
1. Usuario inicia búsqueda
   ├─→ Chatbot guía con preguntas
   ├─→ Usuario configura preferencias (pesos, filtros, etc.)
   └─→ Emite evento @preferencias-completas

2. Vista recibe preferencias
   ├─→ handlePreferenciasCompletas(preferencias)
   ├─→ Llama a obtenerRecomendacionesML(preferencias, 9999)
   └─→ Backend procesa y retorna propiedades rankeadas

3. Backend responde con recomendaciones
   ├─→ todasLasRecomendaciones = response.recomendaciones
   ├─→ Renderiza TODAS las propiedades en mapa
   └─→ Usuario puede hacer clic en marcadores

4. Usuario selecciona propiedad en mapa
   ├─→ onPropertySelected(propiedad)
   ├─→ propiedadSeleccionada = encontrada
   ├─→ Card de info se actualiza (sticky)
   └─→ Puede abrir modal de detalles completos

5. (Opcional) Usuario busca servicios cercanos
   ├─→ Map.vue consulta /puntos-interes-cercanos
   ├─→ Muestra POIs (metro, colegios, supermercados, etc.)
   └─→ Filtra por tipo de servicio
```

---

## 🔌 Integración con Backend - Endpoints y Requests

### 1. **Obtener Recomendaciones ML** ⭐

**Service:** `recommendationMLService.ts`  
**Función:** `obtenerRecomendacionesML(preferencias, limit)`

#### Request

```typescript
POST http://localhost:8000/api/v1/recomendaciones-ml?limit=9999
Content-Type: application/json

{
  // Hard constraints
  "precio_min": 50000000,
  "precio_max": 150000000,
  "superficie_min": 50,
  "superficie_max": 150,
  "dormitorios_min": 2,
  "dormitorios_max": 4,
  "banos_min": 1,
  "estacionamientos_min": 1,
  
  // Ubicación
  "comunas_preferidas": ["Santiago", "Ñuñoa"],
  "comunas_evitar": [],
  "tipo_inmueble_preferido": "Departamento",
  
  // Preferencias de transporte
  "transporte": {
    "importancia_metro": 8,              // -10 a +10
    "distancia_maxima_metro_m": 1000,
    "importancia_buses": 5
  },
  
  // Preferencias de educación
  "educacion": {
    "importancia_colegios": 6,
    "distancia_maxima_colegios_m": 1500,
    "importancia_universidades": 0
  },
  
  // Preferencias de salud
  "salud": {
    "importancia_consultorios": 5,
    "distancia_maxima_consultorios_m": 2000,
    "importancia_hospitales": 7,
    "importancia_farmacias": 4
  },
  
  // Preferencias de servicios
  "servicios": {
    "importancia_supermercados": 8,
    "distancia_maxima_supermercados_m": 800,
    "importancia_malls": 3,
    "importancia_restaurantes": 4
  },
  
  // Preferencias de áreas verdes
  "areas_verdes": {
    "importancia_parques": 6,
    "distancia_maxima_parques_m": 1500,
    "importancia_ciclovias": 2
  },
  
  // Preferencias de edificio (solo para Departamento)
  "edificio": {
    "gastos_comunes_max": 150000,
    "importancia_gastos_bajos": 7,
    "importancia_piso_alto": 5,
    "piso_minimo": 3,
    "importancia_orientacion": 4,
    "orientaciones_preferidas": ["Norte", "Oriente"],
    "necesita_terraza": false,
    "importancia_terraza": 2,
    "tipo_preferido": "exterior",
    "importancia_privacidad": 6,
    "departamentos_por_piso_max": 4
  },
  
  // Pesos globales (suman ~1.0)
  "peso_precio": 0.20,
  "peso_ubicacion": 0.12,
  "peso_tamano": 0.08,
  "peso_transporte": 0.15,
  "peso_educacion": 0.10,
  "peso_salud": 0.10,
  "peso_servicios": 0.08,
  "peso_areas_verdes": 0.05,
  "peso_edificio": 0.12
}
```

#### Response

```typescript
{
  "total_encontradas": 2655,
  "total_analizadas": 8051,
  "recomendaciones": [
    {
      "id": 4523,
      "direccion": "Avenida Vicuña Mackenna 4860",
      "comuna": "Ñuñoa",
      "tipo_propiedad": "Departamento",
      "precio": 85000000,  // CLP
      "superficie_util": 68.5,
      "dormitorios": 2,
      "banos": 2,
      "estacionamientos": 1,
      "latitud": -33.4565,
      "longitud": -70.6143,
      
      // Características adicionales
      "gastos_comunes": 75000,
      "orientacion": "Norte",
      "numero_piso": 8,
      "cantidad_pisos": 15,
      "bodegas": 1,
      
      // Scoring
      "score_total": 87.3,          // 0-100
      "score_confianza": 0.92,      // 0-1
      "scores_por_categoria": [
        {
          "categoria": "precio",
          "score": 85.2,
          "peso": 0.20,
          "contribucion": 17.04,
          "explicacion": "Precio competitivo para la zona",
          "factores_positivos": ["Dentro del rango preferido", "Buen precio/m²"],
          "factores_negativos": []
        },
        {
          "categoria": "transporte",
          "score": 92.5,
          "peso": 0.15,
          "contribucion": 13.88,
          "explicacion": "Excelente acceso a transporte público",
          "factores_positivos": ["Metro Ñuñoa a 450m", "5 líneas de bus cercanas"],
          "factores_negativos": []
        },
        // ... más categorías
      ],
      
      // Satisfacción ML (LightGBM)
      "satisfaccion_score": 8.2,     // 0-10
      "satisfaccion_nivel": "Excelente",
      
      // Explicación
      "resumen_explicacion": "Departamento en ubicación privilegiada con excelente conectividad",
      "puntos_fuertes": [
        "Metro a menos de 500m",
        "Gastos comunes moderados",
        "Piso alto con buena orientación",
        "Zona consolidada con servicios"
      ],
      "puntos_debiles": [
        "Baños compartidos (2 dorms, 2 baños)",
        "Sin estacionamiento de visitas"
      ],
      
      // Distancias (en metros)
      "distancias": {
        "metro": 450,
        "supermercado": 320,
        "colegio": 800,
        "hospital": 1200,
        "parque": 650
      }
    }
    // ... más propiedades (hasta 9999)
  ],
  "preferencias_aplicadas": { /* echo de preferencias */ },
  "modelo_version": "v2.0_lightgbm",
  "timestamp": "2026-01-21T15:30:45Z",
  "sugerencias": [
    "Considera ampliar el rango de precio para más opciones",
    "Estación Central tiene propiedades similares más económicas"
  ]
}
```

### 2. **Búsqueda Rápida (sin preferencias específicas)**

**Función:** `busquedaRapida()`

```typescript
// Usa preferencias por defecto balanceadas
const preferenciasDefault: PreferenciasDetalladasML = {
  peso_precio: 0.2,
  peso_ubicacion: 0.12,
  peso_tamano: 0.08,
  peso_transporte: 0.15,
  peso_educacion: 0.1,
  peso_salud: 0.1,
  peso_servicios: 0.08,
  peso_areas_verdes: 0.05,
  peso_edificio: 0.12
}

// Solicita hasta 500 propiedades
const response = await obtenerRecomendacionesML(preferenciasDefault, 500)
```

### 3. **Obtener Puntos de Interés Cercanos**

**Service:** `pointsOfInterestService.ts`  
**Componente:** `Map.vue`

#### Request

```typescript
POST http://localhost:8000/api/v1/puntos-interes-cercanos
Content-Type: application/json

{
  "latitud": -33.4565,
  "longitud": -70.6143,
  "radio_metros": 1000,
  "tipos": [
    "metro",
    "colegio",
    "supermercado",
    "centro_medico",
    "parque"
  ]
}
```

#### Response

```typescript
{
  "centro": {
    "latitud": -33.4565,
    "longitud": -70.6143
  },
  "radio_metros": 1000,
  "total_encontrados": 47,
  "puntos_por_tipo": {
    "metro": 2,
    "colegio": 8,
    "supermercado": 5,
    "centro_medico": 3,
    "parque": 4
  },
  "puntos": [
    {
      "id": 102,
      "tipo": "metro",
      "nombre": "Metro Ñuñoa",
      "direccion": "Avenida Irarrázaval 3500",
      "latitud": -33.4570,
      "longitud": -70.6135,
      "distancia_metros": 450,
      "descripcion": "Línea 6 - Estación Ñuñoa",
      "telefono": null,
      "horario": "06:00 - 23:00"
    },
    {
      "id": 523,
      "tipo": "supermercado",
      "nombre": "Unimarc Irarrázaval",
      "direccion": "Av. Irarrázaval 3650",
      "latitud": -33.4555,
      "longitud": -70.6150,
      "distancia_metros": 320,
      "descripcion": null,
      "telefono": "+56 2 2222 3333",
      "horario": "08:00 - 22:00"
    }
    // ... más puntos
  ]
}
```

### 4. **Predicción de Satisfacción Individual** (Página separada)

**Service:** `satisfaccionService.ts`  
**Página:** `satisfaccion.vue`

#### Request

```typescript
POST http://localhost:8000/api/v1/predecir-satisfaccion
Content-Type: application/json

{
  "superficie_util": 68.5,
  "dormitorios": 2,
  "banos": 2,
  "precio_uf": 2267,  // precio_clp / 37500
  "comuna": "Ñuñoa",
  "tipo_propiedad": "departamento",
  "latitud": -33.4565,
  "longitud": -70.6143,
  "dist_transporte_min_m": 450,
  "dist_educacion_min_m": 800,
  "dist_salud_min_m": 1200,
  "dist_areas_verdes_m": 650,
  "dist_comercio_m": 320
}
```

#### Response

```typescript
{
  "satisfaccion": 8.2,
  "nivel": "Excelente",
  "emoji": "🎉",
  "descripcion": "Esta propiedad destaca por sus excepcionales características y ubicación",
  "escala": "Escala de 0 a 10",
  "confianza": 0.8697,  // R² del modelo LightGBM
  "features_usadas": 15,
  "detalles": {
    "precio_m2_uf": 33.1,
    "m2_por_dormitorio": 34.25,
    "ratio_bano_dorm": 1.0,
    "total_habitaciones": 4,
    "comuna": "Ñuñoa",
    "tipo": "departamento"
  }
}
```

---

## 🧩 Componentes Clave

### 1. `ChatBotML.vue` - Chatbot Conversacional

**Propósito:** Guía al usuario mediante preguntas para configurar preferencias detalladas.

#### Características

- **Flujo dinámico**: El usuario elige qué temas responder (multi-select)
- **4 preguntas obligatorias**:
  1. Presupuesto (rango min/max en CLP)
  2. Dormitorios (min/max)
  3. Tipo de inmueble (Casa/Departamento/Ambos)
  4. Ubicación (comunas preferidas/evitar)

- **6 temas opcionales** (usuario decide cuáles responder):
  1. Transporte (importancia metro, buses, distancias)
  2. Educación (colegios, universidades)
  3. Salud (hospitales, consultorios, farmacias)
  4. Áreas Verdes (parques, plazas, ciclovías)
  5. Edificio (gastos comunes, piso, orientación, terraza)
  6. Ambiente (seguridad, ruido, comercio)

- **Sliders de importancia**: Rango de -10 (evitar) a +10 (muy importante)
- **Preferencias negativas**: Ej. "Prefiero LEJOS del metro" (-8)

#### Emisión de Evento

```typescript
// Cuando el usuario completa el flujo
emit('preferencias-completas', {
  precio_min: 50000000,
  precio_max: 150000000,
  // ... todas las preferencias configuradas
  peso_precio: 0.20,
  peso_transporte: 0.15,
  // ... pesos de categorías
})
```

### 2. `Map.vue` - Mapa Interactivo Leaflet

**Propósito:** Visualiza propiedades en mapa con clustering, popup y servicios cercanos.

#### Props

```typescript
{
  propiedades: PropiedadMapa[],        // Todas las propiedades a mostrar
  selectedProperty: PropiedadMapa | null  // Propiedad actualmente seleccionada
}
```

#### Eventos

```typescript
// Cuando el usuario hace clic en un marcador
emit('property-selected', propiedad)
```

#### Funcionalidades

1. **Marcadores de propiedades**
   - Color según score (verde >80, azul >60, naranja >40)
   - Clustering automático cuando hay muchos marcadores
   - Popup con información básica

2. **Puntos de interés (POI)**
   - Botón "Buscar Servicios" (solo cuando hay propiedad seleccionada)
   - Radio de búsqueda ajustable (500m - 3km)
   - Filtros por tipo: colegios, supermercados, metro, salud, parques
   - Íconos diferenciados por categoría

3. **Controles**
   - Pantalla completa
   - Zoom
   - Círculo de radio de búsqueda
   - Toggle mostrar/ocultar POIs

### 3. `ImportanceSlider.vue` - Slider de Preferencias

**Propósito:** Control deslizante de -10 a +10 para indicar importancia.

```typescript
// Props
{
  modelValue: number,      // -10 a +10
  label: string,           // "Cercanía al metro"
  helpText?: string        // Texto explicativo
}

// Colores dinámicos
-10 a -5: Rojo (Evitar mucho)
-4 a -1:  Naranja (Evitar)
0:        Gris (Neutro)
1 a 5:    Azul (Importante)
6 a 10:   Verde (Muy importante)
```

---

## 📊 Tipos TypeScript Principales

### Preferencias ML

```typescript
interface PreferenciasDetalladasML {
  // Hard constraints
  precio_min?: number
  precio_max?: number
  superficie_min?: number
  superficie_max?: number
  dormitorios_min?: number
  dormitorios_max?: number
  banos_min?: number
  estacionamientos_min?: number
  
  // Ubicación
  comunas_preferidas?: string[]
  comunas_evitar?: string[]
  tipo_inmueble_preferido?: string
  
  // Preferencias por categoría (objetos anidados)
  transporte?: PreferenciasTransporte
  educacion?: PreferenciasEducacion
  salud?: PreferenciasSalud
  servicios?: PreferenciasServicios
  areas_verdes?: PreferenciasAreasVerdes
  edificio?: PreferenciasEdificio
  
  // Pesos globales (suman ~1.0)
  peso_precio: number
  peso_ubicacion: number
  peso_tamano: number
  peso_transporte: number
  peso_educacion: number
  peso_salud: number
  peso_servicios: number
  peso_areas_verdes: number
  peso_edificio: number
}
```

### Propiedad Recomendada

```typescript
interface PropiedadRecomendadaML {
  id: number
  direccion: string
  comuna: string
  tipo_propiedad: string
  precio: number  // CLP
  superficie_util: number
  dormitorios: number
  banos: number
  estacionamientos: number
  latitud: number
  longitud: number
  
  // Características edificio
  gastos_comunes?: number
  orientacion?: string
  numero_piso?: number
  cantidad_pisos?: number
  bodegas?: number
  
  // Scoring
  score_total: number          // 0-100 (compatibilidad)
  score_confianza: number      // 0-1
  scores_por_categoria: ScoreML[]
  
  // Satisfacción ML
  satisfaccion_score?: number  // 0-10
  satisfaccion_nivel?: string  // Excelente/Bueno/Regular/Bajo
  
  // Explicación
  resumen_explicacion: string
  puntos_fuertes: string[]
  puntos_debiles: string[]
  
  // Distancias
  distancias: Record<string, number>
}
```

---

## 🎨 Estilos y UX

### Paleta de Colores (Tailwind)

```css
/* Scoring de compatibilidad */
score >= 80: text-green-600 (Excelente)
score >= 60: text-blue-600 (Bueno)
score >= 40: text-orange-600 (Regular)
score < 40:  text-gray-600 (Bajo)

/* Satisfacción ML */
satisfaccion >= 8: text-green-600 bg-green-100 (Excelente)
satisfaccion >= 6: text-blue-600 bg-blue-100 (Bueno)
satisfaccion >= 4: text-orange-500 bg-amber-100 (Regular)
satisfaccion < 4:  text-red-500 bg-red-100 (Bajo)

/* Tipos de propiedad */
Departamento: bg-blue-100 text-blue-800
Casa:         bg-green-100 text-green-800
```

### Animaciones

```css
@keyframes fadeIn { /* 0.5s ease-out */ }
@keyframes slideUp { /* 0.3s ease-out */ }
@keyframes spin { /* loading */ }
@keyframes bounce { /* hover effects */ }
```

### Responsive

- **Desktop (lg+)**: Layout 2 columnas (Chatbot | Mapa)
- **Tablet (md)**: Columnas apiladas
- **Mobile (sm)**: Stack vertical, mapa reducido

---

## 🔄 Flujo Completo de Búsqueda (Caso de Uso Real)

### Paso 1: Usuario abre `/recomendacionesML`

```
Estado inicial:
- todasLasRecomendaciones = []
- buscandoPropiedades = false
- propiedadSeleccionada = null

Vista muestra:
- Chatbot con mensaje de bienvenida
- Botón "Búsqueda Rápida" (sin chatbot)
- Área derecha vacía
```

### Paso 2: Usuario inicia chatbot

```
Chatbot pregunta:
1. "¿Cuál es tu presupuesto?" → Inputs min/max CLP
2. "¿Cuántos dormitorios?" → Inputs min
3. "¿Casa o Departamento?" → Opciones: Casa / Departamento / Ambos
4. "¿En qué comunas?" → Multi-select: Santiago, Ñuñoa, La Reina, Estación Central

5. "¿Qué temas te interesan?" → Multi-select:
   - Transporte
   - Educación
   - Salud
   - Áreas Verdes
   - Características del Edificio
   - Ambiente del Barrio
```

### Paso 3: Usuario configura tema "Transporte"

```
Chatbot:
1. Slider "Cercanía al metro" → Usuario: +8 (Muy importante)
   → peso_transporte aumenta automáticamente
2. Input "Distancia máxima al metro" → Usuario: 1000m
3. Slider "Cercanía a buses" → Usuario: +4 (Importante)
```

### Paso 4: Usuario completa configuración

```typescript
// ChatBotML emite evento
emit('preferencias-completas', {
  precio_min: 60000000,
  precio_max: 120000000,
  dormitorios_min: 2,
  dormitorios_max: 3,
  tipo_inmueble_preferido: "Departamento",
  comunas_preferidas: ["Ñuñoa", "Santiago"],
  
  transporte: {
    importancia_metro: 8,
    distancia_maxima_metro_m: 1000,
    importancia_buses: 4
  },
  
  educacion: {
    importancia_colegios: 6,
    distancia_maxima_colegios_m: 1500
  },
  
  peso_precio: 0.20,
  peso_transporte: 0.18,  // Aumentado por importancia metro=8
  peso_educacion: 0.12,
  peso_ubicacion: 0.12,
  // ... resto de pesos
})
```

### Paso 5: Vista solicita recomendaciones al backend

```typescript
// recomendacionesML.vue
async handlePreferenciasCompletas(preferencias) {
  buscandoPropiedades.value = true
  
  const response = await obtenerRecomendacionesML(preferencias, 9999)
  
  todasLasRecomendaciones.value = response.recomendaciones  // 2,134 propiedades
  metadataML.value = {
    modelo_version: "v2.0_lightgbm",
    total_propiedades_evaluadas: 8051,
    tiempo_procesamiento_ms: 1200
  }
  
  buscandoPropiedades.value = false
  mostrarToast("2,134 propiedades encontradas")
}
```

### Paso 6: Mapa renderiza propiedades

```typescript
// Map.vue recibe props
propiedades: [
  { id: 1523, latitud: -33.456, longitud: -70.614, score: 89.3, ... },
  { id: 2801, latitud: -33.442, longitud: -70.635, score: 87.1, ... },
  // ... 2,132 propiedades más
]

// Leaflet crea marcadores con clustering
// Color según score:
// - Verde: score >= 80 (374 propiedades)
// - Azul: score >= 60 (1,256 propiedades)
// - Naranja: score >= 40 (504 propiedades)
```

### Paso 7: Usuario hace clic en marcador del mapa

```typescript
// Map.vue emite evento
emit('property-selected', {
  id: 1523,
  direccion: "Avenida Irarrázaval 4650",
  score: 89.3,
  // ... datos completos
})

// recomendacionesML.vue captura evento
onPropertySelected(propiedad) {
  const encontrada = todasLasRecomendaciones.value.find(p => p.id === propiedad.id)
  propiedadSeleccionada.value = encontrada
}

// Card de información se actualiza automáticamente (reactivo)
```

### Paso 8: Card muestra detalles

```
┌────────────────────────────────────────┐
│ 🏢 Departamento                        │
│ Dirección: Av. Irarrázaval 4650        │
│ Comuna: Ñuñoa                          │
│ Precio: 2,267 UF ($85.012.500)        │
├────────────────────────────────────────┤
│ Atributos:                             │
│ 🛏️  2 dorms  🚿 2 baños  📐 68.5 m²   │
│ ⭐ Score: 89.3/100 (Excelente)        │
│ 🎉 Satisfacción ML: 8.2/10 (Excelente)│
├────────────────────────────────────────┤
│ Puntos Fuertes:                        │
│ • Metro a 450m (Línea 6)               │
│ • Supermercado a 320m                  │
│ • Piso alto (8/15) orientación Norte   │
│ • Gastos comunes moderados ($75.000)   │
│                                        │
│ Puntos Débiles:                        │
│ • Sin estacionamiento de visitas       │
│                                        │
│ [Ver más detalles →]                   │
└────────────────────────────────────────┘
```

### Paso 9: Usuario busca servicios cercanos

```typescript
// Usuario hace clic en botón "Buscar Servicios"
// Map.vue ejecuta
async buscarServiciosCercanos() {
  loadingPOI.value = true
  
  const response = await fetch('http://localhost:8000/api/v1/puntos-interes-cercanos', {
    method: 'POST',
    body: JSON.stringify({
      latitud: -33.4565,
      longitud: -70.6143,
      radio_metros: 1000,
      tipos: ["metro", "colegio", "supermercado", "centro_medico", "parque"]
    })
  })
  
  puntosDeInteres.value = await response.json()
  loadingPOI.value = false
  showPOI.value = true
  
  mostrarPuntosDeInteres()  // Renderiza marcadores en mapa
}

// Panel lateral muestra:
┌─────────────────────────────┐
│ 📍 Servicios Cercanos       │
├─────────────────────────────┤
│ Radio: [●────────] 1000m    │
├─────────────────────────────┤
│ ☑️ 📚 Colegios (8)          │
│ ☑️ 🛒 Supermercados (5)     │
│ ☑️ 🚇 Metro (2)             │
│ ☑️ 🏥 Salud (3)             │
│ ☑️ 🌳 Parques (4)           │
└─────────────────────────────┘

// Mapa muestra íconos diferenciados:
// 🔵 Metro (azul)
// 🟣 Colegios (morado)
// 🟠 Supermercados (naranja)
// 🔴 Salud (rojo)
// 🟢 Parques (verde)
```

### Paso 10: Usuario abre modal de detalles

```typescript
// Usuario hace clic en "Ver más detalles"
mostrarModalDetalles.value = true

// Modal muestra:
// - Info completa de ubicación
// - Precio detallado (UF + CLP)
// - Características principales (grid 4 columnas)
// - Características del edificio
// - Scores (compatibilidad + satisfacción ML)
// - Puntos fuertes/débiles expandidos
// - [Botón Cerrar]
```

---

## 📈 Métricas y Performance

### Tamaño de Payloads

```
Request recomendaciones-ml: ~2-4 KB (JSON comprimido)
Response recomendaciones-ml: ~800 KB - 3 MB (depende de limit)
  - 10 propiedades: ~50 KB
  - 100 propiedades: ~500 KB
  - 1000 propiedades: ~5 MB
  - 9999 propiedades: hasta 50 MB (no recomendado)

Request puntos-interes-cercanos: ~0.5 KB
Response puntos-interes-cercanos: ~10-50 KB (depende de radio y tipos)
```

### Tiempos de Respuesta (promedio)

```
Backend FastAPI (localhost):
- /recomendaciones-ml (100 props): 200-400ms
- /recomendaciones-ml (1000 props): 800-1500ms
- /puntos-interes-cercanos: 50-150ms
- /predecir-satisfaccion: 20-50ms

Frontend (render):
- Mapa Leaflet con 100 marcadores: <100ms
- Mapa Leaflet con 1000 marcadores (clustering): 200-500ms
- Mapa Leaflet con 5000 marcadores (clustering): 1000-2000ms
- ChatBotML (render mensaje): <50ms
```

### Recomendaciones de Optimización

1. **Limitar propiedades en mapa**
   - Actual: se piden hasta 9999 (puede saturar)
   - Recomendado: máximo 500-1000 propiedades
   - Alternativa: Paginación en backend + scroll infinito

2. **Lazy loading de servicios**
   - ✅ Ya implementado (solo se cargan al hacer clic)
   - Mejora: Cache de servicios por ubicación

3. **Clustering de marcadores**
   - ✅ Ya implementado en Map.vue
   - Leaflet.markercluster agrupa automáticamente

4. **Debounce en sliders**
   - Actual: eventos instantáneos
   - Mejora: debounce 300ms para evitar re-renders

---

## 🧪 Testing y Debugging

### Cómo probar el flujo completo

```bash
# 1. Backend levantado
cd geo-proyect-backend
docker compose up -d

# 2. Frontend en desarrollo
cd geo-proyect-frontend
npm run dev

# 3. Abrir navegador
http://localhost:3000/recomendacionesML

# 4. Flujo de prueba:
#    - Iniciar chatbot
#    - Configurar presupuesto: 50M - 100M
#    - Dormitorios: 2-3
#    - Tipo: Departamento
#    - Comuna: Ñuñoa
#    - Seleccionar tema: Transporte
#    - Slider metro: +8
#    - Distancia max: 1000m
#    - Completar búsqueda
#    - Verificar que aparecen propiedades en mapa
#    - Hacer clic en marcador verde (score alto)
#    - Verificar card de info
#    - Buscar servicios cercanos
#    - Ver modal de detalles
```

### Console logs útiles

```typescript
// En recomendacionesML.vue
console.log('Preferencias recibidas:', preferencias)
console.log('Propiedades encontradas:', response.recomendaciones.length)
console.log('Propiedad seleccionada:', propiedadSeleccionada.value)

// En Map.vue
console.log('Propiedades en mapa:', propiedades.length)
console.log('POIs encontrados:', puntosDeInteres.value)

// En ChatBotML.vue
console.log('Mensaje actual:', messages.value[messages.value.length - 1])
console.log('Preferencias parciales:', preferencias.value)
```

### Errores comunes

```
Error: "Cannot connect to backend"
→ Verificar que backend esté en http://localhost:8000
→ Verificar CORS en backend (debe permitir localhost:3000)

Error: "Mapa no se muestra"
→ Verificar que leaflet.css esté importado en nuxt.config.ts
→ Verificar que el div#map tenga altura definida (h-full)

Error: "Propiedades no aparecen en mapa"
→ Verificar que latitud/longitud no sean null
→ Verificar que propiedadesMapa tenga datos
→ Console.log(propiedadesMapa.value)

Error: "POIs no se cargan"
→ Verificar que selectedPropertyInfo esté definido
→ Verificar endpoint /puntos-interes-cercanos en backend
→ Verificar que tabla puntos_interes tenga datos
```

---

## 📚 Recursos y Documentación

### Enlaces Útiles

- **Nuxt 3:** https://nuxt.com/docs
- **Vue 3 Composition API:** https://vuejs.org/guide/extras/composition-api-faq.html
- **Leaflet:** https://leafletjs.com/reference.html
- **PrimeVue:** https://primevue.org/
- **TailwindCSS:** https://tailwindcss.com/docs

### Archivos de Configuración

```
nuxt.config.ts     - Configuración principal de Nuxt
tailwind.config.js - Colores, fuentes, breakpoints
tsconfig.json      - TypeScript config
package.json       - Dependencias y scripts
```

### Scripts NPM

```bash
npm run dev       # Desarrollo (http://localhost:3000)
npm run build     # Build para producción
npm run preview   # Preview del build
npm run generate  # Generación estática (SSG)
```

---

## 🎯 Próximas Mejoras Sugeridas

1. **Paginación/Scroll Infinito**
   - Actual: se cargan todas las propiedades en mapa (puede ser lento)
   - Mejora: cargar primeras 100, luego cargar más al hacer zoom

2. **Filtros en tiempo real**
   - Agregar sliders en UI para filtrar propiedades ya cargadas
   - Sin hacer nueva request al backend

3. **Comparador de propiedades**
   - Permitir seleccionar múltiples propiedades
   - Vista lado a lado con scoring comparativo

4. **Guardado de búsquedas**
   - Persistir preferencias en localStorage
   - Historial de búsquedas recientes

5. **Modo offline/caché**
   - Service Worker para cachear propiedades
   - Funcionalidad básica sin conexión

6. **Modo oscuro**
   - Toggle en NavBar
   - Mapa con tiles oscuros (CartoDB Dark Matter)

7. **Compartir propiedad**
   - Link directo a propiedad específica
   - Ruta: /propiedad/:id

8. **Notificaciones push**
   - Alertas cuando aparecen nuevas propiedades que cumplan criterios

---

## ✅ Resumen

**Geo Proyect Frontend** es una SPA Nuxt 3 que:

1. ✅ Provee interfaz conversacional para configurar preferencias ML complejas
2. ✅ Integra con backend FastAPI para recomendaciones rankeadas
3. ✅ Visualiza propiedades en mapa Leaflet con scoring y clustering
4. ✅ Muestra servicios cercanos (POIs) con filtros interactivos
5. ✅ Calcula satisfacción de venta con modelo LightGBM (R²=0.86)
6. ✅ Proporciona explicaciones detalladas del scoring (puntos fuertes/débiles)

**Tecnologías principales:**
- Nuxt 3 + Vue 3 + TypeScript
- TailwindCSS + PrimeVue
- Leaflet + Pinia

**Request principal:**
- `POST /api/v1/recomendaciones-ml` (hasta 9999 propiedades con scoring ML)

**Vista estrella:**
- `/recomendacionesML` - Sistema completo de búsqueda avanzada

---

**Documentación generada el:** 21 de enero de 2026  
**Autor:** Análisis automático del código fuente  
**Versión del proyecto:** 1.0.0
