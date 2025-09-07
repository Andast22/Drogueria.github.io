from flask import Flask, request, jsonify, render_template
from flask_cors import CORS
import json
import math
import os
from datetime import datetime

app = Flask(__name__)
CORS(app)

class Producto:
    """Clase para manejar productos."""
    def __init__(self, nombre, descripcion, categoria, presentacion, cantidad_por_presentacion,
                 unidad_medida, precio_compra, precio_venta, cantidad,
                 fecha_vencimiento, lote, temperatura, condiciones, medicamento_controlado, proveedor):
        self.nombre = nombre
        self.descripcion = descripcion
        self.categoria = categoria
        self.presentacion = presentacion
        self.cantidad_por_presentacion = cantidad_por_presentacion
        self.unidad_medida = unidad_medida
        self.precio_compra = precio_compra
        self.precio_venta = precio_venta
        self.cantidad = cantidad
        self.fecha_vencimiento = fecha_vencimiento
        self.lote = lote
        self.temperatura = temperatura
        self.condiciones = condiciones
        self.medicamento_controlado = medicamento_controlado
        self.proveedor = proveedor

    def a_diccionario(self):
        return {
            'nombre': self.nombre,
            'descripcion': self.descripcion,
            'categoria': self.categoria,
            'presentacion': self.presentacion,
            'cantidad_por_presentacion': self.cantidad_por_presentacion,
            'unidad_medida': self.unidad_medida,
            'precio_compra': self.precio_compra,
            'precio_venta': self.precio_venta,
            'cantidad': self.cantidad,
            'fecha_vencimiento': self.fecha_vencimiento,
            'lote': self.lote,
            'temperatura': self.temperatura,
            'condiciones': self.condiciones,
            'medicamento_controlado': self.medicamento_controlado,
            'proveedor': self.proveedor
        }

    @staticmethod
    def de_diccionario(datos):
        return Producto(
            datos.get('nombre', ''),
            datos.get('descripcion', ''),
            datos.get('categoria', ''),
            datos.get('presentacion', ''),
            datos.get('cantidad_por_presentacion', 0),
            datos.get('unidad_medida', ''),
            datos.get('precio_compra', 0.0),
            datos.get('precio_venta', 0.0),
            datos.get('cantidad', 0),
            datos.get('fecha_vencimiento', ''),
            datos.get('lote', ''),
            datos.get('temperatura', ''),
            datos.get('condiciones', ''),
            datos.get('medicamento_controlado', False),
            datos.get('proveedor', '')
        )

# Categorías disponibles
CATEGORIAS = {
    "Medicamentos (sólidos)": {
        "presentaciones": ["Tableta", "Cápsula", "Comprimido"],
        "unidades": ["mg", "g", "unidad", "blister", "caja"]
    },
    "Medicamentos (líquidos)": {
        "presentaciones": ["Jarabe", "Suspensión", "Gotas"],
        "unidades": ["ml", "L", "gotas", "frasco"]
    },
    "Inyectables": {
        "presentaciones": ["Ampolla", "Vial", "Carpule"],
        "unidades": ["ml", "unidad", "caja"]
    },
    "Tópicos": {
        "presentaciones": ["Crema", "Pomada", "Gel", "Spray", "Loción"],
        "unidades": ["g", "ml", "tubo", "frasco"]
    },
    "Supositorios/Óvulos": {
        "presentaciones": ["Supositorio", "Óvulo"],
        "unidades": ["unidad", "caja"]
    },
    "Parches/Inhaladores": {
        "presentaciones": ["Parche", "Inhalador"],
        "unidades": ["unidad", "dosis/inhalación", "caja"]
    },
    "Dispositivos médicos": {
        "presentaciones": ["Jeringa", "Guantes", "Mascarilla"],
        "unidades": ["unidad", "paquete", "caja"]
    },
    "Suplementos/Vitaminas": {
        "presentaciones": ["Tableta", "Cápsula", "Jarabe"],
        "unidades": ["mg", "g", "ml", "frasco", "blister", "caja"]
    },
    "Cuidado personal": {
        "presentaciones": ["Shampoo", "Jabón", "Crema"],
        "unidades": ["ml", "g", "frasco", "tubo", "caja"]
    },
    "Higiene/desinfección": {
        "presentaciones": ["Alcohol", "Gel antibacterial"],
        "unidades": ["ml", "L", "frasco", "galón"]
    },
    "Infantil": {
        "presentaciones": ["Pañales", "Fórmula láctea"],
        "unidades": ["unidad", "paquete", "lata", "caja"]
    },
    "Cosméticos": {
        "presentaciones": ["Maquillaje", "Bloqueador", "Perfume"],
        "unidades": ["ml", "g", "frasco", "tubo", "caja"]
    }
}

