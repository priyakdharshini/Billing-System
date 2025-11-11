// Global state
let menu = [];
let cart = [];
let currentEditingId = null;

// API base URL
const API_BASE = 'http://localhost:3000/api';

// Initialize app
document.addEventListener('DOMContentLoaded', () => {
    loadMenu();
    setupEventListeners();
    loadCartFromStorage();
    updateCartDisplay();
    // Set default year to current year
    document.getElementById('report-year').value = new Date().getFullYear();
});

// Setup event listeners
function setupEventListeners() {
    // Navigation
    document.querySelectorAll('.nav-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const page = e.target.dataset.page;
            showPage(page);
        });
    });

    // Cart buttons
    document.getElementById('pay-now-btn').addEventListener('click', handlePayNow);
    document.getElementById('print-bill-btn').addEventListener('click', handlePrintBill);
    document.getElementById('clear-cart-btn').addEventListener('click', handleClearCart);

    // Manage menu
    document.getElementById('add-item-btn').addEventListener('click', () => openItemModal());
    document.getElementById('item-form').addEventListener('submit', handleSaveItem);

    // Reports
    document.getElementById('generate-report-btn').addEventListener('click', generateReport);

    // Modal close
    document.querySelectorAll('.close').forEach(closeBtn => {
        closeBtn.addEventListener('click', (e) => {
            e.target.closest('.modal').style.display = 'none';
        });
    });

    // Close modal on outside click
    window.addEventListener('click', (e) => {
        if (e.target.classList.contains('modal')) {
            e.target.style.display = 'none';
        }
    });
}

