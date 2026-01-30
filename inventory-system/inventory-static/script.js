
const API_URL = 'http://localhost:3000/api';

// State
let items = [];
let categories = [];

// Initialization
document.addEventListener('DOMContentLoaded', async () => {
    await Promise.all([loadItems(), loadCategories()]);
    handleRouting();
    
    // Global click listener for modal closing
    window.onclick = function(event) {
        const modal = document.getElementById('category-modal');
        if (event.target == modal) {
            closeCategoryModal();
        }
    }
});

window.addEventListener('hashchange', handleRouting);

// Data Management
async function loadItems() {
    try {
        const response = await fetch(`${API_URL}/items`);
        if (!response.ok) throw new Error('Failed to fetch items');
        items = await response.json();
    } catch (e) {
        console.error('Error loading items:', e);
        items = [];
    }
}

async function loadCategories() {
    try {
        const response = await fetch(`${API_URL}/categories`);
        if (!response.ok) throw new Error('Failed to fetch categories');
        categories = await response.json();
    } catch (e) {
        console.error('Error loading categories:', e);
        categories = [];
    }
}

function getCategories() {
    // Default categories if none exist
    if (categories.length === 0) {
        return ['Electronics', 'Furniture', 'Stationery', 'IT Equipment', 'Vehicles'];
    }
    return categories;
}

// Routing
function navigateTo(view, params = null) {
    if (params) {
        window.location.hash = `${view}?${new URLSearchParams(params).toString()}`;
    } else {
        window.location.hash = view;
    }
}

function handleRouting() {
    const hash = window.location.hash.slice(1) || 'dashboard';
    const [view, paramString] = hash.split('?');
    const params = new URLSearchParams(paramString);

    // Update nav active state
    document.querySelectorAll('.nav-btn').forEach(btn => {
        btn.classList.remove('active');
        if (btn.getAttribute('onclick').includes(view)) {
            btn.classList.add('active');
        }
    });

    switch (view) {
        case 'dashboard':
            renderDashboard();
            break;
        case 'add-item':
            renderAddItem();
            break;
        case 'edit-item':
            renderEditItem(params.get('id'));
            break;
        case 'item-detail':
            renderItemDetail(params.get('id'));
            break;
        case 'stock':
            renderStock();
            break;
        case 'category-detail':
            renderCategoryDetail(decodeURIComponent(params.get('category')));
            break;
        case 'transactions':
            renderTransactionsView();
            break;
        default:
            renderDashboard();
    }
}

// View Rendering
function getAvailableStock(itemName) {
    return items.filter(i => i.name === itemName && ['Received', 'Returned'].includes(i.status)).length;
}

