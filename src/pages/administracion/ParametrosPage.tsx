import { useMemo, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { PageHeader } from "../../components/layout/PageHeader";
import { Button } from "../../components/ui/Button";
import { DataTable, type Columna } from "../../components/ui/DataTable";
import { ConfirmDialog } from "../../components/ui/ConfirmDialog";
import { Modal } from "../../components/ui/Modal";
import { Field } from "../../components/ui/Field";
import { Alert } from "../../components/ui/Alert";
import { Badge } from "../../components/ui/Badge";
import { IconEdit, IconLock, IconPlus, IconTrash } from "../../components/icons";
import { useApi } from "../../hooks/useApi";
import { useAuth } from "../../store/AuthContext";
import { tenantService } from "../../services/tenantService";
import {
  LARGO_NOMBRE,
  LARGO_VALOR,
  mensajeDelServidor,
  settingsCompanyService,
} from "../../services/settingsCompanyService";
import type { SettingAdminDto } from "../../types/seguridad";
import inputs from "../../components/ui/inputs.module.css";
import formularios from "../seguridad/Formularios.module.css";

/** Variable en edicion; sin IdConfig es una nueva. */
interface Edicion {
  IdConfig?: number;
  ConfigName: string;
  Value: string;
  EsPrivada: boolean;
  TieneValor: boolean;
}

const NUEVA: Edicion = { ConfigName: "", Value: "", EsPrivada: false, TieneValor: false };

/** Mismo criterio que SettingsPrivados del API, para avisar antes de guardar. */
const esNombrePrivado = (nombre: string) => /^(CLAUDE|MCP)/i.test(nombre.trim());

/**
 * Parametros que la app movil baja de Seguridad (GetSettingsCompany) para cada
 * compania: se consultan, se editan, se crean y se quitan.
 *
 * - Las privadas (CLAUDE..., MCP...) nunca muestran su valor: solo se reemplazan.
 * - SERVIDOR no es un parametro: lo arma el servidor con la URL y credenciales
 *   de la compania (produccion) y de {compania}_TEST (pruebas), que se cambian
 *   en Compañias.
 * - Los telefonos toman los cambios al iniciar sesion con señal o al entrar a
 *   Configuracion en la app.
 */
export function ParametrosPage() {
  const { tenant } = useAuth();
  const companias = useApi(() => tenantService.getList());

  /** Solo los codigos de compania: las filas _TEST son el servidor de pruebas. */
  const codigos = useMemo(
    () =>
      [...new Set((companias.datos ?? [])
        .map((t) => (t.IDCompanyTenant ?? "").trim().toUpperCase())
        .filter((c) => c && !c.endsWith("_TEST")))].sort(),
    [companias.datos],
  );

  const [elegida, setElegida] = useState<string | null>(null);
  const actual = (tenant?.IDCompanyTenant ?? "").trim().toUpperCase();
  const compania = elegida ?? (codigos.includes(actual) ? actual : codigos[0] ?? "");

  const datos = useApi(
    () =>
      compania
        ? settingsCompanyService.getByCompany(compania)
        : Promise.resolve(undefined),
    [compania],
  );
  const catalogo = useApi(() => settingsCompanyService.getCatalog());

  const [editando, setEditando] = useState<Edicion | null>(null);
  const [aEliminar, setAEliminar] = useState<SettingAdminDto | null>(null);
  const [errorForm, setErrorForm] = useState<string | null>(null);
  const [errorEliminar, setErrorEliminar] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);
  const [valor, setValor] = useState("");
  const [nombre, setNombre] = useState("");

  function abrir(edicion: Edicion) {
    setErrorForm(null);
    setAviso(null);
    setNombre(edicion.ConfigName);
    // El valor de una privada no llega: el campo arranca vacio.
    setValor(edicion.EsPrivada ? "" : edicion.Value);
    setEditando(edicion);
  }

  const nombresDeLaCompania = new Set((datos.datos?.Variables ?? []).map((v) => v.ConfigName));
  const sugerencias = (catalogo.datos ?? [])
    .map((c) => c.ConfigName.trim())
    .filter((n) => n && !nombresDeLaCompania.has(n));

  const esNueva = editando !== null && editando.IdConfig === undefined;
  const privada = editando !== null && (editando.EsPrivada || (esNueva && esNombrePrivado(nombre)));

  async function guardar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    if (!editando || !compania) return;

    setErrorForm(null);
    setGuardando(true);
    try {
      const guardada = await settingsCompanyService.save({
        Compania: compania,
        IdConfig: editando.IdConfig,
        ConfigName: esNueva ? nombre.trim().toUpperCase() : undefined,
        Value: valor,
      });
      setEditando(null);
      setAviso(
        `${guardada.ConfigName} ${esNueva ? "creada" : "guardada"} para ${compania}. ` +
          "Los teléfonos la toman al iniciar sesión con señal o al entrar a Configuración.",
      );
      datos.recargar();
      if (esNueva) catalogo.recargar();
    } catch (error) {
      setErrorForm(mensajeDelServidor(error, "No se pudo guardar la variable."));
    } finally {
      setGuardando(false);
    }
  }

  async function eliminar() {
    if (!aEliminar || !compania) return;
    setErrorEliminar(null);
    try {
      await settingsCompanyService.delete(compania, aEliminar.IdConfig);
      setAviso(`${aEliminar.ConfigName} se quitó de ${compania}.`);
    } catch (error) {
      setErrorEliminar(mensajeDelServidor(error, `No se pudo quitar ${aEliminar.ConfigName}.`));
    } finally {
      setAEliminar(null);
      datos.recargar();
    }
  }

  const columnas: Columna<SettingAdminDto>[] = [
    {
      titulo: "Variable",
      valor: (v) => v.ConfigName,
      ancho: "18rem",
      render: (v) => (
        <div className={formularios.checkEstado}>
          <code>{v.ConfigName}</code>
          {v.EsPrivada || !v.Activa ? (
            <span>
              {v.EsPrivada ? <Badge tone="accent">Privada</Badge> : null}{" "}
              {!v.Activa ? <Badge tone="warning">Desactivada: la app no la recibe</Badge> : null}
            </span>
          ) : null}
        </div>
      ),
    },
    {
      titulo: "Valor",
      valor: (v) => v.Value ?? "",
      render: (v) =>
        v.EsPrivada ? (
          <span className={formularios.sub}>
            <IconLock /> {v.TieneValor ? "Guardada (oculta)" : "Sin valor"}
          </span>
        ) : v.Value ? (
          <span className={formularios.url}>{v.Value}</span>
        ) : (
          <span className={formularios.sub}>(vacío)</span>
        ),
    },
    {
      titulo: "",
      ancho: "6rem",
      alineacion: "derecha",
      render: (v) => (
        <div className={formularios.accionesFila}>
          <Button
            variant="ghost"
            size="icon"
            onClick={() =>
              abrir({
                IdConfig: v.IdConfig,
                ConfigName: v.ConfigName,
                Value: v.Value ?? "",
                EsPrivada: v.EsPrivada,
                TieneValor: v.TieneValor,
              })
            }
            aria-label={`Editar ${v.ConfigName}`}
          >
            <IconEdit />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setAEliminar(v)}
            aria-label={`Quitar ${v.ConfigName}`}
          >
            <IconTrash />
          </Button>
        </div>
      ),
    },
  ];

  const servidores = datos.datos?.Servidores ?? [];

  return (
    <>
      <PageHeader
        eyebrow="Administración"
        title="Parámetros de la app"
        description="Variables que la app móvil descarga para cada compañía."
        actions={
          <Button variant="primary" onClick={() => abrir(NUEVA)} disabled={!compania}>
            <IconPlus /> Nueva variable
          </Button>
        }
      />

      <div className={formularios.filtros}>
        <Field label="Compañía" htmlFor="compania">
          <select
            id="compania"
            className={inputs.select}
            value={compania}
            onChange={(e) => {
              setAviso(null);
              setErrorEliminar(null);
              setElegida(e.target.value);
            }}
            disabled={companias.cargando || codigos.length === 0}
          >
            {codigos.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </Field>
      </div>

      {companias.error ? <Alert tone="critical">{companias.error}</Alert> : null}
      {aviso ? <Alert tone="success">{aviso}</Alert> : null}
      {errorEliminar ? <Alert tone="critical">{errorEliminar}</Alert> : null}

      {servidores.length > 0 ? (
        <>
          <h2 className={formularios.subtitulo}>SERVIDOR</h2>
          <p className={formularios.sub}>
            No es un parámetro: se arma con la URL y las credenciales de la compañía. Se cambia en{" "}
            <Link to="/seguridad/companias">Compañías</Link>.
          </p>
          <ul className={formularios.listaRoles}>
            {servidores.map((s) => (
              <li key={s.IDCompanyTenant}>
                <span>
                  <strong>{s.Ambiente}</strong> <span className={formularios.sub}>({s.IDCompanyTenant})</span>
                </span>
                <span className={formularios.url}>
                  {s.Url ?? "(sin URL)"}
                  {s.Usuario ? ` · usuario ${s.Usuario}` : ""}
                </span>
              </li>
            ))}
          </ul>
          <h2 className={formularios.subtitulo}>Variables</h2>
        </>
      ) : null}

      <DataTable
        columnas={columnas}
        filas={datos.datos?.Variables}
        claveFila={(v) => String(v.IdConfig)}
        cargando={datos.cargando}
        error={datos.error}
        buscador
        vacio={compania ? `La compañía ${compania} no tiene variables.` : "Elige una compañía."}
      />

      <Modal
        abierto={editando !== null}
        titulo={esNueva ? `Nueva variable para ${compania}` : `Editar ${editando?.ConfigName ?? ""} (${compania})`}
        onCerrar={() => setEditando(null)}
      >
        {editando ? (
          <form className={formularios.form} onSubmit={guardar}>
            {errorForm ? <Alert tone="critical">{errorForm}</Alert> : null}

            {esNueva ? (
              <Field
                label="Nombre"
                htmlFor="ConfigName"
                hint="Mayúsculas, números y guion bajo. Si ya existe en otra compañía, se reutiliza."
              >
                <input
                  id="ConfigName"
                  className={inputs.input}
                  value={nombre}
                  onChange={(e) => setNombre(e.target.value.toUpperCase())}
                  list="catalogo-parametros"
                  maxLength={LARGO_NOMBRE}
                  pattern="[A-Za-z0-9_]+"
                  autoComplete="off"
                  required
                />
                <datalist id="catalogo-parametros">
                  {sugerencias.map((n) => (
                    <option key={n} value={n} />
                  ))}
                </datalist>
              </Field>
            ) : null}

            {privada ? (
              <Alert tone="info">
                Variable privada: su valor no se muestra ni sale del servidor.
                {editando.TieneValor ? " Escribe el nuevo valor para reemplazarlo." : ""}
              </Alert>
            ) : null}

            <Field
              label={privada ? "Nuevo valor" : "Valor"}
              htmlFor="Value"
              hint={`${valor.length}/${LARGO_VALOR} caracteres`}
            >
              {privada ? (
                <input
                  id="Value"
                  type="password"
                  className={inputs.input}
                  value={valor}
                  onChange={(e) => setValor(e.target.value)}
                  maxLength={LARGO_VALOR}
                  autoComplete="new-password"
                  required
                />
              ) : (
                <textarea
                  id="Value"
                  className={inputs.textarea}
                  value={valor}
                  onChange={(e) => setValor(e.target.value)}
                  maxLength={LARGO_VALOR}
                  rows={3}
                />
              )}
            </Field>

            <div className={formularios.pie}>
              <Button type="button" variant="ghost" onClick={() => setEditando(null)}>
                Cancelar
              </Button>
              <Button type="submit" variant="primary" disabled={guardando}>
                {guardando ? "Guardando…" : "Guardar"}
              </Button>
            </div>
          </form>
        ) : null}
      </Modal>

      <ConfirmDialog
        open={aEliminar !== null}
        title="Quitar variable"
        message={`Se quitará ${aEliminar?.ConfigName ?? ""} de ${compania}: la app de esa compañía deja de recibirla. Las demás compañías no cambian.`}
        onConfirm={eliminar}
        onCancel={() => setAEliminar(null)}
      />
    </>
  );
}
