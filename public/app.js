// ── FoodFlow — Full Client Application ──
const API = '/api';
let currentUser = null;
let cart = JSON.parse(localStorage.getItem('ff_cart') || '[]');
let menuItems = [];
let menuFilter = 'All';
let menuSearch = '';
let vegOnly = false;
let currentFilter = 'All';
let currentSearch = '';
let currentPage = 1;
let deleteTargetId = null;
let debounceTimer = null;
let myOrderFilter = 'All';

// ═══ INIT ═══
document.addEventListener('DOMContentLoaded', () => {
  const token = localStorage.getItem('ff_token');
  if (token) {
    verifyToken(token);
  } else {
    showAuth();
  }
});

// ═══ AUTH ═══
function showAuth() {
  document.getElementById('authScreen').classList.remove('hidden');
  document.getElementById('appScreen').classList.add('hidden');
}

function showApp() {
  document.getElementById('authScreen').classList.add('hidden');
  document.getElementById('appScreen').classList.remove('hidden');
  updateUserUI();
  updateCartBadge();
  seedMenu();
  loadMenu();
  loadMyOrders();
  fetchDashOrders();
  fetchStats();
}

function switchAuthView(view) {
  document.getElementById('loginView').classList.toggle('active', view === 'login');
  document.getElementById('signupView').classList.toggle('active', view === 'signup');
}

function togglePassword(id, btn) {
  const inp = document.getElementById(id);
  inp.type = inp.type === 'password' ? 'text' : 'password';
  btn.textContent = inp.type === 'password' ? '👁️' : '🙈';
}

async function handleLogin(e) {
  e.preventDefault();
  const btn = document.getElementById('loginBtn');
  btn.querySelector('span').textContent = 'Signing in...';
  const res = await apiCall('/auth/login', {
    method: 'POST',
    body: JSON.stringify({
      email: document.getElementById('loginEmail').value.trim(),
      password: document.getElementById('loginPassword').value
    })
  });
  btn.querySelector('span').textContent = 'Sign In';
  if (res.success) {
    localStorage.setItem('ff_token', res.token);
    currentUser = res.user;
    showToast(res.message, 'success');
    showApp();
  } else {
    showToast(res.message, 'error');
  }
}

async function handleSignup(e) {
  e.preventDefault();
  const btn = document.getElementById('signupBtn');
  btn.querySelector('span').textContent = 'Creating...';
  const res = await apiCall('/auth/signup', {
    method: 'POST',
    body: JSON.stringify({
      name: document.getElementById('signupName').value.trim(),
      email: document.getElementById('signupEmail').value.trim(),
      password: document.getElementById('signupPassword').value,
      phone: document.getElementById('signupPhone').value.trim(),
      address: document.getElementById('signupAddress').value.trim()
    })
  });
  btn.querySelector('span').textContent = 'Create Account';
  if (res.success) {
    localStorage.setItem('ff_token', res.token);
    currentUser = res.user;
    showToast(res.message, 'success');
    showApp();
  } else {
    showToast(res.message, 'error');
  }
}

async function verifyToken(token) {
  const res = await apiCall('/auth/me', {
    headers: { 'Authorization': 'Bearer ' + token }
  });
  if (res.success) {
    currentUser = res.user;
    showApp();
  } else {
    localStorage.removeItem('ff_token');
    showAuth();
  }
}

function logout() {
  localStorage.removeItem('ff_token');
  currentUser = null;
  toggleUserMenu();
  showAuth();
  showToast('Signed out successfully', 'info');
}

function updateUserUI() {
  if (!currentUser) return;
  const initial = currentUser.name.charAt(0).toUpperCase();
  document.getElementById('navAvatar').textContent = initial;
  document.getElementById('navUserName').textContent = currentUser.name.split(' ')[0];
  document.getElementById('dropdownAvatar').textContent = initial;
  document.getElementById('dropdownName').textContent = currentUser.name;
  document.getElementById('dropdownEmail').textContent = currentUser.email;
  if (currentUser.address) document.getElementById('checkoutAddress').value = currentUser.address;
  const hour = new Date().getHours();
  let greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  document.getElementById('heroGreeting').textContent = `${greeting}, ${currentUser.name.split(' ')[0]}! 👋`;
}

