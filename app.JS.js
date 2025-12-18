// ===== APP CONFIGURATION =====
const APP_CONFIG = {
    appName: 'Inventory Manager',
    version: '1.0.0',
    localStorageKeys: {
        products: 'inventory_products_v2',
        sales: 'inventory_sales_v2',
        categories: 'inventory_categories',
        settings: 'inventory_settings'
    },
    defaultCategories: ['Electronics', 'Clothing', 'Groceries', 'Stationery', 'Other'],
    lowStockThreshold: 5
};

// ===== STATE MANAGEMENT =====
class InventoryState {
    constructor() {
        this.products = this.loadProducts();
        this.sales = this.loadSales();
        this.categories = this.loadCategories();
        this.currentView = 'products';
        this.selectedProduct = null;
    }

    loadProducts() {
        const stored = localStorage.getItem(APP_CONFIG.localStorageKeys.products);
        return stored ? JSON.parse(stored) : [];
    }

    loadSales() {
        const stored = localStorage.getItem(APP_CONFIG.localStorageKeys.sales);
        return stored ? JSON.parse(stored) : [];
    }

    loadCategories() {
        const stored = localStorage.getItem(APP_CONFIG.localStorageKeys.categories);
        return stored ? JSON.parse(stored) : APP_CONFIG.defaultCategories;
    }

    saveProducts() {
        localStorage.setItem(
            APP_CONFIG.localStorageKeys.products,
            JSON.stringify(this.products)
        );
    }

    saveSales() {
        localStorage.setItem(
            APP_CONFIG.localStorageKeys.sales,
            JSON.stringify(this.sales)
        );
    }

    saveCategories() {
        localStorage.setItem(
            APP_CONFIG.localStorageKeys.categories,
            JSON.stringify(this.categories)
        );
    }
}

// Initialize app state
const appState = new InventoryState();

// ===== UTILITY FUNCTIONS =====
const Utils = {
    formatCurrency(amount) {
        return new Intl.NumberFormat('en-US', {
            style: 'currency',
            currency: 'USD'
        }).format(amount);
    },

    formatDate(date) {
        return new Date(date).toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    },

    generateId() {
        return Date.now().toString(36) + Math.random().toString(36).substr(2);
    },

    validateProduct(product) {
        const errors = [];
        
        if (!product.name || product.name.trim().length < 2) {
            errors.push('Product name must be at least 2 characters');
        }
        
        if (product.quantity < 0 || isNaN(product.quantity)) {
            errors.push('Quantity must be a positive number');
        }
        
        if (product.price < 0 || isNaN(product.price)) {
            errors.push('Price must be a positive number');
        }
        
        if (!product.category) {
            errors.push('Category is required');
        }
        
        return errors;
    }
};

// ===== DOM ELEMENTS =====
const DOM = {
    // Dashboard elements
    totalProducts: document.getElementById('totalProducts'),
    totalSales: document.getElementById('totalSales'),
    lowStock: document.getElementById('lowStock'),
    todaySales: document.getElementById('todaySales'),
    
    // Table bodies
    productsList: document.getElementById('productsList'),
    salesList: document.getElementById('salesList'),
    
    // Forms
    addProductForm: document.getElementById('addProductForm'),
    saleForm: document.getElementById('saleForm'),
    
    // Modals
    saleModal: document.getElementById('saleModal'),
    editModal: document.getElementById('editModal'),
    
    // Inputs
    searchProduct: document.getElementById('searchProduct'),
    productName: document.getElementById('productName'),
    productQuantity: document.getElementById('productQuantity'),
    productPrice: document.getElementById('productPrice'),
    productCategory: document.getElementById('productCategory'),
    productDescription: document.getElementById('productDescription'),
    selectProduct: document.getElementById('selectProduct'),
    saleQuantity: document.getElementById('saleQuantity'),
    
    // Sale modal elements
    availableStock: document.getElementById('availableStock'),
    unitPrice: document.getElementById('unitPrice'),
    saleSubtotal: document.getElementById('saleSubtotal'),
    saleTotal: document.getElementById('saleTotal'),
    
    // Report elements
    stockSummary: document.getElementById('stockSummary'),
    topProducts: document.getElementById('topProducts'),
    salesChart: document.getElementById('salesChart'),
    
    // Date display
    currentDate: document.getElementById('currentDate'),
    lastUpdate: document.getElementById('lastUpdate')
};

