import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Alert, type AlertaInfo } from "../../components/Alert";
import { Button } from "../../components/Button";
import { Card } from "../../components/Card";
import { Input } from "../../components/Input";
import { categoriaInicial, type Categoria } from "../../models/Categoria";
import { categoriaService } from "../../service/categoriaService";

export function CategoriaForm() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [categoria, setCategoria] = useState<Categoria>(categoriaInicial);
  const [erros, setErros] = useState<Partial<Record<keyof Categoria, string>>>({});
  const [alerta, setAlerta] = useState<AlertaInfo | null>(null);

  useEffect(() => {
    if (!id) return;
    categoriaService
      .buscarPorId(id)
      .then(setCategoria)
      .catch(() => setAlerta({ type: "danger", message: "Categoria não encontrada." }));
  }, [id]);

  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    const { name, value, type } = e.target;
    setCategoria({ ...categoria, [name]: type === "number" ? Number(value) : value });
  };

  const validar = (): boolean => {
    const novosErros: Partial<Record<keyof Categoria, string>> = {};
    if (!categoria.nome.trim()) novosErros.nome = "Informe o nome da categoria.";
    if (categoria.valorLocacao <= 0) novosErros.valorLocacao = "O valor da diária deve ser maior que zero.";
    setErros(novosErros);
    return Object.keys(novosErros).length === 0;
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!validar()) return;

    try {
      if (id) await categoriaService.atualizar(id, categoria);
      else await categoriaService.criar(categoria);
      navigate("/categorias", { state: { mensagem: "Categoria salva com sucesso." } });
    } catch {
      setAlerta({ type: "danger", message: "Erro ao salvar a categoria." });
    }
  };

  return (
    <Card title={id ? "Editar categoria" : "Nova categoria"}>
      {alerta && <Alert type={alerta.type} message={alerta.message} onClose={() => setAlerta(null)} />}
      <form onSubmit={handleSubmit}>
        <div className="row">
          <div className="col-md-6">
            <Input label="Nome" name="nome" value={categoria.nome} onChange={handleChange} error={erros.nome} />
          </div>
          <div className="col-md-6">
            <Input
              label="Valor da diária (R$)"
              name="valorLocacao"
              type="number"
              step="0.01"
              value={categoria.valorLocacao}
              onChange={handleChange}
              error={erros.valorLocacao}
            />
          </div>
        </div>
        <div className="d-flex gap-2">
          <Button label="Salvar" type="submit" variant="success" icon="check-lg" />
          <Button label="Cancelar" variant="secondary" onClick={() => navigate("/categorias")} />
        </div>
      </form>
    </Card>
  );
}
