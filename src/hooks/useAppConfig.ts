import { useApi } from "./useApi";
import { applicationConfigService } from "../services/applicationConfigService";
import { mobicontrolService } from "../services/mobicontrolService";

/**
 * Configuracion de un servicio externo, leida del API de Seguridad.
 *
 * Reemplaza a `_ApplicationConfig.GetValueByName(token, "...")`, que los
 * controllers llamaban antes de hablar con Google Maps.
 */
export function useAppConfig(nombre: string) {
  return useApi(() => applicationConfigService.getValueByName(nombre), [nombre]);
}

/** API key de Google Maps ("GoogleMaps" en ApplicationConfig). */
export function useGoogleMapsKey() {
  const config = useAppConfig("GoogleMaps");
  return {
    apiKey: config.datos?.APIKeyApplicationsConfig ?? "",
    cargando: config.cargando,
    error: config.error,
  };
}

/**
 * Disponibilidad de MobiControl.
 *
 * Las credenciales y el token se quedan en el API de Seguridad; las paginas solo
 * necesitan saber si hay conexion para pedir dispositivos o mostrar el aviso.
 */
export function useMobiControl() {
  const estado = useApi(() => mobicontrolService.getEstado(), []);

  return {
    disponible: estado.datos?.Disponible ?? false,
    cargando: estado.cargando,
    error: estado.error,
  };
}
