export const DARK_COLORS = {
  bgPrimary: '#08101E',
  bgSidebar: '#0B1526',
  bgCard: '#111C2E',
  bgCardAlt: '#16243A',
  bgInput: '#0D1729',
  bgOled: '#050B14',

  border: '#1E2F4A',
  borderLight: '#2A3F61',

  cyan: '#22D3EE',
  cyanSoft: 'rgba(34, 211, 238, 0.14)',
  green: '#10B981',
  greenSoft: 'rgba(16, 185, 129, 0.14)',
  amber: '#F59E0B',
  amberSoft: 'rgba(245, 158, 11, 0.15)',
  red: '#EF4444',
  redSoft: 'rgba(239, 68, 68, 0.16)',
  purple: '#A78BFA',
  purpleSoft: 'rgba(167, 139, 250, 0.15)',

  textPrimary: '#F8FAFC',
  textSecondary: '#94A3B8',
  textMuted: '#64748B',
  textOnAccent: '#08101E',
  white: '#FFFFFF',
};

export const LIGHT_COLORS = {
  bgPrimary: '#F1F5F9',
  bgSidebar: '#FFFFFF',
  bgCard: '#FFFFFF',
  bgCardAlt: '#F8FAFC',
  bgInput: '#E2E8F0',
  bgOled: '#0F172A',

  border: '#CBD5E1',
  borderLight: '#94A3B8',

  cyan: '#0284C7',
  cyanSoft: 'rgba(2, 132, 199, 0.12)',
  green: '#059669',
  greenSoft: 'rgba(5, 150, 105, 0.12)',
  amber: '#D97706',
  amberSoft: 'rgba(217, 119, 6, 0.14)',
  red: '#DC2626',
  redSoft: 'rgba(220, 38, 38, 0.13)',
  purple: '#7C3AED',
  purpleSoft: 'rgba(124, 58, 237, 0.12)',

  textPrimary: '#0F172A',
  textSecondary: '#475569',
  textMuted: '#64748B',
  textOnAccent: '#FFFFFF',
  white: '#FFFFFF',
};

export function getStatusConfig(c) {
  return {
    0: {
      label: 'Suelo Óptimo • En Espera',
      oledText: 'SIROD EN LINEA • VALVULA CERRADA',
      color: c.green,
      bg: c.greenSoft,
      icon: 'checkmark-circle',
    },
    1: {
      label: 'Riego Activo (RIEGO ON)',
      oledText: 'RIEGO EN CURSO • FLUJO ACTIVO',
      color: c.cyan,
      bg: c.cyanSoft,
      icon: 'water',
    },
    2: {
      label: 'Suelo Seco • Abrir Válvula',
      oledText: 'ATENCION: ABRA LA VALVULA',
      color: c.amber,
      bg: c.amberSoft,
      icon: 'warning',
    },
    3: {
      label: 'Humedad Alcanzada • Cerrar Válvula',
      oledText: 'ALERTA: CIERRE LA VALVULA',
      color: c.red,
      bg: c.redSoft,
      icon: 'alert-circle',
    },
  };
}

// Compatibilidad temporal mientras migramos las pantallas restantes
export const COLORS = DARK_COLORS;
export const STATUS_CONFIG = getStatusConfig(DARK_COLORS);