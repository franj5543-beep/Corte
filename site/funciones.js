// Un apartado por cada cosa que ofrece la app. Las que ya tienen pantalla propia enlazan a ella.
const p = (id, name, text, icon, x) => ({ id, name, text, icon, href: '#f-' + id, ...x });
export const FUNCS = [
  ['Editar', [
    p('editar', 'Editar un vídeo', 'Lo subes y sale listo', '<path d="M4 5h16v14H4zM10 9v6l5-3z"/>', { btn: 'Subir y editar', attr: 'data-look="look-viral"', does: ['Quita silencios, muletillas y palabras repetidas', 'Abre con tu mejor frase, si encuentra una buena', 'Pone subtítulos con las palabras fuertes en grande', 'Hace zoom donde sube la voz y añade efectos de sonido'], after: 'Al terminar lo descargas, o le pides cambios escribiéndolos.' }),
    p('estilo', 'Editar con mi estilo', 'Copia cómo haces tus vídeos', '<path d="M4 20l4-1L19 8l-3-3L5 16zM14 7l3 3"/>', { does: ['Mide tu ritmo, tus cortes y tu formato', 'Con la IA, copia también tus subtítulos y tus colores', 'Se lo enseñas una vez y lo recuerda'], after: 'Valen de 1 a 8 vídeos tuyos que ya estén editados.' }),
    p('clips', 'Clips de un vídeo largo', 'Los mejores momentos de un directo', '<path d="M4 4h6v16H4zM14 4h6v7h-6zM14 15h6v5h-6z"/>', { btn: 'Subir el vídeo largo', attr: 'data-clips', does: ['Busca los momentos con más interés', 'Saca de 3 a 12 clips, cada uno con su título', 'Pone tu cámara arriba y el juego debajo si hace falta'], after: 'Tú eliges cuáles se montan y ajustas dónde empiezan y acaban.' }),
    p('formato', 'Cambiar de formato', 'El mismo vídeo para otra red', '<path d="M3 7h11v10H3zM17 4h4v16h-4z"/>', { btn: 'Subir un vídeo', attr: 'data-do="formato"', does: ['Lo adapta a TikTok, Reels, Shorts, YouTube, X y otras', 'Recorta siguiendo lo importante o lo deja entero con fondo', 'No corta nada de lo que dices'], after: 'Eliges la red al final, viendo ya tu vídeo.' }),
    p('planos', 'Añadir fotos y vídeos encima', 'Para ilustrar lo que cuentas', '<path d="M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4"/>', { btn: 'Subir un vídeo', attr: 'data-do="planos"', does: ['Pone fotos o vídeos mientras sigue sonando tu voz', 'A pantalla entera o en una ventana', 'Tú decides en qué segundo entra cada uno'], after: 'Primero subes tu vídeo y después las fotos.' }),
  ]],
  ['Subtítulos y textos', [
    p('subtitulos', 'Solo subtítulos', 'Sin cortar nada', '<path d="M4 5h16v14H4zM7 12h4M13 12h4M7 15h8"/>', { btn: 'Subir un vídeo', attr: 'data-do="subs"', does: ['Escribe lo que dices, palabra por palabra', 'Puedes corregir cualquier palabra', 'También los descargas en un archivo para YouTube'], after: 'El vídeo dura lo mismo que el original.' }),
    p('traducir', 'Traducir subtítulos', 'A 10 idiomas más', '<path d="M4 6h10M9 4v2M6 6c1 4 4 6 7 7M12 6c-1 4-4 6-8 7M13 20l4-9 4 9M14.500 17h5"/>', { ai: true, btn: 'Subir un vídeo', attr: 'data-do="subs"', does: ['Inglés, portugués, francés, italiano, alemán y más', 'Mantiene los tiempos de cada frase', 'Tu voz no cambia, solo el texto'], after: 'Al terminar, eliges el idioma en «Subtítulos».' }),
    p('rotulos', 'Poner rótulos', 'Títulos y datos sobre el vídeo', '<path d="M5 6h14M12 6v13M9 19h6"/>', { btn: 'Subir un vídeo', attr: 'data-do="rotulos"', does: ['Escribes el texto que quieras', 'Eliges cuándo aparece y dónde', 'Sirve para nombres, precios, pasos o avisos'], after: 'Puedes poner hasta 30 en un vídeo.' }),
  ]],
  ['Antes de grabar', [
    p('tendencias', 'Tendencias de tu nicho', 'Qué está funcionando ahora', '<path d="M4 17l6-6 4 4 6-8M15 7h5v5"/>', { href: '#tendencias', ai: true }),
    p('guion', 'Escribir un guion', 'Con tu forma de hablar', '<path d="M5 3h10l4 4v14H5zM9 11h6M9 15h6"/>', { href: '#escribir', ai: true }),
    p('canal', 'Aprender de mi canal', 'Cómo hablas y de qué vas', '<path d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c0-4 3.500-6 8-6s8 2 8 6"/>', { href: '#canal', ai: true }),
  ]],
  ['Para publicar', [
    p('portada', 'Hacer una portada', 'Miniaturas que se leen', '<path d="M4 5h16v14H4zM8 10h8M8 14h5"/>', { href: '#portada' }),
    p('textos', 'Título, descripción y hashtags', 'Sacados de lo que dices', '<path d="M5 9h14M5 15h14M10 4L8 20M16 4l-2 16"/>', { ai: true, btn: 'Subir un vídeo', attr: 'data-do="publicar"', does: ['Varios títulos para elegir', 'Descripción y hashtags listos para copiar', 'Un comentario para fijar y capítulos si es largo'], after: 'Si ya lo editaste aquí, ábrelo desde «Mis borradores» y entra en «Textos y publicación».' }),
    p('calendario', 'Calendario', 'Qué publicar cada día', '<path d="M4 6h16v14H4zM4 11h16M8 3v5M16 3v5"/>', { href: '#calendario' }),
    p('borradores', 'Mis borradores', 'Los vídeos que has guardado', '<path d="M6 4h12v16l-6-4-6 4z"/>', { href: '#borradores' }),
  ]],
];
export function makeFuncs({ main, ico, ia, style }) {
  return {
    async list() {
      const L = FUNCS.map(([t, a]) => [t, a.filter(f => ia() || !f.ai)]).filter(g => g[1].length);
      main.innerHTML = `<section class="lead"><h1>Todo lo que puedes hacer</h1><p>Cada cosa tiene su apartado. Si solo quieres un vídeo editado, empieza por el primero.</p></section>${L.map(([t, a]) => `<section><h2>${t}</h2><div class="funcs">${a.map(f => `<a href="${f.href}">${ico(f.icon, 26)}<span><b>${f.name}</b><small>${f.text}</small></span></a>`).join('')}</div></section>`).join('')}`;
    },
    async page(id) {
      const f = FUNCS.flatMap(g => g[1]).find(f => f.id === id && f.does && (ia() || !f.ai)); if (!f) return false;
      const mine = id === 'estilo' && style(), file = t => `<label class="btn${mine ? '' : ' hot big'}">${t}<input type="file" id="u-home" accept="video/*,.mov,.mp4,.webm" multiple></label>`;
      main.innerHTML = `<a class="back" href="#funciones">Todas las funciones</a><section class="lead fn"><h1>${f.name}</h1><ul class="sum">${f.does.filter(d => ia() || !d.startsWith('Con la IA')).map(d => `<li>${d}</li>`).join('')}</ul>
      <div class="row">${id === 'estilo' ? (mine ? '<label class="btn hot big" for="pick" data-look="mi-canal">Subir y editar</label>' + file('Enseñarte otros vídeos') : file('Enseñar mis vídeos')) : `<label class="btn hot big" for="pick" ${f.attr}>${f.btn}</label>`}</div>
      ${id === 'estilo' ? '<a href="#estilos">Ajustar mis estilos a mano</a>' : ''}
      <input type="file" id="pick" class="sr" tabindex="-1" aria-hidden="true" accept="video/*,.mov,.mp4,.webm,.mkv"><p class="dim">${f.after}</p><p class="dim">El vídeo se edita en tu dispositivo y no se sube a ningún sitio.</p></section>`;
      return true;
    },
  };
}
