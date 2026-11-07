import { ButtonComponent, ColorComponent, Notice, setIcon, type SettingDefinitionGroup } from 'obsidian';
import type TypifyPlugin from '../main';
import { t, type TranslationKey } from '../lang/helpers';
import { getActivePalette, MAX_PALETTE_COLORS } from '../utils/palette-settings';
import { HARMONY_GENERATORS, type HarmonyType } from './color-harmony';

export interface PaletteGeneratorState {
    baseColor: string;
    harmony: HarmonyType | null;
    colors: string[];
}

export function createPaletteGeneratorState(): PaletteGeneratorState {
    return { baseColor: '#5347EB', harmony: null, colors: [] };
}

/** Existing harmony generator, with additions routed to the active saved palette. */
export function createPaletteGenerator(
    plugin: TypifyPlugin,
    save: () => void,
    preview: PaletteGeneratorState
): SettingDefinitionGroup {
    let generate: ButtonComponent | undefined;
    let add: ButtonComponent | undefined;
    let previewBox: HTMLElement | undefined;
    return {
        type: 'group',
        heading: t('palette_harmony_heading'),
        cls: 'typify-palette-page',
        items: [
            {
                name: t('palette_harmony_heading'),
                searchable: false,
                render: setting => {
                    setting.settingEl.empty();
                    setting.settingEl.addClass('typify-card-setting', 'typify-palette-card-section');
                    const grid = setting.settingEl.createDiv({ cls: 'typify-card-grid' });
                    const choices: { key: HarmonyType; label: TranslationKey; icon: string }[] = [
                        { key: 'shades', label: 'palette_harmony_shades', icon: 'square-stack' },
                        { key: 'analogous', label: 'palette_harmony_analogous', icon: 'bubbles' },
                        { key: 'complementary', label: 'palette_harmony_complementary', icon: 'blend' },
                        { key: 'random', label: 'palette_harmony_random', icon: 'wand-sparkles' }
                    ];
                    const cards = new Map<HarmonyType, HTMLButtonElement>();
                    for (const choice of choices) {
                        const card = new ButtonComponent(grid).onClick(() => {
                            preview.harmony = choice.key;
                            for (const [key, element] of cards) {
                                element.classList.toggle('is-selected', key === preview.harmony);
                                element.setAttribute('aria-pressed', String(key === preview.harmony));
                            }
                            generate?.setDisabled(false);
                        }).buttonEl;
                        card.addClass('typify-fmt-card');
                        card.classList.toggle('is-selected', choice.key === preview.harmony);
                        card.setAttribute('aria-label', t(choice.label));
                        card.setAttribute('aria-pressed', String(choice.key === preview.harmony));
                        const thumb = card.createDiv({ cls: 'typify-fmt-thumb typify-harmony-icon' });
                        setIcon(thumb, choice.icon);
                        if (choice.key === 'analogous') thumb.querySelector('svg > path')?.remove();
                        card.createSpan({ cls: 'typify-fmt-label', text: t(choice.label) });
                        cards.set(choice.key, card);
                    }
                }
            },
            {
                name: t('palette_regenerate_aria'),
                searchable: false,
                render: setting => {
                    setting.settingEl.empty();
                    setting.settingEl.addClass('typify-card-setting');
                    const container = setting.settingEl.createDiv({ cls: 'typify-palette-preview-container' });
                    previewBox = container.createDiv({ cls: 'typify-palette-preview' });
                    renderPreview(previewBox, preview.colors);
                    const controls = container.createDiv({ cls: 'typify-palette-actions-row' });
                    const left = controls.createDiv({ cls: 'typify-palette-actions-left' });
                    const right = controls.createDiv({ cls: 'typify-palette-actions-right' });
                    const colorContainer = left.createDiv({ cls: 'typify-palette-color-picker' });
                    new ColorComponent(colorContainer)
                        .setValue(preview.baseColor).onChange(value => { preview.baseColor = value; });
                    colorContainer.querySelector('input')?.setAttribute('aria-label', t('base_color_title'));
                    generate = new ButtonComponent(left).setIcon('refresh-cw').setTooltip(t('palette_regenerate_aria'))
                        .setDisabled(preview.harmony === null).onClick(() => {
                            if (!preview.harmony || !previewBox) return;
                            preview.colors = HARMONY_GENERATORS[preview.harmony](5, preview.baseColor);
                            renderPreview(previewBox, preview.colors);
                            add?.setDisabled(!getActivePalette(plugin.settings));
                        });
                    generate.buttonEl.addClass('clickable-icon', 'typify-palette-generate-btn');
                    generate.buttonEl.setAttribute('aria-label', t('palette_regenerate_aria'));
                    add = new ButtonComponent(right).setIcon('plus').setTooltip(t('palette_add_to_palette_aria'))
                        .setDisabled(preview.colors.length === 0 || !getActivePalette(plugin.settings)).onClick(() => {
                            const palette = getActivePalette(plugin.settings);
                            if (!palette || preview.colors.length === 0) return;
                            const remaining = MAX_PALETTE_COLORS - palette.colors.length;
                            if (remaining <= 0) {
                                new Notice(t('palette_max_reached').replace('{max}', String(MAX_PALETTE_COLORS)));
                                return;
                            }
                            palette.colors.push(...preview.colors.slice(0, remaining));
                            preview.colors = [];
                            save();
                        });
                    add.buttonEl.addClass('clickable-icon', 'typify-palette-add-all-btn');
                    add.buttonEl.setAttribute('aria-label', t('palette_add_to_palette_aria'));
                }
            }
        ]
    };
}

function renderPreview(container: HTMLElement, colors: string[]): void {
    container.empty();
    if (colors.length === 0) {
        for (let index = 0; index < 5; index++) {
            container.createDiv({ cls: 'typify-palette-preview-seg' }).style.backgroundColor =
                `color-mix(in srgb, var(--text-normal) ${String(15 + index * 15)}%, transparent)`;
        }
        return;
    }
    for (const color of colors) container.createDiv({ cls: 'typify-palette-preview-seg' }).style.backgroundColor = color;
}
