<template>
  <div class="min-h-screen bg-gray-100">
    <div class="w-full p-4">
      <!-- Layout: 2 columnas en desktop -->
      <div class="grid grid-cols-1 lg:grid-cols-2 gap-6 mx-4 lg:mx-6">
        
        <!-- Columna Izquierda: Chat con Gemini -->
        <div class="relative lg:sticky lg:top-24 lg:h-[calc(100vh-8rem)]">
          <div class="bg-white rounded-xl shadow-lg overflow-hidden h-full flex flex-col">
            <ChatGemini
              @resultados="handleResultados"
              @propiedad-seleccionada="handlePropiedadSeleccionada"
              class="flex-1"
            />
          </div>
        </div>

        <!-- Columna Derecha: Resultados + Mapa -->
        <div class="relative lg:sticky lg:top-24 lg:h-[calc(100vh-8rem)] flex flex-col gap-4">
          
          <!-- Estado: Sin resultados aún -->
          <div 
            v-if="!tieneResultados && !buscando" 
            class="bg-white rounded-xl shadow-lg p-8 text-center flex-1 flex flex-col items-center justify-center"
          >
            <div class="w-24 h-24 bg-gradient-to-br from-blue-100 to-indigo-100 rounded-full flex items-center justify-center mb-6">
              <i class="pi pi-sparkles text-4xl text-blue-500"></i>
            </div>
            <h3 class="text-xl font-bold text-gray-800 mb-2">¡Hola! Soy tu asistente inmobiliario</h3>
            <p class="text-gray-600 max-w-md mb-6">
              Cuéntame qué tipo de propiedad buscas y yo me encargaré de encontrar las mejores opciones para ti.
            </p>
            <div class="flex flex-wrap gap-2 justify-center">
              <span class="px-3 py-1 bg-blue-50 text-blue-600 rounded-full text-sm">
                💬 Conversación natural
              </span>
              <span class="px-3 py-1 bg-green-50 text-green-600 rounded-full text-sm">
                💰 Validación financiera
              </span>
              <span class="px-3 py-1 bg-purple-50 text-purple-600 rounded-full text-sm">
                🤖 Powered by Gemini
              </span>
            </div>
          </div>

          <!-- Estado: Buscando -->
          <div 
            v-else-if="buscando" 
            class="bg-white rounded-xl shadow-lg p-8 text-center flex-1 flex flex-col items-center justify-center"
          >
            <div class="w-20 h-20 relative mb-6">
              <div class="absolute inset-0 border-4 border-blue-200 rounded-full"></div>
              <div class="absolute inset-0 border-4 border-blue-500 rounded-full border-t-transparent animate-spin"></div>
            </div>
            <h3 class="text-lg font-semibold text-gray-800 mb-2">Buscando propiedades...</h3>
            <p class="text-gray-500">Analizando tu solicitud con IA</p>
          </div>

          <!-- Estado: Con resultados -->
          <template v-else>
            <!-- Header de resultados -->
            <div class="bg-white rounded-xl shadow-lg p-4 flex items-center justify-between">
              <div class="flex items-center gap-3">
                <div class="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center">
                  <i class="pi pi-check text-green-600"></i>
                </div>
                <div>
                  <h3 class="font-bold text-gray-800">{{ totalResultados }} propiedades encontradas</h3>
                  <p class="text-sm text-gray-500">Haz clic en los marcadores para ver detalles</p>
                </div>
              </div>
              <button
                @click="limpiarResultados"
                class="px-3 py-2 text-sm text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <i class="pi pi-times mr-1"></i> Limpiar
              </button>
            </div>

            <!-- Tarjeta de propiedad seleccionada -->
            <div class="bg-white rounded-xl shadow-lg p-4">
              <div v-if="propiedadSeleccionada" class="space-y-4">
                <!-- Header -->
                <div class="flex items-start justify-between">
                  <div>
                    <span :class="[
                      'inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium mb-2',
                      esDepartamento(propiedadSeleccionada.tipo_propiedad)
                        ? 'bg-blue-100 text-blue-700'
                        : 'bg-green-100 text-green-700'
                    ]">
                      <i :class="[
                        'mr-1 text-xs',
                        esDepartamento(propiedadSeleccionada.tipo_propiedad) ? 'pi pi-building' : 'pi pi-home'
                      ]"></i>
                      {{ propiedadSeleccionada.tipo_propiedad }}
                    </span>
                    <h4 class="font-semibold text-gray-800">{{ propiedadSeleccionada.direccion }}</h4>
                    <p class="text-sm text-gray-500">{{ propiedadSeleccionada.comuna }}</p>
                  </div>
                  <button
                    @click="propiedadSeleccionada = null"
                    class="text-gray-400 hover:text-gray-600 p-1"
                  >
                    <i class="pi pi-times"></i>
                  </button>
                </div>

                <!-- Precio -->
                <div class="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-lg p-3">
                  <p class="text-xs text-blue-600 font-medium mb-1">Precio</p>
                  <p class="text-xl font-bold text-gray-800">{{ formatearPrecio(propiedadSeleccionada.precio) }}</p>
                </div>

                <!-- Atributos -->
                <div class="grid grid-cols-4 gap-2">
                  <div class="text-center p-2 bg-gray-50 rounded-lg">
                    <i class="pi pi-home text-gray-400 mb-1"></i>
                    <p class="text-xs text-gray-500">Dorm.</p>
                    <p class="font-bold text-gray-800">{{ propiedadSeleccionada.dormitorios }}</p>
                  </div>
                  <div class="text-center p-2 bg-gray-50 rounded-lg">
                    <i class="pi pi-stop text-gray-400 mb-1"></i>
                    <p class="text-xs text-gray-500">Baños</p>
                    <p class="font-bold text-gray-800">{{ propiedadSeleccionada.banos }}</p>
                  </div>
                  <div class="text-center p-2 bg-gray-50 rounded-lg">
                    <i class="pi pi-arrows-h text-gray-400 mb-1"></i>
                    <p class="text-xs text-gray-500">m²</p>
                    <p class="font-bold text-gray-800">{{ propiedadSeleccionada.superficie_util }}</p>
                  </div>
                  <div class="text-center p-2 bg-gray-50 rounded-lg">
                    <i class="pi pi-star text-yellow-400 mb-1"></i>
                    <p class="text-xs text-gray-500">Score</p>
                    <p class="font-bold" :class="getScoreColor(propiedadSeleccionada.score_total)">
                      {{ Math.round(propiedadSeleccionada.score_total) }}%
                    </p>
                  </div>
                </div>

                <!-- Satisfacción ML -->
                <div 
                  v-if="propiedadSeleccionada.satisfaccion_score" 
                  class="flex items-center gap-3 p-3 bg-purple-50 rounded-lg"
                >
                  <div class="w-10 h-10 bg-white rounded-full flex items-center justify-center shadow-sm">
                    <span class="text-lg">{{ getSatisfaccionEmoji(propiedadSeleccionada.satisfaccion_score) }}</span>
                  </div>
                  <div class="flex-1">
                    <p class="text-xs text-purple-600 font-medium">Satisfacción predicha (ML)</p>
                    <div class="flex items-center gap-2">
                      <p class="font-bold" :class="getSatisfaccionColor(propiedadSeleccionada.satisfaccion_score)">
                        {{ propiedadSeleccionada.satisfaccion_score.toFixed(1) }}/10
                      </p>
                      <span class="text-xs text-gray-500">{{ propiedadSeleccionada.satisfaccion_nivel }}</span>
                    </div>
                  </div>
                </div>

                <!-- Puntos fuertes -->
                <div v-if="propiedadSeleccionada.puntos_fuertes?.length" class="space-y-1">
                  <p class="text-xs font-medium text-green-600">✓ Puntos fuertes</p>
                  <div class="flex flex-wrap gap-1">
                    <span 
                      v-for="punto in propiedadSeleccionada.puntos_fuertes.slice(0, 3)" 
                      :key="punto"
                      class="px-2 py-0.5 bg-green-50 text-green-700 text-xs rounded-full"
                    >
                      {{ punto }}
                    </span>
                  </div>
                </div>
              </div>

              <!-- Sin propiedad seleccionada -->
              <div v-else class="text-center py-6 text-gray-500">
                <i class="pi pi-map-marker text-3xl mb-2"></i>
                <p class="text-sm">Haz clic en un marcador del mapa</p>
              </div>
            </div>

            <!-- Mapa -->
            <div class="bg-white rounded-xl shadow-lg overflow-hidden flex-1 min-h-[300px]">
              <Map
                class="h-full w-full"
                :propiedades="propiedadesMapa"
                :selected-property="propiedadSeleccionadaParaMapa"
                @property-selected="onPropertySelected"
              />
            </div>
          </template>
        </div>
      </div>
    </div>

    <!-- Toast -->
    <Teleport to="body">
      <Transition name="toast">
        <div
          v-if="showToast"
          class="fixed bottom-4 right-4 bg-gray-900 text-white px-6 py-3 rounded-lg shadow-xl z-50"
        >
          {{ toastMessage }}
        </div>
      </Transition>
    </Teleport>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import type { PropiedadRecomendadaML, RecomendacionesResponseML } from '~/services/recommendationMLService'
