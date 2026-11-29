import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Alert, type AlertaInfo } from "../../components/Alert";
import { Button } from "../../components/Button";
import { Modal } from "../../components/Modal";
import { Table } from "../../components/Table";
import { hojeISO } from "../../models/formatadores";
import type { Locacao } from "../../models/Locacao";
import type { Manutencao } from "../../models/Manutencao";
import type { Marca } from "../../models/Marca";
import type { Modelo } from "../../models/Modelo";
import {
  calcularSituacaoVeiculo,
  situacaoVeiculoLabel,
  type SituacaoVeiculo,
  type Veiculo,
} from "../../models/Veiculo";
import { locacaoService } from "../../service/locacaoService";
import { manutencaoService } from "../../service/manutencaoService";
import { marcaService } from "../../service/marcaService";
import { modeloService } from "../../service/modeloService";
import { veiculoService } from "../../service/veiculoService";

const corSituacao: Record<SituacaoVeiculo, string> = {
  DISPONIVEL: "success",
  LOCADO: "primary",
  MANUTENCAO: "warning",
};

export function VeiculoList() {
  const navigate = useNavigate();
  const location = useLocation();
  const mensagem = (location.state as { mensagem?: string } | null)?.mensagem;

  const [veiculos, setVeiculos] = useState<Veiculo[]>([]);
  const [modelos, setModelos] = useState<Modelo[]>([]);
  const [marcas, setMarcas] = useState<Marca[]>([]);
  const [locacoes, setLocacoes] = useState<Locacao[]>([]);
  const [manutencoes, setManutencoes] = useState<Manutencao[]>([]);
  const [alerta, setAlerta] = useState<AlertaInfo | null>(mensagem ? { type: "success", message: mensagem } : null);
  const [paraExcluir, setParaExcluir] = useState<Veiculo | null>(null);
  const [versao, setVersao] = useState(0);

  useEffect(() => {
    Promise.all([
      veiculoService.listar(),
      modeloService.listar(),
      marcaService.listar(),
      locacaoService.listar(),
      manutencaoService.listar(),
    ])
      .then(([listaVeiculos, listaModelos, listaMarcas, listaLocacoes, listaManutencoes]) => {
        setVeiculos(listaVeiculos);
        setModelos(listaModelos);
        setMarcas(listaMarcas);
        setLocacoes(listaLocacoes);
        setManutencoes(listaManutencoes);
      })
      .catch(() => setAlerta({ type: "danger", message: "Erro ao carregar os veículos. O JSON Server está rodando?" }));
  }, [versao]);

  const descricaoModelo = (modeloId: string) => {
    const modelo = modelos.find((m) => m.id === modeloId);
    if (!modelo) return "-";
    const marca = marcas.find((m) => m.id === modelo.marcaId);
    return `${marca?.nome ?? ""} ${modelo.nome}`.trim();
  };

  // RF16: situação de cada veículo
  const renderSituacao = (veiculo: Veiculo) => {
    const situacao = calcularSituacaoVeiculo(veiculo.id ?? "", locacoes, manutencoes, hojeISO());
    return <span className={`badge text-bg-${corSituacao[situacao]}`}>{situacaoVeiculoLabel[situacao]}</span>;
  };

  const confirmarExclusao = async () => {
    const veiculo = paraExcluir;
    setParaExcluir(null);
    if (!veiculo?.id) return;

    try {
      // RN06
      if (await veiculoService.possuiDependentes(veiculo.id)) {
        setAlerta({
          type: "warning",
          message: `O veículo ${veiculo.placa} possui manutenções ou locações vinculadas e não pode ser excluído.`,
        });
        return;
      }
      await veiculoService.excluir(veiculo.id);
      setAlerta({ type: "success", message: "Veículo excluído com sucesso." });
      setVersao((v) => v + 1);
    } catch {
      setAlerta({ type: "danger", message: "Erro ao excluir o veículo." });
    }
  };

  return (
    <>
      <div className="d-flex justify-content-between align-items-center mb-3 flex-wrap gap-2">
        <h2 className="mb-0">Veículos</h2>
        <Button label="Novo veículo" icon="plus-lg" onClick={() => navigate("/veiculos/novo")} />
      </div>

      {alerta && <Alert type={alerta.type} message={alerta.message} onClose={() => setAlerta(null)} />}

      <Table<Veiculo>
        columns={[
          { titulo: "Placa", render: (v) => v.placa },
          { titulo: "Modelo", render: (v) => descricaoModelo(v.modeloId) },
          { titulo: "Cor", render: (v) => v.cor },
          { titulo: "Ano", render: (v) => v.anoFabricacao },
          { titulo: "Km", render: (v) => v.kmRodado.toLocaleString("pt-BR") },
          { titulo: "Situação", render: renderSituacao },
        ]}
        data={veiculos}
        extraActions={(v) => (
          <Button
            label="Manutenções"
            icon="tools"
            size="sm"
            variant="info"
            onClick={() => navigate(`/manutencoes?veiculoId=${v.id}`)}
          />
        )}
        onEdit={(v) => navigate(`/veiculos/${v.id}/editar`)}
        onDelete={setParaExcluir}
      />

      <Modal
        show={paraExcluir !== null}
        title="Excluir veículo"
        confirmLabel="Excluir"
        onClose={() => setParaExcluir(null)}
        onConfirm={confirmarExclusao}
      >
        Deseja realmente excluir o veículo <strong>{paraExcluir?.placa}</strong>?
      </Modal>
    </>
  );
}
