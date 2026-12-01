/**
 * @fileoverview Estructuras de datos orientadas a objetos (clases ES6 con herencia, getters y toJSON),
 * funciones de ordenación (`sort`), agregación estadística (`reduce` y `Map`) y formateadores `Intl`
 * (RA3 y RA4).
 * @module logica/modelos
 */

const FORMATEADOR_EUROS = new Intl.NumberFormat('es-ES', {
  style: 'currency',
  currency: 'EUR',
  maximumFractionDigits: 2,
});

const FORMATEADOR_FECHA = new Intl.DateTimeFormat('es-ES', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
});

/**
 * Formatea una cantidad numérica en euros siguiendo la convención española (`es-ES`).
 * @param {number} cantidad Importe numérico.
 * @returns {string}
 * @example
 * formatearEuros(45); // '45,00 €'
 */
export function formatearEuros(cantidad) {
  const valor = Number(cantidad);
  return FORMATEADOR_EUROS.format(Number.isFinite(valor) ? valor : 0);
}

/**
 * Formatea una fecha ISO (`YYYY-MM-DD`) a texto legible en español usando `Intl.DateTimeFormat`.
 * @param {string} fechaIso Fecha en formato AAAA-MM-DD.
 * @returns {string}
 * @example
 * formatearFechaCorta('2026-11-29'); // '29 nov 2026'
 */
export function formatearFechaCorta(fechaIso) {
  const texto = String(fechaIso || '').trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(texto)) {
    return texto || 'Sin fecha';
  }
  const [anio, mes, dia] = texto.split('-').map((n) => Number.parseInt(n, 10));
  const fecha = new Date(Date.UTC(anio, mes - 1, dia));
  if (Number.isNaN(fecha.getTime())) {
    return texto;
  }
  return FORMATEADOR_FECHA.format(fecha);
}

/**
 * Representa una bicicleta registrada en el parque móvil de un socio ciclista.
 */
export class Bicicleta {
  /**
   * @param {Object} datos
   * @param {string} [datos.marca='']
   * @param {string} [datos.modelo='']
   * @param {string} [datos.disciplina='Montaña (MTB)']
   * @param {string} [datos.foto='']
   */
  constructor({ marca = '', modelo = '', disciplina = 'Montaña (MTB)', foto = '' } = {}) {
    this.marca = String(marca).trim();
    this.modelo = String(modelo).trim();
    this.disciplina = String(disciplina || 'Montaña (MTB)').trim() || 'Montaña (MTB)';
    this.foto = String(foto || '').trim();
  }

  /**
   * Descripción legible combinando marca y modelo.
   * @returns {string}
   */
  get descripcionCompleta() {
    return `${this.marca} ${this.modelo}`.trim();
  }

  /**
   * Serializa la bicicleta omitiendo la clave `foto` cuando está vacía.
   * @returns {Object}
   */
  toJSON() {
    return {
      marca: this.marca,
      modelo: this.modelo,
      disciplina: this.disciplina,
      ...(this.foto ? { foto: this.foto } : {}),
    };
  }
}

/**
 * Clase base con datos personales comunes de los miembros del club (demostración de herencia ES6).
 */
export class PersonaClub {
  /**
   * @param {Object} datos
   * @param {string} [datos.nombre='']
   * @param {string} [datos.dni='']
   * @param {string} [datos.fechaNacimiento='']
   */
  constructor({ nombre = '', dni = '', fechaNacimiento = '' } = {}) {
    this.nombre = String(nombre).trim();
    this.dni = String(dni).trim().toUpperCase();
    this.fechaNacimiento = String(fechaNacimiento).trim();
  }

  /**
   * Devuelve hasta dos iniciales en mayúscula a partir del nombre completo.
   * @returns {string}
   */
  get iniciales() {
    const partes = this.nombre.split(/\s+/).filter(Boolean);
    if (partes.length === 0) {
      return 'CC';
    }
    if (partes.length === 1) {
      return partes[0].slice(0, 2).toUpperCase();
    }
    return `${partes[0][0]}${partes[1][0]}`.toUpperCase();
  }

  /**
   * Calcula la edad actual en años completos a partir de `fechaNacimiento` usando `Date`.
   * Devuelve `null` si la fecha no tiene formato `YYYY-MM-DD`.
   * @param {Date} [referencia=new Date()] Fecha de referencia para facilitar pruebas deterministas.
   * @returns {number | null}
   */
  calcularEdad(referencia = new Date()) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(this.fechaNacimiento)) {
      return null;
    }
    const [anio, mes, dia] = this.fechaNacimiento.split('-').map((n) => Number.parseInt(n, 10));
    let edad = referencia.getFullYear() - anio;
    const mesActual = referencia.getMonth() + 1;
    if (mesActual < mes || (mesActual === mes && referencia.getDate() < dia)) {
      edad -= 1;
    }
    return Math.max(0, edad);
  }
}

