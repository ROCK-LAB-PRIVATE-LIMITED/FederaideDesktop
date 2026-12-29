const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const pins = JSON.parse(fs.readFileSync(path.join(root, 'VERSION'), 'utf8'));
const keys = ["app", "mobile", "core"];
for (const key of keys) {
  if (typeof pins[key] !== 'string' || !/^v(?:0|[1-9]\d*)(?:\.(?:0|[1-9]\d*)){2}$/.test(pins[key])) {
    throw new Error(`Expected vMAJOR.MINOR.PATCH for ${key} in VERSION`);
  }
}
if (Object.keys(pins).length !== keys.length) throw new Error('Unexpected fields in VERSION');
const version = pins.app.slice(1);
module.exports = version;

// Electron Builder and Electron's app.getVersion() read the npm metadata.
if (require.main === module && process.argv.includes('--sync')) {
  for (const name of ['package.json', 'package-lock.json']) {
    const file = path.join(root, name);
    const data = JSON.parse(fs.readFileSync(file, 'utf8'));
    const entries = name === 'package.json' ? [data] : [data, data.packages['']];
    if (entries.every(entry => entry.version === version)) continue;
    for (const entry of entries) entry.version = version;
    fs.writeFileSync(file, JSON.stringify(data, null, 2) + '\n');
  }
}
if (require.main === module) {
  const option = process.argv[2];
  if (!option || option === '--sync') console.log(version);
  else if (keys.includes(option)) console.log(pins[option]);
  else throw new Error(`Unknown version field: ${option}`);
}
