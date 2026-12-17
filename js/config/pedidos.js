// ============================================================
//  CONFIGURACIÓN DE PEDIDOS — editá estos valores
//  Todo lo que quede vacío ('' / null / 0) simplemente no se muestra.
// ============================================================

window.ORDER_CONFIG = {
  // Horarios en que se preparan pedidos (hora de Argentina).
  // Días: 0 = domingo, 1 = lunes … 6 = sábado. Formato 'HH:MM'.
  // Fuera de horario se puede pedir igual: se avisa que se prepara en el próximo turno.
  hours: {
    1: ['09:00', '17:00'],
    2: ['09:00', '17:00'],
    3: ['09:00', '17:00'],
    4: ['09:00', '17:00'],
    5: ['09:00', '17:00'],
    6: ['10:00', '13:00'],
    // 0: domingo cerrado
  },

  // Tiempo estimado de preparación (texto). Ej: '15 a 20 minutos'. Vacío = no se muestra.
  prepTime: '',

  // Pedido mínimo en pesos para sándwiches. 0 = sin mínimo.
  minOrder: 0,

  // Envío a domicilio
  delivery: {
    enabled: true,                                  // false = se oculta la opción de envío
    note: 'Costo y zona de envío a confirmar por WhatsApp.',
    fee: 0,                                         // costo fijo en pesos (0 = a confirmar)
  },

  // Datos para transferencia (se muestran al elegir "Transferencia" y van en el mensaje).
  transfer: {
    alias: '',
    cbu: '',
    holder: '',  // titular de la cuenta
  },
};
