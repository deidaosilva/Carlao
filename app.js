const PHONE = "555137225848";
const TELE_FEE = 10.00;

let menu = null;
let cart = [];

// Helper money format
function money(v){ return "R$ " + v.toFixed(2).replace('.', ','); }

async function loadMenu(){
  const res = await fetch('/api/menu');
  menu = await res.json();
  renderMenu();
}

function renderMenu(){
  const container = document.getElementById('menu');
  container.innerHTML = '';
  menu.sections.forEach(sec => {
    const secEl = document.createElement('div');
    secEl.className = 'section';
    secEl.innerHTML = `<h3>${sec.title}</h3>`;
    sec.items.forEach(it => {
      const itemEl = document.createElement('div');
      itemEl.className = 'item';
      // build options html
      let optionsHtml = '';
      if(Array.isArray(it.options) && it.options.length){
        optionsHtml = '<div class="options">';
        it.options.forEach(op=>{
          optionsHtml += `<label><input type="checkbox" data-price="${op.price}" data-opid="${op.id}" /> ${op.name} ${op.price ? '(' + money(op.price) + ')' : ''}</label><br/>`;
        });
        optionsHtml += '</div>';
      }
      itemEl.innerHTML = `
        <div style="flex:1">
          <h4>${it.name} <small>${money(it.price)}</small></h4>
          <small>Ingredientes: ${it.ingredients.join(', ')}</small>
          ${optionsHtml}
        </div>
        <div style="display:flex;flex-direction:column;align-items:flex-end;gap:6px">
          <div>
            Qtde: <input class="qty-input" type="number" min="1" value="1" style="width:56px" />
          </div>
          <div>
            <button class="add-btn" data-id="${it.id}">Adicionar</button>
          </div>
        </div>
      `;
      secEl.appendChild(itemEl);
    });
    container.appendChild(secEl);
  });

  // attach events
  document.querySelectorAll('.add-btn').forEach(b=>{
    b.addEventListener('click', (e)=> {
      const itemDiv = b.closest('.item');
      const qty = parseInt(itemDiv.querySelector('.qty-input').value) || 1;
      // collect selected options
      const selected = [];
      itemDiv.querySelectorAll('.options input[type="checkbox"]').forEach(cb=>{
        if(cb.checked){
          selected.push({id: cb.getAttribute('data-opid'), price: parseFloat(cb.getAttribute('data-price'))});
        }
      });
      addToCart(b.dataset.id, qty, selected);
    });
  });
}

function findItemById(id){
  for(const s of menu.sections){
    const it = s.items.find(x=>x.id===id);
    if(it) return it;
  }
  return null;
}

function addToCart(id, qty=1, selectedOptions=[]){
  const base = findItemById(id);
  if(!base) return;
  // create unique cart item key based on selected options
  const optsKey = selectedOptions.map(o=>o.id).sort().join('|');
  const cartKey = id + '::' + optsKey;
  const existing = cart.find(c=>c.key === cartKey);
  // compute unit price including options
  const extra = selectedOptions.reduce((s,o)=> s + (o.price||0), 0);
  const unitPrice = base.price + extra;
  if(existing){
    existing.qty += qty;
  } else {
    cart.push({
      key: cartKey,
      id: id,
      name: base.name,
      qty: qty,
      unitPrice: unitPrice,
      options: selectedOptions,
      ingredients: base.ingredients
    });
  }
  renderCart();
}

