// Variables globales
let categorias = {};
let productos = [];
let canasta = [];
let productoEditando = null;
let productoParaStock = null;

// Inicialización
document.addEventListener('DOMContentLoaded', function() {
    cargarCategorias();
    cargarProductos();
    inicializarEventListeners();
});

// Event Listeners principales
function inicializarEventListeners() {
    // Botones del menú principal
    document.getElementById('btn-agregar').addEventListener('click', () => abrirModal('modal-agregar'));
    document.getElementById('btn-inventario').addEventListener('click', mostrarInventario);
    document.getElementById('btn-buscar').addEventListener('click', () => abrirModal('modal-buscar'));
    document.getElementById('btn-canasta').addEventListener('click', () => abrirModal('modal-canasta'));
    document.getElementById('btn-stock').addEventListener('click', () => abrirModal('modal-stock'));

    // Formularios
    document.getElementById('form-agregar').addEventListener('submit', agregarProducto);
    document.getElementById('form-editar').addEventListener('submit', editarProducto);
    document.getElementById('form-stock').addEventListener('submit', añadirStock);

    // Búsqueda
    document.getElementById('buscar-input').addEventListener('input', buscarProductos);
    document.getElementById('buscar-stock').addEventListener('input', buscarProductosParaStock);

    // Cambios en categorías
    document.getElementById('categoria').addEventListener('change', actualizarPresentacionesYUnidades);
    document.getElementById('edit-categoria').addEventListener('change', actualizarPresentacionesYUnidadesEditar);

    // Calcular precio de venta en edición
    document.getElementById('edit-precio_compra').addEventListener('input', calcularPrecioVentaEditar);

    // Botones de acción
    document.getElementById('btn-eliminar').addEventListener('click', eliminarProducto);
    document.getElementById('btn-enviar-cantidad').addEventListener('click', añadirACanasta);
    document.getElementById('btn-pagar').addEventListener('click', realizarPago);

    // Cerrar modales al hacer clic fuera
    window.addEventListener('click', function(event) {
        if (event.target.classList.contains('modal')) {
            event.target.style.display = 'none';
        }
    });
}

// Funciones de API
async function cargarCategorias() {
    try {
        const response = await fetch('/api/categorias');
        if (!response.ok) {
            throw new Error(`Error HTTP: ${response.status}`);
        }
        categorias = await response.json();
        llenarSelectCategorias();
    } catch (error) {
        console.error('Error cargando categorías:', error);
        mostrarMensaje('Error cargando categorías', 'error');
    }
}

async function cargarProductos() {
    try {
        const response = await fetch('/api/productos');
        if (!response.ok) {
            throw new Error(`Error HTTP: ${response.status}`);
        }
        productos = await response.json();
    } catch (error) {
        console.error('Error cargando productos:', error);
        mostrarMensaje('Error cargando productos', 'error');
        productos = [];
    }
}

async function buscarProductosAPI(query) {
    try {
        const response = await fetch(`/api/productos/buscar?q=${encodeURIComponent(query)}`);
        if (!response.ok) {
            throw new Error(`Error HTTP: ${response.status}`);
        }
        return await response.json();
    } catch (error) {
        console.error('Error buscando productos:', error);
        return [];
    }
}

// Funciones de modal
function abrirModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
        modal.style.display = 'block';
        if (modalId === 'modal-canasta') {
            actualizarListaCanasta();
        }
    }
}

function cerrarModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
        modal.style.display = 'none';
        if (modalId === 'modal-agregar') {
            document.getElementById('form-agregar').reset();
        } else if (modalId === 'modal-editar') {
            productoEditando = null;
        } else if (modalId === 'modal-form-stock') {
            productoParaStock = null;
        }
    }
}

// Funciones de categorías y presentaciones
function llenarSelectCategorias() {
    const selectAgregar = document.getElementById('categoria');
    const selectEditar = document.getElementById('edit-categoria');
    
    if (!selectAgregar || !selectEditar) return;
    
    selectAgregar.innerHTML = '';
    selectEditar.innerHTML = '';
    
    Object.keys(categorias).forEach(categoria => {
        const option1 = new Option(categoria, categoria);
        const option2 = new Option(categoria, categoria);
        selectAgregar.appendChild(option1);
        selectEditar.appendChild(option2);
    });
    
    // Actualizar presentaciones y unidades para el primer item
    if (Object.keys(categorias).length > 0) {
        actualizarPresentacionesYUnidades();
        actualizarPresentacionesYUnidadesEditar();
    }
}

