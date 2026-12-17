/* ====== CONFIG ====== */
let API_URL = "https://TU-SERVICIO-EJEMPLO/api/precios";  // <-- tu endpoint real (JSON o CSV)
const WA_NUMBER = "5491164170916";                        // Número oficial de Corbalac en formato E.164 SIN '+'
const STORE_NAME = "Corbalac";
const CASH_DISCOUNT = 0.10; // 10% de descuento en efectivo
const FIELD_MAP = { name: null, price: null, category: null, unit: null, image: null };
const qs = new URLSearchParams(location.search);
if (qs.get("api")) API_URL = qs.get("api");

/* ====== WHATSAPP ====== */
function waContactLink(customText) {
  const today = new Date().toLocaleDateString('es-AR');
  const text = customText || `*NUEVO PEDIDO* - ${today}

Hola ${STORE_NAME}, por favor necesito realizar el siguiente pedido:

*Producto* | *Cantidad* | *Observaciones*
--------------------------------
Ej: Jamón Cocido | 1 kg | Sin sal
Ej: Queso Tybo | 2 kg | 

*Datos de entrega:*
- Nombre: 
- Dirección: 
- Teléfono: 
- Horario de entrega: 

*Forma de pago:*
- Efectivo
- Transferencia
- Otro (especificar): 

¡Muchas gracias!`;
  return `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(text)}`;
}

/* ====== Glide Carousel ====== */
function initGlideCarousel() {
  try {
    if (typeof Glide === 'undefined') return; // glide library not loaded
    if (!document.querySelector('.glide')) return;
    const glide = new Glide('.glide', {
      type: 'carousel',
      perView: 1,
      focusAt: 'center',
      gap: 24,
      autoplay: 4000,
      hoverpause: true,
      breakpoints: {
        1024: { perView: 1 },
        768: { perView: 1 }
      }
    });
    glide.mount();
  } catch (e) {
    console.warn('Glide init skipped:', e);
  }
}

