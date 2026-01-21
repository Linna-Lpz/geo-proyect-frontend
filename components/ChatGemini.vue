<template>
  <div class="flex flex-col h-full bg-gray-50">
    <!-- Header -->
    <div class="bg-gradient-to-r from-blue-600 to-indigo-600 text-white px-4 py-3 flex items-center justify-between shadow-md">
      <div class="flex items-center gap-3">
        <div class="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center">
          <i class="pi pi-sparkles text-xl"></i>
        </div>
        <div>
          <h2 class="font-semibold">Asistente Inmobiliario IA</h2>
          <p class="text-xs text-white/70">Powered by Gemini</p>
        </div>
      </div>
      <button 
        @click="reiniciarConversacion"
        class="p-2 hover:bg-white/10 rounded-lg transition-colors"
        title="Reiniciar conversación"
      >
        <i class="pi pi-refresh"></i>
      </button>
    </div>

    <!-- Mensajes -->
    <div 
      ref="messagesContainer" 
      class="flex-1 overflow-y-auto p-4 space-y-4"
    >
      <TransitionGroup name="message">
        <div
          v-for="mensaje in mensajes"
          :key="mensaje.id"
          :class="[
            'flex',
            mensaje.rol === 'user' ? 'justify-end' : 'justify-start'
          ]"
        >
          <!-- Mensaje del bot -->
          <div
            v-if="mensaje.rol === 'assistant'"
            class="max-w-[85%] flex items-start gap-2"
          >
            <div class="w-8 h-8 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center flex-shrink-0">
              <i class="pi pi-sparkles text-white text-sm"></i>
            </div>
            <div class="bg-white rounded-2xl rounded-tl-sm shadow-sm border border-gray-100 p-4">
              <div 
                class="prose prose-sm max-w-none text-gray-700"
                v-html="formatearMensaje(mensaje.contenido)"
              ></div>
              <div class="text-xs text-gray-400 mt-2">
                {{ formatearHora(mensaje.timestamp) }}
              </div>
            </div>
          </div>

          <!-- Mensaje del usuario -->
          <div
            v-else-if="mensaje.rol === 'user'"
            class="max-w-[80%]"
          >
            <div class="bg-blue-500 text-white rounded-2xl rounded-tr-sm shadow-sm p-4">
              <p class="text-sm">{{ mensaje.contenido }}</p>
              <div class="text-xs text-blue-200 mt-2 text-right">
                {{ formatearHora(mensaje.timestamp) }}
              </div>
            </div>
          </div>

          <!-- Mensaje del sistema (info financiera) -->
          <div
            v-else-if="mensaje.rol === 'system'"
            class="w-full"
          >
            <div class="bg-amber-50 border border-amber-200 rounded-xl p-4 mx-auto max-w-md">
              <div class="flex items-center gap-2 text-amber-700 mb-2">
                <i class="pi pi-info-circle"></i>
                <span class="font-medium text-sm">Información Financiera</span>
              </div>
              <div 
                class="text-sm text-amber-800"
                v-html="formatearMensaje(mensaje.contenido)"
              ></div>
            </div>
          </div>
        </div>
      </TransitionGroup>

      <!-- Indicador de carga -->
      <div v-if="cargando" class="flex justify-start">
        <div class="flex items-start gap-2">
          <div class="w-8 h-8 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center">
            <i class="pi pi-sparkles text-white text-sm animate-pulse"></i>
          </div>
          <div class="bg-white rounded-2xl rounded-tl-sm shadow-sm border border-gray-100 p-4">
            <div class="flex items-center gap-2">
              <div class="flex gap-1">
                <span class="w-2 h-2 bg-blue-400 rounded-full animate-bounce" style="animation-delay: 0ms"></span>
                <span class="w-2 h-2 bg-blue-400 rounded-full animate-bounce" style="animation-delay: 150ms"></span>
                <span class="w-2 h-2 bg-blue-400 rounded-full animate-bounce" style="animation-delay: 300ms"></span>
              </div>
              <span class="text-sm text-gray-500">Pensando...</span>
            </div>
          </div>
        </div>
      </div>

      <!-- Indicador de búsqueda -->
      <div v-if="buscando" class="flex justify-start">
        <div class="flex items-start gap-2">
          <div class="w-8 h-8 rounded-full bg-gradient-to-br from-green-500 to-emerald-600 flex items-center justify-center">
            <i class="pi pi-search text-white text-sm animate-pulse"></i>
          </div>
          <div class="bg-white rounded-2xl rounded-tl-sm shadow-sm border border-gray-100 p-4">
            <div class="flex items-center gap-2">
              <i class="pi pi-spin pi-spinner text-green-500"></i>
              <span class="text-sm text-gray-600">Buscando propiedades...</span>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Input de mensaje -->
    <div class="p-4 bg-white border-t border-gray-200 shadow-lg">
      <!-- Sugerencias rápidas -->
      <div v-if="mensajes.length <= 1" class="mb-3 flex flex-wrap gap-2">
        <button
          v-for="sugerencia in sugerenciasRapidas"
          :key="sugerencia"
          @click="enviarSugerencia(sugerencia)"
          class="text-xs px-3 py-1.5 bg-blue-50 text-blue-600 rounded-full hover:bg-blue-100 transition-colors"
        >
          {{ sugerencia }}
        </button>
      </div>

      <!-- Input -->
      <form @submit.prevent="enviarMensaje" class="flex gap-2">
        <input
          v-model="mensajeInput"
          type="text"
          placeholder="Escribe tu mensaje..."
          class="flex-1 px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          :disabled="cargando || buscando"
        />
        <button
          type="submit"
          :disabled="!mensajeInput.trim() || cargando || buscando"
          class="px-4 py-3 bg-blue-500 text-white rounded-xl hover:bg-blue-600 transition-colors disabled:bg-gray-300 disabled:cursor-not-allowed"
        >
          <i class="pi pi-send"></i>
        </button>
      </form>

      <!-- Info de capacidad financiera (si existe) -->
      <div 
        v-if="perfilFinanciero.ingresoMensual" 
        class="mt-3 p-2 bg-green-50 border border-green-200 rounded-lg text-xs text-green-700 flex items-center gap-2"
      >
        <i class="pi pi-check-circle"></i>
        <span>
          Capacidad: hasta {{ precioMaximoCalculado.toLocaleString('es-CL') }} UF 
          (ingreso: ${{ perfilFinanciero.ingresoMensual.toLocaleString('es-CL') }})
        </span>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, nextTick, onMounted, computed } from 'vue'
