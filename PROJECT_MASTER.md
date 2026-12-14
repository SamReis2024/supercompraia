# SUPERCOMPRA IA
## PROJECT MASTER — PLANO OFICIAL DE DESENVOLVIMENTO

Versão: 1.0  
Plataforma: Android, iOS e Web  
IDE principal: Windsurf  
IDE alternativa: Visual Studio Code  
Idioma: Português brasileiro  
Moeda: Real brasileiro (BRL)

---

# 1. VISÃO DO PRODUTO

SuperCompra IA é um aplicativo inteligente para auxiliar consumidores durante compras em supermercados.

O usuário utiliza a câmera do celular para fotografar etiquetas de preços. O sistema utiliza OCR e inteligência artificial para reconhecer e interpretar as informações, permitindo adicionar produtos ao carrinho e calcular automaticamente o total da compra.

O sistema deverá funcionar offline para gerenciamento das listas, produtos e cálculos.

# 2. OBJETIVOS

- Facilitar o controle de compras.
- Reduzir erros na anotação de preços.
- Controlar o orçamento familiar.
- Identificar preços de produtos.
- Registrar histórico de compras.
- Comparar preços ao longo do tempo.
- Oferecer uma experiência simples e intuitiva.

# 3. PERFIL DO USUÁRIO

Consumidores que frequentam supermercados e desejam acompanhar os gastos enquanto realizam suas compras.

A interface deverá ser simples o suficiente para pessoas com pouca experiência em tecnologia.

# 4. TECNOLOGIAS

Frontend:
- React
- TypeScript
- Vite
- Tailwind CSS
- React Router

Persistência:
- IndexedDB
- Dexie.js

Reconhecimento:
- Tesseract.js
- Processamento de imagem no navegador

Inteligência artificial:
- Serviço independente de interpretação de etiquetas.
- Integração futura com API de visão computacional.
- Chaves protegidas no backend.

Validação:
- Zod
- React Hook Form

Testes:
- Vitest
- React Testing Library

PWA:
- vite-plugin-pwa
- Web App Manifest
- Service Worker

# 5. FUNCIONALIDADES

## 5.1 Painel inicial
- Resumo da compra atual.
- Total gasto.
- Orçamento disponível.
- Quantidade de produtos.
- Acesso rápido ao leitor.
- Histórico.

## 5.2 Leitor de etiquetas
- Abertura da câmera traseira.
- Captura manual.
- Pré-visualização.
- Recorte da fotografia.
- Ajustes básicos de imagem.
- Reconhecimento OCR.
- Interpretação por IA.
- Confirmação dos dados.

## 5.3 Produtos
- Cadastro automático após confirmação.
- Cadastro manual.
- Nome e marca.
- Unidade de medida.
- Preço.
- Quantidade.
- Categoria.
- Histórico de preços.

## 5.4 Carrinho
- Adicionar produtos.
- Alterar quantidade.
- Editar preço.
- Remover produtos.
- Exibir subtotais.
- Calcular total automaticamente.

## 5.5 Orçamento
- Definir orçamento.
- Acompanhar gastos.
- Exibir saldo disponível.
- Alertar sobre limite excedido.

## 5.6 Histórico
- Finalizar compra.
- Salvar data e total.
- Consultar compras anteriores.
- Reabrir listas.
- Consultar variação de preços.

## 5.7 Configurações
- Preferências de moeda.
- Gerenciamento de dados.
- Privacidade.
- Exportação de dados.
- Exclusão de dados locais.

# 6. ARQUITETURA

Adotar arquitetura modular e separação de responsabilidades.

Interface:
- Componentes reutilizáveis.
- Páginas independentes.
- Navegação centralizada.

Regras de negócio:
- Serviços independentes.
- Cálculos financeiros isolados.
- Validação centralizada.

Dados:
- Repositórios de acesso ao banco.
- IndexedDB.
- Migrações versionadas.

Inteligência:
- Serviço OCR.
- Serviço de interpretação.
- Validação da resposta.
- Confirmação pelo usuário.

Não acoplar a aplicação a um único fornecedor de IA.

# 7. REGRAS FINANCEIRAS

Todos os valores monetários deverão ser armazenados em centavos inteiros.

Não realizar cálculos financeiros diretamente em componentes visuais.

Criar funções independentes para:
- Calcular subtotal.
- Calcular total.
- Aplicar descontos.
- Calcular saldo do orçamento.
- Calcular variação de preços.

# 8. SEGURANÇA E PRIVACIDADE

- Solicitar autorização para utilizar a câmera.
- Processar imagens localmente sempre que possível.
- Não armazenar fotografias desnecessariamente.
- Não enviar imagens para serviços externos sem necessidade e transparência.
- Nunca colocar chaves secretas no frontend.
- Validar as respostas de IA.
- Proteger os dados locais contra alterações acidentais.
- Permitir exportar e excluir os dados do usuário.

# 9. COMPATIBILIDADE

Desenvolver interface mobile-first.

Testar:
- Android Chrome.
- iPhone Safari.
- Navegadores desktop.

A câmera deverá utilizar recursos compatíveis com os navegadores móveis.

A aplicação deverá solicitar HTTPS em produção para acesso à câmera.

Não presumir que todos os recursos PWA funcionam igualmente em Android e iOS. Documentar as limitações encontradas.

# 10. PADRÃO DE CÓDIGO

- TypeScript rigoroso.
- Componentes pequenos.
- Funções reutilizáveis.
- Nomes claros.
- Tratamento de exceções.
- Sem código duplicado desnecessário.
- Sem dependências não justificadas.
- Sem credenciais no repositório.
- Documentar integrações.

# 11. MÉTODO DE TRABALHO

Trabalhar em fases.

Para cada fase:

1. Ler a documentação.
2. Analisar o código existente.
3. Identificar dependências.
4. Implementar a funcionalidade.
5. Executar testes.
6. Executar compilação.
7. Corrigir problemas.
8. Atualizar documentação.
9. Apresentar relatório.
10. Aguardar autorização para avançar.

Não implementar fases futuras antecipadamente.

Não remover funcionalidades existentes sem autorização.

# 12. CRITÉRIOS DE ACEITAÇÃO

Uma funcionalidade só poderá ser considerada concluída quando:

- Estiver implementada.
- Estiver integrada à aplicação.
- Tiver sido testada.
- Não apresentar erros de compilação.
- Não quebrar funcionalidades anteriores.
- Tiver documentação atualizada.

# 13. RESULTADO FINAL

Entregar um aplicativo SuperCompra IA:

- Funcional.
- Instalável em smartphones.
- Responsivo.
- Com leitor de etiquetas.
- Com OCR.
- Com interpretação inteligente.
- Com carrinho de compras.
- Com cálculos financeiros.
- Com controle de orçamento.
- Com histórico.
- Com funcionamento offline para funcionalidades locais.
- Preparado para expansão futura.