function actualizarPresentacionesYUnidades() {
    const categoriaSelect = document.getElementById('categoria');
    const selectPresentacion = document.getElementById('presentacion');
    const selectUnidad = document.getElementById('unidad_medida');
    
    if (!categoriaSelect || !selectPresentacion || !selectUnidad) return;
    
    const categoria = categoriaSelect.value;
    selectPresentacion.innerHTML = '';
    selectUnidad.innerHTML = '';
    
    if (categoria && categorias[categoria]) {
        categorias[categoria].presentaciones.forEach(presentacion => {
            selectPresentacion.appendChild(new Option(presentacion, presentacion));
        });
        
        categorias[categoria].unidades.forEach(unidad => {
            selectUnidad.appendChild(new Option(unidad, unidad));
        });
    }
}

function actualizarPresentacionesYUnidadesEditar() {
    const categoriaSelect = document.getElementById('edit-categoria');
    const selectPresentacion = document.getElementById('edit-presentacion');
    const selectUnidad = document.getElementById('edit-unidad_medida');
    
    if (!categoriaSelect || !selectPresentacion || !selectUnidad) return;
    
    const categoria = categoriaSelect.value;
    selectPresentacion.innerHTML = '';
    selectUnidad.innerHTML = '';
    
    if (categoria && categorias[categoria]) {
        categorias[categoria].presentaciones.forEach(presentacion => {
            selectPresentacion.appendChild(new Option(presentacion, presentacion));
        });
        
        categorias[categoria].unidades.forEach(unidad => {
            selectUnidad.appendChild(new Option(unidad, unidad));
        });
    }
}

function calcularPrecioVentaEditar() {
    const precioCompraInput = document.getElementById('edit-precio_compra');
    const precioVentaSpan = document.getElementById('edit-precio_venta');
    
    if (!precioCompraInput || !precioVentaSpan) return;
    
    const precioCompra = parseFloat(precioCompraInput.value) || 0;
    const precioVenta = Math.ceil(precioCompra * 1.3);
    precioVentaSpan.textContent = precioVenta;
}

// Funciones de productos
async function agregarProducto(event) {
    event.preventDefault();
    
    const formData = new FormData(event.target);
    const data = Object.fromEntries(formData.entries());
    
    // Convertir checkbox
    data.medicamento_controlado = formData.has('medicamento_controlado');
    
    // Convertir números
    data.cantidad_por_presentacion = parseInt(data.cantidad_por_presentacion) || 0;
    data.precio_compra = parseFloat(data.precio_compra) || 0;
    data.cantidad = parseInt(data.cantidad) || 0;
    
    try {
        const response = await fetch('/api/productos', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(data)
        });
        
        const result = await response.json();
        
        if (response.ok) {
            mostrarMensaje(result.message, 'exito');
            cerrarModal('modal-agregar');
            await cargarProductos();
        } else {
            mostrarMensaje(result.error, 'error');
        }
    } catch (error) {
        console.error('Error agregando producto:', error);
        mostrarMensaje('Error agregando producto', 'error');
    }
}

async function mostrarInventario() {
    await cargarProductos();
    const listaInventario = document.getElementById('lista-inventario');
    
    if (!listaInventario) return;
    
    listaInventario.innerHTML = '';
    
    if (productos.length === 0) {
        listaInventario.innerHTML = '<p>No hay productos en el inventario.</p>';
        abrirModal('modal-inventario');
        return;
    }
    
    // Ordenar productos por nombre
    const productosOrdenados = productos.sort((a, b) => a.nombre.localeCompare(b.nombre));
    
    productosOrdenados.forEach(producto => {
        const div = document.createElement('div');
        div.className = 'producto-item';
        div.innerHTML = `
            <div class="producto-nombre">${producto.nombre}</div>
            <div class="producto-info">
                Cat: ${producto.categoria} | Pres: ${producto.presentacion} | 
                Stock: ${producto.cantidad} | Vence: ${producto.fecha_vencimiento} | 
                Lote: ${producto.lote}
            </div>
        `;
        div.addEventListener('click', () => abrirEditorProducto(producto));
        listaInventario.appendChild(div);
    });
    
    abrirModal('modal-inventario');
}