function renderCart(){
  const list = document.getElementById('cart-list');
  list.innerHTML = '';
  if(cart.length===0){ list.textContent = 'Carrinho vazio'; updateTotals(); return; }
  cart.forEach((c, idx)=>{
    const el = document.createElement('div');
    el.className = 'line';
    el.innerHTML = `
      <div style="flex:1">
        <div style="display:flex;justify-content:space-between;align-items:center">
          <div><strong>${c.qty}x ${c.name}</strong></div>
          <div>${money(c.unitPrice * c.qty)}</div>
        </div>
        <div style="font-size:13px;color:#666">
          ${c.options && c.options.length ? ('Opções: ' + c.options.map(o=>o.id).join(', ')) : ''}
        </div>
      </div>
      <div style="display:flex;flex-direction:column;gap:6px;margin-left:8px">
        <input type="number" class="cart-qty" data-idx="${idx}" min="1" value="${c.qty}" style="width:56px" />
        <button class="remove-btn" data-idx="${idx}">Remover</button>
      </div>
    `;
    list.appendChild(el);
  });

  // attach cart controls
  document.querySelectorAll('.cart-qty').forEach(inp=>{
    inp.addEventListener('change', (e)=>{
      const i = parseInt(e.target.getAttribute('data-idx'));
      const v = parseInt(e.target.value) || 1;
      cart[i].qty = v;
      renderCart();
    });
  });
  document.querySelectorAll('.remove-btn').forEach(b=>{
    b.addEventListener('click', (e)=>{
      const i = parseInt(b.getAttribute('data-idx'));
      cart.splice(i,1);
      renderCart();
    });
  });

  updateTotals();
}

function updateTotals(){
  const subtotal = cart.reduce((s,i)=> s + i.unitPrice * i.qty, 0);
  const fulfillment = document.querySelector('input[name="fulfillment"]:checked')?.value || 'retirada';
  const taxa = fulfillment === 'tele' ? TELE_FEE : 0;
  const total = subtotal + taxa;
  document.getElementById('subtotal').textContent = money(subtotal);
  document.getElementById('taxaTele').textContent = money(taxa);
  document.getElementById('total').textContent = money(total);
}

function buildMessage(){
  if(cart.length===0) return null;
  const fulfillment = document.querySelector('input[name="fulfillment"]:checked')?.value || 'retirada';
  const obs = document.getElementById('obs').value || '-';
  let lines = [];
  lines.push('Pedido - Lancheria');
  lines.push('---------------------------------');
  cart.forEach(i => {
    lines.push(`${i.qty}x ${i.name} - ${money(i.unitPrice)} c/u => ${money(i.unitPrice * i.qty)}`);
    if(i.options && i.options.length){
      lines.push(`   Opções: ${i.options.map(o=>o.id + (o.price ? ' (' + money(o.price) + ')' : '')).join(', ')}`);
    }
    lines.push(`   Ingredientes: ${i.ingredients.join(', ')}`);
  });
  lines.push('---------------------------------');
  lines.push(`Fulfillment: ${fulfillment}`);
  lines.push(`Observações: ${obs}`);
  lines.push(`Subtotal: ${document.getElementById('subtotal').textContent}`);
  lines.push(`Taxa tele: ${document.getElementById('taxaTele').textContent}`);
  lines.push(`Total: ${document.getElementById('total').textContent}`);
  return lines.join('\n');
}

window.addEventListener('DOMContentLoaded', ()=>{
  document.getElementById('btn-whatsapp').addEventListener('click', ()=>{
    const msg = buildMessage();
    if(!msg){ alert('Carrinho vazio'); return; }
    const url = `https://wa.me/${PHONE}?text=` + encodeURIComponent(msg);
    window.open(url, '_blank');
  });

  document.getElementById('btn-print').addEventListener('click', async ()=>{
    const msg = buildMessage();
    if(!msg){ alert('Carrinho vazio'); return; }
    const res = await fetch('/api/print', {
      method: 'POST',
      headers: {'Content-Type':'application/json'},
      body: JSON.stringify({text: msg})
    });
    const json = await res.json();
    if(json.ok) alert('Pedido enviado para impressão na lancheria.');
    else alert('Erro ao enviar para impressão: ' + (json.error || 'desconhecido'));
  });

  document.querySelectorAll('input[name="fulfillment"]').forEach(i=>{
    i.addEventListener('change', updateTotals);
  });

  loadMenu();
});
