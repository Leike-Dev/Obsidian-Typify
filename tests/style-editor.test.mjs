import assert from 'node:assert/strict';
import { test } from 'node:test';
import { StyleEditorForm } from '../src/ui/StyleEditorForm';
import { StyleEditorPage } from '../src/ui/StyleEditorPage';
import { StyleEditorModal } from '../src/ui/StyleEditorModal';

function makePlugin(styles = []) {
    const saves = [];
    return {
        settings: { statusStyles: styles },
        saves,
        async saveSettings(options) { saves.push(options); },
    };
}

function makeStyle(overrides = {}) {
    return {
        name: 'Original',
        baseColor: '#6366f1',
        icon: '',
        appliesTo: ['status'],
        ...overrides,
    };
}

test('new link styles start with the name as their independent property value', async () => {
    const plugin = makePlugin();
    const editor = new StyleEditorForm({}, plugin, undefined, undefined, undefined, undefined, {
        name: 'Portal',
        matchValue: 'https://example.com',
    });

    await editor.handleSave();
    assert.equal(plugin.settings.statusStyles[0].name, 'Portal');
    assert.equal(plugin.settings.statusStyles[0].styleValue, 'Portal');
    assert.equal(plugin.settings.statusStyles[0].matchValue, 'https://example.com');
    assert.equal(plugin.saves.length, 1);
});

test('new style name and value start together, then become independent', () => {
    const editor = new StyleEditorForm({}, makePlugin());
    editor.updateStyleName('Pending');
    assert.equal(editor.styleValue, 'Pending');

    editor.updateStyleValue('To review');
    editor.updateStyleName('My status style');
    assert.equal(editor.styleName, 'My status style');
    assert.equal(editor.styleValue, 'To review');
});

test('renaming a legacy link style does not change its old match target', async () => {
    const original = makeStyle({ matchValue: 'https://example.com' });
    const plugin = makePlugin([original]);
    const editor = new StyleEditorForm({}, plugin, undefined, original, 0);
    editor.styleName = 'Renamed';

    await editor.handleSave();
    assert.equal(plugin.settings.statusStyles[0].name, 'Renamed');
    assert.equal(plugin.settings.statusStyles[0].styleValue, 'https://example.com');
    assert.equal(plugin.settings.statusStyles[0].matchValue, 'https://example.com');
});

test('duplicate styles start with a fresh value and no competing link or catch-all', async () => {
    const original = makeStyle({
        styleValue: 'Pending',
        matchValue: 'https://example.com',
        catchAll: true,
    });
    const plugin = makePlugin([original]);
    const editor = new StyleEditorForm({}, plugin, undefined, original);

    await editor.handleSave();
    assert.equal(plugin.settings.statusStyles.length, 2);
    assert.equal(plugin.settings.statusStyles[1].name, 'Original (copy)');
    assert.equal(plugin.settings.statusStyles[1].styleValue, 'Original (copy)');
    assert.equal(plugin.settings.statusStyles[1].matchValue, undefined);
    assert.equal(plugin.settings.statusStyles[1].catchAll, undefined);
});

test('different names cannot silently claim the same value in one property', async () => {
    const original = makeStyle({ styleValue: 'Pending' });
    const plugin = makePlugin([original]);
    const editor = new StyleEditorForm({}, plugin, undefined, undefined, undefined, undefined, {
        name: 'Another',
        styleValue: 'pending',
        appliesTo: ['status'],
    });

    await editor.handleSave();
    assert.equal(plugin.settings.statusStyles.length, 1);
    assert.equal(plugin.saves.length, 0);
});

test('disposing an unsaved form never changes settings', async () => {
    const plugin = makePlugin();
    const editor = new StyleEditorForm({}, plugin);
    editor.updateStyleName('Draft');
    editor.dispose();
    await editor.handleSave();
    assert.deepEqual(plugin.settings.statusStyles, []);
    assert.equal(plugin.saves.length, 0);
});

test('rapid save clicks create only one style and notify once', async () => {
    const plugin = makePlugin();
    let finish;
    plugin.saveSettings = () => new Promise(resolve => { finish = resolve; });
    let saved = 0;
    const editor = new StyleEditorForm({}, plugin, () => { saved++; });
    editor.updateStyleName('Pending');
    const first = editor.handleSave();
    await editor.handleSave();
    finish();
    await first;
    await editor.handleSave();
    assert.equal(plugin.settings.statusStyles.length, 1);
    assert.equal(saved, 1);
});

test('a pending save cannot reopen a page after navigating away', async () => {
    const plugin = makePlugin();
    let finish;
    plugin.saveSettings = () => new Promise(resolve => { finish = resolve; });
    let saved = 0;
    const editor = new StyleEditorForm({}, plugin, () => { saved++; });
    editor.updateStyleName('Saved before leaving');
    const pending = editor.handleSave();
    editor.dispose();
    finish();
    await pending;
    assert.equal(plugin.settings.statusStyles.length, 1);
    assert.equal(saved, 0);
});

test('settings page preserves redraw drafts, resets after saving, discards on hide', async (context) => {
    context.mock.method(StyleEditorForm.prototype, 'render', function () {});
    const plugin = makePlugin();
    const page = new StyleEditorPage({}, plugin);
    page.display();
    const first = page.form;
    first.updateStyleName('New style');
    page.display();
    assert.equal(page.form, first);
    assert.equal(page.form.styleName, 'New style');
    assert.equal(plugin.saves.length, 0);
    assert.equal(page.form.onCancel, undefined);

    await first.handleSave();
    assert.equal(plugin.saves.length, 1);
    assert.notEqual(page.form, first);
    assert.equal(page.form.styleName, '');
    const second = page.form;
    second.updateStyleName('Discard me');
    page.hide();
    assert.equal(second.disposed, true);
    assert.equal(page.form, null);
    page.display();
    assert.equal(page.form.styleName, '');
    assert.equal(plugin.settings.statusStyles.length, 1);
});

test('modal still saves and closes, or cancels without creating a style', async () => {
    const plugin = makePlugin();
    let saves = 0;
    let cancels = 0;
    const modal = new StyleEditorModal({}, plugin, () => { saves++; }, undefined, undefined, () => { cancels++; });
    modal.contentEl = { empty() {} };
    modal.close = () => modal.onClose();
    modal.form.updateStyleName('From command');
    await modal.form.handleSave();
    assert.equal(saves, 1);
    assert.equal(cancels, 0);
    assert.equal(modal.form.disposed, true);

    const cancelled = new StyleEditorModal({}, plugin, undefined, undefined, undefined, () => { cancels++; });
    cancelled.contentEl = { empty() {} };
    cancelled.close = () => cancelled.onClose();
    cancelled.form.updateStyleName('Discard me');
    cancelled.form.onCancel();
    assert.equal(cancels, 1);
    assert.equal(plugin.settings.statusStyles.length, 1);
});
