import {identity, beats, example, cut} from './mira-cut.mjs';

const panel = document.getElementById('mira-cut');
const brand = document.getElementById('brand');
const fields = beats.map((beat,i) => {
  const label = document.createElement('label');
  label.textContent = (i+1)+' · '+beat;
  const field = document.createElement('textarea');
  field.rows = 2;
  label.append(field);
  panel.querySelector('fieldset').append(label);
  return field;
});
const timing = panel.querySelector('select');
const status = panel.querySelector('output');
panel.querySelector('p').textContent = identity;
function reset() {
  panel.hidden = brand.value !== 'mira';
  fields.forEach((field,i) => field.value = example[i]);
  timing.value = '4';
  status.textContent = '';
}
reset();
brand.addEventListener('change',reset);
panel.oninput = () => status.textContent = '';
for (const btn of panel.querySelectorAll('button')) btn.onclick = () => {
  try {
    const {srt, project} = cut(fields.map(f=>f.value),Number(timing.value));
    const link = document.createElement('a');
    const subtitles = btn.dataset.type === 'srt';
    link.download = subtitles ? 'mira.srt' : 'mira.json';
    link.href = URL.createObjectURL(new Blob([subtitles?srt:JSON.stringify(project,null,2)],{type:'text/plain'}));
    link.click();
    setTimeout(()=>URL.revokeObjectURL(link.href),30000);
    status.textContent = 'Export angefordert · '+project.seconds*6+' Sekunden. Vor Verwendung Bildrechte, Zahlen und Ton prüfen.';
  } catch (error) { status.textContent = error.message; }
};