// Show specific page
function showPage(pageName) {
    document.querySelectorAll('.page').forEach(page => {
        page.classList.remove('active');
    });
    document.querySelectorAll('.nav-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    
    document.getElementById(`${pageName}-page`).classList.add('active');
    document.querySelector(`[data-page="${pageName}"]`).classList.add('active');

    if (pageName === 'manage') {
        loadManageMenu();
    } else if (pageName === 'reports') {
        generateReport();
    }
}

// Load menu from API
async function loadMenu() {
    try {
        const response = await fetch(`${API_BASE}/menu`);
        menu = await response.json();
        displayMenu();
    } catch (error) {
        console.error('Error loading menu:', error);
        alert('Failed to load menu. Please check if server is running.');
    }
}

// Display menu items
function displayMenu() {
    const menuGrid = document.getElementById('menu-grid');
    menuGrid.innerHTML = '';

    menu.forEach(item => {
        const menuItem = document.createElement('div');
        menuItem.className = 'menu-item';
        menuItem.innerHTML = `
            <img src="${item.image}" alt="${item.name}" onerror="this.src='https://via.placeholder.com/300?text=${encodeURIComponent(item.name)}'">
            <div class="menu-item-info">
                <h3>${item.name}</h3>
                <p>${item.category}</p>
                <div class="menu-item-price">₹${item.price}</div>
            </div>
        `;
        menuItem.addEventListener('click', () => addToCart(item));
        menuGrid.appendChild(menuItem);
    });
}

// Add item to cart
function addToCart(item) {
    const existingItem = cart.find(cartItem => cartItem.id === item.id);
    
    if (existingItem) {
        existingItem.quantity += 1;
    } else {
        cart.push({
            id: item.id,
            name: item.name,
            price: item.price,
            quantity: 1
        });
    }
    
    saveCartToStorage();
    updateCartDisplay();
    showNotification(`${item.name} added to cart!`);
}

// Update cart display
function updateCartDisplay() {
    const cartItems = document.getElementById('cart-items');
    const cartTotal = document.getElementById('cart-total');
    
    cartItems.innerHTML = '';
    
    if (cart.length === 0) {
        cartItems.innerHTML = '<p style="text-align: center; color: #666; padding: 20px;">Your cart is empty</p>';
        cartTotal.textContent = '0';
        return;
    }
    
    let total = 0;
    
    cart.forEach(item => {
        const itemTotal = item.price * item.quantity;
        total += itemTotal;
        
        const cartItem = document.createElement('div');
        cartItem.className = 'cart-item';
        cartItem.innerHTML = `
            <div class="cart-item-info">
                <h4>${item.name}</h4>
                <p>₹${item.price} each</p>
            </div>
            <div class="cart-item-controls">
                <div class="quantity-controls">
                    <button class="quantity-btn" onclick="decreaseQuantity(${item.id})">-</button>
                    <span class="quantity">${item.quantity}</span>
                    <button class="quantity-btn" onclick="increaseQuantity(${item.id})">+</button>
                </div>
                <div class="item-total">₹${itemTotal.toFixed(2)}</div>
                <button class="btn btn-danger" onclick="removeFromCart(${item.id})">Remove</button>
            </div>
        `;
        cartItems.appendChild(cartItem);
    });
    
    cartTotal.textContent = total.toFixed(2);
}

// Quantity controls
function increaseQuantity(id) {
    const item = cart.find(item => item.id === id);
    if (item) {
        item.quantity += 1;
        saveCartToStorage();
        updateCartDisplay();
    }
}

function decreaseQuantity(id) {
    const item = cart.find(item => item.id === id);
    if (item && item.quantity > 1) {
        item.quantity -= 1;
        saveCartToStorage();
        updateCartDisplay();
    }
}

function removeFromCart(id) {
    cart = cart.filter(item => item.id !== id);
    saveCartToStorage();
    updateCartDisplay();
}

// Cart storage
function saveCartToStorage() {
    localStorage.setItem('cart', JSON.stringify(cart));
}

function loadCartFromStorage() {
    const savedCart = localStorage.getItem('cart');
    if (savedCart) {
        cart = JSON.parse(savedCart);
    }
}

// Handle Pay Now
async function handlePayNow() {
    if (cart.length === 0) {
        alert('Your cart is empty!');
        return;
    }
    
    const total = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    
    try {
        // Generate QR code
        const qrResponse = await fetch(`${API_BASE}/qrcode`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                amount: total,
                orderId: Date.now()
            })
        });
        
        const qrData = await qrResponse.json();
        
        // Show QR modal
        document.getElementById('qr-code-img').src = qrData.qrCode;
        document.getElementById('qr-amount').textContent = total.toFixed(2);
        document.getElementById('qr-modal').style.display = 'block';
        
        // Create order
        await createOrder();
        
    } catch (error) {
        console.error('Error processing payment:', error);
        alert('Failed to process payment. Please try again.');
    }
}

// Create order
async function createOrder() {
    try {
        const total = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
        
        await fetch(`${API_BASE}/orders`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                items: cart,
                total: total
            })
        });
        
        // Clear cart after successful order
        setTimeout(() => {
            handleClearCart();
            document.getElementById('qr-modal').style.display = 'none';
            showNotification('Payment successful! Order placed.');
        }, 3000);
        
    } catch (error) {
        console.error('Error creating order:', error);
    }
}

