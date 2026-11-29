import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { Alert, type AlertaInfo } from "../../components/Alert";
import { Button } from "../../components/Button";
import { Card } from "../../components/Card";
import { Input } from "../../components/Input";
import { Select } from "../../components/Select";
import { TextArea } from "../../components/TextArea";
import { hojeISO } from "../../models/formatadores";
import { manutencaoInicial, type Manutencao } from "../../models/Manutencao";
import type { Veiculo } from "../../models/Veiculo";
import { manutencaoService } from "../../service/manutencaoService";
import { veiculoService } from "../../service/veiculoService";

export function ManutencaoForm() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const [manutencao, setManutencao] = useState<Manutencao>({
    ...manutencaoInicial,
    data: hojeISO(),
    veiculoId: searchParams.get("veiculoId") ?? "",
  });
  const [veiculos, setVeiculos] = useState<Veiculo[]>([]);
  const [erros, setErros] = useState<Partial<Record<keyof Manutencao, string>>>({});
  const [alerta, setAlerta] = useState<AlertaInfo | null>(null);

  useEffect(() => {
    veiculoService
      .listar()
      .then(setVeiculos)
      .catch(() => setAlerta({ type: "danger", message: "Erro ao carregar os veículos." }));

    if (id) {
      manutencaoService
        .buscarPorId(id)
        .then(setManutencao)
        .catch(() => setAlerta({ type: "danger", message: "Manutenção não encontrada." }));
    }
  }, [id]);

  const handleChange = (e: ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value, type } = e.target;
    setManutencao({ ...manutencao, [name]: type === "number" ? Number(value) : value });
  };

  const validar = (): boolean => {
    const novosErros: Partial<Record<keyof Manutencao, string>> = {};
    if (!manutencao.veiculoId) novosErros.veiculoId = "Selecione o veículo.";
    if (!manutencao.data) novosErros.data = "Informe a data.";
    if (!manutencao.descricao.trim()) novosErros.descricao = "Descreva o serviço realizado.";
    if (manutencao.valor < 0) novosErros.valor = "O valor não pode ser negativo.";
    setErros(novosErros);
    return Object.keys(novosErros).length === 0;
  };

  const voltar = () => navigate(`/manutencoes?veiculoId=${manutencao.veiculoId}`);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!validar()) return;

    try {
      if (id) await manutencaoService.atualizar(id, manutencao);
      else await manutencaoService.criar(manutencao);
      navigate(`/manutencoes?veiculoId=${manutencao.veiculoId}`, {
        state: { mensagem: "Manutenção salva com sucesso." },
      });
    } catch {
      setAlerta({ type: "danger", message: "Erro ao salvar a manutenção." });
    }
  };

  return (
    <Card title={id ? "Editar manutenção" : "Nova manutenção"}>
      {alerta && <Alert type={alerta.type} message={alerta.message} onClose={() => setAlerta(null)} />}
      <form onSubmit={handleSubmit}>
        <div className="row">
          <div className="col-md-4">
            <Select
              label="Veículo"
              name="veiculoId"
              value={manutencao.veiculoId}
              options={veiculos.map((v) => ({ value: v.id ?? "", label: v.placa }))}
              onChange={handleChange}
              error={erros.veiculoId}
            />
          </div>
          <div className="col-md-4">
            <Input label="Data" name="data" type="date" value={manutencao.data} onChange={handleChange} error={erros.data} />
          </div>
          <div className="col-md-4">
            <Input
              label="Valor (R$)"
              name="valor"
              type="number"
              step="0.01"
              value={manutencao.valor}
              onChange={handleChange}
              error={erros.valor}
            />
          </div>
        </div>
        <TextArea
          label="Descrição"
          name="descricao"
          value={manutencao.descricao}
          onChange={handleChange}
          error={erros.descricao}
        />
        <div className="d-flex gap-2">
          <Button label="Salvar" type="submit" variant="success" icon="check-lg" />
          <Button label="Cancelar" variant="secondary" onClick={voltar} />
        </div>
      </form>
    </Card>
  );
}
