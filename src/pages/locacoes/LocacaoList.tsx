import { useEffect, useState, type ChangeEvent } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Alert, type AlertaInfo } from "../../components/Alert";
import { Button } from "../../components/Button";
import { Modal } from "../../components/Modal";
import { Select } from "../../components/Select";
import { Table } from "../../components/Table";
import type { Cliente } from "../../models/Cliente";
import { formatarDataHora, formatarMoeda, paraOpcoes } from "../../models/formatadores";
import { corStatusLocacao, statusLocacaoLabel, type Locacao } from "../../models/Locacao";
import type { Veiculo } from "../../models/Veiculo";
import type { Filtros } from "../../service/crudService";
import { clienteService } from "../../service/clienteService";
import { locacaoService } from "../../service/locacaoService";
import { veiculoService } from "../../service/veiculoService";

export function LocacaoList() {
  const navigate = useNavigate();
  const location = useLocation();
  const mensagem = (location.state as { mensagem?: string } | null)?.mensagem;

  const [locacoes, setLocacoes] = useState<Locacao[]>([]);
  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [veiculos, setVeiculos] = useState<Veiculo[]>([]);
  const [filtroStatus, setFiltroStatus] = useState("");
  const [filtroCliente, setFiltroCliente] = useState("");
  const [alerta, setAlerta] = useState<AlertaInfo | null>(mensagem ? { type: "success", message: mensagem } : null);
  const [paraCancelar, setParaCancelar] = useState<Locacao | null>(null);
  const [versao, setVersao] = useState(0);

  useEffect(() => {
    Promise.all([clienteService.listar(), veiculoService.listar()])
      .then(([listaClientes, listaVeiculos]) => {
        setClientes(listaClientes);
        setVeiculos(listaVeiculos);
      })
      .catch(() => setAlerta({ type: "danger", message: "Erro ao carregar clientes e veículos." }));
  }, []);

  // RF14: o filtro é enviado para o JSON Server como query string
  useEffect(() => {
    const filtros: Filtros = {};
    if (filtroStatus) filtros.status = filtroStatus;
    if (filtroCliente) filtros.clienteId = filtroCliente;

    locacaoService
      .listar(filtros)
      .then((lista) => setLocacoes([...lista].sort((a, b) => b.dataRetirada.localeCompare(a.dataRetirada))))
      .catch(() => setAlerta({ type: "danger", message: "Erro ao carregar as locações. O JSON Server está rodando?" }));
  }, [filtroStatus, filtroCliente, versao]);

  const nomeCliente = (id: string) => clientes.find((c) => c.id === id)?.nome ?? "-";
  const placa = (id: string) => veiculos.find((v) => v.id === id)?.placa ?? "-";

  const confirmarCancelamento = async () => {
    const locacao = paraCancelar;
    setParaCancelar(null);
    if (!locacao?.id) return;

    try {
      await locacaoService.atualizar(locacao.id, { ...locacao, status: "CANCELADA" });
      setAlerta({ type: "success", message: "Locação cancelada." });
      setVersao((v) => v + 1);
    } catch {
      setAlerta({ type: "danger", message: "Erro ao cancelar a locação." });
    }
  };

  return (
    <>
      <div className="d-flex justify-content-between align-items-center mb-3 flex-wrap gap-2">
        <h2 className="mb-0">Locações</h2>
        <Button label="Nova locação" icon="plus-lg" onClick={() => navigate("/locacoes/nova")} />
      </div>

      {alerta && <Alert type={alerta.type} message={alerta.message} onClose={() => setAlerta(null)} />}

      <div className="row">
        <div className="col-md-4">
          <Select
            label="Status"
            name="status"
            value={filtroStatus}
            placeholder="Todos"
            options={paraOpcoes(statusLocacaoLabel)}
            onChange={(e: ChangeEvent<HTMLSelectElement>) => setFiltroStatus(e.target.value)}
          />
        </div>
        <div className="col-md-4">
          <Select
            label="Cliente"
            name="clienteId"
            value={filtroCliente}
            placeholder="Todos"
            options={clientes.map((c) => ({ value: c.id ?? "", label: c.nome }))}
            onChange={(e: ChangeEvent<HTMLSelectElement>) => setFiltroCliente(e.target.value)}
          />
        </div>
      </div>

      <Table<Locacao>
        columns={[
          { titulo: "Cliente", render: (l) => nomeCliente(l.clienteId) },
          { titulo: "Veículo", render: (l) => placa(l.veiculoId) },
          { titulo: "Retirada", render: (l) => formatarDataHora(l.dataRetirada) },
          { titulo: "Devolução prevista", render: (l) => formatarDataHora(l.dataDevolucaoPrevista) },
          { titulo: "Valor", render: (l) => formatarMoeda(l.valorTotal) },
          {
            titulo: "Status",
            render: (l) => <span className={`badge-suave badge-suave-${corStatusLocacao[l.status]}`}>{statusLocacaoLabel[l.status]}</span>,
          },
        ]}
        data={locacoes}
        emptyMessage="Nenhuma locação encontrada."
        extraActions={(l) => (
          <>
            <Button label="Detalhes" icon="eye" size="sm" variant="info" onClick={() => navigate(`/locacoes/${l.id}`)} />
            {l.status === "ABERTA" && (
              <>
                <Button
                  label="Devolução"
                  icon="box-arrow-in-down"
                  size="sm"
                  variant="success"
                  onClick={() => navigate(`/locacoes/${l.id}/devolucao`)}
                />
                <Button label="Cancelar" icon="x-circle" size="sm" variant="outline-danger" onClick={() => setParaCancelar(l)} />
              </>
            )}
          </>
        )}
      />

      <Modal
        show={paraCancelar !== null}
        title="Cancelar locação"
        confirmLabel="Cancelar locação"
        onClose={() => setParaCancelar(null)}
        onConfirm={confirmarCancelamento}
      >
        Deseja realmente cancelar esta locação? O veículo voltará a ficar disponível.
      </Modal>
    </>
  );
}