// ===== PRODUCT MANAGEMENT =====
class ProductManager {
    static addProduct(productData) {
        const product = {
            id: Utils.generateId(),
            name: productData.name.trim(),
            quantity: parseInt(productData.quantity),
            price: parseFloat(productData.price),
            category: productData.category,
            description: productData.description || '',
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        };

        // Validate product
        const errors = Utils.validateProduct(product);
        if (errors.length > 0) {
            throw new Error(errors.join('\n'));
        }

        appState.products.push(product);
        appState.saveProducts();
        return product;
    }

    static updateProduct(productId, updates) {
        const index = appState.products.findIndex(p => p.id === productId);
        if (index === -1) return null;

        const updatedProduct = {
            ...appState.products[index],
            ...updates,
            updatedAt: new Date().toISOString()
        };

        appState.products[index] = updatedProduct;
        appState.saveProducts();
        return updatedProduct;
    }

    static deleteProduct(productId) {
        const index = appState.products.findIndex(p => p.id === productId);
        if (index === -1) return false;

        appState.products.splice(index, 1);
        appState.saveProducts();
        return true;
    }

    static getProduct(productId) {
        return appState.products.find(p => p.id === productId);
    }

    static searchProducts(query) {
        const searchTerm = query.toLowerCase();
        return appState.products.filter(product => 
            product.name.toLowerCase().includes(searchTerm) ||
            product.category.toLowerCase().includes(searchTerm) ||
            product.description.toLowerCase().includes(searchTerm)
        );
    }

    static getLowStockProducts() {
        return appState.products.filter(p => p.quantity <= APP_CONFIG.lowStockThreshold);
    }

    static getProductsByCategory(category) {
        return appState.products.filter(p => p.category === category);
    }
}

// ===== SALES MANAGEMENT =====
class SalesManager {
    static recordSale(saleData) {
        const product = ProductManager.getProduct(saleData.productId);
        if (!product) {
            throw new Error('Product not found');
        }

        if (saleData.quantity > product.quantity) {
            throw new Error(`Insufficient stock. Available: ${product.quantity}`);
        }

        // Update product quantity
        ProductManager.updateProduct(product.id, {
            quantity: product.quantity - saleData.quantity
        });

        // Create sale record
        const sale = {
            id: Utils.generateId(),
            productId: product.id,
            productName: product.name,
            quantity: saleData.quantity,
            unitPrice: product.price,
            total: saleData.quantity * product.price,
            date: new Date().toISOString(),
            customerInfo: saleData.customerInfo || {}
        };

        appState.sales.push(sale);
        appState.saveSales();
        return sale;
    }

    static getSalesByDateRange(startDate, endDate) {
        return appState.sales.filter(sale => {
            const saleDate = new Date(sale.date);
            return saleDate >= startDate && saleDate <= endDate;
        });
    }

    static getTotalSales() {
        return appState.sales.reduce((total, sale) => total + sale.total, 0);
    }

    static getTodaySales() {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const tomorrow = new Date(today);
        tomorrow.setDate(tomorrow.getDate() + 1);

        return appState.sales
            .filter(sale => {
                const saleDate = new Date(sale.date);
                return saleDate >= today && saleDate < tomorrow;
            })
            .reduce((total, sale) => total + sale.total, 0);
    }

    static getTopSellingProducts(limit = 5) {
        const productSales = {};
        
        appState.sales.forEach(sale => {
            if (!productSales[sale.productId]) {
                productSales[sale.productId] = {
                    name: sale.productName,
                    totalQuantity: 0,
                    totalRevenue: 0
                };
            }
            productSales[sale.productId].totalQuantity += sale.quantity;
            productSales[sale.productId].totalRevenue += sale.total;
        });

        return Object.values(productSales)
            .sort((a, b) => b.totalRevenue - a.totalRevenue)
            .slice(0, limit);
    }
}