function toggleUserMenu() {
  document.getElementById('userDropdown').classList.toggle('active');
}
document.addEventListener('click', (e) => {
  if (!e.target.closest('.nav-right')) document.getElementById('userDropdown')?.classList.remove('active');
});

// ═══ NAVIGATION ═══
function switchPage(page, link) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.nav-link').forEach(l => l.classList.remove('active'));
  document.getElementById('page' + page.charAt(0).toUpperCase() + page.slice(1)).classList.add('active');
  if (link) link.classList.add('active');
  if (page === 'orders') loadMyOrders();
  if (page === 'dashboard') { fetchDashOrders(); fetchStats(); }
  if (page === 'cart') updateCartUI();
  // close mobile nav
  document.querySelector('.nav-links')?.classList.remove('open');
}

function toggleMobileNav() {
  document.querySelector('.nav-links').classList.toggle('open');
}

// ═══ API HELPER ═══
async function apiCall(url, options = {}) {
  try {
    const headers = { 'Content-Type': 'application/json', ...options.headers };
    const res = await fetch(API + url, { ...options, headers });
    return await res.json();
  } catch (err) {
    return { success: false, message: 'Network error' };
  }
}

// ═══ MENU ═══
async function seedMenu() {
  await apiCall('/menu/seed', { method: 'POST' });
}

async function loadMenu() {
  const params = new URLSearchParams();
  if (menuFilter !== 'All') params.set('category', menuFilter);
  if (vegOnly) params.set('veg', 'true');
  if (menuSearch) params.set('search', menuSearch);
  const res = await apiCall('/menu?' + params);
  if (res.success) {
    menuItems = res.data;
    renderMenu(res.data);
  }
}

function renderMenu(items) {
  const grid = document.getElementById('menuGrid');
  if (!items.length) {
    grid.innerHTML = '<div class="menu-loading"><p>No items found. Try a different filter.</p></div>';
    return;
  }
  grid.innerHTML = items.map(item => {
    const inCart = cart.find(c => c._id === item._id);
    const vegClass = item.isVeg ? 'veg-badge' : 'nonveg-badge';
    return `<div class="menu-card">
      <div class="menu-card-top">
        <div class="menu-card-emoji">${item.image || '🍽️'}</div>
        <div class="menu-card-info">
          <div class="menu-card-name"><span class="${vegClass}"></span>${esc(item.name)}</div>
          <div class="menu-card-desc">${esc(item.description)}</div>
        </div>
      </div>
      <div class="menu-card-meta">
        <div class="menu-card-left">
          <div class="menu-card-price">₹${item.price}</div>
          <div class="menu-card-time">🕐 ${item.preparationTime}</div>
        </div>
        <div class="menu-card-rating">⭐ ${item.rating}</div>
      </div>
      <div class="menu-card-bottom">
        ${item.isBestseller ? '<span class="bestseller-tag">🔥 Bestseller</span>' : '<span></span>'}
        ${inCart
          ? `<div class="qty-control">
              <button class="qty-btn" onclick="changeQty('${item._id}',-1)">−</button>
              <span class="qty-val">${inCart.qty}</span>
              <button class="qty-btn" onclick="changeQty('${item._id}',1)">+</button>
            </div>`
          : `<button class="add-cart-btn" onclick="addToCart('${item._id}')">+ Add</button>`
        }
      </div>
    </div>`;
  }).join('');
}

function filterMenu(cat, btn) {
  menuFilter = cat;
  document.querySelectorAll('.cat-pill').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  loadMenu();
}

function handleMenuSearch() {
  clearTimeout(debounceTimer);
  debounceTimer = setTimeout(() => {
    menuSearch = document.getElementById('menuSearch').value.trim();
    loadMenu();
  }, 300);
}

