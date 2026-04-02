// 1. Sacar el id de la URL
//    Si la URL es /products/abc-123, hacemos split('/') → ['', 'products', 'abc-123']
//    y .pop() nos da el ultimo trozo: 'abc-123'
const id = window.location.pathname.split('/').pop();

// 2. Referencia al contenedor donde pintaremos el producto
const container = document.getElementById('product-detail');

// 3. Funcion que pide el producto a la API y lo pinta
async function loadProduct() {
    const response = await fetch(`/api/products/${id}`);

    // Si el producto no existe, mostramos error
    if (!response.ok) {
        container.innerHTML = '<p>Producto no encontrado</p>';
        return;
    }

    const product = await response.json();

    // Pintamos el detalle del producto en el DOM
    container.className = 'detail';
    container.innerHTML = `
        <h1>${product.name}</h1>
        <p>${product.description || 'Sin descripcion'}</p>
        <p class="price">${product.price} EUR</p>
        <p><span class="badge ${product.inStock ? 'badge-success' : 'badge-danger'}">${product.inStock ? 'En stock' : 'Sin stock'}</span></p>
    `;
}

// 4. Ejecutar
loadProduct();
