import { useEffect, useState, type ReactNode } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { Alert, type AlertaInfo } from "../../components/Alert";
import { Button } from "../../components/Button";
import type { Categoria } from "../../models/Categoria";
import type { Cliente } from "../../models/Cliente";
import type { Contrato } from "../../models/Contrato";
import { formatarData, formatarDataHora, formatarMoeda, hojeISO, iniciais } from "../../models/formatadores";
import { calcularDiarias, corStatusLocacao, statusLocacaoLabel, type Locacao } from "../../models/Locacao";
import type { Marca } from "../../models/Marca";
import type { Modelo } from "../../models/Modelo";
import { gerarNumeroNotaFiscal, type NotaFiscal } from "../../models/NotaFiscal";
import {
  calcularTotalPago,
  formaPagamentoLabel,
  statusPagamentoLabel,
  type Pagamento,
} from "../../models/Pagamento";
import {
  calcularSituacaoVeiculo,
  situacaoVeiculoLabel,
  type SituacaoVeiculo,
  type Veiculo,
} from "../../models/Veiculo";
import { nivelCombustivelLabel, tipoVistoriaLabel, type Vistoria } from "../../models/Vistoria";
import { categoriaService } from "../../service/categoriaService";
import { clienteService } from "../../service/clienteService";
import { contratoService } from "../../service/contratoService";
import { locacaoService } from "../../service/locacaoService";
import { manutencaoService } from "../../service/manutencaoService";
import { marcaService } from "../../service/marcaService";
import { modeloService } from "../../service/modeloService";
import { notaFiscalService } from "../../service/notaFiscalService";
import { pagamentoService } from "../../service/pagamentoService";
import { veiculoService } from "../../service/veiculoService";
import { vistoriaService } from "../../service/vistoriaService";

/** Tudo o que a tela de detalhes precisa, carregado de uma vez. */
interface DetalheLocacao {
  locacao: Locacao;
  cliente: Cliente;
  veiculo: Veiculo;
  situacaoVeiculo: SituacaoVeiculo;
  modelo: Modelo;
  marca: Marca;
  categoria: Categoria;
  contrato?: Contrato;
  vistorias: Vistoria[];
  pagamentos: Pagamento[];
  notaFiscal?: NotaFiscal;
}

async function carregarDetalhe(id: string): Promise<DetalheLocacao> {
  const locacao = await locacaoService.buscarPorId(id);
  // locações e manutenções vêm sem filtro: o JSON Server não acha ids numéricos como "1" via query string
  const [cliente, veiculo, contratos, vistorias, pagamentos, notas, todasLocacoes, todasManutencoes] =
    await Promise.all([
      clienteService.buscarPorId(locacao.clienteId),
      veiculoService.buscarPorId(locacao.veiculoId),
      contratoService.listar({ locacaoId: id }),
      vistoriaService.listar({ locacaoId: id }),
      pagamentoService.listar({ locacaoId: id }),
      notaFiscalService.listar({ locacaoId: id }),
      locacaoService.listar(),
      manutencaoService.listar(),
    ]);
  const modelo = await modeloService.buscarPorId(veiculo.modeloId);
  const [marca, categoria] = await Promise.all([
    marcaService.buscarPorId(modelo.marcaId),
    categoriaService.buscarPorId(modelo.categoriaId),
  ]);

  return {
    locacao,
    cliente,
    veiculo,
    situacaoVeiculo: calcularSituacaoVeiculo(locacao.veiculoId, todasLocacoes, todasManutencoes, hojeISO()),
    modelo,
    marca,
    categoria,
    contrato: contratos[0],
    vistorias: [...vistorias].sort((a, b) => a.data.localeCompare(b.data)),
    pagamentos: [...pagamentos].sort((a, b) => a.data.localeCompare(b.data)),
    notaFiscal: notas[0],
  };
}

const corSituacao: Record<SituacaoVeiculo, string> = {
  DISPONIVEL: "success",
  LOCADO: "primary",
  MANUTENCAO: "warning",
};

