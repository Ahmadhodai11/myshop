(function() {
    // ---------- CONFIG ----------
    const DB_BASE_URL = 'https://restaurant-6c90e-default-rtdb.firebaseio.com/';

    // ---------- GLOBAL STATE ----------
    let allProducts = [];
    let categories = [];
    let currentCategory = 'all';
    let wishlist = JSON.parse(localStorage.getItem('wishlist')) || [];
    let cart = JSON.parse(localStorage.getItem('cart')) || [];

    // DOM elements
    const hamburger = document.getElementById('hamburgerBtn');
    const sidebar = document.getElementById('sidebar');
    const overlay = document.getElementById('overlay');
    const closeSidebar = document.getElementById('closeSidebar');
    const darkModeToggle = document.getElementById('darkModeToggle');
    const cartCountSpan = document.getElementById('cartCount');
    const wishlistCountSpan = document.getElementById('wishlistCount');
    const views = {
        home: document.getElementById('home-view'),
        cart: document.getElementById('cart-view'),
        wishlist: document.getElementById('wishlist-view'),
        info: document.getElementById('info-view')
    };
    const goHomeBtn = document.getElementById('goHomeBtn');

    // ---------- UTILS ----------
    function updateCounts() {
        cartCountSpan.textContent = cart.length;
        wishlistCountSpan.textContent = wishlist.length;
    }
    updateCounts();

    // ---------- SIDEBAR ----------
    function openSidebar() { sidebar.classList.add('active'); overlay.classList.add('active'); }
    function closeSidebarFunc() { sidebar.classList.remove('active'); overlay.classList.remove('active'); }
    hamburger.addEventListener('click', openSidebar);
    closeSidebar.addEventListener('click', closeSidebarFunc);
    overlay.addEventListener('click', closeSidebarFunc);

    // Dark mode toggle (Tajik) – icon on left
    darkModeToggle.addEventListener('click', () => {
        document.body.classList.toggle('dark-mode');
        const icon = darkModeToggle.querySelector('i');
        if (document.body.classList.contains('dark-mode')) {
            icon.classList.remove('fa-moon');
            icon.classList.add('fa-sun');
            darkModeToggle.innerHTML = '<i class="fas fa-sun"></i> Реҷаи равшан';
        } else {
            icon.classList.remove('fa-sun');
            icon.classList.add('fa-moon');
            darkModeToggle.innerHTML = '<i class="fas fa-moon"></i> Реҷаи торик';
        }
        closeSidebarFunc();
    });

    // Contact link: scroll to footer
    document.getElementById('contactLink').addEventListener('click', (e) => {
        e.preventDefault();
        showView('home');
        setTimeout(() => {
            document.getElementById('mainFooter').scrollIntoView({ behavior: 'smooth' });
        }, 100);
        closeSidebarFunc();
    });

    // Navigation
    function showView(viewName) {
        Object.values(views).forEach(v => v.classList.remove('active-view'));
        views[viewName].classList.add('active-view');
        if (viewName === 'home') {
            filterAndRenderProducts();
        } else if (viewName === 'cart') {
            renderCartView();
        } else if (viewName === 'wishlist') {
            renderWishlistView();
        }
        closeSidebarFunc();
    }

    document.getElementById('cartViewLink').addEventListener('click', (e) => { e.preventDefault(); showView('cart'); });
    document.getElementById('wishlistViewLink').addEventListener('click', (e) => { e.preventDefault(); showView('wishlist'); });
    document.getElementById('infoViewLink').addEventListener('click', (e) => { e.preventDefault(); showView('info'); });
    goHomeBtn.addEventListener('click', () => showView('home'));

    // Back links (icon on left)
    document.getElementById('backToHomeFromCart').addEventListener('click', (e) => { e.preventDefault(); showView('home'); });
    document.getElementById('backToHomeFromWishlist').addEventListener('click', (e) => { e.preventDefault(); showView('home'); });
    document.getElementById('backToHomeFromInfo').addEventListener('click', (e) => { e.preventDefault(); showView('home'); });

    // Footer navigation links
    document.getElementById('footerInfoLink').addEventListener('click', (e) => { e.preventDefault(); showView('info'); });
    document.getElementById('footerContactLink').addEventListener('click', (e) => { e.preventDefault(); showView('home'); setTimeout(() => document.getElementById('mainFooter').scrollIntoView({ behavior: 'smooth' }), 100); });
    document.getElementById('footerHomeLink').addEventListener('click', (e) => { e.preventDefault(); showView('home'); });

    // ---------- FIREBASE ----------
    async function fetchData(endpoint) {
        try {
            const res = await fetch(DB_BASE_URL + endpoint + '.json');
            return await res.json();
        } catch (e) { console.error('Fetch error:', e); return null; }
    }

    function showSkeleton() {
        const grid = document.getElementById('productGrid');
        grid.innerHTML = '<div class="loading-skeleton">' + '<div class="skeleton-card"></div>'.repeat(6) + '</div>';
    }

    async function loadData() {
        showSkeleton();
        const [catsData, prodsData] = await Promise.all([ fetchData('categories'), fetchData('products') ]);
        categories = catsData ? Object.entries(catsData).map(([id, value]) => ({ id, ...value })) : [];
        allProducts = prodsData ? Object.entries(prodsData).map(([id, value]) => ({ id, ...value })) : [];
        renderCategoryButtons();
        filterAndRenderProducts();
    }

    function renderCategoryButtons() {
        const bar = document.getElementById('categoryBar');
        bar.innerHTML = '<button class="category-btn active" data-category="all">Ҳамаи маҳсулот</button>';
        categories.forEach(cat => {
            const btn = document.createElement('button');
            btn.className = 'category-btn';
            btn.dataset.category = cat.id;
            btn.textContent = cat.name;
            bar.appendChild(btn);
        });
        document.querySelectorAll('.category-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                document.querySelectorAll('.category-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                currentCategory = btn.dataset.category;
                document.getElementById('categoryTitle').innerText = 
                    currentCategory === 'all' ? 'Ҳамаи маҳсулот' : 
                    (categories.find(c => c.id === currentCategory)?.name || 'Маҳсулот');
                filterAndRenderProducts();
            });
        });
    }

    function filterAndRenderProducts() {
        const filtered = currentCategory === 'all' ? allProducts : allProducts.filter(p => p.categoryId === currentCategory);
        const grid = document.getElementById('productGrid');
        const noProducts = document.getElementById('noProducts');
        if (filtered.length === 0) {
            noProducts.style.display = 'block';
            grid.innerHTML = '';
            return;
        }
        noProducts.style.display = 'none';
        grid.innerHTML = '';
        filtered.forEach(prod => {
            const cat = categories.find(c => c.id === prod.categoryId);
            const catName = cat ? cat.name : 'Категориянашуда';
            const isWishlisted = wishlist.includes(prod.id);
            const card = document.createElement('div');
            card.className = 'product-card';
            card.innerHTML = `
                <div class="product-image"><img src="${prod.image || 'https://via.placeholder.com/300x200?text=No+Image'}" alt="${prod.name}" onerror="this.src='https://via.placeholder.com/300x200?text=Error'"></div>
                <div class="product-info">
                    <div class="product-name">${prod.name}</div>
                    <div class="product-price">${prod.price?.toLocaleString()} cомонӣ</div>
                    <span class="product-category-badge">${catName}</span>
                    <div class="product-actions">
                        <button class="add-to-cart" data-id="${prod.id}"><i class="fas fa-cart-plus"></i> Илова</button>
                        <button class="wishlist-btn ${isWishlisted ? 'active' : ''}" data-id="${prod.id}"><i class="fas fa-heart"></i></button>
                    </div>
                </div>
            `;
            grid.appendChild(card);
        });
        document.querySelectorAll('.add-to-cart').forEach(btn => {
            btn.addEventListener('click', (e) => { e.stopPropagation(); addToCart(btn.dataset.id); });
        });
        document.querySelectorAll('.wishlist-btn').forEach(btn => {
            btn.addEventListener('click', (e) => { e.stopPropagation(); toggleWishlist(btn.dataset.id, btn); });
        });
    }

    // ---------- CART & WISHLIST ACTIONS ----------
    function addToCart(productId) {
        const product = allProducts.find(p => p.id === productId);
        if (!product) return;
        const existing = cart.find(item => item.id === productId);
        if (existing) existing.quantity += 1;
        else cart.push({ ...product, quantity: 1 });
        localStorage.setItem('cart', JSON.stringify(cart));
        updateCounts();
        alert('Ба сабади харид илова шуд!');
    }

    function toggleWishlist(productId, btn) {
        if (wishlist.includes(productId)) {
            wishlist = wishlist.filter(id => id !== productId);
            btn?.classList.remove('active');
        } else {
            wishlist.push(productId);
            btn?.classList.add('active');
        }
        localStorage.setItem('wishlist', JSON.stringify(wishlist));
        updateCounts();
    }

    // ---------- RENDER CART VIEW ----------
    function renderCartView() {
        const container = document.getElementById('cartItemsContainer');
        const totalSpan = document.getElementById('cartTotal');
        const checkoutDiv = document.getElementById('checkoutForm');
        if (!cart.length) {
            container.innerHTML = '<p>Сабади хариди шумо холӣ аст.</p>';
            totalSpan.innerHTML = '';
            checkoutDiv.style.display = 'none';
            return;
        }
        let html = '';
        let total = 0;
        cart.forEach(item => {
            const itemTotal = (item.price || 0) * item.quantity;
            total += itemTotal;
            html += `
                <div class="list-item" data-id="${item.id}">
                    <img src="${item.image || 'https://via.placeholder.com/80'}" alt="${item.name}">
                    <div class="item-details">
                        <div class="item-name">${item.name}</div>
                        <div class="item-price">${item.price?.toLocaleString()} cомонӣ</div>
                        <div class="item-quantity">
                            <button class="quantity-btn" data-id="${item.id}" data-change="-1">-</button>
                            <span>${item.quantity}</span>
                            <button class="quantity-btn" data-id="${item.id}" data-change="1">+</button>
                            <button class="remove-btn" data-id="${item.id}">Нест кардан</button>
                        </div>
                    </div>
                </div>
            `;
        });
        container.innerHTML = html;
        totalSpan.innerHTML = `Ҳамагӣ: ${total.toLocaleString()} cомонӣ`;
        checkoutDiv.style.display = 'block';

        container.querySelectorAll('.quantity-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const id = btn.dataset.id;
                const change = parseInt(btn.dataset.change);
                const item = cart.find(i => i.id === id);
                if (item) {
                    item.quantity += change;
                    if (item.quantity <= 0) {
                        cart = cart.filter(i => i.id !== id);
                    }
                    localStorage.setItem('cart', JSON.stringify(cart));
                    updateCounts();
                    renderCartView();
                }
            });
        });
        container.querySelectorAll('.remove-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const id = btn.dataset.id;
                cart = cart.filter(i => i.id !== id);
                localStorage.setItem('cart', JSON.stringify(cart));
                updateCounts();
                renderCartView();
            });
        });

        document.getElementById('placeOrderBtn').onclick = placeOrder;
    }

    async function placeOrder() {
        const name = document.getElementById('customerName').value.trim();
        const phone = document.getElementById('customerPhone').value.trim();
        const address = document.getElementById('customerAddress').value.trim();
        if (!name || !phone || !address) {
            alert('Лутфан ҳамаи майдонҳоро пур кунед');
            return;
        }
        if (cart.length === 0) { alert('Сабади харид холӣ аст'); return; }
        const order = {
            customer: { name, phone, address },
            items: cart.map(i => ({ id: i.id, name: i.name, price: i.price, quantity: i.quantity })),
            total: cart.reduce((sum, i) => sum + (i.price * i.quantity), 0),
            date: new Date().toISOString()
        };
        try {
            const res = await fetch(DB_BASE_URL + 'orders.json', {
                method: 'POST',
                body: JSON.stringify(order),
                headers: { 'Content-Type': 'application/json' }
            });
            if (res.ok) {
                alert('Фармоиш бомуваффақият сабт шуд!');
                cart = [];
                localStorage.setItem('cart', JSON.stringify(cart));
                updateCounts();
                showView('home');
            } else alert('Сабти фармоиш номуваффақ буд');
        } catch (e) { alert('Хатогӣ дар сабти фармоиш'); }
    }

    // ---------- RENDER WISHLIST VIEW ----------
    function renderWishlistView() {
        const container = document.getElementById('wishlistItemsContainer');
        const wishlistProducts = allProducts.filter(p => wishlist.includes(p.id));
        if (!wishlistProducts.length) {
            container.innerHTML = '<p>Рӯйхати дӯстдоштаҳои шумо холӣ аст.</p>';
            return;
        }
        let html = '';
        wishlistProducts.forEach(prod => {
            html += `
                <div class="list-item">
                    <img src="${prod.image || 'https://via.placeholder.com/80'}" alt="${prod.name}">
                    <div class="item-details">
                        <div class="item-name">${prod.name}</div>
                        <div class="item-price">${prod.price?.toLocaleString()} cомонӣ</div>
                    </div>
                    <button class="add-to-cart-sm" data-id="${prod.id}"><i class="fas fa-cart-plus"></i> Ба сабад илова</button>
                    <button class="remove-btn" data-id="${prod.id}"><i class="fas fa-trash"></i> Нест кардан</button>
                </div>
            `;
        });
        container.innerHTML = html;
        container.querySelectorAll('.add-to-cart-sm').forEach(btn => {
            btn.addEventListener('click', () => {
                addToCart(btn.dataset.id);
            });
        });
        container.querySelectorAll('.remove-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                wishlist = wishlist.filter(id => id !== btn.dataset.id);
                localStorage.setItem('wishlist', JSON.stringify(wishlist));
                updateCounts();
                renderWishlistView();
            });
        });
    }

    // Initial load
    loadData();
    setInterval(loadData, 30000);
})();