def cargar_productos():
    """Cargar productos desde archivo JSON."""
    try:
        with open("productos.json", "r", encoding='utf-8') as archivo:
            productos_data = json.load(archivo)
            return [Producto.de_diccionario(p) for p in productos_data]
    except FileNotFoundError:
        return []

def guardar_productos(productos):
    """Guardar productos en archivo JSON."""
    with open("productos.json", "w", encoding='utf-8') as archivo:
        json.dump([p.a_diccionario() for p in productos], archivo, ensure_ascii=False, indent=2)

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/api/categorias')
def get_categorias():
    """Obtener categorías disponibles."""
    return jsonify(CATEGORIAS)

@app.route('/api/productos')
def get_productos():
    """Obtener todos los productos."""
    productos = cargar_productos()
    return jsonify([p.a_diccionario() for p in productos])

@app.route('/api/productos/buscar')
def buscar_productos():
    """Buscar productos por nombre."""
    query = request.args.get('q', '').lower()
    productos = cargar_productos()
    
    if query:
        productos_filtrados = [p for p in productos if query in p.nombre.lower()]
    else:
        productos_filtrados = productos
    
    return jsonify([p.a_diccionario() for p in productos_filtrados])

@app.route('/api/productos', methods=['POST'])
def agregar_producto():
    """Agregar un nuevo producto."""
    data = request.json
    productos = cargar_productos()
    
    # Validar que no exista un producto con el mismo nombre
    if any(p.nombre.lower() == data['nombre'].lower() for p in productos):
        return jsonify({'error': f"Ya existe un producto con el nombre '{data['nombre']}'"}), 400
    
    # Validar campos requeridos
    campos_requeridos = ['nombre', 'descripcion', 'categoria', 'presentacion', 
                        'cantidad_por_presentacion', 'unidad_medida', 'precio_compra', 
                        'cantidad', 'fecha_vencimiento', 'lote', 'temperatura', 
                        'condiciones', 'proveedor']
    
    for campo in campos_requeridos:
        if not data.get(campo):
            return jsonify({'error': f'El campo {campo} es requerido'}), 400
    
    # Calcular precio de venta
    precio_venta = math.ceil(float(data['precio_compra']) * 1.3)
    
    # Crear nuevo producto
    nuevo_producto = Producto(
        data['nombre'],
        data['descripcion'],
        data['categoria'],
        data['presentacion'],
        int(data['cantidad_por_presentacion']),
        data['unidad_medida'],
        float(data['precio_compra']),
        precio_venta,
        int(data['cantidad']),
        data['fecha_vencimiento'],
        data['lote'],
        data['temperatura'],
        data['condiciones'],
        bool(data.get('medicamento_controlado', False)),
        data['proveedor']
    )
    
    productos.append(nuevo_producto)
    guardar_productos(productos)
    
    return jsonify({'message': f"Producto '{data['nombre']}' añadido correctamente"}), 201

@app.route('/api/productos/<nombre>', methods=['PUT'])
def editar_producto(nombre):
    """Editar un producto existente."""
    data = request.json
    productos = cargar_productos()
    
    # Buscar el producto
    producto = None
    for p in productos:
        if p.nombre == nombre:
            producto = p
            break
    
    if not producto:
        return jsonify({'error': 'Producto no encontrado'}), 404
    
    # Validar que no exista otro producto con el mismo nombre
    if any(p.nombre.lower() == data['nombre'].lower() for p in productos if p != producto):
        return jsonify({'error': f"Ya existe un producto con el nombre '{data['nombre']}'"}), 400
    
    # Actualizar producto
    producto.nombre = data['nombre']
    producto.descripcion = data['descripcion']
    producto.categoria = data['categoria']
    producto.presentacion = data['presentacion']
    producto.cantidad_por_presentacion = int(data['cantidad_por_presentacion'])
    producto.unidad_medida = data['unidad_medida']
    producto.precio_compra = float(data['precio_compra'])
    producto.precio_venta = math.ceil(float(data['precio_compra']) * 1.3)
    producto.cantidad = int(data['cantidad'])
    producto.fecha_vencimiento = data['fecha_vencimiento']
    producto.lote = data['lote']
    producto.temperatura = data['temperatura']
    producto.condiciones = data['condiciones']
    producto.medicamento_controlado = bool(data.get('medicamento_controlado', False))
    producto.proveedor = data['proveedor']
    
    guardar_productos(productos)
    
    return jsonify({'message': f"Producto '{data['nombre']}' actualizado correctamente"})

