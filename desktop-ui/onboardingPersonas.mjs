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

    function pickOnboardingPersona(agents, random = Math.random) {
        const existing = new Set(agents.map(agent => agent.name.trim().toLowerCase()));
        const available = starterPersonas.filter(([name]) => !existing.has(name.toLowerCase()));
        if (available.length === 0) return { name: '', pronouns: 'neither', color: '#3ddbd9', backstory: '' };
        const [name, pronouns, color] = available[Math.floor(random() * available.length)];
        return { name, pronouns, color, backstory: onboardingBackstories[name.toLowerCase()] };
    }
  `;
}
