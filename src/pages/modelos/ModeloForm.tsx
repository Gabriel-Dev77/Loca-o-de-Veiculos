import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Alert, type AlertaInfo } from "../../components/Alert";
import { Button } from "../../components/Button";
import { Card } from "../../components/Card";
import { Input } from "../../components/Input";
import { Select } from "../../components/Select";
import type { Categoria } from "../../models/Categoria";
import { formatarMoeda } from "../../models/formatadores";
import type { Marca } from "../../models/Marca";
import { modeloInicial, type Modelo } from "../../models/Modelo";
import { categoriaService } from "../../service/categoriaService";
import { marcaService } from "../../service/marcaService";
import { modeloService } from "../../service/modeloService";

export function ModeloForm() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [modelo, setModelo] = useState<Modelo>(modeloInicial);
  const [marcas, setMarcas] = useState<Marca[]>([]);
  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [erros, setErros] = useState<Partial<Record<keyof Modelo, string>>>({});
  const [alerta, setAlerta] = useState<AlertaInfo | null>(null);

  useEffect(() => {
    Promise.all([marcaService.listar(), categoriaService.listar()])
      .then(([listaMarcas, listaCategorias]) => {
        setMarcas(listaMarcas);
        setCategorias(listaCategorias);
      })
      .catch(() => setAlerta({ type: "danger", message: "Erro ao carregar marcas e categorias." }));

    if (id) {
      modeloService
        .buscarPorId(id)
        .then(setModelo)
        .catch(() => setAlerta({ type: "danger", message: "Modelo não encontrado." }));
    }
  }, [id]);

  const handleChange = (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    setModelo({ ...modelo, [name]: type === "number" ? Number(value) : value });
  };

  const validar = (): boolean => {
    const novosErros: Partial<Record<keyof Modelo, string>> = {};
    if (!modelo.nome.trim()) novosErros.nome = "Informe o nome do modelo.";
    if (modelo.ano < 1900) novosErros.ano = "Informe um ano válido.";
    if (!modelo.marcaId) novosErros.marcaId = "Selecione a marca.";
    if (!modelo.categoriaId) novosErros.categoriaId = "Selecione a categoria.";
    setErros(novosErros);
    return Object.keys(novosErros).length === 0;
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!validar()) return;

    try {
      if (id) await modeloService.atualizar(id, modelo);
      else await modeloService.criar(modelo);
      navigate("/modelos", { state: { mensagem: "Modelo salvo com sucesso." } });
    } catch {
      setAlerta({ type: "danger", message: "Erro ao salvar o modelo." });
    }
  };

  return (
    <Card title={id ? "Editar modelo" : "Novo modelo"}>
      {alerta && <Alert type={alerta.type} message={alerta.message} onClose={() => setAlerta(null)} />}
      <form onSubmit={handleSubmit}>
        <div className="row">
          <div className="col-md-8">
            <Input label="Nome" name="nome" value={modelo.nome} onChange={handleChange} error={erros.nome} />
          </div>
          <div className="col-md-4">
            <Input label="Ano" name="ano" type="number" value={modelo.ano} onChange={handleChange} error={erros.ano} />
          </div>
          <div className="col-md-6">
            <Select
              label="Marca"
              name="marcaId"
              value={modelo.marcaId}
              options={marcas.map((m) => ({ value: m.id ?? "", label: m.nome }))}
              onChange={handleChange}
              error={erros.marcaId}
            />
          </div>
          <div className="col-md-6">
            <Select
              label="Categoria"
              name="categoriaId"
              value={modelo.categoriaId}
              options={categorias.map((c) => ({
                value: c.id ?? "",
                label: `${c.nome} (${formatarMoeda(c.valorLocacao)}/dia)`,
              }))}
              onChange={handleChange}
              error={erros.categoriaId}
            />
          </div>
        </div>
        <div className="d-flex gap-2">
          <Button label="Salvar" type="submit" variant="success" icon="check-lg" />
          <Button label="Cancelar" variant="secondary" onClick={() => navigate("/modelos")} />
        </div>
      </form>
    </Card>
  );
}