// Handle Print Bill
function handlePrintBill() {
    if (cart.length === 0) {
        alert('Your cart is empty!');
        return;
    }
    
    const billPrint = document.getElementById('bill-print');
    const billItems = document.getElementById('bill-items');
    const billTotal = document.getElementById('bill-total');
    const billDate = document.getElementById('bill-date');
    
    billItems.innerHTML = '';
    let total = 0;
    
    cart.forEach(item => {
        const itemTotal = item.price * item.quantity;
        total += itemTotal;
        
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${item.name}</td>
            <td>${item.quantity}</td>
            <td>₹${item.price}</td>
            <td>₹${itemTotal.toFixed(2)}</td>
        `;
        billItems.appendChild(row);
    });
    
    billTotal.textContent = total.toFixed(2);
    billDate.textContent = new Date().toLocaleString();
    
    billPrint.style.display = 'block';
    
    setTimeout(() => {
        window.print();
        billPrint.style.display = 'none';
    }, 100);
}

// Handle Clear Cart
function handleClearCart() {
    if (cart.length === 0) {
        return;
    }
    
    if (confirm('Are you sure you want to clear the cart?')) {
        cart = [];
        saveCartToStorage();
        updateCartDisplay();
        showNotification('Cart cleared!');
    }
}

// Load manage menu
async function loadManageMenu() {
    // Ensure we have fresh menu data
    try {
        const response = await fetch(`${API_BASE}/menu`);
        menu = await response.json();
    } catch (error) {
        console.error('Error loading menu:', error);
    }
    
    const manageList = document.getElementById('manage-menu-list');
    manageList.innerHTML = '';
    
    if (menu.length === 0) {
        manageList.innerHTML = '<p style="text-align: center; color: #666; padding: 20px;">No menu items. Click "Add New Item" to create one.</p>';
        return;
    }
    
    menu.forEach(item => {
        const manageItem = document.createElement('div');
        manageItem.className = 'manage-menu-item';
        manageItem.innerHTML = `
            <img src="${item.image}" alt="${item.name}" onerror="this.src='https://via.placeholder.com/100?text=${encodeURIComponent(item.name)}'">
            <div class="manage-menu-item-info">
                <h3>${item.name}</h3>
                <p>Category: ${item.category}</p>
                <p>Price: ₹${item.price}</p>
            </div>
            <div class="manage-menu-item-actions">
                <button class="btn btn-edit" onclick="editItem(${item.id})">Edit</button>
                <button class="btn btn-delete" onclick="deleteItem(${item.id})">Delete</button>
            </div>
        `;
        manageList.appendChild(manageItem);
    });
}

// Open item modal
function openItemModal(item = null) {
    const modal = document.getElementById('item-modal');
    const form = document.getElementById('item-form');
    const title = document.getElementById('modal-title');
    
    if (item) {
        title.textContent = 'Edit Menu Item';
        document.getElementById('item-id').value = item.id;
        document.getElementById('item-name').value = item.name;
        document.getElementById('item-price').value = item.price;
        document.getElementById('item-image').value = item.image;
        document.getElementById('item-category').value = item.category;
        currentEditingId = item.id;
    } else {
        title.textContent = 'Add Menu Item';
        form.reset();
        document.getElementById('item-id').value = '';
        currentEditingId = null;
    }
    
    modal.style.display = 'block';
}

// Handle save item
async function handleSaveItem(e) {
    e.preventDefault();
    
    const formData = {
        name: document.getElementById('item-name').value,
        price: parseFloat(document.getElementById('item-price').value),
        image: document.getElementById('item-image').value,
        category: document.getElementById('item-category').value
    };
    
    try {
        if (currentEditingId) {
            // Update
            await fetch(`${API_BASE}/menu/${currentEditingId}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(formData)
            });
            showNotification('Menu item updated successfully!');
        } else {
            // Create
            await fetch(`${API_BASE}/menu`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(formData)
            });
            showNotification('Menu item added successfully!');
        }
        
        document.getElementById('item-modal').style.display = 'none';
        
        // Reload menu data
        const response = await fetch(`${API_BASE}/menu`);
        menu = await response.json();
        
        // Refresh displays
        displayMenu();
        
        // If we're on manage page, refresh it
        if (document.getElementById('manage-page').classList.contains('active')) {
            await loadManageMenu();
        }
        
    } catch (error) {
        console.error('Error saving item:', error);
        alert('Failed to save menu item. Please try again.');
    }
}

// Edit item
function editItem(id) {
    const item = menu.find(item => item.id === id);
    if (item) {
        openItemModal(item);
    }
}