// ===== UI RENDERING =====
class UIRenderer {
    static renderProducts(products = appState.products) {
        if (!DOM.productsList) return;

        DOM.productsList.innerHTML = products.map(product => `
            <tr class="${product.quantity <= APP_CONFIG.lowStockThreshold ? 'low-stock-row' : ''}">
                <td>${product.id.substr(-6)}</td>
                <td>
                    <strong>${product.name}</strong>
                    ${product.description ? `<br><small>${product.description}</small>` : ''}
                </td>
                <td>
                    <span class="category-badge">${product.category}</span>
                </td>
                <td>
                    <span class="${product.quantity <= APP_CONFIG.lowStockThreshold ? 'stock-warning' : ''}">
                        ${product.quantity}
                    </span>
                </td>
                <td>${Utils.formatCurrency(product.price)}</td>
                <td>${Utils.formatCurrency(product.quantity * product.price)}</td>
                <td>
                    <button class="btn-icon" onclick="editProduct('${product.id}')" title="Edit">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="btn-icon danger" onclick="deleteProduct('${product.id}')" title="Delete">
                        <i class="fas fa-trash"></i>
                    </button>
                    <button class="btn-icon success" onclick="sellProduct('${product.id}')" title="Sell">
                        <i class="fas fa-cash-register"></i>
                    </button>
                </td>
            </tr>
        `).join('');
    }

    static renderSales(sales = appState.sales.slice(-50).reverse()) {
        if (!DOM.salesList) return;

        DOM.salesList.innerHTML = sales.map(sale => `
            <tr>
                <td>${sale.id.substr(-6)}</td>
                <td>${sale.productName}</td>
                <td>${sale.quantity}</td>
                <td>${Utils.formatCurrency(sale.unitPrice)}</td>
                <td><strong>${Utils.formatCurrency(sale.total)}</strong></td>
                <td>${Utils.formatDate(sale.date)}</td>
                <td>
                    <button class="btn-icon" onclick="viewSaleDetails('${sale.id}')" title="View Details">
                        <i class="fas fa-eye"></i>
                    </button>
                    <button class="btn-icon danger" onclick="voidSale('${sale.id}')" title="Void Sale">
                        <i class="fas fa-ban"></i>
                    </button>
                </td>
            </tr>
        `).join('');
    }

    static updateDashboard() {
        if (DOM.totalProducts) {
            DOM.totalProducts.textContent = appState.products.length;
        }
        
        if (DOM.totalSales) {
            DOM.totalSales.textContent = Utils.formatCurrency(SalesManager.getTotalSales());
        }
        
        if (DOM.lowStock) {
            DOM.lowStock.textContent = ProductManager.getLowStockProducts().length;
        }
        
        if (DOM.todaySales) {
            DOM.todaySales.textContent = Utils.formatCurrency(SalesManager.getTodaySales());
        }
        
        if (DOM.lastUpdate) {
            DOM.lastUpdate.textContent = Utils.formatDate(new Date());
        }
    }

    static populateProductSelect(selectElement) {
        if (!selectElement) return;

        selectElement.innerHTML = `
            <option value="">-- Select a product --</option>
            ${appState.products
                .filter(p => p.quantity > 0)
                .map(p => `
                    <option value="${p.id}" data-price="${p.price}" data-stock="${p.quantity}">
                        ${p.name} (Stock: ${p.quantity}) - ${Utils.formatCurrency(p.price)}
                    </option>
                `).join('')}
        `;
    }

