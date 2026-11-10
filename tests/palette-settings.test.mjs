import assert from 'node:assert/strict';
import { test } from 'node:test';
import { migratePaletteSettings, getActivePalette } from '../src/utils/palette-settings';
import { DEFAULT_SETTINGS } from '../src/types';
import { exportSettings, importSettings } from '../src/utils/settings-transfer';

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

function plugin() {
    const saves = [];
    return {
        settings: structuredClone(DEFAULT_SETTINGS),
        manifest: { version: '1.6.0' },
        saves,
        async saveSettings(options, changes) {
            Object.assign(this.settings, changes);
            saves.push({ options, data: structuredClone(this.settings) });
        },
        applySettings() {},
    };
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
    const backup = exportSettings(source);
    const data = JSON.parse(backup);
    assert.equal(Object.hasOwn(data, 'customPalette'), false);
    const target = plugin();
    assert.equal(await importSettings(target, backup), true);
    assert.deepEqual(target.settings.colorPalettes, source.settings.colorPalettes);
    assert.equal(target.settings.activePaletteId, 'two');
    assert.deepEqual(target.settings.statusStyles, [style]);
    assert.equal(target.saves.length, 1);
});

test('legacy backup import uses the same migration and empty new backups clear old palettes', async () => {
    const target = plugin();
    target.settings.colorPalettes = [{ id: 'existing', name: 'Existing', colors: ['#ffffff'] }];
    target.settings.activePaletteId = 'existing';
    await importSettings(target, JSON.stringify({ statusStyles: [style], customPalette: legacyColors }));
    assert.deepEqual(target.settings.colorPalettes[0].colors, legacyColors);
    assert.equal(target.settings.activePaletteId, 'paleta-1');
    await importSettings(target, JSON.stringify({ statusStyles: [style], colorPalettes: [], customPalette: legacyColors }));
    assert.deepEqual(target.settings.colorPalettes, []);
    assert.equal(target.settings.activePaletteId, null);
});

test('invalid imports leave the current settings untouched', async () => {
    const target = plugin();
    target.settings.statusStyles = [style];
    const before = structuredClone(target.settings);
    assert.equal(await importSettings(target, 'Typify: 1.6.0'), false);
    assert.equal(await importSettings(target, JSON.stringify({
        statusStyles: [{ name: 'Invalid', baseColor: 'invalid' }],
        enableFavicons: true
    })), false);
    assert.deepEqual(target.settings, before);
    assert.equal(target.saves.length, 0);
});