function renderDashboard() {
    const mainContent = document.getElementById('main-content');
    const template = document.getElementById('template-dashboard');
    const clone = template.content.cloneNode(true);
    
    const tbody = clone.querySelector('#items-list');
    const noItems = clone.querySelector('#no-items');
    const tableContainer = clone.querySelector('.table-container');
    
    // Filter logic
    const categoryFilter = clone.querySelector('#category-filter');
    // Populate categories
    populateCategorySelects(clone);
    
    if (items.length === 0) {
        tableContainer.style.display = 'none';
        noItems.style.display = 'block';
    } else {
        // Group items by category
        const categories = {};
        items.forEach(item => {
            const cat = item.category || 'Uncategorized';
            if (!categories[cat]) {
                categories[cat] = 0;
            }
            if (['Received', 'Returned'].includes(item.status)) {
                categories[cat]++;
            }
        });

        // Render aggregated rows
        Object.keys(categories).sort().forEach(cat => {
            const stockCount = categories[cat];
            const badgeClass = stockCount > 0 ? 'status-received' : 'status-borrowed';
            const statusText = stockCount > 0 ? `Available Stock: ${stockCount}` : 'No Stock Available';
            
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td><a href="#" onclick="event.preventDefault(); navigateTo('category-detail', { category: '${escapeHtml(cat)}' })" class="btn-link"><strong>${escapeHtml(cat)}</strong></a></td>
                <td><span class="status-badge ${badgeClass}">${statusText}</span></td>
            `;
            tbody.appendChild(tr);
        });
    }

    mainContent.innerHTML = '';
    mainContent.appendChild(clone);
}

function renderStock() {
    const mainContent = document.getElementById('main-content');
    const template = document.getElementById('template-stock');
    const clone = template.content.cloneNode(true);
    
    const tbody = clone.querySelector('#stock-list');
    const noStock = clone.querySelector('#no-stock');
    
    // Stats
    const totalItems = items.length;
    const totalParts = items.reduce((acc, item) => acc + (item.parts ? item.parts.length : 0), 0);
    const totalBorrowed = items.filter(i => i.status === 'Borrowed').length;
    const totalAvailable = items.filter(i => ['Received', 'Returned'].includes(i.status)).length;
    
    clone.querySelector('#total-items-count').textContent = totalItems;
    clone.querySelector('#total-parts-count').textContent = totalParts;
    clone.querySelector('#total-borrowed-count').textContent = totalBorrowed;
    clone.querySelector('#total-available-count').textContent = totalAvailable;
    
    const stockItems = items; // Show all items in stock view for now, or filter by 'Received'/'Returned'?
    // Usually "Current Stock" implies available items. Let's show all for inventory tracking.
    
    if (stockItems.length === 0) {
        clone.querySelector('.table-container').style.display = 'none';
        noStock.style.display = 'block';
    } else {
        // Group by category
        const categories = {};
        stockItems.forEach(item => {
            const cat = item.category || 'Uncategorized';
            if (!categories[cat]) {
                categories[cat] = {
                    item: item,
                    count: 0
                };
            }
            // Count available stock for this category
            if (['Received', 'Returned'].includes(item.status)) {
                categories[cat].count++;
            }
        });

        Object.keys(categories).sort().forEach(cat => {
            const data = categories[cat];
            const item = data.item;
            const stockCount = data.count;
            const tr = document.createElement('tr');
            const badgeClass = stockCount > 0 ? 'status-received' : 'status-borrowed';
            const statusText = stockCount > 0 ? `Available Stock: ${stockCount}` : 'No Stock Available';
            
            tr.innerHTML = `
                <td><input type="checkbox" class="stock-select" value="${item.id}"></td>
                <td><a href="#" class="category-link"><strong>${escapeHtml(cat)}</strong></a></td>
                <td class="stock-count-cell" style="cursor: pointer;">
                    <span class="status-badge ${badgeClass}">${statusText}</span>
                </td>
                <td>
                    <button class="btn btn-primary btn-sm add-stock-btn">+ Stock</button>
                </td>
            `;

            // Attach event listeners safely
            const checkbox = tr.querySelector('.stock-select');
            checkbox.onchange = () => updateDeleteButtonState('stock');

            const link = tr.querySelector('.category-link');
            link.onclick = (e) => {
                e.preventDefault();
                navigateTo('category-detail', { category: cat });
            };

            const stockCell = tr.querySelector('.stock-count-cell');
            stockCell.onclick = () => navigateTo('category-detail', { category: cat });

            const addBtn = tr.querySelector('.add-stock-btn');
            addBtn.onclick = (e) => {
                e.stopPropagation(); // Prevent row click if any
                quickAddStockToCategory(cat);
            };

            tbody.appendChild(tr);
        });
    }

    mainContent.innerHTML = '';
    mainContent.appendChild(clone);
}

function renderCategoryDetail(category) {
    if (!category) {
        navigateTo('stock');
        return;
    }

    const mainContent = document.getElementById('main-content');
    const template = document.getElementById('template-dashboard');
    const clone = template.content.cloneNode(true);

    // Customize Header
    clone.querySelector('.dashboard-header h2').textContent = `Category: ${category}`;
    
    // Customize Header Actions
    const headerActions = clone.querySelector('.header-actions');
    headerActions.innerHTML = `
        <button onclick="navigateTo('stock')" class="btn btn-secondary" style="margin-right: 10px;">← Back to Stock</button>
        <button onclick="navigateTo('add-item')" class="btn btn-primary">+ Add New Item</button>
    `;

    // Filter Items
    const categoryItems = items.filter(i => (i.category || 'Uncategorized') === category);

    const tbody = clone.querySelector('#items-list');
    const noItems = clone.querySelector('#no-items');
    const tableContainer = clone.querySelector('.table-container');

    if (categoryItems.length === 0) {
        tableContainer.style.display = 'none';
        noItems.style.display = 'block';
        noItems.querySelector('p').textContent = `No items found in category "${category}".`;
    } else {
        categoryItems.forEach(item => {
            const tr = document.createElement('tr');
            const stockCount = getAvailableStock(item.name);
            const badgeClass = stockCount > 0 ? 'status-received' : 'status-borrowed';
            const statusText = stockCount > 0 ? `Available Stock: ${stockCount}` : 'No Stock Available';
            
            tr.innerHTML = `
                <td><input type="checkbox" class="dashboard-select" value="${item.id}" onchange="updateDeleteButtonState('dashboard')"></td>
                <td><a href="#item-detail?id=${item.id}" class="btn-link"><strong>${escapeHtml(item.name)}</strong></a></td>
                <td><span class="category-badge">${escapeHtml(item.category || 'Uncategorized')}</span></td>
                <td>${item.parts ? item.parts.length : 0} parts</td>
                <td><span class="status-badge ${badgeClass}">${statusText}</span></td>
                <td>
                    <button data-id="${escapeHtml(item.id)}" onclick="navigateTo('edit-item', { id: this.getAttribute('data-id') })" class="btn btn-secondary btn-sm" title="Edit Item">Edit</button>
                    <button data-id="${escapeHtml(item.id)}" onclick="deleteItem(this.getAttribute('data-id'))" class="btn btn-danger btn-sm" title="Delete Item">Delete</button>
                </td>
            `;
            tbody.appendChild(tr);
        });
    }

    mainContent.innerHTML = '';
    mainContent.appendChild(clone);
}

function renderAddItem() {
    const mainContent = document.getElementById('main-content');
    const template = document.getElementById('template-add-item');
    const clone = template.content.cloneNode(true);
    
    populateCategorySelects(clone);
    
    // Add one part input by default
    const partsContainer = clone.querySelector('#parts-container');
    addPartInputToContainer(partsContainer);

    mainContent.innerHTML = '';
    mainContent.appendChild(clone);
}

function renderEditItem(id) {
    const item = items.find(i => i.id === id);
    if (!item) {
        navigateTo('dashboard');
        return;
    }

    // Reuse add item template
    renderAddItem();
    
    // Hide quantity for edit mode
    const qtyInput = document.getElementById('item-quantity');
    if (qtyInput) {
        qtyInput.closest('.form-group').style.display = 'none';
    }
    
    // Update title and form
    document.querySelector('.view-header h2').textContent = 'Edit Item';
    document.getElementById('item-name').value = item.name;
    document.getElementById('item-category').value = item.category;
    document.getElementById('item-serial').value = item.id;
    // Disable ID editing if desired, but user asked to edit serial number
    
    // Parts
    const partsContainer = document.getElementById('parts-container');
    partsContainer.innerHTML = ''; // Clear default
    if (item.parts && item.parts.length > 0) {
        item.parts.forEach(part => {
            addPartInputToContainer(partsContainer, part);
        });
    } else {
        addPartInputToContainer(partsContainer);
    }
    
    // Update form handler
    const form = document.getElementById('add-item-form');
    form.onsubmit = (e) => handleEditItem(e, id); // Pass original ID to identify item
    
    // Change submit button text
    form.querySelector('button[type="submit"]').textContent = 'Update Item';
}

function renderItemDetail(id) {
    const item = items.find(i => i.id === id);
    if (!item) {
        navigateTo('dashboard');
        return;
    }

    const mainContent = document.getElementById('main-content');
    const template = document.getElementById('template-item-detail');
    const clone = template.content.cloneNode(true);
    
    clone.querySelector('#detail-name').textContent = item.name;
    clone.querySelector('#detail-category').textContent = item.category || 'Uncategorized';
    clone.querySelector('#detail-id').textContent = item.id;
    
    const statusEl = clone.querySelector('#detail-status');
    const stockCount = getAvailableStock(item.name);
    statusEl.textContent = `Available Stock: ${stockCount}`;
    statusEl.className = `status-badge ${stockCount > 0 ? 'status-received' : 'status-borrowed'}`;
    
    // Parts
    const partsList = clone.querySelector('#detail-parts');
    if (item.parts && item.parts.length > 0) {
        item.parts.forEach(part => {
            const div = document.createElement('div');
            div.className = 'part-item';
            div.textContent = part;
            partsList.appendChild(div);
        });
    } else {
        partsList.innerHTML = '<p style="color: #6b7280; font-style: italic;">No parts listed.</p>';
    }
    
    // Actions
    
    // Setup Edit Button
    const editBtn = clone.querySelector('#btn-edit-detail');
    if (editBtn) {
        editBtn.onclick = () => navigateTo('edit-item', { id: item.id });
    }



    // Generate QR
    setTimeout(() => {
        const qrContainer = document.getElementById('qrcode-container');
        if (qrContainer) {
            new QRCode(qrContainer, {
                text: JSON.stringify({id: item.id, name: item.name}),
                width: 128,
                height: 128
            });
        }
    }, 100);

    mainContent.innerHTML = '';
    mainContent.appendChild(clone);
}

function renderTransactionsView() {
    const mainContent = document.getElementById('main-content');
    const template = document.getElementById('template-transactions');
    if (!template) {
        mainContent.innerHTML = '<p class="error">Transactions template missing</p>';
        return;
    }

    const clone = template.content.cloneNode(true);
    
    const borrowList = clone.querySelector('#borrow-list');
    const returnList = clone.querySelector('#return-list');
    const noBorrow = clone.querySelector('#no-borrow');
    const noReturn = clone.querySelector('#no-return');
    
    // Filter items
    const categoryFilter = clone.querySelector('#transaction-category-filter');
    populateCategorySelects(clone); // Reuse this to fill options
    
    // Set current filter value if needed (not storing state currently, defaults to all)
    
    // Available: Received or Returned (items in stock)
    const availableItems = items.filter(i => ['Received', 'Returned'].includes(i.status));
    // Borrowed: Borrowed
    const borrowedItems = items.filter(i => i.status === 'Borrowed');
    
    // Render initial state (all)
    renderTransactionLists(availableItems, borrowedItems, borrowList, returnList, noBorrow, noReturn);

    mainContent.innerHTML = '';
    mainContent.appendChild(clone);
}

function filterTransactions() {
    const filterVal = document.getElementById('transaction-category-filter').value;
    const borrowList = document.getElementById('borrow-list');
    const returnList = document.getElementById('return-list');
    const noBorrow = document.getElementById('no-borrow');
    const noReturn = document.getElementById('no-return');
    
    // Available
    let availableItems = items.filter(i => ['Received', 'Returned'].includes(i.status));
    // Borrowed
    let borrowedItems = items.filter(i => i.status === 'Borrowed');
    
    if (filterVal !== 'all') {
        if (filterVal === 'Uncategorized') {
            availableItems = availableItems.filter(i => !i.category);
            borrowedItems = borrowedItems.filter(i => !i.category);
        } else {
            availableItems = availableItems.filter(i => i.category === filterVal);
            borrowedItems = borrowedItems.filter(i => i.category === filterVal);
        }
    }
    
    renderTransactionLists(availableItems, borrowedItems, borrowList, returnList, noBorrow, noReturn);
}

function renderTransactionLists(available, borrowed, borrowList, returnList, noBorrow, noReturn) {
    // Clear lists
    borrowList.innerHTML = '';
    returnList.innerHTML = '';
    noBorrow.style.display = 'none';
    noReturn.style.display = 'none';

    // Render Available List
    if (available.length === 0) {
        if (noBorrow) noBorrow.style.display = 'block';
    } else {
        renderTransactionTable(available, borrowList, 'borrow');
    }
    
    // Render Borrowed List
    if (borrowed.length === 0) {
        if (noReturn) noReturn.style.display = 'block';
    } else {
        renderTransactionTable(borrowed, returnList, 'return');
    }
    
    // Reset buttons
    updateTransactionButtonState('borrow');
    updateTransactionButtonState('return');
}

function renderTransactionTable(itemsToRender, container, type) {
    if (!container) return;
    
    itemsToRender.forEach(item => {
        const tr = document.createElement('tr');
        const itemId = item.id || 'unknown';
        const checkboxClass = type === 'borrow' ? 'borrow-select' : 'return-select';
        
        let statusClass = 'status-pending';
        if (item.status === 'Received') statusClass = 'status-received';
        else if (item.status === 'Borrowed') statusClass = 'status-borrowed';
        else if (item.status === 'Returned') statusClass = 'status-returned';
        
        if (type === 'borrow') {
            tr.innerHTML = `
                <td><input type="checkbox" class="${checkboxClass}" value="${itemId}" onchange="updateTransactionButtonState('${type}')"></td>
                <td><strong>${escapeHtml(item.name)}</strong></td>
                <td><span class="status-badge ${statusClass}">${item.status}</span></td>
            `;
        } else {
            // For return, show serial number or simple ID
            tr.innerHTML = `
                <td><input type="checkbox" class="${checkboxClass}" value="${itemId}" onchange="updateTransactionButtonState('${type}')"></td>
                <td><strong>${escapeHtml(item.name)}</strong></td>
                <td style="font-family: monospace;">${escapeHtml(item.id)}</td>
            `;
        }
        
        container.appendChild(tr);
    });
}

// Logic & Actions
async function quickAddStockToItem(itemId) {
    const qtyStr = prompt("How many items would you like to add?");
    if (qtyStr === null) return; // Cancelled
    
    const quantity = parseInt(qtyStr);
    if (isNaN(quantity) || quantity < 1) {
        alert("Please enter a valid number greater than 0.");
        return;
    }
    
    await addStockForItem(itemId, quantity);
}

async function quickAddStockToCategory(category) {
    openStockModal(category);
}

let currentStockModalCategory = '';

function openStockModal(category) {
    const modal = document.getElementById('modal-add-stock');
    if (!modal) return;
    
    currentStockModalCategory = category;
    document.getElementById('add-stock-modal-title').textContent = `Add Stock - ${category}`;
    
    const select = document.getElementById('stock-item-select');
    select.innerHTML = '';
    
    const categoryItems = items.filter(i => (i.category || 'Uncategorized') === category);
    
    // Get unique item names and one representative ID for each
    const uniqueItems = [];
    const seenNames = new Set();
    
    categoryItems.forEach(item => {
        if (!seenNames.has(item.name)) {
            seenNames.add(item.name);
            uniqueItems.push(item);
        }
    });
    
    if (uniqueItems.length === 0) {
        alert("No items found in this category.");
        return;
    }
    
    uniqueItems.forEach(item => {
        const option = document.createElement('option');
        option.value = item.id; // Use ID as value
        option.textContent = item.name;
        select.appendChild(option);
    });
    
    document.getElementById('stock-quantity-input').value = 1;
    modal.style.display = 'flex';
    document.getElementById('stock-quantity-input').focus();
}

function closeAddStockModal() {
    const modal = document.getElementById('modal-add-stock');
    if (modal) modal.style.display = 'none';
    currentStockModalCategory = '';
}

async function confirmAddStock() {
    const select = document.getElementById('stock-item-select');
    const itemId = select.value;
    const qtyInput = document.getElementById('stock-quantity-input');
    const quantity = parseInt(qtyInput.value);
    
    if (!itemId) {
        alert("Please select an item.");
        return;
    }
    
    if (isNaN(quantity) || quantity < 1) {
        alert("Please enter a valid quantity.");
        return;
    }
    
    // Close modal first for instant feel
    closeAddStockModal();
    
    await addStockForItem(itemId, quantity);
}

async function addStockForItem(itemId, quantity) {
    const item = items.find(i => i.id === itemId);
    if (!item) {
        alert('Item not found');
        return;
    }
    // If quantity is passed, use it. Otherwise try to find input element (legacy/detail view support)
    if (quantity === undefined) {
        const qtyEl = document.getElementById('add-stock-quantity');
        quantity = qtyEl ? parseInt(qtyEl.value) : 1;
    }
    
    if (!quantity || quantity < 1) {
        alert('Please enter a valid quantity');
        return;
    }
    try {
        const promises = [];
        for (let i = 0; i < quantity; i++) {
            const id = Date.now().toString() + '-' + Math.floor(Math.random() * 10000) + '-' + i;
            // No local duplicate check needed for timestamp-based IDs usually, but safe to keep if strict
            const newItem = {
                id,
                name: item.name,
                category: item.category,
                parts: item.parts || [],
                status: 'Received',
                createdAt: new Date().toISOString()
            };
            promises.push(
                fetch(`${API_URL}/items`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(newItem)
                }).then(async res => {
                    if (!res.ok) {
                        const errText = await res.text();
                        throw new Error(errText);
                    }
                    return res.json();
                })
            );
        }
        await Promise.all(promises);
        await loadItems();
        
        // Smart Refresh based on current view
        const currentHash = window.location.hash;
        if (currentHash.includes('item-detail')) {
            renderItemDetail(itemId);
        } else {
            handleRouting(); // Refreshes Stock or Category Detail view
        }
        
        alert(`Successfully added ${quantity} to stock`);
    } catch (e) {
        console.error(e);
        alert('Failed to add stock: ' + e.message);
    }
}
async function handleAddItem(event) {
    event.preventDefault();
    
    const name = document.getElementById('item-name').value;
    const category = document.getElementById('item-category').value;
    const serialInput = document.getElementById('item-serial').value.trim();
    const quantityInput = document.getElementById('item-quantity');
    const quantity = quantityInput ? parseInt(quantityInput.value) : 1;
    
    // Parts
    const partInputs = document.querySelectorAll('input[name="part[]"]');
    const parts = Array.from(partInputs).map(input => input.value).filter(val => val.trim() !== '');
    
    try {
        const promises = [];

        for (let i = 0; i < quantity; i++) {
            let id;
            if (quantity === 1 && serialInput) {
                id = serialInput;
            } else if (quantity > 1 && serialInput) {
                // Sequential generation: BaseID-1, BaseID-2, etc.
                id = `${serialInput}-${i + 1}`;
            } else {
                // Auto-generate: Timestamp + Random + Index
                id = Date.now().toString() + '-' + Math.floor(Math.random() * 10000) + '-' + i;
            }

            // Check for duplicate ID locally
            if (items.some(item => item.id === id)) {
                if (quantity === 1) {
                    alert('Error: Item with this Serial Number/ID already exists.');
                    return;
                }
                // If collision in sequential generation, warn user
                if (serialInput) {
                     alert(`Error: Generated ID "${id}" already exists. Please choose a different base Serial Number.`);
                     return;
                }
            }

            const newItem = {
                id: id,
                name: name,
                category: category,
                parts: parts,
                status: 'Received', // Default status
                createdAt: new Date().toISOString()
            };

            promises.push(
                fetch(`${API_URL}/items`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(newItem)
                }).then(async res => {
                    if (!res.ok) {
                         const errText = await res.text();
                         throw new Error(`Failed to create item: ${errText}`);
                    }
                    return res.json();
                })
            );
        }

        await Promise.all(promises);
        
        await loadItems();
        navigateTo('dashboard');
    } catch (e) {
        console.error(e);
        alert('Failed to add items: ' + e.message);
    }
}

async function handleEditItem(event, originalId) {
    event.preventDefault();
    
    const itemIndex = items.findIndex(i => i.id === originalId);
    if (itemIndex === -1) return;
    
    const name = document.getElementById('item-name').value;
    const category = document.getElementById('item-category').value;
    const serialInput = document.getElementById('item-serial').value.trim();
    
    const partInputs = document.querySelectorAll('input[name="part[]"]');
    const parts = Array.from(partInputs).map(input => input.value).filter(val => val.trim() !== '');
    
    const newId = serialInput || originalId;
    
    // Check if ID changed and conflicts
    if (newId !== originalId && items.some(i => i.id === newId)) {
        alert('Error: Serial Number already in use by another item.');
        return;
    }
    
    const updatedItem = {
        id: newId,
        name: name,
        category: category,
        parts: parts,
        status: items[itemIndex].status
    };
    
    try {
        const res = await fetch(`${API_URL}/items/${originalId}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(updatedItem)
        });
        
        if (!res.ok) throw new Error('Failed to update item');
        
        await loadItems();
        navigateTo('item-detail', { id: newId });
    } catch (e) {
        console.error(e);
        alert('Failed to update item');
    }
}