// Delete item
async function deleteItem(id) {
    if (!confirm('Are you sure you want to delete this item?')) {
        return;
    }
    
    try {
        await fetch(`${API_BASE}/menu/${id}`, {
            method: 'DELETE'
        });
        
        showNotification('Menu item deleted successfully!');
        
        // Reload menu data
        const response = await fetch(`${API_BASE}/menu`);
        menu = await response.json();
        
        // Refresh displays
        displayMenu();
        
        // If we're on manage page, refresh it
        if (document.getElementById('manage-page').classList.contains('active')) {
            await loadManageMenu();
        }
        
    } catch (error) {
        console.error('Error deleting item:', error);
        alert('Failed to delete menu item. Please try again.');
    }
}

// Generate sales report
async function generateReport() {
    const month = document.getElementById('report-month').value;
    const year = document.getElementById('report-year').value || new Date().getFullYear();
    
    const reportContent = document.getElementById('report-content');
    
    // Show loading state
    reportContent.innerHTML = '<p style="text-align: center; padding: 20px; color: #666;">Loading report...</p>';
    
    try {
        let url = `${API_BASE}/sales/monthly`;
        const params = new URLSearchParams();
        if (month) params.append('month', month);
        if (year) params.append('year', year);
        if (params.toString()) url += '?' + params.toString();
        
        const response = await fetch(url);
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const report = await response.json();
        
        displayReport(report);
        
    } catch (error) {
        console.error('Error generating report:', error);
        reportContent.innerHTML = `
            <div style="text-align: center; padding: 20px; color: #dc3545;">
                <p>Failed to generate report. Please try again.</p>
                <p style="font-size: 12px; color: #666;">Error: ${error.message}</p>
            </div>
        `;
    }
}

// Display report
function displayReport(report) {
    const reportContent = document.getElementById('report-content');
    
    if (!report) {
        reportContent.innerHTML = '<p style="text-align: center; padding: 20px; color: #666;">No data available.</p>';
        return;
    }
    
    reportContent.innerHTML = `
        <div class="report-summary">
            <div class="report-card">
                <h3>Total Sales</h3>
                <p>₹${report.totalSales.toFixed(2)}</p>
            </div>
            <div class="report-card">
                <h3>Total Orders</h3>
                <p>${report.totalOrders}</p>
            </div>
            <div class="report-card">
                <h3>Average Order Value</h3>
                <p>₹${report.totalOrders > 0 ? (report.totalSales / report.totalOrders).toFixed(2) : '0.00'}</p>
            </div>
        </div>
        <div class="report-orders">
            <h3>Order Details</h3>
            ${report.orders.length > 0 ? `
                <table>
                    <thead>
                        <tr>
                            <th>Order ID</th>
                            <th>Date</th>
                            <th>Items</th>
                            <th>Total</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${report.orders.map(order => `
                            <tr>
                                <td>#${order.id}</td>
                                <td>${new Date(order.date).toLocaleString()}</td>
                                <td>${order.items.map(item => `${item.name} (${item.quantity})`).join(', ')}</td>
                                <td>₹${order.total.toFixed(2)}</td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            ` : '<p style="text-align: center; padding: 20px; color: #666;">No orders found for the selected period.</p>'}
        </div>
    `;
}

// Show notification
function showNotification(message) {
    // Create a simple notification
    const notification = document.createElement('div');
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: #28a745;
        color: white;
        padding: 15px 20px;
        border-radius: 8px;
        box-shadow: 0 4px 6px rgba(0, 0, 0, 0.2);
        z-index: 10000;
        animation: slideIn 0.3s ease;
    `;
    notification.textContent = message;
    document.body.appendChild(notification);
    
    setTimeout(() => {
        notification.style.animation = 'slideOut 0.3s ease';
        setTimeout(() => notification.remove(), 300);
    }, 3000);
}

// Add CSS animations
const style = document.createElement('style');
style.textContent = `
    @keyframes slideIn {
        from {
            transform: translateX(100%);
            opacity: 0;
        }
        to {
            transform: translateX(0);
            opacity: 1;
        }
    }
    @keyframes slideOut {
        from {
            transform: translateX(0);
            opacity: 1;
        }
        to {
            transform: translateX(100%);
            opacity: 0;
        }
    }
`;
document.head.appendChild(style);