/* ====== Watermark and Floating Top Icon (optional) ====== */
function initWatermarkAndScrollIcon() {
  const floatingIcon = document.getElementById('floatingIcon');
  let hasScrolled = false;

  function onScroll() {
    // Handle floating icon visibility if present
    if (floatingIcon) {
      if (!hasScrolled) {
        hasScrolled = true;
        floatingIcon.classList.remove('opacity-0');
        floatingIcon.classList.add('opacity-100');
      }
      if (window.scrollY > 300) {
        floatingIcon.classList.remove('opacity-0');
        floatingIcon.classList.add('opacity-100');
      } else {
        floatingIcon.classList.add('opacity-0');
        floatingIcon.classList.remove('opacity-100');
      }
    }
    // Watermark toggle independent of icon existence
    if (window.scrollY > 300) {
      document.body.classList.add('watermark-visible');
    } else {
      document.body.classList.remove('watermark-visible');
    }
  }

  window.addEventListener('scroll', onScroll);

  if (floatingIcon) {
    floatingIcon.addEventListener('click', function (e) {
      e.preventDefault();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }
}

/* ====== CATÁLOGO ====== */
const $search = document.getElementById('search');
const $grid = document.getElementById('grid');
const $updated = document.getElementById('updatedAt');
const $sandwichGrid = document.getElementById('sandwich-grid');

function fmtMoney(n) {
  try {
    return new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS' }).format(n);
  } catch { return `$${n}`; }
}

function normalize(items) {
  return items.map(item => {
    const obj = {};
    for (const [key, value] of Object.entries(FIELD_MAP)) {
      const k = value || key;
      obj[key] = item[k] || '';
    }
    return obj;
  });
}

async function fetchProducts() {
  try {
    const resHead = await fetch(API_URL, { method: 'HEAD' }).catch(() => null);
    const lastModified = resHead?.headers?.get('last-modified');

    const dataRes = await fetch(API_URL);
    if (!dataRes.ok) throw new Error('Error al cargar los productos');

    let data = await dataRes.json();
    if (data.data) data = data.data;

    const target = document.getElementById('updatedAt');
    if (target) {
      if (lastModified) {
        const lastUpdate = new Date(lastModified);
        target.textContent = lastUpdate.toLocaleString('es-AR', {
          day: '2-digit', month: '2-digit', year: 'numeric',
          hour: '2-digit', minute: '2-digit'
        });
      } else {
        target.textContent = new Date().toLocaleString('es-AR', {
          day: '2-digit', month: '2-digit', year: 'numeric',
          hour: '2-digit', minute: '2-digit'
        });
      }
    }

    if (Array.isArray(data) && data.length > 0 && typeof data[0] === 'object') {
      return normalize(data);
    }
    return [];
  } catch (err) {
    console.error('Error:', err);
    return [];
  }
}

function render(products, query = '') {
  if (!$grid) return; // si no existe grilla en esta página, salir

  if (!products || products.length === 0) {
    $grid.innerHTML = '<div class="col-span-full text-center py-8 text-gray-500">No se encontraron productos</div>';
    return;
  }

  const q = query.toLowerCase().trim();
  const filtered = q === ''
    ? products
    : products.filter(p =>
      p.name.toLowerCase().includes(q) ||
      (p.category && p.category.toLowerCase().includes(q))
    );

  if (filtered.length === 0) {
    $grid.innerHTML = `<div class="col-span-full text-center py-8 text-gray-500">No hay resultados para "${q}"</div>`;
    return;
  }

  $grid.innerHTML = filtered.map(p => `
    <div class="product-card bg-white rounded-xl overflow-hidden shadow-md transition-all duration-300">
      <div class="h-48 bg-gray-100 overflow-hidden">
        ${p.image ? `<img src="${p.image}" alt="${p.name}" class="w-full h-full object-cover">` :
      `<div class="w-full h-full flex items-center justify-center text-gray-400">
            <i class="fas fa-image text-4xl"></i>
          </div>`}
      </div>
      <div class="p-4">
        <h4 class="font-semibold text-lg mb-1">${p.name}</h4>
        ${p.category ? `<p class="text-sm text-gray-500 mb-2">${p.category}</p>` : ''}
        <div class="flex justify-between items-center mt-3">
          <span class="text-brand-dark font-bold">${fmtMoney(p.price)}</span>
          <span class="text-sm text-gray-500">${p.unit || 'unidad'}</span>
        </div>
      </div>
    </div>
  `).join('');
}

// Render dinámico de sándwiches a partir de window.SANDWICHES
function renderSandwiches(items) {
  if (!$sandwichGrid || !Array.isArray(items)) return;
  $sandwichGrid.innerHTML = items.map(item => {
    const icon = item.icon || 'fas fa-hamburger';
    const badge = item.badge || '';
    const price = typeof item.price === 'number' ? fmtMoney(item.price) : item.price;
    const hasNumericPrice = typeof item.price === 'number' && !isNaN(item.price);
    const cashPrice = hasNumericPrice ? fmtMoney(item.price * (1 - CASH_DISCOUNT)) : null;

    const imageHtml = item.image
      ? `<img src="${item.image}" alt="${item.name}" class="w-full h-full object-cover transition-transform duration-500 hover:scale-110">`
      : `<div class="w-full h-full flex items-center justify-center"><i class="${icon} text-6xl text-amber-400"></i></div>`;

    return `
      <div class="sandwich-item bg-white rounded-xl overflow-hidden shadow-md hover:shadow-xl transition-all duration-300 border border-gray-100 group" data-category="${item.category}">
        <div class="h-56 bg-gray-100 overflow-hidden relative">
          ${imageHtml}
          ${badge ? `<span class="absolute top-4 right-4 bg-amber-500 text-white text-xs font-bold px-3 py-1 rounded-full shadow-md z-10">${badge}</span>` : ''}
        </div>
        <div class="p-6">
          <div class="mb-3">
            <h3 class="text-xl font-bold text-gray-900 group-hover:text-amber-600 transition-colors">${item.name}</h3>
          </div>
          <p class="text-gray-600 text-sm mb-4 line-clamp-2">${item.description || ''}</p>
          <div class="flex flex-col gap-1">
            <div class="flex items-baseline justify-between">
              <span class="text-2xl font-bold text-brand-dark">${price}</span>
              <span class="text-xs text-gray-500">/unidad</span>
            </div>
            ${cashPrice ? `<div class="text-sm text-green-600 font-medium flex items-center gap-1"><i class="fas fa-money-bill-wave"></i> ${cashPrice} efectivo</div>` : ''}
          </div>
          
          <div class="mt-5 pt-4 border-t border-gray-100 flex gap-2">
            ${hasNumericPrice ? `
             <button type="button" data-add-to-cart="${item.name}" class="add-btn flex-1 bg-brand-dark hover:bg-gray-800 text-white text-sm font-bold py-2 px-4 rounded-lg text-center transition-colors">
                <i class="fas fa-plus mr-1"></i> Agregar al pedido
             </button>
             <div class="card-qty">
               <button type="button" data-add-to-cart="${item.name}" data-op="dec" aria-label="Quitar uno"><i class="fas fa-minus"></i></button>
               <span data-card-qty="${item.name}" aria-live="polite">0</span>
               <button type="button" data-add-to-cart="${item.name}" aria-label="Agregar uno"><i class="fas fa-plus"></i></button>
             </div>` : `
             <a href="https://wa.me/${WA_NUMBER}?text=Hola!%20Quiero%20pedir%20un%20${encodeURIComponent(item.name)}"
                target="_blank"
                class="flex-1 bg-brand-dark hover:bg-gray-800 text-white text-sm font-bold py-2 px-4 rounded-lg text-center transition-colors">
                Pedir
             </a>`}
          </div>
        </div>
      </div>
    `;
  }).join('');
}

/* ====== PDF GENERATION ====== */
async function generatePDF(products) {
  try {
    const { jsPDF } = await import('https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js');
    const doc = new jsPDF();

    doc.setFontSize(20);
    doc.setTextColor(44, 44, 44);
    doc.text(`Lista de Precios - ${STORE_NAME}`, 105, 15, { align: 'center' });

    doc.setFontSize(10);
    doc.setTextColor(100, 100, 100);
    doc.text(`Generado el: ${new Date().toLocaleString('es-AR')}`, 105, 22, { align: 'center' });

    let y = 35;
    const grouped = {};
    products.forEach(p => {
      const cat = p.category || 'Sin categoría';
      (grouped[cat] ||= []).push(p);
    });

    for (const [category, items] of Object.entries(grouped)) {
      if (y > 250) { doc.addPage(); y = 20; }

      doc.setFontSize(14);
      doc.setTextColor(44, 44, 44);
      doc.setFont('helvetica', 'bold');
      doc.text(category, 14, y); y += 8;

      doc.setDrawColor(246, 224, 141);
      doc.setLineWidth(0.5);
      doc.line(14, y, 196, y); y += 5;

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(10);

      items.forEach(item => {
        if (y > 270) { doc.addPage(); y = 20; }

        doc.setTextColor(0, 0, 0);
        doc.text(item.name, 20, y);

        const price = fmtMoney(item.price);
        const priceWidth = doc.getStringUnitWidth(price) * doc.getFontSize() / doc.internal.scaleFactor;
        doc.text(price, 196 - priceWidth, y);

        doc.setTextColor(100, 100, 100);
        doc.text(`/${item.unit || 'unidad'}`, 196 - priceWidth - 25, y);
        y += 7;
      });

      y += 5;
    }

    doc.setFontSize(8);
    doc.setTextColor(100, 100, 100);
    doc.text('© ' + new Date().getFullYear() + ' ' + STORE_NAME + ' - Todos los derechos reservados', 105, 287, { align: 'center' });

    doc.save(`Lista-de-Precios-${STORE_NAME}-${new Date().toISOString().split('T')[0]}.pdf`);
  } catch (error) {
    console.error('Error al generar el PDF:', error);
    alert('Error al generar el PDF. Por favor, intente nuevamente.');
  }
}

// Compartir por WhatsApp (catálogo)
function shareOnWhatsApp(event) {
  event.preventDefault();
  const pdfUrl = window.location.origin + '/assets/pdfs/lista-precios-corbalac.pdf';
  const msg = `Hola, te comparto la lista de precios de Corbalac:\n${pdfUrl}`;
  window.open(waContactLink(msg), '_blank');
}

// Abrir WhatsApp para solicitar cotización de catering
function openCateringWhatsapp(event) {
  if (event) event.preventDefault();
  const today = new Date().toLocaleDateString('es-AR');
  const msg = `*Solicitud de Cotización - Servicio de Catering* (${today})\n\n` +
    `Hola ${STORE_NAME}, me gustaría solicitar una cotización para un evento:\n\n` +
    `*Tipo de evento*: \n` +
    `*Fecha y horario*: \n` +
    `*Cantidad de personas*: \n` +
    `*Lugar / Dirección*: \n` +
    `*Preferencias/Observaciones*: (ej. vegetarianos, sin TACC, bebidas, postres, etc.)\n\n` +
    `¿Podrían enviarme opciones de menú y precios? ¡Gracias!`;
  window.open(waContactLink(msg), '_blank');
}

/* ====== SANDWICH MENU ====== */
function setupDailySpecial() {
  const specials = [
    { name: 'Milanesa Clásica', description: '¡Todos los Lunes!', price: '2,880', originalPrice: '3,200', discount: '10%' },
    { name: 'Jamón Crudo y Queso', description: '¡Todos los Martes!', price: '3,150', originalPrice: '3,500', discount: '10%' },
    { name: 'Pollo Grillado', description: '¡Miércoles de Pollo!', price: '2,790', originalPrice: '3,100', discount: '10%' },
    { name: 'Vegetariano Especial', description: '¡Jueves Verde!', price: '2,970', originalPrice: '3,300', discount: '10%' },
    { name: 'Milanesa Napolitana', description: '¡Viernes de Milanesa!', price: '3,150', originalPrice: '3,500', discount: '10%' },
    { name: 'Lomito Completo', description: '¡Sábado Especial!', price: '3,510', originalPrice: '3,900', discount: '10%' },
    { name: 'Sandwich de Bondiola', description: '¡Domingo Familiar!', price: '3,240', originalPrice: '3,600', discount: '10%' }
  ];

  const todaySpecial = specials[new Date().getDay()];
  const specialElement = document.getElementById('specialItem');
  if (specialElement) {
    specialElement.innerHTML = `
      <p class="font-medium">${todaySpecial.name} - <span class="text-amber-600">${todaySpecial.description}</span></p>
      <p class="text-sm">Precio especial: <span class="line-through text-gray-500">$${todaySpecial.originalPrice}</span> <span class="font-bold">$${todaySpecial.price}</span> (${todaySpecial.discount} OFF)</p>
    `;
  }

  const menuItems = document.querySelectorAll('.sandwich-item');
  menuItems.forEach(item => {
    const title = item.querySelector('h4');
    if (title && title.textContent.includes(todaySpecial.name)) {
      item.classList.add('ring-2', 'ring-amber-400');
      const cash = item.querySelector('.text-green-600');
      if (cash) cash.classList.add('font-bold', 'text-base');
    }
  });
}

// Filtros para sección de Sándwiches (global)
function initCategoryFilters() {
  const filterButtons = document.querySelectorAll('.category-filter');
  const sandwichItems = document.querySelectorAll('.sandwich-item');

  if (!filterButtons.length || !sandwichItems.length) return;

  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function setActiveButton(activeBtn) {
    filterButtons.forEach(btn => {
      const isActive = btn === activeBtn;
      btn.setAttribute('aria-pressed', String(isActive));
      btn.tabIndex = isActive ? 0 : -1;
      if (isActive) {
        btn.classList.remove('bg-gray-100', 'text-gray-800', 'hover:bg-gray-200');
        btn.classList.add('bg-amber-500', 'text-white');
      } else {
        btn.classList.remove('bg-amber-500', 'text-white');
        btn.classList.add('bg-gray-100', 'text-gray-800', 'hover:bg-gray-200');
      }
    });
  }

  function applyFilter(category) {
    sandwichItems.forEach(item => {
      const show = (category === 'todos' || item.dataset.category === category);
      if (show) {
        item.classList.remove('hidden');
        if (!prefersReduced) item.style.animation = 'fadeIn 0.5s ease-in-out';
      } else {
        if (!prefersReduced) item.style.animation = 'fadeOut 0.25s ease-in-out';
        setTimeout(() => { item.classList.add('hidden'); }, prefersReduced ? 0 : 200);
      }
    });
  }

  // Default active: "todos" si existe, sino el primero
  const defaultBtn = Array.from(filterButtons).find(b => b.dataset.category === 'todos') || filterButtons[0];
  if (defaultBtn) {
    setActiveButton(defaultBtn);
    applyFilter(defaultBtn.dataset.category);
  }

  filterButtons.forEach(button => {
    // Inicializar atributos ARIA/rol si faltan
    if (!button.hasAttribute('role')) button.setAttribute('role', 'tab');
    if (!button.hasAttribute('aria-pressed')) button.setAttribute('aria-pressed', 'false');
    if (!button.hasAttribute('tabindex')) button.tabIndex = -1;

    button.addEventListener('click', () => {
      setActiveButton(button);
      applyFilter(button.dataset.category);
    });

    // Navegación por teclado (flechas y Home/End)
    button.addEventListener('keydown', (e) => {
      const idx = Array.from(filterButtons).indexOf(button);
      let nextIdx = idx;
      if (e.key === 'ArrowRight') nextIdx = (idx + 1) % filterButtons.length;
      else if (e.key === 'ArrowLeft') nextIdx = (idx - 1 + filterButtons.length) % filterButtons.length;
      else if (e.key === 'Home') nextIdx = 0;
      else if (e.key === 'End') nextIdx = filterButtons.length - 1;
      else if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        setActiveButton(button);
        applyFilter(button.dataset.category);
        return;
      } else { return; }
      e.preventDefault();
      const target = filterButtons[nextIdx];
      target.focus();
      setActiveButton(target);
      applyFilter(target.dataset.category);
    });
  });
}

// Botón flotante de WhatsApp
function initWhatsAppButton() {
  const whatsappBtn = document.createElement('a');
  const defaultMsg = 'Hola Corbalac, quisiera hacer una consulta:';
  whatsappBtn.href = waContactLink(defaultMsg);
  whatsappBtn.target = '_blank';
  whatsappBtn.rel = 'noopener noreferrer';
  whatsappBtn.setAttribute('aria-label', 'Abrir chat de WhatsApp con Corbalac');
  whatsappBtn.setAttribute('title', 'Chatear por WhatsApp');
  whatsappBtn.setAttribute('role', 'button');
  whatsappBtn.className = 'whatsapp-button';
  whatsappBtn.innerHTML = `
    <i class="fab fa-whatsapp" aria-hidden="true"></i>
  `;
  whatsappBtn.addEventListener('mouseenter', function () { this.classList.add('float-animation'); });
  whatsappBtn.addEventListener('mouseleave', function () { this.classList.remove('float-animation'); });
  document.body.appendChild(whatsappBtn);
}

// Navegación rápida móvil (botón flotante)
function initMobileQuickNav() {
  const toggle = document.getElementById('mqn-toggle');
  const panel = document.getElementById('mqn-panel');
  if (!toggle || !panel) return;

  function open() {
    panel.classList.remove('hidden');
    toggle.setAttribute('aria-expanded', 'true');
    const firstItem = panel.querySelector('a');
    if (firstItem) firstItem.focus();
    document.addEventListener('click', onDocClick, { capture: true });
    document.addEventListener('keydown', onKeydown);
  }

  function close() {
    panel.classList.add('hidden');
    toggle.setAttribute('aria-expanded', 'false');
    document.removeEventListener('click', onDocClick, { capture: true });
    document.removeEventListener('keydown', onKeydown);
  }

  function onDocClick(e) {
    if (!panel.contains(e.target) && e.target !== toggle) close();
  }

  function onKeydown(e) {
    if (e.key === 'Escape') {
      close();
      toggle.focus();
    }
  }

  toggle.addEventListener('click', (e) => {
    e.stopPropagation();
    const expanded = toggle.getAttribute('aria-expanded') === 'true';
    if (expanded) close(); else open();
  });

  panel.querySelectorAll('a[href^="#"]').forEach(a => {
    a.addEventListener('click', () => {
      close();
    });
  });
}

/* ====== NAVBAR: efecto "pill/notch" ====== */
function initNavPill() {
  const host = document.querySelector('#mainNav .fx-nav');
  if (!host) return;

  const notch = host.querySelector('.fx-notch');
  const items = Array.from(host.querySelectorAll('.fx-item'));

  function moveTo(el) {
    const nb = host.getBoundingClientRect();
    const b = el.getBoundingClientRect();
    const x = (b.left - nb.left) + host.scrollLeft; // soporta overflow-x
    notch.style.setProperty('--x', x + 'px');
    notch.style.setProperty('--w', b.width + 'px');
    items.forEach(a => a.classList.remove('active'));
    el.classList.add('active');
  }

  // Inicial (por hash si coincide, o primer link)
  const initial = items.find(a => a.getAttribute('href') === location.hash) || items[0];
  if (initial) moveTo(initial);

  // Click
  items.forEach(a => a.addEventListener('click', () => moveTo(a)));

  // Resize/reflow
  window.addEventListener('resize', () => {
    const active = host.querySelector('.fx-item.active') || items[0];
    if (active) moveTo(active);
  });
}

/* ====== Product Filtering ====== */
function initProductFiltering() {
  const filterButtons = document.querySelectorAll('.category-filter');
  const productCards = document.querySelectorAll('.product-card');

  filterButtons.forEach(button => {
    button.addEventListener('click', () => {
      // Update active state
      filterButtons.forEach(btn => {
        btn.classList.remove('bg-amber-500', 'text-white');
        btn.classList.add('bg-white', 'border', 'hover:bg-gray-50', 'text-gray-700');
      });
      button.classList.remove('bg-white', 'border', 'hover:bg-gray-50', 'text-gray-700');
      button.classList.add('bg-amber-500', 'text-white');

      // Filter products
      const category = button.dataset.category;
      productCards.forEach(card => {
        if (category === 'todos' || card.dataset.category === category) {
          card.style.display = 'block';
        } else {
          card.style.display = 'none';
        }
      });
    });
  });
}

/* ====== Carrito de pedidos (se envía por WhatsApp) ====== */
const CART_KEY = 'corbalac_cart_v1';
const CUSTOMER_KEY = 'corbalac_customer_v1';
let cart = {}; // { [nombre]: { name, price, qty } }

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function loadCart() {
  try {
    const saved = JSON.parse(localStorage.getItem(CART_KEY) || '{}');
    // Descartar productos que ya no existen o cambiaron de precio
    const catalog = new Map((window.SANDWICHES || []).map(s => [s.name, s.price]));
    cart = {};
    Object.values(saved).forEach(it => {
      if (catalog.has(it.name) && it.qty > 0) {
        cart[it.name] = { name: it.name, price: catalog.get(it.name), qty: Math.min(99, it.qty | 0) };
      }
    });
  } catch { cart = {}; }
}

function saveCart() {
  try { localStorage.setItem(CART_KEY, JSON.stringify(cart)); } catch { /* modo privado */ }
}

function cartItems() { return Object.values(cart); }
function cartCount() { return cartItems().reduce((n, it) => n + it.qty, 0); }
function cartTotal() { return cartItems().reduce((t, it) => t + it.price * it.qty, 0); }

function setQty(name, qty, price) {
  qty = Math.max(0, Math.min(99, qty));
  if (qty === 0) delete cart[name];
  else cart[name] = { name, price: price ?? cart[name]?.price ?? 0, qty };
  saveCart();
  updateCartUI();
}

function addToCart(item) {
  const current = cart[item.name]?.qty || 0;
  setQty(item.name, current + 1, item.price);
  showNotification(`${item.name} agregado al pedido`);
  const fab = document.getElementById('cart-button');
  if (fab) { fab.classList.remove('cart-bump'); void fab.offsetWidth; fab.classList.add('cart-bump'); }
}

function removeFromCart(item) {
  const current = cart[item.name]?.qty || 0;
  setQty(item.name, current - 1);
}

function buildCartDom() {
  if (document.getElementById('floating-cart')) return;

  const wrap = document.createElement('div');
  wrap.innerHTML = `
    <button id="cart-button" class="cart-fab" aria-label="Ver mi pedido" aria-controls="floating-cart" aria-expanded="false">
      <i class="fas fa-shopping-bag" aria-hidden="true"></i>
      <span id="cart-badge" class="cart-fab-badge hidden">0</span>
    </button>
    <div id="cart-overlay" class="cart-overlay hidden"></div>
    <aside id="floating-cart" class="cart-drawer" role="dialog" aria-modal="true" aria-labelledby="cart-title" aria-hidden="true">
      <header class="cart-drawer-header">
        <h2 id="cart-title"><i class="fas fa-shopping-bag"></i> Tu pedido <span class="cart-count-pill">(<span id="cart-count">0</span>)</span></h2>
        <button id="close-cart" class="cart-close" aria-label="Cerrar"><i class="fas fa-times"></i></button>
      </header>

      <div class="cart-drawer-body">
        <div id="cart-items"></div>

        <form id="checkout-form" class="cart-form" novalidate>
          <h3>Tus datos</h3>
          <label>Nombre *
            <input name="nombre" required autocomplete="name" placeholder="¿A nombre de quién?">
          </label>

          <fieldset>
            <legend>¿Cómo lo recibís? *</legend>
            <label class="cart-radio"><input type="radio" name="modo" value="auto" checked> <span><i class="fas fa-car"></i> Retiro al auto</span></label>
            <label class="cart-radio"><input type="radio" name="modo" value="local"> <span><i class="fas fa-store"></i> Retiro en el local</span></label>
            <label class="cart-radio"><input type="radio" name="modo" value="envio"> <span><i class="fas fa-motorcycle"></i> Envío a domicilio</span></label>
          </fieldset>

          <label data-show-for="auto">Auto (modelo / color / patente)
            <input name="auto" placeholder="Ej: Gol blanco AB123CD">
          </label>
          <label data-show-for="envio" class="hidden">Dirección de entrega *
            <input name="direccion" autocomplete="street-address" placeholder="Calle, número, piso/depto">
          </label>

          <label>Horario de retiro / entrega
            <input name="horario" placeholder="Ej: 13:30 o lo antes posible">
          </label>

          <fieldset>
            <legend>Forma de pago *</legend>
            <label class="cart-radio"><input type="radio" name="pago" value="Efectivo" checked> <span><i class="fas fa-money-bill-wave"></i> Efectivo (${Math.round(CASH_DISCOUNT * 100)}% off)</span></label>
            <label class="cart-radio"><input type="radio" name="pago" value="Transferencia"> <span><i class="fas fa-university"></i> Transferencia</span></label>
          </fieldset>

          <label>Aclaraciones
            <textarea name="notas" rows="2" placeholder="Ej: sin mayonesa, cortado al medio…"></textarea>
          </label>
          <p id="cart-error" class="cart-error hidden" role="alert"></p>
        </form>
      </div>

      <footer class="cart-drawer-footer">
        <div class="cart-totals">
          <div><span>Total</span><strong id="cart-total">$0</strong></div>
          <div class="cart-cash"><span>Pagando en efectivo</span><strong id="cart-total-cash">$0</strong></div>
        </div>
        <button id="checkout-btn" type="submit" form="checkout-form" class="cart-checkout" disabled>
          <i class="fab fa-whatsapp"></i> Enviar pedido por WhatsApp
        </button>
        <p class="cart-hint">Te confirmamos el pedido y el tiempo de preparación por WhatsApp.</p>
      </footer>
    </aside>
  `;
  while (wrap.firstChild) document.body.appendChild(wrap.firstChild);
}

function updateCartUI() {
  const $items = document.getElementById('cart-items');
  const $badge = document.getElementById('cart-badge');
  const $count = document.getElementById('cart-count');
  const $total = document.getElementById('cart-total');
  const $cash = document.getElementById('cart-total-cash');
  const $btn = document.getElementById('checkout-btn');
  const $form = document.getElementById('checkout-form');
  if (!$items) return;

  const items = cartItems();
  const count = cartCount();
  const total = cartTotal();

  $count.textContent = count;
  $badge.textContent = count;
  $badge.classList.toggle('hidden', count === 0);
  $total.textContent = fmtMoney(total);
  $cash.textContent = fmtMoney(total * (1 - CASH_DISCOUNT));
  $btn.disabled = count === 0;
  $form.classList.toggle('hidden', count === 0);

  $items.innerHTML = items.length === 0
    ? `<div class="cart-empty"><i class="fas fa-hamburger"></i><p>Tu pedido está vacío.</p><a href="#seleccion" class="cart-empty-link">Ver sándwiches</a></div>`
    : items.map(it => `
      <div class="cart-line">
        <div class="cart-line-info">
          <p class="cart-line-name">${escapeHtml(it.name)}</p>
          <p class="cart-line-price">${fmtMoney(it.price)} c/u</p>
        </div>
        <div class="cart-qty">
          <button type="button" data-action="dec" data-name="${escapeHtml(it.name)}" aria-label="Quitar uno"><i class="fas fa-minus"></i></button>
          <span>${it.qty}</span>
          <button type="button" data-action="inc" data-name="${escapeHtml(it.name)}" aria-label="Agregar uno"><i class="fas fa-plus"></i></button>
        </div>
        <span class="cart-line-total">${fmtMoney(it.price * it.qty)}</span>
      </div>`).join('');

  // Reflejar cantidades en las tarjetas del menú
  document.querySelectorAll('[data-card-qty]').forEach(el => {
    const q = cart[el.dataset.cardQty]?.qty || 0;
    el.textContent = q;
    el.closest('.sandwich-item')?.classList.toggle('in-cart', q > 0);
  });
}

function buildOrderMessage(data) {
  const today = new Date().toLocaleDateString('es-AR');
  const modos = { auto: 'Retiro al auto', local: 'Retiro en el local', envio: 'Envío a domicilio' };
  const total = cartTotal();
  const efectivo = data.pago === 'Efectivo';
  const lines = [];

  lines.push(`*NUEVO PEDIDO WEB* - ${today}`, '');
  cartItems().forEach(it => lines.push(`• ${it.qty} x ${it.name} — ${fmtMoney(it.price * it.qty)}`));
  lines.push('');
  if (efectivo) {
    lines.push(`Subtotal: ${fmtMoney(total)}`);
    lines.push(`*Total en efectivo (-${Math.round(CASH_DISCOUNT * 100)}%): ${fmtMoney(total * (1 - CASH_DISCOUNT))}*`);
  } else {
    lines.push(`*Total: ${fmtMoney(total)}*`);
  }
  lines.push('', `*Nombre:* ${data.nombre}`, `*Entrega:* ${modos[data.modo]}`);
  if (data.modo === 'auto' && data.auto) lines.push(`*Auto:* ${data.auto}`);
  if (data.modo === 'envio') lines.push(`*Dirección:* ${data.direccion}`);
  lines.push(`*Horario:* ${data.horario || 'Lo antes posible'}`);
  lines.push(`*Pago:* ${data.pago}`);
  if (data.notas) lines.push(`*Aclaraciones:* ${data.notas}`);
  lines.push('', '¡Gracias!');
  return lines.join('\n');
}

function initCart() {
  loadCart();
  buildCartDom();

  const fab = document.getElementById('cart-button');
  const drawer = document.getElementById('floating-cart');
  const overlay = document.getElementById('cart-overlay');
  const form = document.getElementById('checkout-form');
  const errorEl = document.getElementById('cart-error');

  function toggleCart(show) {
    drawer.classList.toggle('open', show);
    overlay.classList.toggle('hidden', !show);
    drawer.setAttribute('aria-hidden', String(!show));
    fab.setAttribute('aria-expanded', String(show));
    document.body.style.overflow = show ? 'hidden' : '';
    if (show) document.getElementById('close-cart').focus();
  }
  window.openCart = () => toggleCart(true);

  fab.addEventListener('click', () => toggleCart(true));
  overlay.addEventListener('click', () => toggleCart(false));
  document.getElementById('close-cart').addEventListener('click', () => toggleCart(false));
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && drawer.classList.contains('open')) toggleCart(false); });

  // +/- dentro del carrito
  document.getElementById('cart-items').addEventListener('click', e => {
    const btn = e.target.closest('button[data-action]');
    if (btn) {
      const name = btn.dataset.name;
      if (btn.dataset.action === 'inc') setQty(name, (cart[name]?.qty || 0) + 1);
      else removeFromCart({ name });
      return;
    }
    if (e.target.closest('.cart-empty-link')) toggleCart(false);
  });

  // Botones "Agregar" de las tarjetas (delegado, sirve para render dinámico)
  document.addEventListener('click', e => {
    const btn = e.target.closest('[data-add-to-cart]');
    if (!btn) return;
    const item = (window.SANDWICHES || []).find(s => s.name === btn.dataset.addToCart);
    if (!item) return;
    if (btn.dataset.op === 'dec') removeFromCart(item);
    else addToCart(item);
  });

  // Mostrar campos según modalidad
  function syncModo() {
    const modo = form.elements.modo.value;
    form.querySelectorAll('[data-show-for]').forEach(el => el.classList.toggle('hidden', el.dataset.showFor !== modo));
  }
  form.addEventListener('change', e => { if (e.target.name === 'modo') syncModo(); });

  // Recordar datos del cliente
  try {
    const saved = JSON.parse(localStorage.getItem(CUSTOMER_KEY) || '{}');
    ['nombre', 'auto', 'direccion'].forEach(k => { if (saved[k]) form.elements[k].value = saved[k]; });
    if (saved.modo) form.elements.modo.value = saved.modo;
    if (saved.pago) form.elements.pago.value = saved.pago;
  } catch { /* noop */ }
  syncModo();

  form.addEventListener('submit', e => {
    e.preventDefault();
    if (cartCount() === 0) return;
    const data = Object.fromEntries(['nombre', 'modo', 'auto', 'direccion', 'horario', 'pago', 'notas']
      .map(k => [k, (form.elements[k].value || '').trim()]));

    let error = '';
    if (!data.nombre) error = 'Ingresá tu nombre.';
    else if (data.modo === 'envio' && !data.direccion) error = 'Ingresá la dirección de entrega.';
    errorEl.textContent = error;
    errorEl.classList.toggle('hidden', !error);
    if (error) return;

    try {
      localStorage.setItem(CUSTOMER_KEY, JSON.stringify({
        nombre: data.nombre, auto: data.auto, direccion: data.direccion, modo: data.modo, pago: data.pago
      }));
    } catch { /* noop */ }

    const link = waContactLink(buildOrderMessage(data));
    const win = window.open(link, '_blank');
    if (!win) { window.location.href = link; return; } // popup bloqueado: abrir en la misma pestaña

    // Vaciar el carrito una vez enviado
    cart = {};
    saveCart();
    form.elements.notas.value = '';
    form.elements.horario.value = '';
    updateCartUI();
    toggleCart(false);
    showNotification('¡Pedido listo! Envialo desde WhatsApp para confirmarlo.');
  });
}