function handleVegToggle() {
  vegOnly = document.getElementById('vegToggle').checked;
  loadMenu();
}

// ═══ CART ═══
function addToCart(id) {
  const item = menuItems.find(m => m._id === id);
  if (!item) return;
  cart.push({ _id: item._id, name: item.name, price: item.price, image: item.image, qty: 1 });
  saveCart();
  renderMenu(menuItems);
  showToast(`${item.name} added to cart`, 'success');
}

function changeQty(id, delta) {
  const idx = cart.findIndex(c => c._id === id);
  if (idx === -1) return;
  cart[idx].qty += delta;
  if (cart[idx].qty <= 0) cart.splice(idx, 1);
  saveCart();
  renderMenu(menuItems);
  updateCartUI();
}

function removeFromCart(id) {
  cart = cart.filter(c => c._id !== id);
  saveCart();
  updateCartUI();
  renderMenu(menuItems);
}

function clearCart() {
  cart = [];
  saveCart();
  updateCartUI();
  renderMenu(menuItems);
}

function saveCart() {
  localStorage.setItem('ff_cart', JSON.stringify(cart));
  updateCartBadge();
}

function updateCartBadge() {
  const total = cart.reduce((s, c) => s + c.qty, 0);
  document.getElementById('cartBadge').textContent = total;
}

function updateCartUI() {
  const container = document.getElementById('cartItems');
  if (!cart.length) {
    container.innerHTML = `<div class="empty-cart"><span class="empty-cart-icon">🛒</span><h3>Your cart is empty</h3><p>Add some delicious items from our menu!</p><button class="btn-primary" onclick="switchPage('menu',document.querySelector('[data-page=menu]'))">Browse Menu</button></div>`;
    document.getElementById('cartSubtotal').textContent = '₹0';
    document.getElementById('cartTax').textContent = '₹0';
    document.getElementById('cartTotal').textContent = '₹40';
    return;
  }
  container.innerHTML = cart.map(item => `
    <div class="cart-item">
      <div class="cart-item-emoji">${item.image || '🍽️'}</div>
      <div class="cart-item-info">
        <div class="cart-item-name">${esc(item.name)}</div>
        <div class="cart-item-price">₹${item.price} × ${item.qty}</div>
      </div>
      <div class="qty-control">
        <button class="qty-btn" onclick="changeQty('${item._id}',-1)">−</button>
        <span class="qty-val">${item.qty}</span>
        <button class="qty-btn" onclick="changeQty('${item._id}',1)">+</button>
      </div>
      <div class="cart-item-total">₹${item.price * item.qty}</div>
      <button class="cart-item-remove" onclick="removeFromCart('${item._id}')">✕</button>
    </div>
  `).join('');
  const subtotal = cart.reduce((s, c) => s + c.price * c.qty, 0);
  const tax = Math.round(subtotal * 0.05);
  const delivery = 40;
  document.getElementById('cartSubtotal').textContent = '₹' + subtotal;
  document.getElementById('cartTax').textContent = '₹' + tax;
  document.getElementById('cartTotal').textContent = '₹' + (subtotal + tax + delivery);
}

function selectPayment(el) {
  document.querySelectorAll('.payment-option').forEach(p => p.classList.remove('active'));
  el.closest('.payment-option').classList.add('active');
}

async function placeOrder() {
  if (!cart.length) return showToast('Cart is empty', 'error');
  const subtotal = cart.reduce((s, c) => s + c.price * c.qty, 0);
  const tax = Math.round(subtotal * 0.05);
  const items = cart.map(c => ({ name: c.name, quantity: c.qty, price: c.price }));
  const payment = document.querySelector('input[name=payment]:checked')?.value || 'UPI';
  const body = {
    customerName: currentUser?.name || 'Guest',
    phone: currentUser?.phone || '',
    items,
    totalAmount: subtotal + tax + 40,
    paymentMethod: payment,
    deliveryAddress: document.getElementById('checkoutAddress').value.trim(),
    notes: document.getElementById('checkoutNotes').value.trim(),
    status: 'Pending'
  };
  const res = await apiCall('/orders', { method: 'POST', body: JSON.stringify(body) });
  if (res.success) {
    showToast('🎉 Order placed successfully!', 'success');
    cart = [];
    saveCart();
    updateCartUI();
    renderMenu(menuItems);
    switchPage('orders', document.querySelector('[data-page=orders]'));
  } else {
    showToast(res.message, 'error');
  }
}

