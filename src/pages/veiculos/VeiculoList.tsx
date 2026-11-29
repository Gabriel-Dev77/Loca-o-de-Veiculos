import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Alert, type AlertaInfo } from "../../components/Alert";
import { Button } from "../../components/Button";
import { Modal } from "../../components/Modal";
import { Table } from "../../components/Table";
import type { Categoria } from "../../models/Categoria";
import { formatarMoeda, hojeISO } from "../../models/formatadores";
import type { Locacao } from "../../models/Locacao";
import type { Manutencao } from "../../models/Manutencao";
import type { Marca } from "../../models/Marca";
import type { Modelo } from "../../models/Modelo";
import {
  calcularSituacaoVeiculo,
  situacaoVeiculoLabel,
  type SituacaoVeiculo,
  type Veiculo,
} from "../../models/Veiculo";
import { categoriaService } from "../../service/categoriaService";
import { locacaoService } from "../../service/locacaoService";
import { manutencaoService } from "../../service/manutencaoService";
import { marcaService } from "../../service/marcaService";
import { modeloService } from "../../service/modeloService";
import { veiculoService } from "../../service/veiculoService";

const corSituacao: Record<SituacaoVeiculo, string> = {
  DISPONIVEL: "success",
  LOCADO: "primary",
  MANUTENCAO: "warning",
};

// cor da bolinha ao lado do nome da cor; nomes fora da lista ficam cinza
const corCss: Record<string, string> = {
  prata: "#cbd5e1",
  branco: "#ffffff",
  preto: "#0f172a",
  cinza: "#64748b",
  vermelho: "#dc2626",
  azul: "#2563eb",
  verde: "#16a34a",
  amarelo: "#facc15",
  marrom: "#78350f",
  bege: "#e7d8b9",
  laranja: "#ea580c",
};

type Filtro = SituacaoVeiculo | "TODOS";

