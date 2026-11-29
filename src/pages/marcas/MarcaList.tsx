import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Alert, type AlertaInfo } from "../../components/Alert";
import { Button } from "../../components/Button";
import { Modal } from "../../components/Modal";
import { Table } from "../../components/Table";
import type { Marca } from "../../models/Marca";
import { marcaService } from "../../service/marcaService";

export function MarcaList() {
  const navigate = useNavigate();
  const location = useLocation();
  const mensagem = (location.state as { mensagem?: string } | null)?.mensagem;

  const [marcas, setMarcas] = useState<Marca[]>([]);
  const [alerta, setAlerta] = useState<AlertaInfo | null>(mensagem ? { type: "success", message: mensagem } : null);
  const [paraExcluir, setParaExcluir] = useState<Marca | null>(null);
  const [versao, setVersao] = useState(0); // muda para recarregar a lista

  useEffect(() => {
    marcaService
      .listar()
      .then(setMarcas)
      .catch(() => setAlerta({ type: "danger", message: "Erro ao carregar as marcas. O JSON Server está rodando?" }));
  }, [versao]);

  const confirmarExclusao = async () => {
    const marca = paraExcluir;
    setParaExcluir(null);
    if (!marca?.id) return;

    try {
      // RN06: não exclui marca com modelos vinculados
      if (await marcaService.possuiDependentes(marca.id)) {
        setAlerta({ type: "warning", message: `A marca "${marca.nome}" possui modelos vinculados e não pode ser excluída.` });
        return;
      }
      await marcaService.excluir(marca.id);
      setAlerta({ type: "success", message: "Marca excluída com sucesso." });
      setVersao((v) => v + 1);
    } catch {
      setAlerta({ type: "danger", message: "Erro ao excluir a marca." });
    }
  };

  return (
    <>
      <div className="d-flex justify-content-between align-items-center mb-3 flex-wrap gap-2">
        <h2 className="mb-0">Marcas</h2>
        <Button label="Nova marca" icon="plus-lg" onClick={() => navigate("/marcas/nova")} />
      </div>

      {alerta && <Alert type={alerta.type} message={alerta.message} onClose={() => setAlerta(null)} />}

      <Table<Marca>
        columns={[
          { titulo: "ID", render: (m) => m.id },
          { titulo: "Nome", render: (m) => m.nome },
        ]}
        data={marcas}
        onEdit={(m) => navigate(`/marcas/${m.id}/editar`)}
        onDelete={setParaExcluir}
      />

      <Modal
        show={paraExcluir !== null}
        title="Excluir marca"
        confirmLabel="Excluir"
        onClose={() => setParaExcluir(null)}
        onConfirm={confirmarExclusao}
      >
        Deseja realmente excluir a marca <strong>{paraExcluir?.nome}</strong>?
      </Modal>
    </>
  );
}
