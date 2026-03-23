let currentUser = null;
let currentRole = null;
let cart = [];
// pickup map globals
let pickupMap = null;
let pickupMarker = null;
let pickupMapInitialized = false;

function init() {
    const user = localStorage.getItem('currentUser');
    if (user) {
        currentUser = JSON.parse(user);
        currentRole = currentUser.role;
        showDashboard(currentRole);
        loadDashboardData();
    } else {
        showPage('homepage');
    }

    document.getElementById('loginForm').addEventListener('submit', handleLogin);
    document.getElementById('registerForm').addEventListener('submit', handleRegister);
    document.getElementById('pickupForm').addEventListener('submit', handlePickupSubmit);
    document.getElementById('productForm').addEventListener('submit', handleProductSubmit);

    // load products and cart count
    loadProducts();
    updateCartCount();
}

// ensure initialization once DOM is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
} else {
    init();
}

function showPage(pageId) {
    document.querySelectorAll('.page').forEach(page => {
        page.classList.remove('active');
    });
    document.getElementById(pageId).classList.add('active');
}

function showLogin(role) {
    currentRole = role;
    // reveal login secret input for restricted roles
    const loginSecret = document.getElementById('loginSecret');
    const loginSecretLabel = document.getElementById('loginSecretLabel');
    if (loginSecret && loginSecretLabel) {
        if (['ragman','company','government'].includes(role)) {
            loginSecret.classList.remove('hidden');
            loginSecretLabel.classList.remove('hidden');
        } else {
            loginSecret.classList.add('hidden');
            loginSecretLabel.classList.add('hidden');
        }
        loginSecret.value = '';
    }
    showPage('loginPage');
}

function switchAuthTab(tab) {
    const loginForm = document.getElementById('loginForm');
    const registerForm = document.getElementById('registerForm');
    const tabs = document.querySelectorAll('.auth-tab');

    tabs.forEach(t => t.classList.remove('active'));

    if (tab === 'login') {
        loginForm.classList.remove('hidden');
        registerForm.classList.add('hidden');
        tabs[0].classList.add('active');
    } else {
        loginForm.classList.add('hidden');
        registerForm.classList.remove('hidden');
        tabs[1].classList.add('active');
    }
}

// secret codes for restricted roles
const SECRET_CODES = {
    ragman: 'RAG123',
    company: 'COMP456',
    government: 'GOV789'
};

function handleLogin(e) {
    e.preventDefault();
    const email = document.getElementById('loginEmail').value.trim();
    const password = document.getElementById('loginPassword').value;
    const secret = document.getElementById('loginSecret') ? document.getElementById('loginSecret').value.trim() : '';
    const errorEl = document.getElementById('loginError');

    const users = JSON.parse(localStorage.getItem('users') || '[]');
    const user = users.find(u => u.email === email && u.password === password);

    if (user) {
        // restricted role check
        if (['ragman','company','government'].includes(user.role)) {
            if (secret !== SECRET_CODES[user.role]) {
                errorEl.textContent = 'Incorrect secret code for this role.';
                return;
            }
        }

        currentUser = user;
        currentRole = user.role;
        localStorage.setItem('currentUser', JSON.stringify(user));
        showDashboard(user.role);
        loadDashboardData();
        errorEl.textContent = '';
    } else {
        errorEl.textContent = 'Invalid email or password';
    }
}

function handleRegister(e) {
    e.preventDefault();
    const name = document.getElementById('registerName').value;
    const email = document.getElementById('registerEmail').value;
    const password = document.getElementById('registerPassword').value;
    const phone = document.getElementById('registerPhone').value;
    const role = document.getElementById('registerRole').value;
    const secret = document.getElementById('registerSecret') ? document.getElementById('registerSecret').value.trim() : '';
    const errorEl = document.getElementById('registerError');

    const users = JSON.parse(localStorage.getItem('users') || '[]');

    if (users.find(u => u.email === email)) {
        errorEl.textContent = 'Email already registered';
        return;
    }

    // restricted role secret check
    if (['ragman','company','government'].includes(role)) {
        if (secret !== SECRET_CODES[role]) {
            errorEl.textContent = 'Valid secret code required for this role.';
            return;
        }
    }

    const newUser = {
        id: Date.now(),
        name,
        email,
        password,
        phone,
        role,
        approved: true, // all users auto-approved
        createdAt: new Date().toISOString()
    };

    users.push(newUser);
    localStorage.setItem('users', JSON.stringify(users));

    // immediately log in any new user
    currentUser = newUser;
    localStorage.setItem('currentUser', JSON.stringify(newUser));
    showDashboard(role);
    loadDashboardData();

    errorEl.textContent = '';
    e.target.reset();
}