function abrirEditorProducto(producto) {
    productoEditando = producto;
    
    // Llenar formulario de edición
    document.getElementById('edit-nombre').value = producto.nombre || '';
    document.getElementById('edit-descripcion').value = producto.descripcion || '';
    document.getElementById('edit-categoria').value = producto.categoria || '';
    
    // Actualizar presentaciones y unidades antes de seleccionar
    actualizarPresentacionesYUnidadesEditar();
    
    // Usar setTimeout para asegurar que los selects se llenen antes de seleccionar valores
    setTimeout(() => {
        const presentacionSelect = document.getElementById('edit-presentacion');
        const unidadSelect = document.getElementById('edit-unidad_medida');
        
        if (presentacionSelect && producto.presentacion) {
            presentacionSelect.value = producto.presentacion;
        }
        if (unidadSelect && producto.unidad_medida) {
            unidadSelect.value = producto.unidad_medida;
        }
    }, 100);
    
    document.getElementById('edit-cantidad_por_presentacion').value = producto.cantidad_por_presentacion || 0;
    document.getElementById('edit-precio_compra').value = producto.precio_compra || 0;
    document.getElementById('edit-precio_venta').textContent = producto.precio_venta || 0;
    document.getElementById('edit-cantidad').value = producto.cantidad || 0;
    document.getElementById('edit-fecha_vencimiento').value = producto.fecha_vencimiento || '';
    document.getElementById('edit-lote').value = producto.lote || '';
    document.getElementById('edit-temperatura').value = producto.temperatura || '';
    document.getElementById('edit-condiciones').value = producto.condiciones || '';
    document.getElementById('edit-medicamento_controlado').checked = producto.medicamento_controlado || false;
    document.getElementById('edit-proveedor').value = producto.proveedor || '';
    
    cerrarModal('modal-inventario');
    abrirModal('modal-editar');
}

