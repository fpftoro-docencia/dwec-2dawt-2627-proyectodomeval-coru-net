/**
 * @fileoverview Cabecera compartida para páginas privadas (Requisito 2 y 7).
 * Construida íntegramente con la API nativa del DOM (`createElement`, `textContent`, `replaceChildren`)
 * sin utilizar `innerHTML` para prevenir inyección XSS (RA6).
 * Requiere en el HTML un elemento `<header class="main-header">`.
 * @module componentes/cabecera
 */

import { obtenerSesion, cerrarSesion } from '../datos/sesion.js';

/**
 * Crea un enlace de navegación estilizado para la barra superior privada.
 * @param {string} href Destino del enlace.
 * @param {string} texto Texto visible.
 * @param {boolean} [activo=false] Si corresponde a la página actual.
 * @returns {HTMLAnchorElement}
 */
function crearEnlaceNav(href, texto, activo = false) {
  const enlace = document.createElement('a');
  enlace.href = href;
  enlace.className = activo ? 'nav-link-custom active' : 'nav-link-custom';
  enlace.textContent = texto;
  if (activo) {
    enlace.setAttribute('aria-current', 'page');
  }
  return enlace;
}

/**
 * Renderiza la cabecera privada con el menú adaptado al rol del usuario y registra el oyente de cierre de sesión.
 * @param {string} paginaActiva Nombre del archivo actual (ej. 'listado.html').
 * @param {HTMLElement} [contenedorCabecera] Elemento donde insertar la cabecera (busca `.main-header` si se omite).
 * @param {Location} [navegacion=window.location]
 * @listens HTMLElement#click
 */
export function inicializarCabecera(
  paginaActiva,
  contenedorCabecera = document.querySelector('.main-header'),
  navegacion = window.location,
) {
  if (!contenedorCabecera) {
    return;
  }

  const sesion = obtenerSesion();
  const nombre = sesion ? sesion.usuario : 'Invitado';
  const esAdmin = Boolean(sesion && sesion.rol === 'administrador');
  const rolTexto = esAdmin ? 'ADMINISTRADOR' : 'SOCIO';
  const badgeClase = esAdmin ? 'bg-danger' : 'bg-dark';

  const contenedor = document.createElement('div');
  contenedor.className = 'container d-flex justify-content-between align-items-center py-2';

  // Logotipo del club (DOM puro)
  const enlaceMarca = document.createElement('a');
  enlaceMarca.href = 'listado.html';
  enlaceMarca.className = 'brand-logo';

  const spanMarca = document.createElement('span');
  const spanBadge = document.createElement('span');
  spanBadge.className = 'brand-badge';
  spanBadge.textContent = '&';
  spanMarca.append('PEDAL', spanBadge, 'CADENCIA');
  enlaceMarca.append(spanMarca);

  // Menú de navegación privada
  const nav = document.createElement('nav');
  nav.setAttribute('aria-label', 'Navegación privada del club');
  nav.className = 'd-flex align-items-center gap-1';

  nav.append(
    crearEnlaceNav('listado.html', 'Listado de Socios', paginaActiva === 'listado.html'),
    crearEnlaceNav('listado.html#seccion-quedadas', 'Quedadas y Rutas', false),
    crearEnlaceNav('ficha.html', 'Nueva Ficha', paginaActiva === 'ficha.html'),
  );

  if (esAdmin) {
    nav.append(crearEnlaceNav('usuarios.html', 'Usuarios', paginaActiva === 'usuarios.html'));
  }

  // Bloque de información del usuario y botón Cerrar sesión
  const zonaUsuario = document.createElement('div');
  zonaUsuario.className = 'd-flex align-items-center gap-3';

  const cajaInfo = document.createElement('div');
  cajaInfo.className = 'text-end d-none d-sm-block';

  const spanNombre = document.createElement('span');
  spanNombre.className = 'fw-bold d-block small';
  spanNombre.textContent = nombre;

  const spanRol = document.createElement('span');
  spanRol.className = `badge ${badgeClase} rounded-pill`;
  spanRol.style.fontSize = '0.65rem';
  spanRol.textContent = rolTexto;

  cajaInfo.append(spanNombre, spanRol);

  const botonCerrar = document.createElement('button');
  botonCerrar.id = 'boton-cerrar-sesion';
  botonCerrar.type = 'button';
  botonCerrar.className = 'btn btn-outline-danger btn-sm fw-bold';
  botonCerrar.textContent = 'Cerrar sesión';
  botonCerrar.addEventListener('click', () => {
    cerrarSesion();
    navegacion.replace('index.html');
  });

  zonaUsuario.append(cajaInfo, botonCerrar);
  contenedor.append(enlaceMarca, nav, zonaUsuario);
  contenedorCabecera.replaceChildren(contenedor);
}
