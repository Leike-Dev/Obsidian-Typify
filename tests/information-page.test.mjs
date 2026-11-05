import assert from 'node:assert/strict';
import { test } from 'node:test';
import { InformationPage } from '../src/ui/InformationPage';
import { NoticesModal } from '../src/ui/NoticesModal';
import { getActiveNotices } from '../src/ui/information-content';
import { DEFAULT_SETTINGS } from '../src/types';

function element(tag = 'div') {
    const el = {
        tag, children: [], attrs: {}, classes: new Set(), listeners: {}, hidden: false,
        empty() { this.children = []; },
        addClass(...names) { names.forEach(name => this.classes.add(name)); },
        removeClass(...names) { names.forEach(name => this.classes.delete(name)); },
        setAttribute(name, value) { this.attrs[name] = value; },
        addEventListener(name, handler) { this.listeners[name] = handler; },
        focus() { this.focused = true; },
        setText(value) { this.text = value; this.children = []; },
        appendChild(child) { this.children.push(child); return child; },
        prepend(child) { this.children = [child, ...this.children.filter(item => item !== child)]; },
        remove() { this.parent.children = this.parent.children.filter(child => child !== this); },
        createEl(name, options = {}) {
            const child = element(name);
            child.parent = this;
            child.text = options.text;
            child.addClass(...(options.cls ?? '').split(' ').filter(Boolean));
            Object.assign(child.attrs, options.attr);
            this.children.push(child);
            return child;
        },
        createDiv(options) { return this.createEl('div', options); },
        createSpan(options) { return this.createEl('span', options); },
        doc: { createTextNode: text => ({ text }) },
    };
    el.classList = { toggle(name, on) { on ? el.classes.add(name) : el.classes.delete(name); } };
    return el;
}
function find(root, predicate) {
    return [root, ...root.children.flatMap(child => child.children ? find(child, predicate) : [])].filter(predicate);
}
const byClass = (root, name) => find(root, el => el.classes.has(name));
const byText = (root, text) => find(root, el => el.tag === 'button' && el.text === text)[0];
const byLabel = (root, label) => find(root, el => el.attrs['aria-label'] === label)[0];
function setup() {
    const events = [];
    const plugin = {
        settings: { ...DEFAULT_SETTINGS, enableFavicons: true, enableCustomIcons: true },
        manifest: { version: '1.6.0' },
        app: { workspace: { trigger(name, version) { events.push([name, version]); plugin.settings.lastSeenVersion = version; } } },
    };
    const page = new InformationPage(plugin);
    page.containerEl = element();
    page.display();
    return { page, plugin, root: page.containerEl, events };
}

test('information page has two native-button tabs and no version or date heading', () => {
    const { page, root } = setup();
    assert.equal(page.title, 'News and notices');
    const tabs = find(root, el => el.attrs.role === 'tab');
    assert.equal(tabs.length, 2);
    assert.ok(tabs.every(tab => tab.tag === 'button' && tab.component));
    assert.deepEqual(tabs.map(tab => tab.text), ['News', 'Notices']);
    assert.equal(byClass(root, 'typify-information-selector').length, 0);
    const heading = byClass(root, 'typify-information-header')[0];
    assert.equal(find(heading, el => el.attrs.role === 'tab').length, 2);
    assert.equal(byLabel(heading, 'View on GitHub').component.icon, 'github');
    assert.equal(byLabel(heading, 'Mark news as read').component.icon, 'message-square-dot');
    assert.equal(tabs[0].attrs['aria-selected'], 'true');
    assert.equal(tabs[1].attrs['aria-selected'], 'false');
    assert.equal(byClass(root, 'typify-information-news-item').length, 5);
    byText(root, 'Show 30 more changes').component.callback();
    assert.equal(byClass(root, 'typify-information-news-item').length, 35);
    assert.equal(find(root, el => /1\.6\.0|August|2026/.test(el.text ?? '')).length, 0);
});

test('filters survive switching tabs and page redraws; keyboard selects and focuses tabs', () => {
    const { page, root } = setup();
    byText(root, 'Fixes').component.callback();
    assert.equal(byClass(root, 'typify-information-news-item').length, 5);
    byText(root, 'Show 7 more changes').component.callback();
    assert.equal(byClass(root, 'typify-information-news-item').length, 12);
    const tabs = find(root, el => el.attrs.role === 'tab');
    tabs[1].component.callback();
    assert.ok(byLabel(byClass(root, 'typify-information-header')[0], 'Mark news as read'));
    byText(root, 'Warning').component.callback();
    assert.equal(byClass(root, 'typify-information-notice-item').length, 1);
    tabs[0].component.callback();
    assert.equal(byClass(root, 'typify-information-news-item').length, 12);
    page.display();
    assert.equal(byClass(root, 'typify-information-news-item').length, 12);
    const nav = byClass(root, 'typify-information-tabs')[0];
    let prevented = false;
    nav.listeners.keydown({ key: 'ArrowRight', preventDefault() { prevented = true; } });
    const currentTabs = find(root, el => el.attrs.role === 'tab');
    assert.equal(prevented, true);
    assert.equal(currentTabs[1].attrs['aria-selected'], 'true');
    assert.equal(currentTabs[1].focused, true);
    assert.equal(byClass(root, 'typify-information-notice-item').length, 1);
    page.hide();
    assert.equal(root.children.length, 0);
    assert.equal(page.section, null);
    page.display();
    assert.equal(byClass(root, 'typify-information-news-item').length, 5);
});

test('marking news read persists through the existing event without closing the page', () => {
    const { page, root, events } = setup();
    byLabel(root, 'Mark news as read').component.callback();
    assert.deepEqual(events, [['typify:version-seen', '1.6.0']]);
    assert.equal(byClass(root, 'typify-changelog-badge-new').length, 0);
    assert.equal(byLabel(root, 'News read').component.disabled, true);
    assert.equal(byLabel(root, 'News read').component.icon, 'message-square');
    assert.ok(root.children.length);
    page.hide();
    page.display();
    assert.equal(byClass(root, 'typify-changelog-badge-new').length, 0);
    assert.equal(byLabel(root, 'News read').component.disabled, true);
});

test('notices command modal shares both tabs and starts with notices selected', () => {
    const { plugin } = setup();
    const modal = new NoticesModal(plugin.app, plugin);
    modal.contentEl = element();
    modal.onOpen();
    const tabs = find(modal.contentEl, el => el.attrs.role === 'tab');
    assert.equal(tabs[1].attrs['aria-selected'], 'true');
    assert.equal(byClass(modal.contentEl, 'typify-information-notice-item').length, 4);
    byText(modal.contentEl, 'Show 6 more notices').component.callback();
    assert.equal(byClass(modal.contentEl, 'typify-information-notice-item').length, 10);
    modal.onClose();
    assert.equal(modal.section, null);
    assert.equal(modal.contentEl.children.length, 0);
});

test('notice availability follows enabled features while retaining all existing usage tips', () => {
    const settings = { ...DEFAULT_SETTINGS };
    assert.equal(getActiveNotices(settings).length, 6);
    settings.enableFavicons = true;
    assert.equal(getActiveNotices(settings).length, 9);
    settings.enableCustomIcons = true;
    assert.equal(getActiveNotices(settings).length, 10);
    assert.equal(getActiveNotices(settings).filter(notice => notice.type === 'warning').length, 1);
});