async function deleteItem(id) {
    if (confirm('Are you sure you want to delete this item?')) {
        try {
            const res = await fetch(`${API_URL}/items/${id}`, {
                method: 'DELETE'
            });
            
            if (!res.ok) throw new Error('Failed to delete item');
            
            await loadItems();
            
            // Refresh current view
            const currentView = window.location.hash.slice(1).split('?')[0] || 'dashboard';
            if (currentView === 'item-detail') {
                navigateTo('dashboard');
            } else {
                handleRouting(); // Reload
            }
        } catch (e) {
            console.error(e);
            alert('Failed to delete item');
        }
    }
}

async function markAsReceived(id) {
    const item = items.find(i => i.id === id);
    if (item) {
        try {
            const updatedItem = {
                ...item,
                status: 'Received'
            };
            
            const res = await fetch(`${API_URL}/items/${id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(updatedItem)
            });
            
            if (!res.ok) throw new Error('Failed to update item status');
            
            await loadItems();
            renderItemDetail(id);
        } catch (e) {
            console.error(e);
            alert('Failed to update status');
        }
    }
}

// Bulk Actions
function toggleSelectAll(context) {
    const selectAll = document.getElementById(`select-all-${context}`);
    const checkboxes = document.querySelectorAll(`.${context}-select`);
    checkboxes.forEach(cb => cb.checked = selectAll.checked);
    updateDeleteButtonState(context);
}

function updateDeleteButtonState(context) {
    const checked = document.querySelectorAll(`.${context}-select:checked`);
    const btn = document.getElementById(`btn-delete-selected${context === 'stock' ? '-stock' : ''}`);
    if (btn) {
        btn.style.display = checked.length > 0 ? 'inline-block' : 'none';
        btn.textContent = `Delete Selected (${checked.length})`;
    }
}

async function deleteSelectedItems() {
    // Determine context based on view
    const view = window.location.hash.includes('stock') ? 'stock' : 'dashboard';
    const checkboxes = document.querySelectorAll(`.${view}-select:checked`);
    
    if (checkboxes.length === 0) return;
    
    if (confirm(`Are you sure you want to delete ${checkboxes.length} items?`)) {
        const idsToDelete = Array.from(checkboxes).map(cb => cb.value);
        
        try {
            // Delete sequentially (or use Promise.all)
            await Promise.all(idsToDelete.map(id => 
                fetch(`${API_URL}/items/${id}`, { method: 'DELETE' })
            ));
            
            await loadItems();
            handleRouting();
        } catch (e) {
            console.error(e);
            alert('Failed to delete items');
        }
    }
}

function filterDashboard() {
    const filterValue = document.getElementById('category-filter').value;
    const rows = document.querySelectorAll('#items-list tr');
    
    rows.forEach(row => {
        const categoryCell = row.querySelector('.category-badge');
        if (categoryCell) {
            const category = categoryCell.textContent;
            if (filterValue === 'all' || category === filterValue) {
                row.style.display = '';
            } else {
                row.style.display = 'none';
            }
        }
    });
}

function toggleSelectAllTransactions(type) {
    const selectAllCheckbox = document.getElementById(`select-all-${type}`);
    const itemCheckboxes = document.querySelectorAll(`.${type}-select`);
    
    if (selectAllCheckbox) {
        const isChecked = selectAllCheckbox.checked;
        itemCheckboxes.forEach(cb => cb.checked = isChecked);
        updateTransactionButtonState(type);
    }
}

function updateTransactionButtonState(type) {
    const selectedCount = document.querySelectorAll(`.${type}-select:checked`).length;
    const actionBtn = document.getElementById(`btn-bulk-${type}`);
    
    if (actionBtn) {
        actionBtn.disabled = selectedCount === 0;
        const actionText = type === 'borrow' ? 'Borrow' : 'Return';
        
        if (selectedCount > 0) {
            actionBtn.textContent = `${actionText} Selected (${selectedCount})`;
        } else {
            actionBtn.textContent = `${actionText} Selected`;
        }
    }
}

async function handleBulkBorrow() {
    const selectedCheckboxes = document.querySelectorAll('.borrow-select:checked');
    if (selectedCheckboxes.length === 0) return;
    
    if (!confirm(`Mark ${selectedCheckboxes.length} items as Borrowed?`)) return;
    
    const idsToBorrow = Array.from(selectedCheckboxes).map(cb => cb.value);
    
    try {
        await Promise.all(idsToBorrow.map(async (id) => {
            const item = items.find(i => i.id === id);
            if (item) {
                const updatedItem = { ...item, status: 'Borrowed' };
                await fetch(`${API_URL}/items/${id}`, {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(updatedItem)
                });
            }
        }));
        
        await loadItems();
        renderTransactionsView();
    } catch (e) {
        console.error(e);
        alert('Failed to update status');
    }
}

async function handleBulkReturn() {
    const selectedCheckboxes = document.querySelectorAll('.return-select:checked');
    if (selectedCheckboxes.length === 0) return;
    
    if (!confirm(`Mark ${selectedCheckboxes.length} items as Returned?`)) return;
    
    const idsToReturn = Array.from(selectedCheckboxes).map(cb => cb.value);
    
    try {
        await Promise.all(idsToReturn.map(async (id) => {
            const item = items.find(i => i.id === id);
            if (item) {
                const updatedItem = { ...item, status: 'Returned' };
                await fetch(`${API_URL}/items/${id}`, {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(updatedItem)
                });
            }
        }));
        
        await loadItems();
        renderTransactionsView();
    } catch (e) {
        console.error(e);
        alert('Failed to update status');
    }
}

// Category Management
function populateCategorySelects(context = document) {
    const selects = context.querySelectorAll('select.filter-select, select#item-category, select#category-filter');
    const categoryList = getCategories();
    
    selects.forEach(select => {
        const currentValue = select.value;
        
        // Keep default options
        const defaultOptions = Array.from(select.options).filter(opt => 
            opt.value === 'all' || opt.value === 'Uncategorized' || opt.disabled
        );
        
        select.innerHTML = '';
        defaultOptions.forEach(opt => select.appendChild(opt));
        
        categoryList.forEach(cat => {
            const option = document.createElement('option');
            option.value = cat;
            option.textContent = cat;
            
            // Insert before Uncategorized
            const uncategorized = select.querySelector('option[value="Uncategorized"]');
            if (uncategorized) {
                select.insertBefore(option, uncategorized);
            } else {
                select.appendChild(option);
            }
        });
        
        // Restore value
        if (currentValue && (categoryList.includes(currentValue) || currentValue === 'all' || currentValue === 'Uncategorized')) {
            select.value = currentValue;
        }
    });
}

// Helpers
function addPartInput() {
    addPartInputToContainer(document.getElementById('parts-container'));
}

function addPartInputToContainer(container, value = '') {
    const div = document.createElement('div');
    div.style.marginBottom = '10px';
    div.style.display = 'flex';
    div.style.gap = '10px';
    
    div.innerHTML = `
        <input type="text" name="part[]" value="${escapeHtml(value)}" placeholder="Enter part name" style="flex-grow: 1;">
        <button type="button" onclick="this.parentElement.remove()" class="btn btn-danger btn-sm">X</button>
    `;
    container.appendChild(div);
}

function escapeHtml(text) {
    if (!text) return '';
    return text
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}

function openCategoryModal() {
    const modal = document.getElementById('category-modal');
    if (modal) {
        modal.style.display = 'block';
        renderCategoryList();
    }
}

function closeCategoryModal() {
    const modal = document.getElementById('category-modal');
    if (modal) modal.style.display = 'none';
}

function renderCategoryList() {
    const container = document.getElementById('category-list-container');
    if (!container) return;

    container.innerHTML = '';
    const categoryList = getCategories();

    if (categoryList.length === 0) {
        container.innerHTML = '<p style="text-align:center; color:#666;">No categories found.</p>';
        return;
    }

    const list = document.createElement('ul');
    list.style.listStyle = 'none';
    list.style.padding = '0';
    list.style.margin = '0';

    categoryList.forEach(cat => {
        const li = document.createElement('li');
        li.style.display = 'flex';
        li.style.justifyContent = 'space-between';
        li.style.alignItems = 'center';
        li.style.padding = '8px 10px';
        li.style.borderBottom = '1px solid #eee';
        
        li.innerHTML = `
            <span>${escapeHtml(cat)}</span>
            <button onclick="deleteCategory('${escapeHtml(cat)}')" class="btn btn-danger btn-sm" style="padding: 2px 6px; font-size: 0.7rem;">Delete</button>
        `;
        list.appendChild(li);
    });

    container.appendChild(list);
}

async function handleAddCategory(event) {
    event.preventDefault();
    const input = document.getElementById('new-category-input');
    const newCategory = input.value.trim();

    if (!newCategory) return;

    if (categories.includes(newCategory)) {
        alert('Category already exists.');
        return;
    }

    try {
        const res = await fetch(`${API_URL}/categories`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name: newCategory })
        });
        
        if (!res.ok) {
            const data = await res.json();
            throw new Error(data.error || 'Failed to create category');
        }

        await loadCategories();
        
        // Update UI
        renderCategoryList();
        populateCategorySelects(); // Update dropdowns in the background
        
        input.value = '';
    } catch (e) {
        console.error(e);
        alert(e.message);
    }
}

async function deleteCategory(category) {
    if (confirm(`Delete category "${category}"? Items with this category will become Uncategorized.`)) {
        try {
            const res = await fetch(`${API_URL}/categories/${category}`, {
                method: 'DELETE'
            });
            
            if (!res.ok) throw new Error('Failed to delete category');
            
            await loadCategories();
            
            renderCategoryList();
            populateCategorySelects();
        } catch (e) {
            console.error(e);
            alert('Failed to delete category');
        }
    }
}
