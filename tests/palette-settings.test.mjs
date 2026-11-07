import assert from 'node:assert/strict';
import { test } from 'node:test';
import { migratePaletteSettings, getActivePalette } from '../src/utils/palette-settings';
import { DEFAULT_SETTINGS } from '../src/types';
import { ImportSettingsModal } from '../src/ui/ImportSettingsModal';
import { ExportSettingsModal } from '../src/ui/ExportSettingsModal';

const legacyColors = ['#5347eb', '#dfeb47', '#986cef', '#cc91f3', '#47eb86', '#eb47ac', '#6cefc1', '#ef6c9a', '#91f3eb', '#1c17db', '#48d9e0', '#5aa932', '#30dc50', '#12ef92'];

test('legacy colors migrate in order without mutating input or repeating the conversion', () => {
    const input = { customPalette: [...legacyColors] };
    const migrated = migratePaletteSettings(input, 'Minha paleta');
    assert.deepEqual(migrated, {
        activePaletteId: 'paleta-1',
        colorPalettes: [{ id: 'paleta-1', name: 'Minha paleta', colors: legacyColors }],
    });
    assert.deepEqual(input, { customPalette: legacyColors });
    assert.deepEqual(migratePaletteSettings(migrated, 'Another default name'), migrated);
    assert.equal(getActivePalette(migrated).name, 'Minha paleta');
});

test('an explicitly empty new list wins over legacy colors and remains empty on reload', () => {
    const data = { colorPalettes: [], activePaletteId: 'deleted', customPalette: legacyColors };
    const migrated = migratePaletteSettings(data, 'My palette');
    assert.deepEqual(migrated, { colorPalettes: [], activePaletteId: null });
    assert.deepEqual(migratePaletteSettings(migrated, 'My palette'), migrated);
    assert.equal(getActivePalette(migrated), undefined);
});

test('palette validation repairs duplicate IDs and missing selection while retaining valid colors', () => {
    const data = {
        colorPalettes: [
            { id: 'one', name: 'One', colors: ['#112233', 'url(test)', 8, '#ABCDEF'] },
            { id: 'one', name: 'Two', colors: [] },
            { name: 'Three', colors: Array(17).fill('#123456') },
            { id: 'bad', name: 'Bad', colors: 'broken' },
            null,
        ],
        activePaletteId: 'missing',
    };
    const migrated = migratePaletteSettings(data, 'My palette');
    assert.equal(migrated.activePaletteId, 'one');
    assert.equal(migrated.colorPalettes.length, 3);
    assert.equal(new Set(migrated.colorPalettes.map(p => p.id)).size, 3);
    assert.deepEqual(migrated.colorPalettes[0].colors, ['#112233', '#ABCDEF']);
    assert.equal(migrated.colorPalettes[2].colors.length, 17);
    assert.deepEqual(migratePaletteSettings(migrated, 'My palette'), migrated);
});

class Element {
    children = [];
    attrs = {};
    classes = new Set();
    createEl(tag, options = {}) {
        const el = new Element();
        el.tag = tag;
        el.text = options.text;
        el.addClass(...(options.cls ?? '').split(' ').filter(Boolean));
        this.children.push(el);
        return el;
    }
    createDiv(options) { return this.createEl('div', options); }
    empty() { this.children = []; }
    addClass(...names) { names.forEach(name => this.classes.add(name)); }
    setText(text) { this.text = text; }
    setAttribute(name, value) { this.attrs[name] = value; }
    addEventListener() {}
}

function plugin() {
    const saves = [];
    return {
        settings: structuredClone(DEFAULT_SETTINGS),
        manifest: { version: '1.6.0' },
        saves,
        async saveSettings(options) { saves.push({ options, data: structuredClone(this.settings) }); },
    };
}

function exported(plugin) {
    const modal = new ExportSettingsModal({}, plugin);
    modal.contentEl = new Element();
    modal.onOpen();
    const textarea = modal.contentEl.children.flatMap(el => el.children).find(el => el.tag === 'textarea');
    return JSON.parse(textarea.value);
}

async function imported(plugin, data) {
    const modal = new ImportSettingsModal({}, plugin);
    modal.textAreaEl = { value: JSON.stringify(data) };
    await modal.handleImport();
}

const style = { name: 'Saved style', baseColor: '#112233', icon: '', styleValue: 'Value' };

test('export and import round-trip all named palettes and the active selection', async () => {
    const source = plugin();
    source.settings.statusStyles = [style];
    source.settings.colorPalettes = [
        { id: 'one', name: 'One', colors: ['#123456'] },
        { id: 'two', name: 'Two', colors: ['#ABCDEF', '#445566'] },
    ];
    source.settings.activePaletteId = 'two';
    const data = exported(source);
    assert.equal(Object.hasOwn(data, 'customPalette'), false);
    const target = plugin();
    await imported(target, data);
    assert.deepEqual(target.settings.colorPalettes, source.settings.colorPalettes);
    assert.equal(target.settings.activePaletteId, 'two');
    assert.deepEqual(target.settings.statusStyles, [style]);
    assert.equal(target.saves.length, 1);
});

test('legacy backup import uses the same migration and empty new backups clear old palettes', async () => {
    const target = plugin();
    target.settings.colorPalettes = [{ id: 'existing', name: 'Existing', colors: ['#ffffff'] }];
    target.settings.activePaletteId = 'existing';
    await imported(target, { statusStyles: [style], customPalette: legacyColors });
    assert.deepEqual(target.settings.colorPalettes[0].colors, legacyColors);
    assert.equal(target.settings.activePaletteId, 'paleta-1');
    await imported(target, { statusStyles: [style], colorPalettes: [], customPalette: legacyColors });
    assert.deepEqual(target.settings.colorPalettes, []);
    assert.equal(target.settings.activePaletteId, null);
});
