import type { TenantDto } from "../types/seguridad";

/**
 * Produccion y pruebas de una misma compañía.
 *
 * En Seguridad el servidor de pruebas es otra fila de Tenants, con el codigo
 * terminado en _TEST (RE y RE_TEST); es la misma convencion del SP
 * GetListSettingsByCompany que usa la app. Pero la compañía es una sola: en los
 * datos siempre es RE, asi que _TEST nunca se envia a un API como codigo. Solo
 * aporta la URL y las credenciales.
 *
 * Tener asignada la fila _TEST es lo que da permiso para usar el ambiente.
 */
export type Ambiente = "produccion" | "pruebas";

const SUFIJO = /_TEST$/i;

export interface CompaniaAsignada {
  /** Codigo real de la compañía, sin _TEST. */
  codigo: string;
  nombre: string;
  produccion?: TenantDto;
  pruebas?: TenantDto;
}

export const esCodigoDePruebas = (codigo: string) => SUFIJO.test((codigo ?? "").trim());

export const codigoDeCompania = (codigo: string) => (codigo ?? "").trim().replace(SUFIJO, "");

/** Une cada compañía con su servidor de pruebas, en el orden en que llegaron. */
export function agruparCompanias(tenants: TenantDto[]): CompaniaAsignada[] {
  const porCodigo = new Map<string, CompaniaAsignada>();

  for (const tenant of tenants) {
    const codigo = codigoDeCompania(tenant.IDCompanyTenant);
    const clave = codigo.toUpperCase();
    const compania = porCodigo.get(clave) ?? { codigo, nombre: tenant.NameCompanyTenant };

    if (esCodigoDePruebas(tenant.IDCompanyTenant)) {
      compania.pruebas ??= tenant;
    } else if (!compania.produccion) {
      compania.produccion = tenant;
      compania.codigo = codigo;
      compania.nombre = tenant.NameCompanyTenant;
    }
    porCodigo.set(clave, compania);
  }

  return [...porCodigo.values()];
}

export function buscarCompania(companias: CompaniaAsignada[], codigo: string) {
  const clave = codigoDeCompania(codigo).toUpperCase();
  return companias.find((c) => c.codigo.toUpperCase() === clave);
}

/** El ambiente pedido si la compañía lo tiene asignado; si no, el que tenga. */
export function ambienteDisponible(
  compania: CompaniaAsignada | undefined,
  pedido: Ambiente = "produccion",
): Ambiente {
  if (!compania || compania[pedido]) return pedido;
  return compania.produccion ? "produccion" : "pruebas";
}

/** Servidor de la compañía en ese ambiente, con el codigo y el nombre reales. */
export function tenantDeAmbiente(
  compania: CompaniaAsignada | undefined,
  ambiente: Ambiente,
): TenantDto | undefined {
  const tenant = compania?.[ambienteDisponible(compania, ambiente)];
  return compania && tenant
    ? { ...tenant, IDCompanyTenant: compania.codigo, NameCompanyTenant: compania.nombre }
    : undefined;
}