    static renderStockSummary() {
        if (!DOM.stockSummary) return;

        const categories = [...new Set(appState.products.map(p => p.category))];
        const summary = categories.map(category => {
            const productsInCategory = ProductManager.getProductsByCategory(category);
            const totalQuantity = productsInCategory.reduce((sum, p) => sum + p.quantity, 0);
            const totalValue = productsInCategory.reduce((sum, p) => sum + (p.quantity * p.price), 0);
            
            return {
                category,
                count: productsInCategory.length,
                quantity: totalQuantity,
                value: totalValue
            };
        });

        DOM.stockSummary.innerHTML = summary.map(item => `
            <div class="summary-item">
                <h4>${item.category}</h4>
                <p>Products: ${item.count}</p>
                <p>Quantity: ${item.quantity}</p>
                <p>Value: ${Utils.formatCurrency(item.value)}</p>
            </div>
        `).join('');
    }

    static renderTopProducts() {
        if (!DOM.topProducts) return;

        const topProducts = SalesManager.getTopSellingProducts(5);
        
        DOM.topProducts.innerHTML = topProducts.map((product, index) => `
            <div class="top-product-item">
                <span class="rank">${index + 1}</span>
                <div class="product-info">
                    <strong>${product.name}</strong>
                    <div class="product-stats">
                        <span>Sold: ${product.totalQuantity} units</span>
                        <span>Revenue: ${Utils.formatCurrency(product.totalRevenue)}</span>
                    </div>
                </div>
            </div>
        `).join('');
    }
}

// ===== EVENT HANDLERS =====
function setupEventListeners() {
    // Tab switching
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            const tabId = this.getAttribute('data-tab');
            switchTab(tabId);
        });
    });

    // Add product form
    if (DOM.addProductForm) {
        DOM.addProductForm.addEventListener('submit', function(e) {
            e.preventDefault();
            handleAddProduct();
        });
    }

    // Search products
    if (DOM.searchProduct) {
        DOM.searchProduct.addEventListener('input', function() {
            searchProducts(this.value);
        });
    }

    // Sale quantity changes
    if (DOM.saleQuantity) {
        DOM.saleQuantity.addEventListener('input', updateSaleSummary);
    }

    // Product selection in sale modal
    if (DOM.selectProduct) {
        DOM.selectProduct.addEventListener('change', function() {
            updateSaleProductInfo(this.value);
        });
    }
}

// ===== MAIN FUNCTIONS =====
function switchTab(tabId) {
    // Update active tab button
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.classList.remove('active');
        if (btn.getAttribute('data-tab') === tabId) {
            btn.classList.add('active');
        }
    });

    // Update active tab content
    document.querySelectorAll('.tab-content').forEach(content => {
        content.classList.remove('active');
        if (content.id === tabId + 'Tab') {
            content.classList.add('active');
        }
    });

    // Load specific data for the tab
    switch(tabId) {
        case 'products':
            loadProducts();
            break;
        case 'sales':
            loadSales();
            break;
        case 'reports':
            loadReports();
            break;
    }
}

function handleAddProduct() {
    try {
        const productData = {
            name: DOM.productName.value,
            quantity: DOM.productQuantity.value,
            price: DOM.productPrice.value,
            category: DOM.productCategory.value,
            description: DOM.productDescription.value
        };

        ProductManager.addProduct(productData);
        
        // Reset form
        DOM.addProductForm.reset();
        
        // Update UI
        UIRenderer.renderProducts();
        UIRenderer.updateDashboard();
        
        // Show success message
        showNotification('Product added successfully!', 'success');
        
        // Switch to products tab
        switchTab('products');
        
    } catch (error) {
        showNotification(error.message, 'error');
    }
}

function openNewSaleModal() {
    UIRenderer.populateProductSelect(DOM.selectProduct);
    DOM.saleModal.style.display = 'block';
    DOM.saleForm.reset();
    updateSaleSummary();
}

function closeModal() {
    DOM.saleModal.style.display = 'none';
    DOM.editModal.style.display = 'none';
}

function updateSaleProductInfo(productId) {
    if (!productId) {
        DOM.availableStock.textContent = '0';
        DOM.unitPrice.textContent = '$0.00';
        return;
    }

    const product = ProductManager.getProduct(productId);
    if (product) {
        DOM.availableStock.textContent = product.quantity;
        DOM.unitPrice.textContent = Utils.formatCurrency(product.price);
        DOM.saleQuantity.max = product.quantity;
    }
}

