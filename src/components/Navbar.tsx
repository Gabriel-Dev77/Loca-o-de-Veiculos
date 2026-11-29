import { useState } from "react";
import { Link, NavLink } from "react-router-dom";

const links = [
  { to: "/marcas", label: "Marcas" },
  { to: "/categorias", label: "Categorias" },
  { to: "/modelos", label: "Modelos" },
  { to: "/veiculos", label: "Veículos" },
  { to: "/manutencoes", label: "Manutenções" },
  { to: "/clientes", label: "Clientes" },
  { to: "/locacoes", label: "Locações" },
];

export function Navbar() {
  const [aberto, setAberto] = useState(false);

  return (
    <nav className="navbar navbar-expand-lg navbar-dark bg-primary">
      <div className="container">
        <Link className="navbar-brand" to="/" onClick={() => setAberto(false)}>
          <i className="bi bi-car-front-fill me-2" />
          Locadora
        </Link>
        <button
          className="navbar-toggler"
          type="button"
          aria-label="Abrir menu"
          onClick={() => setAberto(!aberto)}
        >
          <span className="navbar-toggler-icon" />
        </button>
        <div className={`collapse navbar-collapse${aberto ? " show" : ""}`}>
          <ul className="navbar-nav ms-auto">
            {links.map((link) => (
              <li className="nav-item" key={link.to}>
                <NavLink
                  to={link.to}
                  className={({ isActive }) => `nav-link${isActive ? " active fw-semibold" : ""}`}
                  onClick={() => setAberto(false)}
                >
                  {link.label}
                </NavLink>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </nav>
  );
}
