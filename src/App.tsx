import { BrowserRouter, Route, Routes } from "react-router-dom";
import { Sidebar } from "./components/Sidebar";
import { Home } from "./pages/Home";
import { MarcaForm } from "./pages/marcas/MarcaForm";
import { MarcaList } from "./pages/marcas/MarcaList";
import { CategoriaForm } from "./pages/categorias/CategoriaForm";
import { CategoriaList } from "./pages/categorias/CategoriaList";
import { ModeloForm } from "./pages/modelos/ModeloForm";
import { ModeloList } from "./pages/modelos/ModeloList";
import { VeiculoForm } from "./pages/veiculos/VeiculoForm";
import { VeiculoList } from "./pages/veiculos/VeiculoList";
import { ManutencaoForm } from "./pages/manutencoes/ManutencaoForm";
import { ManutencaoList } from "./pages/manutencoes/ManutencaoList";
import { ClienteForm } from "./pages/clientes/ClienteForm";
import { ClienteList } from "./pages/clientes/ClienteList";
import { LocacaoForm } from "./pages/locacoes/LocacaoForm";
import { LocacaoList } from "./pages/locacoes/LocacaoList";
import { LocacaoDetalhe } from "./pages/locacoes/LocacaoDetalhe";
import { DevolucaoForm } from "./pages/locacoes/DevolucaoForm";
import { PagamentoForm } from "./pages/locacoes/PagamentoForm";

function App() {
  return (
    <BrowserRouter>
      <div className="app">
      <Sidebar />
      <main className="app-main">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/marcas" element={<MarcaList />} />
          <Route path="/marcas/nova" element={<MarcaForm />} />
          <Route path="/marcas/:id/editar" element={<MarcaForm />} />
          <Route path="/categorias" element={<CategoriaList />} />
          <Route path="/categorias/nova" element={<CategoriaForm />} />
          <Route path="/categorias/:id/editar" element={<CategoriaForm />} />
          <Route path="/modelos" element={<ModeloList />} />
          <Route path="/modelos/novo" element={<ModeloForm />} />
          <Route path="/modelos/:id/editar" element={<ModeloForm />} />
          <Route path="/veiculos" element={<VeiculoList />} />
          <Route path="/veiculos/novo" element={<VeiculoForm />} />
          <Route path="/veiculos/:id/editar" element={<VeiculoForm />} />
          <Route path="/manutencoes" element={<ManutencaoList />} />
          <Route path="/manutencoes/nova" element={<ManutencaoForm />} />
          <Route path="/manutencoes/:id/editar" element={<ManutencaoForm />} />
          <Route path="/clientes" element={<ClienteList />} />
          <Route path="/clientes/novo" element={<ClienteForm />} />
          <Route path="/clientes/:id/editar" element={<ClienteForm />} />
          <Route path="/locacoes" element={<LocacaoList />} />
          <Route path="/locacoes/nova" element={<LocacaoForm />} />
          <Route path="/locacoes/:id" element={<LocacaoDetalhe />} />
          <Route path="/locacoes/:id/devolucao" element={<DevolucaoForm />} />
          <Route path="/locacoes/:id/pagamento" element={<PagamentoForm />} />
          <Route path="*" element={<Home />} />
        </Routes>
      </main>
      </div>
    </BrowserRouter>
  );
}

export default App;
