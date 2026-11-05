import { ButtonComponent, Setting, SettingGroup, setIcon } from 'obsidian';
import type TypifyPlugin from '../main';
import { t } from '../lang/helpers';
import { renderInlineCode, TAG_GROUPS, type EntryTag } from './changelog-parser';
import { getLatestChangelog, getActiveNotices, NOTICE_TYPES, NOTICE_TAB_KEYS, type NoticeType } from './information-content';

export type InformationTab = 'news' | 'notices';
interface Filter<T extends string> { id: T; label: string; count: number; icon?: string }
let nextSectionId = 0;

/** Shared content for the native settings page and the existing notices command. */
export class InformationSection {
    private readonly id = ++nextSectionId;
    private activeTab: InformationTab;
    private newsFilter: 'ALL' | EntryTag = 'ALL';
    private noticeFilter: 'all' | NoticeType = 'all';
    private newsExpanded = false;
    private noticesExpanded = false;
    private tabs = new Map<InformationTab, ButtonComponent>();
    private panels = new Map<InformationTab, HTMLElement>();

    constructor(private plugin: TypifyPlugin, private containerEl: HTMLElement, initialTab: InformationTab = 'news') {
        this.activeTab = initialTab;
    }

    display(): void {
        this.containerEl.empty();
        this.containerEl.addClass('typify-information');
        this.tabs.clear();
        this.panels.clear();
        const heading = this.containerEl.createDiv({ cls: 'typify-information-header' });
        const nav = heading.createDiv({
            cls: 'typify-information-tabs',
            attr: { role: 'tablist', 'aria-label': t('information_title') }
        });
        const notices = getActiveNotices(this.plugin.settings);
        for (const tab of ['news', 'notices'] as const) {
            const tabId = `typify-information-${String(this.id)}-${tab}`;
            const button = new ButtonComponent(nav)
                .setButtonText(tab === 'news' ? t('information_tab_news') : t('information_tab_notices'))
                .onClick(() => { this.activate(tab); });
            button.buttonEl.addClass('typify-information-tab');
            button.buttonEl.setAttribute('role', 'tab');
            button.buttonEl.id = tabId;
            button.buttonEl.setAttribute('aria-controls', `${tabId}-panel`);
            if (tab === 'notices') {
                button.buttonEl.createSpan({ cls: 'typify-tag-count', text: String(notices.length) });
            }
            this.tabs.set(tab, button);
        }
        this.renderActions(heading.createDiv({ cls: 'typify-information-actions' }));
        for (const [tab, button] of this.tabs) {
            this.panels.set(tab, this.containerEl.createDiv({
                cls: `typify-information-panel ${tab === 'news' ? 'typify-changelog-modal' : ''}`,
                attr: { role: 'tabpanel', id: `${button.buttonEl.id}-panel`, 'aria-labelledby': button.buttonEl.id }
            }));
        }
        nav.addEventListener('keydown', event => {
            const order: InformationTab[] = ['news', 'notices'];
            const current = order.indexOf(this.activeTab);
            const next = event.key === 'ArrowRight' ? order[(current + 1) % order.length]
                : event.key === 'ArrowLeft' ? order[(current + order.length - 1) % order.length]
                : event.key === 'Home' ? order[0]
                : event.key === 'End' ? order[order.length - 1] : undefined;
            if (!next) return;
            event.preventDefault();
            this.activate(next);
            this.tabs.get(next)?.buttonEl.focus();
        });
        this.renderNews(this.panels.get('news')!);
        this.renderNotices(this.panels.get('notices')!, notices);
        this.activate(this.activeTab);
    }

    dispose(): void {
        this.tabs.clear();
        this.panels.clear();
        this.containerEl.empty();
        this.containerEl.removeClass('typify-information');
    }

    private activate(tab: InformationTab): void {
        this.activeTab = tab;
        this.tabs.forEach((button, key) => {
            button.buttonEl.setAttribute('aria-selected', String(key === tab));
            button.buttonEl.tabIndex = key === tab ? 0 : -1;
        });
        this.panels.forEach((panel, key) => { panel.hidden = key !== tab; });
    }

    private renderFilters<T extends string>(container: HTMLElement, filters: Filter<T>[], active: T, onSelect: (id: T) => void): void {
        const buttons = new Map<T, ButtonComponent>();
        for (const filter of filters) {
            const button = new ButtonComponent(container).setButtonText(filter.label);
            if (filter.icon) {
                const icon = button.buttonEl.createSpan({ cls: 'typify-sort-chip-icon' });
                setIcon(icon, filter.icon);
                button.buttonEl.prepend(icon);
            }
            button.buttonEl.addClass('typify-notice-tag', 'typify-sort-chip');
            button.buttonEl.setAttribute('aria-pressed', String(filter.id === active));
            button.buttonEl.classList.toggle('is-active', filter.id === active);
            button.buttonEl.createSpan({ cls: 'typify-tag-count', text: String(filter.count) });
            button.onClick(() => {
                buttons.forEach((peer, id) => {
                    peer.buttonEl.setAttribute('aria-pressed', String(id === filter.id));
                    peer.buttonEl.classList.toggle('is-active', id === filter.id);
                });
                onSelect(filter.id);
            });
            buttons.set(filter.id, button);
        }
    }

    private createListItem(container: HTMLElement, iconName: string, iconClass: string): Setting {
        const item = new Setting(container);
        item.settingEl.addClass('typify-information-item');
        item.controlEl.remove();
        const icon = item.settingEl.createDiv({
            cls: `typify-information-item-icon ${iconClass}`,
            attr: { 'aria-hidden': 'true' }
        });
        setIcon(icon, iconName);
        item.settingEl.prepend(icon);
        return item;
    }

