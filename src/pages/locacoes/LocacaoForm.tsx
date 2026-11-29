import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { Alert, type AlertaInfo } from "../../components/Alert";
import { Button } from "../../components/Button";
import { Card } from "../../components/Card";
import { Input } from "../../components/Input";
import { Select } from "../../components/Select";
import { TextArea } from "../../components/TextArea";
import type { Categoria } from "../../models/Categoria";
import { cnhVencida, type Cliente } from "../../models/Cliente";
import { gerarNumeroContrato, termosPadrao } from "../../models/Contrato";
import { agoraISO, formatarData, formatarMoeda, hojeISO, paraOpcoes } from "../../models/formatadores";
import {
  calcularDiarias,
  calcularValorLocacao,
  locacaoInicial,
  type Locacao,
} from "../../models/Locacao";
import type { Manutencao } from "../../models/Manutencao";
import type { Modelo } from "../../models/Modelo";
import { calcularSituacaoVeiculo, type Veiculo } from "../../models/Veiculo";
import { nivelCombustivelLabel, type NivelCombustivel } from "../../models/Vistoria";
import { categoriaService } from "../../service/categoriaService";
import { clienteService } from "../../service/clienteService";
import { contratoService } from "../../service/contratoService";
import { locacaoService } from "../../service/locacaoService";
import { manutencaoService } from "../../service/manutencaoService";
import { modeloService } from "../../service/modeloService";
import { veiculoService } from "../../service/veiculoService";
import { vistoriaService } from "../../service/vistoriaService";

type ErrosLocacao = Partial<Record<keyof Locacao | "nivelCombustivel", string>>;

