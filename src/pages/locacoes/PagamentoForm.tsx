import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Alert, type AlertaInfo } from "../../components/Alert";
import { Button } from "../../components/Button";
import { Card } from "../../components/Card";
import { Input } from "../../components/Input";
import { Select } from "../../components/Select";
import { agoraISO, formatarMoeda, paraOpcoes } from "../../models/formatadores";
import type { Locacao } from "../../models/Locacao";
import {
  calcularTotalPago,
  formaPagamentoLabel,
  pagamentoInicial,
  statusPagamentoLabel,
  type Pagamento,
} from "../../models/Pagamento";
import { locacaoService } from "../../service/locacaoService";
import { pagamentoService } from "../../service/pagamentoService";

export function PagamentoForm() {
  const { id } = useParams(); // id da locação
  const navigate = useNavigate();

  const [locacao, setLocacao] = useState<Locacao | null>(null);
  const [totalPago, setTotalPago] = useState(0);
  const [pagamento, setPagamento] = useState<Pagamento>({ ...pagamentoInicial, data: agoraISO(), locacaoId: id ?? "" });
  const [erros, setErros] = useState<Partial<Record<keyof Pagamento, string>>>({});
  const [alerta, setAlerta] = useState<AlertaInfo | null>(null);

  useEffect(() => {
    if (!id) return;
    Promise.all([locacaoService.buscarPorId(id), pagamentoService.listar({ locacaoId: id })])
      .then(([l, pagamentos]) => {
        const pago = calcularTotalPago(pagamentos);
        setLocacao(l);
        setTotalPago(pago);
        // sugere o saldo restante como valor do pagamento
        setPagamento((p) => ({ ...p, valor: Math.max(0, l.valorTotal - pago) }));
      })
      .catch(() => setAlerta({ type: "danger", message: "Locação não encontrada." }));
  }, [id]);

  const handleChange = (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    setPagamento({ ...pagamento, [name]: type === "number" ? Number(value) : value });
  };

  const validar = (): boolean => {
    const novosErros: Partial<Record<keyof Pagamento, string>> = {};
    if (!pagamento.data) novosErros.data = "Informe a data.";
    if (pagamento.valor <= 0) novosErros.valor = "O valor deve ser maior que zero.";
    if (!pagamento.forma) novosErros.forma = "Selecione a forma de pagamento.";
    if (!pagamento.status) novosErros.status = "Selecione o status.";
    setErros(novosErros);
    return Object.keys(novosErros).length === 0;
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!validar()) return;

    try {
      await pagamentoService.criar(pagamento);
      navigate(`/locacoes/${id}`, { state: { mensagem: "Pagamento registrado com sucesso." } });
    } catch {
      setAlerta({ type: "danger", message: "Erro ao registrar o pagamento." });
    }
  };

  if (locacao?.status === "CANCELADA") {
    return (
      <Card title="Registrar pagamento">
        <Alert type="warning" message="Não é possível registrar pagamentos em uma locação cancelada." />
        <Button label="Voltar" variant="secondary" onClick={() => navigate(`/locacoes/${id}`)} />
      </Card>
    );
  }

  return (
    <Card title="Registrar pagamento">
      {alerta && <Alert type={alerta.type} message={alerta.message} onClose={() => setAlerta(null)} />}

      {locacao && (
        <p className="text-muted">
          Valor da locação: {formatarMoeda(locacao.valorTotal)} | Já pago: {formatarMoeda(totalPago)} | Saldo:{" "}
          {formatarMoeda(locacao.valorTotal - totalPago)}
        </p>
      )}

      <form onSubmit={handleSubmit}>
        <div className="row">
          <div className="col-md-6">
            <Input label="Data" name="data" type="datetime-local" value={pagamento.data} onChange={handleChange} error={erros.data} />
          </div>
          <div className="col-md-6">
            <Input
              label="Valor (R$)"
              name="valor"
              type="number"
              step="0.01"
              value={pagamento.valor}
              onChange={handleChange}
              error={erros.valor}
            />
          </div>
          <div className="col-md-6">
            <Select
              label="Forma de pagamento"
              name="forma"
              value={pagamento.forma}
              options={paraOpcoes(formaPagamentoLabel)}
              onChange={handleChange}
              error={erros.forma}
            />
          </div>
          <div className="col-md-6">
            <Select
              label="Status"
              name="status"
              value={pagamento.status}
              options={paraOpcoes(statusPagamentoLabel)}
              onChange={handleChange}
              error={erros.status}
            />
          </div>
        </div>
        <div className="d-flex gap-2">
          <Button label="Salvar" type="submit" variant="success" icon="check-lg" />
          <Button label="Cancelar" variant="secondary" onClick={() => navigate(`/locacoes/${id}`)} />
        </div>
      </form>
    </Card>
  );
}