import Map from '~/components/Map.vue'
import ChatGemini from '~/components/ChatGemini.vue'

// ═══════════════════════════════════════════════════════════════════════════
// META
// ═══════════════════════════════════════════════════════════════════════════

definePageMeta({
  title: 'Chat Inmobiliario IA - Gemini'
})

// ═══════════════════════════════════════════════════════════════════════════
// STATE
// ═══════════════════════════════════════════════════════════════════════════

const resultados = ref<RecomendacionesResponseML | null>(null)
const propiedadSeleccionada = ref<PropiedadRecomendadaML | null>(null)
const buscando = ref(false)
const showToast = ref(false)
const toastMessage = ref('')

// ═══════════════════════════════════════════════════════════════════════════
// COMPUTED
// ═══════════════════════════════════════════════════════════════════════════

const tieneResultados = computed(() => {
  return resultados.value && resultados.value.recomendaciones.length > 0
})

const totalResultados = computed(() => {
  return resultados.value?.recomendaciones.length || 0
})

const propiedadesMapa = computed(() => {
  if (!resultados.value) return []
  
  return resultados.value.recomendaciones.map(p => ({
    id: p.id,
    direccion: p.direccion,
    latitud: p.latitud,
    longitud: p.longitud,
    precio: p.precio,
    dormitorios: p.dormitorios,
    banos: p.banos,
    comuna: p.comuna,
    score: p.score_total
  }))
})

