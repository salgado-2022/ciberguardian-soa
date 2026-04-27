import type { ColombianCity } from '@ciberguardian/shared-types';

/** Coordenadas geográficas de las ciudades colombianas con cobertura inicial. */
export const CITY_COORDINATES: Record<ColombianCity, { latitude: number; longitude: number }> = {
  'Bogotá': { latitude: 4.7110, longitude: -74.0721 },
  'Medellín': { latitude: 6.2442, longitude: -75.5812 },
  'Cali': { latitude: 3.4516, longitude: -76.5320 },
  'Barranquilla': { latitude: 10.9685, longitude: -74.7813 },
  'Bucaramanga': { latitude: 7.1254, longitude: -73.1198 },
};

/** Lista de ciudades colombianas válidas. */
export const VALID_CITIES: ColombianCity[] = Object.keys(CITY_COORDINATES) as ColombianCity[];
