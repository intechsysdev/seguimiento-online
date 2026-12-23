import type { Ambiente } from "../utils/ambientes";
import type { ModuleRoleDto, PermissionDto, TenantDto } from "./seguridad";

/**
 * Lo que en el MVC vivia como claims de la cookie de sesion (AccountController.Validate):
 * username, access_token, id, tenantDefault, urlApi, userApi, pwdApi, timeZone,
 * IsAdmin, Permissions, Modules.
 */
export interface Session {
  username: string;
  userId: string;
  accessToken: string;
  role: string;
  isAdmin: boolean;
  permissions: PermissionDto[];
  modules: ModuleRoleDto[];
  /** Companias a las que tiene acceso el usuario. */
  tenants: TenantDto[];
  /** Codigo de la compania activa, siempre el real (RE), aunque se este en pruebas. */
  tenantActual: string;
  /** A que servidor de la compania se consulta. */
  ambiente: Ambiente;
  expireDate: string | null;
}