export function VeiculoList() {
  const navigate = useNavigate();
  const location = useLocation();
  const mensagem = (location.state as { mensagem?: string } | null)?.mensagem;

  const [veiculos, setVeiculos] = useState<Veiculo[]>([]);
  const [modelos, setModelos] = useState<Modelo[]>([]);
  const [marcas, setMarcas] = useState<Marca[]>([]);
  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [locacoes, setLocacoes] = useState<Locacao[]>([]);
  const [manutencoes, setManutencoes] = useState<Manutencao[]>([]);
  const [alerta, setAlerta] = useState<AlertaInfo | null>(mensagem ? { type: "success", message: mensagem } : null);
  const [paraExcluir, setParaExcluir] = useState<Veiculo | null>(null);
  const [versao, setVersao] = useState(0);
  const [busca, setBusca] = useState("");
  const [filtro, setFiltro] = useState<Filtro>("TODOS");

  useEffect(() => {
    Promise.all([
      veiculoService.listar(),
      modeloService.listar(),
      marcaService.listar(),
      categoriaService.listar(),
      locacaoService.listar(),
      manutencaoService.listar(),
    ])
      .then(([listaVeiculos, listaModelos, listaMarcas, listaCategorias, listaLocacoes, listaManutencoes]) => {
        setVeiculos(listaVeiculos);
        setModelos(listaModelos);
        setMarcas(listaMarcas);
        setCategorias(listaCategorias);
        setLocacoes(listaLocacoes);
        setManutencoes(listaManutencoes);
      })
      .catch(() => setAlerta({ type: "danger", message: "Erro ao carregar os veículos. O JSON Server está rodando?" }));
  }, [versao]);

  const descricaoModelo = (modeloId: string) => {
    const modelo = modelos.find((m) => m.id === modeloId);
    if (!modelo) return "-";
    const marca = marcas.find((m) => m.id === modelo.marcaId);
    return `${marca?.nome ?? ""} ${modelo.nome}`.trim();
  };

  const descricaoCategoria = (modeloId: string) => {
    const modelo = modelos.find((m) => m.id === modeloId);
    const categoria = categorias.find((c) => c.id === modelo?.categoriaId);
    return categoria ? `${categoria.nome} · ${formatarMoeda(categoria.valorLocacao)}/dia` : "";
  };

  // RF16: situação de cada veículo
  const hoje = hojeISO();
  const situacao = (veiculo: Veiculo) => calcularSituacaoVeiculo(veiculo.id ?? "", locacoes, manutencoes, hoje);
  const contar = (f: Filtro) => (f === "TODOS" ? veiculos.length : veiculos.filter((v) => situacao(v) === f).length);

  const termo = busca.trim().toLowerCase();
  const visiveis = veiculos.filter(
    (v) =>
      (filtro === "TODOS" || situacao(v) === filtro) &&
      (!termo || `${v.placa} ${descricaoModelo(v.modeloId)} ${v.cor}`.toLowerCase().includes(termo)),
  );

  const exportar = () => {
    const linhas = [
      ["Placa", "Modelo", "Cor", "Ano", "Km", "Situação"],
      ...visiveis.map((v) => [v.placa, descricaoModelo(v.modeloId), v.cor, v.anoFabricacao, v.kmRodado, situacaoVeiculoLabel[situacao(v)]]),
    ];
    const csv = linhas.map((l) => l.map((c) => `"${String(c).replaceAll('"', '""')}"`).join(";")).join("\n");
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8" }));
    link.download = "veiculos.csv";
    link.click();
    URL.revokeObjectURL(link.href);
  };

  const confirmarExclusao = async () => {
    const veiculo = paraExcluir;
    setParaExcluir(null);
    if (!veiculo?.id) return;

    try {
      // RN06
      if (await veiculoService.possuiDependentes(veiculo.id)) {
        setAlerta({
          type: "warning",
          message: `O veículo ${veiculo.placa} possui manutenções ou locações vinculadas e não pode ser excluído.`,
        });
        return;
      }
      await veiculoService.excluir(veiculo.id);
      setAlerta({ type: "success", message: "Veículo excluído com sucesso." });
      setVersao((v) => v + 1);
    } catch {
      setAlerta({ type: "danger", message: "Erro ao excluir o veículo." });
    }
  };

  return (
    <>
      <div className="d-flex justify-content-between align-items-start mb-4 flex-wrap gap-3">
        <div>
          <h1 className="h3 mb-1">Veículos</h1>
          <p className="text-muted mb-0">Gerencie a frota e acompanhe a situação de cada carro</p>
        </div>
        <div className="d-flex gap-2">
          <Button label="Exportar" variant="light" disabled={visiveis.length === 0} onClick={exportar} />
          <Button label="Novo veículo" icon="plus-lg" onClick={() => navigate("/veiculos/novo")} />
        </div>
      </div>

      {alerta && <Alert type={alerta.type} message={alerta.message} onClose={() => setAlerta(null)} />}

      <div className="d-flex flex-wrap align-items-center gap-3 mb-3">
        <div className="busca flex-grow-1" style={{ maxWidth: 380 }}>
          <i className="bi bi-search" />
          <input
            type="search"
            className="form-control"
            placeholder="Buscar por placa, modelo ou cor..."
            aria-label="Buscar veículos"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
          />
        </div>
        <div className="d-flex flex-wrap gap-2">
          {(["TODOS", "DISPONIVEL", "LOCADO", "MANUTENCAO"] as Filtro[]).map((f) => (
            <button
              key={f}
              type="button"
              className={`filtro${filtro === f ? " ativo" : ""}`}
              aria-pressed={filtro === f}
              onClick={() => setFiltro(f)}
            >
              {f === "TODOS" ? "Todos" : situacaoVeiculoLabel[f]}
              <span className="contador">{contar(f)}</span>
            </button>
          ))}
        </div>
      </div>

      <Table<Veiculo>
        columns={[
          { titulo: "Placa", render: (v) => <span className="placa">{v.placa}</span> },
          {
            titulo: "Modelo",
            render: (v) => (
              <div className="d-flex align-items-center gap-2">
                <span className="icone-quadrado sm icone-azul">
                  <i className="bi bi-car-front" />
                </span>
                <div className="lh-sm">
                  <div className="fw-semibold">{descricaoModelo(v.modeloId)}</div>
                  <small className="text-muted">{descricaoCategoria(v.modeloId)}</small>
                </div>
              </div>
            ),
          },
          {
            titulo: "Cor",
            render: (v) => (
              <>
                <span className="bolinha-cor" style={{ background: corCss[v.cor.trim().toLowerCase()] ?? "#94a3b8" }} />
                {v.cor}
              </>
            ),
          },
          { titulo: "Ano", render: (v) => v.anoFabricacao },
          { titulo: "Km rodado", render: (v) => `${v.kmRodado.toLocaleString("pt-BR")} km` },
          {
            titulo: "Situação",
            render: (v) => {
              const s = situacao(v);
              return <span className={`badge-suave badge-suave-${corSituacao[s]}`}>{situacaoVeiculoLabel[s]}</span>;
            },
          },
        ]}
        data={visiveis}
        emptyMessage={veiculos.length === 0 ? "Nenhum veículo cadastrado." : "Nenhum veículo encontrado com esse filtro."}
        extraActions={(v) => (
          <Button
            label="Manutenções"
            icon="wrench"
            iconOnly
            variant="soft-primary"
            onClick={() => navigate(`/manutencoes?veiculoId=${v.id}`)}
          />
        )}
        onEdit={(v) => navigate(`/veiculos/${v.id}/editar`)}
        onDelete={setParaExcluir}
      />

      <div className="d-flex justify-content-between flex-wrap gap-2 mt-3 small text-muted">
        <span>
          Mostrando {visiveis.length} de {veiculos.length} veículos
        </span>
        <span className="d-flex gap-3">
          <span><i className="bi bi-wrench text-primary me-1" />Manutenções</span>
          <span><i className="bi bi-pencil me-1" />Editar</span>
          <span><i className="bi bi-trash text-danger me-1" />Excluir</span>
        </span>
      </div>

      <Modal
        show={paraExcluir !== null}
        title="Excluir veículo"
        confirmLabel="Excluir"
        onClose={() => setParaExcluir(null)}
        onConfirm={confirmarExclusao}
      >
        Deseja realmente excluir o veículo <strong>{paraExcluir?.placa}</strong>?
      </Modal>
    </>
  );
}
