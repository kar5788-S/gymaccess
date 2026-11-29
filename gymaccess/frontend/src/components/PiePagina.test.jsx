import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import PiePagina from './PiePagina.jsx';

describe('PiePagina', () => {
  it('enlaza al aviso de privacidad en una pestaña nueva', () => {
    render(<PiePagina />);

    const enlace = screen.getByRole('link', { name: 'Aviso de privacidad' });
    expect(enlace).toHaveAttribute('href', '/privacidad');
    expect(enlace).toHaveAttribute('target', '_blank');
    expect(enlace).toHaveAttribute('rel', 'noopener noreferrer');
  });
});