/**
 * Entidad principal del dominio: Socio Ciclista (hereda de `PersonaClub` y compone `Bicicleta[]`).
 */
export class SocioCiclista extends PersonaClub {
  /**
   * @param {Object} datos Registro plano o instancia previa de socio.
   */
  constructor(datos = {}) {
    super(datos);
    this.id = String(datos.id || '');
    this.categoria = String(datos.categoria || 'Cicloturista');
    const cuotaNum = Number(datos.cuota);
    this.cuota = Number.isFinite(cuotaNum) && cuotaNum >= 0 ? cuotaNum : 0;
    this.federado = Boolean(datos.federado);
    this.licencia = this.federado
      ? String(datos.licencia || '')
          .trim()
          .toUpperCase()
      : '';
    this.fotoPerfil = String(datos.fotoPerfil || '').trim();
    this.propietario = String(datos.propietario || '')
      .trim()
      .toLowerCase();
    this.bicicletas = Array.isArray(datos.bicicletas)
      ? datos.bicicletas.map((b) => (b instanceof Bicicleta ? b : new Bicicleta(b)))
      : [];
    this.fechaAlta = String(datos.fechaAlta || '');
  }

  /**
   * Importe anual de la suscripción del socio (12 mensualidades).
   * @returns {number}
   */
  get cuotaAnual() {
    return this.cuota * 12;
  }

  /**
   * Resumen textual del parque de bicicletas del socio.
   * @returns {string}
   */
  get resumenBicicletas() {
    if (this.bicicletas.length === 0) {
      return 'Sin bicicletas';
    }
    const lista = this.bicicletas.map((b) => b.descripcionCompleta).join(', ');
    return `${this.bicicletas.length}: ${lista}`;
  }

  /**
   * Serializa la instancia a un objeto plano compatible con `JSON.stringify`.
   * @returns {Object}
   */
  toJSON() {
    return {
      id: this.id,
      nombre: this.nombre,
      dni: this.dni,
      fechaNacimiento: this.fechaNacimiento,
      categoria: this.categoria,
      cuota: this.cuota,
      federado: this.federado,
      licencia: this.licencia,
      fotoPerfil: this.fotoPerfil,
      propietario: this.propietario,
      bicicletas: this.bicicletas.map((b) => b.toJSON()),
      fechaAlta: this.fechaAlta,
    };
  }
}

/**
 * Ordena una lista de socios sin mutar el array original usando `Array.prototype.sort`.
 * @param {Array<Object>} socios Colección de socios a ordenar.
 * @param {string} [criterio='recientes'] Criterio: `'recientes'`, `'nombre-asc'`, `'nombre-desc'`, `'cuota-desc'`, `'cuota-asc'` o `'categoria'`.
 * @returns {Array<Object>} Nueva lista ordenada.
 * @example
 * ordenarSocios([{ nombre: 'Sofía', cuota: 35 }, { nombre: 'Álvaro', cuota: 45 }], 'nombre-asc');
 */
export function ordenarSocios(socios, criterio = 'recientes') {
  if (!Array.isArray(socios)) {
    return [];
  }
  const copia = [...socios];

  switch (criterio) {
    case 'nombre-asc':
      return copia.sort((a, b) =>
        String(a.nombre || '').localeCompare(String(b.nombre || ''), 'es'),
      );
    case 'nombre-desc':
      return copia.sort((a, b) =>
        String(b.nombre || '').localeCompare(String(a.nombre || ''), 'es'),
      );
    case 'cuota-desc':
      return copia.sort((a, b) => Number(b.cuota || 0) - Number(a.cuota || 0));
    case 'cuota-asc':
      return copia.sort((a, b) => Number(a.cuota || 0) - Number(b.cuota || 0));
    case 'categoria':
      return copia.sort((a, b) => {
        const cmpCat = String(a.categoria || '').localeCompare(String(b.categoria || ''), 'es');
        return cmpCat !== 0
          ? cmpCat
          : String(a.nombre || '').localeCompare(String(b.nombre || ''), 'es');
      });
    default:
      return copia;
  }
}

/**
 * Calcula las estadísticas globales del club combinando `Array.prototype.reduce` y `Map`.
 * @param {Array<Object>} socios Lista de socios ciclistas.
 * @param {Array<Object>} [rutas=[]] Lista de quedadas de rutas convocadas.
 * @returns {Object} Resumen estadístico con totales, porcentajes y desglose por categoría (`Map`).
 * @example
 * const stats = calcularEstadisticasClub([{ cuota: 40, federado: true, categoria: 'Élite', bicicletas: [{}] }]);
 */