import { useGeminiService, type MensajeChat } from '~/services/geminiService'
import { obtenerRecomendacionesML, type PreferenciasDetalladasML, type RecomendacionesResponseML } from '~/services/recommendationMLService'
import { useFinancialValidation } from '~/composables/useFinancialValidation'
import type { PerfilFinanciero } from '~/config/financialRules'
import { marked } from 'marked'

// ═══════════════════════════════════════════════════════════════════════════
// EMITS Y PROPS
// ═══════════════════════════════════════════════════════════════════════════

const emit = defineEmits<{
  (e: 'resultados', data: RecomendacionesResponseML): void
  (e: 'propiedadSeleccionada', id: number): void
}>()

// ═══════════════════════════════════════════════════════════════════════════
// STATE
// ═══════════════════════════════════════════════════════════════════════════

const mensajes = ref<MensajeChat[]>([])
const mensajeInput = ref('')
const cargando = ref(false)
const buscando = ref(false)
const messagesContainer = ref<HTMLElement | null>(null)

// Perfil financiero del usuario
const perfilFinanciero = ref<Partial<PerfilFinanciero>>({})

// Servicios
let geminiService: ReturnType<typeof useGeminiService> | null = null
const { 
  calcularPrecioMaximo, 
  detectarDatosFinancieros,
  generarContextoParaGemini,
  formatearMensajeCapacidad
} = useFinancialValidation()

