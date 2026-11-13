import { setIcon } from 'obsidian';
import { t, type TranslationKey } from '../../lang/helpers';

export type SortMode = 'recent' | 'az' | 'za';

const FILTERS = {
    shape: {
        label: 'shape_title',
        options: [
            ['shape:pill', 'shape_pill'],
            ['shape:rectangle', 'shape_rectangle'],
            ['shape:flat', 'shape_flat'],
        ],
    },
    icon: {
        label: 'sort_icon',
        options: [
            ['icon:has', 'sort_hasicon'],
            ['icon:no', 'sort_noicon'],
            ['icon:lucide', 'sort_icon_lucide'],
            ['icon:emoji', 'sort_icon_emoji'],
            ['icon:custom', 'sort_icon_custom'],
            ['icon:img', 'sort_icon_img'],
        ],
    },
    colormode: {
        label: 'sort_colormode',
        options: [
            ['colormode:solid', 'color_mode_solid'],
            ['colormode:subtle', 'color_mode_subtle'],
            ['colormode:simple', 'color_mode_simple'],
        ],
    },
    hasurl: {
        label: 'sort_link',
        options: [
            ['hasurl:yes', 'sort_hasurl'],
            ['hasurl:no', 'sort_nourl'],
        ],
    },
} satisfies Record<string, { label: TranslationKey; options: [string, TranslationKey][] }>;

type FilterCategory = keyof typeof FILTERS;
type Section = 'order' | 'filters';

/** Displays one set of list controls at a time and retains all selections. */
export class StyleManagerFilters {
    sortMode: SortMode = 'recent';
    activeFilters: Record<string, string> = {};

    private section: Section | null = null;
    private alphabeticalOpen = false;
    private category: FilterCategory | null = null;

    constructor(
        private containerEl: HTMLElement,
        private callbacks: { onChange: () => void }
    ) {}

    render(focusKey?: string): void {
        this.containerEl.empty();
        const orderLabel = t('manage_styles_sort_label');
        const filtersLabel = t('manage_styles_filter_label');
        const count = Object.keys(this.activeFilters).length;

        if (this.section !== 'filters') {
            this.addChip(this.containerEl, 'order', orderLabel, () => {
                this.toggleSection('order');
            }, {
                expanded: this.section === 'order',
                active: this.section === 'order' || this.sortMode !== 'recent',
            });
        }
        if (this.section === 'order') this.renderOrder();

        if (this.section !== 'order') {
            const label = count ? `${filtersLabel} (${count})` : filtersLabel;
            this.addChip(this.containerEl, 'filters', label, () => {
                this.toggleSection('filters');
            }, {
                expanded: this.section === 'filters',
                active: this.section === 'filters' || count > 0,
            });
        }
        if (this.section === 'filters') {
            if (this.category) {
                this.renderFilterOptions(this.category);
            } else {
                this.renderCategories();
            }
        }

        if (focusKey) {
            this.containerEl.querySelector<HTMLButtonElement>(`[data-typify-control="${focusKey}"]`)?.focus();
        }
    }

    private toggleSection(section: Section): void {
        this.section = this.section === section ? null : section;
        this.alphabeticalOpen = false;
        this.category = null;
        this.render(section);
    }

    private renderOrder(): void {
        this.addSortOption('recent', t('sort_recent'));
        const alphabetical = this.alphabeticalOpen || this.sortMode === 'recent' ? t('sort_alpha')
            : this.sortMode === 'az' ? 'A → Z' : 'Z → A';
        this.addChip(this.containerEl, 'alphabetical', alphabetical, () => {
            this.alphabeticalOpen = !this.alphabeticalOpen;
            this.render('alphabetical');
        }, { expanded: this.alphabeticalOpen, active: this.sortMode !== 'recent' });

        if (this.alphabeticalOpen) {
            this.addSortOption('az', 'A → Z');
            this.addSortOption('za', 'Z → A');
        }
    }

    private addSortOption(mode: SortMode, label: string): void {
        this.addChip(this.containerEl, mode, label, () => {
            this.sortMode = mode;
            this.alphabeticalOpen = false;
            this.render(mode === 'recent' ? 'recent' : 'alphabetical');
            this.callbacks.onChange();
        }, { pressed: this.sortMode === mode });
    }

    private renderCategories(): void {
        for (const category of Object.keys(FILTERS) as FilterCategory[]) {
            const { label, options } = FILTERS[category];
            const active = options.find(([id]) => id === this.activeFilters[category]);
            const pair = this.containerEl.createDiv({ cls: 'typify-manager-filter-option' });
            const chipLabel = t(active?.[1] ?? label);
            this.addChip(pair, category, chipLabel, () => {
                this.category = category;
                this.render(category);
            }, { expanded: false, active: !!active });

            if (active) {
                const clearLabel = t('manage_styles_clear_filter').replace('{filter}', chipLabel);
                this.addChip(pair, `clear-${category}`, '', () => {
                    delete this.activeFilters[category];
                    this.render(category);
                    this.callbacks.onChange();
                }, { icon: 'x', ariaLabel: clearLabel });
            }
        }
    }

    private renderFilterOptions(category: FilterCategory): void {
        const { label, options } = FILTERS[category];
        this.addChip(this.containerEl, category, t(label), () => {
            this.category = null;
            this.render(category);
        }, { expanded: true });

        for (const [id, optionLabel] of options) {
            const selected = this.activeFilters[category] === id;
            this.addChip(this.containerEl, id, t(optionLabel), () => {
                if (selected) {
                    delete this.activeFilters[category];
                } else {
                    this.activeFilters[category] = id;
                }
                this.category = null;
                this.render(category);
                this.callbacks.onChange();
            }, { pressed: selected });
        }
    }

    private addChip(
        parent: HTMLElement,
        key: string,
        label: string,
        onClick: () => void,
        state: { active?: boolean; expanded?: boolean; pressed?: boolean; icon?: string; ariaLabel?: string }
    ): void {
        const chip = parent.createEl('button', {
            cls: 'typify-sort-chip',
            attr: { type: 'button', 'data-typify-control': key },
        });
        const icon = state.icon ?? (state.expanded === undefined ? undefined
            : state.expanded ? 'chevron-left' : 'corner-down-right');
        if (!state.expanded && label) chip.appendText(label);
        this.addIcon(chip, icon);
        if (state.expanded !== undefined) chip.setAttribute('aria-expanded', String(state.expanded));
        if (state.pressed !== undefined) chip.setAttribute('aria-pressed', String(state.pressed));
        const ariaLabel = state.expanded
            ? t('manage_styles_back').replace('{section}', label)
            : state.ariaLabel;
        if (ariaLabel) chip.setAttribute('aria-label', ariaLabel);
        chip.toggleClass('is-active', !!(state.active || state.pressed));
        chip.addEventListener('click', onClick);
    }

    private addIcon(chip: HTMLElement, icon?: string): void {
        if (icon) setIcon(chip.createSpan({ attr: { 'aria-hidden': 'true' } }), icon);
    }
}
