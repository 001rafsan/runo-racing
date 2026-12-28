// The files of the four big roads, so that they can start to come while the menu is still opening (action.js). A phone takes
// some pictures at half size.
const ALL = 'bark.avif beads.avif bosco.bin botany.avif chip.avif fields.avif groves.avif luce.avif m/lampglass.bin m/pass.bin onda.bin schist.avif tramonto.avif treeline.avif weather.avif';
const MORE = {
  dhaka: 'lands-dhaka.webp',
  japan: 'lands-japan.webp',
  sera: 'aretes.avif bridges.avif forte.avif m/ali.bin m/argine.bin m/bridges.bin m/cascata.bin m/crinale.bin m/cronometro.bin m/falesia.bin m/forte.bin m/funivia.bin m/ivy.bin m/lago.bin m/osservatorio.bin m/pietra.bin m/porto.bin m/promontorio.bin m/rami.bin m/riva.bin m/sottobosco.bin m/stella.bin m/tunnels.bin m/villages.bin slate.avif stella.avif tunnels.avif villages.avif',
  jungle: 'lands-sylhet.webp',
};
const HALF = 'aretes bridges forte luce stella tramonto treeline tunnels villages'.split(' ');
export const roadFiles = (key, phone) => (ALL + ' ' + (MORE[key] || '')).trim().split(' ').map(f => 'rr/' + (f.startsWith('m/') ? 'models/' + f.slice(2) : 'surface/' + (phone && HALF.includes(f.split('.')[0]) ? 'half/' : '') + f));
