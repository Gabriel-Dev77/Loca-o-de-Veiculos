import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Alert, type AlertaInfo } from "../../components/Alert";
import { Button } from "../../components/Button";
import { Card } from "../../components/Card";
import { Input } from "../../components/Input";
import { Select } from "../../components/Select";
import { TextArea } from "../../components/TextArea";
import { agoraISO, formatarDataHora, formatarMoeda, paraOpcoes } from "../../models/formatadores";
import { calcularDiarias, calcularValorLocacao, type Locacao } from "../../models/Locacao";
import type { Veiculo } from "../../models/Veiculo";
import { nivelCombustivelLabel, type NivelCombustivel } from "../../models/Vistoria";
import { locacaoService } from "../../service/locacaoService";
import { veiculoService } from "../../service/veiculoService";
import { vistoriaService } from "../../service/vistoriaService";

interface DadosDevolucao {
  dataDevolucaoReal: string;
  kmDevolucao: number;
  nivelCombustivel: NivelCombustivel | "";
  observacoes: string;
}

export function DevolucaoForm() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [locacao, setLocacao] = useState<Locacao | null>(null);
  const [veiculo, setVeiculo] = useState<Veiculo | null>(null);
  const [valorDiaria, setValorDiaria] = useState(0);
  const [dados, setDados] = useState<DadosDevolucao>({
    dataDevolucaoReal: agoraISO(),
    kmDevolucao: 0,
    nivelCombustivel: "CHEIO",
    observacoes: "",
  });
  const [erros, setErros] = useState<Partial<Record<keyof DadosDevolucao, string>>>({});
  const [alerta, setAlerta] = useState<AlertaInfo | null>(null);
  const [salvando, setSalvando] = useState(false);

  useEffect(() => {
    if (!id) return;
    locacaoService
      .buscarPorId(id)
      .then(async (l) => {
        setLocacao(l);
        setDados((d) => ({ ...d, kmDevolucao: l.kmRetirada }));
        setVeiculo(await veiculoService.buscarPorId(l.veiculoId));
        setValorDiaria(await locacaoService.buscarValorDiaria(l.veiculoId));
      })
      .catch(() => setAlerta({ type: "danger", message: "Locação não encontrada." }));
  }, [id]);

  if (!locacao) {
    return alerta ? <Alert type={alerta.type} message={alerta.message} /> : <p>Carregando...</p>;
  }

  // RF11: o valor total é recalculado com a data real de devolução
  const diarias = calcularDiarias(locacao.dataRetirada, dados.dataDevolucaoReal);
  const valorRecalculado = calcularValorLocacao(diarias, valorDiaria);

  const handleChange = (e: ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value, type } = e.target;
    setDados({ ...dados, [name]: type === "number" ? Number(value) : value });
  };

  const validar = (): boolean => {
    const novosErros: Partial<Record<keyof DadosDevolucao, string>> = {};
    if (!dados.dataDevolucaoReal) novosErros.dataDevolucaoReal = "Informe a data de devolução.";
    else if (diarias === 0) novosErros.dataDevolucaoReal = "A devolução deve ser posterior à retirada.";

    // RN04
    if (dados.kmDevolucao < locacao.kmRetirada) {
      novosErros.kmDevolucao = `A km de devolução não pode ser menor que a de retirada (${locacao.kmRetirada}).`;
    }
    if (!dados.nivelCombustivel) novosErros.nivelCombustivel = "Informe o nível de combustível.";

    setErros(novosErros);
    return Object.keys(novosErros).length === 0;
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!validar() || !dados.nivelCombustivel || !locacao.id || !veiculo?.id) return;

    setSalvando(true);
    try {
      // 1) vistoria de devolução
      await vistoriaService.criar({
        tipo: "DEVOLUCAO",
        data: dados.dataDevolucaoReal,
        km: dados.kmDevolucao,
        nivelCombustivel: dados.nivelCombustivel,
        observacoes: dados.observacoes,
        locacaoId: locacao.id,
      });

      // 2) finaliza a locação com o valor recalculado
      await locacaoService.atualizar(locacao.id, {
        ...locacao,
        dataDevolucaoReal: dados.dataDevolucaoReal,
        kmDevolucao: dados.kmDevolucao,
        valorTotal: valorRecalculado,
        status: "FINALIZADA",
      });

      // 3) atualiza a km do veículo
      await veiculoService.atualizar(veiculo.id, { ...veiculo, kmRodado: dados.kmDevolucao });

      navigate(`/locacoes/${locacao.id}`, { state: { mensagem: "Devolução registrada. Locação finalizada." } });
    } catch {
      setAlerta({ type: "danger", message: "Erro ao registrar a devolução." });
    } finally {
      setSalvando(false);
    }
  };

  if (locacao.status !== "ABERTA") {
    return (
      <Card title="Registrar devolução">
        <Alert type="warning" message="Só é possível registrar a devolução de locações em aberto." />
        <Button label="Voltar" variant="secondary" onClick={() => navigate(`/locacoes/${locacao.id}`)} />
      </Card>
    );
  }

  return (
    <Card title={`Registrar devolução - ${veiculo?.placa ?? ""}`}>
      {alerta && <Alert type={alerta.type} message={alerta.message} onClose={() => setAlerta(null)} />}

      <p className="text-muted">
        Retirada em {formatarDataHora(locacao.dataRetirada)} com {locacao.kmRetirada} km. Devolução prevista para{" "}
        {formatarDataHora(locacao.dataDevolucaoPrevista)}.
      </p>

      <form onSubmit={handleSubmit}>
        <div className="row">
          <div className="col-md-4">
            <Input
              label="Data de devolução real"
              name="dataDevolucaoReal"
              type="datetime-local"
              value={dados.dataDevolucaoReal}
              onChange={handleChange}
              error={erros.dataDevolucaoReal}
            />
          </div>
          <div className="col-md-4">
            <Input
              label="Km na devolução"
              name="kmDevolucao"
              type="number"
              value={dados.kmDevolucao}
              onChange={handleChange}
              error={erros.kmDevolucao}
            />
          </div>
          <div className="col-md-4">
            <Select
              label="Nível de combustível"
              name="nivelCombustivel"
              value={dados.nivelCombustivel}
              options={paraOpcoes(nivelCombustivelLabel)}
              onChange={handleChange}
              error={erros.nivelCombustivel}
            />
          </div>
        </div>
        <TextArea label="Observações" name="observacoes" value={dados.observacoes} onChange={handleChange} />

        <div className="alert alert-info">
          <strong>Valor recalculado:</strong> {formatarMoeda(valorRecalculado)}
          <span className="ms-2 text-muted">
            ({diarias} diária(s) × {formatarMoeda(valorDiaria)}) | previsto: {formatarMoeda(locacao.valorTotal)}
          </span>
        </div>

        <div className="d-flex gap-2">
          <Button label={salvando ? "Salvando..." : "Finalizar locação"} type="submit" variant="success" icon="check-lg" disabled={salvando} />
          <Button label="Cancelar" variant="secondary" onClick={() => navigate(`/locacoes/${locacao.id}`)} />
        </div>
      </form>
    </Card>
  );
}