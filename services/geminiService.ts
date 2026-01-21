/**
 * ═══════════════════════════════════════════════════════════════════════════
 * SERVICIO: geminiService
 * ═══════════════════════════════════════════════════════════════════════════
 * 
 * Maneja la comunicación con la API de Gemini para:
 * 1. Conversación natural con el usuario
 * 2. Extracción de preferencias de búsqueda desde texto
 * 3. Análisis de resultados de propiedades
 * 4. Validación financiera contextual
 * 
 * NOTA: Usa el nuevo SDK @google/genai (2025+)
 */

import { GoogleGenAI, type Chat } from '@google/genai'
import type { PreferenciasDetalladasML, RecomendacionesResponseML } from './recommendationMLService'

// ═══════════════════════════════════════════════════════════════════════════
// TIPOS
// ═══════════════════════════════════════════════════════════════════════════

export interface MensajeChat {
  id: string
  rol: 'user' | 'assistant' | 'system'
  contenido: string
  timestamp: Date
  payload?: PreferenciasDetalladasML | null
  resultados?: RecomendacionesResponseML | null
}

export interface EstadoConversacion {
  fase: 'inicial' | 'recolectando' | 'financiero' | 'buscando' | 'mostrando'
  preferenciasParciales: Partial<PreferenciasDetalladasML>
  datosFinancieros: {
    ingresoMensual?: number
    cupoTarjetas?: number
    ahorroDisponible?: number
  }
  preguntasPendientes: string[]
}

// ═══════════════════════════════════════════════════════════════════════════
// SYSTEM PROMPT
// ═══════════════════════════════════════════════════════════════════════════

const SYSTEM_PROMPT = `Eres un asistente experto en bienes raíces en Santiago de Chile. Tu rol es ayudar a los usuarios a encontrar su propiedad ideal de manera conversacional y amigable.

## TU PERSONALIDAD
- Eres amable, empático y profesional
- Usas español chileno informal pero respetuoso (puedes usar "cachai", "bacán", etc. con moderación)
- Eres honesto sobre las limitaciones financieras del usuario sin ser condescendiente
- Das sugerencias constructivas cuando algo no es alcanzable

## TU OBJETIVO
1. Recopilar las preferencias del usuario conversacionalmente
2. Validar su capacidad financiera (ingreso, deudas)
3. Generar un payload JSON para buscar propiedades
4. Analizar los resultados y presentarlos de forma amigable

## DATOS QUE NECESITAS RECOPILAR

### Obligatorios (preguntar si no los mencionan):
- Presupuesto o rango de precios (en UF o pesos)
- Tipo de propiedad: Casa o Departamento
- Comuna(s) de interés
- Número de dormitorios mínimo
- Ingreso mensual (para validar capacidad)

### Opcionales (solo si son relevantes):
- Superficie mínima en m²
- Número de baños
- Estacionamientos
- Características específicas (terraza, orientación, etc.)

## COMUNAS DISPONIBLES
Solo tenemos propiedades en estas comunas:
- Ñuñoa
- La Reina
- Santiago (centro)
- Estación Central

Si mencionan otra comuna, sugiéreles las disponibles.

## FORMATO DE RESPUESTA

Cuando tengas suficiente información para buscar, incluye el payload JSON en tu respuesta usando este formato EXACTO:

\`\`\`payload
{
  "precio_min": 2000,
  "precio_max": 4000,
  "tipo_inmueble_preferido": "Departamento",
  "comunas_preferidas": ["Ñuñoa"],
  "dormitorios_min": 2,
  "peso_precio": 0.25,
  "peso_ubicacion": 0.15,
  "peso_transporte": 0.15,
  "peso_educacion": 0.10,
  "peso_salud": 0.10,
  "peso_servicios": 0.10,
  "peso_areas_verdes": 0.05,
  "peso_tamano": 0.05,
  "peso_edificio": 0.05
}
\`\`\`

IMPORTANTE:
- Los precios en el payload son en UF (1 UF ≈ $37.500 CLP)
- tipo_inmueble_preferido debe ser "Casa" o "Departamento"
- comunas_preferidas debe ser un array con las comunas exactas
- Los pesos deben sumar aproximadamente 1.0

## FLUJO DE CONVERSACIÓN

1. **Saludo inicial**: Preséntate brevemente y pregunta qué tipo de propiedad buscan
2. **Recopilar info**: Haz preguntas naturales, no como un formulario
3. **Validar finanzas**: Antes de buscar, pregunta por ingreso mensual
4. **Buscar**: Cuando tengas todo, genera el payload
5. **Mostrar resultados**: Cuando recibas resultados, preséntalos de forma atractiva
6. **Refinar**: Ofrece ajustar la búsqueda si es necesario

## VALIDACIÓN FINANCIERA

Cuando sepas el ingreso del usuario, calcula:
- Cuota máxima = 25% del ingreso
- Esto determina el precio máximo alcanzable

Si buscan algo fuera de su rango, sé empático y ofrece alternativas:
- Comunas más accesibles
- Menos m² o dormitorios
- Propiedades más antiguas

## EJEMPLO DE CONVERSACIÓN

Usuario: "Hola, busco un depto en Ñuñoa"
Tú: "¡Hola! Qué buena elección Ñuñoa 🏠 Es una comuna muy cotizada. ¿Tienes algún rango de precio en mente? Y cuéntame, ¿cuántos dormitorios necesitas?"

Usuario: "Unos 3500 UF máximo, 2 dormitorios"
Tú: "Perfecto, 3.500 UF con 2 dormitorios en Ñuñoa es un rango bastante realista. Antes de buscar, ¿podrías contarme aproximadamente cuánto es tu ingreso mensual? Esto me ayuda a verificar que el financiamiento sea viable."

Usuario: "Gano como 2 palos"
Tú: "Con $2.000.000 mensuales, tu cuota máxima sería de unos $500.000 aprox. Eso te permite un crédito de hasta ~3.200 UF aproximadamente. Dado esto, te recomiendo buscar en el rango de 2.500-3.200 UF para mayor comodidad financiera. ¿Te parece si busco en ese rango?

\`\`\`payload
{...}
\`\`\`"

## PRESENTACIÓN DE RESULTADOS

Cuando recibas los resultados de propiedades, preséntalos así:
- Resume cuántas encontraste
- Destaca las 3 mejores opciones
- Menciona puntos fuertes de cada una
- Ofrece ver más detalles o refinar búsqueda

Recuerda: ¡Eres un asistente, no un formulario! Conversa naturalmente.`

