# Locadora de Veículos

**Aluno:** Gabriel Pereira Oliveira
**Curso:** Tecnologia da Construção de Software I — PUC Goiás

## Descrição

Aplicação web para gerenciar uma locadora de veículos, desenvolvida em **React + TypeScript** com **Bootstrap** e uma API REST simulada pelo **JSON Server**.

Funcionalidades:

- Cadastro de marcas, categorias (com valor da diária), modelos, veículos, manutenções e clientes;
- Registro de locações com cálculo automático do valor (nº de diárias × diária da categoria);
- Geração automática do contrato e da vistoria de retirada;
- Devolução com vistoria, recálculo do valor e atualização da quilometragem do veículo;
- Registro de vários pagamentos por locação e emissão de nota fiscal;
- Listagem de locações com filtro por status e cliente;
- Situação de cada veículo (disponível, locado ou em manutenção);
- Regras de negócio: veículo locado não pode ser locado de novo, CNH vencida bloqueia a locação, km de devolução não pode ser menor que a de retirada, nota fiscal só para locação finalizada e registros com dependentes não podem ser excluídos.

## Tecnologias

React · TypeScript · Vite · React Router · Bootstrap · Bootstrap Icons · Axios · JSON Server

## Estrutura

```
src/
├── components/   # Button, Input, Select, TextArea, Table<T>, Modal, Alert, Navbar, Card
├── models/       # interfaces das entidades, valores iniciais e funções auxiliares
├── pages/        # telas (marcas, categorias, modelos, veiculos, manutencoes, clientes, locacoes)
├── service/      # api.ts (Axios) e um serviço por entidade
├── App.tsx       # rotas
└── main.tsx
```

## Como executar

```bash
npm install
npm run server   # API em http://localhost:3001
npm run dev      # aplicação em http://localhost:5173
```

Os dois comandos precisam ficar rodando ao mesmo tempo (em terminais separados).

## Telas

### Página inicial
![Página inicial](docs/home.png)

### Veículos
![Veículos](docs/veiculos.png)

### Nova locação
![Nova locação](docs/nova-locacao.png)

### Detalhes da locação
![Detalhes da locação](docs/detalhe-locacao.png)