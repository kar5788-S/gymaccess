// Pie de la aplicación (FR-004). El aviso se abre en otra pestaña para no
// perder lo capturado en la pantalla actual.

export default function PiePagina() {
  return (
    <footer className="pie-pagina">
      <a href="/privacidad" target="_blank" rel="noopener noreferrer">
        Aviso de privacidad
      </a>
    </footer>
  );
}
