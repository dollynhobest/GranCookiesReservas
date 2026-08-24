/* ==========================================================
   GRAN COOKIES • RESERVAS

   Compatível com o mesmo cardapio.js do Gran Cookies.
   Não altere CARDAPIO nem precisa criar outro formato de produto.
   ========================================================== */

const RESERVA_NOME = "GRAN COOKIES";
const WHATSAPP_RESERVAS = (typeof WHATSAPP_GRAN_COOKIES !== "undefined")
  ? WHATSAPP_GRAN_COOKIES
  : "5516989999559";

let cart = {};
let mode = "Retirada";
let payment = "Pix";

function money(v){
  return v.toLocaleString("pt-BR",{style:"currency",currency:"BRL"});
}

function availableProducts(){
  return CARDAPIO.filter(p => p.disponivel);
}

function getProduct(id){
  return CARDAPIO.find(p => p.id === id);
}

function render(){
  const box = document.getElementById("products");
  box.innerHTML = "";
  const av = availableProducts();

  document.getElementById("countLabel").textContent =
    av.length + (av.length === 1 ? " sabor" : " sabores");

  if(!av.length){
    box.innerHTML = '<div class="empty">Hoje estamos sem sabores disponíveis.</div>';
    updateCart();
    return;
  }

  av.forEach(p => {
    const q = cart[p.id] || 0;
    const sold = p.estoque <= 0;
    const el = document.createElement("div");
    el.className = "card";

    el.innerHTML = `
      <div class="info">
        <h3>${esc(p.nome)}</h3>
        <div class="desc">${esc(p.descricao)}</div>
        <div class="price">${money(p.preco)}</div>
      </div>
      <div class="row">
        <span></span>
        ${sold
          ? '<span class="badge sold">ESGOTADO</span>'
          : `<span class="qty">
              <button onclick="change('${p.id}',-1)">−</button>
              <b>${q}</b>
              <button onclick="change('${p.id}',1)">+</button>
            </span>`}
      </div>`;

    box.appendChild(el);
  });

  updateCart();
}

function esc(s){
  return String(s || "").replace(/[&<>"']/g,m=>({
    "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;", "'":"&#39;"
  }[m]));
}

function change(id,d){
  const p = getProduct(id);
  if(!p) return;
  const current = cart[id] || 0;
  const next = Math.max(0, Math.min(p.estoque, current + d));
  if(next === 0) delete cart[id];
  else cart[id] = next;
  render();
}

function cartItems(){
  return Object.entries(cart)
    .map(([id,q])=>({p:getProduct(id),q}))
    .filter(x=>x.p);
}

function total(){
  return cartItems().reduce((sum,x)=>sum + x.p.preco * x.q,0);
}

function cookieCount(){
  return Object.values(cart).reduce((sum,n)=>sum+n,0);
}

function deliveryFee(){
  if(mode !== "Reserva") return 0;
  if(typeof PROMOCAO_ENTREGA !== "undefined" && PROMOCAO_ENTREGA.ativa && cookieCount() >= PROMOCAO_ENTREGA.minimoCookies) return 0;
  return 4;
}

function grandTotal(){
  return total() + deliveryFee();
}

function setMode(m){
  mode = m;
  document.getElementById("reservationBtn").classList.toggle("active", m === "Reserva");
  document.getElementById("pickupBtn").classList.toggle("active", m === "Retirada");
  document.getElementById("deliveryFields").style.display = m === "Reserva" ? "block" : "none";
  updateCheckoutTotals();
}

function updateCheckoutTotals(){
  const fee = deliveryFee();
  document.getElementById("sheetTotal").textContent = money(grandTotal());
  const breakdown = document.getElementById("checkoutBreakdown");
  if(breakdown){
    breakdown.innerHTML = `<div>Cookies <span style="float:right">${money(total())}</span></div>` +
      `<div>${mode === "Reserva" ? "Taxa de reserva" : "Retirada"} <span style="float:right">${mode === "Reserva" ? (fee === 0 ? "GRÁTIS" : money(fee)) : "R$ 0,00"}</span></div>` +
      `<strong style="display:block;margin-top:7px">Total <span style="float:right">${money(grandTotal())}</span></strong>`;
  }
  const notice=document.getElementById("freeDeliveryNotice");
  if(notice) notice.style.display = mode === "Reserva" && typeof PROMOCAO_ENTREGA !== "undefined" && PROMOCAO_ENTREGA.ativa && cookieCount() >= PROMOCAO_ENTREGA.minimoCookies ? "block" : "none";
}