// ═══ MY ORDERS ═══
async function loadMyOrders() {
  const params = new URLSearchParams({ limit: 50 });
  if (myOrderFilter !== 'All') params.set('status', myOrderFilter);
  if (currentUser?.name) params.set('search', currentUser.name);
  const res = await apiCall('/orders?' + params);
  const container = document.getElementById('ordersList');
  if (!res.success || !res.data.length) {
    container.innerHTML = '<div class="empty-cart"><span class="empty-cart-icon">📦</span><h3>No orders yet</h3><p>Place your first order from the menu!</p></div>';
    return;
  }
  container.innerHTML = res.data.map(o => {
    const items = o.items.map(i => `${i.name} ×${i.quantity}`).join(', ');
    const date = new Date(o.createdAt).toLocaleDateString('en-IN', { day:'numeric', month:'short', year:'numeric', hour:'2-digit', minute:'2-digit' });
    const statusClass = 'badge-' + o.status.toLowerCase();
    return `<div class="order-card">
      <div class="order-card-top">
        <div><span class="order-card-id">#${o._id.slice(-6).toUpperCase()}</span></div>
        <span class="order-card-date">${date}</span>
      </div>
      <div class="order-card-items">${esc(items)}</div>
      <div class="order-card-bottom">
        <span class="order-card-amount">₹${o.totalAmount.toFixed(0)}</span>
        <span class="badge ${statusClass}">${o.status}</span>
      </div>
    </div>`;
  }).join('');
}

function filterMyOrders(status, btn) {
  myOrderFilter = status;
  document.querySelectorAll('.filter-chip').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  loadMyOrders();
}

// ═══ DASHBOARD ═══
async function fetchDashOrders() {
  const params = new URLSearchParams({ page: currentPage, limit: 10 });
  if (currentFilter !== 'All') params.set('status', currentFilter);
  if (currentSearch) params.set('search', currentSearch);
  const result = await apiCall('/orders?' + params);
  if (result.success) {
    renderDashOrders(result.data);
    renderPagination(result.pagination);
  }
}

function renderDashOrders(orders) {
  const tbody = document.getElementById('ordersBody');
  if (!orders.length) {
    tbody.innerHTML = `<tr><td colspan="7"><div class="empty-state"><div class="empty-icon">🍽️</div><h3>No orders found</h3><p>${currentSearch ? 'Try a different search' : 'Create your first order!'}</p></div></td></tr>`;
    return;
  }
  tbody.innerHTML = orders.map(order => {
    const items = order.items.map(i => `${i.name} x${i.quantity}`).join(', ');
    const shortId = order._id.slice(-6).toUpperCase();
    const date = new Date(order.createdAt).toLocaleDateString('en-IN', { day:'numeric', month:'short', hour:'2-digit', minute:'2-digit' });
    return `<tr>
      <td><strong>#${shortId}</strong><br><span style="font-size:0.72rem;color:var(--t3)">${date}</span></td>
      <td><div class="customer-info"><span class="customer-name">${esc(order.customerName)}</span><span class="customer-phone">${esc(order.phone)}</span></div></td>
      <td class="hide-mobile"><div style="font-size:0.82rem;color:var(--t2)">${esc(items)}</div></td>
      <td><span class="amount">₹${order.totalAmount.toFixed(2)}</span></td>
      <td><select class="status-select" onchange="updateStatus('${order._id}',this.value)">${['Pending','Preparing','Ready','Delivered','Cancelled'].map(s => `<option value="${s}" ${s===order.status?'selected':''}>${s}</option>`).join('')}</select></td>
      <td class="hide-mobile">${order.paymentMethod}</td>
      <td><div class="actions-cell">
        <button class="btn-secondary btn-icon btn-sm" onclick="openEditModal('${order._id}')">✏️</button>
        <button class="btn-danger btn-icon btn-sm" onclick="openConfirm('${order._id}')">🗑️</button>
      </div></td>
    </tr>`;
  }).join('');
}

