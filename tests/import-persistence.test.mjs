import assert from 'node:assert/strict';
import { test } from 'node:test';
import TypifyPlugin from '../src/main';
import { DEFAULT_SETTINGS } from '../src/types';
import { exportSettings, importSettings } from '../src/utils/settings-transfer';

const oldStyle = { name: 'Original', styleValue: 'Original', baseColor: '#112233', icon: '' };
const newStyle = { name: 'Imported', styleValue: 'Imported', baseColor: '#445566', icon: '' };
const backup = (settings = {}) => JSON.stringify({ statusStyles: [newStyle], ...settings });

function createPlugin(settings = {}) {
    const plugin = Object.create(TypifyPlugin.prototype);
    plugin.manifest = { version: '1.6.0' };
    plugin.settings = structuredClone({ ...DEFAULT_SETTINGS, statusStyles: [oldStyle], ...settings });
    plugin.settingsSaveQueue = Promise.resolve();
    let disk = JSON.stringify(plugin.settings);
    const control = { write: 'ok', read: 'ok' };
    const events = [];
    const resources = { icons: plugin.settings.enableCustomIcons, favicons: plugin.settings.enableFavicons };
    plugin.saveData = async data => {
        events.push('write');
        if (control.write === 'throw') throw new Error('Write failed');
        if (control.write !== 'silent') disk = JSON.stringify(data);
    };
    plugin.loadData = async () => {
        events.push('read');
        if (control.read === 'throw') throw new Error('Read failed');
        return control.read === 'empty' ? null : JSON.parse(disk);
    };
    plugin.customIconsManager = {
        async initialize() { resources.icons = true; },
        clear() { resources.icons = false; events.push('clear-icons'); },
    };
    plugin.faviconManager = {
        async initialize() { resources.favicons = true; },
        cleanupActiveUrls() { resources.favicons = false; events.push('clear-favicons'); },
    };
    plugin.styleManager = {
        buildCache() {
            events.push('styles');
            assert.equal(resources.icons, plugin.settings.enableCustomIcons);
            assert.equal(resources.favicons, plugin.settings.enableFavicons);
        },
    };
    plugin.updateBodyClasses = () => { events.push('classes'); };
    plugin.domManager = { reprocessAllPills() { events.push('pills'); } };
    return { plugin, control, events, resources, saved: () => JSON.parse(disk) };
}

test('imports become active only after the saved JSON is confirmed', async () => {
    const { plugin, events, saved } = createPlugin();
    const original = structuredClone(plugin.settings);
    const originalReference = plugin.settings;
    let release;
    let started;
    const waiting = new Promise(resolve => { release = resolve; });
    const writing = new Promise(resolve => { started = resolve; });
    const saveData = plugin.saveData;
    plugin.saveData = async data => { started(); await waiting; await saveData(data); };

    const importing = importSettings(plugin, backup({ enableCustomIcons: true, enableFavicons: true }));
    await writing;
    assert.deepEqual(plugin.settings, original);
    assert.deepEqual(saved(), original);
    assert.deepEqual(events, []);
    release();
    assert.equal(await importing, true);
    assert.equal(plugin.settings, originalReference);
    assert.deepEqual(plugin.settings.statusStyles, [newStyle]);
    assert.deepEqual(saved(), plugin.settings);
    assert.deepEqual(events, ['write', 'read', 'styles', 'classes', 'pills']);
});

test('silent write failures preserve current settings, assets and later ordinary saves', async () => {
    const { plugin, control, events, resources, saved } = createPlugin({
        enableCustomIcons: true, enableFavicons: true, targetProperty: 'original',
    });
    const original = structuredClone(plugin.settings);
    control.write = 'silent';
    await assert.rejects(importSettings(plugin, backup({
        enableCustomIcons: false, enableFavicons: false, targetProperty: 'replacement',
    })), /could not be verified/);
    assert.deepEqual(plugin.settings, original);
    assert.deepEqual(saved(), original);
    assert.deepEqual(resources, { icons: true, favicons: true });
    assert.deepEqual(events, ['write', 'read']);

    control.write = 'ok';
    await plugin.saveSettings({});
    assert.deepEqual(saved(), original);
});

