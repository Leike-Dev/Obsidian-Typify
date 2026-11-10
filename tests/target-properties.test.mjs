import assert from 'node:assert/strict';
import { test } from 'node:test';
import { renderTargetPropertiesControl, renderTargetPropertyPreview } from '../src/ui/TargetPropertiesControl';
import { createTargetPropertiesPage } from '../src/ui/TargetPropertiesPage';
import { addProperty, getAllPropertyNames } from '../src/utils/property-helpers';

function element(tag = 'div') {
    const el = {
        tag, children: [], attrs: {}, classes: new Set(), listeners: {},
        empty() { this.children = []; },
        addClass(...names) { names.forEach(name => this.classes.add(name)); },
        setAttribute(name, value) { this.attrs[name] = value; },
        addEventListener(name, callback) { this.listeners[name] = callback; },
        setText(value) { this.text = value; this.empty(); },
        createEl(name, options = {}) {
            const child = element(name);
            child.text = options.text;
            child.addClass(...(options.cls ?? '').split(' ').filter(Boolean));
            Object.assign(child.attrs, options.attr);
            this.children.push(child);
            return child;
        },
        createDiv(options) { return this.createEl('div', options); },
        createSpan(options) { return this.createEl('span', options); },
    };
    return el;
}
function find(root, predicate) {
    return [root, ...root.children.flatMap(child => find(child, predicate))].filter(predicate);
}
const byLabel = (root, label) => find(root, el => el.attrs['aria-label'] === label)[0];
function pluginWith(value, save = async () => {}) {
    const saves = [];
    const plugin = {
        app: {},
        settings: { targetProperty: value, statusStyles: [{ name: 'Existing style' }] },
        async saveSettings(options) { saves.push({ options, value: this.settings.targetProperty }); await save(); },
    };
    return { plugin, saves };
}

test('target preview shows the last three names; removal reveals the previous property', () => {
    const { plugin, saves } = pluginWith(' Status, tipo , link, teste, categoria, cssclasses ');
    const root = element();
    renderTargetPropertyPreview(root, plugin);
    assert.deepEqual(find(root, el => el.classes.has('typify-target-property-remove')).map(el => el.attrs['aria-label']), [
        'Remove teste', 'Remove categoria', 'Remove cssclasses',
    ]);
    assert.equal(plugin.settings.targetProperty, ' Status, tipo , link, teste, categoria, cssclasses ');
    assert.equal(root.children.at(-1).text, '+3');
    assert.equal(root.children.at(-1).tooltip, '3 more properties');
    byLabel(root, 'Remove teste').component.callback({ stopPropagation() {} });
    assert.equal(plugin.settings.targetProperty, 'Status, tipo, link, categoria, cssclasses');
    assert.ok(byLabel(root, 'Remove link'));
    assert.ok(byLabel(root, 'Remove categoria'));
    assert.equal(root.children.at(-1).text, '+2');
    byLabel(root, 'Remove link').component.callback({ stopPropagation() {} });
    assert.equal(root.children.at(-1).text, '+1');
    byLabel(root, 'Remove tipo').component.callback({ stopPropagation() {} });
    assert.equal(find(root, el => el.classes.has('typify-target-property-overflow')).length, 0);
    assert.equal(find(root, el => el.classes.has('typify-target-property-remove')).length, 3);
    assert.ok(byLabel(root, 'Remove Status'));
    assert.ok(saves.every(save => save.options.reprocessPills === true));
});

test('target previews handle zero to three properties and show a badge only above the limit', () => {
    for (const [value, labels, badge] of [
        ['', [], undefined],
        [' , , ', [], undefined],
        ['Status', ['Remove Status'], undefined],
        ['Status, tipo', ['Remove Status', 'Remove tipo'], undefined],
        ['Status, tipo, link', ['Remove Status', 'Remove tipo', 'Remove link'], undefined],
        ['Status, tipo, link, teste', ['Remove tipo', 'Remove link', 'Remove teste'], '+1'],
    ]) {
        const { plugin } = pluginWith(value);
        const root = element();
        renderTargetPropertyPreview(root, plugin);
        assert.deepEqual(find(root, el => el.classes.has('typify-target-property-remove')).map(el => el.attrs['aria-label']), labels);
        assert.equal(find(root, el => el.classes.has('typify-target-property-overflow'))[0]?.text, badge);
    }
});

