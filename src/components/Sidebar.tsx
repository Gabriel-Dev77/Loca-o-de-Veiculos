import { useState } from "react";
import { Link, NavLink } from "react-router-dom";
import { iniciais } from "../models/formatadores";
import { usuario } from "../models/Usuario";

const links = [
  { to: "/", label: "Início", icone: "house" },
  { to: "/locacoes", label: "Locações", icone: "key" },
  { to: "/veiculos", label: "Veículos", icone: "car-front" },
  { to: "/clientes", label: "Clientes", icone: "people" },
  { to: "/modelos", label: "Modelos", icone: "layers" },
  { to: "/marcas", label: "Marcas", icone: "tag" },
  { to: "/categorias", label: "Categorias", icone: "grid" },
  { to: "/manutencoes", label: "Manutenções", icone: "wrench" },
];

export function Sidebar() {
  const [aberto, setAberto] = useState(false);

  return (
    <aside className="sidebar">
      <div className="d-flex align-items-center">
        <Link className="sidebar-marca" to="/" onClick={() => setAberto(false)}>
          <span className="icone-quadrado text-bg-primary">
            <i className="bi bi-car-front-fill" />
          </span>
          <span>
            <strong>Locadora</strong>
            <small>Gestão de frota</small>
          </span>
        </Link>
        <button
          type="button"
          className="btn btn-sm btn-outline-light sidebar-toggle"
          aria-label="Abrir menu"
          aria-expanded={aberto}
          onClick={() => setAberto(!aberto)}
        >
          <i className="bi bi-list" />
        </button>
      </div>

      <p className="sidebar-rotulo">MENU</p>
      <nav className={`sidebar-menu${aberto ? " aberto" : ""}`}>
        {links.map((link) => (
          <NavLink
            key={link.to}
            to={link.to}
            end={link.to === "/"}
            className={({ isActive }) => `nav-link${isActive ? " active" : ""}`}
            onClick={() => setAberto(false)}
          >
            <i className={`bi bi-${link.icone}`} />
            {link.label}
          </NavLink>
        ))}
      </nav>

      <div className="sidebar-usuario">
        <span className="avatar avatar-escuro">{iniciais(usuario.nome)}</span>
        <div className="lh-sm">
          <div className="fw-semibold">{usuario.nome}</div>
          <small>{usuario.cargo}</small>
        </div>
      </div>
    </aside>
  );
}
