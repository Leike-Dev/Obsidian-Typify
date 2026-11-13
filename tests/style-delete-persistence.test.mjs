import assert from 'node:assert/strict';
import { test } from 'node:test';
import TypifyPlugin from '../src/main';
import { DEFAULT_SETTINGS } from '../src/types';

function createPlugin() {
    const plugin = Object.create(TypifyPlugin.prototype);
    const styles = ['First', 'Second'].map(name => ({ name, styleValue: name, baseColor: '#112233', icon: '' }));
    plugin.settings = { ...structuredClone(DEFAULT_SETTINGS), statusStyles: styles };
    plugin.settingsSaveQueue = Promise.resolve();
    let disk = structuredClone(plugin.settings);
    const applied = [];
    plugin.saveData = async settings => { disk = structuredClone(settings); };
    plugin.loadData = async () => structuredClone(disk);
    plugin.applySettings = () => { applied.push(plugin.settings.statusStyles.map(style => style.name)); };
    return { plugin, first: styles[0], second: styles[1], applied };
}

for (const mode of ['silent', 'rejected']) {
    test(`a ${mode} deletion write failure keeps the style and allows a retry`, async () => {
        const { plugin, first, second, applied } = createPlugin();
        const saveData = plugin.saveData;
        plugin.saveData = async () => {
            if (mode === 'rejected') throw new Error('Write failed');
        };

        await assert.rejects(plugin.deleteStyle(first), mode === 'silent' ? /could not be verified/ : /Write failed/);
        assert.deepEqual(plugin.settings.statusStyles, [first, second]);
        assert.deepEqual((await plugin.loadData()).statusStyles, [first, second]);
        assert.deepEqual(applied, []);

        plugin.saveData = saveData;
        assert.equal(await plugin.deleteStyle(first), true);
        assert.deepEqual(plugin.settings.statusStyles, [second]);
        assert.deepEqual((await plugin.loadData()).statusStyles, [second]);
        assert.deepEqual(applied, [['Second']]);
    });
}

test('a pending deletion blocks another deletion and waits for readback before applying', async () => {
    const { plugin, first, second, applied } = createPlugin();
    const loadData = plugin.loadData;
    let releaseRead;
    let readStarted;
    const reading = new Promise(resolve => { readStarted = resolve; });
    const pendingRead = new Promise(resolve => { releaseRead = resolve; });
    plugin.loadData = async () => {
        readStarted();
        await pendingRead;
        return loadData();
    };

    const deleting = plugin.deleteStyle(first);
    await reading;
    try {
        assert.deepEqual(plugin.settings.statusStyles, [first, second]);
        assert.deepEqual(applied, []);
        assert.equal(await plugin.deleteStyle(second), false);
    } finally {
        releaseRead();
    }
    assert.equal(await deleting, true);
    assert.deepEqual(applied, [['Second']]);
    assert.deepEqual((await loadData()).statusStyles, [second]);
});

test('deletion uses the queued settings and preserves an unrelated style saved during the write', async () => {
    const { plugin, first, second } = createPlugin();
    const saveData = plugin.saveData;
    let startWrite;
    let releaseWrite;
    const writing = new Promise(resolve => { startWrite = resolve; });
    const pendingWrite = new Promise(resolve => { releaseWrite = resolve; });
    let writes = 0;
    plugin.saveData = async data => {
        if (++writes === 1) {
            startWrite();
            await pendingWrite;
        }
        await saveData(data);
    };
    const deleting = plugin.deleteStyle(first);
    await writing;
    const added = { name: 'Third', styleValue: 'Third', baseColor: '#112233', icon: '' };
    plugin.settings.statusStyles.push(added);
    const saving = plugin.saveSettings({ rebuildStyles: true });
    releaseWrite();
    assert.equal(await deleting, true);
    await saving;
    assert.equal(writes, 2);
    assert.deepEqual(plugin.settings.statusStyles, [second, added]);
    assert.deepEqual((await plugin.loadData()).statusStyles, [second, added]);
});