function updateSaleSummary() {
    const productId = DOM.selectProduct.value;
    const quantity = parseInt(DOM.saleQuantity.value) || 0;
    
    if (productId && quantity > 0) {
        const product = ProductManager.getProduct(productId);
        if (product) {
            const subtotal = quantity * product.price;
            DOM.saleSubtotal.textContent = Utils.formatCurrency(subtotal);
            DOM.saleTotal.textContent = Utils.formatCurrency(subtotal);
        }
    } else {
        DOM.saleSubtotal.textContent = '$0.00';
        DOM.saleTotal.textContent = '$0.00';
    }
}

function processSale() {
    try {
        const saleData = {
            productId: DOM.selectProduct.value,
            quantity: parseInt(DOM.saleQuantity.value)
        };

        if (!saleData.productId) {
            throw new Error('Please select a product');
        }

        if (!saleData.quantity || saleData.quantity <= 0) {
            throw new Error('Please enter a valid quantity');
        }

        const sale = SalesManager.recordSale(saleData);
        
        // Close modal
        closeModal();
        
        // Update UI
        UIRenderer.renderProducts();
        UIRenderer.renderSales();
        UIRenderer.updateDashboard();
        
        // Show success message
        showNotification(
            `Sale recorded! Total: ${Utils.formatCurrency(sale.total)}`,
            'success'
        );
        
    } catch (error) {
        showNotification(error.message, 'error');
    }
}

function editProduct(productId) {
    const product = ProductManager.getProduct(productId);
    if (!product) return;

    // Populate edit form
    // (You'll need to create an edit form similar to add form)
    
    // Show edit modal
    DOM.editModal.style.display = 'block';
    
    // Store the product ID for update
    DOM.editModal.dataset.productId = productId;
}

function deleteProduct(productId) {
    if (!confirm('Are you sure you want to delete this product?')) {
        return;
    }

    const success = ProductManager.deleteProduct(productId);
    if (success) {
        UIRenderer.renderProducts();
        UIRenderer.updateDashboard();
        showNotification('Product deleted successfully!', 'success');
    } else {
        showNotification('Failed to delete product', 'error');
    }
}

function searchProducts(query) {
    const results = ProductManager.searchProducts(query);
    UIRenderer.renderProducts(results);
}

function loadProducts() {
    UIRenderer.renderProducts();
}

function loadSales() {
    UIRenderer.renderSales();
}

function loadReports() {
    UIRenderer.renderStockSummary();
    UIRenderer.renderTopProducts();
    renderSalesChart();
}

