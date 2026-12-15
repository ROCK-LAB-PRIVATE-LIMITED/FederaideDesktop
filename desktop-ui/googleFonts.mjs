export async function fetchGoogleFontFamilies() {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10000);
  try {
    const response = await fetch('https://fonts.google.com/metadata/fonts', { signal: controller.signal });
    if (!response.ok) return null;
    const body = (await response.text()).replace(/^\)\]\}'[^\n]*\n/, '');
    const { familyMetadataList } = JSON.parse(body);
    if (!Array.isArray(familyMetadataList)) return null;
    return familyMetadataList
      .filter(({ family }) => typeof family === 'string' && family.length <= 80)
      .map(({ family, category }) => [family, /mono/i.test(category || '')]);
  } catch (_) {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}