function renderPagination(pg) {
  const div = document.getElementById('pagination');
  if (!pg || pg.pages <= 1) { div.innerHTML = ''; return; }
  let html = `<button ${pg.page<=1?'disabled':''} onclick="goToPage(${pg.page-1})">‹</button>`;
  for (let i = 1; i <= pg.pages; i++) html += `<button class="${i===pg.page?'active':''}" onclick="goToPage(${i})">${i}</button>`;
  html += `<button ${pg.page>=pg.pages?'disabled':''} onclick="goToPage(${pg.page+1})">›</button>`;
  div.innerHTML = html;
}
function goToPage(p) { currentPage = p; fetchDashOrders(); }

async function fetchStats() {
  const result = await apiCall('/orders/stats/summary');
  if (result.success) {
    const d = result.data;
    document.getElementById('statTotal').textContent = d.totalOrders;
    document.getElementById('statRevenue').textContent = '₹' + d.totalRevenue.toLocaleString('en-IN');
    const pending = d.byStatus.find(s => s._id === 'Pending');
    const delivered = d.byStatus.find(s => s._id === 'Delivered');
    document.getElementById('statPending').textContent = pending?.count || 0;
    document.getElementById('statDelivered').textContent = delivered?.count || 0;
  }
}

function handleSearch() {
  clearTimeout(debounceTimer);
  debounceTimer = setTimeout(() => { currentSearch = document.getElementById('searchInput').value.trim(); currentPage = 1; fetchDashOrders(); }, 400);
}

function filterDashOrders(status, btn) {
  currentFilter = status; currentPage = 1;
  document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  fetchDashOrders();
}

// ═══ ORDER MODAL (Dashboard) ═══
function openNewOrderModal() {
  document.getElementById('modalTitle').textContent = 'New Order';
  document.getElementById('btnSubmitOrder').textContent = 'Create Order';
  document.getElementById('orderId').value = '';
  document.getElementById('orderForm').reset();
  document.getElementById('itemsContainer').innerHTML = '';
  if (currentUser) {
    document.getElementById('customerName').value = currentUser.name;
    document.getElementById('phone').value = currentUser.phone || '';
  }
  addItemRow();
  updateTotal();
  openModal();
}

async function openEditModal(id) {
  const result = await apiCall('/orders/' + id);
  if (!result.success) return showToast('Failed to load order', 'error');
  const o = result.data;
  document.getElementById('modalTitle').textContent = 'Edit Order';
  document.getElementById('btnSubmitOrder').textContent = 'Update Order';
  document.getElementById('orderId').value = o._id;
  document.getElementById('customerName').value = o.customerName;
  document.getElementById('phone').value = o.phone;
  document.getElementById('paymentMethod').value = o.paymentMethod;
  document.getElementById('orderStatus').value = o.status;
  document.getElementById('deliveryAddress').value = o.deliveryAddress || '';
  document.getElementById('notes').value = o.notes || '';
  const container = document.getElementById('itemsContainer');
  container.innerHTML = '';
  o.items.forEach(item => addItemRow(item.name, item.quantity, item.price));
  updateTotal();
  openModal();
}

function openModal() { document.getElementById('orderModal').classList.add('active'); }
function closeModal() { document.getElementById('orderModal').classList.remove('active'); }
function openConfirm(id) { deleteTargetId = id; document.getElementById('confirmModal').classList.add('active'); }
function closeConfirm() { deleteTargetId = null; document.getElementById('confirmModal').classList.remove('active'); }