@app.route('/api/productos/<nombre>', methods=['DELETE'])
def eliminar_producto(nombre):
    """Eliminar un producto."""
    productos = cargar_productos()
    
    # Buscar y eliminar el producto
    productos_filtrados = [p for p in productos if p.nombre != nombre]
    
    if len(productos_filtrados) == len(productos):
        return jsonify({'error': 'Producto no encontrado'}), 404
    
    guardar_productos(productos_filtrados)
    
    return jsonify({'message': f"Producto '{nombre}' eliminado correctamente"})

@app.route('/api/productos/<nombre>/stock', methods=['PUT'])
def añadir_stock(nombre):
    """Añadir stock a un producto existente."""
    data = request.json
    productos = cargar_productos()
    
    # Buscar el producto
    producto = None
    for p in productos:
        if p.nombre == nombre:
            producto = p
            break
    
    if not producto:
        return jsonify({'error': 'Producto no encontrado'}), 404
    
    nuevo_precio = float(data['precio_compra'])
    nueva_cantidad = int(data['cantidad'])
    
    if nuevo_precio <= 0 or nueva_cantidad <= 0:
        return jsonify({'error': 'Precio y cantidad deben ser valores positivos'}), 400
    
    # Calcular promedio ponderado
    total_actual = producto.cantidad
    precio_actual = producto.precio_compra
    total_nuevo = total_actual + nueva_cantidad
    
    if total_nuevo == 0:
        precio_promedio = nuevo_precio
    else:
        precio_promedio = ((precio_actual * total_actual) + (nuevo_precio * nueva_cantidad)) / total_nuevo
    
    producto.cantidad += nueva_cantidad
    producto.precio_compra = precio_promedio
    producto.precio_venta = math.ceil(precio_promedio * 1.3)
    
    guardar_productos(productos)
    
    return jsonify({
        'message': 'Stock añadido correctamente',
        'nuevo_precio_compra': precio_promedio,
        'nuevo_precio_venta': producto.precio_venta,
        'nueva_cantidad': producto.cantidad
    })

@app.route('/api/venta', methods=['POST'])
def realizar_venta():
    """Procesar una venta."""
    data = request.json
    productos = cargar_productos()
    
    items_venta = data.get('items', [])
    monto_pago = float(data.get('monto_pago', 0))
    
    # Calcular total
    total = 0
    productos_dict = {p.nombre: p for p in productos}
    
    for item in items_venta:
        nombre_producto = item['nombre']
        cantidad = int(item['cantidad'])
        
        if nombre_producto not in productos_dict:
            return jsonify({'error': f'Producto {nombre_producto} no encontrado'}), 404
        
        producto = productos_dict[nombre_producto]
        
        if cantidad > producto.cantidad:
            return jsonify({'error': f'Stock insuficiente para {nombre_producto}'}), 400
        
        total += cantidad * producto.precio_venta
    
    # Verificar pago suficiente
    if monto_pago < total:
        return jsonify({'error': 'Monto insuficiente'}), 400
    
    # Procesar venta - reducir stock
    for item in items_venta:
        nombre_producto = item['nombre']
        cantidad = int(item['cantidad'])
        producto = productos_dict[nombre_producto]
        producto.cantidad -= cantidad
    
    guardar_productos(productos)
    
    vuelto = monto_pago - total
    
    return jsonify({
        'message': 'Venta realizada exitosamente',
        'total': total,
        'monto_pago': monto_pago,
        'vuelto': vuelto
    })

if __name__ == '__main__':
    app.run(debug=True)