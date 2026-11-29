import { useNavigate } from "react-router-dom";
import { Button } from "../components/Button";

const atalhos = [
  { titulo: "Locações", descricao: "Registrar retiradas, devoluções e pagamentos.", rota: "/locacoes", icone: "key" },
  { titulo: "Veículos", descricao: "Frota, situação e histórico de manutenções.", rota: "/veiculos", icone: "car-front" },
  { titulo: "Clientes", descricao: "Dados pessoais e habilitação (CNH).", rota: "/clientes", icone: "people" },
  { titulo: "Modelos", descricao: "Modelos por marca e categoria.", rota: "/modelos", icone: "list-ul" },
  { titulo: "Marcas", descricao: "Fabricantes dos veículos.", rota: "/marcas", icone: "tag" },
  { titulo: "Categorias", descricao: "Categorias e valor da diária.", rota: "/categorias", icone: "grid" },
];

export function Home() {
  const navigate = useNavigate();

  return (
    <>
      <div className="mb-4">
        <h1 className="h2">Sistema de Locação de Veículos</h1>
        <p className="text-muted">Gerencie a frota, os clientes e todo o ciclo das locações.</p>
      </div>

      <div className="row g-3">
        {atalhos.map((atalho) => (
          <div className="col-12 col-sm-6 col-lg-4" key={atalho.rota}>
            <div className="card h-100 shadow-sm">
              <div className="card-body d-flex flex-column">
                <h5 className="card-title">
                  <i className={`bi bi-${atalho.icone} me-2 text-primary`} />
                  {atalho.titulo}
                </h5>
                <p className="card-text text-muted flex-grow-1">{atalho.descricao}</p>
                <div>
                  <Button label="Acessar" variant="outline-primary" onClick={() => navigate(atalho.rota)} />
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}
