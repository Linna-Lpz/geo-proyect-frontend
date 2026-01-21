/**
 * ═══════════════════════════════════════════════════════════════════════════
 * PARÁMETROS FINANCIEROS CONFIGURABLES
 * ═══════════════════════════════════════════════════════════════════════════
 * 
 * Edita estos valores según las reglas que quieras aplicar.
 * Estos parámetros controlan la validación de capacidad financiera
 * del usuario en el chat con Gemini.
 * 
 * NOTA: Estos son valores de referencia. Para producción, consultar
 * con un experto financiero o banco.
 */

export const FINANCIAL_RULES = {
  // ═══════════════════════════════════════════════════════════════════════
  // CAPACIDAD DE ENDEUDAMIENTO
  // ═══════════════════════════════════════════════════════════════════════
  
  /**
   * Porcentaje máximo del ingreso mensual destinado a cuota hipotecaria
   * Ejemplo: 0.25 = 25% → Ingreso $2.000.000 = Cuota máx $500.000
   */
  MAX_CUOTA_SOBRE_INGRESO: 0.25,
  
  /**
   * Tasa de interés anual del crédito hipotecario (promedio mercado)
   * Ejemplo: 0.055 = 5.5% anual
   */
  TASA_ANUAL: 0.055,
  
  /**
   * Plazo del crédito hipotecario en años
   */
  PLAZO_ANOS: 25,
  
  /**
   * Pie mínimo exigido por los bancos (porcentaje del precio)
   * Ejemplo: 0.20 = 20% del valor de la propiedad
   */
  PIE_MINIMO: 0.20,
  
  
  // ═══════════════════════════════════════════════════════════════════════
  // IMPACTO DE DEUDAS EXISTENTES
  // ═══════════════════════════════════════════════════════════════════════
  
  /**
   * Factor de reducción de capacidad por cada $1.000.000 de cupo en tarjetas
   * Ejemplo: 0.03 = 3% menos capacidad por cada millón de cupo usado
   */
  FACTOR_CUPO_TARJETAS: 0.03,
  
  /**
   * Límite máximo de reducción por deudas (para no castigar demasiado)
   * Ejemplo: 0.30 = máximo 30% de reducción
   */
  MAX_REDUCCION_DEUDAS: 0.30,
  
  
  // ═══════════════════════════════════════════════════════════════════════
  // VALORES DE REFERENCIA
  // ═══════════════════════════════════════════════════════════════════════
  
  /**
   * Valor UF actual en CLP (actualizar periódicamente)
   */
  VALOR_UF: 37500,
  
  
  // ═══════════════════════════════════════════════════════════════════════
  // TABLA DE REFERENCIA: INGRESO → PRECIO MÁXIMO
  // ═══════════════════════════════════════════════════════════════════════
  /**
   * Esta tabla se usa como referencia rápida para sugerencias.
   * Los valores exactos se calculan con la fórmula, pero esto ayuda
   * a dar respuestas rápidas.
   */
  TABLA_REFERENCIA: [
    { ingresoMinCLP: 1000000, precioMaxUF: 2000,  cuotaAproxCLP: 230000 },
    { ingresoMinCLP: 1200000, precioMaxUF: 2400,  cuotaAproxCLP: 280000 },
    { ingresoMinCLP: 1500000, precioMaxUF: 3000,  cuotaAproxCLP: 350000 },
    { ingresoMinCLP: 2000000, precioMaxUF: 4200,  cuotaAproxCLP: 480000 },
    { ingresoMinCLP: 2500000, precioMaxUF: 5500,  cuotaAproxCLP: 600000 },
    { ingresoMinCLP: 3000000, precioMaxUF: 6800,  cuotaAproxCLP: 720000 },
    { ingresoMinCLP: 3500000, precioMaxUF: 8000,  cuotaAproxCLP: 840000 },
    { ingresoMinCLP: 4000000, precioMaxUF: 9200,  cuotaAproxCLP: 960000 },
    { ingresoMinCLP: 5000000, precioMaxUF: 11500, cuotaAproxCLP: 1200000 },
  ],
  
  
  // ═══════════════════════════════════════════════════════════════════════
  // MENSAJES PERSONALIZABLES
  // ═══════════════════════════════════════════════════════════════════════
  /**
   * Plantillas de mensajes para usar en las validaciones.
   * Las variables entre {llaves} se reemplazan dinámicamente.
   */
  MENSAJES: {
    ingreso_ok: 
      "Con tu ingreso de ${ingreso} puedes acceder a propiedades de hasta {max_uf} UF (~${max_clp}).",
    
    ingreso_bajo: 
      "Con tu ingreso actual, te recomendaría propiedades de hasta {max_uf} UF para mantener cuotas manejables (máximo 25% de tu ingreso).",
    
    ingreso_insuficiente: 
      "El precio que buscas ({precio_uf} UF) requeriría un ingreso de al menos ${ingreso_min} mensuales para una cuota cómoda.",
    
    deuda_advertencia: 
      "Tu nivel de deudas/cupo de tarjetas reduce tu capacidad de endeudamiento en aproximadamente {reduccion}%.",
    
    sugerencia_pie: 
      "Si logras juntar un pie mayor al 20%, podrías acceder a propiedades más caras o tener cuotas más bajas.",
    
    sugerencia_alternativa:
      "¿Te gustaría que busquemos opciones más económicas o en otras comunas?",
  }
}

/**
 * Tipo para el perfil financiero del usuario
 */
export interface PerfilFinanciero {
  ingresoMensual: number
  cupoTarjetas?: number
  deudasActuales?: number
  ahorroDisponible?: number
}

/**
 * Tipo para el resultado de validación
 */
export interface ResultadoValidacion {
  precioMaxUF: number
  precioMaxCLP: number
  cuotaMensualMax: number
  esAlcanzable: boolean
  advertencias: string[]
  sugerencias: string[]
}
