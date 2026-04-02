const form = document.getElementById('product-form');
const formTitle = document.getElementById('form-title');

// Detectar si estamos editando (URL: /products/:id/edit) o creando (/products/create)
const pathParts = window.location.pathname.split('/');
const isEditing = pathParts[pathParts.length - 1] === 'edit';
const productId = isEditing ? pathParts[pathParts.length - 2] : null;

// Si estamos editando, cargar los datos del producto en el formulario
async function loadProduct() {
    if (!isEditing) return;

    formTitle.textContent = 'Editar producto';

    const response = await fetch(`/api/products/${productId}`);
    if (!response.ok) {
        alert('Producto no encontrado');
        window.location.href = '/products';
        return;
    }

    const product = await response.json();
    document.getElementById('name').value = product.name;
    document.getElementById('description').value = product.description || '';
    document.getElementById('price').value = product.price;
    document.getElementById('inStock').checked = product.inStock;
}

// Enviar el formulario
form.addEventListener('submit', async (e) => {
    e.preventDefault();

    const product = {
        name: document.getElementById('name').value,
        description: document.getElementById('description').value,
        price: Number(document.getElementById('price').value),
        inStock: document.getElementById('inStock').checked,
    };

    const url = isEditing ? `/api/products/${productId}` : '/api/products';
    const method = isEditing ? 'PATCH' : 'POST';

    const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(product),
    });

    if (response.ok) {
        window.location.href = '/products';
    } else {
        alert('Error al guardar el producto');
    }
});

loadProduct();