// show/hide secret input when role changes in register form
const regRoleSelect = document.getElementById('registerRole');
if (regRoleSelect) {
    regRoleSelect.addEventListener('change', function() {
        const val = this.value;
        const secretInput = document.getElementById('registerSecret');
        const secretLabel = document.getElementById('registerSecretLabel');
        if (secretInput && secretLabel) {
            if (['ragman','company','government'].includes(val)) {
                secretInput.classList.remove('hidden');
                secretLabel.classList.remove('hidden');
            } else {
                secretInput.classList.add('hidden');
                secretLabel.classList.add('hidden');
                secretInput.value = '';
            }
        }
    });
}

function showDashboard(role) {
    const dashboards = {
        citizen: 'citizenDashboard',
        ragman: 'ragmanDashboard',
        company: 'companyDashboard',
        government: 'governmentDashboard'
    };

    showPage(dashboards[role]);
    // if citizen view, ensure map is ready (section may already be active)
    if (role === 'citizen') {
        // delay slightly to allow layout
        setTimeout(initPickupMap, 100);
    }
}

function loadDashboardData() {
    if (!currentUser) return;

    switch (currentUser.role) {
        case 'citizen':
            document.getElementById('citizenName').textContent = currentUser.name;
            document.getElementById('profileName').textContent = currentUser.name;
            document.getElementById('profileEmail').textContent = currentUser.email;
            document.getElementById('profilePhone').textContent = currentUser.phone;
            loadPickups();
            loadNotifications();
            break;
        case 'ragman':
            document.getElementById('ragmanName').textContent = currentUser.name;
            document.getElementById('ragmanProfileName').textContent = currentUser.name;
            document.getElementById('ragmanProfileEmail').textContent = currentUser.email;
            document.getElementById('ragmanProfilePhone').textContent = currentUser.phone;
            loadRagmanPickups();
            break;
        case 'company':
            document.getElementById('companyName').textContent = currentUser.name;
            document.getElementById('companyProfileName').textContent = currentUser.name;
            document.getElementById('companyProfileEmail').textContent = currentUser.email;
            document.getElementById('companyProfilePhone').textContent = currentUser.phone;
            loadCompanyData();
            break;
        case 'government':
            document.getElementById('govName').textContent = currentUser.name;
            document.getElementById('govProfileName').textContent = currentUser.name;
            document.getElementById('govProfileEmail').textContent = currentUser.email;
            document.getElementById('govProfilePhone').textContent = currentUser.phone;
            loadGovData();
            break;
    }
}

function showSection(sectionId) {
    document.querySelectorAll('.content-section').forEach(section => {
        section.classList.remove('active');
    });
    document.getElementById(sectionId).classList.add('active');

    document.querySelectorAll('.nav-item').forEach(item => {
        item.classList.remove('active');
    });
    event.target.classList.add('active');

    // initialize map when schedule pickup is shown
    if (sectionId === 'schedulePickup') {
        initPickupMap();
        loadNotifications();
    }
}


function initPickupMap() {
    if (pickupMapInitialized) return;
    const mapEl = document.getElementById('pickupMap');
    if (!mapEl) return;

    // center on India by default
    pickupMap = L.map('pickupMap').setView([20.5937, 78.9629], 5);

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap contributors'
    }).addTo(pickupMap);

    pickupMap.on('click', function(e) {
        setPickupMarker(e.latlng.lat, e.latlng.lng);
    });

    pickupMapInitialized = true;
}