// Sugerencias rápidas para iniciar
const sugerenciasRapidas = [
  'Busco un depto en Ñuñoa',
  'Quiero una casa con patio',
  '¿Qué hay en La Reina?',
  'Presupuesto de 3000 UF'
]

// ═══════════════════════════════════════════════════════════════════════════
// COMPUTED
// ═══════════════════════════════════════════════════════════════════════════

const precioMaximoCalculado = computed(() => {
  if (!perfilFinanciero.value.ingresoMensual) return 0
  const { precioMaxUF } = calcularPrecioMaximo(perfilFinanciero.value.ingresoMensual)
  return precioMaxUF
})

// ═══════════════════════════════════════════════════════════════════════════
// LIFECYCLE
// ═══════════════════════════════════════════════════════════════════════════

onMounted(() => {
  inicializarChat()
})

// ═══════════════════════════════════════════════════════════════════════════
// MÉTODOS
// ═══════════════════════════════════════════════════════════════════════════

function inicializarChat() {
  try {
    geminiService = useGeminiService()
    geminiService.iniciarChat()
    
    // Mensaje de bienvenida
    agregarMensaje({
      id: generarId(),
      rol: 'assistant',
      contenido: `¡Hola! 👋 Soy tu asistente inmobiliario con IA.

Puedo ayudarte a encontrar la propiedad ideal en Santiago. Solo cuéntame qué estás buscando y yo me encargo del resto.

**¿Qué tipo de propiedad te interesa?** 🏠`,
      timestamp: new Date()
    })
  } catch (error) {
    console.error('Error inicializando Gemini:', error)
    agregarMensaje({
      id: generarId(),
      rol: 'assistant',
      contenido: `⚠️ Hubo un problema al conectar con el asistente. Por favor verifica que la API Key de Gemini esté configurada correctamente.`,
      timestamp: new Date()
    })
  }
}

