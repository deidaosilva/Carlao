# Cardápio - Lancheria

Projeto gerado pelo assistente. Estrutura básica para um site de pedidos com:
- Frontend (index.html, styles.css, app.js)
- JSON de menu (data/menu.json)
- Backend Node.js (server.js) com endpoint `/api/menu` e `/api/print` (PrintNode)

Como usar:
1. Instale Node.js (>=14).
2. Na pasta do projeto:
   - `npm install`
   - configure variáveis de ambiente `PRINTNODE_API_KEY` e `PRINTNODE_PRINTER_ID` se for usar impressão automática.
   - `npm start`
3. Acesse `http://localhost:3000`

OBS:
- O endpoint de impressão usa PrintNode como exemplo. Se preferir outra integração (Epson ePOS, ESC/POS), eu posso gerar o código.
- Atualize `data/menu.json` com seus produtos e preços.