function showNotification(message) {
  const notification = document.createElement('div');
  notification.className = 'fixed bottom-4 left-1/2 transform -translate-x-1/2 bg-green-500 text-white px-6 py-3 rounded-lg shadow-lg flex items-center gap-2 z-50 animate-fade-in-up';
  notification.innerHTML = `
    <i class="fas fa-check-circle"></i>
    <span>${message}</span>
  `;

  document.body.appendChild(notification);

  setTimeout(() => {
    notification.classList.add('opacity-0', 'translate-y-2');
    notification.addEventListener('transitionend', () => {
      notification.remove();
    }, { once: true });
  }, 3000);
}

/* ====== Inicialización ====== */
document.addEventListener('DOMContentLoaded', async () => {
  // Initialize core functionality
  // Render sandwiches from data source (local array for now)
  if (window.SANDWICHES && Array.isArray(window.SANDWICHES)) {
    renderSandwiches(window.SANDWICHES);
  }
  // Carrito después del render para sincronizar cantidades en las tarjetas
  initCart();
  updateCartUI();
  if (document.querySelector('.category-filter')) initCategoryFilters();

  // Initialize other components
  // Se elimina initProductFiltering para evitar conflicto con filtros de sándwiches
  // No es necesario volver a llamar a initCart()
  if (document.getElementById('sandwiches')) setupDailySpecial();
  initWhatsAppButton();
  initMobileQuickNav();
  initGlideCarousel();
  initWatermarkAndScrollIcon();

  // Set up WhatsApp button
  if (document.getElementById("waBtn")) {
    document.getElementById("waBtn").href = waContactLink();
  }

  // Set up share button
  const shareBtn = document.getElementById("shareCatalog");
  if (shareBtn) shareBtn.addEventListener('click', shareOnWhatsApp);

  // Catering WhatsApp (mover inline onclick)
  const cateringQuote = document.getElementById('cateringQuote');
  if (cateringQuote) {
    cateringQuote.addEventListener('click', openCateringWhatsapp);
  }

  // Update footer year
  const y = document.getElementById('year');
  if (y) y.textContent = new Date().getFullYear();

  // Load products asynchronously
  const loadProducts = async () => {
    try {
      const data = await fetchProducts();
      if ($grid) render(data);

      const dl = document.getElementById('downloadPdf');
      if (dl) {
        dl.addEventListener('click', (e) => {
          e.preventDefault();
          generatePDF(data);
        });
      }

      if ($search) {
        $search.addEventListener('input', (e) => render(data, e.target.value));
      }
    } catch (error) {
      console.error('Error al cargar los productos:', error);
      if ($grid) {
        $grid.innerHTML = '<div class="col-span-full text-center py-8 text-red-500">Error al cargar los productos. Por favor, intente recargar la página.</div>';
      }
    }
  };

  // Execute the async function
  await loadProducts();

  // Smooth scroll nav (manteniendo tu offset de header)
  document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function (e) {
      const targetId = this.getAttribute('href');
      if (targetId === '#') return;
      const targetElement = document.querySelector(targetId);
      if (targetElement) {
        e.preventDefault();
        window.scrollTo({ top: targetElement.offsetTop - 80, behavior: 'smooth' });
      }
    });
  });

  // Navbar animación
  initNavPill();
});
