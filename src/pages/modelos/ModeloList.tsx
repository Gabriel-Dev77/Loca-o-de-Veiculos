import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Alert, type AlertaInfo } from "../../components/Alert";
import { Button } from "../../components/Button";
import { Modal } from "../../components/Modal";
import { Table } from "../../components/Table";
import type { Categoria } from "../../models/Categoria";
import type { Marca } from "../../models/Marca";
import type { Modelo } from "../../models/Modelo";
import { categoriaService } from "../../service/categoriaService";
import { marcaService } from "../../service/marcaService";
import { modeloService } from "../../service/modeloService";

export function ModeloList() {
  const navigate = useNavigate();
  const location = useLocation();
  const mensagem = (location.state as { mensagem?: string } | null)?.mensagem;

  const [modelos, setModelos] = useState<Modelo[]>([]);
  const [marcas, setMarcas] = useState<Marca[]>([]);
  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [alerta, setAlerta] = useState<AlertaInfo | null>(mensagem ? { type: "success", message: mensagem } : null);
  const [paraExcluir, setParaExcluir] = useState<Modelo | null>(null);
  const [versao, setVersao] = useState(0);

  useEffect(() => {
    Promise.all([modeloService.listar(), marcaService.listar(), categoriaService.listar()])
      .then(([listaModelos, listaMarcas, listaCategorias]) => {
        setModelos(listaModelos);
        setMarcas(listaMarcas);
        setCategorias(listaCategorias);
      })
      .catch(() => setAlerta({ type: "danger", message: "Erro ao carregar os modelos. O JSON Server está rodando?" }));
  }, [versao]);

  const nomeMarca = (id: string) => marcas.find((m) => m.id === id)?.nome ?? "-";
  const nomeCategoria = (id: string) => categorias.find((c) => c.id === id)?.nome ?? "-";

  const confirmarExclusao = async () => {
    const modelo = paraExcluir;
    setParaExcluir(null);
    if (!modelo?.id) return;

    try {
      // RN06
      if (await modeloService.possuiDependentes(modelo.id)) {
        setAlerta({ type: "warning", message: `O modelo "${modelo.nome}" possui veículos vinculados e não pode ser excluído.` });
        return;
      }
      await modeloService.excluir(modelo.id);
      setAlerta({ type: "success", message: "Modelo excluído com sucesso." });
      setVersao((v) => v + 1);
    } catch {
      setAlerta({ type: "danger", message: "Erro ao excluir o modelo." });
    }
  };

  return (
    <>
      <div className="d-flex justify-content-between align-items-center mb-3 flex-wrap gap-2">
        <h2 className="mb-0">Modelos</h2>
        <Button label="Novo modelo" icon="plus-lg" onClick={() => navigate("/modelos/novo")} />
      </div>

      {alerta && <Alert type={alerta.type} message={alerta.message} onClose={() => setAlerta(null)} />}

      <Table<Modelo>
        columns={[
          { titulo: "Nome", render: (m) => m.nome },
          { titulo: "Ano", render: (m) => m.ano },
          { titulo: "Marca", render: (m) => nomeMarca(m.marcaId) },
          { titulo: "Categoria", render: (m) => nomeCategoria(m.categoriaId) },
        ]}
        data={modelos}
        onEdit={(m) => navigate(`/modelos/${m.id}/editar`)}
        onDelete={setParaExcluir}
      />

      <Modal
        show={paraExcluir !== null}
        title="Excluir modelo"
        confirmLabel="Excluir"
        onClose={() => setParaExcluir(null)}
        onConfirm={confirmarExclusao}
      >
        Deseja realmente excluir o modelo <strong>{paraExcluir?.nome}</strong>?
      </Modal>
    </>
  );
}