function exportToCSV() {
    const csvContent = [
        // Headers
        ['ID', 'Name', 'Category', 'Quantity', 'Price', 'Total Value', 'Description'].join(','),
        // Data
        ...appState.products.map(p => [
            p.id,
            `"${p.name.replace(/"/g, '""')}"`,
            p.category,
            p.quantity,
            p.price,
            p.quantity * p.price,
            `"${(p.description || '').replace(/"/g, '""')}"`
        ].join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `inventory_export_${new Date().toISOString().slice(0,10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    
    showNotification('CSV export started!', 'success');
}

function backupData() {
    const backup = {
        products: appState.products,
        sales: appState.sales,
        categories: appState.categories,
        exportedAt: new Date().toISOString(),
        version: APP_CONFIG.version
    };

    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `inventory_backup_${new Date().toISOString().slice(0,10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    
    showNotification('Backup created successfully!', 'success');
}

function restoreData() {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';
    
    input.onchange = function(e) {
        const file = e.target.files[0];
        const reader = new FileReader();
        
        reader.onload = function(event) {
            try {
                const backup = JSON.parse(event.target.result);
                
                if (confirm('This will replace all current data. Continue?')) {
                    appState.products = backup.products || [];
                    appState.sales = backup.sales || [];
                    appState.categories = backup.categories || APP_CONFIG.defaultCategories;
                    
                    appState.saveProducts();
                    appState.saveSales();
                    appState.saveCategories();
                    
                    UIRenderer.renderProducts();
                    UIRenderer.renderSales();
                    UIRenderer.updateDashboard();
                    
                    showNotification('Data restored successfully!', 'success');
                }
            } catch (error) {
                showNotification('Invalid backup file', 'error');
            }
        };
        
        reader.readAsText(file);
    };
    
    input.click();
}

function showNotification(message, type = 'info') {
    // Create notification element
    const notification = document.createElement('div');
    notification.className = `notification ${type}`;
    notification.innerHTML = `
        <i class="fas fa-${type === 'success' ? 'check-circle' : 'exclamation-circle'}"></i>
        <span>${message}</span>
        <button onclick="this.parentElement.remove()">&times;</button>
    `;
    
    // Add to page
    document.body.appendChild(notification);
    
    // Auto-remove after 5 seconds
    setTimeout(() => {
        if (notification.parentElement) {
            notification.remove();
        }
    }, 5000);
}

function setCurrentDate() {
    if (DOM.currentDate) {
        const now = new Date();
        DOM.currentDate.textContent = now.toLocaleDateString('en-US', {
            weekday: 'long',
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        });
    }
}

function renderSalesChart() {
    if (!DOM.salesChart) return;
    
    const ctx = DOM.salesChart.getContext('2d');
    
    // Group sales by date (last 30 days)
    const salesByDate = {};
    const today = new Date();
    
    for (let i = 29; i >= 0; i--) {
        const date = new Date(today);
        date.setDate(date.getDate() - i);
        const dateStr = date.toISOString().slice(0, 10);
        salesByDate[dateStr] = 0;
    }
    
    appState.sales.forEach(sale => {
        const saleDate = sale.date.slice(0, 10);
        if (salesByDate[saleDate] !== undefined) {
            salesByDate[saleDate] += sale.total;
        }
    });
    
    const labels = Object.keys(salesByDate).map(date => 
        new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
    );
    const data = Object.values(salesByDate);
    
    // Destroy existing chart if it exists
    if (DOM.salesChart.chart) {
        DOM.salesChart.chart.destroy();
    }
    
    // Create new chart
    DOM.salesChart.chart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: labels,
            datasets: [{
                label: 'Daily Sales',
                data: data,
                borderColor: '#4361ee',
                backgroundColor: 'rgba(67, 97, 238, 0.1)',
                borderWidth: 2,
                fill: true,
                tension: 0.4
            }]
        },
        options: {
            responsive: true,
            plugins: {
                legend: {
                    display: true
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: {
                        callback: function(value) {
                            return '$' + value;
                        }
                    }
                }
            }
        }
    });
}

// ===== APP INITIALIZATION =====
function initApp() {
    console.log(`Initializing ${APP_CONFIG.appName} v${APP_CONFIG.version}`);
    
    // Setup event listeners
    setupEventListeners();
    
    // Set current date
    setCurrentDate();
    
    // Initial render
    UIRenderer.renderProducts();
    UIRenderer.renderSales();
    UIRenderer.updateDashboard();
    
    // Show welcome message
    setTimeout(() => {
        if (appState.products.length === 0) {
            showNotification('Welcome! Start by adding your first product.', 'info');
        }
    }, 1000);
}

// Initialize app when DOM is loaded
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initApp);
} else {
    initApp();
}

// ===== GLOBAL FUNCTIONS (accessible from HTML) =====
window.editProduct = editProduct;
window.deleteProduct = deleteProduct;
window.sellProduct = openNewSaleModal;
window.openNewSaleModal = openNewSaleModal;
window.closeModal = closeModal;
window.processSale = processSale;
window.exportToCSV = exportToCSV;
window.exportToPDF = exportToCSV; // Same as CSV for now
window.generateReport = loadReports;
window.backupData = backupData;
window.restoreData = restoreData;

window.clearData = function() {
    if (confirm('This will delete ALL data. Are you absolutely sure?')) {
        localStorage.clear();
        location.reload();
    }
};