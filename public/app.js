const productList = document.querySelector('#product-list');
const emptyState = document.querySelector('#empty-state');
const emptyTitle = document.querySelector('#empty-title');
const emptyDescription = document.querySelector('#empty-description');
const searchInput = document.querySelector('#search-input');
const productDialog = document.querySelector('#product-dialog');
const productForm = document.querySelector('#product-form');
const deleteDialog = document.querySelector('#delete-dialog');
const deleteForm = document.querySelector('#delete-form');
const toastRegion = document.querySelector('#toast-region');
const currencyFormatter = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
});

let products = [];
let editingProductId = null;
let deletingProductId = null;

document.querySelector('#current-date').textContent = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
}).format(new Date());

async function request(path, options) {
  const response = await fetch(path, options);

  if (!response.ok) {
    let message = `Request failed (${response.status})`;
    if (response.headers.get('content-type')?.includes('application/json')) {
      const body = await response.json();
      if (typeof body.error === 'string') {
        message = body.error;
      }
    }
    throw new Error(message);
  }

  return response.status === 204 ? null : response.json();
}

function setConnectionState(state) {
  const label = document.querySelector('#connection-label');
  const dot = document.querySelector('#connection-dot');

  label.textContent = state === 'connected'
    ? 'Connected'
    : state === 'offline'
      ? 'Connection issue'
      : 'Connecting';
  dot.classList.toggle('is-connected', state === 'connected');
  dot.classList.toggle('is-offline', state === 'offline');
}

function showToast(message, isError = false) {
  const toast = document.createElement('div');
  toast.className = `toast${isError ? ' is-error' : ''}`;

  const mark = document.createElement('span');
  mark.className = 'toast-mark';
  mark.setAttribute('aria-hidden', 'true');
  mark.textContent = isError ? '!' : '✓';

  const text = document.createElement('span');
  text.textContent = message;
  toast.append(mark, text);
  toastRegion.append(toast);
  window.setTimeout(() => toast.remove(), 4200);
}

function makeProductIcon() {
  const icon = document.createElement('span');
  icon.className = 'product-icon';
  icon.setAttribute('aria-hidden', 'true');
  icon.innerHTML = '<svg viewBox="0 0 24 24" fill="none"><path d="m12 3.5 8 4.25v8.5L12 20.5l-8-4.25v-8.5L12 3.5Z" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="m4.4 7.8 7.6 4.1 7.6-4.1M12 12v8" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg>';
  return icon;
}

function makeActionButton(label, iconMarkup, className, onClick) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = `icon-button${className ? ` ${className}` : ''}`;
  button.setAttribute('aria-label', label);
  button.title = label;
  button.innerHTML = iconMarkup;
  button.addEventListener('click', onClick);
  return button;
}

function renderProduct(product) {
  const row = document.createElement('tr');

  const nameCell = document.createElement('td');
  const productCell = document.createElement('div');
  productCell.className = 'product-cell';
  productCell.append(makeProductIcon());
  const name = document.createElement('span');
  name.className = 'product-name';
  name.textContent = product.name;
  productCell.append(name);
  nameCell.append(productCell);

  const descriptionCell = document.createElement('td');
  const description = document.createElement('span');
  description.className = 'product-description';
  description.textContent = product.description || '—';
  descriptionCell.append(description);

  const priceCell = document.createElement('td');
  const price = document.createElement('span');
  price.className = 'product-price';
  price.textContent = currencyFormatter.format(product.price);
  priceCell.append(price);

  const idCell = document.createElement('td');
  const productId = document.createElement('span');
  productId.className = 'product-id';
  productId.textContent = product.id.slice(0, 8);
  productId.title = product.id;
  idCell.append(productId);

  const actionsCell = document.createElement('td');
  const actions = document.createElement('div');
  actions.className = 'row-actions';
  actions.append(
    makeActionButton(
      `Edit ${product.name}`,
      '<svg viewBox="0 0 20 20" fill="none"><path d="m13.8 3.7 2.5 2.5M4 16l3.4-.7L16 6.7a1.77 1.77 0 0 0-2.5-2.5L4.9 12.8 4 16Z" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
      '',
      () => openProductDialog(product),
    ),
    makeActionButton(
      `Delete ${product.name}`,
      '<svg viewBox="0 0 20 20" fill="none"><path d="M3.8 5.5h12.4M8 5.5V3.7h4v1.8m3 0-.6 10.8H5.6L5 5.5m3.4 3.1v4.3m3.2-4.3v4.3" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round"/></svg>',
      'danger-action',
      () => openDeleteDialog(product),
    ),
  );
  actionsCell.append(actions);

  row.append(nameCell, descriptionCell, priceCell, idCell, actionsCell);
  return row;
}

