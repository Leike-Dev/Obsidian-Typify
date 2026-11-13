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
                export const apiVersion = '1.15.0';
                export const Platform = { isWin: true, isMacOS: false, isLinux: false, isIosApp: false, isAndroidApp: false, isDesktopApp: true, isMobileApp: false, isPhone: false, isTablet: false };
                export const normalizePath = (path) => path.replaceAll('\\\\', '/');
                export const requestUrl = async () => ({ status: 404, headers: {}, arrayBuffer: null });
                export const setIcon = () => {};
                export const setTooltip = (el, label) => { el.tooltip = label; };
                export const addIcon = () => {};
                export const removeIcon = () => {};
                export class Plugin {}
                export class PluginSettingTab {}
                export class TextAreaComponent {
                    constructor(el) { this.inputEl = el.createEl('textarea'); this.inputEl.component = this; }
                    setValue(value) { this.inputEl.value = value; return this; }
                    getValue() { return this.inputEl.value ?? ''; }
                    setPlaceholder(value) { this.inputEl.setAttribute('placeholder', value); return this; }
                    setDisabled(value) { this.inputEl.disabled = value; return this; }
                    onChange(callback) { this.callback = callback; return this; }
                }
                export class AbstractInputSuggest {
                    constructor(app, inputEl) { this.inputEl = inputEl; }
                    onSelect(callback) { this.callback = callback; return this; }
                    selectSuggestion(value, event) { this.callback?.(value, event); }
                    close() { this.closed = true; }
                }
                export class TextComponent {
                    constructor(el) { this.inputEl = el.createEl('input'); this.inputEl.component = this; }
                    setPlaceholder(value) { this.inputEl.setAttribute('placeholder', value); return this; }
                    setValue(value) { this.inputEl.value = value; return this; }
                    getValue() { return this.inputEl.value; }
                }
                export class Notice {}
                export class Modal {
                    constructor(app) { this.app = app; }
                    open() {}
                    setTitle(value) { this.title = value; }
                    close() {}
                }
                export class Setting {
                    constructor(el) {
                        this.settingEl = el.createDiv({ cls: 'setting-item' });
                        this.infoEl = this.settingEl.createDiv({ cls: 'setting-item-info' });
                        this.nameEl = this.infoEl.createDiv({ cls: 'setting-item-name' });
                        this.descEl = this.infoEl.createDiv({ cls: 'setting-item-description' });
                        this.controlEl = this.settingEl.createDiv({ cls: 'setting-item-control' });
                    }
                    setName(value) { this.nameEl.setText(value); return this; }
                    setDesc(value) { this.descEl.setText(value); return this; }
                    setHeading() { this.settingEl.addClass('setting-item-heading'); return this; }
                    setClass(value) { this.settingEl.addClass(value); return this; }
                    addDropdown(callback) {
                        const dropdown = new DropdownComponent(this.controlEl);
                        dropdown.selectEl = this.controlEl.createEl('select');
                        dropdown.selectEl.component = dropdown;
                        callback(dropdown);
                        return this;
                    }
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
                    constructor(el) { this.inputEl = el.createEl('input'); this.inputEl.component = this; }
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
                    setIcon(value) { this.icon = value; this.buttonEl.setText(''); return this; }
                    setTooltip() { return this; }
                    setCta() { return this; }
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
                    setValue(value) { this.selectEl.value = value; return this; }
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
            'tests/palette-settings.test.mjs',
            'tests/diagnostic-report.test.mjs',
            'tests/data-management-page.test.mjs',
            'tests/favicons-view.test.mjs',
            'tests/import-roundtrip.test.mjs',
            'tests/import-persistence.test.mjs',
            'tests/style-delete-persistence.test.mjs',
            'tests/save-settings.test.mjs',
            'tests/i18n-keys.test.mjs',
            'tests/emojis.test.mjs',
            'tests/icon-picker.test.mjs',
            'tests/manager-filters.test.mjs',
            'tests/resource-managers.test.mjs',
            'tests/information-page.test.mjs',
            'tests/target-properties.test.mjs',
        ],
        bundle: true,
        loader: { '.md': 'text' },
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
