import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Alert, type AlertaInfo } from "../../components/Alert";
import { Button } from "../../components/Button";
import { Card } from "../../components/Card";
import { Input } from "../../components/Input";
import { Select } from "../../components/Select";
import type { Marca } from "../../models/Marca";
import type { Modelo } from "../../models/Modelo";
import { veiculoInicial, type Veiculo } from "../../models/Veiculo";
import { marcaService } from "../../service/marcaService";
import { modeloService } from "../../service/modeloService";
import { veiculoService } from "../../service/veiculoService";

export function VeiculoForm() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [veiculo, setVeiculo] = useState<Veiculo>(veiculoInicial);
  const [modelos, setModelos] = useState<Modelo[]>([]);
  const [marcas, setMarcas] = useState<Marca[]>([]);
  const [erros, setErros] = useState<Partial<Record<keyof Veiculo, string>>>({});
  const [alerta, setAlerta] = useState<AlertaInfo | null>(null);

  useEffect(() => {
    Promise.all([modeloService.listar(), marcaService.listar()])
      .then(([listaModelos, listaMarcas]) => {
        setModelos(listaModelos);
        setMarcas(listaMarcas);
      })
      .catch(() => setAlerta({ type: "danger", message: "Erro ao carregar os modelos." }));

    if (id) {
      veiculoService
        .buscarPorId(id)
        .then(setVeiculo)
        .catch(() => setAlerta({ type: "danger", message: "Veículo não encontrado." }));
    }
  }, [id]);

  const handleChange = (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    setVeiculo({ ...veiculo, [name]: type === "number" ? Number(value) : value });
  };

  const opcoesModelos = modelos.map((m) => {
    const marca = marcas.find((ma) => ma.id === m.marcaId);
    return { value: m.id ?? "", label: `${marca?.nome ?? ""} ${m.nome} (${m.ano})`.trim() };
  });

  const validar = async (): Promise<boolean> => {
    const novosErros: Partial<Record<keyof Veiculo, string>> = {};
    const placa = veiculo.placa.trim().toUpperCase();
    const chassi = veiculo.chassi.trim().toUpperCase();

    if (!placa) novosErros.placa = "Informe a placa.";
    else if (await veiculoService.placaEmUso(placa, id)) novosErros.placa = "Já existe um veículo com esta placa.";

    if (!chassi) novosErros.chassi = "Informe o chassi.";
    else if (await veiculoService.chassiEmUso(chassi, id)) novosErros.chassi = "Já existe um veículo com este chassi.";

    if (!veiculo.modeloId) novosErros.modeloId = "Selecione o modelo.";
    if (!veiculo.cor.trim()) novosErros.cor = "Informe a cor.";
    if (veiculo.anoFabricacao < 1900) novosErros.anoFabricacao = "Informe um ano válido.";
    if (veiculo.kmRodado < 0) novosErros.kmRodado = "A quilometragem não pode ser negativa.";

    setErros(novosErros);
    return Object.keys(novosErros).length === 0;
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    try {
      if (!(await validar())) return;

      const dados: Veiculo = {
        ...veiculo,
        placa: veiculo.placa.trim().toUpperCase(),
        chassi: veiculo.chassi.trim().toUpperCase(),
      };
      if (id) await veiculoService.atualizar(id, dados);
      else await veiculoService.criar(dados);
      navigate("/veiculos", { state: { mensagem: "Veículo salvo com sucesso." } });
    } catch {
      setAlerta({ type: "danger", message: "Erro ao salvar o veículo." });
    }
  };

  return (
    <Card title={id ? "Editar veículo" : "Novo veículo"}>
      {alerta && <Alert type={alerta.type} message={alerta.message} onClose={() => setAlerta(null)} />}
      <form onSubmit={handleSubmit}>
        <div className="row">
          <div className="col-md-6">
            <Select
              label="Modelo"
              name="modeloId"
              value={veiculo.modeloId}
              options={opcoesModelos}
              onChange={handleChange}
              error={erros.modeloId}
            />
          </div>
          <div className="col-md-3">
            <Input label="Placa" name="placa" value={veiculo.placa} onChange={handleChange} error={erros.placa} placeholder="ABC1D23" />
          </div>
          <div className="col-md-3">
            <Input label="Cor" name="cor" value={veiculo.cor} onChange={handleChange} error={erros.cor} />
          </div>
          <div className="col-md-6">
            <Input label="Chassi" name="chassi" value={veiculo.chassi} onChange={handleChange} error={erros.chassi} />
          </div>
          <div className="col-md-3">
            <Input
              label="Ano de fabricação"
              name="anoFabricacao"
              type="number"
              value={veiculo.anoFabricacao}
              onChange={handleChange}
              error={erros.anoFabricacao}
            />
          </div>
          <div className="col-md-3">
            <Input label="Km rodado" name="kmRodado" type="number" value={veiculo.kmRodado} onChange={handleChange} error={erros.kmRodado} />
          </div>
        </div>
        <div className="d-flex gap-2">
          <Button label="Salvar" type="submit" variant="success" icon="check-lg" />
          <Button label="Cancelar" variant="secondary" onClick={() => navigate("/veiculos")} />
        </div>
      </form>
    </Card>
  );
}