/** Linha "rótulo .... valor" usada dentro dos cards. */
function Info({ rotulo, children }: { rotulo: string; children: ReactNode }) {
  return (
    <div className="linha-info">
      <span>{rotulo}</span>
      <span>{children}</span>
    </div>
  );
}

function Painel({ titulo, extra, children }: { titulo: string; extra?: ReactNode; children: ReactNode }) {
  return (
    <div className="card h-100">
      <div className="card-header d-flex justify-content-between align-items-center gap-2">
        <h5>{titulo}</h5>
        {extra}
      </div>
      <div className="card-body">{children}</div>
    </div>
  );
}

export function LocacaoDetalhe() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const mensagem = (location.state as { mensagem?: string } | null)?.mensagem;

  const [detalhe, setDetalhe] = useState<DetalheLocacao | null>(null);
  const [alerta, setAlerta] = useState<AlertaInfo | null>(mensagem ? { type: "success", message: mensagem } : null);
  const [versao, setVersao] = useState(0);

  useEffect(() => {
    if (!id) return;
    carregarDetalhe(id)
      .then(setDetalhe)
      .catch(() => setAlerta({ type: "danger", message: "Locação não encontrada ou erro ao carregar os dados." }));
  }, [id, versao]);

  if (!detalhe) {
    return alerta ? <Alert type={alerta.type} message={alerta.message} /> : <p>Carregando...</p>;
  }

  const { locacao, cliente, veiculo, situacaoVeiculo, modelo, marca, categoria, contrato, vistorias, pagamentos, notaFiscal } =
    detalhe;
  const totalPago = calcularTotalPago(pagamentos);
  const saldo = locacao.valorTotal - totalPago;
  const dataFim = locacao.dataDevolucaoReal ?? locacao.dataDevolucaoPrevista;
  const quitado = saldo <= 0 && locacao.valorTotal > 0;

  // RN05 + cardinalidade 0..1: só emite se FINALIZADA e se ainda não houver nota
  const podeEmitirNota = locacao.status === "FINALIZADA" && !notaFiscal;

  const emitirNotaFiscal = async () => {
    if (!locacao.id) return;
    if (locacao.status !== "FINALIZADA") {
      setAlerta({ type: "warning", message: "A nota fiscal só pode ser emitida para locações finalizadas." });
      return;
    }
    try {
      await notaFiscalService.criar({
        numero: gerarNumeroNotaFiscal(),
        serie: "1",
        dataEmissao: hojeISO(),
        valor: locacao.valorTotal,
        locacaoId: locacao.id,
      });
      setAlerta({ type: "success", message: "Nota fiscal emitida com sucesso." });
      setVersao((v) => v + 1);
    } catch {
      setAlerta({ type: "danger", message: "Erro ao emitir a nota fiscal." });
    }
  };

  const subtitulo = [
    contrato && `Contrato emitido em ${formatarData(contrato.dataEmissao)}`,
    locacao.dataDevolucaoReal && `devolvido em ${formatarData(locacao.dataDevolucaoReal)}`,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <>
      <div className="d-flex justify-content-between align-items-end mb-4 flex-wrap gap-3">
        <div>
          <nav className="breadcrumb-simples" aria-label="Caminho">
            <Link to="/locacoes">Locações</Link> / <span>Detalhes</span>
          </nav>
          <div className="d-flex align-items-center gap-2 flex-wrap">
            <h1 className="h3 mb-0">Locação {contrato?.numero ?? ""}</h1>
            <span className={`badge-suave badge-suave-${corStatusLocacao[locacao.status]}`}>
              {statusLocacaoLabel[locacao.status]}
            </span>
          </div>
          {subtitulo && <p className="text-muted mb-0 mt-1">{subtitulo}</p>}
        </div>
        <div className="d-flex gap-2 flex-wrap">
          <Button label="Voltar" variant="light" onClick={() => navigate("/locacoes")} />
          {locacao.status === "ABERTA" && (
            <Button
              label="Registrar devolução"
              icon="box-arrow-in-down"
              variant="success"
              onClick={() => navigate(`/locacoes/${locacao.id}/devolucao`)}
            />
          )}
          {locacao.status !== "CANCELADA" && (
            <Button label="Registrar pagamento" icon="plus-lg" onClick={() => navigate(`/locacoes/${locacao.id}/pagamento`)} />
          )}
        </div>
      </div>

      {alerta && <Alert type={alerta.type} message={alerta.message} onClose={() => setAlerta(null)} />}

      <div className="row g-3 mb-3">
        <div className="col-lg-4">
          <Painel
            titulo="Locação"
            extra={
              <span className="icone-quadrado sm icone-roxo">
                <i className="bi bi-calendar3" />
              </span>
            }
          >
            <Info rotulo="Retirada">{formatarDataHora(locacao.dataRetirada)}</Info>
            <Info rotulo="Devolução prevista">{formatarDataHora(locacao.dataDevolucaoPrevista)}</Info>
            <Info rotulo="Devolução real">{formatarDataHora(locacao.dataDevolucaoReal)}</Info>
            <Info rotulo="Km rodados">
              {locacao.kmDevolucao !== undefined
                ? `${locacao.kmRetirada.toLocaleString("pt-BR")} → ${locacao.kmDevolucao.toLocaleString("pt-BR")} (${(
                    locacao.kmDevolucao - locacao.kmRetirada
                  ).toLocaleString("pt-BR")} km)`
                : `${locacao.kmRetirada.toLocaleString("pt-BR")} → -`}
            </Info>
            <Info rotulo="Diárias">{calcularDiarias(locacao.dataRetirada, dataFim)}</Info>
            <Info rotulo="Valor total">
              <span className="fs-6 fw-bold text-primary">{formatarMoeda(locacao.valorTotal)}</span>
            </Info>
          </Painel>
        </div>

        <div className="col-lg-4">
          <Painel titulo="Cliente">
            <div className="d-flex align-items-center gap-3 mb-3">
              <span className="avatar lg">{iniciais(cliente.nome)}</span>
              <div className="lh-sm">
                <div className="fw-semibold fs-6">{cliente.nome}</div>
                <small className="text-muted">{cliente.email}</small>
              </div>
            </div>
            <Info rotulo="CPF">{cliente.cpf}</Info>
            <Info rotulo="CNH">{cliente.cnh}</Info>
            <Info rotulo="Validade da CNH">{formatarData(cliente.validadeCnh)}</Info>
            <Info rotulo="Telefone">{cliente.telefone}</Info>
          </Painel>
        </div>

        <div className="col-lg-4">
          <Painel
            titulo="Veículo"
            extra={
              <span className={`badge-suave badge-suave-${corSituacao[situacaoVeiculo]}`}>
                {situacaoVeiculoLabel[situacaoVeiculo]}
              </span>
            }
          >
            <div className="bloco-veiculo mb-3">
              <span className="icone-quadrado">
                <i className="bi bi-car-front" />
              </span>
              <div className="lh-sm">
                <div className="fw-semibold fs-6">
                  {marca.nome} {modelo.nome} {modelo.ano}
                </div>
                <small>
                  {veiculo.placa} · {veiculo.cor}
                </small>
              </div>
            </div>
            <Info rotulo="Categoria">{categoria.nome}</Info>
            <Info rotulo="Valor da diária">{formatarMoeda(categoria.valorLocacao)}</Info>
            <Info rotulo="Km atual">{veiculo.kmRodado.toLocaleString("pt-BR")} km</Info>
          </Painel>
        </div>
      </div>

      <div className="row g-3 mb-4">
        <div className="col-lg-4">
          <Painel titulo="Vistorias">
            {vistorias.length === 0 && <p className="text-muted mb-0">Nenhuma vistoria registrada.</p>}
            {vistorias.map((v) => (
              <div className="d-flex gap-3 mb-3" key={v.id}>
                <span className={`icone-quadrado sm ${v.tipo === "RETIRADA" ? "icone-azul" : "icone-verde"}`}>
                  <i className={`bi ${v.tipo === "RETIRADA" ? "bi-box-arrow-up-right" : "bi-box-arrow-in-down-left"}`} />
                </span>
                <div className="flex-grow-1 lh-sm">
                  <div className="d-flex justify-content-between gap-2">
                    <span className="fw-semibold">{tipoVistoriaLabel[v.tipo]}</span>
                    <small className="text-muted">{formatarDataHora(v.data)}</small>
                  </div>
                  <div className="small mt-1">
                    {v.km.toLocaleString("pt-BR")} km · Combustível {nivelCombustivelLabel[v.nivelCombustivel]}
                  </div>
                  {v.observacoes && <div className="small text-muted mt-1">{v.observacoes}</div>}
                </div>
              </div>
            ))}
          </Painel>
        </div>

        <div className="col-lg-4">
          <Painel
            titulo="Pagamentos"
            extra={
              locacao.status !== "CANCELADA" && (
                <span className={`badge-suave badge-suave-${quitado ? "success" : "warning"}`}>
                  {quitado ? "Quitado" : "Pendente"}
                </span>
              )
            }
          >
            {pagamentos.length === 0 && <p className="text-muted">Nenhum pagamento registrado.</p>}
            {pagamentos.map((p) => (
              <div className="d-flex justify-content-between align-items-center border-bottom py-2" key={p.id}>
                <div className="lh-sm">
                  <div className="fw-semibold">{formaPagamentoLabel[p.forma]}</div>
                  <small className="text-muted">
                    {formatarDataHora(p.data)} · {statusPagamentoLabel[p.status]}
                  </small>
                </div>
                <span className={`fw-semibold${p.status === "PAGO" ? "" : " text-muted text-decoration-line-through"}`}>
                  {formatarMoeda(p.valor)}
                </span>
              </div>
            ))}
            <div className="caixa-cinza mt-3 small">
              <div className="d-flex justify-content-between mb-1">
                <span className="text-muted">Total pago</span>
                <span className="fw-semibold">{formatarMoeda(totalPago)}</span>
              </div>
              <div className="d-flex justify-content-between">
                <span className="text-muted">Saldo</span>
                <span className={`fw-semibold ${saldo > 0 ? "text-danger" : "text-success"}`}>{formatarMoeda(saldo)}</span>
              </div>
            </div>
          </Painel>
        </div>

        <div className="col-lg-4">
          <Painel titulo="Nota fiscal">
            {notaFiscal ? (
              <>
                <div className="caixa-nota mb-3">
                  <div className="d-flex align-items-center gap-3 mb-3">
                    <span className="icone-quadrado sm icone-verde">
                      <i className="bi bi-receipt" />
                    </span>
                    <div className="lh-sm">
                      <div className="fw-semibold">{notaFiscal.numero}</div>
                      <small className="text-muted">
                        Série {notaFiscal.serie} · {formatarData(notaFiscal.dataEmissao)}
                      </small>
                    </div>
                  </div>
                  <div className="d-flex justify-content-between align-items-center">
                    <span className="text-muted">Valor</span>
                    <span className="fs-6 fw-bold text-primary">{formatarMoeda(notaFiscal.valor)}</span>
                  </div>
                </div>
                <p className="small text-success mb-0">
                  <i className="bi bi-check-lg me-1" />
                  Emitida após a finalização (RN05)
                </p>
              </>
            ) : (
              <>
                <p className="text-muted">
                  {locacao.status === "FINALIZADA"
                    ? "Nenhuma nota fiscal emitida."
                    : "A nota fiscal pode ser emitida depois que a locação for finalizada."}
                </p>
                <Button
                  label="Emitir nota fiscal"
                  icon="receipt"
                  variant="light"
                  disabled={!podeEmitirNota}
                  onClick={emitirNotaFiscal}
                />
              </>
            )}
          </Painel>
        </div>
      </div>

      {contrato && (
        <details className="small text-muted mb-4">
          <summary>Termos do contrato {contrato.numero}</summary>
          <p className="mt-2 mb-0">{contrato.termos}</p>
        </details>
      )}
    </>
  );
}
