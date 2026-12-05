/**
 * Generates simple, consistent product artwork (SVG) for the demo catalog,
 * so the shop and admin look finished before real photos are uploaded.
 */

const SHAPES: Record<string, string> = {
  dress:
    '<path d="M262 180h76l14 40-18 30 96 290H170l96-290-18-30z"/><path d="M262 180c8 22 68 22 76 0" fill="none" stroke-width="10"/>',
  kurta:
    '<path d="M250 175h100l60 40-26 60-24-14v270H240V261l-24 14-26-60z"/><path d="M300 180v90" fill="none" stroke-width="8"/>',
  gown: '<path d="M270 170h60l10 70c50 60 110 200 130 320H130c20-120 80-260 130-320z"/><ellipse cx="300" cy="252" rx="46" ry="12"/>',
  sneaker:
    '<path d="M140 470c-8-46 6-92 40-110 40 30 104 46 170 52 70 6 120 26 126 58v30H140z"/><path d="M140 500h336v20H140z"/>',
  heel: '<path d="M170 300c40 10 90 70 150 120 40 34 100 40 130 44v28H360c-60-8-90-40-130-70l-30 150h-24l20-170c-24-30-36-60-26-102z"/>',
  sandal:
    '<path d="M150 470h320c8 0 14 10 6 18l-14 14H158c-10 0-16-10-8-18z"/><path d="M220 470c10-60 60-90 110-90s90 40 100 90" fill="none" stroke-width="20"/>',
  oxford:
    '<path d="M140 470c0-40 16-74 52-86 50 34 120 30 170 34 64 6 112 24 118 52v24H140z"/><path d="M140 494h336v18H140z"/><path d="M250 400l60 10" fill="none" stroke-width="6"/>',
  phone:
    '<rect x="215" y="150" width="170" height="350" rx="30"/><rect x="232" y="180" width="136" height="290" rx="14" opacity=".55"/><circle cx="300" cy="166" r="5"/>',
  headphones:
    '<path d="M190 380v-60c0-70 50-130 110-130s110 60 110 130v60" fill="none" stroke-width="26"/><rect x="160" y="360" width="70" height="120" rx="30"/><rect x="370" y="360" width="70" height="120" rx="30"/>',
  watch:
    '<rect x="255" y="140" width="90" height="100" rx="12"/><rect x="255" y="420" width="90" height="100" rx="12"/><rect x="220" y="220" width="160" height="220" rx="46"/><rect x="242" y="244" width="116" height="172" rx="30" opacity=".55"/>',
  laptop:
    '<rect x="170" y="210" width="260" height="180" rx="14"/><rect x="186" y="226" width="228" height="148" rx="6" opacity=".55"/><path d="M130 400h340l-20 34H150z"/>',
  earring:
    '<circle cx="230" cy="220" r="14"/><circle cx="370" cy="220" r="14"/><path d="M230 234v40M370 234v40" stroke-width="6" fill="none"/><path d="M190 320c0-30 18-46 40-46s40 16 40 46l-40 120z"/><path d="M330 320c0-30 18-46 40-46s40 16 40 46l-40 120z"/>',
  necklace:
    '<path d="M170 170c0 170 60 260 130 260s130-90 130-260" fill="none" stroke-width="10"/><path d="M300 430l34 40-34 60-34-60z"/><circle cx="300" cy="478" r="10" opacity=".6"/>',
  ring: '<circle cx="300" cy="380" r="100" fill="none" stroke-width="28"/><path d="M262 270l38-60 38 60-38 26z"/>',
  bangle:
    '<ellipse cx="300" cy="360" rx="150" ry="120" fill="none" stroke-width="28"/><ellipse cx="300" cy="360" rx="112" ry="86" fill="none" stroke-width="8" opacity=".6"/>',
};

export const ART_KINDS = Object.keys(SHAPES);

/** Two-colour backgrounds that sit well with the aubergine and marigold brand. */
const PALETTES: [string, string][] = [
  ['#f3e8f8', '#b89ad3'],
  ['#fdf0dc', '#f0b264'],
  ['#e9eef6', '#93a7c9'],
  ['#f6e6e4', '#d89a90'],
  ['#e6f1ec', '#8fbfa8'],
  ['#efe9e1', '#b8a58c'],
  ['#ece6f3', '#6a3a93'],
  ['#2a1d36', '#6a3a93'],
];

export function productArt(kind: string, palette: number, angle = 0): string {
  const [light, deep] = PALETTES[palette % PALETTES.length]!;
  const dark = palette % PALETTES.length === PALETTES.length - 1;
  const shape = SHAPES[kind] ?? SHAPES.dress!;
  const fill = dark ? 'rgba(255,255,255,.78)' : 'rgba(255,255,255,.72)';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 750" width="1200" height="1500">
<defs>
  <radialGradient id="bg" cx="30%" cy="22%" r="95%"><stop offset="0" stop-color="${light}"/><stop offset="1" stop-color="${deep}"/></radialGradient>
  <linearGradient id="sheen" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".9"/><stop offset="1" stop-color="#fff" stop-opacity=".35"/></linearGradient>
  <filter id="soft" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="18" stdDeviation="18" flood-color="#1e0e2c" flood-opacity=".22"/></filter>
</defs>
<rect width="600" height="750" fill="url(#bg)"/>
<circle cx="470" cy="140" r="160" fill="#fff" opacity=".12"/>
<ellipse cx="300" cy="610" rx="190" ry="22" fill="#1e0e2c" opacity=".12"/>
<g transform="rotate(${angle} 300 375)" fill="url(#sheen)" stroke="${fill}" stroke-linecap="round" stroke-linejoin="round" filter="url(#soft)">${shape}</g>
</svg>`;
}