const propiedadSeleccionadaParaMapa = computed(() => {
  const p = propiedadSeleccionada.value
  if (!p) return null
  
  return {
    id: p.id,
    direccion: p.direccion,
    latitud: p.latitud,
    longitud: p.longitud,
    precio: p.precio,
    dormitorios: p.dormitorios,
    banos: p.banos,
    comuna: p.comuna,
    score: p.score_total
  }
})

// ═══════════════════════════════════════════════════════════════════════════
// HANDLERS
// ═══════════════════════════════════════════════════════════════════════════

function handleResultados(data: RecomendacionesResponseML) {
  resultados.value = data
  mostrarToast(`${data.recomendaciones.length} propiedades encontradas`)
}

function handlePropiedadSeleccionada(id: number) {
  if (resultados.value) {
    const prop = resultados.value.recomendaciones.find(p => p.id === id)
    if (prop) {
      propiedadSeleccionada.value = prop
    }
  }
}

function onPropertySelected(propiedad: any) {
  if (resultados.value) {
    const prop = resultados.value.recomendaciones.find(p => p.id === propiedad.id)
    if (prop) {
      propiedadSeleccionada.value = prop
    }
  }
}

function limpiarResultados() {
  resultados.value = null
  propiedadSeleccionada.value = null
}

function mostrarToast(mensaje: string) {
  toastMessage.value = mensaje
  showToast.value = true
  setTimeout(() => { showToast.value = false }, 3000)
}

// ═══════════════════════════════════════════════════════════════════════════
// HELPERS
// ═══════════════════════════════════════════════════════════════════════════

const VALOR_UF = 37500

function formatearPrecio(precioCLP: number): string {
  const precioUF = Math.round(precioCLP / VALOR_UF)
  return `${precioUF.toLocaleString('es-CL')} UF`
}

function esDepartamento(tipo: string | undefined): boolean {
  if (!tipo) return false
  const t = tipo.toLowerCase()
  return t.includes('departamento') || t.includes('depto')
}

function getScoreColor(score: number): string {
  if (score >= 80) return 'text-green-600'
  if (score >= 60) return 'text-blue-600'
  if (score >= 40) return 'text-orange-500'
  return 'text-gray-500'
}

function getSatisfaccionColor(score: number): string {
  if (score >= 8) return 'text-green-600'
  if (score >= 6) return 'text-blue-600'
  if (score >= 4) return 'text-orange-500'
  return 'text-red-500'
}

function getSatisfaccionEmoji(score: number): string {
  if (score >= 8) return '🌟'
  if (score >= 6) return '😊'
  if (score >= 4) return '😐'
  return '😕'
}
</script>

<style scoped>
/* Animación de spinner */
@keyframes spin {
  to { transform: rotate(360deg); }
}

.animate-spin {
  animation: spin 1s linear infinite;
}

/* Toast transition */
.toast-enter-active {
  transition: all 0.3s ease-out;
}

.toast-enter-from {
  opacity: 0;
  transform: translateY(20px);
}

.toast-leave-active {
  transition: all 0.2s ease-in;
}

.toast-leave-to {
  opacity: 0;
  transform: translateY(20px);
}
</style>
