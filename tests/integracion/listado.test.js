import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { cargarPagina, escribir } from '../pagina.js';
import { iniciarSesion } from '../../js/datos/sesion.js';
import { crearSocio, obtenerSocios } from '../../js/datos/socios.js';
import { inicializarPaginaListado, TIEMPO_DEBOUNCE_MS } from '../../js/paginas/listado.js';

describe('Integración en Happy-DOM: Página de Listado (listado.html)', () => {
  const usuarioActivo = 'admin_pedal';

  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    cargarPagina('listado.html');
  });

  afterEach(() => {
    vi.useRealTimers();
    document.body.innerHTML = '';
  });

  it('redirige a index.html mediante location.replace si no hay sesión activa', () => {
    const navegacionFalsa = {
      replace: vi.fn(),
      pathname: '/listado.html',
      search: '',
      hash: '',
    };

    inicializarPaginaListado(navegacionFalsa);
    expect(navegacionFalsa.replace).toHaveBeenCalledExactlyOnceWith('index.html');
  });

  it('muestra el estado vacío inicialmente y permite cargar los socios de demostración', () => {
    iniciarSesion({ usuario: usuarioActivo, rol: 'administrador' });
    const navegacionFalsa = {
      replace: vi.fn(),
      pathname: '/listado.html',
      search: '',
      hash: '',
    };

    inicializarPaginaListado(navegacionFalsa);

    const estadoVacio = document.getElementById('estado-vacio');
    const contenedorTabla = document.getElementById('contenedor-tabla');
    expect(estadoVacio.hidden).toBe(false);
    expect(contenedorTabla.hidden).toBe(true);

    // Pulsar botón de cargar socios de ejemplo (crea 6 socios -> 2 páginas)
    const botonDemo = document.getElementById('boton-cargar-ejemplos');
    botonDemo.click();

    expect(obtenerSocios(usuarioActivo)).toHaveLength(6);
    expect(estadoVacio.hidden).toBe(true);
    expect(contenedorTabla.hidden).toBe(false);

    const filas = document.querySelectorAll('#cuerpo-listado .fila-socio');
    expect(filas).toHaveLength(5); // 5 por página
    expect(document.getElementById('contador-resultados').textContent).toContain(
      '6 socios registrados',
    );
  });

  it('filtra con debounce ignorando mayúsculas y tildes y vuelve a la página 1', () => {
    vi.useFakeTimers();
    iniciarSesion({ usuario: usuarioActivo, rol: 'usuario' });

    for (let i = 1; i <= 6; i += 1) {
      crearSocio(usuarioActivo, {
        nombre: i === 6 ? 'Álvaro Élite Montaña' : `Ciclista Ruta ${i}`,
        dni: `${String(i).padStart(8, '0')}A`,
        categoria: i === 6 ? 'Élite' : 'Cicloturista',
        cuota: 30,
      });
    }

    const navegacionFalsa = {
      replace: vi.fn(),
      pathname: '/listado.html',
      search: '?pagina=2',
      hash: '',
    };

    inicializarPaginaListado(navegacionFalsa);

    // En la página 2 solo hay 1 fila inicialmente
    expect(document.querySelectorAll('#cuerpo-listado .fila-socio')).toHaveLength(1);

    const campoBusqueda = document.getElementById('campo-busqueda');
    escribir(campoBusqueda, 'alvaro elite');

    // Antes de que venza el debounce no ha cambiado el listado
    vi.advanceTimersByTime(TIEMPO_DEBOUNCE_MS - 50);
    expect(document.getElementById('contador-resultados').textContent.includes('coinciden')).toBe(
      false,
    );

    // Al cumplirse el tiempo del debounce se filtra y vuelve a página 1
    vi.advanceTimersByTime(60);
    const filasFiltradas = document.querySelectorAll('#cuerpo-listado .fila-socio');
    expect(filasFiltradas).toHaveLength(1);
    expect(filasFiltradas[0].querySelector('.celda-nombre').textContent).toBe(
      'Álvaro Élite Montaña',
    );
    expect(document.getElementById('contador-resultados').textContent).toBe(
      '1 de 6 socios coinciden con la búsqueda',
    );
  });

  it('pide confirmación en <dialog> antes de borrar un socio y actualiza el listado', () => {
    iniciarSesion({ usuario: usuarioActivo, rol: 'administrador' });
    const socio = crearSocio(usuarioActivo, {
      nombre: 'Carlos Sastre',
      dni: '12345678Z',
      categoria: 'Máster 40',
      cuota: 40,
      federado: true,
      licencia: 'ESP-999',
    });

    const navegacionFalsa = {
      replace: vi.fn(),
      pathname: '/listado.html',
      search: '',
      hash: '',
    };

    inicializarPaginaListado(navegacionFalsa);

    const enlaceEditar = document.querySelector('.enlace-editar');
    expect(enlaceEditar.getAttribute('href')).toBe(`ficha.html?id=${socio.id}`);

    const botonBorrar = document.querySelector('.boton-borrar');
    const dialogo = document.getElementById('dialogo-confirmar-borrado');
    const botonCancelar = document.getElementById('boton-cancelar-borrado');
    const botonConfirmar = document.getElementById('boton-confirmar-borrado');

    // Abrir diálogo y cancelar
    botonBorrar.click();
    expect(document.getElementById('mensaje-dialogo-borrado').textContent).toContain(
      'Carlos Sastre',
    );
    botonCancelar.click();
    expect(obtenerSocios(usuarioActivo)).toHaveLength(1);

    // Abrir diálogo y confirmar baja
    botonBorrar.click();
    expect(dialogo.hasAttribute('open')).toBe(true);
    botonConfirmar.click();

    expect(obtenerSocios(usuarioActivo)).toHaveLength(0);
    expect(document.getElementById('estado-vacio').hidden).toBe(false);
    expect(document.getElementById('contenedor-avisos').textContent).toContain('Carlos Sastre');
  });

  it('permite diseñar quedadas con mapa y kilómetros limitando a 1 ruta a los socios no federados', () => {
    iniciarSesion({ usuario: usuarioActivo, rol: 'administrador' });
    const socioNoFed = crearSocio(usuarioActivo, {
      nombre: 'Elena No Federada',
      dni: '22222222J',
      categoria: 'Cicloturista',
      cuota: 25,
      federado: false,
    });
    const socioFed = crearSocio(usuarioActivo, {
      nombre: 'Álvaro Federado',
      dni: '12345678Z',
      categoria: 'Élite',
      cuota: 45,
      federado: true,
      licencia: 'ESP-ELI-01',
    });

    const navegacionFalsa = {
      replace: vi.fn(),
      pathname: '/listado.html',
      search: '',
      hash: '',
    };

    inicializarPaginaListado(navegacionFalsa);

    const selectSocio = document.getElementById('campo-socio-ruta');
    const campoTitulo = document.getElementById('campo-titulo-ruta');
    const campoKm = document.getElementById('campo-kilometros-ruta');
    const formQuedada = document.getElementById('formulario-quedada');

    // 1. Elena (no federada) diseña su primera ruta
    selectSocio.value = socioNoFed.id;
    selectSocio.dispatchEvent(new Event('change'));
    escribir(campoTitulo, 'Ruta Cicloturista Sierra');
    escribir(campoKm, '65');
    formQuedada.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));

    expect(document.querySelectorAll('.tarjeta-quedada')).toHaveLength(1);
    expect(document.getElementById('estado-limite-socio-ruta').textContent).toContain(
      'solo pueden diseñar 1 ruta',
    );

    // 2. Elena intenta diseñar una segunda ruta -> se rechaza con aviso
    escribir(campoTitulo, 'Segunda Ruta Prohibida');
    formQuedada.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    expect(document.querySelectorAll('.tarjeta-quedada')).toHaveLength(1);
    expect(document.getElementById('contenedor-avisos').textContent).toContain(
      'solo pueden diseñar 1 ruta',
    );

    // 3. Álvaro (federado) diseña dos rutas seguidas sin límite
    selectSocio.value = socioFed.id;
    selectSocio.dispatchEvent(new Event('change'));
    escribir(campoTitulo, 'Etapa Reina Federada 1');
    formQuedada.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    escribir(campoTitulo, 'Etapa Reina Federada 2');
    formQuedada.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));

    expect(document.querySelectorAll('.tarjeta-quedada')).toHaveLength(3);
    expect(document.getElementById('stat-rutas-km').textContent).toContain('3 rutas');
  });

  it('ordena el listado con el selector, calcula estadísticas y limpia la búsqueda con Escape (RA4/RA5/RA6)', () => {
    vi.useFakeTimers();
    iniciarSesion({ usuario: '<script>xss</script>', rol: 'administrador' });

    crearSocio('<script>xss</script>', {
      nombre: 'Zacarías Sierra',
      dni: '12345678Z',
      categoria: 'Élite',
      cuota: 50,
      federado: true,
    });
    crearSocio('<script>xss</script>', {
      nombre: 'Ana Montaña',
      dni: '00000000T',
      categoria: 'Cicloturista',
      cuota: 20,
      federado: false,
    });

    const navegacionFalsa = {
      replace: vi.fn(),
      pathname: '/listado.html',
      search: '',
      hash: '',
    };

    inicializarPaginaListado(navegacionFalsa);

    // La cabecera renderizada con DOM puro no ejecuta HTML inyectado
    expect(document.querySelector('.main-header script')).toBeNull();
    expect(document.querySelector('.main-header').textContent).toContain('<script>xss</script>');

    // Estadísticas calculadas con reduce + Map + Intl
    expect(document.getElementById('stat-federados').textContent).toBe('1 / 2 (50 %)');
    expect(document.getElementById('stat-recaudacion').textContent).toContain('70,00');

    // Ordenar por nombre A -> Z
    const selectorOrden = document.getElementById('campo-orden-socios');
    selectorOrden.value = 'nombre-asc';
    selectorOrden.dispatchEvent(new Event('change'));

    const nombresOrdenados = Array.from(document.querySelectorAll('.celda-nombre')).map(
      (n) => n.textContent,
    );
    expect(nombresOrdenados).toEqual(['Ana Montaña', 'Zacarías Sierra']);

    // Buscar y limpiar con la tecla Escape (evento keydown)
    const campoBusqueda = document.getElementById('campo-busqueda');
    escribir(campoBusqueda, 'Ana');
    vi.advanceTimersByTime(TIEMPO_DEBOUNCE_MS + 20);
    expect(document.querySelectorAll('.fila-socio')).toHaveLength(1);

    campoBusqueda.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(campoBusqueda.value).toBe('');
    expect(document.querySelectorAll('.fila-socio')).toHaveLength(2);
  });

  it('abre el Carnet Digital del socio en <dialog> nativo y permite imprimirlo y cerrarlo', () => {
    iniciarSesion({ usuario: usuarioActivo, rol: 'administrador' });
    crearSocio(usuarioActivo, {
      nombre: 'Álvaro Valero Serrano',
      dni: '12345678Z',
      fechaNacimiento: '1991-04-15',
      categoria: 'Élite',
      cuota: 45,
      federado: true,
      licencia: 'ESP-ELI-2026-01',
      bicicletas: [{ marca: 'Specialized', modelo: 'S-Works Epic 8', disciplina: 'Montaña (MTB)' }],
    });

    const navegacionFalsa = {
      replace: vi.fn(),
      pathname: '/listado.html',
      search: '',
      hash: '',
    };

    const printOriginal = window.print;
    const espiaPrint = vi.fn();
    window.print = espiaPrint;

    inicializarPaginaListado(navegacionFalsa);

    const botonCarnet = document.querySelector('.boton-carnet');
    const dialogoCarnet = document.getElementById('dialogo-carnet-socio');

    botonCarnet.click();
    expect(dialogoCarnet.hasAttribute('open')).toBe(true);
    expect(document.getElementById('titulo-dialogo-carnet').textContent).toBe(
      'Álvaro Valero Serrano',
    );
    expect(document.getElementById('carnet-codigo-licencia').textContent).toContain(
      'ESP-ELI-2026-01',
    );
    expect(document.getElementById('carnet-cuota').textContent).toContain('540,00');
    expect(document.getElementById('carnet-lista-bicis').textContent).toContain(
      'Specialized S-Works Epic 8',
    );

    document.getElementById('boton-imprimir-carnet').click();
    expect(espiaPrint).toHaveBeenCalledTimes(1);

    document.getElementById('boton-cerrar-carnet').click();
    expect(dialogoCarnet.hasAttribute('open')).toBe(false);

    window.print = printOriginal;
  });

  it('filtra mediante chips rápidos por delegación y sincroniza cambios entre pestañas (evento storage)', () => {
    iniciarSesion({ usuario: usuarioActivo, rol: 'administrador' });
    crearSocio(usuarioActivo, {
      nombre: 'Socio Federado',
      dni: '12345678Z',
      federado: true,
      licencia: 'ESP-01',
      bicicletas: [{ marca: 'Orbea', modelo: 'Orca' }],
    });
    crearSocio(usuarioActivo, {
      nombre: 'Socio Sin Bici',
      dni: '00000000T',
      federado: false,
      bicicletas: [],
    });

    const navegacionFalsa = {
      replace: vi.fn(),
      pathname: '/listado.html',
      search: '',
      hash: '',
    };

    inicializarPaginaListado(navegacionFalsa);
    expect(document.querySelectorAll('.fila-socio')).toHaveLength(2);

    const chipNoFederados = document.querySelector('[data-filtro="no-federados"]');
    chipNoFederados.click();
    expect(chipNoFederados.getAttribute('aria-pressed')).toBe('true');
    expect(document.querySelectorAll('.fila-socio')).toHaveLength(1);
    expect(document.querySelector('.celda-nombre').textContent).toBe('Socio Sin Bici');

    // Volver a Todos y simular que otra pestaña añadió un socio disparando el evento `storage`
    document.querySelector('[data-filtro="todos"]').click();
    crearSocio(usuarioActivo, { nombre: 'Socio Otra Pestaña', dni: '11111111H', federado: true });
    window.dispatchEvent(new StorageEvent('storage', { key: `socios_${usuarioActivo}` }));

    expect(document.querySelectorAll('.fila-socio')).toHaveLength(3);
  });
});
