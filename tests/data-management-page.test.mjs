import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DataManagementPage } from '../src/ui/DataManagementPage';
import { DEFAULT_SETTINGS } from '../src/types';

const style = { name: 'Original', styleValue: 'Original', baseColor: '#112233', icon: '' };
const backup = JSON.stringify({
    statusStyles: [style, { ...style, name: 'Second', styleValue: 'Second' }],
    targetProperty: 'status, category', colorPalettes: [], enableFavicons: true, faviconProvider: 'google',
});

function element(doc, tag = 'div') {
    const el = {
        tag, ownerDocument: doc, children: [], classes: new Set(), attrs: {}, listeners: {},
        empty() { this.children = []; },
        addClass(...names) { names.forEach(name => this.classes.add(name)); },
        removeClass(...names) { names.forEach(name => this.classes.delete(name)); },
        setAttribute(name, value) { this.attrs[name] = value; },
        setText(text) { this.text = text; this.empty(); },
        addEventListener(name, callback) { this.listeners[name] = callback; },
        focus() { doc.activeElement = this; },
        after(other) {
            this.parent.children = this.parent.children.filter(child => child !== other);
            this.parent.children.splice(this.parent.children.indexOf(this) + 1, 0, other);
        },
        createEl(name, options = {}) {
            const child = element(doc, name);
            child.parent = this;
            child.text = options.text;
            child.addClass(...(options.cls ?? '').split(' ').filter(Boolean));
            Object.assign(child.attrs, options.attr);
            this.children.push(child);
            return child;
        },
        createDiv(options) { return this.createEl('div', options); },
    };
    return el;
}

function find(root, predicate) {
    return [root, ...root.children.flatMap(child => find(child, predicate))].filter(predicate);
}
const panel = (root, kind) => find(root, el => el.classes.has('typify-data-' + kind))[0];
const input = (root, kind) => find(panel(root, kind), el => el.tag === 'textarea')[0];
const copy = root => find(panel(root, 'diagnostic'), el => el.component?.icon === 'copy')[0].component;
const generate = root => find(panel(root, 'diagnostic'), el => el.text === 'Generate report')[0].component.callback();
const tab = (root, label) => find(root, el => el.attrs.role === 'tab' && el.text === label)[0];

function setup(save) {
    const copied = [];
    const appearance = new Set(['theme-dark']);
    const doc = {
        body: { classList: { contains: name => appearance.has(name) } },
        defaultView: { navigator: { clipboard: { async writeText(value) { copied.push(value); } } } },
    };
    const plugin = {
        manifest: { version: '1.6.0' },
        settings: structuredClone({
            ...DEFAULT_SETTINGS, statusStyles: [style], targetProperty: 'status',
            colorPalettes: [{ id: 'old', name: 'Old', colors: ['#112233'] }], activePaletteId: 'old',
        }),
        async saveSettings(options, changes) { await save?.(); Object.assign(this.settings, changes); },
        applySettings() {},
        customIconsManager: { async initialize() {}, clear() {} },
        faviconManager: { async initialize() {}, cleanupActiveUrls() {} },
    };
    let imported = 0;
    const page = new DataManagementPage(plugin, () => { imported++; });
    const root = page.containerEl = element(doc);
    page.display();
    return { page, root, plugin, copied, appearance, imported: () => imported };
}

function context(root, value) {
    const select = find(panel(root, 'diagnostic'), el => el.tag === 'select')[0].component;
    select.setValue(value);
    select.callback(value);
}

function submit(root, text = backup) {
    tab(root, 'Import').component.callback();
    const field = input(root, 'import');
    field.component.setValue(text);
    field.component.callback(text);
    return find(panel(root, 'import'), el => el.text === 'Import')[0].component.callback();
}

test('successful imports refresh an existing report, its row count and copied text', async () => {
    const { root, copied, appearance, imported } = setup();
    context(root, 'bases');
    generate(root);
    assert.match(input(root, 'diagnostic').value, /^Styles: 1$/m);
    assert.match(input(root, 'diagnostic').value, /^Saved palettes: 1$/m);
    appearance.delete('theme-dark');
    appearance.add('theme-light');
    await submit(root);
    const report = input(root, 'diagnostic').value;
    assert.match(report, /^Styles: 2$/m);
    assert.match(report, /^Target properties: 2$/m);
    assert.match(report, /^Saved palettes: 0$/m);
    assert.match(report, /^Favicon provider: Google$/m);
    assert.match(report, /^Appearance: Light$/m);
    assert.match(report, /^Problem location: Bases$/m);
    assert.equal(input(root, 'diagnostic').rows, report.split('\n').length);
    assert.equal(tab(root, 'Import').attrs['aria-selected'], 'true');
    assert.equal(imported(), 1);
    assert.equal(input(root, 'import').value, '');
    tab(root, 'Diagnostics').component.callback();
    assert.equal(input(root, 'diagnostic').value, report);
    await copy(root).callback();
    assert.equal(copied.at(-1), report);
});