function setPayment(p){
  payment = p;
  const ids = {
    "Pix":"pixBtn",
    "Cartão de crédito":"creditBtn",
    "Cartão de débito":"debitBtn",
    "Dinheiro":"cashBtn"
  };

  Object.values(ids).forEach(id=>document.getElementById(id).classList.remove("active"));
  document.getElementById(ids[p]).classList.add("active");
  document.getElementById("changeField").style.display = p === "Dinheiro" ? "block" : "none";

  if(p !== "Dinheiro") document.getElementById("changeFor").value = "";
}

function updateCart(){
  const count = Object.values(cart).reduce((a,b)=>a+b,0);
  document.getElementById("cartCount").textContent = count;
  document.getElementById("cartTotal").textContent = money(total()) + " ›";
}

function openCart(){
  renderCart();
  document.getElementById("cartOverlay").classList.add("open");
}

function renderCart(){
  const box = document.getElementById("cartLines");
  const items = cartItems();

  if(!items.length){
    box.innerHTML = '<div class="empty">Sua reserva está vazia.<br>Escolha os cookies primeiro.</div>';
  }else{
    box.innerHTML = items.map(x=>`
      <div class="lineitem">
        <div class="grow">
          <b>${esc(x.p.nome)}</b>
          <div class="desc">${x.q} unidade${x.q > 1 ? "s" : ""} × ${money(x.p.preco)}</div>
        </div>
        <span class="qty">
          <button onclick="change('${x.p.id}',-1);renderCart()">−</button>
          <b>${x.q}</b>
          <button onclick="change('${x.p.id}',1);renderCart()">+</button>
        </span>
      </div>`).join("");
  }

  updateCheckoutTotals();
}

function sendWhatsApp(){
  if(!cartItems().length){
    alert("Adicione pelo menos um cookie à reserva.");
    return;
  }

  const name = document.getElementById("customerName").value.trim();
  const phone = document.getElementById("customerPhone").value.trim();
  const notes = document.getElementById("notes").value.trim();
  const changeFor = document.getElementById("changeFor").value.trim();
  const address = document.getElementById("address").value.trim();

  if(!name){
    alert("Digite seu nome.");
    return;
  }

  if(mode === "Reserva" && !address){
    alert("Digite o endereço da reserva.");
    return;
  }

  if(payment === "Dinheiro" && !changeFor){
    alert("Informe para quanto você precisa de troco.");
    return;
  }

  let msg = `*RESERVA DE ALUNO*\n*${RESERVA_NOME}*\n\n*ITENS*\n`;
  cartItems().forEach(x=>{
    msg += `${x.q}x ${x.p.nome} - ${money(x.p.preco * x.q)}\n`;
  });

  msg += `\n*SUBTOTAL: ${money(total())}*\n`;
  if(mode === "Reserva") msg += `*TAXA DE RESERVA: ${deliveryFee() === 0 ? "GRÁTIS" : money(deliveryFee())}*\n`;
  msg += `*TOTAL: ${money(grandTotal())}*\n`;
  msg += `\n*RECEBIMENTO*\n${mode}\n`;
  if(mode === "Reserva") msg += `Taxa de reserva: ${deliveryFee() === 0 ? "GRÁTIS" : money(deliveryFee())}\n`;
  msg += `\n*PAGAMENTO*\n${payment}\n`;

  if(payment === "Dinheiro") msg += `Troco para: ${changeFor}\n`;

  if(mode === "Reserva") {
    const address = document.getElementById("address").value.trim();
    const complement = document.getElementById("complement").value.trim();
    msg += `\n*ENDEREÇO*\n${address}\n`;
    if(complement) msg += `Complemento: ${complement}\n`;
  }

  msg += `\n*CLIENTE*\nNome: ${name}\n`;
  if(phone) msg += `WhatsApp: ${phone}\n`;
  if(notes) msg += `Observações: ${notes}\n`;

  msg += `\n------------------------------\nAguardo a confirmação da reserva.\n`;

  const url = "https://wa.me/" + String(WHATSAPP_RESERVAS).replace(/\D/g,"") + "?text=" + encodeURIComponent(msg);
  window.location.href = url;
}

function closeModal(id){
  document.getElementById(id).classList.remove("open");
}

function backdrop(e,id){
  if(e.target.id === id) closeModal(id);
}

setMode("Retirada");
setPayment("Pix");
render();