function generarId(): string {
  return `msg-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
}

function agregarMensaje(mensaje: MensajeChat) {
  mensajes.value.push(mensaje)
  scrollAlFinal()
}

async function scrollAlFinal() {
  await nextTick()
  if (messagesContainer.value) {
    messagesContainer.value.scrollTop = messagesContainer.value.scrollHeight
  }
}

function formatearMensaje(contenido: string): string {
  // Usar marked para convertir Markdown a HTML
  try {
    return marked.parse(contenido) as string
  } catch {
    return contenido.replace(/\n/g, '<br>')
  }
}

function formatearHora(fecha: Date): string {
  return fecha.toLocaleTimeString('es-CL', { 
    hour: '2-digit', 
    minute: '2-digit' 
  })
}

async function enviarMensaje() {
  const texto = mensajeInput.value.trim()
  if (!texto || cargando.value || buscando.value) return
  
  mensajeInput.value = ''
  
  // Agregar mensaje del usuario
  agregarMensaje({
    id: generarId(),
    rol: 'user',
    contenido: texto,
    timestamp: new Date()
  })
  
  // Detectar datos financieros en el mensaje
  const datosFinancieros = detectarDatosFinancieros(texto)
  if (datosFinancieros) {
    // Actualizar perfil financiero
    perfilFinanciero.value = {
      ...perfilFinanciero.value,
      ...datosFinancieros
    }
    
    // Mostrar mensaje de capacidad financiera
    if (datosFinancieros.ingresoMensual) {
      const mensajeCapacidad = formatearMensajeCapacidad(perfilFinanciero.value as PerfilFinanciero)
      agregarMensaje({
        id: generarId(),
        rol: 'system',
        contenido: mensajeCapacidad,
        timestamp: new Date()
      })
    }
  }
  
  // Enviar a Gemini
  cargando.value = true
  
  try {
    if (!geminiService) {
      geminiService = useGeminiService()
      geminiService.iniciarChat()
    }
    
    // Generar contexto financiero si existe
    let contexto: string | undefined
    if (perfilFinanciero.value.ingresoMensual) {
      contexto = generarContextoParaGemini(perfilFinanciero.value as PerfilFinanciero)
    }
    
    const { respuesta, payload } = await geminiService.enviarMensaje(texto, contexto)
    
    // Limpiar respuesta para mostrar (quitar bloque de payload)
    const respuestaLimpia = geminiService.limpiarRespuestaParaMostrar(respuesta)
    
    // Agregar respuesta de Gemini
    agregarMensaje({
      id: generarId(),
      rol: 'assistant',
      contenido: respuestaLimpia,
      timestamp: new Date(),
      payload
    })
    
    cargando.value = false
    
    // Si hay payload, ejecutar búsqueda
    if (payload) {
      await ejecutarBusqueda(payload)
    }
    
  } catch (error) {
    cargando.value = false
    console.error('Error enviando mensaje:', error)
    
    agregarMensaje({
      id: generarId(),
      rol: 'assistant',
      contenido: '😅 Ups, tuve un problema procesando tu mensaje. ¿Podrías intentarlo de nuevo?',
      timestamp: new Date()
    })
  }
}

async function ejecutarBusqueda(payload: PreferenciasDetalladasML) {
  buscando.value = true
  
  try {
    const resultados = await obtenerRecomendacionesML(payload, 10)
    
    buscando.value = false
    
    // Emitir resultados al componente padre
    emit('resultados', resultados)
    
    // Enviar resultados a Gemini para que los analice
    if (geminiService) {
      cargando.value = true
      const analisis = await geminiService.analizarResultados(resultados)
      cargando.value = false
      
      agregarMensaje({
        id: generarId(),
        rol: 'assistant',
        contenido: analisis,
        timestamp: new Date(),
        resultados
      })
    }
    
  } catch (error) {
    buscando.value = false
    console.error('Error en búsqueda:', error)
    
    agregarMensaje({
      id: generarId(),
      rol: 'assistant',
      contenido: '😓 No pude realizar la búsqueda. ¿El servidor backend está funcionando?',
      timestamp: new Date()
    })
  }
}

function enviarSugerencia(sugerencia: string) {
  mensajeInput.value = sugerencia
  enviarMensaje()
}

function reiniciarConversacion() {
  mensajes.value = []
  perfilFinanciero.value = {}
  
  if (geminiService) {
    geminiService.reiniciar()
  }
  
  inicializarChat()
}
</script>

<style scoped>
/* Animaciones de mensajes */
.message-enter-active {
  transition: all 0.3s ease-out;
}

.message-enter-from {
  opacity: 0;
  transform: translateY(20px);
}

.message-leave-active {
  transition: all 0.2s ease-in;
}

.message-leave-to {
  opacity: 0;
  transform: translateY(-10px);
}

/* Estilos para el contenido markdown */
.prose :deep(p) {
  margin-bottom: 0.5rem;
}

.prose :deep(p:last-child) {
  margin-bottom: 0;
}

.prose :deep(ul),
.prose :deep(ol) {
  margin-top: 0.5rem;
  margin-bottom: 0.5rem;
  padding-left: 1.25rem;
}

.prose :deep(li) {
  margin-bottom: 0.25rem;
}

.prose :deep(strong) {
  font-weight: 600;
}

.prose :deep(code) {
  background-color: #f3f4f6;
  padding: 0.125rem 0.25rem;
  border-radius: 0.25rem;
  font-size: 0.875rem;
}

/* Animación de bounce */
@keyframes bounce {
  0%, 100% {
    transform: translateY(0);
  }
  50% {
    transform: translateY(-4px);
  }
}

.animate-bounce {
  animation: bounce 0.6s infinite;
}
</style>
