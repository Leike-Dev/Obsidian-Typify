import assert from 'node:assert/strict';
import { test } from 'node:test';
import { setImmediate } from 'node:timers';
import { FaviconsPage } from '../src/ui/FaviconsPage';
import { FaviconsModal } from '../src/ui/FaviconsModal';
import { registerCommands } from '../src/commands';

function element() {
    return {
        children: [], classes: new Set(), emptyCalls: 0,
        empty() { this.children = []; this.emptyCalls++; },
        addClass(...names) { names.forEach(name => this.classes.add(name)); },
        removeClass(...names) { names.forEach(name => this.classes.delete(name)); },
        createEl(tag, options = {}) {
            const child = element();
            child.tag = tag;
            child.text = options.text;
            child.addClass(...(options.cls ?? '').split(' '));
            this.children.push(child);
            return child;
        },
        createDiv(options) { return this.createEl('div', options); },
        createSpan(options) { return this.createEl('span', options); },
        setText(value) { this.text = value; },
        setCssStyles() {},
    };
}

function makePlugin() {
    return {
        app: {}, settings: { enableFavicons: true, faviconProvider: 'direct' },
        faviconManager: {
            getCache: () => new Map([['example.com', { cssUrl: '', size: 20, mtime: Date.now() }]]),
            getFailedDomains: () => new Set(),
        },
        styleManager: { buildCache() {} },
        domManager: { reprocessAllPills() {} },
    };
}

for (const kind of ['page', 'modal']) {
    test(`favicon refresh completes after closing the ${kind} without redrawing it`, async context => {
        const plugin = makePlugin();
        let completeFetch;
        plugin.faviconManager.fetchFavicon = () => new Promise(resolve => { completeFetch = resolve; });
        const rebuild = context.mock.method(plugin.styleManager, 'buildCache');
        const reprocess = context.mock.method(plugin.domManager, 'reprocessAllPills');
        const root = element();
        let closed = 0;
        const host = kind === 'page'
            ? new FaviconsPage(plugin.app, plugin)
            : new FaviconsModal(plugin.app, plugin, () => { closed++; });
        const open = () => kind === 'page' ? host.display() : host.onOpen();
        const close = () => kind === 'page' ? host.hide() : host.onClose();
        if (kind === 'page') host.containerEl = root;
        else host.contentEl = root;
        open();
        const oldSection = host.section;
        const oldList = oldSection.listContainer;
        const oldRenders = oldList.emptyCalls;
        const refresh = root.children[0].children[0].children[0].component;
        refresh.callback();
        assert.equal(refresh.disabled, true);
        close();
        assert.equal(host.section, null);
        assert.equal(root.children.length, 0);
        if (kind === 'modal') assert.equal(closed, 1);
        completeFetch('favicon-url');
        await new Promise(resolve => setImmediate(resolve));
        assert.equal(rebuild.mock.callCount(), 1);
        assert.equal(reprocess.mock.callCount(), 1);
        assert.equal(root.children.length, 0);
        assert.equal(oldList.emptyCalls, oldRenders);
        open();
        assert.notEqual(host.section, oldSection);
        assert.equal(host.section.listContainer.children.length, 1);
    });
}

test('favicon page keeps its search filter across redraws and resets on reopening', () => {
    const plugin = makePlugin();
    const page = new FaviconsPage(plugin.app, plugin);
    page.containerEl = element();
    page.display();
    page.section.searchInput = 'missing';
    page.display();
    assert.equal(page.section.searchInput, 'missing');
    assert.ok(page.section.listContainer.children[0].classes.has('typify-favicon-empty-state'));
    page.hide();
    page.display();
    assert.equal(page.section.searchInput, '');
    assert.ok(page.section.listContainer.children[0].classes.has('typify-favicon-item'));
});

test('manage-favicons command still opens the modal only when enabled', context => {
    const opened = context.mock.method(FaviconsModal.prototype, 'open');
    const plugin = makePlugin();
    const commands = [];
    plugin.addCommand = command => commands.push(command);
    registerCommands(plugin);
    const command = commands.find(item => item.id === 'manage-favicons');
    assert.equal(command.checkCallback(true), true);
    assert.equal(opened.mock.callCount(), 0);
    assert.equal(command.checkCallback(false), true);
    assert.equal(opened.mock.callCount(), 1);
    plugin.settings.enableFavicons = false;
    assert.equal(command.checkCallback(false), false);
    assert.equal(opened.mock.callCount(), 1);
});