for (const [operation, mode, message] of [
    ['write', 'throw', /Write failed/],
    ['read', 'throw', /Read failed/],
    ['read', 'empty', /could not be verified/],
]) {
    test('failed import confirmation preserves the active state for ' + operation + ' ' + mode, async () => {
        const { plugin, control, events } = createPlugin();
        const original = structuredClone(plugin.settings);
        control[operation] = mode;
        await assert.rejects(importSettings(plugin, backup()), message);
        assert.deepEqual(plugin.settings, original);
        assert.equal(events.includes('styles'), false);
        assert.equal(events.includes('classes'), false);
        assert.equal(events.includes('pills'), false);
    });
}

test('an import can be retried after failure without retaining newly prepared assets', async () => {
    const { plugin, control, resources, saved } = createPlugin();
    control.write = 'silent';
    const text = backup({ enableCustomIcons: true, enableFavicons: true });
    await assert.rejects(importSettings(plugin, text));
    assert.deepEqual(resources, { icons: false, favicons: false });
    assert.equal(plugin.settings.enableCustomIcons, false);
    assert.equal(plugin.settings.enableFavicons, false);

    control.write = 'ok';
    assert.equal(await importSettings(plugin, text), true);
    assert.deepEqual(plugin.settings.statusStyles, [newStyle]);
    assert.deepEqual(resources, { icons: true, favicons: true });
    assert.deepEqual(saved(), plugin.settings);
});

test('successful imports release disabled assets before rebuilding styles', async () => {
    const { plugin, events, saved } = createPlugin({ enableCustomIcons: true, enableFavicons: true });
    assert.equal(await importSettings(plugin, backup({ enableCustomIcons: false, enableFavicons: false })), true);
    assert.deepEqual(events, ['write', 'read', 'clear-icons', 'clear-favicons', 'styles', 'classes', 'pills']);
    assert.deepEqual(saved(), plugin.settings);
});

test('failure while preparing imported assets leaves the current settings and file intact', async () => {
    const { plugin, saved, events, resources } = createPlugin();
    const original = structuredClone(plugin.settings);
    plugin.customIconsManager.initialize = async () => {
        resources.icons = true;
        throw new Error('Cannot load icons');
    };
    await assert.rejects(importSettings(plugin, backup({ enableCustomIcons: true })), /Cannot load icons/);
    assert.deepEqual(plugin.settings, original);
    assert.deepEqual(saved(), original);
    assert.deepEqual(events, ['clear-icons']);
    assert.equal(resources.icons, false);
});

test('imports wait for earlier saves and retain settings absent from the backup', async () => {
    const { plugin, saved } = createPlugin();
    let release;
    let started;
    const waiting = new Promise(resolve => { release = resolve; });
    const writing = new Promise(resolve => { started = resolve; });
    const saveData = plugin.saveData;
    let writes = 0;
    plugin.saveData = async data => {
        writes++;
        if (writes === 1) { started(); await waiting; }
        await saveData(data);
    };
    const earlierSave = plugin.saveSettings({});
    await writing;
    const importing = importSettings(plugin, backup());
    plugin.settings.lastSeenVersion = '1.6.0';
    plugin.settings.recentIcons = ['activity'];
    assert.equal(writes, 1);
    assert.deepEqual(plugin.settings.statusStyles, [oldStyle]);
    release();
    await earlierSave;
    assert.equal(await importing, true);
    assert.equal(writes, 2);
    assert.equal(plugin.settings.lastSeenVersion, '1.6.0');
    assert.deepEqual(plugin.settings.recentIcons, ['activity']);
    assert.deepEqual(saved(), plugin.settings);
});

test('ordinary saves still apply visual changes immediately and serialize their writes', async () => {
    const { plugin, events } = createPlugin();
    let release;
    let started;
    const waiting = new Promise(resolve => { release = resolve; });
    const writing = new Promise(resolve => { started = resolve; });
    let writes = 0;
    const saveData = plugin.saveData;
    plugin.saveData = async data => {
        writes++;
        if (writes === 1) { started(); await waiting; }
        await saveData(data);
    };
    const first = plugin.saveSettings({ rebuildStyles: true, updateBodyClasses: true });
    assert.deepEqual(events, ['styles', 'classes', 'pills']);
    await writing;
    const second = plugin.saveSettings({});
    await Promise.resolve();
    assert.equal(writes, 1);
    release();
    await Promise.all([first, second]);
    assert.equal(writes, 2);
    assert.equal(events.includes('read'), false);
});

