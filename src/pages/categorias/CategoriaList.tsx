import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Alert, type AlertaInfo } from "../../components/Alert";
import { Button } from "../../components/Button";
import { Modal } from "../../components/Modal";
import { Table } from "../../components/Table";
import type { Categoria } from "../../models/Categoria";
import { formatarMoeda } from "../../models/formatadores";
import { categoriaService } from "../../service/categoriaService";

export function CategoriaList() {
  const navigate = useNavigate();
  const location = useLocation();
  const mensagem = (location.state as { mensagem?: string } | null)?.mensagem;

  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [alerta, setAlerta] = useState<AlertaInfo | null>(mensagem ? { type: "success", message: mensagem } : null);
  const [paraExcluir, setParaExcluir] = useState<Categoria | null>(null);
  const [versao, setVersao] = useState(0);

  useEffect(() => {
    categoriaService
      .listar()
      .then(setCategorias)
      .catch(() => setAlerta({ type: "danger", message: "Erro ao carregar as categorias. O JSON Server está rodando?" }));
  }, [versao]);

  const confirmarExclusao = async () => {
    const categoria = paraExcluir;
    setParaExcluir(null);
    if (!categoria?.id) return;

    try {
      // RN06
      if (await categoriaService.possuiDependentes(categoria.id)) {
        setAlerta({ type: "warning", message: `A categoria "${categoria.nome}" possui modelos vinculados e não pode ser excluída.` });
        return;
      }
      await categoriaService.excluir(categoria.id);
      setAlerta({ type: "success", message: "Categoria excluída com sucesso." });
      setVersao((v) => v + 1);
    } catch {
      setAlerta({ type: "danger", message: "Erro ao excluir a categoria." });
    }
  };

  return (
    <>
      <div className="d-flex justify-content-between align-items-center mb-3 flex-wrap gap-2">
        <h2 className="mb-0">Categorias</h2>
        <Button label="Nova categoria" icon="plus-lg" onClick={() => navigate("/categorias/nova")} />
      </div>

      {alerta && <Alert type={alerta.type} message={alerta.message} onClose={() => setAlerta(null)} />}

      <Table<Categoria>
        columns={[
          { titulo: "ID", render: (c) => c.id },
          { titulo: "Nome", render: (c) => c.nome },
          { titulo: "Valor da diária", render: (c) => formatarMoeda(c.valorLocacao) },
        ]}
        data={categorias}
        onEdit={(c) => navigate(`/categorias/${c.id}/editar`)}
        onDelete={setParaExcluir}
      />

      <Modal
        show={paraExcluir !== null}
        title="Excluir categoria"
        confirmLabel="Excluir"
        onClose={() => setParaExcluir(null)}
        onConfirm={confirmarExclusao}
      >
        Deseja realmente excluir a categoria <strong>{paraExcluir?.nome}</strong>?
      </Modal>
    </>
  );
}
