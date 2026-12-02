/* script.js — Aria Market AI Commerce & Support Platform
 * Connects product browsing, live inventory, cart simulation, order tracking,
 * and the Aria AI Copilot with safe Markdown rendering and client-side chat management.
 */
(() => {
  "use strict";

  const CONFIG = Object.freeze({
    apiBase: window.location.protocol === "file:" ? "http://127.0.0.1:8000" : "",
    storageKey: "ariamarket.conversations.v3",
    cartStorageKey: "ariamarket.cart.v3",
    locationStorageKey: "ariamarket.location.v3",
    defaultLocation: "San Francisco, CA 94105",
    maxConversations: 30,
    maxMessageLength: 2000,
    requestTimeoutMs: 120000,
    healthCheckIntervalMs: 30000,
  });

  // Default fallback catalog if network is slow or loading
  const FALLBACK_PRODUCTS = [
    {
      product_id: "PRD-101",
      name: "Wireless Noise-Cancelling Headphones",
      category: "Electronics",
      price: 129.99,
      list_price: 159.99,
      stock: 24,
      rating: 4.8,
      reviews_count: 1420,
      badge: "Top Pick",
      description: "Premium over-ear headphones with active hybrid noise cancellation, 30-hour battery life, and crystal-clear microphone.",
      image_icon: "🎧"
    },
    {
      product_id: "PRD-102",
      name: "Smart Fitness Watch",
      category: "Wearables",
      price: 89.5,
      list_price: 119.99,
      stock: 18,
      rating: 4.7,
      reviews_count: 985,
      badge: "Best Seller",
      description: "All-day activity tracker with heart rate monitor, sleep tracking, GPS, and 7-day battery life. Water resistant up to 50m.",
      image_icon: "⌚"
    },
    {
      product_id: "PRD-103",
      name: "Ergonomic Office Chair",
      category: "Furniture",
      price: 249.0,
      list_price: 299.99,
      stock: 7,
      rating: 4.9,
      reviews_count: 630,
      badge: "Staff Choice",
      description: "High-back mesh executive chair with adjustable lumbar support, 3D armrests, and smooth silent roller wheels.",
      image_icon: "🪑"
    },
    {
      product_id: "PRD-104",
      name: "Stainless Steel Water Bottle",
      category: "Kitchen & Outdoors",
      price: 24.99,
      list_price: 32.99,
      stock: 52,
      rating: 4.6,
      reviews_count: 2150,
      badge: "Popular",
      description: "Double-wall vacuum insulated water bottle (32oz), keeps drinks ice cold for 24 hours or piping hot for 12 hours. BPA-free.",
      image_icon: "🍶"
    },
    {
      product_id: "PRD-105",
      name: "4K Action Camera",
      category: "Electronics",
      price: 319.99,
      list_price: 379.99,
      stock: 12,
      rating: 4.5,
      reviews_count: 480,
      badge: "Limited Deal",
      description: "Ultra HD 4K 60FPS sports action cam with dual touchscreens, electronic image stabilization, and waterproof housing.",
      image_icon: "📷"
    },
    {
      product_id: "PRD-106",
      name: "Mechanical Keyboard",
      category: "Computers",
      price: 139.0,
      list_price: 169.99,
      stock: 31,
      rating: 4.9,
      reviews_count: 1740,
      badge: "Aria's Choice",
      description: "Hot-swappable tactile RGB gaming keyboard with custom PBT keycaps, sound-dampening foam, and braided USB-C cable.",
      image_icon: "⌨️"
    },
    {
      product_id: "PRD-107",
      name: "Fast Wireless Charging Stand",
      category: "Electronics",
      price: 29.99,
      list_price: 39.99,
      stock: 45,
      rating: 4.6,
      reviews_count: 820,
      badge: "Express",
      description: "15W fast wireless charger stand compatible with iPhone and Android, dual-coil design for portrait and landscape viewing.",
      image_icon: "⚡"
    },
    {
      product_id: "PRD-108",
      name: "Organic Cotton Bed Sheet Set",
      category: "Home & Bedding",
      price: 59.99,
      list_price: 79.99,
      stock: 20,
      rating: 4.7,
      reviews_count: 540,
      badge: "Express",
      description: "100% GOTS certified organic cotton 400 thread count sateen sheet set. Breathable, hypoallergenic, deep pocket design.",
      image_icon: "🛏️"
    }
  ];

  const dom = {
    // Top nav & store elements
    cartBtn: document.getElementById("cartBtn"),
    cartCount: document.getElementById("cartCount"),
    productGrid: document.getElementById("productGrid"),
    deptSelect: document.getElementById("deptSelect"),
    amzSearchInput: document.getElementById("amzSearchInput"),
    amzSearchBtn: document.getElementById("amzSearchBtn"),
    heroPrompts: document.getElementById("heroPrompts"),
    ordersNavBtn: document.getElementById("ordersNavBtn"),
    ordersModal: document.getElementById("ordersModal"),
    closeOrdersModalBtn: document.getElementById("closeOrdersModalBtn"),
    ordersList: document.getElementById("ordersList"),
    cartModal: document.getElementById("cartModal"),
    closeCartModalBtn: document.getElementById("closeCartModalBtn"),
    cartModalBadge: document.getElementById("cartModalBadge"),
    cartErrorBox: document.getElementById("cartErrorBox"),
    cartEmptyState: document.getElementById("cartEmptyState"),
    cartItemsList: document.getElementById("cartItemsList"),
    cartCheckoutPanel: document.getElementById("cartCheckoutPanel"),
    cartCustomerInput: document.getElementById("cartCustomerInput"),
    cartAddressInput: document.getElementById("cartAddressInput"),
    cartSummaryCount: document.getElementById("cartSummaryCount"),
    cartSubtotal: document.getElementById("cartSubtotal"),
    cartTotal: document.getElementById("cartTotal"),
    placeCartOrderBtn: document.getElementById("placeCartOrderBtn"),
    askAriaCheckoutBtn: document.getElementById("askAriaCheckoutBtn"),
    clearCartBtn: document.getElementById("clearCartBtn"),
    cartBrowseBtn: document.getElementById("cartBrowseBtn"),
    cartEmptyAskAriaBtn: document.getElementById("cartEmptyAskAriaBtn"),
    cartSuccessView: document.getElementById("cartSuccessView"),
    cartSuccessMeta: document.getElementById("cartSuccessMeta"),
    cartSuccessOrders: document.getElementById("cartSuccessOrders"),
    cartSuccessViewOrdersBtn: document.getElementById("cartSuccessViewOrdersBtn"),
    cartSuccessTrackAriaBtn: document.getElementById("cartSuccessTrackAriaBtn"),
    cartSuccessDoneBtn: document.getElementById("cartSuccessDoneBtn"),
    toast: document.getElementById("toastNotification"),
    toastMessage: document.getElementById("toastMessage"),
    locationBtn: document.getElementById("locationBtn"),
    deliverLocation: document.getElementById("deliverLocation"),
    orderTrackLink: document.getElementById("orderTrackLink"),
    supportPoliciesLink: document.getElementById("supportPoliciesLink"),

    // Aria drawer elements
    ariaDrawer: document.getElementById("ariaDrawer"),
    openAriaBtn: document.getElementById("openAriaBtn"),
    closeAriaBtn: document.getElementById("closeAriaBtn"),
    floatingAriaPill: document.getElementById("floatingAriaPill"),
    historyToggleBtn: document.getElementById("historyToggleBtn"),
    ariaHistoryPanel: document.getElementById("ariaHistoryPanel"),
    clearAllHistoryBtn: document.getElementById("clearAllHistoryBtn"),
    historyList: document.getElementById("historyList"),
    historyEmpty: document.getElementById("historyEmpty"),
    drawerNewChatBtn: document.getElementById("drawerNewChatBtn"),
    ariaStatusBadge: document.getElementById("ariaStatusBadge"),
    ariaStatusText: document.getElementById("ariaStatusText"),
    welcome: document.getElementById("welcomeScreen"),
    suggestions: document.getElementById("suggestions"),
    messages: document.getElementById("messages"),
    errorBanner: document.getElementById("errorBanner"),
    errorText: document.getElementById("errorText"),
    retryBtn: document.getElementById("retryBtn"),
    dismissErrorBtn: document.getElementById("dismissErrorBtn"),
    form: document.getElementById("chatForm"),
    input: document.getElementById("messageInput"),
    sendBtn: document.getElementById("sendBtn"),
    charCount: document.getElementById("charCount"),
  };

  const state = {
    products: [...FALLBACK_PRODUCTS],
    activeCategory: "all",
    cart: [],
    conversations: [],
    activeId: null,
    isSending: false,
    isCheckingOut: false,
    lastCheckoutOrders: [],
    failedMessage: null,
    historyOpen: false,
    userLocation: CONFIG.defaultLocation,
  };

  /* ---------- Custom Error ---------- */

  class ApiError extends Error {
    constructor(status, message) {
      super(message);
      this.name = "ApiError";
      this.status = status;
    }
  }

  /* ---------- Utilities ---------- */

  function createId() {
    if (window.crypto && typeof window.crypto.randomUUID === "function") {
      return window.crypto.randomUUID();
    }
    return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
  }

  function nowIso() {
    return new Date().toISOString();
  }

  function formatClock(iso) {
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return "";
    return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  }

  function formatRelative(iso) {
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return "";
    const minutes = Math.round((Date.now() - date.getTime()) / 60000);
    if (minutes < 1) return "Just now";
    if (minutes < 60) return `${minutes}m ago`;
    if (minutes < 1440) return `${Math.round(minutes / 60)}h ago`;
    return date.toLocaleDateString(undefined, { month: "short", day: "numeric" });
  }

  function makeTitle(text) {
    const clean = text.replace(/\s+/g, " ").trim();
    return clean.length > 36 ? `${clean.slice(0, 36).trimEnd()}…` : clean;
  }

  const byMostRecent = (a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt));

  function showToast(message) {
    if (!dom.toast) return;
    dom.toastMessage.textContent = message;
    dom.toast.hidden = false;
    window.clearTimeout(dom.toast._timer);
    dom.toast._timer = window.setTimeout(() => {
      dom.toast.hidden = true;
    }, 2800);
  }

  /* ---------- Location Preference ---------- */

  function loadLocation() {
    try {
      const saved = localStorage.getItem(CONFIG.locationStorageKey);
      if (saved && saved.trim()) {
        state.userLocation = saved.trim();
      } else {
        state.userLocation = CONFIG.defaultLocation;
      }
    } catch {
      state.userLocation = CONFIG.defaultLocation;
    }
    if (dom.deliverLocation) {
      dom.deliverLocation.textContent = state.userLocation;
    }
  }

  function setLocation(newLocation) {
    const clean = (newLocation || "").trim();
    if (!clean) return;
    state.userLocation = clean;
    try {
      localStorage.setItem(CONFIG.locationStorageKey, clean);
    } catch {
      // Ignore
    }
    if (dom.deliverLocation) {
      dom.deliverLocation.textContent = clean;
    }
    showToast(`Delivery location set to "${clean}"`);
  }

  /* ---------- Conversation Storage ---------- */

  function loadConversations() {
    try {
      const parsed = JSON.parse(localStorage.getItem(CONFIG.storageKey) || "[]");
      if (!Array.isArray(parsed)) return [];
      return parsed.filter(
        (c) => c && typeof c.id === "string" && Array.isArray(c.messages)
      );
    } catch (e) {
      console.warn("Could not read saved conversations:", e);
      return [];
    }
  }

  function saveConversations() {
    try {
      const toSave = state.conversations.filter(
        (c) => c.messages.length > 0 || c.id === state.activeId
      );
      localStorage.setItem(CONFIG.storageKey, JSON.stringify(toSave));
    } catch (e) {
      console.warn("Could not save conversations:", e);
    }
  }

  function createConversation() {
    const timestamp = nowIso();
    const conversation = {
      id: createId(),
      title: "New conversation",
      createdAt: timestamp,
      updatedAt: timestamp,
      messages: [],
    };
    state.conversations.unshift(conversation);
    state.conversations = state.conversations.slice(0, CONFIG.maxConversations);
    return conversation;
  }

  function getConversation(id) {
    return state.conversations.find((c) => c.id === id) || null;
  }

  function getActiveConversation() {
    return getConversation(state.activeId);
  }

  /* ---------- Cart Management ---------- */

  function loadCart() {
    try {
      const parsed = JSON.parse(localStorage.getItem(CONFIG.cartStorageKey) || "[]");
      state.cart = Array.isArray(parsed)
        ? parsed.filter((item) => item && item.product_id && Number(item.quantity) > 0)
        : [];
    } catch {
      state.cart = [];
    }
    updateCartCount();
  }

  function saveCart() {
    try {
      localStorage.setItem(CONFIG.cartStorageKey, JSON.stringify(state.cart));
    } catch {
      // Ignore storage errors
    }
    updateCartCount();
  }

  function getCatalogProduct(productId) {
    return state.products.find((p) => p.product_id === productId) || null;
  }

  function getCartTotalUnits() {
    return state.cart.reduce((sum, item) => sum + Math.max(1, Number(item.quantity) || 1), 0);
  }

  function updateCartCount() {
    const total = getCartTotalUnits();
    if (dom.cartCount) dom.cartCount.textContent = total;
    if (dom.cartModalBadge) {
      dom.cartModalBadge.textContent = `${total} ${total === 1 ? "item" : "items"}`;
    }
  }

  function addToCart(product) {
    const liveProduct = getCatalogProduct(product.product_id) || product;
    const stock = Number(liveProduct.stock ?? 0);
    if (stock <= 0) {
      showToast(`"${liveProduct.name}" is currently out of stock.`);
      return;
    }

    const existing = state.cart.find((i) => i.product_id === liveProduct.product_id);
    if (existing) {
      if ((existing.quantity || 1) >= stock) {
        showToast(`Maximum available stock (${stock}) already in cart.`);
        return;
      }
      existing.quantity = (existing.quantity || 1) + 1;
    } else {
      state.cart.push({
        product_id: liveProduct.product_id,
        name: liveProduct.name,
        category: liveProduct.category,
        price: Number(liveProduct.price || 0),
        image_icon: liveProduct.image_icon || "🛍️",
        quantity: 1,
      });
    }
    saveCart();
    if (dom.cartModal && !dom.cartModal.hidden) {
      renderCartModal();
    }
    showToast(`Added 1x "${liveProduct.name}" to cart!`);
  }

  function showCartError(message) {
    if (!dom.cartErrorBox) return;
    if (!message) {
      dom.cartErrorBox.hidden = true;
      dom.cartErrorBox.textContent = "";
      return;
    }
    dom.cartErrorBox.textContent = message;
    dom.cartErrorBox.hidden = false;
  }

  function updateCartItemQty(productId, delta) {
    const idx = state.cart.findIndex((i) => i.product_id === productId);
    if (idx === -1) return;

    const item = state.cart[idx];
    const liveProduct = getCatalogProduct(productId);
    const maxStock = liveProduct ? Number(liveProduct.stock ?? 0) : 99;
    const nextQty = (Number(item.quantity) || 1) + delta;

    showCartError("");

    if (nextQty <= 0) {
      state.cart.splice(idx, 1);
      saveCart();
      renderCartModal();
      showToast(`Removed "${item.name}" from cart.`);
      return;
    }

    if (maxStock > 0 && nextQty > maxStock) {
      showToast(`Only ${maxStock} units of "${item.name}" in stock.`);
      return;
    }

    item.quantity = nextQty;
    saveCart();
    renderCartModal();
  }

  function removeFromCart(productId) {
    const item = state.cart.find((i) => i.product_id === productId);
    if (!item) return;
    state.cart = state.cart.filter((i) => i.product_id !== productId);
    showCartError("");
    saveCart();
    renderCartModal();
    showToast(`Removed "${item.name}" from cart.`);
  }

  function clearCart() {
    if (state.cart.length === 0) return;
    state.cart = [];
    showCartError("");
    saveCart();
    renderCartModal();
    showToast("Cart cleared.");
  }

  function buildCartItemElement(item) {
    const liveProduct = getCatalogProduct(item.product_id);
    const name = liveProduct ? liveProduct.name : item.name;
    const category = liveProduct ? liveProduct.category : (item.category || "Store Item");
    const unitPrice = Number(liveProduct ? liveProduct.price : item.price) || 0;
    const icon = (liveProduct && liveProduct.image_icon) || item.image_icon || "🛍️";
    const stock = liveProduct ? Number(liveProduct.stock ?? 0) : null;
    const qty = Math.max(1, Number(item.quantity) || 1);
    const lineTotal = unitPrice * qty;

    const row = document.createElement("div");
    row.className = "cart-item-row";

    const visual = document.createElement("div");
    visual.className = "cart-item-visual";
    visual.textContent = icon;

    const info = document.createElement("div");
    info.className = "cart-item-info";

    const dept = document.createElement("div");
    dept.className = "cart-item-dept";
    dept.textContent = category;

    const title = document.createElement("h3");
    title.className = "cart-item-name";
    title.textContent = name;

    const meta = document.createElement("div");
    meta.className = "cart-item-meta";
    const priceSpan = document.createElement("span");
    priceSpan.textContent = `$${unitPrice.toFixed(2)} each`;
    meta.appendChild(priceSpan);

    if (stock !== null) {
      const stockSpan = document.createElement("span");
      const lowOrOut = stock <= 0 || qty > stock;
      stockSpan.className = `cart-item-stock${lowOrOut ? " low-or-out" : ""}`;
      stockSpan.textContent =
        stock > 0 ? `· ${stock} in stock` : "· Out of stock";
      meta.appendChild(stockSpan);
    }

    const itemActions = document.createElement("div");
    itemActions.className = "cart-item-item-actions";

    const askBtn = document.createElement("button");
    askBtn.type = "button";
    askBtn.className = "cart-item-ask-btn";
    askBtn.dataset.cartAskName = name;
    askBtn.textContent = "✨ Ask Aria";

    const removeBtn = document.createElement("button");
    removeBtn.type = "button";
    removeBtn.className = "cart-item-remove-btn";
    removeBtn.dataset.cartRemoveId = item.product_id;
    removeBtn.textContent = "Remove";

    itemActions.append(askBtn, removeBtn);
    info.append(dept, title, meta, itemActions);

    const right = document.createElement("div");
    right.className = "cart-item-right";

    const subtotalEl = document.createElement("div");
    subtotalEl.className = "cart-item-subtotal";
    subtotalEl.textContent = `$${lineTotal.toFixed(2)}`;

    const qtyBox = document.createElement("div");
    qtyBox.className = "cart-qty-controls";

    const decBtn = document.createElement("button");
    decBtn.type = "button";
    decBtn.className = "cart-qty-btn";
    decBtn.dataset.cartDecId = item.product_id;
    decBtn.setAttribute("aria-label", `Decrease quantity of ${name}`);
    decBtn.textContent = "−";

    const qtyVal = document.createElement("span");
    qtyVal.className = "cart-qty-val";
    qtyVal.textContent = String(qty);

    const incBtn = document.createElement("button");
    incBtn.type = "button";
    incBtn.className = "cart-qty-btn";
    incBtn.dataset.cartIncId = item.product_id;
    incBtn.setAttribute("aria-label", `Increase quantity of ${name}`);
    incBtn.textContent = "+";
    if (stock !== null && qty >= stock) {
      incBtn.disabled = true;
    }

    qtyBox.append(decBtn, qtyVal, incBtn);
    right.append(subtotalEl, qtyBox);

    row.append(visual, info, right);
    return row;
  }

  function renderCartModal({ showSuccess = false } = {}) {
    updateCartCount();
    if (!dom.cartItemsList) return;

    if (dom.cartSuccessView) dom.cartSuccessView.hidden = !showSuccess;

    if (showSuccess) {
      if (dom.cartEmptyState) dom.cartEmptyState.hidden = true;
      dom.cartItemsList.hidden = true;
      if (dom.cartCheckoutPanel) dom.cartCheckoutPanel.hidden = true;
      return;
    }

    const hasItems = state.cart.length > 0;
    if (dom.cartEmptyState) dom.cartEmptyState.hidden = hasItems;
    dom.cartItemsList.hidden = !hasItems;
    if (dom.cartCheckoutPanel) dom.cartCheckoutPanel.hidden = !hasItems;

    dom.cartItemsList.replaceChildren();
    if (!hasItems) return;

    let subtotal = 0;
    let totalCount = 0;

    state.cart.forEach((item) => {
      const liveProduct = getCatalogProduct(item.product_id);
      const unitPrice = Number(liveProduct ? liveProduct.price : item.price) || 0;
      const qty = Math.max(1, Number(item.quantity) || 1);
      subtotal += unitPrice * qty;
      totalCount += qty;
      dom.cartItemsList.appendChild(buildCartItemElement(item));
    });

    if (dom.cartSummaryCount) dom.cartSummaryCount.textContent = String(totalCount);
    if (dom.cartSubtotal) dom.cartSubtotal.textContent = `$${subtotal.toFixed(2)}`;
    if (dom.cartTotal) dom.cartTotal.textContent = `$${subtotal.toFixed(2)}`;
    if (dom.cartAddressInput && !dom.cartAddressInput.value.trim()) {
      dom.cartAddressInput.value = state.userLocation || CONFIG.defaultLocation;
    }
  }

  function openCartModal() {
    if (!dom.cartModal) return;
    showCartError("");
    state.lastCheckoutOrders = [];
    if (dom.cartAddressInput) {
      dom.cartAddressInput.value = state.userLocation || CONFIG.defaultLocation;
    }
    renderCartModal({ showSuccess: false });
    dom.cartModal.hidden = false;
  }

  function closeCartModal() {
    if (dom.cartModal) dom.cartModal.hidden = true;
  }

  function renderCheckoutSuccess(orders, totalAmount, deliveryAddress) {
    if (!dom.cartSuccessOrders || !dom.cartSuccessMeta) return;
    dom.cartSuccessMeta.textContent =
      `Confirmed ${orders.length} simulated order(s) totaling $${Number(totalAmount).toFixed(2)} delivering to ${deliveryAddress}.`;
    dom.cartSuccessOrders.replaceChildren();

    orders.forEach((ord) => {
      const row = document.createElement("div");
      row.className = "cart-success-order-row";

      const left = document.createElement("div");
      const strongId = document.createElement("strong");
      strongId.textContent = `${ord.order_id} `;
      const itemText = document.createTextNode(
        `· ${ord.product_name} (Qty: ${ord.quantity}) — $${Number(ord.amount).toFixed(2)}`
      );
      left.append(strongId, itemText);

      const right = document.createElement("code");
      right.textContent = ord.tracking_id || "Processing";

      row.append(left, right);
      dom.cartSuccessOrders.appendChild(row);
    });

    renderCartModal({ showSuccess: true });
  }

  async function checkoutCart() {
    if (state.isCheckingOut || state.cart.length === 0) return;

    const address = (dom.cartAddressInput ? dom.cartAddressInput.value : state.userLocation).trim();
    const customerName =
      (dom.cartCustomerInput ? dom.cartCustomerInput.value : "").trim() || "Valued Customer";

    if (address.length < 3) {
      showCartError("Please enter a delivery address (at least 3 characters).");
      if (dom.cartAddressInput) dom.cartAddressInput.focus();
      return;
    }

    showCartError("");
    state.isCheckingOut = true;
    if (dom.placeCartOrderBtn) {
      dom.placeCartOrderBtn.disabled = true;
      dom.placeCartOrderBtn.textContent = "Placing Order…";
    }

    try {
      const response = await fetch(`${CONFIG.apiBase}/api/checkout`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({
          items: state.cart.map((item) => ({
            product_id: item.product_id,
            product_name: item.name,
            quantity: Math.max(1, Number(item.quantity) || 1),
          })),
          delivery_address: address,
          customer_name: customerName,
        }),
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(data.detail || "Could not place simulated order.");
      }

      setLocation(address);
      state.lastCheckoutOrders = Array.isArray(data.orders) ? data.orders : [];
      state.cart = [];
      saveCart();
      await fetchProducts();
      renderCheckoutSuccess(state.lastCheckoutOrders, data.total_amount || 0, address);
      showToast("Simulated order placed successfully!");
    } catch (err) {
      showCartError(err.message || "Checkout failed. Please try again.");
    } finally {
      state.isCheckingOut = false;
      if (dom.placeCartOrderBtn) {
        dom.placeCartOrderBtn.disabled = false;
        dom.placeCartOrderBtn.textContent = "Place Simulated Order";
      }
    }
  }

  function checkoutViaAria() {
    if (state.cart.length === 0) return;
    const address =
      (dom.cartAddressInput ? dom.cartAddressInput.value : "").trim() ||
      state.userLocation ||
      CONFIG.defaultLocation;

    const first = state.cart[0];
    const promptText =
      state.cart.length === 1
        ? `Order ${first.quantity} ${first.name} to ${address}`
        : `I want to order items from my cart (${state.cart
            .map((i) => `${i.quantity}x ${i.name}`)
            .join(", ")}) to ${address}. Can you check stock and help me place the order?`;

    closeCartModal();
    openAria(promptText);
  }

  /* ---------- Catalog Rendering ---------- */

  async function fetchProducts() {
    try {
      const res = await fetch(`${CONFIG.apiBase}/api/products`);
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data) && data.length > 0) {
          state.products = data;
        }
      }
    } catch (e) {
      console.warn("Using embedded product catalog:", e);
    }
    renderProducts();
  }

  function renderProducts(filterKeyword = "") {
    if (!dom.productGrid) return;
    dom.productGrid.replaceChildren();

    const kw = filterKeyword.toLowerCase().trim();
    const list = state.products.filter((p) => {
      const matchCat =
        state.activeCategory === "all" ||
        p.category.toLowerCase() === state.activeCategory.toLowerCase();
      if (!matchCat) return false;
      if (!kw) return true;
      return (
        p.name.toLowerCase().includes(kw) ||
        p.description.toLowerCase().includes(kw) ||
        p.category.toLowerCase().includes(kw)
      );
    });

    if (list.length === 0) {
      const empty = document.createElement("div");
      empty.className = "empty-catalog-box";
      empty.textContent = `No products found matching "${filterKeyword}". Try searching another item or ask Aria!`;
      dom.productGrid.appendChild(empty);
      return;
    }

    list.forEach((product) => {
      const card = document.createElement("article");
      card.className = "product-card-item";

      const badgeHtml = product.badge
        ? `<div class="card-badge-pill ${product.badge.toLowerCase().includes("express") ? "badge-express" : ""}">${product.badge}</div>`
        : "";

      const stockHtml =
        product.stock > 0
          ? `<span class="stock-pill in-stock">● In Stock (${product.stock} units available)</span>`
          : `<span class="stock-pill out-of-stock">● Currently Out of Stock</span>`;

      card.innerHTML = `
        ${badgeHtml}
        <div class="product-card-visual">
          <span class="product-emoji">${product.image_icon || "🛍️"}</span>
        </div>
        <div class="product-card-content">
          <span class="product-card-dept">${product.category}</span>
          <h3 class="product-card-title" title="${product.name}">${product.name}</h3>
          
          <div class="product-card-rating">
            <span class="star-symbols">★★★★★</span>
            <span class="rating-number">${product.rating || "4.8"}</span>
            <span class="rating-reviews">(${Number(product.reviews_count || 1200).toLocaleString()})</span>
          </div>

          <div class="product-card-pricing">
            <span class="currency-tag">$</span>
            <span class="price-main">${Number(product.price).toFixed(2)}</span>
            ${product.list_price ? `<span class="price-strikethrough">$${product.list_price.toFixed(2)}</span>` : ""}
          </div>

          <div class="express-delivery-row">
            <span class="express-icon">⚡</span>
            <span class="express-label">Aria Express: Free 2-Day Delivery</span>
          </div>

          ${stockHtml}

          <div class="card-action-buttons">
            <button class="btn-add-cart-action" type="button" data-add-id="${product.product_id}">
              Add to Cart
            </button>
            <button class="btn-ask-aria-action" type="button" data-ask-name="${product.name}">
              ✨ Ask Aria
            </button>
          </div>
        </div>
      `;

      dom.productGrid.appendChild(card);
    });
  }

  /* ---------- Orders Modal ---------- */

  async function showOrdersModal() {
    if (!dom.ordersModal || !dom.ordersList) return;
    dom.ordersList.innerHTML = "<p>Loading orders from demo sandbox…</p>";
    dom.ordersModal.hidden = false;

    try {
      const res = await fetch(`${CONFIG.apiBase}/api/orders`);
      const orders = res.ok ? await res.json() : [];
      dom.ordersList.replaceChildren();

      // Add sandbox disclosure banner inside orders modal
      const notice = document.createElement("div");
      notice.className = "modal-notice-banner";
      notice.innerHTML = `
        <span>ℹ️ <strong>Demo Sandbox</strong>: Order records and tickets are simulated in session memory. User chat history is saved in your browser.</span>
      `;
      dom.ordersList.appendChild(notice);

      if (!Array.isArray(orders) || orders.length === 0) {
        const noOrders = document.createElement("p");
        noOrders.textContent = "No orders on file yet. Try asking Aria: 'Order 2 water bottles to 12 Lake Road, Chennai'!";
        dom.ordersList.appendChild(noOrders);
        return;
      }

      orders.forEach((order) => {
        const item = document.createElement("div");
        item.className = "order-feed-card";

        const statusClass =
          order.order_status === "Delivered"
            ? "status-delivered"
            : order.order_status === "Processing"
            ? "status-processing"
            : order.order_status === "Cancelled"
            ? "status-cancelled"
            : "status-shipped";

        item.innerHTML = `
          <div class="order-top-row">
            <div>
              <span class="order-ref-id">Order #${order.order_id}</span>
              <span class="order-buyer"> · ${order.customer_name || "Valued Customer"}</span>
            </div>
            <span class="order-badge ${statusClass}">${order.order_status}</span>
          </div>
          <div class="order-info-grid">
            <p><strong>Item:</strong> ${order.product_name} (Qty: ${order.quantity || 1})</p>
            <p><strong>Total:</strong> $${Number(order.amount).toFixed(2)}</p>
            <p><strong>Ship to:</strong> ${order.delivery_address || "Not specified"}</p>
            ${order.tracking_id ? `<p><strong>Tracking:</strong> <code>${order.tracking_id}</code></p>` : ""}
            ${order.estimated_delivery ? `<p><strong>Est. Delivery:</strong> ${order.estimated_delivery}</p>` : ""}
          </div>
          <div class="order-control-actions">
            <button class="order-action-btn" data-order-action="track" data-id="${order.order_id}">
              🔍 Track with Aria
            </button>
            ${
              order.order_status === "Processing"
                ? `
              <button class="order-action-btn" data-order-action="cancel" data-id="${order.order_id}">
                ❌ Cancel Order
              </button>
              <button class="order-action-btn" data-order-action="address" data-id="${order.order_id}">
                📍 Change Address
              </button>
            `
                : ""
            }
            <button class="order-action-btn" data-order-action="damaged" data-id="${order.order_id}">
              ⚠️ Report Issue
            </button>
          </div>
        `;
        dom.ordersList.appendChild(item);
      });
    } catch {
      dom.ordersList.innerHTML = "<p>Could not load orders. Please try again later.</p>";
    }
  }

  function closeOrdersModal() {
    if (dom.ordersModal) dom.ordersModal.hidden = true;
  }

  /* ---------- Aria AI Assistant Drawer & Chat ---------- */

  function openAria(prefillMessage = "") {
    if (!dom.ariaDrawer) return;
    dom.ariaDrawer.classList.add("is-open");
    if (dom.floatingAriaPill) dom.floatingAriaPill.classList.add("is-hidden");

    if (prefillMessage) {
      submitMessage(prefillMessage);
    } else {
      focusInputIfDesktop();
    }
  }

  function closeAria() {
    if (!dom.ariaDrawer) return;
    dom.ariaDrawer.classList.remove("is-open");
    if (dom.floatingAriaPill) dom.floatingAriaPill.classList.remove("is-hidden");
  }

  function toggleHistoryPanel() {
    state.historyOpen = !state.historyOpen;
    if (dom.ariaHistoryPanel) {
      dom.ariaHistoryPanel.hidden = !state.historyOpen;
    }
  }

  function createAvatar(label) {
    const avatar = document.createElement("div");
    avatar.className = `copilot-msg-avatar ${label === "AI" ? "avatar-aria" : "avatar-user"}`;
    avatar.setAttribute("aria-hidden", "true");
    avatar.textContent = label;
    return avatar;
  }

  /* Step 3: Safe Markdown Rendering for Assistant messages */
  function buildMessageElement(message) {
    const isUser = message.role === "user";
    const row = document.createElement("article");
    row.className = `chat-message-row ${isUser ? "msg-from-user" : "msg-from-assistant"}`;

    const body = document.createElement("div");
    body.className = "chat-message-body";

    const bubble = document.createElement("div");
    bubble.className = "chat-bubble";

    if (isUser || typeof window.renderMarkdown !== "function") {
      // Customer messages stay plain text
      bubble.textContent = message.text;
    } else {
      // AI replies are rendered as safe formatted Markdown (bold, tables, lists, code)
      bubble.appendChild(window.renderMarkdown(message.text));
    }

    const meta = document.createElement("time");
    meta.className = "chat-timestamp";
    meta.dateTime = message.createdAt;
    meta.textContent = `${isUser ? "You" : "Aria"} · ${formatClock(message.createdAt)}`;

    body.append(bubble, meta);
    row.append(createAvatar(isUser ? "You" : "Aria"), body);
    return row;
  }

  function renderHistory() {
    if (!dom.historyList) return;
    dom.historyList.replaceChildren();

    const items = state.conversations.filter(
      (c) => c.messages.length > 0 || c.id === state.activeId
    );

    items.forEach((conversation) => {
      const item = document.createElement("li");
      item.className = "history-entry-item";
      const isActive = conversation.id === state.activeId;

      const button = document.createElement("button");
      button.type = "button";
      button.className = `history-item-btn${isActive ? " is-active" : ""}`;
      button.dataset.id = conversation.id;
      button.disabled = state.isSending && !isActive;

      const title = document.createElement("span");
      title.className = "history-item-title";
      title.textContent = conversation.title;

      const time = document.createElement("span");
      time.className = "history-item-time";
      time.textContent = formatRelative(conversation.updatedAt);

      button.append(title, time);

      // Delete Button for this individual conversation
      const deleteButton = document.createElement("button");
      deleteButton.type = "button";
      deleteButton.className = "history-item-del-btn";
      deleteButton.dataset.deleteId = conversation.id;
      deleteButton.disabled = state.isSending;
      deleteButton.title = "Delete conversation";
      deleteButton.innerHTML = `
        <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M3 6h18M8 6V4h8v2m-9 0 1 14h8l1-14M10 11v5m4-5v5"/>
        </svg>
      `;

      item.append(button, deleteButton);
      dom.historyList.appendChild(item);
    });

    if (dom.historyEmpty) {
      dom.historyEmpty.hidden = items.length > 0;
    }
  }

  function renderActiveConversation() {
    const conversation = getActiveConversation();
    if (!dom.messages) return;
    dom.messages.replaceChildren();
    if (!conversation) return;

    const hasMessages = conversation.messages.length > 0;
    if (dom.welcome) dom.welcome.hidden = hasMessages;
    dom.messages.hidden = !hasMessages;

    conversation.messages.forEach((msg) => {
      dom.messages.appendChild(buildMessageElement(msg));
    });
    scrollToBottom();
  }

  function addMessage(role, text) {
    const conversation = getActiveConversation();
    if (!conversation) return;

    const message = { id: createId(), role, text, createdAt: nowIso() };
    conversation.messages.push(message);
    conversation.updatedAt = message.createdAt;

    if (role === "user" && conversation.title === "New conversation") {
      conversation.title = makeTitle(text);
    }

    state.conversations.sort(byMostRecent);
    saveConversations();

    if (dom.welcome) dom.welcome.hidden = true;
    if (dom.messages) {
      dom.messages.hidden = false;
      dom.messages.appendChild(buildMessageElement(message));
    }
    renderHistory();
    scrollToBottom();
  }

  function showTypingIndicator() {
    hideTypingIndicator();

    const row = document.createElement("div");
    row.className = "chat-message-row msg-from-assistant message-typing";
    row.setAttribute("role", "status");

    const body = document.createElement("div");
    body.className = "chat-message-body";

    const bubble = document.createElement("div");
    bubble.className = "chat-bubble typing-bubble";
    for (let i = 0; i < 3; i++) {
      const dot = document.createElement("span");
      dot.className = "typing-dot-anim";
      bubble.appendChild(dot);
    }

    const label = document.createElement("span");
    label.className = "chat-timestamp";
    label.textContent = "Aria is verifying inventory, orders & policies…";

    body.append(bubble, label);
    row.append(createAvatar("Aria"), body);

    if (dom.messages) {
      dom.messages.appendChild(row);
      scrollToBottom();
    }
  }

  function hideTypingIndicator() {
    if (!dom.messages) return;
    dom.messages.querySelectorAll(".message-typing").forEach((el) => el.remove());
  }

  function scrollToBottom() {
    if (!dom.messages) return;
    window.requestAnimationFrame(() => {
      dom.messages.scrollTo({ top: dom.messages.scrollHeight, behavior: "smooth" });
    });
  }

  function showError(message, { retryable = false } = {}) {
    if (!dom.errorBanner) return;
    dom.errorText.textContent = message;
    if (dom.retryBtn) dom.retryBtn.hidden = !retryable;
    dom.errorBanner.hidden = false;
  }

  function hideError() {
    if (dom.errorBanner) {
      dom.errorBanner.hidden = true;
      dom.errorText.textContent = "";
    }
  }

  function extractErrorDetail(payload, status) {
    if (payload && typeof payload.detail === "string" && payload.detail.trim()) {
      return payload.detail.trim();
    }
    if (status === 503) {
      return "The AI assistant is temporarily unavailable. Please try again shortly.";
    }
    if (status === 504) {
      return "The assistant took too long to answer. Please try again.";
    }
    return "Something went wrong. Please try again.";
  }

  async function fetchAnswer(message) {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), CONFIG.requestTimeoutMs);

    try {
      const response = await fetch(`${CONFIG.apiBase}/chat`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({ message }),
        signal: controller.signal,
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new ApiError(response.status, extractErrorDetail(data, response.status));
      }
      if (typeof data.answer !== "string" || !data.answer.trim()) {
        throw new ApiError(response.status, "The assistant returned an empty response. Please retry.");
      }
      return data.answer;
    } catch (error) {
      if (error instanceof ApiError) throw error;
      if (error.name === "AbortError") {
        throw new ApiError("timeout", "The request timed out. Please retry.");
      }
      throw new ApiError("network", "Network error. Please check your connection.");
    } finally {
      window.clearTimeout(timer);
    }
  }

  async function requestAnswer(text) {
    setBusy(true);
    showTypingIndicator();

    try {
      const answer = await fetchAnswer(text);
      hideTypingIndicator();
      state.failedMessage = null;
      hideError();
      addMessage("assistant", answer);
    } catch (error) {
      hideTypingIndicator();
      state.failedMessage = text;
      showError(error.message || "Could not retrieve answer. Please try again.", {
        retryable: true,
      });
      console.error("Chat request failed:", error);
    } finally {
      setBusy(false);
      focusInputIfDesktop();
    }
  }

  async function submitMessage(text) {
    if (state.isSending) return;

    if (text.length > CONFIG.maxMessageLength) {
      showError(`Messages can be up to ${CONFIG.maxMessageLength} characters.`);
      return;
    }

    hideError();
    if (!getActiveConversation()) {
      state.activeId = createConversation().id;
    }
    addMessage("user", text);
    await requestAnswer(text);
  }

  function startNewConversation() {
    if (state.isSending) return;
    const current = getActiveConversation();
    if (!current || current.messages.length > 0) {
      state.activeId = createConversation().id;
    }
    state.failedMessage = null;
    hideError();
    saveConversations();
    renderHistory();
    renderActiveConversation();
    focusInputIfDesktop();
  }

  function switchConversation(id) {
    if (state.isSending || id === state.activeId || !getConversation(id)) return;
    state.activeId = id;
    state.failedMessage = null;
    hideError();
    renderHistory();
    renderActiveConversation();
  }

  function deleteConversation(id) {
    if (state.isSending) return;
    const conversation = getConversation(id);
    if (!conversation) return;

    const confirmed = window.confirm(
      `Delete "${conversation.title}" from your chat history?`
    );
    if (!confirmed) return;

    state.conversations = state.conversations.filter((c) => c.id !== id);
    if (state.activeId === id) {
      state.activeId = createConversation().id;
      state.failedMessage = null;
      hideError();
      renderActiveConversation();
    }
    saveConversations();
    renderHistory();
  }

  function clearAllHistory() {
    if (state.isSending) return;
    if (state.conversations.length === 0) return;

    const confirmed = window.confirm(
      "Are you sure you want to delete ALL chat history? This cannot be undone."
    );
    if (!confirmed) return;

    state.conversations = [];
    state.activeId = createConversation().id;
    state.failedMessage = null;
    hideError();
    saveConversations();
    renderHistory();
    renderActiveConversation();
  }

  function retryLastMessage() {
    if (state.isSending || !state.failedMessage) return;
    hideError();
    requestAnswer(state.failedMessage);
  }

  function autoResize() {
    if (!dom.input) return;
    dom.input.style.height = "auto";
    dom.input.style.height = `${Math.min(dom.input.scrollHeight, 160)}px`;
  }

  function updateComposerState() {
    if (!dom.input || !dom.sendBtn) return;
    const length = dom.input.value.length;
    const hasText = dom.input.value.trim().length > 0;
    dom.sendBtn.disabled = state.isSending || !hasText;
    if (dom.charCount) {
      dom.charCount.textContent = `${length} / ${CONFIG.maxMessageLength}`;
    }
  }

  function setBusy(isBusy) {
    state.isSending = isBusy;
    if (dom.sendBtn) dom.sendBtn.classList.toggle("is-loading", isBusy);
    if (dom.drawerNewChatBtn) dom.drawerNewChatBtn.disabled = isBusy;
    renderHistory();
    updateComposerState();
  }

  function focusInputIfDesktop() {
    if (dom.input && window.matchMedia("(pointer: fine)").matches) {
      dom.input.focus();
    }
  }

  async function checkHealth() {
    try {
      const res = await fetch(`${CONFIG.apiBase}/health`, { cache: "no-store" });
      if (res.ok) {
        if (dom.ariaStatusText) dom.ariaStatusText.textContent = "Online";
        if (dom.ariaStatusBadge) dom.ariaStatusBadge.dataset.state = "online";
      } else {
        throw new Error("Bad status");
      }
    } catch {
      if (dom.ariaStatusText) dom.ariaStatusText.textContent = "Standby";
      if (dom.ariaStatusBadge) dom.ariaStatusBadge.dataset.state = "offline";
    }
  }

  /* ---------- Event Bindings ---------- */

  function bindEvents() {
    // Form & Input
    if (dom.form) {
      dom.form.addEventListener("submit", (e) => {
        e.preventDefault();
        if (state.isSending) return;
        const text = dom.input.value.trim();
        if (!text) return;
        dom.input.value = "";
        autoResize();
        updateComposerState();
        submitMessage(text);
      });
    }

    if (dom.input) {
      dom.input.addEventListener("keydown", (e) => {
        if (e.key === "Enter" && !e.shiftKey) {
          e.preventDefault();
          if (dom.form) dom.form.dispatchEvent(new Event("submit"));
        }
      });
      dom.input.addEventListener("input", () => {
        autoResize();
        updateComposerState();
      });
    }

    // Hero quick prompts
    if (dom.heroPrompts) {
      dom.heroPrompts.addEventListener("click", (e) => {
        const btn = e.target.closest("button[data-prompt]");
        if (!btn) return;
        openAria(btn.dataset.prompt);
      });
    }

    // Suggestions inside Aria welcome
    if (dom.suggestions) {
      dom.suggestions.addEventListener("click", (e) => {
        const btn = e.target.closest("button[data-question]");
        if (!btn) return;
        submitMessage(btn.dataset.question);
      });
    }

    // Drawer toggles
    if (dom.openAriaBtn) dom.openAriaBtn.addEventListener("click", () => openAria());
    if (dom.closeAriaBtn) dom.closeAriaBtn.addEventListener("click", () => closeAria());
    if (dom.floatingAriaPill) dom.floatingAriaPill.addEventListener("click", () => openAria());

    // History & New Chat
    if (dom.historyToggleBtn) dom.historyToggleBtn.addEventListener("click", toggleHistoryPanel);
    if (dom.drawerNewChatBtn) dom.drawerNewChatBtn.addEventListener("click", startNewConversation);
    if (dom.clearAllHistoryBtn) dom.clearAllHistoryBtn.addEventListener("click", clearAllHistory);

    if (dom.historyList) {
      dom.historyList.addEventListener("click", (e) => {
        const delBtn = e.target.closest("button[data-delete-id]");
        if (delBtn) {
          deleteConversation(delBtn.dataset.deleteId);
          return;
        }
        const itemBtn = e.target.closest("button[data-id]");
        if (itemBtn) switchConversation(itemBtn.dataset.id);
      });
    }

    // Retry / dismiss errors
    if (dom.retryBtn) dom.retryBtn.addEventListener("click", retryLastMessage);
    if (dom.dismissErrorBtn) dom.dismissErrorBtn.addEventListener("click", hideError);

    // Department dropdown change
    if (dom.deptSelect) {
      dom.deptSelect.addEventListener("change", (e) => {
        const val = e.target.value;
        state.activeCategory = val;

        // Sync with filter category tabs
        document.querySelectorAll(".category-tab").forEach((tab) => {
          tab.classList.toggle("active", tab.dataset.category.toLowerCase() === val.toLowerCase());
        });

        // Update placeholder
        if (dom.amzSearchInput) {
          if (val === "all") {
            dom.amzSearchInput.placeholder = "Search products or ask Aria AI (e.g. 'Do you have fitness watch?')";
          } else {
            const label = e.target.options[e.target.selectedIndex].text;
            dom.amzSearchInput.placeholder = `Search in ${label} or ask Aria...`;
          }
        }

        renderProducts(dom.amzSearchInput ? dom.amzSearchInput.value : "");
      });
    }

    // Deliver to location prompt (interactive, stored in localStorage)
    if (dom.locationBtn) {
      const promptLocation = () => {
        const current = state.userLocation || CONFIG.defaultLocation;
        const newLoc = window.prompt("Enter your delivery city or postal code:", current);
        if (newLoc && newLoc.trim()) {
          setLocation(newLoc.trim());
        }
      };
      dom.locationBtn.addEventListener("click", promptLocation);
      dom.locationBtn.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          promptLocation();
        }
      });
    }

    // Catalog category tabs filtering
    document.querySelectorAll(".category-tab").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        document.querySelectorAll(".category-tab").forEach((b) => b.classList.remove("active"));
        e.currentTarget.classList.add("active");
        state.activeCategory = e.currentTarget.dataset.category;

        // Sync dropdown
        if (dom.deptSelect) {
          const matchOpt = Array.from(dom.deptSelect.options).find(
            (opt) => opt.value.toLowerCase() === state.activeCategory.toLowerCase()
          );
          dom.deptSelect.value = matchOpt ? matchOpt.value : "all";
        }

        renderProducts(dom.amzSearchInput ? dom.amzSearchInput.value : "");
      });
    });

    // Search bar
    if (dom.amzSearchBtn && dom.amzSearchInput) {
      const doSearch = () => {
        const query = dom.amzSearchInput.value.trim();
        // If query looks like a conversational question, open Aria
        if (/where|how|can|refund|order|stock|help|who|what|\?/i.test(query)) {
          openAria(query);
        } else {
          renderProducts(query);
        }
      };
      dom.amzSearchBtn.addEventListener("click", doSearch);
      dom.amzSearchInput.addEventListener("keydown", (e) => {
        if (e.key === "Enter") doSearch();
      });
      dom.amzSearchInput.addEventListener("input", () => {
        renderProducts(dom.amzSearchInput.value);
      });
    }

    // Product card actions (Add to Cart, Ask Aria)
    if (dom.productGrid) {
      dom.productGrid.addEventListener("click", (e) => {
        const addBtn = e.target.closest("button[data-add-id]");
        if (addBtn) {
          const prod = state.products.find((p) => p.product_id === addBtn.dataset.addId);
          if (prod) addToCart(prod);
          return;
        }

        const askBtn = e.target.closest("button[data-ask-name]");
        if (askBtn) {
          openAria(`Do you have ${askBtn.dataset.askName} in stock?`);
        }
      });
    }

    // Orders Modal
    if (dom.ordersNavBtn) {
      dom.ordersNavBtn.addEventListener("click", showOrdersModal);
      dom.ordersNavBtn.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          showOrdersModal();
        }
      });
    }
    if (dom.orderTrackLink) dom.orderTrackLink.addEventListener("click", (e) => {
      e.preventDefault();
      showOrdersModal();
    });
    if (dom.supportPoliciesLink) dom.supportPoliciesLink.addEventListener("click", (e) => {
      e.preventDefault();
      openAria("What is your return and refund policy?");
    });
    if (dom.closeOrdersModalBtn) dom.closeOrdersModalBtn.addEventListener("click", closeOrdersModal);
    if (dom.ordersModal) {
      dom.ordersModal.addEventListener("click", (e) => {
        if (e.target === dom.ordersModal) closeOrdersModal();
      });
    }

    // Shopping Cart Modal & Actions
    if (dom.cartBtn) {
      dom.cartBtn.addEventListener("click", openCartModal);
      dom.cartBtn.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          openCartModal();
        }
      });
    }
    if (dom.closeCartModalBtn) dom.closeCartModalBtn.addEventListener("click", closeCartModal);
    if (dom.cartModal) {
      dom.cartModal.addEventListener("click", (e) => {
        if (e.target === dom.cartModal) closeCartModal();
      });
    }
    if (dom.cartItemsList) {
      dom.cartItemsList.addEventListener("click", (e) => {
        const incBtn = e.target.closest("button[data-cart-inc-id]");
        if (incBtn) {
          updateCartItemQty(incBtn.dataset.cartIncId, 1);
          return;
        }
        const decBtn = e.target.closest("button[data-cart-dec-id]");
        if (decBtn) {
          updateCartItemQty(decBtn.dataset.cartDecId, -1);
          return;
        }
        const removeBtn = e.target.closest("button[data-cart-remove-id]");
        if (removeBtn) {
          removeFromCart(removeBtn.dataset.cartRemoveId);
          return;
        }
        const askBtn = e.target.closest("button[data-cart-ask-name]");
        if (askBtn) {
          closeCartModal();
          openAria(`Do you have ${askBtn.dataset.cartAskName} in stock?`);
        }
      });
    }
    if (dom.placeCartOrderBtn) dom.placeCartOrderBtn.addEventListener("click", checkoutCart);
    if (dom.askAriaCheckoutBtn) dom.askAriaCheckoutBtn.addEventListener("click", checkoutViaAria);
    if (dom.clearCartBtn) dom.clearCartBtn.addEventListener("click", clearCart);
    if (dom.cartBrowseBtn) {
      dom.cartBrowseBtn.addEventListener("click", () => {
        closeCartModal();
        const catalogEl = document.getElementById("catalog");
        if (catalogEl) catalogEl.scrollIntoView({ behavior: "smooth" });
      });
    }
    if (dom.cartEmptyAskAriaBtn) {
      dom.cartEmptyAskAriaBtn.addEventListener("click", () => {
        closeCartModal();
        openAria("What popular products do you recommend right now?");
      });
    }
    if (dom.cartSuccessViewOrdersBtn) {
      dom.cartSuccessViewOrdersBtn.addEventListener("click", () => {
        closeCartModal();
        showOrdersModal();
      });
    }
    if (dom.cartSuccessTrackAriaBtn) {
      dom.cartSuccessTrackAriaBtn.addEventListener("click", () => {
        const firstOrder = state.lastCheckoutOrders[0];
        closeCartModal();
        if (firstOrder && firstOrder.order_id) {
          openAria(`Where is my order ${firstOrder.order_id}?`);
        } else {
          openAria("Where is my recent order?");
        }
      });
    }
    if (dom.cartSuccessDoneBtn) dom.cartSuccessDoneBtn.addEventListener("click", closeCartModal);

    // Close modals with Escape
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        if (dom.cartModal && !dom.cartModal.hidden) closeCartModal();
        if (dom.ordersModal && !dom.ordersModal.hidden) closeOrdersModal();
      }
    });

    // Order card action delegation
    if (dom.ordersList) {
      dom.ordersList.addEventListener("click", (e) => {
        const btn = e.target.closest("button[data-order-action]");
        if (!btn) return;
        const action = btn.dataset.orderAction;
        const ordId = btn.dataset.id;
        closeOrdersModal();

        if (action === "track") {
          openAria(`Where is my order ${ordId}?`);
        } else if (action === "cancel") {
          openAria(`Cancel my order ${ordId}`);
        } else if (action === "address") {
          openAria(`Change my delivery address for ${ordId} to 15 Park Street, Kolkata`);
        } else if (action === "damaged") {
          openAria(`My order ${ordId} arrived damaged. Please help.`);
        }
      });
    }
  }

  /* ---------- Initialization ---------- */

  function init() {
    loadLocation();
    loadCart();

    state.conversations = loadConversations()
      .filter((c) => c.messages.length > 0)
      .sort(byMostRecent);

    createConversation();
    state.activeId = state.conversations[0].id;
    saveConversations();

    bindEvents();
    renderHistory();
    renderActiveConversation();
    updateComposerState();

    fetchProducts();
    checkHealth();
    window.setInterval(checkHealth, CONFIG.healthCheckIntervalMs);
  }

  document.addEventListener("DOMContentLoaded", init);
})();