test('exported backups without styles restore their palettes and clear target properties', async () => {
    const { plugin: source } = createPlugin({
        statusStyles: [], targetProperty: '', enableCustomPalette: true,
        colorPalettes: [{ id: 'saved', name: 'Saved palette', colors: ['#abcdef'] }], activePaletteId: 'saved',
    });
    const { plugin, saved } = createPlugin({
        targetProperty: 'status',
        colorPalettes: [{ id: 'old', name: 'Old palette', colors: ['#112233'] }], activePaletteId: 'old',
    });
    assert.equal(await importSettings(plugin, exportSettings(source)), true);
    assert.deepEqual(plugin.settings.statusStyles, []);
    assert.equal(plugin.settings.targetProperty, '');
    assert.deepEqual(plugin.getTargetProperties(), []);
    assert.deepEqual(plugin.settings.colorPalettes, source.settings.colorPalettes);
    assert.equal(plugin.settings.activePaletteId, 'saved');
    assert.equal(plugin.settings.enableCustomPalette, true);
    assert.deepEqual(saved(), plugin.settings);
});

test('an empty style list clears styles while omitted fields keep their current values', async () => {
    const { plugin, saved } = createPlugin({ targetProperty: 'status', enableLinkStyles: true });
    assert.equal(await importSettings(plugin, JSON.stringify({ statusStyles: [] })), true);
    assert.deepEqual(plugin.settings.statusStyles, []);
    assert.equal(plugin.settings.targetProperty, 'status');
    assert.equal(plugin.settings.enableLinkStyles, true);
    assert.deepEqual(saved(), plugin.settings);
});

test('an empty target property string clears properties while retaining valid imported styles', async () => {
    const { plugin, saved } = createPlugin({ targetProperty: 'status, category' });
    assert.deepEqual(plugin.getTargetProperties(), ['status', 'category']);
    assert.equal(await importSettings(plugin, backup({ targetProperty: '' })), true);
    assert.deepEqual(plugin.settings.statusStyles, [newStyle]);
    assert.equal(plugin.settings.targetProperty, '');
    assert.deepEqual(plugin.getTargetProperties(), []);
    assert.deepEqual(saved(), plugin.settings);
});

test('missing style lists and nonempty lists containing only invalid styles are rejected', async () => {
    for (const data of [{}, { statusStyles: null }, { statusStyles: {} }, { statusStyles: [null, {}, { name: 'Invalid', baseColor: 'invalid' }] }]) {
        const { plugin, saved, events } = createPlugin({ targetProperty: 'status' });
        const original = structuredClone(plugin.settings);
        assert.equal(await importSettings(plugin, JSON.stringify({ ...data, targetProperty: '' })), false);
        assert.deepEqual(plugin.settings, original);
        assert.deepEqual(saved(), original);
        assert.deepEqual(events, []);
    }
});

test('target property values of the wrong type keep the current properties', async () => {
    for (const value of [null, 0, [], {}]) {
        const { plugin, saved } = createPlugin({ targetProperty: 'status' });
        assert.equal(await importSettings(plugin, backup({ targetProperty: value })), true);
        assert.equal(plugin.settings.targetProperty, 'status');
        assert.deepEqual(saved(), plugin.settings);
    }
});

test('empty imports retain current settings when writing fails and can be retried', async () => {
    const { plugin, control, saved } = createPlugin({ targetProperty: 'status' });
    const original = structuredClone(plugin.settings);
    const text = JSON.stringify({ statusStyles: [], targetProperty: '' });
    control.write = 'silent';
    await assert.rejects(importSettings(plugin, text), /could not be verified/);
    assert.deepEqual(plugin.settings, original);
    assert.deepEqual(saved(), original);
    control.write = 'ok';
    assert.equal(await importSettings(plugin, text), true);
    assert.deepEqual(plugin.settings.statusStyles, []);
    assert.equal(plugin.settings.targetProperty, '');
    assert.deepEqual(saved(), plugin.settings);
});

test('legacy palettes migrate even when the backup contains zero styles', async () => {
    const { plugin, saved } = createPlugin();
    assert.equal(await importSettings(plugin, JSON.stringify({ statusStyles: [], customPalette: ['#123456'] })), true);
    assert.deepEqual(plugin.settings.statusStyles, []);
    assert.deepEqual(plugin.settings.colorPalettes[0].colors, ['#123456']);
    assert.equal(plugin.settings.activePaletteId, plugin.settings.colorPalettes[0].id);
    assert.deepEqual(saved(), plugin.settings);
});
