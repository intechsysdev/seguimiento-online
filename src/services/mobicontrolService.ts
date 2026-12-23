/**
 * Equivalente a Helpers/Mobicontrol/DevicesHelper.cs
 *
 * MobiControl no expone CORS, asi que el navegador no puede llamarlo: las
 * peticiones pasan por el API de Seguridad (MobiControlController), que guarda
 * las credenciales y pide el token. Aqui no llega ni la clave ni el token.
 */
import { http } from "../api/http";
import type { DeviceInformationE, DeviceLastLocationE, LocationE } from "../types/mobicontrol";

const BASE = "api/v1/MobiControl";

const rutaDispositivo = (deviceId: string) =>
  `${BASE}/Dispositivos/${encodeURIComponent(deviceId)}`;

export const mobicontrolService = {
  /** Falla si Seguridad no pudo conectarse con MobiControl. */
  getEstado: () => http.get<{ Disponible: boolean }>(`${BASE}/Estado`),

  /** Dispositivos por nombre (el nombre es el codigo del vendedor). */
  getDevices: (codigos: string[]) =>
    http.post<DeviceInformationE[]>(`${BASE}/Dispositivos`, { Nombres: codigos }),

  getLastLocationByDeviceId: (deviceId: string) =>
    http.get<DeviceLastLocationE | undefined>(`${rutaDispositivo(deviceId)}/UltimaUbicacion`),

  /** Trazas GPS entre dos dias. Las fechas van en yyyy-MM-dd. */
  getLocations: (deviceId: string, startDate: string, endDate: string) =>
    http.get<LocationE[]>(
      `${rutaDispositivo(deviceId)}/Recorrido?${new URLSearchParams({ desde: startDate, hasta: endDate })}`,
    ),

  /** Fuerza al dispositivo a reportar su posicion antes de leerla. */
  updateLocate: (deviceId: string) => http.post<void>(`${rutaDispositivo(deviceId)}/Localizar`),
};
