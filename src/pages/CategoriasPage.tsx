import { useEffect, useState } from 'react';
import { supabase } from '../services/supabaseClient';
import type { Categoria } from '../types';

export default function CategoriasPage() {
  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [nombre, setNombre] = useState('');
  const [editandoId, setEditandoId] = useState<number | null>(null);
  const [imagen, setImagen] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState('');

  const cargarCategorias = async () => {
    const { data, error } = await supabase.from('categorias').select('*').order('id', { ascending: true });
    if (error) console.error(error);
    else setCategorias(data || []);
  };

  useEffect(() => {
    cargarCategorias();
  }, []);

  const subirImagen = async (): Promise<string | null> => {
    if (!imagen) return null;
    const fileExt = imagen.name.split('.').pop();
    const fileName = `${Date.now()}-${Math.random().toString(36).substring(2)}.${fileExt}`;
    const { data, error } = await supabase.storage
      .from('imagenes')
      .upload(fileName, imagen, { cacheControl: '3600', upsert: false });
    if (error) {
      console.error(error);
      return null;
    }
    const { data: urlData } = supabase.storage.from('imagenes').getPublicUrl(data.path);
    return urlData.publicUrl;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const imagenUrl = await subirImagen();
    const datos = { nombre, imagen_url: imagenUrl };
    if (editandoId) {
      const { error } = await supabase.from('categorias').update(datos).eq('id', editandoId);
      if (error) console.error(error);
    } else {
      const { error } = await supabase.from('categorias').insert([datos]);
      if (error) console.error(error);
    }
    setNombre('');
    setEditandoId(null);
    setImagen(null);
    setPreviewUrl('');
    cargarCategorias();
  };

  const handleEditar = (cat: Categoria) => {
    setEditandoId(cat.id);
    setNombre(cat.nombre);
    setPreviewUrl(cat.imagen_url || '');
    setImagen(null);
  };

  const handleEliminar = async (id: number) => {
    if (confirm('¿Eliminar categoría?')) {
      await supabase.from('categorias').delete().eq('id', id);
      cargarCategorias();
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
    <div className="max-w-2xl mx-auto p-4">
      <h2 className="text-2xl font-bold text-orange-500 mb-4">Categorías</h2>
      
      <form onSubmit={handleSubmit} className="bg-gray-800 p-4 rounded-lg mb-6 space-y-4">
        <input
          type="text"
          placeholder="Nombre de la categoría"
          required
          value={nombre}
          onChange={(e) => setNombre(e.target.value)}
          className="w-full p-2 rounded bg-gray-700 text-white"
        />
        <div>
          <label className="text-sm">Imagen (opcional)</label>
          <input type="file" accept="image/*" onChange={handleFileChange} className="text-white" />
          {previewUrl && <img src={previewUrl} alt="Preview" className="mt-2 h-24 object-cover rounded" />}
        </div>
        <button type="submit" className="bg-orange-500 px-4 py-2 rounded text-white font-bold hover:bg-orange-600">
          {editandoId ? 'Actualizar' : 'Agregar Categoría'}
        </button>
        {editandoId && (
          <button type="button" onClick={() => { setEditandoId(null); setNombre(''); setPreviewUrl(''); setImagen(null); }} className="bg-gray-600 px-4 py-2 rounded text-white hover:bg-gray-500 ml-2">
            Cancelar
          </button>
        )}
      </form>

      <div className="space-y-2">
        {categorias.map((cat) => (
          <div key={cat.id} className="bg-gray-800 p-3 rounded flex justify-between items-center">
            <div className="flex items-center gap-3">
              {cat.imagen_url && <img src={cat.imagen_url} alt={cat.nombre} className="h-12 w-12 object-cover rounded" />}
              <span className="font-bold">{cat.nombre}</span>
            </div>
            <div className="flex gap-2">
              <button onClick={() => handleEditar(cat)} className="bg-blue-600 px-3 py-1 rounded text-sm hover:bg-blue-500">Editar</button>
              <button onClick={() => handleEliminar(cat.id)} className="bg-red-600 px-3 py-1 rounded text-sm hover:bg-red-500">Eliminar</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}