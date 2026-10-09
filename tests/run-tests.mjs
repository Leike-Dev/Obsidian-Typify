import { spawnSync } from 'node:child_process';
import { mkdtemp, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import process from 'node:process';
import { build } from 'esbuild';

const normalizePath = (path) => path.replaceAll('\\', '/');

const testMocks = {
    name: 'typify-test-mocks',
    setup(context) {
        context.onResolve({ filter: /^obsidian$/ }, () => ({
            path: 'obsidian',
            namespace: 'typify-test-mocks',
        }));
        context.onLoad({ filter: /^obsidian$/, namespace: 'typify-test-mocks' }, () => ({
            contents: `
                export const getIcon = () => null;
                export const getIconIds = () => ['activity', 'alarm-clock'];
                export const getLanguage = () => 'en';
                export const normalizePath = (path) => path.replaceAll('\\\\', '/');
                export const requestUrl = async () => ({ status: 404, headers: {}, arrayBuffer: null });
                export const setIcon = () => {};
                export class Notice {}
                export class Modal {
                    constructor(app) { this.app = app; }
                    open() {}
                    setTitle(value) { this.title = value; }
                    close() {}
                }
                export class SettingGroup {
                    constructor(el) {
                        this.groupEl = el.createDiv();
                        this.headingEl = this.groupEl.createDiv();
                        this.listEl = this.groupEl.createDiv();
                    }
                    setHeading(value) {
                        if (typeof value === 'object') this.headingEl.append(value);
                        else this.headingEl.setText(value);
                        return this;
                    }
                    addSetting(callback) {
                        callback({ settingEl: this.listEl.createDiv() });
                        return this;
                    }
                    addExtraButton(callback) {
                        callback(new ExtraButtonComponent(this.headingEl));
                        return this;
                    }
                }
                export class ColorComponent {
                    constructor(el) { this.inputEl = el.createEl('input'); }
                    setValue(value) { this.inputEl.value = value; return this; }
                    onChange(callback) { this.callback = callback; return this; }
                }
                export class SettingPage {
                    constructor() {
                        this.containerEl = { empty() {}, removeClass() {} };
                    }
                    hide() {}
                }
                export class ButtonComponent {
                    constructor(el) { this.buttonEl = el.createEl('button'); this.buttonEl.component = this; }
                    setButtonText(value) { this.buttonEl.setText(value); return this; }
                    setDisabled(value) { this.disabled = value; return this; }
                    onClick(callback) { this.callback = callback; return this; }
                }
                export class FuzzySuggestModal {
                    constructor(app) { this.app = app; }
                    setPlaceholder() { return this; }
                    setInstructions() { return this; }
                }
                export class ExtraButtonComponent {
                    constructor(el) {
                        this.el = el;
                        this.extraSettingsEl = el.createDiv?.() ?? { addClass() {} };
                        this.extraSettingsEl.component = this;
                    }
                    setIcon() { return this; }
                    setTooltip() { return this; }
                    setDisabled(value) { this.disabled = value; return this; }
                    onClick(callback) { this.callback = callback; return this; }
                }
                export class DropdownComponent { 
                    constructor(el) { this.selectEl = { empty() {}, createEl: () => ({}), addClass() {}, setAttribute() {} }; }
                    addOption() { return this; }
                    onChange(callback) { this.callback = callback; return this; }
                    setValue() { return this; }
                }
                export class SearchComponent { 
                    constructor(el) { this.inputEl = { addClass: () => {} }; }
                    setPlaceholder() { return this; }
                    setValue(value) { this.value = value; return this; }
                    onChange() { return this; }
                    getValue() { return this.value ?? ''; }
                }
            `,
            loader: 'js',
        }));

        context.onResolve({ filter: /^\.\.\/main$/ }, (args) => {
            const importer = normalizePath(args.importer);
            if (
                importer.endsWith('/src/managers/dom-manager.ts') ||
                importer.endsWith('/src/managers/style-manager.ts')
            ) {
                return {
                    path: 'typify-main',
                    namespace: 'typify-test-mocks',
                };
            }
        });
        context.onLoad({ filter: /^typify-main$/, namespace: 'typify-test-mocks' }, () => ({
            contents: 'export default class TypifyPlugin {}',
            loader: 'js',
        }));

        context.onResolve({ filter: /^\.\/style-manager$/ }, (args) => {
            if (normalizePath(args.importer).endsWith('/src/managers/dom-manager.ts')) {
                return {
                    path: 'style-manager',
                    namespace: 'typify-test-mocks',
                };
            }
        });
        context.onLoad({ filter: /^style-manager$/, namespace: 'typify-test-mocks' }, () => ({
            contents: 'export class StyleManager {}',
            loader: 'js',
        }));
    },
};

const outputDirectory = await mkdtemp(join(tmpdir(), 'typify-tests-'));
let exitCode = 1;

try {
    await build({
        absWorkingDir: process.cwd(),
        entryPoints: [
            'tests/dom-manager.test.mjs',
            'tests/style-manager.test.mjs',
            'tests/style-value.test.mjs',
            'tests/batch-actions.test.mjs',
            'tests/style-editor.test.mjs',
            'tests/palette-page.test.mjs',
            'tests/favicons-view.test.mjs',
            'tests/import-roundtrip.test.mjs',
            'tests/save-settings.test.mjs',
            'tests/i18n-keys.test.mjs',
            'tests/emojis.test.mjs',
            'tests/icon-picker.test.mjs',
            'tests/manager-filters.test.mjs',
            'tests/resource-managers.test.mjs',
        ],
        bundle: true,
        platform: 'node',
        format: 'cjs',
        outdir: outputDirectory,
        outExtension: { '.js': '.cjs' },
        sourcemap: 'inline',
        logLevel: 'silent',
        plugins: [testMocks],
    });

    const testFiles = (await readdir(outputDirectory))
        .filter((filename) => filename.endsWith('.test.cjs'))
        .sort()
        .map((filename) => join(outputDirectory, filename));

    const result = spawnSync(process.execPath, ['--test', ...testFiles], {
        stdio: 'inherit',
    });

    if (result.error) throw result.error;
    exitCode = result.status ?? 1;
} catch (error) {
    console.error(error);
} finally {
    await rm(outputDirectory, { recursive: true, force: true });
}

process.exitCode = exitCode;
