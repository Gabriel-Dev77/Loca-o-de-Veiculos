import { useEffect, useState, type ChangeEvent } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { Alert, type AlertaInfo } from "../../components/Alert";
import { Button } from "../../components/Button";
import { Modal } from "../../components/Modal";
import { Select } from "../../components/Select";
import { Table } from "../../components/Table";
import { formatarData, formatarMoeda } from "../../models/formatadores";
import type { Manutencao } from "../../models/Manutencao";
import type { Veiculo } from "../../models/Veiculo";
import { manutencaoService } from "../../service/manutencaoService";
import { veiculoService } from "../../service/veiculoService";

export function ManutencaoList() {
  const navigate = useNavigate();
  const location = useLocation();
  const mensagem = (location.state as { mensagem?: string } | null)?.mensagem;

  // O filtro de veículo fica na URL: /manutencoes?veiculoId=1 (RF05: histórico por veículo)
  const [searchParams, setSearchParams] = useSearchParams();
  const veiculoId = searchParams.get("veiculoId") ?? "";

  const [manutencoes, setManutencoes] = useState<Manutencao[]>([]);
  const [veiculos, setVeiculos] = useState<Veiculo[]>([]);
  const [alerta, setAlerta] = useState<AlertaInfo | null>(mensagem ? { type: "success", message: mensagem } : null);
  const [paraExcluir, setParaExcluir] = useState<Manutencao | null>(null);
  const [versao, setVersao] = useState(0);

  useEffect(() => {
    Promise.all([manutencaoService.listar(veiculoId ? { veiculoId } : undefined), veiculoService.listar()])
      .then(([listaManutencoes, listaVeiculos]) => {
        // mais recentes primeiro
        setManutencoes([...listaManutencoes].sort((a, b) => b.data.localeCompare(a.data)));
        setVeiculos(listaVeiculos);
      })
      .catch(() => setAlerta({ type: "danger", message: "Erro ao carregar as manutenções. O JSON Server está rodando?" }));
  }, [veiculoId, versao]);

  const placa = (id: string) => veiculos.find((v) => v.id === id)?.placa ?? "-";
  const totalGasto = manutencoes.reduce((total, m) => total + m.valor, 0);

  const handleFiltro = (e: ChangeEvent<HTMLSelectElement>) => {
    setSearchParams(e.target.value ? { veiculoId: e.target.value } : {});
  };

  const confirmarExclusao = async () => {
    const manutencao = paraExcluir;
    setParaExcluir(null);
    if (!manutencao?.id) return;

    try {
      await manutencaoService.excluir(manutencao.id);
      setAlerta({ type: "success", message: "Manutenção excluída com sucesso." });
      setVersao((v) => v + 1);
    } catch {
      setAlerta({ type: "danger", message: "Erro ao excluir a manutenção." });
    }
  };

  return (
    <>
      <div className="d-flex justify-content-between align-items-center mb-3 flex-wrap gap-2">
        <h2 className="mb-0">Manutenções</h2>
        <Button
          label="Nova manutenção"
          icon="plus-lg"
          onClick={() => navigate(veiculoId ? `/manutencoes/nova?veiculoId=${veiculoId}` : "/manutencoes/nova")}
        />
      </div>

      {alerta && <Alert type={alerta.type} message={alerta.message} onClose={() => setAlerta(null)} />}

      <div className="row align-items-end">
        <div className="col-md-4">
          <Select
            label="Filtrar por veículo"
            name="veiculoId"
            value={veiculoId}
            placeholder="Todos os veículos"
            options={veiculos.map((v) => ({ value: v.id ?? "", label: v.placa }))}
            onChange={handleFiltro}
          />
        </div>
        <div className="col-md-8 mb-3 text-md-end">
          <strong>Total gasto:</strong> {formatarMoeda(totalGasto)}
        </div>
      </div>

      <Table<Manutencao>
        columns={[
          { titulo: "Data", render: (m) => formatarData(m.data) },
          { titulo: "Veículo", render: (m) => placa(m.veiculoId) },
          { titulo: "Descrição", render: (m) => m.descricao },
          { titulo: "Valor", render: (m) => formatarMoeda(m.valor) },
        ]}
        data={manutencoes}
        emptyMessage="Nenhuma manutenção registrada."
        onEdit={(m) => navigate(`/manutencoes/${m.id}/editar`)}
        onDelete={setParaExcluir}
      />

      <Modal
        show={paraExcluir !== null}
        title="Excluir manutenção"
        confirmLabel="Excluir"
        onClose={() => setParaExcluir(null)}
        onConfirm={confirmarExclusao}
      >
        Deseja realmente excluir esta manutenção?
      </Modal>
    </>
  );
}