async function editarProducto(event) {
    event.preventDefault();
    
    if (!productoEditando) return;
    
    const formData = new FormData(event.target);
    const data = Object.fromEntries(formData.entries());
    
    // Convertir checkbox
    data.medicamento_controlado = formData.has('medicamento_controlado');
    
    // Convertir números
    data.cantidad_por_presentacion = parseInt(data.cantidad_por_presentacion) || 0;
    data.precio_compra = parseFloat(data.precio_compra) || 0;
    data.cantidad = parseInt(data.cantidad) || 0;
    
    try {
        const response = await fetch(`/api/productos/${encodeURIComponent(productoEditando.nombre)}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(data)
        });
        
        const result = await response.json();
        
        if (response.ok) {
            mostrarMensaje(result.message, 'exito');
            cerrarModal('modal-editar');
            await cargarProductos();
        } else {
            mostrarMensaje(result.error, 'error');
        }
    } catch (error) {
        console.error('Error editando producto:', error);
        mostrarMensaje('Error editando producto', 'error');
    }
}

async function eliminarProducto() {
    if (!productoEditando) return;
    
    if (confirm(`¿Estás seguro de que deseas eliminar '${productoEditando.nombre}'?`)) {
        try {
            const response = await fetch(`/api/productos/${encodeURIComponent(productoEditando.nombre)}`, {
                method: 'DELETE'
            });
            
            const result = await response.json();
            
            if (response.ok) {
                mostrarMensaje(result.message, 'exito');
                cerrarModal('modal-editar');
                await cargarProductos();
            } else {
                mostrarMensaje(result.error, 'error');
            }
        } catch (error) {
            console.error('Error eliminando producto:', error);
            mostrarMensaje('Error eliminando producto', 'error');
        }
    }
}

// Funciones de búsqueda
async function buscarProductos() {
    const buscarInput = document.getElementById('buscar-input');
    if (!buscarInput) return;
    
    const query = buscarInput.value.trim();
    const resultados = await buscarProductosAPI(query);
    mostrarResultadosBusqueda(resultados);
}

function mostrarResultadosBusqueda(productosEncontrados) {
    const contenedor = document.getElementById('resultados-busqueda');
    if (!contenedor) return;
    
    contenedor.innerHTML = '';
    
    if (productosEncontrados.length === 0) {
        contenedor.innerHTML = '<p>No se encontraron productos.</p>';
        return;
    }
    
    productosEncontrados.forEach(producto => {
        const div = document.createElement('div');
        div.className = 'producto-item';
        div.innerHTML = `<div class="producto-nombre">${producto.nombre}</div>`;
        div.addEventListener('click', () => mostrarInfoProducto(producto));
        contenedor.appendChild(div);
    });
}

function mostrarInfoProducto(producto) {
    // Calcular cantidad disponible (restando lo que está en la canasta)
    const enCanasta = canasta.find(item => item.nombre === producto.nombre);
    const cantidadEnCanasta = enCanasta ? enCanasta.cantidad : 0;
    const cantidadDisponible = producto.cantidad - cantidadEnCanasta;
    
    if (cantidadDisponible <= 0) {
        alert(`No hay unidades disponibles de '${producto.nombre}'.`);
        return;
    }
    
    const infoDiv = document.getElementById('info-producto-cantidad');
    if (infoDiv) {
        infoDiv.innerHTML = `
            <div><strong>Producto:</strong> ${producto.nombre}</div>
            <div><strong>Descripción:</strong> ${producto.descripcion}</div>
            <div><strong>Stock disponible:</strong> ${cantidadDisponible}</div>
            <div><strong>Precio de venta:</strong> $${producto.precio_venta}</div>
        `;
    }
    
    const cantidadInput = document.getElementById('cantidad-input');
    if (cantidadInput) {
        cantidadInput.max = cantidadDisponible;
        cantidadInput.value = 1;
    }
    
    // Guardar producto seleccionado
    window.productoSeleccionado = producto;
    
    cerrarModal('modal-buscar');
    abrirModal('modal-cantidad');
}

function añadirACanasta() {
    const cantidadInput = document.getElementById('cantidad-input');
    if (!cantidadInput) return;
    
    const cantidad = parseInt(cantidadInput.value);
    const producto = window.productoSeleccionado;
    
    if (!producto || cantidad <= 0) {
        alert('Debes seleccionar al menos 1 unidad.');
        return;
    }
    
    // Verificar disponibilidad
    const enCanasta = canasta.find(item => item.nombre === producto.nombre);
    const cantidadEnCanasta = enCanasta ? enCanasta.cantidad : 0;
    
    if (cantidad + cantidadEnCanasta > producto.cantidad) {
        alert(`No puedes añadir ${cantidad} unidades. Solo hay ${producto.cantidad - cantidadEnCanasta} disponibles.`);
        return;
    }
    
    // Añadir o actualizar en canasta
    if (enCanasta) {
        enCanasta.cantidad += cantidad;
    } else {
        canasta.push({
            nombre: producto.nombre,
            precio_venta: producto.precio_venta,
            cantidad: cantidad
        });
    }
    
    alert(`Has añadido ${cantidad} unidad(es) de ${producto.nombre}.`);
    cerrarModal('modal-cantidad');
    window.productoSeleccionado = null;
}

// Funciones de canasta
function actualizarListaCanasta() {
    const listaCanasta = document.getElementById('lista-canasta');
    const totalCanasta = document.getElementById('total-canasta');
    
    if (!listaCanasta || !totalCanasta) return;
    
    listaCanasta.innerHTML = '';
    let total = 0;
    
    if (canasta.length === 0) {
        listaCanasta.innerHTML = '<p>La canasta está vacía.</p>';
        totalCanasta.textContent = 'Total a pagar: $0.00';
        return;
    }
    
    canasta.forEach((item, index) => {
        const subtotal = item.cantidad * item.precio_venta;
        total += subtotal;
        
        const div = document.createElement('div');
        div.className = 'canasta-item';
        div.innerHTML = `
            <div class="canasta-info">
                <div><strong>${item.nombre}</strong></div>
                <div>${item.cantidad} x $${item.precio_venta} = $${subtotal.toFixed(2)}</div>
            </div>
        `;
        div.addEventListener('dblclick', () => editarCanastaItem(index));
        listaCanasta.appendChild(div);
    });
    
    totalCanasta.textContent = `Total a pagar: $${total.toFixed(2)}`;
}

function editarCanastaItem(index) {
    if (index < 0 || index >= canasta.length) return;
    
    const item = canasta[index];
    const producto = productos.find(p => p.nombre === item.nombre);
    
    if (!producto) {
        alert('Producto no encontrado en el inventario.');
        return;
    }
    
    const nuevaCantidad = prompt(`Cantidad de '${item.nombre}' (0 para eliminar):`, item.cantidad);
    
    if (nuevaCantidad === null) return; // Usuario canceló
    
    const cantidad = parseInt(nuevaCantidad);
    
    if (isNaN(cantidad) || cantidad < 0) {
        alert('Cantidad inválida.');
        return;
    }
    
    if (cantidad === 0) {
        canasta.splice(index, 1);
    } else if (cantidad <= producto.cantidad) {
        canasta[index].cantidad = cantidad;
    } else {
        alert('Stock insuficiente.');
        return;
    }
    
    actualizarListaCanasta();
}

async function realizarPago() {
    const montoPagoInput = document.getElementById('monto-pago');
    if (!montoPagoInput) return;
    
    const montoPago = parseFloat(montoPagoInput.value);
    
    if (!montoPago || montoPago <= 0) {
        alert('Ingrese un monto de pago válido.');
        return;
    }
    
    const total = canasta.reduce((sum, item) => sum + (item.cantidad * item.precio_venta), 0);
    
    if (montoPago < total) {
        alert('El monto ingresado es insuficiente para cubrir el total.');
        return;
    }
    
    if (canasta.length === 0) {
        alert('La canasta está vacía.');
        return;
    }
    
    try {
        const response = await fetch('/api/venta', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                items: canasta,
                monto_pago: montoPago
            })
        });
        
        const result = await response.json();
        
        if (response.ok) {
            const vuelto = result.vuelto;
            alert(`Venta realizada exitosamente!\n\nTotal a pagar: $${total.toFixed(2)}\nMonto pagado: $${montoPago.toFixed(2)}\nVuelto: $${vuelto.toFixed(2)}`);
            
            // Limpiar canasta
            canasta = [];
            montoPagoInput.value = '';
            actualizarListaCanasta();
            await cargarProductos(); // Recargar productos para actualizar stock
        } else {
            alert(`Error: ${result.error}`);
        }
    } catch (error) {
        console.error('Error realizando venta:', error);
        alert('Error procesando la venta');
    }
}

// Funciones de stock
async function buscarProductosParaStock() {
    const buscarStockInput = document.getElementById('buscar-stock');
    if (!buscarStockInput) return;
    
    const query = buscarStockInput.value.trim();
    const resultados = await buscarProductosAPI(query);
    mostrarResultadosStock(resultados);
}

function mostrarResultadosStock(productosEncontrados) {
    const contenedor = document.getElementById('resultados-stock');
    if (!contenedor) return;
    
    contenedor.innerHTML = '';
    
    if (productosEncontrados.length === 0) {
        contenedor.innerHTML = '<p>No se encontraron productos.</p>';
        return;
    }
    
    productosEncontrados.forEach(producto => {
        const div = document.createElement('div');
        div.className = 'producto-item';
        div.innerHTML = `<div class="producto-nombre">${producto.nombre}</div>`;
        div.addEventListener('click', () => abrirFormularioStock(producto));
        contenedor.appendChild(div);
    });
}

function abrirFormularioStock(producto) {
    productoParaStock = producto;
    
    const tituloStock = document.getElementById('titulo-stock');
    if (tituloStock) {
        tituloStock.textContent = `Añadir Stock a ${producto.nombre}`;
    }
    
    const formStock = document.getElementById('form-stock');
    if (formStock) {
        formStock.reset();
    }
    
    cerrarModal('modal-stock');
    abrirModal('modal-form-stock');
}

async function añadirStock(event) {
    event.preventDefault();
    
    if (!productoParaStock) return;
    
    const precioInput = document.getElementById('precio-nuevo-lote');
    const cantidadInput = document.getElementById('cantidad-nueva');
    
    if (!precioInput || !cantidadInput) return;
    
    const precioCompra = parseFloat(precioInput.value);
    const cantidad = parseInt(cantidadInput.value);
    
    if (isNaN(precioCompra) || precioCompra <= 0) {
        alert('Ingrese un precio de compra válido.');
        return;
    }
    
    if (isNaN(cantidad) || cantidad <= 0) {
        alert('Ingrese una cantidad válida.');
        return;
    }
    
    try {
        const response = await fetch(`/api/productos/${encodeURIComponent(productoParaStock.nombre)}/stock`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                precio_compra: precioCompra,
                cantidad: cantidad
            })
        });
        
        const result = await response.json();
        
        if (response.ok) {
            mostrarMensaje('Stock añadido correctamente', 'exito');
            cerrarModal('modal-form-stock');
            await cargarProductos();
        } else {
            mostrarMensaje(result.error, 'error');
        }
    } catch (error) {
        console.error('Error añadiendo stock:', error);
        mostrarMensaje('Error añadiendo stock', 'error');
    }
}

// Función para mostrar mensajes
function mostrarMensaje(mensaje, tipo) {
    // Crear elemento de mensaje
    const div = document.createElement('div');
    div.className = `mensaje ${tipo}`;
    div.textContent = mensaje;
    
    // Posicionar el mensaje en la parte superior de la pantalla
    div.style.position = 'fixed';
    div.style.top = '20px';
    div.style.left = '50%';
    div.style.transform = 'translateX(-50%)';
    div.style.zIndex = '10000';
    div.style.maxWidth = '80%';
    
    // Añadir al cuerpo del documento
    document.body.appendChild(div);
    
    // Remover después de 5 segundos
    setTimeout(() => {
        if (div.parentNode) {
            div.parentNode.removeChild(div);
        }
    }, 5000);
}