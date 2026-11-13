// ============================================================================
// STYLE MANAGER VIEW — Shared manager UI for modal and settings sub-page
// ============================================================================

import { App, Notice, SettingGroup } from 'obsidian';
import type TypifyPlugin from '../../main';
import type { StatusStyle } from '../../types';
import { t } from '../../lang/helpers';

import { StyleManagerToolbar } from './StyleManagerToolbar';
import { StyleManagerFilters } from './StyleManagerFilters';
import { StyleManagerList } from './StyleManagerList';
import { StyleManagerBatchActions } from './StyleManagerBatchActions';
import { showDeleteConfirmation } from './StyleDeleteConfirmation';

export interface StyleManagerViewCallbacks {
    onEdit: (style: StatusStyle, realIndex: number) => void;
    onDuplicate: (style: StatusStyle) => void;
}

/**
 * Renders and coordinates the style manager independently from its host.
 *
 * The same view can live in a Modal (commands and external entry points) or in
 * a SettingPage (the navigable entry in the Typify settings tab).
 */
export class StyleManagerView {
    private toolbar!: StyleManagerToolbar;
    private filters!: StyleManagerFilters;
    private list!: StyleManagerList;
    private batchActions!: StyleManagerBatchActions;
    private dismissDelete?: () => void;

    constructor(
        private containerEl: HTMLElement,
        private app: App,
        private plugin: TypifyPlugin,
        private callbacks: StyleManagerViewCallbacks,
        private initialScope = '__show_all__'
    ) {}

    get selectedScope(): string {
        return this.toolbar.selectedScope;
    }

    display(): void {
        this.containerEl.empty();

        const group = new SettingGroup(this.containerEl).addClass('mod-list', 'typify-style-list');
        group.addSearch(search => {
            this.toolbar = new StyleManagerToolbar(search, this.plugin, this.initialScope, {
                onChange: () => { this.refreshList(); },
            });
        });

        const controlsEl = this.toolbar.headerEl.createDiv({ cls: 'typify-manager-list-controls' });
        const chipsContainerEl = controlsEl.createDiv({ cls: 'typify-sort-chips typify-manager-filter-chips' });
        this.filters = new StyleManagerFilters(
            chipsContainerEl,
            { onChange: () => { this.refreshList(); } }
        );
        const countEl = controlsEl.createDiv({ cls: 'typify-manager-count', attr: { role: 'status' } });
        this.list = new StyleManagerList(
            group.listEl,
            countEl,
            this.plugin,
            {
                onEdit: (style, realIndex) => { this.callbacks.onEdit(style, realIndex); },
                onDuplicate: (style) => { this.callbacks.onDuplicate(style); },
                onDelete: (itemEl, style, trigger) => { this.confirmDelete(itemEl, style, trigger); },
            }
        );

        this.filters.render();

        const batchHintEl = this.containerEl.createDiv({ cls: 'typify-manager-batch-hint' });
        this.batchActions = new StyleManagerBatchActions(
            batchHintEl,
            this.app,
            this.plugin,
            { onBatchCreated: () => { this.refresh(); } }
        );

        this.refreshList();
    }

    /**
     * Refreshes dynamic options and the list while preserving search, filters,
     * sorting, and the selected scope.
     */
    refresh(): void {
        this.toolbar.populateScopeOptions();
        this.refreshList();
    }

    private confirmDelete(itemEl: HTMLElement, style: StatusStyle, trigger: HTMLElement): void {
        this.dismissDelete?.();
        this.dismissDelete = showDeleteConfirmation(itemEl, style.name, trigger, () => {
            void this.deleteStyle(style);
        });
    }

    private async deleteStyle(style: StatusStyle): Promise<void> {
        this.toolbar.focusSearch();
        this.dismissDelete?.();
        this.dismissDelete = undefined;
        this.list.setDeletionPending(true);
        let deleted: boolean;
        try {
            deleted = await this.plugin.deleteStyle(style);
        } catch {
            new Notice(t('style_delete_error'));
            return;
        } finally {
            this.list.setDeletionPending(false);
        }
        if (this.toolbar.headerEl.isConnected) this.refresh();
        if (deleted) new Notice(t('style_deleted').replace('{name}', () => style.name));
    }

    private refreshList(): void {
        this.dismissDelete?.();
        this.dismissDelete = undefined;
        this.list.render(
            this.toolbar.getSearchFilter(),
            this.toolbar.selectedScope,
            this.filters.sortMode,
            this.filters.activeFilters
        );
        this.batchActions.renderHint(this.toolbar.selectedScope);
    }
}
