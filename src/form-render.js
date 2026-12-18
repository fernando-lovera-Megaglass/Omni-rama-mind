// Cómo se pinta cada campo de un formulario: lo comparten la página pública (src/form-public.js) y la vista previa
// del editor (src/marketing-forms.js). Sin dependencias, para que la página pública cargue ligera.
// Hecho por: Orlando Genaro Flores.
export const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export function fieldHtml(c) {
  const req = c.required ? ' required' : '';
  const label = `${esc(c.label)}${c.required ? ' <span class="fpub__req">*</span>' : ''}`;
  const ph = c.placeholder ? ` placeholder="${esc(c.placeholder)}"` : '';
  if (c.type === 'checkbox') return `<label class="fpub__check"><input type="checkbox" name="${esc(c.key)}" value="Sí"${req} /> <span>${label}</span></label>`;
  const control = c.type === 'textarea' ? `<textarea name="${esc(c.key)}" rows="4"${ph}${req}></textarea>`
    : c.type === 'select' ? `<select name="${esc(c.key)}"${req}><option value="">Selecciona una opción</option>${(c.options || []).map((o) => `<option>${esc(o)}</option>`).join('')}</select>`
      : `<input type="${['email', 'tel'].includes(c.type) ? c.type : 'text'}" name="${esc(c.key)}"${ph}${req} />`;
  return `<label class="field fpub__field"><span>${label}</span>${control}</label>`;
}

