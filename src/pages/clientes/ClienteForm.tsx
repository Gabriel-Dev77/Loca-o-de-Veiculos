import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Alert, type AlertaInfo } from "../../components/Alert";
import { Button } from "../../components/Button";
import { Card } from "../../components/Card";
import { Input } from "../../components/Input";
import { clienteInicial, type Cliente } from "../../models/Cliente";
import { clienteService } from "../../service/clienteService";

export function ClienteForm() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [cliente, setCliente] = useState<Cliente>(clienteInicial);
  const [erros, setErros] = useState<Partial<Record<keyof Cliente, string>>>({});
  const [alerta, setAlerta] = useState<AlertaInfo | null>(null);

  useEffect(() => {
    if (!id) return;
    clienteService
      .buscarPorId(id)
      .then(setCliente)
      .catch(() => setAlerta({ type: "danger", message: "Cliente não encontrado." }));
  }, [id]);

  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    setCliente({ ...cliente, [e.target.name]: e.target.value });
  };

  const validar = async (): Promise<boolean> => {
    const novosErros: Partial<Record<keyof Cliente, string>> = {};
    const cpf = cliente.cpf.trim();
    const cnh = cliente.cnh.trim();

    if (!cliente.nome.trim()) novosErros.nome = "Informe o nome.";

    if (!cpf) novosErros.cpf = "Informe o CPF.";
    else if (await clienteService.cpfEmUso(cpf, id)) novosErros.cpf = "Já existe um cliente com este CPF.";

    if (!cnh) novosErros.cnh = "Informe a CNH.";
    else if (await clienteService.cnhEmUso(cnh, id)) novosErros.cnh = "Já existe um cliente com esta CNH.";

    if (!cliente.validadeCnh) novosErros.validadeCnh = "Informe a validade da CNH.";
    if (!cliente.telefone.trim()) novosErros.telefone = "Informe o telefone.";
    if (!cliente.email.includes("@")) novosErros.email = "Informe um e-mail válido.";

    setErros(novosErros);
    return Object.keys(novosErros).length === 0;
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    try {
      if (!(await validar())) return;

      const dados: Cliente = { ...cliente, cpf: cliente.cpf.trim(), cnh: cliente.cnh.trim() };
      if (id) await clienteService.atualizar(id, dados);
      else await clienteService.criar(dados);
      navigate("/clientes", { state: { mensagem: "Cliente salvo com sucesso." } });
    } catch {
      setAlerta({ type: "danger", message: "Erro ao salvar o cliente." });
    }
  };

  return (
    <Card title={id ? "Editar cliente" : "Novo cliente"}>
      {alerta && <Alert type={alerta.type} message={alerta.message} onClose={() => setAlerta(null)} />}
      <form onSubmit={handleSubmit}>
        <div className="row">
          <div className="col-md-6">
            <Input label="Nome" name="nome" value={cliente.nome} onChange={handleChange} error={erros.nome} />
          </div>
          <div className="col-md-6">
            <Input label="CPF" name="cpf" value={cliente.cpf} onChange={handleChange} error={erros.cpf} placeholder="000.000.000-00" />
          </div>
          <div className="col-md-6">
            <Input label="CNH" name="cnh" value={cliente.cnh} onChange={handleChange} error={erros.cnh} />
          </div>
          <div className="col-md-6">
            <Input
              label="Validade da CNH"
              name="validadeCnh"
              type="date"
              value={cliente.validadeCnh}
              onChange={handleChange}
              error={erros.validadeCnh}
            />
          </div>
          <div className="col-md-6">
            <Input label="Telefone" name="telefone" type="tel" value={cliente.telefone} onChange={handleChange} error={erros.telefone} />
          </div>
          <div className="col-md-6">
            <Input label="E-mail" name="email" type="email" value={cliente.email} onChange={handleChange} error={erros.email} />
          </div>
          <div className="col-12">
            <Input label="Endereço" name="endereco" value={cliente.endereco} onChange={handleChange} />
          </div>
        </div>
        <div className="d-flex gap-2">
          <Button label="Salvar" type="submit" variant="success" icon="check-lg" />
          <Button label="Cancelar" variant="secondary" onClick={() => navigate("/clientes")} />
        </div>
      </form>
    </Card>
  );
}