export function LocacaoForm() {
  const navigate = useNavigate();

  const [locacao, setLocacao] = useState<Locacao>({ ...locacaoInicial, dataRetirada: agoraISO() });
  const [nivelCombustivel, setNivelCombustivel] = useState<NivelCombustivel | "">("CHEIO");
  const [observacoes, setObservacoes] = useState("");

  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [veiculos, setVeiculos] = useState<Veiculo[]>([]);
  const [modelos, setModelos] = useState<Modelo[]>([]);
  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [locacoes, setLocacoes] = useState<Locacao[]>([]);
  const [manutencoes, setManutencoes] = useState<Manutencao[]>([]);

  const [erros, setErros] = useState<ErrosLocacao>({});
  const [alerta, setAlerta] = useState<AlertaInfo | null>(null);
  const [salvando, setSalvando] = useState(false);

  useEffect(() => {
    Promise.all([
      clienteService.listar(),
      veiculoService.listar(),
      modeloService.listar(),
      categoriaService.listar(),
      locacaoService.listar(),
      manutencaoService.listar(),
    ])
      .then(([cl, ve, mo, ca, lo, ma]) => {
        setClientes(cl);
        setVeiculos(ve);
        setModelos(mo);
        setCategorias(ca);
        setLocacoes(lo);
        setManutencoes(ma);
      })
      .catch(() => setAlerta({ type: "danger", message: "Erro ao carregar os dados. O JSON Server está rodando?" }));
  }, []);

  // RN01 / RF16: só aparecem os veículos disponíveis
  const veiculosDisponiveis = veiculos.filter(
    (v) => calcularSituacaoVeiculo(v.id ?? "", locacoes, manutencoes, hojeISO()) === "DISPONIVEL",
  );

  const veiculoSelecionado = veiculos.find((v) => v.id === locacao.veiculoId);
  const clienteSelecionado = clientes.find((c) => c.id === locacao.clienteId);

  const valorDiaria = (veiculo?: Veiculo): number => {
    const modelo = modelos.find((m) => m.id === veiculo?.modeloId);
    return categorias.find((c) => c.id === modelo?.categoriaId)?.valorLocacao ?? 0;
  };

  const descricaoVeiculo = (veiculo: Veiculo): string => {
    const modelo = modelos.find((m) => m.id === veiculo.modeloId);
    return `${veiculo.placa} - ${modelo?.nome ?? ""} (${formatarMoeda(valorDiaria(veiculo))}/dia)`;
  };

  // RF08: valor previsto = nº de diárias × valor da diária da categoria
  const diarias = calcularDiarias(locacao.dataRetirada, locacao.dataDevolucaoPrevista);
  const valorPrevisto = calcularValorLocacao(diarias, valorDiaria(veiculoSelecionado));

  const handleChange = (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    const novaLocacao: Locacao = { ...locacao, [name]: type === "number" ? Number(value) : value };

    // ao escolher o veículo, a km de retirada começa com a km atual dele
    if (name === "veiculoId") {
      novaLocacao.kmRetirada = veiculos.find((v) => v.id === value)?.kmRodado ?? 0;
    }
    setLocacao(novaLocacao);
  };

  const validar = (): boolean => {
    const novosErros: ErrosLocacao = {};

    if (!locacao.clienteId) novosErros.clienteId = "Selecione o cliente.";
    else if (clienteSelecionado && cnhVencida(clienteSelecionado, hojeISO())) {
      // RN03
      novosErros.clienteId = `CNH vencida em ${formatarData(clienteSelecionado.validadeCnh)}. Locação não permitida.`;
    }

    if (!locacao.veiculoId) novosErros.veiculoId = "Selecione um veículo disponível.";

    if (!locacao.dataRetirada) novosErros.dataRetirada = "Informe a data de retirada.";
    if (!locacao.dataDevolucaoPrevista) novosErros.dataDevolucaoPrevista = "Informe a devolução prevista.";
    else if (diarias === 0) {
      // RN02
      novosErros.dataDevolucaoPrevista = "A devolução prevista deve ser posterior à retirada.";
    }

    if (veiculoSelecionado && locacao.kmRetirada < veiculoSelecionado.kmRodado) {
      novosErros.kmRetirada = `A km não pode ser menor que a atual do veículo (${veiculoSelecionado.kmRodado}).`;
    }
    if (!nivelCombustivel) novosErros.nivelCombustivel = "Informe o nível de combustível.";

    setErros(novosErros);
    return Object.keys(novosErros).length === 0;
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!validar() || !nivelCombustivel) return;

    setSalvando(true);
    try {
      // RN01: confere de novo na API antes de salvar
      if (await locacaoService.possuiLocacaoAberta(locacao.veiculoId)) {
        setAlerta({ type: "warning", message: "Este veículo já possui uma locação em aberto." });
        return;
      }

      // 1) locação
      const criada = await locacaoService.criar({ ...locacao, valorTotal: valorPrevisto, status: "ABERTA" });
      const locacaoId = criada.id ?? "";

      // 2) contrato (RF09)
      await contratoService.criar({
        numero: gerarNumeroContrato(),
        dataEmissao: hojeISO(),
        termos: termosPadrao,
        locacaoId,
      });

      // 3) vistoria de retirada (RF10)
      await vistoriaService.criar({
        tipo: "RETIRADA",
        data: locacao.dataRetirada,
        km: locacao.kmRetirada,
        nivelCombustivel,
        observacoes,
        locacaoId,
      });

      navigate(`/locacoes/${locacaoId}`, { state: { mensagem: "Locação registrada e contrato gerado com sucesso." } });
    } catch {
      setAlerta({ type: "danger", message: "Erro ao registrar a locação." });
    } finally {
      setSalvando(false);
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      {alerta && <Alert type={alerta.type} message={alerta.message} onClose={() => setAlerta(null)} />}

      <Card title="Nova locação">
        <div className="row">
          <div className="col-md-6">
            <Select
              label="Cliente"
              name="clienteId"
              value={locacao.clienteId}
              options={clientes.map((c) => ({
                value: c.id ?? "",
                label: cnhVencida(c, hojeISO()) ? `${c.nome} (CNH vencida)` : c.nome,
              }))}
              onChange={handleChange}
              error={erros.clienteId}
            />
          </div>
          <div className="col-md-6">
            <Select
              label="Veículo disponível"
              name="veiculoId"
              value={locacao.veiculoId}
              options={veiculosDisponiveis.map((v) => ({ value: v.id ?? "", label: descricaoVeiculo(v) }))}
              onChange={handleChange}
              error={erros.veiculoId}
            />
          </div>
          <div className="col-md-6">
            <Input
              label="Data de retirada"
              name="dataRetirada"
              type="datetime-local"
              value={locacao.dataRetirada}
              onChange={handleChange}
              error={erros.dataRetirada}
            />
          </div>
          <div className="col-md-6">
            <Input
              label="Devolução prevista"
              name="dataDevolucaoPrevista"
              type="datetime-local"
              value={locacao.dataDevolucaoPrevista}
              onChange={handleChange}
              error={erros.dataDevolucaoPrevista}
            />
          </div>
        </div>

        <div className="alert alert-info mb-0">
          <strong>Valor previsto:</strong> {formatarMoeda(valorPrevisto)}
          {diarias > 0 && veiculoSelecionado && (
            <span className="ms-2 text-muted">
              ({diarias} diária(s) × {formatarMoeda(valorDiaria(veiculoSelecionado))})
            </span>
          )}
        </div>
      </Card>

      <Card title="Vistoria de retirada">
        <div className="row">
          <div className="col-md-6">
            <Input
              label="Km na retirada"
              name="kmRetirada"
              type="number"
              value={locacao.kmRetirada}
              onChange={handleChange}
              error={erros.kmRetirada}
            />
          </div>
          <div className="col-md-6">
            <Select
              label="Nível de combustível"
              name="nivelCombustivel"
              value={nivelCombustivel}
              options={paraOpcoes(nivelCombustivelLabel)}
              onChange={(e) => setNivelCombustivel(e.target.value as NivelCombustivel | "")}
              error={erros.nivelCombustivel}
            />
          </div>
        </div>
        <TextArea
          label="Observações"
          name="observacoes"
          value={observacoes}
          onChange={(e) => setObservacoes(e.target.value)}
          placeholder="Riscos, avarias, itens do veículo..."
        />
      </Card>

      <div className="d-flex gap-2 mb-4">
        <Button label={salvando ? "Salvando..." : "Registrar locação"} type="submit" variant="success" icon="check-lg" disabled={salvando} />
        <Button label="Cancelar" variant="secondary" onClick={() => navigate("/locacoes")} />
      </div>
    </form>
  );
}
