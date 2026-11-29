import { useEffect, useState, type ChangeEvent, type FormEvent, type ReactNode } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Alert, type AlertaInfo } from "../../components/Alert";
import { Button } from "../../components/Button";
import { Input } from "../../components/Input";
import { Select } from "../../components/Select";
import { TextArea } from "../../components/TextArea";
import type { Categoria } from "../../models/Categoria";
import { cnhVencida, type Cliente } from "../../models/Cliente";
import { gerarNumeroContrato, termosPadrao } from "../../models/Contrato";
import { agoraISO, formatarData, formatarMoeda, hojeISO } from "../../models/formatadores";
import {
  calcularDiarias,
  calcularValorLocacao,
  locacaoInicial,
  type Locacao,
} from "../../models/Locacao";
import type { Manutencao } from "../../models/Manutencao";
import type { Marca } from "../../models/Marca";
import type { Modelo } from "../../models/Modelo";
import { calcularSituacaoVeiculo, type Veiculo } from "../../models/Veiculo";
import { nivelCombustivelLabel, type NivelCombustivel } from "../../models/Vistoria";
import { categoriaService } from "../../service/categoriaService";
import { clienteService } from "../../service/clienteService";
import { contratoService } from "../../service/contratoService";
import { locacaoService } from "../../service/locacaoService";
import { manutencaoService } from "../../service/manutencaoService";
import { marcaService } from "../../service/marcaService";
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
  const [marcas, setMarcas] = useState<Marca[]>([]);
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
      marcaService.listar(),
      categoriaService.listar(),
      locacaoService.listar(),
      manutencaoService.listar(),
    ])
      .then(([cl, ve, mo, mc, ca, lo, ma]) => {
        setClientes(cl);
        setVeiculos(ve);
        setModelos(mo);
        setMarcas(mc);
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
    const marca = marcas.find((m) => m.id === modelo?.marcaId);
    return `${veiculo.placa}  ·  ${marca?.nome ?? ""} ${modelo?.nome ?? ""} (${formatarMoeda(valorDiaria(veiculo))}/dia)`;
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

  const modeloSelecionado = modelos.find((m) => m.id === veiculoSelecionado?.modeloId);
  const marcaSelecionada = marcas.find((m) => m.id === modeloSelecionado?.marcaId);
  const categoriaSelecionada = categorias.find((c) => c.id === modeloSelecionado?.categoriaId);
  const cnhOk = clienteSelecionado !== undefined && !cnhVencida(clienteSelecionado, hojeISO());
  const periodo =
    diarias > 0 ? `${formatarData(locacao.dataRetirada).slice(0, 5)} a ${formatarData(locacao.dataDevolucaoPrevista)}` : "-";

  // espelha as regras de negócio validadas no envio (RN01, RN02, RN03)
  const regras = [
    {
      ok: cnhOk,
      texto: clienteSelecionado
        ? `CNH ${cnhOk ? "válida até" : "vencida em"} ${formatarData(clienteSelecionado.validadeCnh)}`
        : "Cliente com CNH válida",
    },
    { ok: veiculoSelecionado !== undefined, texto: "Veículo sem locação em aberto" },
    { ok: diarias > 0, texto: "Devolução depois da retirada" },
  ];

  return (
    <form onSubmit={handleSubmit} noValidate>
      <div className="d-flex justify-content-between align-items-end flex-wrap gap-3 mb-4">
        <div>
          <nav className="breadcrumb-simples" aria-label="Caminho">
            <Link to="/locacoes">Locações</Link> / <span>Nova locação</span>
          </nav>
          <h1 className="h3 mb-0">Nova locação</h1>
        </div>
        <div className="d-flex gap-2">
          <Button label="Cancelar" variant="light" onClick={() => navigate("/locacoes")} />
          <Button
            label={salvando ? "Salvando..." : "Registrar locação"}
            type="submit"
            variant="success"
            icon="check-lg"
            disabled={salvando}
          />
        </div>
      </div>

      {alerta && <Alert type={alerta.type} message={alerta.message} onClose={() => setAlerta(null)} />}

      <div className="row g-3">
        <div className="col-lg-7 col-xl-8">
          <Etapa numero={1} titulo="Cliente e veículo" subtitulo="Apenas veículos disponíveis aparecem na lista">
            <div className="row">
              <div className="col-md-6">
                <Select
                  label="Cliente"
                  name="clienteId"
                  value={locacao.clienteId}
                  options={clientes.map((c) => ({
                    value: c.id ?? "",
                    label: `${c.nome}  ·  CPF ${c.cpf}${cnhVencida(c, hojeISO()) ? " (CNH vencida)" : ""}`,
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
            </div>
          </Etapa>

          <Etapa numero={2} titulo="Período da locação" subtitulo="A devolução prevista deve ser depois da retirada">
            <div className="row">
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
          </Etapa>

          <Etapa numero={3} titulo="Vistoria de retirada" subtitulo="Registre como o veículo está saindo">
            <div className="row">
              <div className="col-md-4">
                <Input
                  label="Km na retirada"
                  name="kmRetirada"
                  type="number"
                  value={locacao.kmRetirada}
                  onChange={handleChange}
                  error={erros.kmRetirada}
                />
              </div>
              <div className="col-md-8 mb-3">
                <span className="form-label d-block" id="rotulo-combustivel">
                  Nível de combustível
                </span>
                <div className="segmentado" role="radiogroup" aria-labelledby="rotulo-combustivel">
                  {(Object.keys(nivelCombustivelLabel) as NivelCombustivel[]).map((nivel) => (
                    <span key={nivel} className="flex-fill d-flex">
                      <input
                        type="radio"
                        id={`combustivel-${nivel}`}
                        name="nivelCombustivel"
                        value={nivel}
                        checked={nivelCombustivel === nivel}
                        onChange={() => setNivelCombustivel(nivel)}
                      />
                      <label htmlFor={`combustivel-${nivel}`}>{nivelCombustivelLabel[nivel]}</label>
                    </span>
                  ))}
                </div>
                {erros.nivelCombustivel && <div className="text-danger small mt-1">{erros.nivelCombustivel}</div>}
              </div>
            </div>
            <TextArea
              label="Observações"
              name="observacoes"
              value={observacoes}
              onChange={(e) => setObservacoes(e.target.value)}
              placeholder="Riscos, avarias, itens do veículo..."
            />
          </Etapa>
        </div>

        <div className="col-lg-5 col-xl-4">
          <div className="card">
            <div className="card-body">
              <h2 className="card-titulo mb-3">Resumo da locação</h2>

              {veiculoSelecionado ? (
                <div className="bloco-veiculo mb-3">
                  <span className="icone-quadrado">
                    <i className="bi bi-car-front" />
                  </span>
                  <div className="lh-sm">
                    <div className="fw-semibold fs-6">
                      {marcaSelecionada?.nome} {modeloSelecionado?.nome} {modeloSelecionado?.ano}
                    </div>
                    <small>
                      {veiculoSelecionado.placa} · {veiculoSelecionado.cor} · {categoriaSelecionada?.nome}
                    </small>
                  </div>
                </div>
              ) : (
                <p className="text-muted">Selecione um veículo para ver o resumo.</p>
              )}

              <div className="linha-info"><span>Cliente</span><span>{clienteSelecionado?.nome ?? "-"}</span></div>
              <div className="linha-info"><span>Período</span><span>{periodo}</span></div>
              <div className="linha-info"><span>Diárias</span><span>{diarias}</span></div>
              <div className="linha-info">
                <span>Valor da diária</span>
                <span>{formatarMoeda(valorDiaria(veiculoSelecionado))}</span>
              </div>

              <hr />
              <div className="d-flex justify-content-between align-items-center mb-3">
                <span className="fw-semibold">Total previsto</span>
                <span className="fs-4 fw-bold text-primary">{formatarMoeda(valorPrevisto)}</span>
              </div>

              <ul className="caixa-ok list-unstyled small mb-3">
                {regras.map((r) => (
                  <li key={r.texto} className={`py-1 ${r.ok ? "text-success" : "text-muted"}`}>
                    <i className={`bi ${r.ok ? "bi-check-lg" : "bi-dash"} me-2`} />
                    {r.texto}
                  </li>
                ))}
              </ul>

              <p className="small text-muted mb-0">
                <i className="bi bi-file-earmark-text me-2" />O contrato é gerado automaticamente ao registrar.
              </p>
            </div>
          </div>
        </div>
      </div>
    </form>
  );
}

function Etapa({ numero, titulo, subtitulo, children }: { numero: number; titulo: string; subtitulo: string; children: ReactNode }) {
  return (
    <section className="card mb-3">
      <div className="card-body">
        <div className="d-flex gap-3 mb-3">
          <span className="numero-etapa">{numero}</span>
          <div>
            <h2 className="card-titulo">{titulo}</h2>
            <small className="text-muted">{subtitulo}</small>
          </div>
        </div>
        {children}
      </div>
    </section>
  );
}
