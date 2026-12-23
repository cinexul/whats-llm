import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { mkdirSync } from 'node:fs';
const app = fileURLToPath(new URL('../', import.meta.url));
const REQUIRED_BINDGEN = '0.2.108';
function run(cmd, args) {
	const p = spawnSync(cmd, args, { cwd: app, stdio: 'inherit', shell: false });
	if (p.error) {
		if (p.error.code === 'ENOENT') {
			console.error(`Missing required command "${cmd}". Install it and retry.`);
			process.exit(1);
		}
		throw p.error;
	}
	if (p.status !== 0) process.exit(p.status ?? 1);
}
const versionCheck = spawnSync('wasm-bindgen', ['--version'], { cwd: app, encoding: 'utf8', shell: false });
if (versionCheck.error || versionCheck.status !== 0) {
	console.error(`Missing wasm-bindgen ${REQUIRED_BINDGEN}. Install with: cargo install wasm-bindgen-cli --version ${REQUIRED_BINDGEN} --locked`);
	process.exit(1);
}
const foundVersion = versionCheck.stdout.trim();
if (!foundVersion.includes(REQUIRED_BINDGEN)) {
	console.error(`Expected wasm-bindgen ${REQUIRED_BINDGEN}, found "${foundVersion}".`);
	process.exit(1);
}
run('cargo', ['build', '--manifest-path', 'core/Cargo.toml', '--locked', '--release', '--target', 'wasm32-unknown-unknown']);
mkdirSync(new URL('../src/lib/generated/core/', import.meta.url), { recursive: true });
run('wasm-bindgen', ['core/target/wasm32-unknown-unknown/release/whats_llm_core.wasm', '--target', 'web', '--out-dir', 'src/lib/generated/core', '--out-name', 'whats_llm_core']);
const opt = spawnSync('wasm-opt', ['-Oz', 'src/lib/generated/core/whats_llm_core_bg.wasm', '-o', 'src/lib/generated/core/whats_llm_core_bg.wasm'], { cwd: app, stdio: 'inherit', shell: false });
if (opt.error && opt.error.code !== 'ENOENT') throw opt.error;
if (!opt.error && opt.status !== 0) process.exit(opt.status ?? 1);
