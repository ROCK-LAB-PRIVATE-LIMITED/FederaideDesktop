import { scriptTextMap } from './uiText.mjs';

// Starter identities from FedLite's onboarding presets at the Android release pin.
const onboardingPersonas = [
  ['Rita', 'she/her', '#BD93F9'],
  ['Maya', 'she/her', '#FF69B4'],
  ['Nora', 'she/her', '#50FA7B'],
  ['Leila', 'she/her', '#F1FA8C'],
  ['Sofia', 'she/her', '#FFB86C'],
  ['Leo', 'he/him', '#87CEFA'],
  ['Omar', 'he/him', '#FFD700'],
  ['Theo', 'he/him', '#00FFFF'],
  ['Ravi', 'he/him', '#FF5555'],
  ['Mateo', 'he/him', '#FF00FF'],
];

export function onboardingPersonaCode() {
  return `
    const starterPersonas = ${JSON.stringify(onboardingPersonas)};
    const onboardingBackstories = ${scriptTextMap('mobile_onboard_persona_')};

    function availablePersonas(agents) {
        const existing = new Set(agents.map(agent => agent.name.trim().toLowerCase()));
        for (const agent of agents) if (agent.onboarding_persona) existing.add(agent.onboarding_persona.toLowerCase());
        return starterPersonas.filter(([name]) => !existing.has(name.toLowerCase()));
    }

    function wirePersonaPicker(prefix, initial, enabled) {
        const button = document.getElementById(prefix + '-next-preset');
        const choices = availablePersonas(cachedAgents);
        button.hidden = !enabled || choices.length < 2;
        button.onclick = null;
        button.value = enabled ? initial : '';
        if (button.hidden) return;
        button.onclick = () => {
            const index = choices.findIndex(([name]) => name === button.value);
            const [name, pronouns, color] = choices[(index + 1) % choices.length];
            const story = document.getElementById(prefix + '-backstory');
            if (!story.value || story.value === onboardingBackstories[button.value.toLowerCase()]) {
                story.value = onboardingBackstories[name.toLowerCase()];
            }
            button.value = name;
            document.getElementById(prefix + '-name').value = name;
            document.getElementById(prefix + '-pronouns').value = pronouns;
            document.getElementById(prefix + '-color').value = color;
            syncRGBPicker(prefix + '-color');
        };
    }

    function pickOnboardingPersona(agents, random = Math.random) {
        const available = availablePersonas(agents);
        if (available.length === 0) return { name: '', pronouns: 'neither', color: '#3ddbd9', backstory: '' };
        const [name, pronouns, color] = available[Math.floor(random() * available.length)];
        return { name, pronouns, color, backstory: onboardingBackstories[name.toLowerCase()] };
    }
  `;
}
