// server.js
const express = require('express');
const path = require('path');
const bodyParser = require('body-parser');
const fetch = require('node-fetch');

const app = express();
app.use(bodyParser.json());
app.use(express.static(path.join(__dirname, 'public')));

app.get('/api/menu', (req, res) => {
  res.sendFile(path.join(__dirname, 'data', 'menu.json'));
});

app.post('/api/print', async (req, res) => {
  const text = req.body.text || '';
  if(!text) return res.json({ok:false, error:'texto vazio'});

  const APIKEY = process.env.PRINTNODE_API_KEY;
  const PRINTER = process.env.PRINTNODE_PRINTER_ID;

  if(!APIKEY || !PRINTER) {
    return res.json({ok:false, error:'PrintNode não configurado no servidor'});
  }

  const payload = {
    printer: PRINTER,
    title: 'Pedido Lancheria',
    content: text,
    contentType: 'raw'
  };

  try {
    const r = await fetch('https://api.printnode.com/printjobs', {
      method: 'POST',
      headers: {
        'Authorization': 'Basic ' + Buffer.from(APIKEY + ':').toString('base64'),
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(payload)
    });
    const j = await r.json();
    if(r.ok) return res.json({ok:true, result:j});
    else return res.json({ok:false, error: j });
  } catch(err){
    return res.json({ok:false, error: err.message});
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, ()=> console.log('Server started on', PORT));
