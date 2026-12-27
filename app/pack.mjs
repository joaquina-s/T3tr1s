// Arma la app con Electron. Uso: node pack.mjs mac | win
import { packager } from '@electron/packager';

const target = process.argv[2];
const common = {
  dir: '.', name: 'T3TR1S UwU', out: 'out', overwrite: true, asar: false, prune: true,
  appVersion: '1.0.0', appCopyright: 'Joaquina Salgado',
  ignore: [/^\/out($|\/)/, /^\/node_modules($|\/)/, /^\/icon\.(png|icns|ico)$/, /^\/pack\.mjs$/, /^\/package-lock\.json$/]
};
const conf = {
  mac: { platform: 'darwin', arch: 'arm64', icon: 'icon.icns', appBundleId: 'art.joaquinasalgado.t3tr1suwu', appCategoryType: 'public.app-category.games' },
  win: { platform: 'win32', arch: 'x64', icon: 'icon.ico', win32metadata: { ProductName: 'T3TR1S UwU', FileDescription: 'T3TR1S UwU', CompanyName: 'Joaquina Salgado' } }
}[target];
if (!conf) { console.error('uso: node pack.mjs mac | win'); process.exit(2); }
const paths = await packager({ ...common, ...conf });
console.log('listo:', paths.join(', '));
