/**
 * ═══════════════════════════════════════════════════════════════════════════
 * COMPOSABLE: useFinancialValidation
 * ═══════════════════════════════════════════════════════════════════════════
 * 
 * Proporciona funciones para validar la capacidad financiera del usuario
 * y calcular precios máximos de propiedades según su ingreso y deudas.
 * 
 * Usa los parámetros configurables de config/financialRules.ts
 */

import { FINANCIAL_RULES, type PerfilFinanciero, type ResultadoValidacion } from '~/config/financialRules'

export function useFinancialValidation() {
  
  /**
   * Calcula el precio máximo de propiedad según ingreso mensual
   * Fórmula: Cuota máxima → Monto crédito → Precio total (considerando pie)
   */
  function calcularPrecioMaximo(ingresoMensual: number): {
    precioMaxUF: number
    precioMaxCLP: number
    cuotaMaxCLP: number
    montoCredito: number
  } {
    const { 
      MAX_CUOTA_SOBRE_INGRESO, 
      TASA_ANUAL, 
      PLAZO_ANOS, 
      PIE_MINIMO, 
      VALOR_UF 
    } = FINANCIAL_RULES
    
    // Cuota máxima = 25% del ingreso
    const cuotaMax = ingresoMensual * MAX_CUOTA_SOBRE_INGRESO
    
    // Calcular monto máximo del crédito usando fórmula de anualidad
    // PV = PMT * [(1 - (1 + r)^-n) / r]
    const tasaMensual = TASA_ANUAL / 12
    const numCuotas = PLAZO_ANOS * 12
    const factorAnualidad = (1 - Math.pow(1 + tasaMensual, -numCuotas)) / tasaMensual
    const montoCredito = cuotaMax * factorAnualidad
    
    // Precio total = crédito / (1 - pie)
    // Si pie es 20%, el crédito cubre el 80%, entonces precio = crédito / 0.8
    const precioMaxCLP = montoCredito / (1 - PIE_MINIMO)
    const precioMaxUF = Math.round(precioMaxCLP / VALOR_UF)
    
    return { 
      precioMaxUF, 
      precioMaxCLP: Math.round(precioMaxCLP),
      cuotaMaxCLP: Math.round(cuotaMax),
      montoCredito: Math.round(montoCredito)
    }
  }
  
  /**
   * Aplica penalización por deudas existentes (cupo de tarjetas, etc.)
   * Reduce el precio máximo proporcionalmente
   */
  function aplicarPenalizacionDeuda(
    precioBaseUF: number,
    cupoTarjetas: number = 0,
    otrasDeudas: number = 0
  ): { 
    precioAjustadoUF: number
    reduccionPercent: number 
    advertencia: string | null
  } {
    const { FACTOR_CUPO_TARJETAS, MAX_REDUCCION_DEUDAS } = FINANCIAL_RULES
    
    const deudaTotal = cupoTarjetas + otrasDeudas
    
    if (deudaTotal <= 0) {
      return { 
        precioAjustadoUF: precioBaseUF, 
        reduccionPercent: 0,
        advertencia: null
      }
    }
    
    // Cada millón de deuda = X% menos capacidad
    const millonesDueda = deudaTotal / 1000000
    let reduccion = millonesDueda * FACTOR_CUPO_TARJETAS
    
    // Limitar reducción máxima
    reduccion = Math.min(reduccion, MAX_REDUCCION_DEUDAS)
    
    const precioAjustadoUF = Math.round(precioBaseUF * (1 - reduccion))
    const reduccionPercent = Math.round(reduccion * 100)
    
    let advertencia: string | null = null
    if (reduccionPercent >= 5) {
      advertencia = FINANCIAL_RULES.MENSAJES.deuda_advertencia
        .replace('{reduccion}', reduccionPercent.toString())
    }
    
    return {
      precioAjustadoUF,
      reduccionPercent,
      advertencia
    }
  }
  
  /**
   * Valida si un precio específico es alcanzable para el usuario
   */
  function validarPrecio(
    precioDeseadoUF: number,
    perfil: PerfilFinanciero
  ): ResultadoValidacion {
    const { VALOR_UF } = FINANCIAL_RULES
    
    // Calcular capacidad base
    const { precioMaxUF, precioMaxCLP, cuotaMaxCLP } = calcularPrecioMaximo(perfil.ingresoMensual)
    
    let precioFinalUF = precioMaxUF
    const advertencias: string[] = []
    const sugerencias: string[] = []
    
    // Aplicar penalización por tarjetas/deudas
    if (perfil.cupoTarjetas && perfil.cupoTarjetas > 0) {
      const { precioAjustadoUF, reduccionPercent, advertencia } = aplicarPenalizacionDeuda(
        precioMaxUF,
        perfil.cupoTarjetas,
        perfil.deudasActuales || 0
      )
      precioFinalUF = precioAjustadoUF
      
      if (advertencia) {
        advertencias.push(advertencia)
      }
    }
    
    const esAlcanzable = precioDeseadoUF <= precioFinalUF
    
    if (!esAlcanzable) {
      const diferencia = precioDeseadoUF - precioFinalUF
      
      // Calcular ingreso necesario para el precio deseado
      const ingresoNecesario = calcularIngresoNecesario(precioDeseadoUF)
      
      sugerencias.push(
        `El precio de ${precioDeseadoUF.toLocaleString('es-CL')} UF supera tu capacidad actual (${precioFinalUF.toLocaleString('es-CL')} UF) por ${diferencia.toLocaleString('es-CL')} UF`
      )
      sugerencias.push(
        `Para ese precio necesitarías un ingreso de ~$${ingresoNecesario.toLocaleString('es-CL')} mensuales`
      )
      sugerencias.push(FINANCIAL_RULES.MENSAJES.sugerencia_alternativa)
    }
    
    return {
      precioMaxUF: precioFinalUF,
      precioMaxCLP: precioFinalUF * VALOR_UF,
      cuotaMensualMax: cuotaMaxCLP,
      esAlcanzable,
      advertencias,
      sugerencias
    }
  }
  
  /**
   * Calcula el ingreso mensual necesario para un precio dado
   */
  function calcularIngresoNecesario(precioUF: number): number {
    const { 
      MAX_CUOTA_SOBRE_INGRESO, 
      TASA_ANUAL, 
      PLAZO_ANOS, 
      PIE_MINIMO, 
      VALOR_UF 
    } = FINANCIAL_RULES
    
    const precioCLP = precioUF * VALOR_UF
    const montoCredito = precioCLP * (1 - PIE_MINIMO)
    
    const tasaMensual = TASA_ANUAL / 12
    const numCuotas = PLAZO_ANOS * 12
    
    // Calcular cuota mensual necesaria
    // PMT = PV * [r * (1 + r)^n] / [(1 + r)^n - 1]
    const factorPago = (tasaMensual * Math.pow(1 + tasaMensual, numCuotas)) / 
                       (Math.pow(1 + tasaMensual, numCuotas) - 1)
    const cuotaNecesaria = montoCredito * factorPago
    
    // Ingreso = cuota / 25%
    const ingresoNecesario = cuotaNecesaria / MAX_CUOTA_SOBRE_INGRESO
    
    return Math.round(ingresoNecesario)
  }
  
  /**
   * Busca en la tabla de referencia rápida
   */
  function buscarEnTablaReferencia(ingresoMensual: number): {
    precioMaxUF: number
    cuotaAproxCLP: number
  } | null {
    const tabla = FINANCIAL_RULES.TABLA_REFERENCIA
    
    // Buscar el tramo que corresponde al ingreso
    for (let i = tabla.length - 1; i >= 0; i--) {
      if (ingresoMensual >= tabla[i].ingresoMinCLP) {
        return {
          precioMaxUF: tabla[i].precioMaxUF,
          cuotaAproxCLP: tabla[i].cuotaAproxCLP
        }
      }
    }
    
    // Si el ingreso es muy bajo, usar el primer tramo
    return tabla.length > 0 ? {
      precioMaxUF: tabla[0].precioMaxUF,
      cuotaAproxCLP: tabla[0].cuotaAproxCLP
    } : null
  }
  
  /**
   * Genera un contexto financiero formateado para enviar a Gemini
   * Esto le da a Gemini información sobre la capacidad del usuario
   */
  function generarContextoParaGemini(perfil: PerfilFinanciero): string {
    const { VALOR_UF } = FINANCIAL_RULES
    const validacion = validarPrecio(0, perfil)
    
    let contexto = `
═══════════════════════════════════════════════════════════════════
CONTEXTO FINANCIERO DEL USUARIO (información confidencial)
═══════════════════════════════════════════════════════════════════

📊 CAPACIDAD DE ENDEUDAMIENTO:
   • Ingreso mensual declarado: $${perfil.ingresoMensual.toLocaleString('es-CL')} CLP
   • Precio máximo recomendado: ${validacion.precioMaxUF.toLocaleString('es-CL')} UF (~$${validacion.precioMaxCLP.toLocaleString('es-CL')} CLP)
   • Cuota mensual máxima (25% ingreso): $${validacion.cuotaMensualMax.toLocaleString('es-CL')} CLP
`
    
    if (perfil.cupoTarjetas && perfil.cupoTarjetas > 0) {
      contexto += `
💳 DEUDAS DETECTADAS:
   • Cupo tarjetas: $${perfil.cupoTarjetas.toLocaleString('es-CL')} CLP
   • Esto reduce su capacidad de endeudamiento
`
    }
    
    if (perfil.ahorroDisponible && perfil.ahorroDisponible > 0) {
      const pieDisponible = perfil.ahorroDisponible / VALOR_UF
      contexto += `
💰 AHORRO DISPONIBLE:
   • Ahorro declarado: $${perfil.ahorroDisponible.toLocaleString('es-CL')} CLP (~${pieDisponible.toLocaleString('es-CL')} UF)
   • Puede usarse como pie
`
    }
    
    if (validacion.advertencias.length > 0) {
      contexto += `
⚠️ ADVERTENCIAS:
${validacion.advertencias.map(a => `   • ${a}`).join('\n')}
`
    }
    
    contexto += `
═══════════════════════════════════════════════════════════════════
INSTRUCCIONES PARA GEMINI:
- Si el usuario busca propiedades por encima de ${validacion.precioMaxUF.toLocaleString('es-CL')} UF, sugiérele alternativas realistas
- Sé empático pero honesto sobre la capacidad financiera
- Ofrece opciones constructivas (otras comunas, menos m², etc.)
═══════════════════════════════════════════════════════════════════
`
    
    return contexto
  }
  
  /**
   * Detecta menciones de datos financieros en un mensaje de texto
   */
  function detectarDatosFinancieros(mensaje: string): Partial<PerfilFinanciero> | null {
    const resultado: Partial<PerfilFinanciero> = {}
    let hayDatos = false
    
    // Patrones para detectar ingreso
    // Ejemplos: "gano 2 millones", "mi sueldo es 2.500.000", "ingreso de $3M"
    const patronIngreso = /(?:gano|ingreso|sueldo|renta|salario)[^\d]*(\d[\d.,]*)\s*(?:millones?|m|palos?|pesos)?/i
    const matchIngreso = mensaje.match(patronIngreso)
    if (matchIngreso) {
      let valor = parseFloat(matchIngreso[1].replace(/\./g, '').replace(',', '.'))
      // Si es un número pequeño, probablemente son millones
      if (valor < 100) {
        valor = valor * 1000000
      }
      resultado.ingresoMensual = valor
      hayDatos = true
    }
    
    // Patrones para detectar cupo de tarjetas
    // Ejemplos: "tengo 2 millones de cupo", "cupo de tarjetas 3M"
    const patronTarjetas = /(?:cupo|tarjeta|visa|mastercard|credito)[^\d]*(\d[\d.,]*)\s*(?:millones?|m)?/i
    const matchTarjetas = mensaje.match(patronTarjetas)
    if (matchTarjetas) {
      let valor = parseFloat(matchTarjetas[1].replace(/\./g, '').replace(',', '.'))
      if (valor < 100) {
        valor = valor * 1000000
      }
      resultado.cupoTarjetas = valor
      hayDatos = true
    }
    
    // Patrones para detectar ahorro
    // Ejemplos: "tengo ahorrado 10 millones", "pie de 15M"
    const patronAhorro = /(?:ahorro|ahorrado|pie|guardado)[^\d]*(\d[\d.,]*)\s*(?:millones?|m)?/i
    const matchAhorro = mensaje.match(patronAhorro)
    if (matchAhorro) {
      let valor = parseFloat(matchAhorro[1].replace(/\./g, '').replace(',', '.'))
      if (valor < 100) {
        valor = valor * 1000000
      }
      resultado.ahorroDisponible = valor
      hayDatos = true
    }
    
    // Patrones para detectar deudas
    // Ejemplos: "debo 5 millones", "deuda de 3M"
    const patronDeuda = /(?:debo|deuda|adeudo)[^\d]*(\d[\d.,]*)\s*(?:millones?|m)?/i
    const matchDeuda = mensaje.match(patronDeuda)
    if (matchDeuda) {
      let valor = parseFloat(matchDeuda[1].replace(/\./g, '').replace(',', '.'))
      if (valor < 100) {
        valor = valor * 1000000
      }
      resultado.deudasActuales = valor
      hayDatos = true
    }
    
    return hayDatos ? resultado : null
  }
  
  /**
   * Formatea un mensaje amigable sobre la capacidad financiera
   */
  function formatearMensajeCapacidad(perfil: PerfilFinanciero): string {
    const { VALOR_UF } = FINANCIAL_RULES
    const { precioMaxUF, precioMaxCLP, cuotaMaxCLP } = calcularPrecioMaximo(perfil.ingresoMensual)
    
    let mensaje = `💰 **Tu capacidad financiera:**\n`
    mensaje += `• Precio máximo sugerido: **${precioMaxUF.toLocaleString('es-CL')} UF** (~$${(precioMaxCLP/1000000).toFixed(1)}M)\n`
    mensaje += `• Cuota mensual máxima: **$${cuotaMaxCLP.toLocaleString('es-CL')}** (25% de tu ingreso)\n`
    
    if (perfil.cupoTarjetas) {
      const { precioAjustadoUF, reduccionPercent } = aplicarPenalizacionDeuda(
        precioMaxUF,
        perfil.cupoTarjetas
      )
      if (reduccionPercent > 0) {
        mensaje += `• ⚠️ Tu cupo de tarjetas reduce la capacidad a **${precioAjustadoUF.toLocaleString('es-CL')} UF**\n`
      }
    }
    
    return mensaje
  }
  
  return {
    calcularPrecioMaximo,
    aplicarPenalizacionDeuda,
    validarPrecio,
    calcularIngresoNecesario,
    buscarEnTablaReferencia,
    generarContextoParaGemini,
    detectarDatosFinancieros,
    formatearMensajeCapacidad,
    FINANCIAL_RULES
  }
}
