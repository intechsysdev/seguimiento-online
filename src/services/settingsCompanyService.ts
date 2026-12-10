/**
 * Parametros por compania que la app movil baja de
 * ApplicationConfig/GetSettingsCompany (SettingsCompanyController de Seguridad).
 * El API exige el modulo Administracion y nunca devuelve el valor de las
 * variables privadas.
 */
import { ApiError, http } from "../api/http";
import type {
  GuardarSettingDto,
  SettingAdminDto,
  SettingCatalogoDto,
  SettingsCompaniaDto,
} from "../types/seguridad";

export const LARGO_VALOR = 150;
export const LARGO_NOMBRE = 50;

export const settingsCompanyService = {
  getByCompany: (compania: string) =>
    http.get<SettingsCompaniaDto>(
      `api/v1/SettingsCompany/GetByCompany/${encodeURIComponent(compania)}`,
    ),

  getCatalog: () => http.get<SettingCatalogoDto[]>("api/v1/SettingsCompany/GetCatalog"),

  save: (item: GuardarSettingDto) => http.put<SettingAdminDto>("api/v1/SettingsCompany/Save", item),

  delete: (compania: string, idConfig: number) =>
    http.delete<boolean>(
      `api/v1/SettingsCompany/Delete/${encodeURIComponent(compania)}/${idConfig}`,
    ),
};

/**
 * Los rechazos de validacion (400, 403, 404, 409) traen un texto pensado para
 * el usuario ("El valor no puede pasar de 150 caracteres"); llega como cadena
 * JSON. Cualquier otro error se resume con `general`.
 */
export function mensajeDelServidor(error: unknown, general: string) {
  if (error instanceof ApiError && [400, 403, 404, 409].includes(error.status)) {
    const cuerpo = error.body.trim();
    try {
      const texto: unknown = JSON.parse(cuerpo);
      if (typeof texto === "string" && texto) return texto;
    } catch {
      if (cuerpo) return cuerpo;
    }
  }
  return general;
}
