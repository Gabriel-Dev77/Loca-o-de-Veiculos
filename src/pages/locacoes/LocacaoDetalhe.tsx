import { useEffect, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { Alert, type AlertaInfo } from "../../components/Alert";
import { Button } from "../../components/Button";
import { Card } from "../../components/Card";
import { Table } from "../../components/Table";
import type { Categoria } from "../../models/Categoria";
import type { Cliente } from "../../models/Cliente";
import type { Contrato } from "../../models/Contrato";
import { formatarData, formatarDataHora, formatarMoeda, hojeISO } from "../../models/formatadores";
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
import type { Veiculo } from "../../models/Veiculo";
import { nivelCombustivelLabel, tipoVistoriaLabel, type Vistoria } from "../../models/Vistoria";
import { categoriaService } from "../../service/categoriaService";
import { clienteService } from "../../service/clienteService";
import { contratoService } from "../../service/contratoService";
import { locacaoService } from "../../service/locacaoService";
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
  const [cliente, veiculo, contratos, vistorias, pagamentos, notas] = await Promise.all([
    clienteService.buscarPorId(locacao.clienteId),
    veiculoService.buscarPorId(locacao.veiculoId),
    contratoService.listar({ locacaoId: id }),
    vistoriaService.listar({ locacaoId: id }),
    pagamentoService.listar({ locacaoId: id }),
    notaFiscalService.listar({ locacaoId: id }),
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
    modelo,
    marca,
    categoria,
    contrato: contratos[0],
    vistorias,
    pagamentos,
    notaFiscal: notas[0],
  };
}

/** Linha "rótulo: valor" usada dentro dos cards. */
function Info({ rotulo, valor }: { rotulo: string; valor: string | number }) {
  return (
    <p className="mb-1">
      <span className="text-muted">{rotulo}:</span> {valor}
    </p>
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

  const { locacao, cliente, veiculo, modelo, marca, categoria, contrato, vistorias, pagamentos, notaFiscal } = detalhe;
  const totalPago = calcularTotalPago(pagamentos);
  const saldo = locacao.valorTotal - totalPago;
  const dataFim = locacao.dataDevolucaoReal ?? locacao.dataDevolucaoPrevista;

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

  return (
    <>
      <div className="d-flex justify-content-between align-items-center mb-3 flex-wrap gap-2">
        <h2 className="mb-0">
          Locação {contrato?.numero ?? ""}{" "}
          <span className={`badge fs-6 text-bg-${corStatusLocacao[locacao.status]}`}>{statusLocacaoLabel[locacao.status]}</span>
        </h2>
        <div className="d-flex gap-2 flex-wrap">
          {locacao.status === "ABERTA" && (
            <Button
              label="Registrar devolução"
              icon="box-arrow-in-down"
              variant="success"
              onClick={() => navigate(`/locacoes/${locacao.id}/devolucao`)}
            />
          )}
          <Button label="Voltar" variant="secondary" onClick={() => navigate("/locacoes")} />
        </div>
      </div>

      {alerta && <Alert type={alerta.type} message={alerta.message} onClose={() => setAlerta(null)} />}

      <div className="row">
        <div className="col-lg-4">
          <Card title="Locação">
            <Info rotulo="Retirada" valor={formatarDataHora(locacao.dataRetirada)} />
            <Info rotulo="Devolução prevista" valor={formatarDataHora(locacao.dataDevolucaoPrevista)} />
            <Info rotulo="Devolução real" valor={formatarDataHora(locacao.dataDevolucaoReal)} />
            <Info rotulo="Km retirada" valor={locacao.kmRetirada} />
            <Info rotulo="Km devolução" valor={locacao.kmDevolucao ?? "-"} />
            <Info rotulo="Diárias" valor={calcularDiarias(locacao.dataRetirada, dataFim)} />
            <Info rotulo="Valor total" valor={formatarMoeda(locacao.valorTotal)} />
          </Card>
        </div>
        <div className="col-lg-4">
          <Card title="Cliente">
            <Info rotulo="Nome" valor={cliente.nome} />
            <Info rotulo="CPF" valor={cliente.cpf} />
            <Info rotulo="CNH" valor={`${cliente.cnh} (validade ${formatarData(cliente.validadeCnh)})`} />
            <Info rotulo="Telefone" valor={cliente.telefone} />
            <Info rotulo="E-mail" valor={cliente.email} />
          </Card>
        </div>
        <div className="col-lg-4">
          <Card title="Veículo">
            <Info rotulo="Placa" valor={veiculo.placa} />
            <Info rotulo="Modelo" valor={`${marca.nome} ${modelo.nome} (${modelo.ano})`} />
            <Info rotulo="Cor" valor={veiculo.cor} />
            <Info rotulo="Categoria" valor={categoria.nome} />
            <Info rotulo="Diária" valor={formatarMoeda(categoria.valorLocacao)} />
          </Card>
        </div>
      </div>

      <Card title="Contrato">
        {contrato ? (
          <>
            <Info rotulo="Número" valor={contrato.numero} />
            <Info rotulo="Emissão" valor={formatarData(contrato.dataEmissao)} />
            <p className="mb-0 mt-2 small text-muted">{contrato.termos}</p>
          </>
        ) : (
          <p className="text-muted mb-0">Contrato não encontrado.</p>
        )}
      </Card>

      <Card title="Vistorias">
        <Table<Vistoria>
          columns={[
            { titulo: "Tipo", render: (v) => tipoVistoriaLabel[v.tipo] },
            { titulo: "Data", render: (v) => formatarDataHora(v.data) },
            { titulo: "Km", render: (v) => v.km },
            { titulo: "Combustível", render: (v) => nivelCombustivelLabel[v.nivelCombustivel] },
            { titulo: "Observações", render: (v) => v.observacoes || "-" },
          ]}
          data={vistorias}
          emptyMessage="Nenhuma vistoria registrada."
        />
      </Card>

      <Card
        title="Pagamentos"
        actions={
          locacao.status !== "CANCELADA" && (
            <Button
              label="Registrar pagamento"
              icon="cash-coin"
              size="sm"
              onClick={() => navigate(`/locacoes/${locacao.id}/pagamento`)}
            />
          )
        }
      >
        <Table<Pagamento>
          columns={[
            { titulo: "Data", render: (p) => formatarDataHora(p.data) },
            { titulo: "Valor", render: (p) => formatarMoeda(p.valor) },
            { titulo: "Forma", render: (p) => formaPagamentoLabel[p.forma] },
            { titulo: "Status", render: (p) => statusPagamentoLabel[p.status] },
          ]}
          data={pagamentos}
          emptyMessage="Nenhum pagamento registrado."
        />
        <div className="text-end">
          <strong>Total pago:</strong> {formatarMoeda(totalPago)} &nbsp;|&nbsp; <strong>Saldo:</strong>{" "}
          <span className={saldo > 0 ? "text-danger" : "text-success"}>{formatarMoeda(saldo)}</span>
        </div>
      </Card>

      <Card
        title="Nota fiscal"
        actions={
          !notaFiscal && (
            <Button
              label="Emitir nota fiscal"
              icon="receipt"
              size="sm"
              variant="success"
              disabled={!podeEmitirNota}
              onClick={emitirNotaFiscal}
            />
          )
        }
      >
        {notaFiscal ? (
          <>
            <Info rotulo="Número" valor={notaFiscal.numero} />
            <Info rotulo="Série" valor={notaFiscal.serie} />
            <Info rotulo="Emissão" valor={formatarData(notaFiscal.dataEmissao)} />
            <Info rotulo="Valor" valor={formatarMoeda(notaFiscal.valor)} />
          </>
        ) : (
          <p className="text-muted mb-0">
            {locacao.status === "FINALIZADA"
              ? "Nenhuma nota fiscal emitida."
              : "A nota fiscal pode ser emitida depois que a locação for finalizada."}
          </p>
        )}
      </Card>
    </>
  );
}