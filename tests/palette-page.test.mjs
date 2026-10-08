import assert from 'node:assert/strict';
import { test } from 'node:test';
import { PalettePage } from '../src/ui/PalettePage';

// Minimal DOM for exercising the real palette renderer, not a layout simulation.
class Element {
    children = [];
    classes = new Set();
    events = {};
    style = {};
    text = '';
    append(child) { child.parentElement = this; this.children.push(child); }
    createEl(tag, options = {}) {
        const child = new Element();
        child.tag = tag;
        child.addClass(...(options.cls ?? '').split(' ').filter(Boolean));
        child.text = options.text ?? '';
        this.append(child);
        return child;
    }
    createDiv(options) { return this.createEl('div', options); }
    createSpan(options) { return this.createEl('span', options); }
    empty() { this.children = []; }
    addClass(...names) { names.forEach(name => this.classes.add(name)); }
    removeClass(...names) { names.forEach(name => this.classes.delete(name)); }
    setAttribute() {}
    setText(text) { this.text = text; }
    appendText(text) { this.text += text; }
    setCssStyles(styles) { Object.assign(this.style, styles); }
    addEventListener(name, callback) { this.events[name] = callback; }
    findAll(selector) {
        return this.children.flatMap(child => [
            ...(child.classes.has(selector.slice(1)) ? [child] : []),
            ...child.findAll(selector),
        ]);
    }
    querySelector(selector) { return this.findAll(selector)[0] ?? null; }
    remove() {
        this.parentElement.children = this.parentElement.children.filter(child => child !== this);
    }
}

function setup(context, colors = []) {
    const oldFragment = globalThis.DocumentFragment;
    globalThis.DocumentFragment = Element;
    context.after(() => {
        if (oldFragment === undefined) delete globalThis.DocumentFragment;
        else globalThis.DocumentFragment = oldFragment;
    });
    const saves = [];
    const plugin = {
        settings: { customPalette: [...colors] },
        saveSettings: async options => { saves.push(options); },
    };
    const page = new PalettePage(plugin);
    page.containerEl = new Element();
    page.display();
    const root = page.containerEl;
    const button = cls => root.querySelector(cls).component;
    return { page, root, plugin, saves, button };
}

test('palette page opens and redraws without saving or duplicating its groups', context => {
    const { page, root, saves, plugin } = setup(context, ['#112233']);
    assert.equal(page.title, 'Color palette');
    assert.ok(root.classes.has('typify-palette-page'));
    assert.equal(root.children.length, 2);
    page.display();
    assert.equal(root.children.length, 2);
    page.hide();
    assert.equal(root.children.length, 0);
    assert.equal(root.classes.has('typify-palette-page'), false);
    assert.deepEqual(plugin.settings.customPalette, ['#112233']);
    assert.equal(saves.length, 0);
});

test('generated colors remain a preview until added, and update before persistence', async context => {
    const { page, root, plugin, button } = setup(context);
    let finish;
    plugin.saveSettings = () => new Promise(resolve => { finish = resolve; });
    const generate = button('.typify-palette-generate-btn');
    assert.equal(generate.disabled, true);
    root.querySelector('.typify-fmt-card').events.click();
    assert.equal(generate.disabled, false);
    generate.callback();
    assert.equal(plugin.settings.customPalette.length, 0);
    button('.typify-palette-add-all-btn').callback();
    assert.equal(plugin.settings.customPalette.length, 5);
    assert.equal(root.findAll('.typify-swatch-seg').length, 5);
    assert.equal(button('.typify-palette-add-all-btn').disabled, true);
    page.hide();
    finish();
    await Promise.resolve();
    await Promise.resolve();
    assert.equal(root.children.length, 0);
    page.display();
    assert.equal(root.findAll('.typify-swatch-seg').length, 5);
});

test('palette generation respects the 15-color limit and clearing saves immediately', context => {
    const { root, plugin, saves, button } = setup(context, Array(14).fill('#112233'));
    root.querySelector('.typify-fmt-card').events.click();
    button('.typify-palette-generate-btn').callback();
    button('.typify-palette-add-all-btn').callback();
    assert.equal(plugin.settings.customPalette.length, 15);
    assert.equal(saves.length, 1);
    button('.typify-palette-generate-btn').callback();
    button('.typify-palette-add-all-btn').callback();
    assert.equal(plugin.settings.customPalette.length, 15);
    assert.equal(saves.length, 1);
    button('.typify-palette-clear-btn').callback();
    assert.deepEqual(plugin.settings.customPalette, []);
    assert.equal(root.findAll('.typify-swatch-seg').length, 0);
    assert.equal(saves.length, 2);
});

test('manual color addition and removal keep automatic saving', context => {
    const { root, plugin, saves } = setup(context);
    root.querySelector('.typify-hidden-color-input').events.change({ target: { value: '#123456' } });
    assert.deepEqual(plugin.settings.customPalette, ['#123456']);
    root.querySelector('.typify-swatch-seg').events.click();
    root.querySelector('.typify-palette-clear-btn').events.click();
    assert.deepEqual(plugin.settings.customPalette, []);
    assert.equal(saves.length, 2);
});