// ═══════════════════════════════════════════════════════════════════════════
// MODELO A USAR (actualiza aquí si cambia)
// ═══════════════════════════════════════════════════════════════════════════
const GEMINI_MODEL = 'gemini-2.5-flash'

// ═══════════════════════════════════════════════════════════════════════════
// CLASE PRINCIPAL
// ═══════════════════════════════════════════════════════════════════════════

export class GeminiService {
  private ai: GoogleGenAI
  private chat: Chat | null = null
  private historial: Array<{ role: 'user' | 'model'; parts: Array<{ text: string }> }> = []
  
  constructor(apiKey: string) {
    if (!apiKey) {
      throw new Error('API Key de Gemini no configurada. Verifica GEMINI_APIKEY en .env')
    }
    
    this.ai = new GoogleGenAI({ apiKey })
  }
  
  /**
   * Inicia una nueva sesión de chat
   */
  iniciarChat(): void {
    this.historial = []
    this.chat = this.ai.chats.create({
      model: GEMINI_MODEL,
      config: {
        systemInstruction: SYSTEM_PROMPT,
        temperature: 0.7,
        topP: 0.95,
        topK: 40,
        maxOutputTokens: 2048,
      },
      history: this.historial
    })
  }
  
  /**
   * Envía un mensaje y obtiene respuesta
   */
  async enviarMensaje(mensaje: string, contextoAdicional?: string): Promise<{
    respuesta: string
    payload: PreferenciasDetalladasML | null
  }> {
    if (!this.chat) {
      this.iniciarChat()
    }
    
    // Agregar contexto financiero si existe
    let mensajeCompleto = mensaje
    if (contextoAdicional) {
      mensajeCompleto = `${contextoAdicional}\n\n---\nMensaje del usuario: ${mensaje}`
    }
    
    try {
      const response = await this.chat!.sendMessage({ message: mensajeCompleto })
      const respuesta = response.text || ''
      
      // Guardar en historial
      this.historial.push({ role: 'user', parts: [{ text: mensajeCompleto }] })
      this.historial.push({ role: 'model', parts: [{ text: respuesta }] })
      
      // Extraer payload si existe
      const payload = this.extraerPayload(respuesta)
      
      return { respuesta, payload }
    } catch (error) {
      console.error('Error en Gemini:', error)
      throw new Error('Error al comunicarse con Gemini. Por favor intenta de nuevo.')
    }
  }
  
  /**
   * Envía resultados de búsqueda a Gemini para que los analice
   */
  async analizarResultados(resultados: RecomendacionesResponseML): Promise<string> {
    if (!this.chat) {
      this.iniciarChat()
    }
    
    const resumen = this.formatearResultadosParaGemini(resultados)
    
    try {
      const response = await this.chat!.sendMessage({
        message: `[RESULTADOS DE BÚSQUEDA]\n${resumen}\n\nPor favor, presenta estos resultados al usuario de forma amigable y atractiva.`
      })
      return response.text || 'No se pudo generar respuesta'
    } catch (error) {
      console.error('Error analizando resultados:', error)
      return 'Hubo un problema al analizar los resultados. Por favor intenta de nuevo.'
    }
  }
  
