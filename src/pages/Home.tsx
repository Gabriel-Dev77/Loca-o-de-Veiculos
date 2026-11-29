import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Alert } from "../components/Alert";
import { Button } from "../components/Button";
import { cnhVencida, type Cliente } from "../models/Cliente";
import { formatarData, formatarMoeda, hojeISO, iniciais } from "../models/formatadores";
import { corStatusLocacao, statusLocacaoLabel, type Locacao } from "../models/Locacao";
import type { Manutencao } from "../models/Manutencao";
import type { Modelo } from "../models/Modelo";
import { usuario } from "../models/Usuario";
import { calcularTotalPago, type Pagamento } from "../models/Pagamento";
import { calcularSituacaoVeiculo, situacaoVeiculoLabel, type SituacaoVeiculo, type Veiculo } from "../models/Veiculo";
import { clienteService } from "../service/clienteService";
import { locacaoService } from "../service/locacaoService";
import { manutencaoService } from "../service/manutencaoService";
import { modeloService } from "../service/modeloService";
import { pagamentoService } from "../service/pagamentoService";
import { veiculoService } from "../service/veiculoService";

interface Dados {
  veiculos: Veiculo[];
  locacoes: Locacao[];
  clientes: Cliente[];
  manutencoes: Manutencao[];
  modelos: Modelo[];
  pagamentos: Pagamento[];
}

const corBarra: Record<SituacaoVeiculo, string> = {
  DISPONIVEL: "bg-success",
  LOCADO: "bg-primary",
  MANUTENCAO: "bg-warning",
};

function saudacao(): string {
  const hora = new Date().getHours();
  if (hora < 12) return "Bom dia";
  if (hora < 18) return "Boa tarde";
  return "Boa noite";
}

function plural(n: number, singular: string, varios: string): string {
  return `${n} ${n === 1 ? singular : varios}`;
}

function Indicador({ icone, cor, titulo, valor, detalhe, detalheClasse = "text-muted" }: {
  icone: string;
  cor: string;
  titulo: string;
  valor: string | number;
  detalhe: string;
  detalheClasse?: string;
}) {
  return (
    <div className="col-12 col-sm-6 col-xl-3">
      <div className="card h-100">
        <div className="card-body">
          <div className="d-flex align-items-center gap-3 mb-3">
            <span className={`icone-quadrado icone-${cor}`}>
              <i className={`bi bi-${icone}`} />
            </span>
            <span className="text-muted small">{titulo}</span>
          </div>
          <div className="fs-3 fw-bold mb-2">{valor}</div>
          <div className={`small ${detalheClasse}`}>{detalhe}</div>
        </div>
      </div>
    </div>
  );
}

