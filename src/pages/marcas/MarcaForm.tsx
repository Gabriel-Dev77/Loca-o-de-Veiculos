import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Alert, type AlertaInfo } from "../../components/Alert";
import { Button } from "../../components/Button";
import { Card } from "../../components/Card";
import { Input } from "../../components/Input";
import { marcaInicial, type Marca } from "../../models/Marca";
import { marcaService } from "../../service/marcaService";

export function MarcaForm() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [marca, setMarca] = useState<Marca>(marcaInicial);
  const [erros, setErros] = useState<Partial<Record<keyof Marca, string>>>({});
  const [alerta, setAlerta] = useState<AlertaInfo | null>(null);

  useEffect(() => {
    if (!id) return;
    marcaService
      .buscarPorId(id)
      .then(setMarca)
      .catch(() => setAlerta({ type: "danger", message: "Marca não encontrada." }));
  }, [id]);

  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    setMarca({ ...marca, [e.target.name]: e.target.value });
  };

  const validar = (): boolean => {
    const novosErros: Partial<Record<keyof Marca, string>> = {};
    if (!marca.nome.trim()) novosErros.nome = "Informe o nome da marca.";
    setErros(novosErros);
    return Object.keys(novosErros).length === 0;
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!validar()) return;

    try {
      if (id) await marcaService.atualizar(id, marca);
      else await marcaService.criar(marca);
      navigate("/marcas", { state: { mensagem: "Marca salva com sucesso." } });
    } catch {
      setAlerta({ type: "danger", message: "Erro ao salvar a marca." });
    }
  };

  return (
    <Card title={id ? "Editar marca" : "Nova marca"}>
      {alerta && <Alert type={alerta.type} message={alerta.message} onClose={() => setAlerta(null)} />}
      <form onSubmit={handleSubmit}>
        <Input label="Nome" name="nome" value={marca.nome} onChange={handleChange} error={erros.nome} />
        <div className="d-flex gap-2">
          <Button label="Salvar" type="submit" variant="success" icon="check-lg" />
          <Button label="Cancelar" variant="secondary" onClick={() => navigate("/marcas")} />
        </div>
      </form>
    </Card>
  );
}
