import { ButtonComponent, Notice, type ExtraButtonComponent, type Setting, type SettingDefinitionGroup, type SettingDefinitionPage } from 'obsidian';
import type TypifyPlugin from '../main';
import { t } from '../lang/helpers';
import { getActivePalette, MAX_PALETTE_COLORS } from '../utils/palette-settings';
import { createPaletteGenerator, createPaletteGeneratorState, type PaletteGeneratorState } from './PaletteSection';
import { PaletteNameModal } from './PaletteNameModal';
import { SwatchStrip } from './swatch-strip';

export function createPalettePage(
    plugin: TypifyPlugin,
    refresh: () => void,
    preview: PaletteGeneratorState = createPaletteGeneratorState()
): SettingDefinitionPage {
    const samplesById = new Map<string, HTMLElement>();
    const persist = () => {
        void plugin.saveSettings({}).catch(() => { new Notice(t('palette_save_error')); });
    };
    const save = () => { persist(); refresh(); };
    const nameAvailable = (name: string, id?: string) => {
        const duplicate = plugin.settings.colorPalettes.some(palette => palette.id !== id && palette.name.toLowerCase() === name.toLowerCase());
        if (duplicate) new Notice(t('palette_name_exists'));
        return !duplicate;
    };

    const yourColors = (): SettingDefinitionGroup => {
        const palette = getActivePalette(plugin.settings);
        let counter: HTMLElement | undefined;
        let clear: ButtonComponent | undefined;
        return {
            type: 'group',
            heading: t('palette_your_colors'),
            cls: 'typify-palette-page',
            items: palette ? [
                {
                    name: palette.name,
                    desc: colorCount(palette.colors.length),
                    searchable: false,
                    render: setting => {
                        counter = setting.descEl;
                        const rename = new ButtonComponent(setting.controlEl).setIcon('pencil').setTooltip(t('palette_rename'))
                            .onClick(() => {
                                new PaletteNameModal(plugin.app, t('palette_rename'), palette.name, name => {
                                    if (!nameAvailable(name, palette.id)) return false;
                                    palette.name = name;
                                    save();
                                    return true;
                                }).open();
                            });
                        rename.buttonEl.addClass('clickable-icon');
                        rename.buttonEl.setAttribute('aria-label', t('palette_rename'));
                        clear = new ButtonComponent(setting.controlEl).setIcon('trash-2').setTooltip(t('palette_clear_tooltip'))
                            .setDisabled(palette.colors.length === 0).onClick(() => {
                                palette.colors = [];
                                save();
                            });
                        clear.buttonEl.addClass('clickable-icon', 'typify-palette-clear-btn');
                        clear.buttonEl.setAttribute('aria-label', t('palette_clear_tooltip'));
                    }
                },
                {
                    name: t('palette_your_colors'),
                    searchable: false,
                    render: setting => {
                        setting.settingEl.empty();
                        setting.settingEl.addClass('typify-card-setting');
                        new SwatchStrip(setting.settingEl.createDiv(), {
                            colors: palette.colors,
                            maxColors: MAX_PALETTE_COLORS,
                            onChange: colors => {
                                palette.colors = [...colors];
                                counter?.setText(colorCount(colors.length));
                                clear?.setDisabled(colors.length === 0);
                                const samples = samplesById.get(palette.id);
                                if (samples) renderColorSamples(samples, colors);
                                persist();
                            }
                        });
                    }
                }
            ] : [{ name: t('palette_no_active'), searchable: false }]
        };
    };

    return {
        type: 'page',
        name: t('palette_title'),
        get items() {
            return [
                createPaletteGenerator(plugin, save, preview),
                yourColors(),
                {
                    type: 'list' as const,
                    heading: t('palette_saved_heading'),
                    cls: 'typify-saved-palettes',
                    emptyState: t('palette_empty'),
                    extraButtons: [(button: ExtraButtonComponent) => {
                        button.setIcon('palette').setTooltip(t('palette_create'));
                        button.extraSettingsEl.setAttribute('aria-label', t('palette_create'));
                        button.onClick(() => {
                            new PaletteNameModal(plugin.app, t('palette_create'), '', name => {
                                if (!nameAvailable(name)) return false;
                                const palette = { id: crypto.randomUUID(), name, colors: [...preview.colors] };
                                preview.colors = [];
                                plugin.settings.colorPalettes.push(palette);
                                plugin.settings.activePaletteId = palette.id;
                                save();
                                return true;
                            }).open();
                        });
                    }],
                    items: plugin.settings.colorPalettes.map(palette => ({
                        name: palette.name,
                        searchable: false,
                        render: (setting: Setting) => {
                            setting.nameEl.empty();
                            setting.nameEl.createSpan({ cls: 'typify-palette-row-name', text: palette.name, attr: { title: palette.name } });
                            const samples = setting.nameEl.createSpan({ cls: 'typify-palette-row-colors', attr: { 'aria-hidden': 'true' } });
                            renderColorSamples(samples, palette.colors);
                            samplesById.set(palette.id, samples);
                            const active = palette.id === plugin.settings.activePaletteId;
                            const label = t(active ? 'palette_selected' : 'palette_select').replace('{name}', palette.name);
                            const select = new ButtonComponent(setting.controlEl).setIcon(active ? 'circle-check' : 'circle')
                                .setTooltip(label).onClick(() => {
                                    plugin.settings.activePaletteId = palette.id;
                                    save();
                                });
                            select.buttonEl.addClass('clickable-icon', 'typify-palette-select');
                            select.buttonEl.setAttribute('aria-label', label);
                            select.buttonEl.setAttribute('aria-pressed', String(active));
                        }
                    })),
                    onDelete: (index: number) => {
                        const [removed] = plugin.settings.colorPalettes.splice(index, 1);
                        if (!removed) return;
                        if (removed.id === plugin.settings.activePaletteId) {
                            plugin.settings.activePaletteId = plugin.settings.colorPalettes[0]?.id ?? null;
                        }
                        save();
                    }
                }
            ];
        }
    };
}

function colorCount(count: number): string {
    return t('palette_saved_count').replace('{count}', String(count)).replace('{max}', String(MAX_PALETTE_COLORS));
}

function renderColorSamples(container: HTMLElement, colors: string[]): void {
    container.empty();
    for (const color of colors) container.createSpan().style.backgroundColor = color;
}
