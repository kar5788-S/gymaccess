// Logo de GymAccess: símbolo vectorial y nombre en texto, nítidos a cualquier
// tamaño. La versión animada hace pulsar la señal de acceso.

export default function Marca({ animada = false, className = '' }) {
  return (
    <span className={`marca ${className}`.trim()}>
      <img
        className="marca-simbolo"
        src={animada ? '/marca/marca-animada.svg' : '/marca/marca-clara.svg'}
        alt=""
      />
      <span className="marca-texto">
        <span className="marca-gym">Gym</span>
        <span className="marca-acc">Acc</span>ess
      </span>
    </span>
  );
}
