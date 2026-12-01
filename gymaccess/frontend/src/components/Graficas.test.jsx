// Gráficas del panel: la cifra siempre se lee como texto, no solo por color.

import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import Anillo from './Anillo.jsx';
import Medidor from './Medidor.jsx';
import Contador from './Contador.jsx';

const partes = (a, b) => [
  { etiqueta: 'Autorizados', valor: a, tono: 'bien' },
  { etiqueta: 'Rechazados', valor: b, tono: 'mal' },
];

describe('Anillo', () => {
  it('muestra el total y cada parte con su cifra y porcentaje', () => {
    render(<Anillo titulo="Accesos" partes={partes(9, 3)} />);

    expect(screen.getByRole('img', { name: 'Accesos: Autorizados 9, Rechazados 3' })).toBeInTheDocument();
    expect(screen.getByText('12')).toBeInTheDocument();
    expect(screen.getByText('9 · 75 %')).toBeInTheDocument();
    expect(screen.getByText('3 · 25 %')).toBeInTheDocument();
  });

  it('avisa cuando todavía no hay datos', () => {
    render(<Anillo titulo="Accesos" partes={partes(0, 0)} />);

    expect(screen.getByText('Sin datos en este periodo')).toBeInTheDocument();
  });
});

describe('Medidor', () => {
  it('indica el porcentaje y de cuántos', () => {
    render(<Medidor titulo="Proporción" valor={9} total={10} />);

    expect(screen.getByRole('meter', { name: 'Proporción' })).toHaveAttribute('aria-valuenow', '90');
    expect(screen.getByText('90 %')).toBeInTheDocument();
    expect(screen.getByText('9 de 10')).toBeInTheDocument();
  });

  it('no divide entre cero ni pasa del cien por ciento', () => {
    const { rerender } = render(<Medidor titulo="Proporción" valor={0} total={0} />);
    expect(screen.getByText('0 %')).toBeInTheDocument();

    rerender(<Medidor titulo="Proporción" valor={5} total={4} />);
    expect(screen.getByText('100 %')).toBeInTheDocument();
  });
});

describe('Contador', () => {
  it('muestra la cifra final de inmediato si no se puede animar', () => {
    render(<Contador valor={2450} formato={(v) => `$${v.toFixed(2)}`} />);

    expect(screen.getByText('$2450.00')).toBeInTheDocument();
  });
});
