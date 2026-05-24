import { useState } from 'react';
import { supabase } from '../services/supabaseClient';
import type { Ingrediente } from '../types';

interface Props {
  onSave: () => void;        // callback para refrescar la lista
  ingredienteEditar?: Ingrediente | null; // si se edita, se pasa el existente
  onCancel?: () => void;
}

export default function IngredienteForm({ onSave, ingredienteEditar, onCancel }: Props) {
  const [nombre, setNombre] = useState(ingredienteEditar?.nombre || '');
  const [unidad, setUnidad] = useState(ingredienteEditar?.unidad || '');
  const [cantidad, setCantidad] = useState(ingredienteEditar?.cantidad?.toString() || '');
  const [caracteristicas, setCaracteristicas] = useState(ingredienteEditar?.caracteristicas || '');
  const [precio, setPrecio] = useState(ingredienteEditar?.precio?.toString() || '');
  const [imagen, setImagen] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState(ingredienteEditar?.imagen_url || '');
  const [cargando, setCargando] = useState(false);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setImagen(file);
      setPreviewUrl(URL.createObjectURL(file));
    }
  };

  const subirImagen = async (): Promise<string | null> => {
    if (!imagen) return ingredienteEditar?.imagen_url || null; // si no hay archivo nuevo, mantener anterior
    const fileExt = imagen.name.split('.').pop();
    const fileName = `${Date.now()}-${Math.random().toString(36).substring(2)}.${fileExt}`;
    const { data, error } = await supabase.storage
      .from('imagenes')
      .upload(fileName, imagen, { cacheControl: '3600', upsert: false });
    if (error) {
      console.error('Error al subir imagen:', error.message);
      return null;
    }
    const { data: urlData } = supabase.storage.from('imagenes').getPublicUrl(data.path);
    return urlData.publicUrl;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setCargando(true);
    const imagenUrl = await subirImagen();
    if (!imagenUrl && imagen) {
      alert('No se pudo subir la imagen, intenta de nuevo.');
      setCargando(false);
      return;
    }
    const datos = {
      nombre,
      unidad: unidad || null,
      cantidad: cantidad ? parseFloat(cantidad) : null,
      caracteristicas: caracteristicas || null,
      precio: parseFloat(precio),
      imagen_url: imagenUrl,
    };
    if (ingredienteEditar) {
      // Actualizar
      const { error } = await supabase
        .from('ingredientes')
        .update(datos)
        .eq('id', ingredienteEditar.id);
      if (error) console.error('Error al actualizar:', error.message);
    } else {
      // Insertar
      const { error } = await supabase
        .from('ingredientes')
        .insert([datos]);
      if (error) console.error('Error al insertar:', error.message);
    }
    setCargando(false);
    onSave();
  };

  return (
    <form onSubmit={handleSubmit} className="bg-gray-800 p-4 rounded-lg mb-6 space-y-4">
      <input
        type="text"
        placeholder="Nombre"
        required
        value={nombre}
        onChange={(e) => setNombre(e.target.value)}
        className="w-full p-2 rounded bg-gray-700 text-white"
      />
      <div className="grid grid-cols-2 gap-4">
        <input
          type="text"
          placeholder="Unidad (ej. kg, g, unidad)"
          value={unidad}
          onChange={(e) => setUnidad(e.target.value)}
          className="p-2 rounded bg-gray-700 text-white"
        />
        <input
          type="number"
          step="any"
          placeholder="Cantidad (opcional)"
          value={cantidad}
          onChange={(e) => setCantidad(e.target.value)}
          className="p-2 rounded bg-gray-700 text-white"
        />
      </div>
      <textarea
        placeholder="Características"
        value={caracteristicas}
        onChange={(e) => setCaracteristicas(e.target.value)}
        className="w-full p-2 rounded bg-gray-700 text-white"
      />
      <input
        type="number"
        step="0.01"
        placeholder="Precio por unidad base"
        required
        value={precio}
        onChange={(e) => setPrecio(e.target.value)}
        className="w-full p-2 rounded bg-gray-700 text-white"
      />
      <div>
        <label className="block text-sm mb-1">Imagen (opcional)</label>
        <input type="file" accept="image/*" onChange={handleFileChange} className="text-white" />
        {previewUrl && <img src={previewUrl} alt="Vista previa" className="mt-2 h-32 object-cover rounded" />}
      </div>
      <div className="flex gap-2">
        <button type="submit" disabled={cargando} className="bg-orange-500 px-4 py-2 rounded text-white font-bold hover:bg-orange-600 disabled:opacity-50">
          {cargando ? 'Guardando...' : ingredienteEditar ? 'Actualizar' : 'Agregar Ingrediente'}
        </button>
        {onCancel && (
          <button type="button" onClick={onCancel} className="bg-gray-600 px-4 py-2 rounded text-white hover:bg-gray-500">
            Cancelar
          </button>
        )}
      </div>
    </form>
  );
}