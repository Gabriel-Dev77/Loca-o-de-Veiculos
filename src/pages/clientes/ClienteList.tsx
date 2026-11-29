import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Alert, type AlertaInfo } from "../../components/Alert";
import { Button } from "../../components/Button";
import { Modal } from "../../components/Modal";
import { Table } from "../../components/Table";
import { cnhVencida, type Cliente } from "../../models/Cliente";
import { formatarData, hojeISO } from "../../models/formatadores";
import { clienteService } from "../../service/clienteService";

export function ClienteList() {
  const navigate = useNavigate();
  const location = useLocation();
  const mensagem = (location.state as { mensagem?: string } | null)?.mensagem;

  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [alerta, setAlerta] = useState<AlertaInfo | null>(mensagem ? { type: "success", message: mensagem } : null);
  const [paraExcluir, setParaExcluir] = useState<Cliente | null>(null);
  const [versao, setVersao] = useState(0);

  useEffect(() => {
    clienteService
      .listar()
      .then(setClientes)
      .catch(() => setAlerta({ type: "danger", message: "Erro ao carregar os clientes. O JSON Server está rodando?" }));
  }, [versao]);

  const renderValidade = (cliente: Cliente) =>
    cnhVencida(cliente, hojeISO()) ? (
      <span className="badge text-bg-danger">Vencida em {formatarData(cliente.validadeCnh)}</span>
    ) : (
      formatarData(cliente.validadeCnh)
    );

  const confirmarExclusao = async () => {
    const cliente = paraExcluir;
    setParaExcluir(null);
    if (!cliente?.id) return;

    try {
      // RN06
      if (await clienteService.possuiDependentes(cliente.id)) {
        setAlerta({ type: "warning", message: `O cliente "${cliente.nome}" possui locações e não pode ser excluído.` });
        return;
      }
      await clienteService.excluir(cliente.id);
      setAlerta({ type: "success", message: "Cliente excluído com sucesso." });
      setVersao((v) => v + 1);
    } catch {
      setAlerta({ type: "danger", message: "Erro ao excluir o cliente." });
    }
  };

  return (
    <>
      <div className="d-flex justify-content-between align-items-center mb-3 flex-wrap gap-2">
        <h2 className="mb-0">Clientes</h2>
        <Button label="Novo cliente" icon="plus-lg" onClick={() => navigate("/clientes/novo")} />
      </div>

      {alerta && <Alert type={alerta.type} message={alerta.message} onClose={() => setAlerta(null)} />}

      <Table<Cliente>
        columns={[
          { titulo: "Nome", render: (c) => c.nome },
          { titulo: "CPF", render: (c) => c.cpf },
          { titulo: "CNH", render: (c) => c.cnh },
          { titulo: "Validade CNH", render: renderValidade },
          { titulo: "Telefone", render: (c) => c.telefone },
          { titulo: "E-mail", render: (c) => c.email },
        ]}
        data={clientes}
        onEdit={(c) => navigate(`/clientes/${c.id}/editar`)}
        onDelete={setParaExcluir}
      />

      <Modal
        show={paraExcluir !== null}
        title="Excluir cliente"
        confirmLabel="Excluir"
        onClose={() => setParaExcluir(null)}
        onConfirm={confirmarExclusao}
      >
        Deseja realmente excluir o cliente <strong>{paraExcluir?.nome}</strong>?
      </Modal>
    </>
  );
}