export function Home() {
  const navigate = useNavigate();
  const [dados, setDados] = useState<Dados | null>(null);
  const [erro, setErro] = useState(false);

  useEffect(() => {
    Promise.all([
      veiculoService.listar(),
      locacaoService.listar(),
      clienteService.listar(),
      manutencaoService.listar(),
      modeloService.listar(),
      pagamentoService.listar(),
    ])
      .then(([veiculos, locacoes, clientes, manutencoes, modelos, pagamentos]) =>
        setDados({ veiculos, locacoes, clientes, manutencoes, modelos, pagamentos }),
      )
      .catch(() => setErro(true));
  }, []);

  const hoje = hojeISO();
  const dataExtenso = new Date().toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long", year: "numeric" });

  const cabecalho = (
    <div className="d-flex justify-content-between align-items-start flex-wrap gap-3 mb-4">
      <div>
        <h1 className="h3 mb-1">
          {saudacao()}, {usuario.nome.split(" ")[0]}
        </h1>
        <p className="text-muted mb-0">
          {dataExtenso.charAt(0).toUpperCase() + dataExtenso.slice(1)} · visão geral da locadora
        </p>
      </div>
      <div className="d-flex gap-2">
        <Button label="Ver locações" variant="light" onClick={() => navigate("/locacoes")} />
        <Button label="Nova locação" icon="plus-lg" onClick={() => navigate("/locacoes/nova")} />
      </div>
    </div>
  );

  if (!dados) {
    return (
      <>
        {cabecalho}
        {erro ? <Alert type="danger" message="Erro ao carregar os dados. O JSON Server está rodando?" /> : <p>Carregando...</p>}
      </>
    );
  }

  const { veiculos, locacoes, clientes, manutencoes, modelos, pagamentos } = dados;

  const situacoes = veiculos.map((v) => calcularSituacaoVeiculo(v.id ?? "", locacoes, manutencoes, hoje));
  const contar = (s: SituacaoVeiculo) => situacoes.filter((x) => x === s).length;

  const abertas = locacoes.filter((l) => l.status === "ABERTA");
  const devolucoesHoje = abertas.filter((l) => l.dataDevolucaoPrevista.startsWith(hoje));

  const mesAtual = hoje.slice(0, 7);
  const faturamentoMes = calcularTotalPago(pagamentos.filter((p) => p.data.startsWith(mesAtual)));
  const pagamentosMes = pagamentos.filter((p) => p.status === "PAGO" && p.data.startsWith(mesAtual)).length;

  const cnhsVencidas = clientes.filter((c) => cnhVencida(c, hoje)).length;

  const recentes = [...locacoes].sort((a, b) => b.dataRetirada.localeCompare(a.dataRetirada)).slice(0, 5);

  const cliente = (id: string) => clientes.find((c) => c.id === id);
  const veiculo = (id: string) => veiculos.find((v) => v.id === id);
  const descricaoVeiculo = (id: string) => {
    const v = veiculo(id);
    const modelo = modelos.find((m) => m.id === v?.modeloId);
    return v ? `${modelo?.nome ?? ""} · ${v.placa}` : "-";
  };

  return (
    <>
      {cabecalho}

      <div className="row g-3 mb-4">
        <Indicador
          icone="car-front"
          cor="azul"
          titulo="Veículos na frota"
          valor={veiculos.length}
          detalhe={`${plural(contar("DISPONIVEL"), "disponível", "disponíveis")} agora`}
        />
        <Indicador
          icone="key"
          cor="roxo"
          titulo="Locações abertas"
          valor={abertas.length}
          detalhe={`${plural(devolucoesHoje.length, "devolução", "devoluções")} hoje`}
        />
        <Indicador
          icone="cash-stack"
          cor="verde"
          titulo="Faturamento do mês"
          valor={formatarMoeda(faturamentoMes)}
          detalhe={plural(pagamentosMes, "pagamento recebido", "pagamentos recebidos")}
        />
        <Indicador
          icone="people"
          cor="laranja"
          titulo="Clientes ativos"
          valor={clientes.length}
          detalhe={`${cnhsVencidas} com CNH vencida`}
          detalheClasse={cnhsVencidas > 0 ? "text-danger" : "text-muted"}
        />
      </div>

      <div className="row g-3">
        <div className="col-lg-8">
          <div className="card h-100">
            <div className="card-header d-flex justify-content-between align-items-center">
              <h5>Locações recentes</h5>
              <Link to="/locacoes" className="small fw-semibold text-body text-decoration-none">
                Ver todas <i className="bi bi-arrow-right" />
              </Link>
            </div>
            <div className="card-body">
              <div className="table-responsive">
                <table className="table align-middle">
                  <thead>
                    <tr>
                      <th>Cliente</th>
                      <th>Veículo</th>
                      <th>Retirada</th>
                      <th>Valor</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recentes.length === 0 && (
                      <tr>
                        <td colSpan={5} className="text-center text-muted">
                          Nenhuma locação registrada.
                        </td>
                      </tr>
                    )}
                    {recentes.map((l) => {
                      const c = cliente(l.clienteId);
                      return (
                        <tr key={l.id} role="button" onClick={() => navigate(`/locacoes/${l.id}`)}>
                          <td>
                            <div className="d-flex align-items-center gap-2">
                              <span className="avatar">{iniciais(c?.nome ?? "?")}</span>
                              <div className="lh-sm">
                                <div className="fw-semibold">{c?.nome ?? "-"}</div>
                                <small className="text-muted">{c?.email}</small>
                              </div>
                            </div>
                          </td>
                          <td>{descricaoVeiculo(l.veiculoId)}</td>
                          <td>{formatarData(l.dataRetirada)}</td>
                          <td>{formatarMoeda(l.valorTotal)}</td>
                          <td>
                            <span className={`badge-suave badge-suave-${corStatusLocacao[l.status]}`}>
                              {statusLocacaoLabel[l.status]}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>

        <div className="col-lg-4">
          <div className="card h-100">
            <div className="card-header">
              <h5>Situação da frota</h5>
            </div>
            <div className="card-body">
              {(Object.keys(situacaoVeiculoLabel) as SituacaoVeiculo[]).map((s) => {
                const n = contar(s);
                return (
                  <div className="mb-3" key={s}>
                    <div className="d-flex justify-content-between mb-1">
                      <span>{situacaoVeiculoLabel[s]}</span>
                      <span className="text-muted small">{plural(n, "veículo", "veículos")}</span>
                    </div>
                    <div className="progress" role="progressbar" aria-label={situacaoVeiculoLabel[s]} aria-valuenow={n} aria-valuemin={0} aria-valuemax={veiculos.length}>
                      <div className={`progress-bar ${corBarra[s]}`} style={{ width: `${veiculos.length ? (n / veiculos.length) * 100 : 0}%` }} />
                    </div>
                  </div>
                );
              })}

              {devolucoesHoje.map((l) => (
                <div className="caixa-aviso mt-4" key={l.id}>
                  <div className="fw-semibold small">Devolução prevista hoje</div>
                  <div className="small">
                    {descricaoVeiculo(l.veiculoId)} · {cliente(l.clienteId)?.nome} · até {l.dataDevolucaoPrevista.slice(11, 16)}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