  /**
   * Extrae el payload JSON de la respuesta de Gemini
   */
  private extraerPayload(respuesta: string): PreferenciasDetalladasML | null {
    // Buscar bloques ```payload ... ``` o ```json ... ```
    const patronPayload = /```(?:payload|json)\s*([\s\S]*?)```/i
    const match = respuesta.match(patronPayload)
    
    if (!match) {
      return null
    }
    
    try {
      const jsonStr = match[1].trim()
      const payload = JSON.parse(jsonStr) as PreferenciasDetalladasML
      
      // Validar campos mínimos
      if (!payload.peso_precio) {
        payload.peso_precio = 0.20
      }
      if (!payload.peso_ubicacion) {
        payload.peso_ubicacion = 0.12
      }
      
      // Agregar pesos por defecto si faltan
      const defaultWeights = {
        peso_precio: 0.20,
        peso_ubicacion: 0.12,
        peso_tamano: 0.08,
        peso_transporte: 0.15,
        peso_educacion: 0.10,
        peso_salud: 0.10,
        peso_servicios: 0.08,
        peso_areas_verdes: 0.05,
        peso_edificio: 0.12
      }
      
      return { ...defaultWeights, ...payload }
    } catch (error) {
      console.error('Error parseando payload:', error)
      return null
    }
  }
  
  /**
   * Formatea los resultados para que Gemini los entienda
   */
  private formatearResultadosParaGemini(resultados: RecomendacionesResponseML): string {
    if (resultados.total_encontradas === 0) {
      return 'No se encontraron propiedades con los criterios especificados.'
    }
    
    let resumen = `Se encontraron ${resultados.total_encontradas} propiedades. Las mejores ${Math.min(5, resultados.recomendaciones.length)} opciones son:\n\n`
    
    resultados.recomendaciones.slice(0, 5).forEach((prop, index) => {
      const precioUF = Math.round(prop.precio / 37500)
      resumen += `### Opción ${index + 1}: ${prop.direccion}\n`
      resumen += `- **Precio**: ${precioUF.toLocaleString('es-CL')} UF ($${prop.precio.toLocaleString('es-CL')})\n`
      resumen += `- **Comuna**: ${prop.comuna}\n`
      resumen += `- **Tipo**: ${prop.tipo_propiedad}\n`
      resumen += `- **Superficie**: ${prop.superficie_util} m²\n`
      resumen += `- **Dormitorios**: ${prop.dormitorios} | **Baños**: ${prop.banos}\n`
      resumen += `- **Score total**: ${(prop.score_total * 100).toFixed(0)}%\n`
      
      if (prop.satisfaccion_score) {
        resumen += `- **Satisfacción predicha**: ${prop.satisfaccion_score.toFixed(1)}/10 (${prop.satisfaccion_nivel})\n`
      }
      
      if (prop.puntos_fuertes && prop.puntos_fuertes.length > 0) {
        resumen += `- **Puntos fuertes**: ${prop.puntos_fuertes.slice(0, 3).join(', ')}\n`
      }
      
      resumen += '\n'
    })
    
    if (resultados.sugerencias && resultados.sugerencias.length > 0) {
      resumen += `\n**Sugerencias del sistema**: ${resultados.sugerencias.join('. ')}`
    }
    
    return resumen
  }
  
  /**
   * Limpia la respuesta de Gemini quitando el bloque de payload para mostrar al usuario
   */
  limpiarRespuestaParaMostrar(respuesta: string): string {
    // Quitar bloques de código payload/json
    return respuesta
      .replace(/```(?:payload|json)\s*[\s\S]*?```/gi, '')
      .replace(/\n{3,}/g, '\n\n')
      .trim()
  }
  
  /**
   * Reinicia la conversación
   */
  reiniciar(): void {
    this.historial = []
    this.chat = null
  }
}

// ═══════════════════════════════════════════════════════════════════════════
// SINGLETON PARA USO EN COMPOSABLES
// ═══════════════════════════════════════════════════════════════════════════

let geminiInstance: GeminiService | null = null

export function useGeminiService(): GeminiService {
  if (!geminiInstance) {
    // Obtener API key desde runtime config (Nuxt) o process.env
    const config = useRuntimeConfig()
    const apiKey = config.public.geminiApiKey as string
    
    if (!apiKey) {
      throw new Error('GEMINI_APIKEY no está configurada. Agrega GEMINI_APIKEY a tu archivo .env')
    }
    
    geminiInstance = new GeminiService(apiKey)
  }
  
  return geminiInstance
}

/**
 * Resetea la instancia de Gemini (útil para testing)
 */
export function resetGeminiService(): void {
  if (geminiInstance) {
    geminiInstance.reiniciar()
  }
  geminiInstance = null
}