function renderProducts() {
  const query = searchInput.value.trim().toLocaleLowerCase();
  const filteredProducts = products.filter((product) =>
    `${product.name} ${product.description} ${product.id}`.toLocaleLowerCase().includes(query),
  );
  const hasProducts = filteredProducts.length > 0;

  productList.replaceChildren(...filteredProducts.map(renderProduct));
  emptyState.hidden = hasProducts;

  if (!hasProducts) {
    emptyTitle.textContent = query
      ? 'No products match your search'
      : 'Your catalog is ready for its first product';
    emptyDescription.textContent = query
      ? 'Try another search or clear the search field.'
      : 'Add a product to start building your inventory.';
    document.querySelector('#empty-add-button').hidden = Boolean(query);
  }

  document.querySelector('#product-count').textContent = String(products.length);
  document.querySelector('#nav-count').textContent = String(products.length);
  document.querySelector('#inventory-count').textContent = String(products.length);

  const totalValue = products.reduce((total, product) => total + product.price, 0);
  const averagePrice = products.length > 0 ? totalValue / products.length : 0;
  document.querySelector('#catalog-value').textContent = currencyFormatter.format(totalValue);
  document.querySelector('#average-price').textContent = currencyFormatter.format(averagePrice);

  const count = filteredProducts.length;
  const noun = count === 1 ? 'product' : 'products';
  document.querySelector('#results-summary').textContent = query
    ? `Showing ${count} of ${products.length} ${products.length === 1 ? 'product' : 'products'}`
    : `Showing ${count} ${noun}`;
}

async function loadProducts() {
  setConnectionState('connecting');
  try {
    const result = await request('/api/products');
    if (!Array.isArray(result)) {
      throw new Error('The API returned an unexpected product list.');
    }
    products = result;
    setConnectionState('connected');
    renderProducts();
  } catch (error) {
    setConnectionState('offline');
    productList.replaceChildren();
    emptyState.hidden = false;
    document.querySelector('#empty-add-button').hidden = true;
    emptyTitle.textContent = 'Could not load your products';
    emptyDescription.textContent = error.message;
    showToast(error.message, true);
  }
}

function openProductDialog(product = null) {
  editingProductId = product?.id ?? null;
  productForm.reset();
  document.querySelector('#form-title').textContent = product ? 'Edit product' : 'Add a product';
  document.querySelector('#save-product-button').textContent = product ? 'Save changes' : 'Save product';
  document.querySelector('#form-error').hidden = true;

  if (product) {
    document.querySelector('#product-name').value = product.name;
    document.querySelector('#product-price').value = String(product.price);
    document.querySelector('#product-description').value = product.description;
  }

  productDialog.showModal();
  document.querySelector('#product-name').focus();
}

function openDeleteDialog(product) {
  deletingProductId = product.id;
  document.querySelector('#delete-description').textContent =
    `"${product.name}" will be permanently removed from your catalog.`;
  document.querySelector('#delete-error').hidden = true;
  deleteDialog.showModal();
}

document.querySelector('#add-product-button').addEventListener('click', () => openProductDialog());
document.querySelector('#empty-add-button').addEventListener('click', () => openProductDialog());
document.querySelector('#cancel-product-button').addEventListener('click', () => productDialog.close());
document.querySelector('#close-product-dialog').addEventListener('click', () => productDialog.close());
document.querySelector('#cancel-delete-button').addEventListener('click', () => deleteDialog.close());
document.querySelector('#refresh-button').addEventListener('click', loadProducts);
searchInput.addEventListener('input', renderProducts);

document.addEventListener('keydown', (event) => {
  if (event.key === '/' && !productDialog.open && !deleteDialog.open) {
    const target = event.target;
    if (!(target instanceof HTMLInputElement) && !(target instanceof HTMLTextAreaElement)) {
      event.preventDefault();
      searchInput.focus();
    }
  }

  if (event.key === 'Escape') {
    if (productDialog.open) productDialog.close();
    if (deleteDialog.open) deleteDialog.close();
  }
});

productForm.addEventListener('submit', async (event) => {
  event.preventDefault();

  const saveButton = document.querySelector('#save-product-button');
  const errorMessage = document.querySelector('#form-error');
  errorMessage.hidden = true;
  saveButton.disabled = true;

  const product = {
    name: document.querySelector('#product-name').value.trim(),
    price: Number(document.querySelector('#product-price').value),
    description: document.querySelector('#product-description').value.trim(),
  };

  try {
    await request(
      editingProductId ? `/api/products/${encodeURIComponent(editingProductId)}` : '/api/products',
      {
        method: editingProductId ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(product),
      },
    );
    productDialog.close();
    showToast(editingProductId ? 'Product updated.' : 'Product added.');
    await loadProducts();
  } catch (error) {
    errorMessage.textContent = error.message;
    errorMessage.hidden = false;
  } finally {
    saveButton.disabled = false;
  }
});

deleteForm.addEventListener('submit', async (event) => {
  event.preventDefault();

  const deleteButton = document.querySelector('#confirm-delete-button');
  const errorMessage = document.querySelector('#delete-error');
  errorMessage.hidden = true;
  deleteButton.disabled = true;

  try {
    await request(`/api/products/${encodeURIComponent(deletingProductId)}`, {
      method: 'DELETE',
    });
    deleteDialog.close();
    showToast('Product deleted.');
    await loadProducts();
  } catch (error) {
    errorMessage.textContent = error.message;
    errorMessage.hidden = false;
  } finally {
    deleteButton.disabled = false;
  }
});

loadProducts();