    private createFilteredList(panel: HTMLElement, filterClass: string) {
        const list = new SettingGroup(panel).listEl;
        list.addClass('typify-information-list');
        const toolbar = new Setting(list).settingEl;
        toolbar.empty();
        toolbar.addClass('typify-information-filters');
        const filters = toolbar.createDiv({ cls: `typify-sort-chips ${filterClass}` });
        return {
            list,
            filters,
            clearRows: () => {
                Array.from(list.children).forEach(child => {
                    if (child !== toolbar) child.remove();
                });
            }
        };
    }

    private renderNews(panel: HTMLElement): void {
        const latest = getLatestChangelog();
        if (!latest) {
            panel.createEl('p', { cls: 'typify-modal-error', text: t('changelog_error') });
            return;
        }
        const { list, filters, clearRows } = this.createFilteredList(panel, 'typify-changelog-tabs');
        const more = new ButtonComponent(panel).onClick(() => { this.newsExpanded = !this.newsExpanded; renderList(); });
        more.buttonEl.addClass('typify-information-more');
        const renderList = () => {
            clearRows();
            const selected = TAG_GROUPS.find(group => group.tags[0] === this.newsFilter);
            const entries = selected ? latest.entries.filter(entry => selected.tags.includes(entry.tag)) : latest.entries;
            more.buttonEl.hidden = entries.length <= 5;
            more.setButtonText(this.newsExpanded ? t('information_show_less') : t('information_more_news').replace('{count}', String(entries.length - 5)));
            for (const entry of entries.slice(0, this.newsExpanded ? entries.length : 5)) {
                const group = TAG_GROUPS.find(group => group.tags.includes(entry.tag));
                const item = this.createListItem(list, group?.icon ?? 'info', group?.boxClass ?? '');
                item.settingEl.addClass('typify-information-news-item');
                renderInlineCode(item.nameEl, entry.text);
            }
        };
        this.renderFilters<'ALL' | EntryTag>(filters, [
            { id: 'ALL', label: t('changelog_tab_all'), count: latest.entries.length },
            ...TAG_GROUPS.filter(group => latest.entries.some(entry => group.tags.includes(entry.tag))).map(group => ({
                id: group.tags[0]!, label: t(group.labelKey), icon: group.icon,
                count: latest.entries.filter(entry => group.tags.includes(entry.tag)).length
            }))
        ], this.newsFilter, id => { this.newsFilter = id; this.newsExpanded = false; renderList(); });
        renderList();
    }

    private renderActions(container: HTMLElement): void {
        const github = new ButtonComponent(container).setIcon('github').setTooltip(t('btn_github')).onClick(() => {
            this.containerEl.win.open(`https://github.com/Leike-Dev/Obsidian-Typify/releases/tag/${this.plugin.manifest.version}`, '_blank');
        });
        github.buttonEl.addClass('clickable-icon');
        github.buttonEl.setAttribute('aria-label', t('btn_github'));
        const seen = this.plugin.settings.lastSeenVersion === this.plugin.manifest.version;
        const markRead = new ButtonComponent(container);
        markRead.buttonEl.addClass('clickable-icon');
        const updateReadState = (read: boolean) => {
            const label = read ? t('information_read') : t('information_mark_read');
            markRead.setIcon(read ? 'message-square' : 'message-square-dot').setTooltip(label).setDisabled(read);
            markRead.buttonEl.setAttribute('aria-label', label);
            markRead.buttonEl.setAttribute('aria-disabled', String(read));
        };
        markRead.onClick(() => {
            this.plugin.app.workspace.trigger('typify:version-seen', this.plugin.manifest.version);
            updateReadState(true);
        });
        updateReadState(seen);
    }

    private renderNotices(panel: HTMLElement, notices: ReturnType<typeof getActiveNotices>): void {
        const { list, filters, clearRows } = this.createFilteredList(panel, 'typify-notices-tags');
        const more = new ButtonComponent(panel).onClick(() => { this.noticesExpanded = !this.noticesExpanded; renderList(); });
        more.buttonEl.addClass('typify-information-more');
        const renderList = () => {
            clearRows();
            const selected = notices.filter(notice => this.noticeFilter === 'all' || notice.type === this.noticeFilter);
            more.buttonEl.hidden = selected.length <= 4;
            more.setButtonText(this.noticesExpanded ? t('information_show_less') : t('information_more_notices').replace('{count}', String(selected.length - 4)));
            if (!selected.length) list.createEl('p', { cls: 'typify-no-notices', text: t('notices_empty') });
            for (const notice of selected.slice(0, this.noticesExpanded ? selected.length : 4)) {
                const item = this.createListItem(list, notice.icon, `typify-notice-${notice.type}`);
                item.settingEl.addClass('typify-information-notice-item');
                item.setName(notice.title).setDesc(notice.desc);
            }
        };
        this.renderFilters<'all' | NoticeType>(filters, [
            { id: 'all', label: t('notices_tab_all'), count: notices.length },
            ...NOTICE_TYPES.filter(type => notices.some(notice => notice.type === type)).map(type => ({
                id: type, label: t(NOTICE_TAB_KEYS[type]), count: notices.filter(notice => notice.type === type).length
            }))
        ], this.noticeFilter, id => { this.noticeFilter = id; this.noticesExpanded = false; renderList(); });
        renderList();
    }
}
