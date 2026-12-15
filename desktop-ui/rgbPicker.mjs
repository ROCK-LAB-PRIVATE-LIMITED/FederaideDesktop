import { htmlText } from './uiText.mjs';

export function rgbPicker(id, label, initial) {
    const channels = ['red', 'green', 'blue'].map(channel => `
        <label class="rgb-channel">
            <span>${htmlText('mobile_rgb_' + channel)}</span><output></output>
            <input type="range" min="0" max="255" step="1">
        </label>`).join('');
    return `<details class="rgb-picker">
        <summary aria-label="${htmlText(label)}" style="background-color:${initial}"></summary>
        <input type="hidden" id="${id}" value="${initial}" data-default="${initial}">
        ${channels}
    </details>`;
}

export const rgbPickerStyles = `
    .rgb-picker summary {
        box-sizing:border-box; width:100%; height:36px; border:1px solid var(--border-subtle);
        border-radius:var(--ui-radius, 6px); cursor:pointer; list-style:none;
    }
    .rgb-picker summary::-webkit-details-marker { display:none; }
    .rgb-picker summary:focus-visible { outline:2px solid var(--brand-primary); outline-offset:2px; }
    .rgb-channel { display:grid; grid-template-columns:1fr auto; gap:.15rem .4rem; margin-top:.55rem; }
    .rgb-channel output { font-variant-numeric:tabular-nums; color:var(--text-main); }
    .rgb-channel input { grid-column:1 / -1; width:100%; min-width:0; margin:0; height:24px; accent-color:var(--brand-primary); }
`;

export const rgbPickerCode = `
    function syncRGBPicker(id) {
        const field = document.getElementById(id);
        const picker = field.parentElement;
        const patch = picker.querySelector('summary');
        const sliders = Array.from(picker.querySelectorAll('input[type="range"]'));
        const outputs = picker.querySelectorAll('output');
        const color = /^#[0-9a-f]{6}$/i.test(field.value) ? field.value : field.dataset.default;
        const paint = () => {
            field.value = '#' + sliders.map(slider => Number(slider.value).toString(16).padStart(2, '0')).join('');
            patch.style.backgroundColor = field.value;
            sliders.forEach((slider, i) => { outputs[i].value = slider.value; });
        };
        sliders.forEach((slider, i) => {
            slider.value = String(parseInt(color.slice(i * 2 + 1, i * 2 + 3), 16));
            slider.oninput = paint;
        });
        paint();
        picker.open = false;
    }
`;