function addItemRow(name = '', qty = 1, price = 0) {
  const container = document.getElementById('itemsContainer');
  const row = document.createElement('div');
  row.className = 'item-row';
  row.innerHTML = `
    <input type="text" class="form-input item-name" placeholder="Item name" value="${esc(name)}" required>
    <input type="number" class="form-input item-qty" placeholder="Qty" min="1" value="${qty}" oninput="updateTotal()" required>
    <input type="number" class="form-input item-price" placeholder="Price" min="0" step="0.01" value="${price}" oninput="updateTotal()" required>
    <button type="button" class="item-remove" onclick="this.closest('.item-row').remove();updateTotal()">✕</button>`;
  container.appendChild(row);
}

function updateTotal() {
  let total = 0;
  document.querySelectorAll('.item-row').forEach(row => {
    total += (parseFloat(row.querySelector('.item-qty').value) || 0) * (parseFloat(row.querySelector('.item-price').value) || 0);
  });
  document.getElementById('totalDisplay').textContent = '₹' + total.toFixed(2);
}

async function handleOrderSubmit(e) {
  e.preventDefault();
  const items = [];
  document.querySelectorAll('.item-row').forEach(row => {
    const name = row.querySelector('.item-name').value.trim();
    const quantity = parseInt(row.querySelector('.item-qty').value) || 1;
    const price = parseFloat(row.querySelector('.item-price').value) || 0;
    if (name) items.push({ name, quantity, price });
  });
  if (!items.length) return showToast('Add at least one item', 'error');
  const totalAmount = items.reduce((s, i) => s + i.quantity * i.price, 0);
  const body = {
    customerName: document.getElementById('customerName').value.trim(),
    phone: document.getElementById('phone').value.trim(),
    paymentMethod: document.getElementById('paymentMethod').value,
    status: document.getElementById('orderStatus').value,
    deliveryAddress: document.getElementById('deliveryAddress').value.trim(),
    notes: document.getElementById('notes').value.trim(),
    items, totalAmount
  };
  const id = document.getElementById('orderId').value;
  const result = id
    ? await apiCall('/orders/' + id, { method: 'PUT', body: JSON.stringify(body) })
    : await apiCall('/orders', { method: 'POST', body: JSON.stringify(body) });
  if (result.success) { showToast(result.message, 'success'); closeModal(); fetchDashOrders(); fetchStats(); }
  else showToast(result.message, 'error');
}

async function updateStatus(id, status) {
  const result = await apiCall('/orders/' + id + '/status', { method: 'PATCH', body: JSON.stringify({ status }) });
  if (result.success) { showToast(result.message, 'success'); fetchStats(); }
  else { showToast(result.message, 'error'); fetchDashOrders(); }
}

async function confirmDelete() {
  if (!deleteTargetId) return;
  const result = await apiCall('/orders/' + deleteTargetId, { method: 'DELETE' });
  if (result.success) { showToast(result.message, 'success'); closeConfirm(); fetchDashOrders(); fetchStats(); }
  else showToast(result.message, 'error');
}

// ═══ TOAST ═══
function showToast(message, type = 'info') {
  const container = document.getElementById('toastContainer');
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  const icon = type === 'success' ? '✅' : type === 'error' ? '❌' : 'ℹ️';
  toast.innerHTML = `<span>${icon}</span><span class="toast-message">${esc(message)}</span><button class="toast-close" onclick="this.parentElement.remove()">✕</button>`;
  container.appendChild(toast);
  setTimeout(() => toast.remove(), 4000);
}

function esc(str) { const d = document.createElement('div'); d.textContent = str || ''; return d.innerHTML; }

// Modal overlay click to close
document.getElementById('orderModal')?.addEventListener('click', e => { if (e.target === e.currentTarget) closeModal(); });
document.getElementById('confirmModal')?.addEventListener('click', e => { if (e.target === e.currentTarget) closeConfirm(); });