export function calcularEstadisticasClub(socios, rutas = []) {
  const listaSocios = Array.isArray(socios) ? socios.map((s) => new SocioCiclista(s)) : [];
  const listaRutas = Array.isArray(rutas) ? rutas : [];

  const acumulado = listaSocios.reduce(
    (acc, socio) => {
      acc.recaudacionMensual += socio.cuota;
      acc.recaudacionAnual += socio.cuotaAnual;
      acc.totalBicicletas += socio.bicicletas.length;
      if (socio.federado) {
        acc.totalFederados += 1;
      }
      const prevCat = acc.porCategoria.get(socio.categoria) || 0;
      acc.porCategoria.set(socio.categoria, prevCat + 1);
      return acc;
    },
    {
      recaudacionMensual: 0,
      recaudacionAnual: 0,
      totalBicicletas: 0,
      totalFederados: 0,
      porCategoria: new Map(),
    },
  );

  const totalKilometrosRutas = listaRutas.reduce((suma, ruta) => {
    const km = Number(ruta?.kilometros);
    return suma + (Number.isFinite(km) && km > 0 ? km : 0);
  }, 0);

  const totalSocios = listaSocios.length;
  const porcentajeFederados =
    totalSocios > 0 ? Math.round((acumulado.totalFederados / totalSocios) * 100) : 0;

  return {
    totalSocios,
    totalFederados: acumulado.totalFederados,
    porcentajeFederados,
    recaudacionMensual: acumulado.recaudacionMensual,
    recaudacionAnual: acumulado.recaudacionAnual,
    totalBicicletas: acumulado.totalBicicletas,
    porCategoria: acumulado.porCategoria,
    totalRutas: listaRutas.length,
    totalKilometrosRutas: Math.round(totalKilometrosRutas * 10) / 10,
  };
}

/**
 * Filtra una colección de socios por categoría rápida (`todos`, `federados`, `no-federados`, `con-bicis`).
 * @param {Array<Object>} socios Lista de socios.
 * @param {string} [filtro='todos'] Filtro activo.
 * @returns {Array<Object>}
 * @example
 * aplicarFiltroRapido([{ federado: true }, { federado: false }], 'federados');
 */
export function aplicarFiltroRapido(socios, filtro = 'todos') {
  if (!Array.isArray(socios)) {
    return [];
  }
  switch (filtro) {
    case 'federados':
      return socios.filter((s) => Boolean(s?.federado));
    case 'no-federados':
      return socios.filter((s) => !s?.federado);
    case 'con-bicis':
      return socios.filter((s) => Array.isArray(s?.bicicletas) && s.bicicletas.length > 0);
    default:
      return [...socios];
  }
}

/**
 * Serializa los socios (usando `SocioCiclista#toJSON`) y quedadas a JSON legible para copia de seguridad (RA3/RA4).
 * @param {Array<Object>} socios Lista de socios a exportar.
 * @param {Array<Object>} [rutas=[]] Lista de quedadas a exportar.
 * @returns {string} Cadena JSON formateada.
 */
export function serializarCopiaClub(socios, rutas = []) {
  const payload = {
    club: 'Club Ciclista Pedal & Cadencia',
    version: '1.0',
    exportadoEn: new Date().toISOString(),
    socios: Array.isArray(socios) ? socios.map((s) => new SocioCiclista(s).toJSON()) : [],
    rutas: Array.isArray(rutas) ? rutas : [],
  };
  return JSON.stringify(payload, null, 2);
}

/**
 * Analiza y valida una cadena JSON de copia de seguridad importada por el usuario.
 * @param {string} contenidoJson Texto JSON leído con `FileReader`.
 * @returns {Object} Objeto con `{ socios, rutas }` listos para importar.
 */
export function analizarCopiaClub(contenidoJson) {
  let datos;
  try {
    datos = JSON.parse(String(contenidoJson || ''));
  } catch {
    throw new Error('El archivo seleccionado no contiene un JSON válido.');
  }

  if (!datos || typeof datos !== 'object') {
    throw new Error('La copia de seguridad no tiene una estructura válida.');
  }

  const socios = Array.isArray(datos.socios)
    ? datos.socios.filter((s) => s && typeof s === 'object' && s.nombre && s.dni)
    : [];
  const rutas = Array.isArray(datos.rutas)
    ? datos.rutas.filter((r) => r && typeof r === 'object' && r.titulo)
    : [];

  if (socios.length === 0 && rutas.length === 0) {
    throw new Error('El archivo JSON no contiene socios ni quedadas importables.');
  }

  return { socios, rutas };
}
