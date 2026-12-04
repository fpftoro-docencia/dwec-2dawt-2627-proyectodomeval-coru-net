import { describe, it, expect } from 'vitest';
import {
  Bicicleta,
  PersonaClub,
  SocioCiclista,
  ordenarSocios,
  calcularEstadisticasClub,
  aplicarFiltroRapido,
  serializarCopiaClub,
  analizarCopiaClub,
  formatearEuros,
  formatearFechaCorta,
} from '../../js/logica/modelos.js';

describe('Modelos orientados a objetos, Intl, sort, reduce y Map (js/logica/modelos.js)', () => {
  it('formatea importes en euros y fechas ISO en español usando Intl (RA3)', () => {
    expect(formatearEuros(45)).toContain('45,00');
    expect(formatearEuros(45)).toContain('€');
    expect(formatearEuros(Number.NaN)).toContain('0,00');

    expect(formatearFechaCorta('2026-11-29')).toContain('2026');
    expect(formatearFechaCorta('2026-11-29')).toContain('29');
    expect(formatearFechaCorta('')).toBe('Sin fecha');
    expect(formatearFechaCorta('formato-raro')).toBe('formato-raro');
  });

  it('instancia Bicicleta, PersonaClub y SocioCiclista con herencia, getters y toJSON (RA4)', () => {
    const biciSinFoto = new Bicicleta({ marca: 'Specialized', modelo: 'Tarmac SL8' });
    expect(biciSinFoto.descripcionCompleta).toBe('Specialized Tarmac SL8');
    expect(biciSinFoto.toJSON()).toEqual({
      marca: 'Specialized',
      modelo: 'Tarmac SL8',
      disciplina: 'Montaña (MTB)',
    });

    const biciConFoto = new Bicicleta({
      marca: 'Orbea',
      modelo: 'Oiz',
      disciplina: 'Montaña (MTB)',
      foto: 'data:image/png;base64,XYZ',
    });
    expect(biciConFoto.toJSON().foto).toBe('data:image/png;base64,XYZ');

    const personaVacia = new PersonaClub();
    expect(personaVacia.iniciales).toBe('CC');
    expect(personaVacia.calcularEdad()).toBeNull();

    const personaUnNombre = new PersonaClub({
      nombre: 'Álvaro',
      fechaNacimiento: '1991-04-15',
    });
    expect(personaUnNombre.iniciales).toBe('ÁL');
    expect(personaUnNombre.calcularEdad(new Date(2026, 3, 14))).toBe(34);
    expect(personaUnNombre.calcularEdad(new Date(2026, 3, 15))).toBe(35);

    const socio = new SocioCiclista({
      id: 'soc-1',
      nombre: 'Sofía Méndez',
      dni: '00000000t',
      fechaNacimiento: '1989-09-22',
      categoria: 'Máster 30',
      cuota: 35,
      federado: true,
      licencia: 'esp-m30-14',
      bicicletas: [biciSinFoto, { marca: 'Canyon', modelo: 'Grail', disciplina: 'Gravel' }],
    });

    expect(socio instanceof PersonaClub).toBe(true);
    expect(socio.dni).toBe('00000000T');
    expect(socio.licencia).toBe('ESP-M30-14');
    expect(socio.iniciales).toBe('SM');
    expect(socio.cuotaAnual).toBe(420);
    expect(socio.resumenBicicletas).toBe('2: Specialized Tarmac SL8, Canyon Grail');
    expect(socio.toJSON().bicicletas).toHaveLength(2);

    const socioSinBicis = new SocioCiclista({ nombre: 'Pedro', cuota: -10, federado: false });
    expect(socioSinBicis.cuota).toBe(0);
    expect(socioSinBicis.resumenBicicletas).toBe('Sin bicicletas');
  });

  it('ordena listas de socios con sort() sin mutar el array original (RA4)', () => {
    const original = [
      { nombre: 'Sofía', cuota: 35, categoria: 'Máster 30' },
      { nombre: 'Álvaro', cuota: 45, categoria: 'Élite' },
      { nombre: 'Elena', cuota: 20, categoria: 'Cicloturista' },
      { nombre: 'Carlos', cuota: 45, categoria: 'Élite' },
    ];

    expect(ordenarSocios(null, 'nombre-asc')).toEqual([]);
    expect(ordenarSocios(original, 'recientes').map((s) => s.nombre)).toEqual([
      'Sofía',
      'Álvaro',
      'Elena',
      'Carlos',
    ]);
    expect(ordenarSocios(original, 'nombre-asc').map((s) => s.nombre)).toEqual([
      'Álvaro',
      'Carlos',
      'Elena',
      'Sofía',
    ]);
    expect(ordenarSocios(original, 'nombre-desc').map((s) => s.nombre)).toEqual([
      'Sofía',
      'Elena',
      'Carlos',
      'Álvaro',
    ]);
    expect(ordenarSocios(original, 'cuota-desc')[0].cuota).toBe(45);
    expect(ordenarSocios(original, 'cuota-asc')[0].cuota).toBe(20);
    expect(ordenarSocios(original, 'categoria').map((s) => s.categoria)).toEqual([
      'Cicloturista',
      'Élite',
      'Élite',
      'Máster 30',
    ]);

    // Inmutabilidad del array original
    expect(original[0].nombre).toBe('Sofía');
  });

  it('calcula estadísticas globales con reduce() y Map por categoría (RA4)', () => {
    const vacio = calcularEstadisticasClub([], []);
    expect(vacio.totalSocios).toBe(0);
    expect(vacio.porcentajeFederados).toBe(0);
    expect(vacio.porCategoria instanceof Map).toBe(true);
    expect(vacio.porCategoria.size).toBe(0);

    const socios = [
      {
        nombre: 'Álvaro',
        categoria: 'Élite',
        cuota: 45,
        federado: true,
        bicicletas: [
          { marca: 'A', modelo: '1' },
          { marca: 'B', modelo: '2' },
        ],
      },
      {
        nombre: 'Lucía',
        categoria: 'Élite',
        cuota: 45,
        federado: true,
        bicicletas: [{ marca: 'C', modelo: '3' }],
      },
      {
        nombre: 'Elena',
        categoria: 'Cicloturista',
        cuota: 20,
        federado: false,
        bicicletas: [],
      },
    ];
    const rutas = [{ kilometros: 92 }, { kilometros: 54.5 }, { kilometros: -5 }];

    const stats = calcularEstadisticasClub(socios, rutas);
    expect(stats.totalSocios).toBe(3);
    expect(stats.totalFederados).toBe(2);
    expect(stats.porcentajeFederados).toBe(67);
    expect(stats.recaudacionMensual).toBe(110);
    expect(stats.recaudacionAnual).toBe(1320);
    expect(stats.totalBicicletas).toBe(3);
    expect(stats.porCategoria.get('Élite')).toBe(2);
    expect(stats.porCategoria.get('Cicloturista')).toBe(1);
    expect(stats.totalRutas).toBe(3);
    expect(stats.totalKilometrosRutas).toBe(146.5);
  });

  it('aplica filtros rápidos y serializa/analiza copias de seguridad JSON con validación', () => {
    const lista = [
      {
        nombre: 'Álvaro',
        dni: '12345678Z',
        federado: true,
        bicicletas: [{ marca: 'A', modelo: '1' }],
      },
      { nombre: 'Elena', dni: '22222222J', federado: false, bicicletas: [] },
    ];

    expect(aplicarFiltroRapido(null, 'todos')).toEqual([]);
    expect(aplicarFiltroRapido(lista, 'todos')).toHaveLength(2);
    expect(aplicarFiltroRapido(lista, 'federados')).toHaveLength(1);
    expect(aplicarFiltroRapido(lista, 'no-federados')).toHaveLength(1);
    expect(aplicarFiltroRapido(lista, 'con-bicis')).toHaveLength(1);

    const json = serializarCopiaClub(lista, [{ titulo: 'Montes de Málaga', kilometros: 62 }]);
    const analizado = analizarCopiaClub(json);
    expect(analizado.socios).toHaveLength(2);
    expect(analizado.rutas).toHaveLength(1);

    expect(() => analizarCopiaClub('{invalido')).toThrow(/JSON válido/i);
    expect(() => analizarCopiaClub('null')).toThrow(/estructura válida/i);
    expect(() => analizarCopiaClub(JSON.stringify({ socios: [], rutas: [] }))).toThrow(
      /no contiene socios/i,
    );
  });
});