function setPickupMarker(lat, lng) {
    if (!pickupMap) return;
    const latlng = [lat, lng];
    if (pickupMarker) {
        pickupMarker.setLatLng(latlng);
    } else {
        pickupMarker = L.marker(latlng, {draggable:true}).addTo(pickupMap);
        pickupMarker.on('dragend', function(e) {
            const p = e.target.getLatLng();
            setPickupMarker(p.lat, p.lng);
        });
    }
    pickupMap.setView(latlng, Math.max(pickupMap.getZoom(), 13));

    // try reverse geocoding via Nominatim
    const addressEl = document.getElementById('pickupAddress');
    if (addressEl) {
        addressEl.value = `Fetching address for ${lat.toFixed(6)}, ${lng.toFixed(6)}...`;
    }

    fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}`)
        .then(r => r.json())
        .then(data => {
            const display = data && data.display_name ? data.display_name : `${lat.toFixed(6)}, ${lng.toFixed(6)}`;
            if (addressEl) addressEl.value = display + `\nCoordinates: ${lat.toFixed(6)}, ${lng.toFixed(6)}`;
        }).catch(() => {
            if (addressEl) addressEl.value = `Coordinates: ${lat.toFixed(6)}, ${lng.toFixed(6)}`;
        });
}

function useMyLocation() {
    if (!navigator.geolocation) {
        alert('Geolocation not supported in this browser.');
        return;
    }
    navigator.geolocation.getCurrentPosition(pos => {
        setPickupMarker(pos.coords.latitude, pos.coords.longitude);
    }, err => {
        alert('Unable to get your location.');
    });
}

function handlePickupSubmit(e) {
    e.preventDefault();

    const pickup = {
        id: Date.now(),
        userId: currentUser.id,
        userName: currentUser.name,
        userPhone: currentUser.phone,
        date: document.getElementById('pickupDate').value,
        time: document.getElementById('pickupTime').value,
        wasteType: document.getElementById('pickupWasteType').value,
        address: document.getElementById('pickupAddress').value,
        status: 'Scheduled',
        createdAt: new Date().toISOString()
    };

    const pickups = JSON.parse(localStorage.getItem('pickups') || '[]');
    pickups.push(pickup);
    localStorage.setItem('pickups', JSON.stringify(pickups));

    alert('Pickup scheduled successfully!');
    e.target.reset();
    loadPickups();
}

function loadPickups() {
    const pickups = JSON.parse(localStorage.getItem('pickups') || '[]');
    const userPickups = pickups.filter(p => p.userId === currentUser.id);
    const listEl = document.getElementById('pickupsList');

    if (userPickups.length === 0) {
        listEl.innerHTML = '<p style="color: var(--text-gray);">No pickups scheduled yet.</p>';
        return;
    }

    listEl.innerHTML = userPickups.map(pickup => {
        let del = '';
        if (pickup.status === 'Completed') {
            del = `<button class="btn-secondary" onclick="deletePickup(${pickup.id})">Delete</button>`;
        }
        return `
        <div class="pickup-item">
            <p><strong>Date:</strong> ${pickup.date}</p>
            <p><strong>Time:</strong> ${pickup.time}</p>
            <p><strong>Waste Type:</strong> ${pickup.wasteType}</p>
            <p><strong>Address:</strong> ${pickup.address}</p>
            <p><strong>Status:</strong> ${pickup.status}</p>
            ${del}
        </div>
    `;
    }).join('');
}

function deletePickup(id) {
    let pickups = JSON.parse(localStorage.getItem('pickups') || '[]');
    pickups = pickups.filter(p => p.id !== id);
    localStorage.setItem('pickups', JSON.stringify(pickups));
    loadPickups();
}

function loadNotifications() {
    const notes = JSON.parse(localStorage.getItem('notifications') || '{}');
    const myNotes = notes[currentUser.id] || [];
    const container = document.getElementById('notifications');
    if (!container) return;
    if (myNotes.length === 0) {
        container.innerHTML = '<p style="color: var(--text-gray);">No new messages.</p>';
    } else {
        container.innerHTML = myNotes.map(n => `<div class="notification">${n.text}</div>`).join('');
    }
    // clear after displaying
    notes[currentUser.id] = [];
    localStorage.setItem('notifications', JSON.stringify(notes));
}

function showCategoryInfo(category) {
    const info = {
        wet: {
            title: 'Wet Waste',
            description: 'Includes kitchen waste, food scraps, vegetable peels, fruit remains, tea bags, coffee grounds, and other biodegradable organic matter. Should be composted or disposed of separately.'
        },
        dry: {
            title: 'Dry Waste',
            description: 'Includes paper, cardboard, packaging materials, wood, textiles, and other non-biodegradable dry materials. Can be recycled or reused in many cases.'
        },
        recyclable: {
            title: 'Recyclable Waste',
            description: 'Includes plastic bottles, glass containers, metal cans, aluminum foil, newspapers, magazines, and electronic waste. Should be cleaned and sent to recycling facilities.'
        },
        hazardous: {
            title: 'Hazardous Waste',
            description: 'Includes batteries, paint, chemicals, medical waste, fluorescent bulbs, and electronic devices. Requires special handling and disposal at designated facilities.'
        }
    };

    const categoryInfo = document.getElementById('categoryInfo');
    const categoryTitle = document.getElementById('categoryTitle');
    const categoryDescription = document.getElementById('categoryDescription');

    categoryTitle.textContent = info[category].title;
    categoryDescription.textContent = info[category].description;
    categoryInfo.classList.remove('hidden');
}

// simple client-side simulation of AI analysis for uploaded e-waste image
function analyzeEWaste() {
    const fileInput = document.getElementById('ewasteImage');
    const resultEl = document.getElementById('analysisResult');
    resultEl.textContent = '';

    if (!fileInput || !fileInput.files || fileInput.files.length === 0) {
        resultEl.textContent = 'Please select an image first.';
        return;
    }

    const file = fileInput.files[0];
    const name = file.name.toLowerCase();
    let detected = 'unknown';

    // naive detection: if filename mentions plastic or mime type includes plastic
    if (name.includes('plastic') || /png|jpg|jpeg|gif/.test(file.type)) {
        detected = 'plastic';
    }

    if (detected === 'plastic') {
        resultEl.innerHTML = '<strong>Detected: Plastic</strong><p>Plastic waste, when disposed incorrectly, can clog drains, pollute soil and water, endanger wildlife, and contribute to microplastic buildup in the food chain. Always segregate and send plastics to appropriate recyclers.</p>';
    } else {
        resultEl.innerHTML = `<strong>Detected: ${detected}</strong><p>Make sure to dispose of this material according to local guidelines to avoid environmental harm.</p>`;
    }
}

function loadRagmanPickups() {
    const pickups = JSON.parse(localStorage.getItem('pickups') || '[]');
    // show all not-yet-completed pickups, sorted by date/time
    const pending = pickups
        .filter(p => p.status !== 'Completed')
        .sort((a,b) => {
            if (a.date !== b.date) return a.date.localeCompare(b.date);
            return a.time.localeCompare(b.time);
        });
    const listEl = document.getElementById('ragmanPickupsList');

    if (pending.length === 0) {
        listEl.innerHTML = '<div class="card"><p style="color: var(--text-gray);">No pickups available.</p></div>';
        return;
    }

    listEl.innerHTML = pending.map(pickup => {
        let action = '';
        if (pickup.status === 'Scheduled') {
            action = `<button class="btn-primary" onclick="acceptPickup(${pickup.id})">Accept</button> ` +
                     `<button class="btn-secondary" onclick="rejectPickup(${pickup.id})">Reject</button>`;
        } else if (pickup.status === 'Accepted') {
            action = `<button class="btn-secondary" onclick="completePickup(${pickup.id})">Completed</button>`;
        }
        return `
        <div class="pickup-item">
            <p><strong>Date:</strong> ${pickup.date}</p>
            <p><strong>Customer:</strong> ${pickup.userName}</p>
            <p><strong>Contact:</strong> ${pickup.userPhone || 'N/A'}</p>
            <p><strong>Time:</strong> ${pickup.time}</p>
            <p><strong>Waste Type:</strong> ${pickup.wasteType}</p>
            <p><strong>Address:</strong> ${pickup.address}</p>
            <p><strong>Status:</strong> ${pickup.status}</p>
            ${action}
        </div>
    `;
    }).join('');
}

// ragman action helpers
function acceptPickup(id) {
    updatePickupStatus(id, 'Accepted');
}

function rejectPickup(id) {
    updatePickupStatus(id, 'Rejected');
}

function completePickup(id) {
    updatePickupStatus(id, 'Completed');
}

function updatePickupStatus(id, newStatus) {
    const pickups = JSON.parse(localStorage.getItem('pickups') || '[]');
    const pickup = pickups.find(p => p.id === id);
    if (!pickup) return;
    pickup.status = newStatus;
    localStorage.setItem('pickups', JSON.stringify(pickups));
    let notifText = `Your pickup on ${pickup.date} at ${pickup.time} has been ${newStatus.toLowerCase()} by ragman.`;
    if (newStatus === 'Rejected') {
        notifText = `Your pickup on ${pickup.date} at ${pickup.time} was rejected by ragman.`;
    }
    addNotification(pickup.userId, notifText);
    const msgEl = document.getElementById('ragmanMessage');
    if (msgEl) {
        msgEl.textContent = `Pickup ${newStatus.toLowerCase()}.`;
        setTimeout(() => { msgEl.textContent = ''; }, 3000);
    }
    loadRagmanPickups();
}

function addNotification(userId, text) {
    const notes = JSON.parse(localStorage.getItem('notifications') || '{}');
    if (!notes[userId]) notes[userId] = [];
    notes[userId].push({ text, time: new Date().toISOString() });
    localStorage.setItem('notifications', JSON.stringify(notes));
}

function showCitizenRoute() {
    const pickups = JSON.parse(localStorage.getItem('pickups') || '[]')
        .filter(p => p.userId === currentUser.id && p.status !== 'Completed');
    renderRouteMap(pickups, 'citizenRouteMap');
}

function optimizeRoute() {
    const pickups = JSON.parse(localStorage.getItem('pickups') || '[]');
    const today = new Date().toISOString().split('T')[0];
    const todayPickups = pickups.filter(p => p.date === today);

    const sorted = todayPickups.sort((a, b) => {
        const timeA = a.time.split('-')[0];
        const timeB = b.time.split('-')[0];
        return timeA.localeCompare(timeB);
    });

    const routeList = document.getElementById('routeList');
    routeList.innerHTML = sorted.map((pickup, index) => `
        <div class="pickup-item">
            <p><strong>Stop ${index + 1}:</strong> ${pickup.address}</p>
            <p><strong>Time:</strong> ${pickup.time}</p>
            <p><strong>Waste Type:</strong> ${pickup.wasteType}</p>
        </div>
    `).join('');

    document.getElementById('optimizedRoute').classList.remove('hidden');
}

function handleProductSubmit(e) {
    e.preventDefault();

    const product = {
        id: Date.now(),
        companyId: currentUser.id,
        companyName: currentUser.name,
        name: document.getElementById('productName').value,
        price: parseFloat(document.getElementById('productPrice').value),
        category: document.getElementById('productCategory').value,
        description: document.getElementById('productDescription').value,
        createdAt: new Date().toISOString()
    };

    const products = JSON.parse(localStorage.getItem('products') || '[]');
    products.push(product);
    localStorage.setItem('products', JSON.stringify(products));

    alert('Product added successfully!');
    e.target.reset();
    loadCompanyProducts();
    loadProducts();
}

function loadProducts() {
    let products = JSON.parse(localStorage.getItem('products') || '[]');
    const listEl = document.getElementById('productsList');

    if (!listEl) return;

    if (products.length === 0) {
        // create some sample offerings so marketplace is never empty
        products = [
            { id: Date.now()+1, companyId: 0, companyName: 'Green Co', name: 'Recycled Bag', price: 129.99, description: 'Durable bag made from recycled plastic.', category:'Eco Products', createdAt: new Date().toISOString() },
            { id: Date.now()+2, companyId: 0, companyName: 'Green Co', name: 'Organic Compost', price: 59.50, description: 'Rich compost made from wet waste.', category:'Compost', createdAt: new Date().toISOString() },
            { id: Date.now()+3, companyId: 0, companyName: 'Green Co', name: 'Recycled Paper Pack', price: 89.00, description: '100-sheet pack of recycled paper.', category:'Recycled Paper', createdAt: new Date().toISOString() },
            { id: Date.now()+4, companyId: 0, companyName: 'Green Co', name: 'Eco Mug', price: 199.99, description: 'Ceramic mug made from sustainable materials.', category:'Eco Products', createdAt: new Date().toISOString() }
        ];
        localStorage.setItem('products', JSON.stringify(products));
    }

    listEl.innerHTML = products.map(product => `
        <div class="product-card">
            <div class="product-img" style="background-image:url('${product.image || ('https://source.unsplash.com/collection/190727/400x300?sig=' + product.id)}')"></div>
            <div class="product-info">
                <h3>${product.name}</h3>
                <p>${product.description}</p>
                <p class="product-price">₹${product.price.toFixed(2)}</p>
                <button class="btn-small btn-add" onclick="addToCart(${product.id})">Add to Cart</button>
            </div>
        </div>
    `).join('');
}

function loadCompanyProducts() {
    const products = JSON.parse(localStorage.getItem('products') || '[]');
    const companyProducts = products.filter(p => p.companyId === currentUser.id);
    const listEl = document.getElementById('companyProductsList');

    if (companyProducts.length === 0) {
        listEl.innerHTML = '<p style="color: var(--text-gray);">No products added yet.</p>';
        return;
    }

    listEl.innerHTML = companyProducts.map(product => `
        <div class="product-card">
            <div class="product-img" style="background-image:url('${product.image || ('https://source.unsplash.com/collection/190727/400x300?sig=' + product.id)}')"></div>
            <div class="product-info">
                <h3>${product.name}</h3>
                <p>${product.description}</p>
                <p class="product-price">₹${product.price.toFixed(2)}</p>
                <button class="btn-small btn-delete" onclick="deleteProduct(${product.id})">Delete</button>
            </div>
        </div>
    `).join('');
}

function deleteProduct(productId) {
    const products = JSON.parse(localStorage.getItem('products') || '[]');
    const filtered = products.filter(p => p.id !== productId);
    localStorage.setItem('products', JSON.stringify(filtered));
    loadCompanyProducts();
    loadProducts();
}

function loadCompanyData() {
    loadCompanyProducts();

    const pickups = JSON.parse(localStorage.getItem('pickups') || '[]');
    const wasteCounts = {
        'Wet Waste': 0,
        'Dry Waste': 0,
        'Recyclable': 0,
        'Hazardous': 0
    };    // add table of all pickups
    const tableEl = document.getElementById('allPickupsTable');
    if (tableEl) {
        if (pickups.length === 0) {
            tableEl.innerHTML = '<tr><td colspan="5" style="color:var(--text-gray)">No pickups recorded.</td></tr>';
        } else {
            tableEl.innerHTML = pickups.map(p => `<tr>
                <td>${p.date}</td>
                <td>${p.time}</td>
                <td>${p.userName}</td>
                <td>${p.address}</td>
                <td>${p.status}</td>
            </tr>`).join('');
        }
    }
    pickups.forEach(pickup => {
        if (wasteCounts.hasOwnProperty(pickup.wasteType)) {
            wasteCounts[pickup.wasteType]++;
        }
    });

    document.getElementById('wetWasteCount').textContent = wasteCounts['Wet Waste'];
    document.getElementById('dryWasteCount').textContent = wasteCounts['Dry Waste'];
    document.getElementById('recyclableCount').textContent = wasteCounts['Recyclable'];
    document.getElementById('hazardousCount').textContent = wasteCounts['Hazardous'];

    renderWasteChart('wasteChart', wasteCounts);
}

function loadGovData() {
    const users = JSON.parse(localStorage.getItem('users') || '[]');
    const pickups = JSON.parse(localStorage.getItem('pickups') || '[]');
    const products = JSON.parse(localStorage.getItem('products') || '[]');
    const pendingUsers = users.filter(u => !u.approved && u.role !== 'citizen');

    document.getElementById('totalUsers').textContent = users.length;
    document.getElementById('totalPickups').textContent = pickups.length;
    document.getElementById('totalProducts').textContent = products.length;
    document.getElementById('pendingApprovals').textContent = pendingUsers.length;

    loadApprovals();

    const wasteCounts = {
        'Wet Waste': 0,
        'Dry Waste': 0,
        'Recyclable': 0,
        'Hazardous': 0
    };

    pickups.forEach(pickup => {
        if (wasteCounts.hasOwnProperty(pickup.wasteType)) {
            wasteCounts[pickup.wasteType]++;
        }
    });

    renderWasteChart('govWasteChart', wasteCounts);

    // populate pickup table for government monitoring
    const tableEl = document.getElementById('allPickupsTable');
    if (tableEl) {
        if (pickups.length === 0) {
            tableEl.innerHTML = '<tr><td colspan="5" style="color:var(--text-gray)">No pickups recorded.</td></tr>';
        } else {
            tableEl.innerHTML = pickups.map(p => `<tr>
                <td>${p.date}</td>
                <td>${p.time}</td>
                <td>${p.userName}</td>
                <td>${p.address}</td>
                <td>${p.status}</td>
            </tr>`).join('');
        }
    }
}

function loadApprovals() {
    const users = JSON.parse(localStorage.getItem('users') || '[]');
    const pendingUsers = users.filter(u => !u.approved && u.role !== 'citizen');
    const listEl = document.getElementById('approvalsList');

    if (pendingUsers.length === 0) {
        listEl.innerHTML = '<div class="card"><p style="color: var(--text-gray);">No pending approvals.</p></div>';
        return;
    }

    listEl.innerHTML = pendingUsers.map(user => `
        <div class="approval-item">
            <div class="approval-info">
                <h4>${user.name}</h4>
                <p>Email: ${user.email}</p>
                <p>Role: ${user.role}</p>
            </div>
            <div class="approval-actions">
                <button class="btn-approve" onclick="approveUser(${user.id})">Approve</button>
            </div>
        </div>
    `).join('');
}

function approveUser(userId) {
    const users = JSON.parse(localStorage.getItem('users') || '[]');
    const user = users.find(u => u.id === userId);
    if (user) {
        user.approved = true;
        localStorage.setItem('users', JSON.stringify(users));
        alert(`User ${user.name} has been approved!`);
        loadApprovals();
        loadGovData();
    }
}

function renderWasteChart(containerId, wasteCounts) {
    const container = document.getElementById(containerId);
    const total = Object.values(wasteCounts).reduce((a, b) => a + b, 0);

    if (total === 0) {
        container.innerHTML = '<p style="color: var(--text-gray);">No data available yet.</p>';
        return;
    }

    container.innerHTML = Object.entries(wasteCounts).map(([type, count]) => {
        const percentage = (count / total) * 100;
        return `
            <div class="chart-bar">
                <div class="chart-label">
                    <span>${type}</span>
                    <span>${count} (${percentage.toFixed(1)}%)</span>
                </div>
                <div class="bar" style="width: ${percentage}%"></div>
            </div>
        `;
    }).join('');
}

function addToCart(productId) {
    const products = JSON.parse(localStorage.getItem('products') || '[]');
    const product = products.find(p => p.id === productId);

    if (product) {
        cart.push(product);
        localStorage.setItem('cart', JSON.stringify(cart));
        updateCartCount();
        alert('Product added to cart!');
    }
}

function updateCartCount() {
    cart = JSON.parse(localStorage.getItem('cart') || '[]');
    const countEl = document.getElementById('cartCount');
    if (countEl) {
        countEl.textContent = cart.length;
    }
}

function showCart() {
    cart = JSON.parse(localStorage.getItem('cart') || '[]');
    const modal = document.getElementById('cartModal');
    const cartItems = document.getElementById('cartItems');
    const cartTotal = document.getElementById('cartTotal');

    if (cart.length === 0) {
        cartItems.innerHTML = '<p style="color: var(--text-gray);">Your cart is empty.</p>';
        cartTotal.textContent = '₹0.00';
    } else {
        const total = cart.reduce((sum, item) => sum + item.price, 0);

        cartItems.innerHTML = cart.map((item, index) => `
            <div class="cart-item">
                <div>
                    <h4>${item.name}</h4>
                    <p>₹${item.price.toFixed(2)}</p>
                </div>
                <button class="btn-small btn-delete" onclick="removeFromCart(${index})">Remove</button>
            </div>
        `).join('');

        cartTotal.textContent = '₹' + total.toFixed(2);
    }

    modal.classList.add('active');
}

function closeCart() {
    document.getElementById('cartModal').classList.remove('active');
}

function removeFromCart(index) {
    cart.splice(index, 1);
    localStorage.setItem('cart', JSON.stringify(cart));
    updateCartCount();
    showCart();
}

function checkout() {
    if (cart.length === 0) {
        alert('Your cart is empty!');
        return;
    }

    alert('Order placed successfully! Thank you for shopping eco-friendly products.');
    cart = [];
    localStorage.setItem('cart', JSON.stringify(cart));
    updateCartCount();
    closeCart();
}


function logout() {
    localStorage.removeItem('currentUser');
    currentUser = null;
    currentRole = null;
    showPage('homepage');
}

function scrollToRoles() {
    const el = document.querySelector('.role-section');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
}

function redirectToDashboards() {
    // client-side redirect to the standalone dashboards page
    // prefer dashboard.html (fallback to dashboards.html)
    const target = 'dashboard.html';
    window.location.href = target;
}

/* Assistant (canned guidance only) */
function toggleAssistant() {
    const win = document.querySelector('.assistant-window');
    if (!win) return;
    win.classList.toggle('hidden');
    const input = document.getElementById('assistantInput');
    if (!win.classList.contains('hidden') && input) input.focus();
}

function assistantSuggest(text) {
    const input = document.getElementById('assistantInput');
    if (!input) return;
    input.value = text;
    assistantSendMessage();
}

function assistantSendMessage() {
    const input = document.getElementById('assistantInput');
    if (!input) return;
    const text = input.value.trim();
    if (!text) return;

    const container = document.getElementById('assistantMessages');
    container.innerHTML += `<div class="assistant-user">${escapeHtml(text)}</div>`;

    let response = '';
    const msg = text.toLowerCase();

    if (msg.includes('schedule') || msg.includes('pickup')) {
        response = 'To schedule a pickup: open your dashboard (Common People), go to "Schedule Pickup", choose a date/time, select waste type, add address, and submit.';
    } else if (msg.includes('register') || msg.includes('signup')) {
        response = 'To register: click your role on the homepage, open the "Register" tab, fill in details and submit. Non-citizen roles require admin approval.';
    } else if (msg.includes('market') || msg.includes('product') || msg.includes('cart')) {
        response = 'Marketplace: visit the Marketplace from your dashboard to browse products. Add items to cart and checkout to place an order.';
    } else if (msg.includes('role') || msg.includes('dashboard')) {
        response = 'Dashboards: choose a role (Common People, Ragman, Recycling Company, Government) to access specific tools like pickups, routes, marketplace management, and analytics.';
    } else if (msg.includes('profile') || msg.includes('account')) {
        response = 'Profile: update your name, email, and phone in the Profile section. Use Logout to switch accounts.';
    } else {
        response = 'I can help with scheduling pickups, registration, marketplace usage, and dashboards. Try: "How do I schedule a pickup?"';
    }

    setTimeout(() => {
        container.innerHTML += `<div class="assistant-bot">${escapeHtml(response)}</div>`;
        container.scrollTop = container.scrollHeight;
    }, 300);

    input.value = '';
    container.scrollTop = container.scrollHeight;
}

function escapeHtml(str) {
    return str.replace(/[&<>"']/g, function (c) {
        return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":"&#39;"}[c];
    });
}

// Online Mart removed — helper functions deleted

window.onclick = function(event) {
    const modal = document.getElementById('cartModal');
    if (event.target === modal) {
        closeCart();
    }
}

document.addEventListener('DOMContentLoaded', init);

// Footer subscription handler
function subscribeFooter() {
    const email = document.getElementById('footerEmail');
    if (!email) return;
    const val = (email.value || '').trim();
    if (!val) {
        alert('Please enter a valid email');
        return;
    }
    // store subscription locally (simple client-side behavior)
    const subs = JSON.parse(localStorage.getItem('subscriptions') || '[]');
    subs.push({ email: val, createdAt: new Date().toISOString() });
    localStorage.setItem('subscriptions', JSON.stringify(subs));
    alert('Thanks! You are subscribed.');
    email.value = '';
}
