export const CAMPUS_PROFILES = [
  {
    id: 'cancha_deportiva',
    nombre: 'Cancha Deportiva (Grama)',
    humedad_min: 45,
    humedad_objetivo: 68,
    descripcion: 'Mantiene la grama deportiva saludable sin generar barro ni encharcamientos.',
    icon: 'football-outline',
  },
  {
    id: 'zona_verde_alameda',
    nombre: 'Zona Verde — Alameda / Bloque A',
    humedad_min: 35,
    humedad_objetivo: 60,
    descripcion: 'Riego eficiente para áreas verdes institucionales reduciendo picos de demanda.',
    icon: 'leaf-outline',
  },
  {
    id: 'perimetro_arboles',
    nombre: 'Perímetro / Árboles (Bajo consumo)',
    humedad_min: 25,
    humedad_objetivo: 50,
    descripcion: 'Máximo ahorro de agua del aljibe en zonas perimetrales de baja exigencia.',
    icon: 'earth-outline',
  },
];

// Alias de compatibilidad mientras terminamos de actualizar todas las pantallas
export const CROP_PROFILES = CAMPUS_PROFILES;