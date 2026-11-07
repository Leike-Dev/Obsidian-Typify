import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ExtraButtonComponent, Setting } from 'obsidian';
import { createPalettePage } from '../src/ui/PalettePage';
import { createPaletteGeneratorState } from '../src/ui/PaletteSection';
import { PaletteNameModal } from '../src/ui/PaletteNameModal';

class Element {
    children = [];
    classes = new Set();
    events = {};
    attrs = {};
    style = {};
    text = '';
    classList = { toggle: (name, active) => { active ? this.classes.add(name) : this.classes.delete(name); } };
    append(child) { child.parentElement = this; this.children.push(child); }
    createEl(tag, options = {}) {
        const child = new Element();
        child.tag = tag;
        child.addClass(...(options.cls ?? '').split(' ').filter(Boolean));
        child.text = options.text ?? '';
        Object.assign(child.attrs, options.attr);
        this.append(child);
        return child;
    }
    createDiv(options) { return this.createEl('div', options); }
    createSpan(options) { return this.createEl('span', options); }
    empty() { this.children = []; }
    addClass(...names) { names.forEach(name => this.classes.add(name)); }
    removeClass(...names) { names.forEach(name => this.classes.delete(name)); }
    setAttribute(name, value) { this.attrs[name] = value; }
    setText(text) { this.text = text; this.empty(); }
    setCssStyles(styles) { Object.assign(this.style, styles); }
    addEventListener(name, callback) { this.events[name] = callback; }
    focus() { this.focused = true; }
    findAll(selector) {
        return this.children.flatMap(child => [
            ...(selector.startsWith('.') ? child.classes.has(selector.slice(1)) : child.tag === selector) ? [child] : [],
            ...child.findAll(selector),
        ]);
    }
    querySelector(selector) { return this.findAll(selector)[0] ?? null; }
    querySelectorAll(selector) { return this.findAll(selector); }
}

function setup(context, colors = []) {
    let modal;
    const originalOpen = PaletteNameModal.prototype.open;
    PaletteNameModal.prototype.open = function () { modal = this; };
    context.after(() => { PaletteNameModal.prototype.open = originalOpen; });
    const saves = [];
    const plugin = {
        app: {},
        settings: {
            colorPalettes: [{ id: 'one', name: 'Original', colors: [...colors] }],
            activePaletteId: 'one',
        },
        saveSettings: async options => { saves.push(options); },
    };
    const root = new Element();
    const generatorState = createPaletteGeneratorState();
    let definitions;
    let renders = 0;
    function render() {
        root.empty();
        definitions = createPalettePage(plugin, render, generatorState).items;
        renders++;
        for (const group of definitions) {
            const container = root.createDiv({ cls: group.cls });
            for (const extra of group.extraButtons ?? []) extra(new ExtraButtonComponent(container));
            for (const item of group.items ?? []) {
                const setting = new Setting(container);
                setting.setName(item.name);
                if (item.desc) setting.setDesc(item.desc);
                item.render?.(setting);
            }
        }
    }
    render();
    const button = cls => root.querySelector(cls).component;
    const byLabel = label => [...root.findAll('button'), ...root.findAll('div')].find(el => el.attrs['aria-label'] === label).component;
    return {
        root, plugin, saves, render, button, byLabel,
        get definitions() { return definitions; },
        get modal() { return modal; },
        get renders() { return renders; },
        get colors() { return plugin.settings.colorPalettes.find(p => p.id === plugin.settings.activePaletteId)?.colors; },
    };
}

test('palette definitions redraw without saving or duplicating groups', context => {
    const ui = setup(context, ['#112233']);
    assert.equal(ui.root.children.length, 3);
    assert.equal(ui.definitions[2].type, 'list');
    assert.deepEqual(ui.definitions.map(group => group.heading), ['Generate palette', 'My colors', 'Saved palettes']);
    ui.render();
    assert.equal(ui.root.children.length, 3);
    assert.deepEqual(ui.colors, ['#112233']);
    assert.equal(ui.saves.length, 0);
});

test('generated colors remain a preview until added, and late persistence does not redraw a closed page', async context => {
    const ui = setup(context);
    let finish;
    ui.plugin.saveSettings = () => new Promise(resolve => { finish = resolve; });
    assert.equal(ui.button('.typify-palette-generate-btn').disabled, true);
    ui.root.querySelector('.typify-fmt-card').component.callback();
    ui.button('.typify-palette-generate-btn').callback();
    assert.deepEqual(ui.colors, []);
    ui.button('.typify-palette-add-all-btn').callback();
    assert.equal(ui.colors.length, 5);
    assert.equal(ui.root.findAll('.typify-swatch-seg').length, 5);
    const renders = ui.renders;
    ui.root.empty();
    finish();
    await Promise.resolve();
    await Promise.resolve();
    assert.equal(ui.renders, renders);
    assert.equal(ui.root.children.length, 0);
});