test('adding a property brings the new name into the last-three preview', async () => {
    const { plugin } = pluginWith('Status, tipo, link, teste');
    await addProperty(plugin, 'categoria');
    const root = element();
    renderTargetPropertyPreview(root, plugin);
    assert.deepEqual(find(root, el => el.classes.has('typify-target-property-remove')).map(el => el.attrs['aria-label']), [
        'Remove link', 'Remove teste', 'Remove categoria',
    ]);
    assert.equal(root.children.at(-1).text, '+2');
    assert.equal(plugin.settings.targetProperty, 'Status, tipo, link, teste, categoria');
});

test('quick controls render without a neighboring manager entry and open through the supplied callback', () => {
    const { plugin } = pluginWith('Status, tipo, link, teste, categoria');
    const setting = { settingEl: element(), controlEl: element() };
    let opened = 0;
    const dispose = renderTargetPropertiesControl(setting, plugin, () => { opened++; });
    assert.ok(byLabel(setting.controlEl, 'Target property'));
    assert.equal(find(setting.controlEl, el => el.classes.has('typify-target-property-remove')).length, 3);
    assert.equal(find(setting.controlEl, el => el.classes.has('typify-target-property-overflow'))[0].text, '+2');
    byLabel(setting.controlEl, 'Manage properties').component.callback();
    assert.equal(opened, 1);
    dispose();
});

function renderAddControl(page) {
    const setting = { settingEl: element(), controlEl: element() };
    const dispose = page.items[0].render(setting);
    const input = byLabel(setting.controlEl, 'Add property');
    const submit = find(setting.controlEl, el => el.tag === 'button')[0];
    return { input, submit, dispose };
}

test('native properties list reflects additions and removes the selected entry', () => {
    const { plugin, saves } = pluginWith('');
    let updates = 0;
    const page = createTargetPropertiesPage(plugin, () => { updates++; });
    const { input, submit } = renderAddControl(page);
    const list = page.items[1];
    const names = () => list.items.map(item => item.name);
    assert.equal(list.type, 'list');
    assert.equal(list.emptyState, 'No properties added.');
    input.value = '  Status  ';
    submit.component.callback();
    assert.deepEqual(names(), ['Status']);
    assert.equal(input.value, '');
    input.value = 'status';
    submit.component.callback();
    assert.equal(saves.length, 1);
    input.value = 'tipo';
    input.listeners.keydown({ key: 'Enter', preventDefault() {} });
    assert.deepEqual(names(), ['Status', 'tipo']);
    list.onDelete(0);
    assert.deepEqual(names(), ['tipo']);
    list.onDelete(0);
    assert.deepEqual(names(), []);
    assert.ok(updates > 0);
    assert.deepEqual(plugin.settings.statusStyles, [{ name: 'Existing style' }]);
    assert.ok(saves.every(save => save.options.reprocessPills === true));
});

test('finishing a property save after closing the add control does not refresh settings again', async () => {
    let finish;
    const pending = new Promise(resolve => { finish = resolve; });
    const { plugin } = pluginWith('', () => pending);
    let updates = 0;
    const page = createTargetPropertiesPage(plugin, () => { updates++; });
    const { input, submit, dispose } = renderAddControl(page);
    input.value = 'Status';
    submit.component.callback();
    dispose();
    finish();
    await pending;
    assert.equal(updates, 1);
    assert.equal(plugin.settings.targetProperty, 'Status');
});

test('comma-separated or empty additions do not change settings or clear invalid text', async () => {
    const { plugin, saves } = pluginWith('Status');
    const page = createTargetPropertiesPage(plugin, () => {});
    const { input, submit } = renderAddControl(page);
    for (const value of ['Status, prioridade', ',,,']) {
        input.value = value;
        submit.component.callback();
        assert.equal(input.value, value);
        await addProperty(plugin, value);
    }
    await addProperty(plugin, '   ');
    assert.equal(plugin.settings.targetProperty, 'Status');
    assert.equal(saves.length, 0);
    await addProperty(plugin, '  prioridade  ');
    assert.equal(plugin.settings.targetProperty, 'Status, prioridade');
    assert.equal(saves.length, 1);
});

test('suggestions omit properties that cannot be represented in the comma-separated setting', () => {
    const { plugin } = pluginWith('Status');
    const app = {
        vault: { getMarkdownFiles: () => [{}] },
        metadataCache: {
            getFileCache: () => ({ frontmatter: { STATUS: [], 'com,virgula': [], prioridade: [], texto: 'valor' } }),
        },
    };
    assert.deepEqual(getAllPropertyNames(app, plugin), ['prioridade']);
});
