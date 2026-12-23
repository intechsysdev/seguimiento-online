import { useEffect, useMemo, useState } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import {
  IconChevronRight,
  IconLock,
  IconLogout,
  IconMenu,
  IconMoon,
  IconSun,
  IconX,
} from "../icons";
import { Asistente } from "../asistente/Asistente";
import { LogoMarca } from "../Logo";
import { PieLegal } from "../PieLegal";
import { Avatar } from "../ui/Avatar";
import { NAVEGACION, type NavEntrada } from "../../config/navigation";
import { APP_NOMBRE } from "../../config/app";
import { useAuth } from "../../store/AuthContext";
import { buscarCompania, type Ambiente } from "../../utils/ambientes";
import { useTheme } from "./useTheme";
import styles from "./AppShell.module.css";

const AMBIENTES: { valor: Ambiente; texto: string }[] = [
  { valor: "produccion", texto: "Producción" },
  { valor: "pruebas", texto: "Pruebas" },
];

/** Migra Views/Shared/_Layout.cshtml: sidebar por modulos + barra superior. */
export function AppShell() {
  const { theme, toggle } = useTheme();
  const {
    session,
    tenant,
    companias,
    ambiente,
    tieneModulo,
    logout,
    cambiarTenant,
    cambiarAmbiente,
  } = useAuth();
  const companiaActiva = buscarCompania(companias, session?.tenantActual ?? "");
  const enPruebas = ambiente === "pruebas";
  /** Cambia con la compañía y con el ambiente: en ambos casos los datos son otros. */
  const claveDatos = session ? `${session.tenantActual}-${ambiente}` : "sin-compania";
  const [menuAbierto, setMenuAbierto] = useState(false);
  const location = useLocation();

  // En movil el sidebar se cierra al navegar, como hacia el collapse de Bootstrap.
  useEffect(() => setMenuAbierto(false), [location.pathname]);

  /** Entradas visibles segun los modulos del usuario. */
  const entradas = useMemo<NavEntrada[]>(
    () =>
      NAVEGACION.map((entrada) =>
        entrada.tipo === "grupo"
          ? {
              ...entrada,
              items: entrada.items.filter((item) => !item.modulo || tieneModulo(item.modulo)),
            }
          : entrada,
      ).filter((entrada) => {
        if (entrada.modulo && !tieneModulo(entrada.modulo)) return false;
        return entrada.tipo === "enlace" || entrada.items.length > 0;
      }),
    [tieneModulo],
  );

  /** Grupo que contiene la ruta actual; el MVC lo marcaba con ViewBag.ShowCollapse*. */
  const grupoActivo = useMemo(
    () =>
      entradas.find(
        (entrada) =>
          entrada.tipo === "grupo" &&
          entrada.items.some((item) => location.pathname.startsWith(item.to)),
      )?.label ?? null,
    [entradas, location.pathname],
  );

  // Solo se despliega el grupo de la pagina actual; el resto arranca plegado.
  const [abiertos, setAbiertos] = useState<string[]>(() => (grupoActivo ? [grupoActivo] : []));

  useEffect(() => {
    if (grupoActivo) setAbiertos((previos) => (previos.includes(grupoActivo) ? previos : [...previos, grupoActivo]));
  }, [grupoActivo]);

  function alternarGrupo(label: string) {
    setAbiertos((previos) =>
      previos.includes(label) ? previos.filter((l) => l !== label) : [...previos, label],
    );
  }

  return (
    <div className={styles.shell}>
      <aside className={[styles.sidebar, menuAbierto ? styles.sidebarAbierto : ""].join(" ")}>
        <div className={styles.sidebarHead}>
          <Link to="/" className={styles.brand}>
            <LogoMarca size={34} />
            <span className={styles.brandText}>{APP_NOMBRE}</span>
          </Link>
          <button
            type="button"
            className={styles.cerrarMenu}
            onClick={() => setMenuAbierto(false)}
            aria-label="Cerrar menú"
          >
            <IconX />
          </button>
        </div>

        {/* Tarjeta de usuario: equivale al user-card del _Layout del MVC. */}
        {session ? (
          <Link to="/perfil" className={styles.usuarioCard}>
            <Avatar email={session.username} nombre={session.username} size={38} />
            <span className={styles.usuarioDatos}>
              <span className={styles.usuarioNombre}>{session.username}</span>
              <span className={styles.usuarioRol}>{session.role || "Usuario"}</span>
            </span>
          </Link>
        ) : null}

        <nav className={styles.nav}>
          {entradas.map((entrada) => {
            if (entrada.tipo === "enlace") {
              return (
                <NavLink
                  key={entrada.to}
                  to={entrada.to}
                  className={({ isActive }) =>
                    [styles.navLink, styles.navLinkSuelto, isActive ? styles.navLinkActivo : ""].join(
                      " ",
                    )
                  }
                >
                  <span className={styles.navIcono}>{entrada.icon}</span>
                  {entrada.label}
                </NavLink>
              );
            }

            const abierto = abiertos.includes(entrada.label);
            const idPanel = `grupo-${entrada.label.replace(/\s+/g, "-")}`;

            return (
              <div key={entrada.label} className={styles.grupo}>
                <button
                  type="button"
                  className={[styles.grupoTitulo, abierto ? styles.grupoAbierto : ""].join(" ")}
                  onClick={() => alternarGrupo(entrada.label)}
                  aria-expanded={abierto}
                  aria-controls={idPanel}
                >
                  <span className={styles.grupoIcono}>{entrada.icon}</span>
                  <span className={styles.grupoLabel}>{entrada.label}</span>
                  <span className={styles.grupoFlecha} aria-hidden="true">
                    <IconChevronRight />
                  </span>
                </button>

                {abierto ? (
                  <ul id={idPanel}>
                    {entrada.items.map((item) => (
                      <li key={item.to}>
                        <NavLink
                          to={item.to}
                          className={({ isActive }) =>
                            [styles.navLink, isActive ? styles.navLinkActivo : ""].join(" ")
                          }
                        >
                          <span className={styles.navIcono}>{item.icon}</span>
                          {item.label}
                        </NavLink>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </div>
            );
          })}
          {entradas.length === 0 ? (
            <p className={styles.sinModulos}>Tu usuario no tiene módulos asignados.</p>
          ) : null}
        </nav>

        <footer className={styles.pieLateral}>
          <PieLegal variante="apilado" />
        </footer>
      </aside>

      {menuAbierto ? (
        <button
          type="button"
          className={styles.backdrop}
          onClick={() => setMenuAbierto(false)}
          aria-label="Cerrar menú"
        />
      ) : null}

      <div className={styles.contenido}>
        <div className={styles.cabecera}>
          <header className={styles.topbar}>
            <button
              type="button"
              className={styles.abrirMenu}
              onClick={() => setMenuAbierto(true)}
              aria-label="Abrir menú"
            >
              <IconMenu />
            </button>

            {/* Reemplaza a Seguridad/TenantsAssignments: el cambio de compania era
                una vista aparte; aca es un selector siempre visible. */}
            {session && companias.length > 0 ? (
              <label className={styles.tenant}>
                <span className={styles.tenantLabel}>Compañía</span>
                <select
                  className={styles.tenantSelect}
                  value={session.tenantActual}
                  onChange={(evento) => cambiarTenant(evento.target.value)}
                >
                  {companias.map((c) => (
                    <option key={c.codigo} value={c.codigo}>
                      {c.nombre}
                    </option>
                  ))}
                </select>
              </label>
            ) : null}

            {/* Solo lo ve quien tiene asignado el servidor de pruebas. */}
            {companiaActiva?.pruebas ? (
              <div className={styles.ambiente} role="group" aria-label="Ambiente">
                {AMBIENTES.filter((a) => companiaActiva[a.valor]).map((a) => (
                  <button
                    key={a.valor}
                    type="button"
                    className={[
                      styles.ambienteBtn,
                      a.valor === ambiente
                        ? enPruebas
                          ? styles.ambientePruebas
                          : styles.ambienteActivo
                        : "",
                    ].join(" ")}
                    aria-pressed={a.valor === ambiente}
                    onClick={() => cambiarAmbiente(a.valor)}
                  >
                    {a.texto}
                  </button>
                ))}
              </div>
            ) : null}

            <div className={styles.acciones}>
              <button
                type="button"
                className={styles.iconBtn}
                onClick={toggle}
                aria-label={theme === "dark" ? "Cambiar a tema claro" : "Cambiar a tema oscuro"}
              >
                {theme === "dark" ? <IconSun /> : <IconMoon />}
              </button>

              {/* En movil el sidebar esta oculto, asi que aqui queda la foto. */}
              <span className={styles.usuarioMovil} title={session?.username}>
                <Avatar email={session?.username} nombre={session?.username} size={30} />
              </span>

              <Link to="/perfil" className={styles.iconBtn} aria-label="Mi perfil">
                <IconLock />
              </Link>

              <button
                type="button"
                className={styles.iconBtn}
                onClick={logout}
                aria-label="Cerrar sesión"
              >
                <IconLogout />
              </button>
            </div>
          </header>

          {enPruebas ? (
            <p className={styles.franjaPruebas} role="status">
              <strong>PRUEBAS</strong> Los datos de {companiaActiva?.nombre} vienen del servidor de
              pruebas. Usuarios, permisos y parámetros sí son los reales.
            </p>
          ) : null}
        </div>

        <main className={styles.main}>
          {tenant ? null : (
            <p className={styles.avisoTenant}>No hay una compañía activa seleccionada.</p>
          )}
          {/*
            La `key` remonta la pagina al cambiar de compañía o de ambiente. Sin esto los
            filtros conservaban la seleccion de la compañía anterior (vendedores,
            ciudades, rutas...), que no existe en la nueva, y la consulta salia
            con datos que no correspondian. El MVC lograba lo mismo cerrando la
            sesion en Seguridad/AssignmentCompany.
          */}
          <Outlet key={claveDatos} />
        </main>

        {/* En movil el sidebar esta fuera de pantalla, asi que el pie legal
            se repite aqui para que siga a la vista dentro del aplicativo. */}
        <footer className={styles.pieMovil}>
          <PieLegal />
        </footer>
      </div>

      {/* La `key` reinicia la conversación al cambiar de compañía: el asistente
          consulta una sola compañía por conversación. En pruebas se oculta,
          porque Seguridad lo conecta siempre con el servidor de producción. */}
      {enPruebas ? null : <Asistente key={claveDatos} />}
    </div>
  );
}
