import { htmlText, scriptTextMap } from './uiText.mjs';

const icons = {
    programming: '<path d="m7 7-5 5 5 5m10-10 5 5-5 5M14 4l-4 16"/>',
    guide: '<path d="M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14"/>',
    research: '<circle cx="10" cy="10" r="7"/><path d="m15 15 6 6M7 12v-2m3 2V7m3 5V9"/>',
    game: '<path d="M8 6h8c3 0 4 2 5 8l.5 3a2.4 2.4 0 0 1-4.2 2L15 16H9l-2.3 3a2.4 2.4 0 0 1-4.2-2l.5-3c1-6 2-8 5-8Z"/><path d="M6 11h4m-2-2v4m7-1h.1m2-2h.1"/>',
};
const icon = name => `<svg aria-hidden="true" viewBox="0 0 24 24" width="22" height="22"
    fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${icons[name]}</svg>`;

function card(kind, label) {
    return `<div class="starter-card">
        <button id="starter-${kind}" type="button" class="starter-pick">
            <span class="starter-icon">${icon(kind)}</span>
            <span><strong>${htmlText(label)}</strong>
                <span class="starter-example" id="starter-${kind}-idea" aria-live="polite"></span>
            </span>
        </button>
    </div>`;
}

export const freshChatMarkup = () => `
    <div class="welcome-hero" id="welcome-hero">
        <h1 id="starter-title"></h1>
        <p id="starter-subtitle"></p>
        ${card('research', 'mobile_deep_research')}
        ${card('game', 'mobile_starter_make_game')}
        ${card('programming', 'mobile_starter_programming')}
        ${card('guide', 'mobile_starter_guide')}
    </div>`;

export const freshChatScript = () => `
    const refreshFreshChat = (() => {
        const copy = ${scriptTextMap('mobile_starter_')};
        // Draw without replacement across successive new chats.
        function deck(prefix) {
            const keys = Object.keys(copy).filter(key => key.startsWith(prefix));
            let remaining = [], previous;
            return () => {
                if (!remaining.length) remaining = keys.slice();
                let index = Math.floor(Math.random() * remaining.length);
                if (remaining[index] === previous) index = (index + 1) % remaining.length;
                previous = remaining.splice(index, 1)[0];
                return previous;
            };
        }
        const greeting = deck('title_');
        let lastPrompt = '';
        function bind(kind) {
            const draw = deck(kind + '_idea_');
            const idea = document.getElementById('starter-' + kind + '-idea');
            document.getElementById('starter-' + kind).onclick = () => {
                const prompt = copy[kind + '_prompt'].replace('{idea}', idea.textContent);
                const draft = chatInput.value;
                const value = draft.trim() && draft !== lastPrompt ? draft.trimEnd() + '\\n\\n' + prompt : prompt;
                if (!draft.endsWith(prompt)) {
                    setPromptText(value);
                    lastPrompt = value === prompt ? prompt : '';
                    chatInput.dispatchEvent(new Event('input', { bubbles: true }));
                } else chatInput.focus();
            };
            return () => { idea.textContent = copy[draw()]; };
        }
        const starters = ['research', 'game', 'programming', 'guide'].map(bind);
        return () => {
            const key = greeting();
            document.getElementById('starter-title').textContent = copy[key];
            document.getElementById('starter-subtitle').textContent = copy[key.replace('title_', 'subtitle_')];
            starters.forEach(refresh => refresh());
        };
    })();
    refreshFreshChat();
`;