test('importing before the first report keeps generation explicit and preserves the chosen context', async () => {
    const { root } = setup();
    context(root, 'bases');
    await submit(root);
    assert.equal(input(root, 'diagnostic').value, '');
    assert.equal(copy(root).disabled, true);
    generate(root);
    assert.match(input(root, 'diagnostic').value, /^Styles: 2$/m);
    assert.match(input(root, 'diagnostic').value, /^Problem location: Bases$/m);
});

test('empty imports refresh all counts in an already generated report', async () => {
    const { root } = setup();
    generate(root);
    await submit(root, JSON.stringify({ statusStyles: [], targetProperty: '', colorPalettes: [] }));
    const report = input(root, 'diagnostic').value;
    assert.match(report, /^Styles: 0$/m);
    assert.match(report, /^Target properties: 0$/m);
    assert.match(report, /^Saved palettes: 0$/m);
    assert.equal(copy(root).disabled, false);
});

test('rejected imports preserve the report, context and pasted JSON', async () => {
    const { root, imported } = setup();
    context(root, 'bases');
    generate(root);
    const report = input(root, 'diagnostic').value;
    for (const text of ['invalid JSON', JSON.stringify({ statusStyles: [{ name: 'Bad', baseColor: 'bad' }] })]) {
        await submit(root, text);
        assert.equal(input(root, 'diagnostic').value, report);
        assert.equal(input(root, 'import').value, text);
        assert.equal(copy(root).disabled, false);
    }
    assert.equal(imported(), 0);
});

test('write failures preserve the previous report and allow a later successful import', async () => {
    let fail = true;
    const { root, imported } = setup(async () => { if (fail) throw new Error('Write failed'); });
    generate(root);
    const report = input(root, 'diagnostic').value;
    await submit(root);
    assert.equal(input(root, 'diagnostic').value, report);
    assert.equal(input(root, 'import').value, backup);
    assert.equal(imported(), 0);
    fail = false;
    await submit(root);
    assert.match(input(root, 'diagnostic').value, /^Styles: 2$/m);
    assert.equal(imported(), 1);
});

test('a report visible during a delayed import refreshes after completion without moving focus', async () => {
    let release;
    const waiting = new Promise(resolve => { release = resolve; });
    const { root } = setup(() => waiting);
    generate(root);
    const original = input(root, 'diagnostic').value;
    const pending = submit(root);
    const diagnostic = tab(root, 'Diagnostics');
    diagnostic.component.callback();
    diagnostic.focus();
    assert.equal(input(root, 'diagnostic').value, original);
    release();
    await pending;
    assert.match(input(root, 'diagnostic').value, /^Styles: 2$/m);
    assert.equal(diagnostic.attrs['aria-selected'], 'true');
    assert.equal(root.ownerDocument.activeElement, diagnostic);
});

test('a redraw during import refreshes the current report instead of the detached controls', async () => {
    let release;
    const waiting = new Promise(resolve => { release = resolve; });
    const { page, root } = setup(() => waiting);
    generate(root);
    const detached = input(root, 'diagnostic');
    const previous = detached.value;
    const pending = submit(root);
    page.display();
    const current = input(root, 'diagnostic');
    assert.notEqual(current, detached);
    release();
    await pending;
    assert.match(current.value, /^Styles: 2$/m);
    assert.equal(detached.value, previous);
});

test('leaving during an import clears the report and a later completion leaves the closed view empty', async () => {
    let release;
    const waiting = new Promise(resolve => { release = resolve; });
    const { page, root } = setup(() => waiting);
    generate(root);
    const detached = input(root, 'diagnostic');
    const previous = detached.value;
    const pending = submit(root);
    page.hide();
    release();
    await pending;
    assert.equal(root.children.length, 0);
    assert.equal(detached.value, previous);
    page.display();
    assert.equal(input(root, 'diagnostic').value, '');
    assert.equal(copy(root).disabled, true);
});
