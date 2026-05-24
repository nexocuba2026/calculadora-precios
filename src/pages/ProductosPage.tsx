import { useEffect, useState } from 'react';
import { supabase } from '../services/supabaseClient';
import type { Ingrediente, Categoria, Producto } from '../types';

interface IngredienteSeleccionado {
  ingrediente_id: number;
  cantidad: number;
  nombre?: string;
  mostrar_en_inicio: boolean;   // nuevo campo
}

export default function ProductosPage() {
  const [ingredientes, setIngredientes] = useState<Ingrediente[]>([]);
  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [productos, setProductos] = useState<Producto[]>([]);

  const [nombre, setNombre] = useState('');
  const [categoriaId, setCategoriaId] = useState<number | ''>('');
  const [imagen, setImagen] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [ingredientesSel, setIngredientesSel] = useState<IngredienteSeleccionado[]>([]);
  const [ingredienteIdActual, setIngredienteIdActual] = useState<number | ''>('');
  const [cantidadActual, setCantidadActual] = useState('');
  const [margen, setMargen] = useState<number>(30);
  const [costoTotal, setCostoTotal] = useState<number | null>(null);
  const [precioVenta, setPrecioVenta] = useState<number | null>(null);
  const [guardando, setGuardando] = useState(false);
  const [editandoProducto, setEditandoProducto] = useState<Producto | null>(null);

  const cargarDatos = async () => {
    const [{ data: ing }, { data: cat }, { data: prod }] = await Promise.all([
      supabase.from('ingredientes').select('*').order('id'),
      supabase.from('categorias').select('*').order('id'),
      supabase.from('productos').select('*').order('id'),
    ]);
    if (ing) setIngredientes(ing);
    if (cat) setCategorias(cat);
    if (prod) setProductos(prod);
  };

  useEffect(() => {
    cargarDatos();
  }, []);

  const cargarIngredientesProducto = async (productoId: number) => {
    const { data } = await supabase
      .from('productos_ingredientes')
      .select('ingrediente_id, cantidad, mostrar_en_inicio, ingredientes(nombre)')
      .eq('producto_id', productoId);
    if (data) {
      const seleccionados: IngredienteSeleccionado[] = data.map((item: any) => ({
        ingrediente_id: item.ingrediente_id,
        cantidad: item.cantidad,
        nombre: item.ingredientes?.nombre || '',
        mostrar_en_inicio: item.mostrar_en_inicio ?? false,
      }));
      setIngredientesSel(seleccionados);
    }
  };

  const handleEditar = (prod: Producto) => {
    setEditandoProducto(prod);
    setNombre(prod.nombre);
    setCategoriaId(prod.categoria_id ?? '');
    setMargen(prod.margen);
    setCostoTotal(prod.costo_total);
    setPrecioVenta(prod.precio_venta);
    setPreviewUrl(prod.imagen_url || '');
    setImagen(null);
    cargarIngredientesProducto(prod.id);
  };

  const cancelarEdicion = () => {
    setEditandoProducto(null);
    setNombre('');
    setCategoriaId('');
    setImagen(null);
    setPreviewUrl('');
    setIngredientesSel([]);
    setMargen(30);
    setCostoTotal(null);
    setPrecioVenta(null);
  };

  const agregarIngrediente = () => {
    if (ingredienteIdActual === '' || cantidadActual === '') return;
    const id = Number(ingredienteIdActual);
    const cantidad = parseFloat(cantidadActual);
    if (isNaN(cantidad) || cantidad <= 0) return;
    const existe = ingredientesSel.find((i) => i.ingrediente_id === id);
    if (existe) {
      setIngredientesSel(ingredientesSel.map((i) =>
        i.ingrediente_id === id ? { ...i, cantidad } : i
      ));
    } else {
      const nombreIng = ingredientes.find((ing) => ing.id === id)?.nombre || '';
      setIngredientesSel([...ingredientesSel, { ingrediente_id: id, cantidad, nombre: nombreIng, mostrar_en_inicio: false }]);
    }
    setIngredienteIdActual('');
    setCantidadActual('');
  };

  const quitarIngrediente = (id: number) => {
    setIngredientesSel(ingredientesSel.filter((i) => i.ingrediente_id !== id));
  };

  const toggleMostrarEnInicio = (id: number) => {
    setIngredientesSel(ingredientesSel.map(i =>
      i.ingrediente_id === id ? { ...i, mostrar_en_inicio: !i.mostrar_en_inicio } : i
    ));
  };

  const calcularPrecio = () => {
    if (ingredientesSel.length === 0) {
      alert('Agrega al menos un ingrediente');
      return;
    }
    let costo = 0;
    for (const sel of ingredientesSel) {
      const ing = ingredientes.find((i) => i.id === sel.ingrediente_id);
      if (ing) costo += ing.precio * sel.cantidad;
    }
    setCostoTotal(costo);
    const venta = costo * (1 + margen / 100);
    setPrecioVenta(venta);
  };

  const subirImagen = async (): Promise<string | null> => {
    if (!imagen) return null;
    const fileExt = imagen.name.split('.').pop();
    const fileName = `${Date.now()}-${Math.random().toString(36).substring(2)}.${fileExt}`;
    const { data, error } = await supabase.storage
      .from('imagenes')
      .upload(fileName, imagen, { cacheControl: '3600', upsert: false });
    if (error) {
      console.error(error);
      alert('Error al subir la imagen');
      return null;
    }
    const { data: urlData } = supabase.storage.from('imagenes').getPublicUrl(data.path);
    return urlData.publicUrl;
  };

  const guardarProducto = async () => {
    if (!nombre || categoriaId === '' || ingredientesSel.length === 0 || costoTotal === null || precioVenta === null) {
      alert('Completa todos los campos y calcula el precio');
      return;
    }
    setGuardando(true);
    const imagenUrl = await subirImagen();

    const datosProducto = {
      nombre,
      categoria_id: Number(categoriaId),
      margen,
      costo_total: costoTotal,
      precio_venta: precioVenta,
      imagen_url: imagenUrl || previewUrl,
    };

    if (editandoProducto) {
      const { error } = await supabase
        .from('productos')
        .update(datosProducto)
        .eq('id', editandoProducto.id);
      if (error) {
        console.error(error);
        alert('Error al actualizar producto');
        setGuardando(false);
        return;
      }
      await supabase.from('productos_ingredientes').delete().eq('producto_id', editandoProducto.id);
      const insumos = ingredientesSel.map((sel) => ({
        producto_id: editandoProducto.id,
        ingrediente_id: sel.ingrediente_id,
        cantidad: sel.cantidad,
        mostrar_en_inicio: sel.mostrar_en_inicio,   // guardar el flag
      }));
      await supabase.from('productos_ingredientes').insert(insumos);
    } else {
      const { data: productoData, error } = await supabase
        .from('productos')
        .insert([datosProducto])
        .select();
      if (error || !productoData?.length) {
        console.error(error);
        alert('Error al guardar producto');
        setGuardando(false);
        return;
      }
      const nuevoId = productoData[0].id;
      const insumos = ingredientesSel.map((sel) => ({
        producto_id: nuevoId,
        ingrediente_id: sel.ingrediente_id,
        cantidad: sel.cantidad,
        mostrar_en_inicio: sel.mostrar_en_inicio,
      }));
      await supabase.from('productos_ingredientes').insert(insumos);
    }

    cancelarEdicion();
    setGuardando(false);
    cargarDatos();
  };

  const eliminarProducto = async (id: number) => {
    if (confirm('¿Eliminar producto?')) {
      await supabase.from('productos').delete().eq('id', id);
      cargarDatos();
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setImagen(file);
      setPreviewUrl(URL.createObjectURL(file));
    }
  };

  return (
    <div className="p-4 max-w-6xl mx-auto">
      <h2 className="text-2xl font-bold text-orange-500 mb-4">
        {editandoProducto ? 'Editar producto' : 'Nuevo producto'}
      </h2>

      <div className="bg-gray-800 p-4 rounded-lg mb-8 space-y-4">
        <input
          type="text"
          placeholder="Nombre del producto"
          required
          value={nombre}
          onChange={(e) => setNombre(e.target.value)}
          className="w-full p-2 rounded bg-gray-700 text-white"
        />

        <select
          value={categoriaId}
          onChange={(e) => setCategoriaId(e.target.value ? Number(e.target.value) : '')}
          className="w-full p-2 rounded bg-gray-700 text-white"
        >
          <option value="">Selecciona una categoría</option>
          {categorias.map((cat) => (
            <option key={cat.id} value={cat.id}>{cat.nombre}</option>
          ))}
        </select>

        <div>
          <label className="text-sm">Imagen del producto</label>
          <input type="file" accept="image/*" onChange={handleFileChange} className="text-white" />
          {previewUrl && <img src={previewUrl} alt="Preview" className="mt-2 h-32 object-cover rounded" />}
        </div>

        <div>
          <h3 className="font-bold mb-2">Ingredientes</h3>
          <div className="flex gap-2 mb-2">
            <select
              value={ingredienteIdActual}
              onChange={(e) => setIngredienteIdActual(e.target.value ? Number(e.target.value) : '')}
              className="flex-1 p-2 rounded bg-gray-700 text-white"
            >
              <option value="">Elige ingrediente</option>
              {ingredientes.map((ing) => (
                <option key={ing.id} value={ing.id}>
                  {ing.nombre} (${ing.precio}/{ing.unidad || 'unidad'})
                </option>
              ))}
            </select>
            <input
              type="number"
              step="any"
              placeholder="Cantidad"
              value={cantidadActual}
              onChange={(e) => setCantidadActual(e.target.value)}
              className="w-24 p-2 rounded bg-gray-700 text-white"
            />
            <button
              type="button"
              onClick={agregarIngrediente}
              className="bg-green-600 px-3 py-1 rounded text-white hover:bg-green-500"
            >
              Agregar
            </button>
          </div>
          <ul className="space-y-2">
            {ingredientesSel.map((item) => (
              <li key={item.ingrediente_id} className="flex items-center justify-between bg-gray-700 p-2 rounded">
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={item.mostrar_en_inicio}
                    onChange={() => toggleMostrarEnInicio(item.ingrediente_id)}
                    className="h-4 w-4 accent-orange-500"
                  />
                  <span>{item.nombre} - {item.cantidad} {ingredientes.find(i => i.id === item.ingrediente_id)?.unidad || ''}</span>
                </div>
                <button onClick={() => quitarIngrediente(item.ingrediente_id)} className="text-red-400 hover:text-red-300 ml-4">
                  Quitar
                </button>
              </li>
            ))}
          </ul>
          <p className="text-xs text-gray-400 mt-1">Marca los ingredientes que quieres que aparezcan en la tarjeta del inicio.</p>
        </div>

        <div>
          <label className="block mb-1">Margen de ganancia</label>
          <select
            value={margen}
            onChange={(e) => setMargen(Number(e.target.value))}
            className="w-full p-2 rounded bg-gray-700 text-white"
          >
            <option value={30}>30%</option>
            <option value={35}>35%</option>
            <option value={40}>40%</option>
            <option value={45}>45%</option>
            <option value={50}>50%</option>
          </select>
        </div>

        <button
          type="button"
          onClick={calcularPrecio}
          className="bg-blue-600 px-4 py-2 rounded text-white font-bold hover:bg-blue-500"
        >
          Calcular precio
        </button>

        {costoTotal !== null && (
          <div className="bg-gray-700 p-3 rounded">
            <p>Costo total: <span className="text-orange-400 font-bold">${costoTotal.toFixed(2)}</span></p>
            <p>Precio de venta ({margen}%): <span className="text-green-400 font-bold text-lg">${precioVenta?.toFixed(2)}</span></p>
          </div>
        )}

        <div className="flex gap-2">
          <button
            onClick={guardarProducto}
            disabled={guardando}
            className="bg-orange-500 px-6 py-2 rounded text-white font-bold hover:bg-orange-600 disabled:opacity-50"
          >
            {guardando ? 'Guardando...' : editandoProducto ? 'Actualizar producto' : 'Confirmar y guardar producto'}
          </button>
          {editandoProducto && (
            <button
              onClick={cancelarEdicion}
              className="bg-gray-600 px-4 py-2 rounded text-white hover:bg-gray-500"
            >
              Cancelar edición
            </button>
          )}
        </div>
      </div>

      <h3 className="text-xl font-bold text-orange-400 mb-2">Productos guardados</h3>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {productos.map((prod) => (
          <div key={prod.id} className="bg-gray-800 rounded-lg p-3 flex flex-col">
            {prod.imagen_url && <img src={prod.imagen_url} alt={prod.nombre} className="h-40 w-full object-cover rounded mb-2" />}
            <h4 className="font-bold text-lg">{prod.nombre}</h4>
            <p className="text-sm text-gray-400">
              Categoría: {categorias.find(c => c.id === prod.categoria_id)?.nombre || 'Sin categoría'}
            </p>
            <p className="text-sm text-gray-300">Costo: ${prod.costo_total?.toFixed(2)}</p>
            <p className="text-orange-400 font-bold">Venta: ${prod.precio_venta?.toFixed(2)}</p>
            <p className="text-xs text-gray-500">Margen: {prod.margen}%</p>
            <div className="mt-auto flex gap-2 pt-2">
              <button
                onClick={() => handleEditar(prod)}
                className="bg-blue-600 px-3 py-1 rounded text-sm hover:bg-blue-500"
              >
                Editar
              </button>
              <button
                onClick={() => eliminarProducto(prod.id)}
                className="bg-red-600 px-3 py-1 rounded text-sm hover:bg-red-500"
              >
                Eliminar
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}