test('generation respects the per-palette 15-color limit and clearing affects the active palette', context => {
    const ui = setup(context, Array(14).fill('#112233'));
    ui.plugin.settings.colorPalettes.push({ id: 'two', name: 'Other', colors: ['#abcdef'] });
    ui.root.querySelector('.typify-fmt-card').component.callback();
    ui.button('.typify-palette-generate-btn').callback();
    ui.button('.typify-palette-add-all-btn').callback();
    assert.equal(ui.colors.length, 15);
    assert.equal(ui.saves.length, 1);
    ui.root.querySelector('.typify-fmt-card').component.callback();
    ui.button('.typify-palette-generate-btn').callback();
    ui.button('.typify-palette-add-all-btn').callback();
    assert.equal(ui.colors.length, 15);
    assert.equal(ui.saves.length, 1);
    ui.button('.typify-palette-clear-btn').callback();
    assert.deepEqual(ui.colors, []);
    assert.deepEqual(ui.plugin.settings.colorPalettes[1].colors, ['#abcdef']);
});

test('adding generated colors preserves the base and harmony while clearing only the consumed preview', context => {
    const ui = setup(context);
    const baseInput = () => ui.root.findAll('input').find(el => el.attrs['aria-label'] === 'Base color');
    baseInput().component.callback('#2468ac');
    ui.root.querySelector('.typify-fmt-card').component.callback();
    ui.button('.typify-palette-generate-btn').callback();
    const generated = ui.root.findAll('.typify-palette-preview-seg').map(el => el.style.backgroundColor);
    ui.button('.typify-palette-add-all-btn').callback();
    assert.deepEqual(ui.colors, generated);
    assert.equal(baseInput().value, '#2468ac');
    assert.equal(ui.root.querySelector('.typify-fmt-card').attrs['aria-pressed'], 'true');
    assert(ui.root.querySelector('.typify-fmt-card').classes.has('is-selected'));
    assert.equal(ui.button('.typify-palette-generate-btn').disabled, false);
    assert.equal(ui.button('.typify-palette-add-all-btn').disabled, true);
    ui.button('.typify-palette-generate-btn').callback();
    assert.deepEqual(ui.root.findAll('.typify-palette-preview-seg').map(el => el.style.backgroundColor), generated);
    ui.button('.typify-palette-add-all-btn').callback();
    assert.deepEqual(ui.colors, [...generated, ...generated]);
});

test('switching palettes preserves the pending preview and adds it only to the chosen palette', context => {
    const ui = setup(context, ['#112233']);
    ui.plugin.settings.colorPalettes.push({ id: 'two', name: 'Other', colors: ['#abcdef'] });
    ui.render();
    ui.root.querySelector('.typify-fmt-card').component.callback();
    ui.button('.typify-palette-generate-btn').callback();
    const generated = ui.root.findAll('.typify-palette-preview-seg').map(el => el.style.backgroundColor);
    ui.byLabel('Use palette Other').callback();
    assert.deepEqual(ui.root.findAll('.typify-palette-preview-seg').map(el => el.style.backgroundColor), generated);
    assert.equal(ui.button('.typify-palette-add-all-btn').disabled, false);
    ui.button('.typify-palette-add-all-btn').callback();
    assert.deepEqual(ui.colors, ['#abcdef', ...generated]);
    assert.deepEqual(ui.plugin.settings.colorPalettes[0].colors, ['#112233']);
});

test('manual addition, editing, and removal update the active palette immediately', context => {
    const ui = setup(context);
    ui.root.querySelector('.typify-hidden-color-input').events.change({ target: { value: '#123456' } });
    assert.deepEqual(ui.colors, ['#123456']);
    ui.root.querySelector('.typify-swatch-seg').component.callback({ detail: 1 });
    const picker = ui.root.findAll('input').find(el => el.attrs['aria-label'] === 'Edit selected color');
    picker.component.callback('#abcdef');
    assert.deepEqual(ui.colors, ['#abcdef']);
    assert.equal(ui.root.querySelector('.typify-panel-hex').text, '#abcdef');
    ui.byLabel('Remove').callback();
    assert.deepEqual(ui.colors, []);
    assert.equal(ui.saves.length, 3);
});

test('creating from the generated preview, selecting, renaming, and deleting palettes keep stable identities', context => {
    const ui = setup(context, ['#112233']);
    ui.root.querySelector('.typify-fmt-card').component.callback();
    ui.button('.typify-palette-generate-btn').callback();
    ui.byLabel('Create palette').callback();
    assert.equal(ui.modal.onSave('Pastel'), true);
    const created = ui.plugin.settings.colorPalettes[1];
    assert.equal(created.colors.length, 5);
    assert.equal(ui.button('.typify-palette-add-all-btn').disabled, true);
    assert.equal(ui.plugin.settings.activePaletteId, created.id);
    ui.byLabel('Use palette Original').callback();
    assert.equal(ui.plugin.settings.activePaletteId, 'one');
    ui.byLabel('Rename palette').callback();
    assert.equal(ui.modal.onSave('Renamed'), true);
    assert.equal(ui.plugin.settings.colorPalettes[0].id, 'one');
    ui.definitions[2].onDelete(0);
    assert.equal(ui.plugin.settings.activePaletteId, created.id);
    ui.definitions[2].onDelete(0);
    assert.equal(ui.plugin.settings.activePaletteId, null);
    assert.deepEqual(ui.plugin.settings.colorPalettes, []);
    ui.render();
    assert.deepEqual(ui.plugin.settings.colorPalettes, []);
});
