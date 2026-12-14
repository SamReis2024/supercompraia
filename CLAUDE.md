# SuperCompra IA - Guia do Projeto

## Visão Geral

SuperCompra IA é um aplicativo mobile-first para auxiliar consumidores em compras de supermercados com reconhecimento de etiquetas via OCR.

## Tecnologias

- **Frontend**: React + TypeScript + Vite
- **Estilização**: Tailwind CSS
- **Persistência**: IndexedDB via Dexie.js
- **OCR**: Tesseract.js (processamento local)
- **Validação**: Zod + React Hook Form
- **Testes**: Vitest + React Testing Library
- **PWA**: vite-plugin-pwa

## Estrutura do Projeto

```
src/
├── App.tsx              # Componente raiz com rotas
├── main.tsx             # Entry point
├── index.css            # Estilos globais
├── routes/              # Páginas principais
│   ├── Home.tsx         # Painel inicial
│   ├── Camera.tsx       # Leitor de etiquetas
│   ├── Products.tsx     # Lista de produtos
│   ├── Cart.tsx         # Carrinho de compras
│   ├── Budget.tsx       # Controle de orçamento
│   ├── History.tsx      # Histórico de compras
│   └── Settings.tsx     # Configurações
├── components/          # Componentes reutilizáveis
│   ├── Layout.tsx       # Layout principal
│   ├── ProductCard.tsx  # Card de produto
│   ├── CartItemCard.tsx # Card de item no carrinho
│   ├── BudgetProgress.tsx # Barra de progresso do orçamento
│   ├── ReceiptCard.tsx  # Card de compra
│   ├── LabelForm.tsx    # Formulário de confirmação de etiqueta
│   ├── PriceInput.tsx   # Input de preço
│   ├── LoadingSpinner.tsx # Spinner de loading
│   └── ProgressBar.tsx  # Barra de progresso genérica
├── services/            # Serviços externos
│   └── ocrService.ts    # Serviço OCR
├── stores/              # Gerenciamento de estado
│   └── database.ts      # Banco de dados IndexedDB
├── utils/               # Funções utilitárias
│   ├── calculations.ts  # Cálculos financeiros
│   ├── validation.ts    # Validações Zod
│   └── helpers.ts       # Helpers gerais
├── hooks/               # Hooks customizados
│   └── index.ts         # Todos os hooks
└── types/               # Tipos TypeScript
    └── index.ts         # Interfaces principais
```

## Regras Financeiras

- Todos os valores monetários são armazenados em **centavos inteiros**
- Nunca fazer cálculos diretamente em componentes visuais
- Use funções separadas para:
  - `calculateCartSubtotal` - Subtotal do carrinho
  - `calculateCartTotal` - Total do carrinho
  - `calculateBudgetBalance` - Saldo do orçamento
  - `calculatePriceVariation` - Variação de preços
  - `formatCurrency` - Formatação de valores

## Comandos Úteis

```bash
npm run dev      # Desenvolvimento
npm run build    # Build para produção
npm run preview  # Preview do build
npm test         # Executar testes
```

## Desenvolvimento Offline

O aplicativo funciona offline graças ao IndexedDB e ao PWA. Todos os dados são armazenados localmente no navegador.