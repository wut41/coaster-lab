// Before / after picture slider. Pointer, touch and keyboard (it is a real range input underneath).
import { html } from './dom.js';

export const sliderHTML = (a, b, labelA, labelB, alt) => html`
  <div class="slider" data-slider>
    <img src="${a}" alt="${alt} (${labelA})" loading="lazy">
    <div class="over"><img src="${b}" alt="${alt} (${labelB})" loading="lazy"></div>
    <div class="handle" aria-hidden="true"></div>
    <span class="tag a">${labelB}</span><span class="tag b">${labelA}</span>
    <input type="range" min="0" max="100" value="50" aria-label="Slide between ${labelB} and ${labelA}">
  </div>`;

export function wireSliders(root) {
  for (const s of root.querySelectorAll('[data-slider]')) {
    const r = s.querySelector('input');
    const set = v => s.style.setProperty('--x', v + '%');
    r.addEventListener('input', () => set(r.value));
    set(r.value);
  }
}
