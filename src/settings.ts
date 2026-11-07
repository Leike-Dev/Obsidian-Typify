import { PluginSettingTab, App, Setting, Notice, SettingDefinitionItem } from 'obsidian';
import { StyleEditorPage } from './ui/StyleEditorPage';
import { StyleManagerPage } from './ui/StyleManagerPage';
import { ExportSettingsModal } from './ui/ExportSettingsModal';
import { ImportSettingsModal } from './ui/ImportSettingsModal';
import { createPalettePage } from './ui/PalettePage';
import { createPaletteGeneratorState } from './ui/PaletteSection';
import { FaviconsPage } from './ui/FaviconsPage';
import { InformationPage } from './ui/InformationPage';
import { createTargetPropertiesPage } from './ui/TargetPropertiesPage';
import { renderTargetPropertiesControl } from './ui/TargetPropertiesControl';
import type TypifyPlugin from './main';
import { t } from './lang/helpers';

// ============================================================================
// SETTINGS TAB
// ============================================================================

/**
 * Settings Tab for the Typify plugin.
 * Uses the declarative settings API (Obsidian 1.13+) for search indexing
 * and rendering. Complex UI sections use SettingDefinitionRender for
 * imperative control within the declarative framework.
 */
export class CustomStatusIconsSettingTab extends PluginSettingTab {
    plugin: TypifyPlugin;
    private paletteGeneratorState = createPaletteGeneratorState();

    constructor(app: App, plugin: TypifyPlugin) {
        super(app, plugin);
        this.plugin = plugin;
        this.icon = 'sparkles';
        this.plugin.registerEvent(this.app.workspace.on('typify:version-seen', () => {
            this.containerEl.querySelectorAll('.typify-information-entry-badge').forEach(badge => { badge.remove(); });
        }));
    }

    update(): void {
        super.update();
    }

    hide(): void {
        super.hide();
        Object.assign(this.paletteGeneratorState, createPaletteGeneratorState());
    }

    getSettingDefinitions(): SettingDefinitionItem[] {
        const defs: SettingDefinitionItem[] = [];

        // ================================================================
        // CHANGELOG & NOTICES (top-level, no heading)
        // ================================================================
        defs.push({
            type: 'page',
            name: t('information_title'),
            desc: t('information_desc'),
            page: () => new InformationPage(this.plugin)
        });

        // ================================================================
        // TARGET PROPERTY (top-level)
        // ================================================================
        defs.push({
            name: t('target_property_title'),
            desc: t('target_property_desc'),
            render: (setting: Setting) => {
                const informationEntry = Array.from(this.containerEl.querySelectorAll<HTMLElement>('.setting-item.mod-navigable'))
                    .find(entry => entry.querySelector('.setting-item-name')?.textContent === t('information_title'));
                const informationControls = informationEntry?.querySelector<HTMLElement>('.setting-item-control');
                if (this.plugin.settings.lastSeenVersion !== this.plugin.manifest.version
                    && informationControls && !informationControls.querySelector('.typify-information-entry-badge')) {
                    const badge = informationControls.createSpan({
                        cls: 'typify-changelog-badge-new typify-information-entry-badge', text: t('changelog_badge_new')
                    });
                    informationControls.prepend(badge);
                }
                return renderTargetPropertiesControl(setting, this.plugin, () => {
                    this.containerEl.querySelector<HTMLElement>('.typify-target-properties-navigation .setting-item.mod-navigable')?.click();
                });
            }
        });

        // ================================================================
        // SECTION: STYLES
        // ================================================================
        defs.push({
            type: 'group' as const,
            heading: t('section_styles_title'),
            items: [
                // Add Status
                {
                    type: 'page' as const,
                    name: t('add_status_title'),
                    desc: t('add_status_desc'),
                    page: () => new StyleEditorPage(this.app, this.plugin)
                },
                // Manage Styles
                {
                    type: 'page' as const,
                    name: t('manage_styles_title'),
                    desc: t('manage_styles_desc'),
                    page: () => new StyleManagerPage(this.app, this.plugin)
                },
                // Other styles
                {
                    type: 'page' as const,
                    name: t('ui_components_title'),
                    desc: t('ui_components_desc'),
                    items: [
                        // Hide Remove Button — dropdown
                        {
                            name: t('hide_remove_button_title'),
                            desc: t('hide_remove_button_desc'),
                            render: (setting: Setting) => {
                                setting.addDropdown(dropdown => dropdown
                                    .addOption('none', t('hide_remove_button_none'))
                                    .addOption('properties', t('hide_remove_button_properties'))
                                    .addOption('bases', t('hide_remove_button_bases'))
                                    .addOption('both', t('hide_remove_button_both'))
                                    .setValue(this.plugin.settings.hideRemoveButton)
                                    .onChange(async (value) => {
                                        this.plugin.settings.hideRemoveButton = value as 'none' | 'properties' | 'bases' | 'both';
                                        await this.plugin.saveSettings({ updateBodyClasses: true });
                                    }));
                            }
                        },

                        // Hide Remove Button Hover — needs side-effect for body class
                        {
                            name: t('hide_remove_button_hover_title'),
                            desc: t('hide_remove_button_hover_desc'),
                            render: (setting: Setting) => {
                                setting.addToggle(toggle => toggle
                                    .setValue(this.plugin.settings.hideRemoveButtonHover)
                                    .onChange(async (value) => {
                                        this.plugin.settings.hideRemoveButtonHover = value;
                                        await this.plugin.saveSettings({ updateBodyClasses: true });
                                    }));
                            }
                        },

                        // Custom Icons — needs side-effects on toggle
                        {
                            name: t('custom_icons_toggle_title'),
                            desc: t('custom_icons_toggle_desc'),
                            render: (setting: Setting) => {
                                setting.addToggle(toggle => toggle
                                    .setValue(this.plugin.settings.enableCustomIcons)
                                    .onChange(async (value) => {
                                        this.plugin.settings.enableCustomIcons = value;
                                        if (value) {
                                            try {
                                                const result = await this.plugin.customIconsManager.initialize();
                                                if (result.loaded > 0) {
                                                    new Notice(t('custom_icons_loaded').replace('{count}', String(result.loaded)));
                                                } else {
                                                    new Notice(t('custom_icons_empty'));
                                                }
                                            } catch (e) {
                                                new Notice(t('custom_icons_error'));
                                                console.error('[Typify] Custom icons error:', e);
                                            }
                                        } else {
                                            this.plugin.customIconsManager.clear();
                                        }
                                        await this.plugin.saveSettings({ rebuildStyles: true });
                                        this.update();
                                    }));
                            }
                        },

                        // Link Styles — simple toggle
                        {
                            name: t('link_styles_toggle_title'),
                            desc: t('link_styles_toggle_desc'),
                            render: (setting: Setting) => {
                                setting.addToggle(toggle => toggle
                                    .setValue(this.plugin.settings.enableLinkStyles)
                                    .onChange(async (value) => {
                                        this.plugin.settings.enableLinkStyles = value;
                                        await this.plugin.saveSettings({ reprocessPills: true });
                                    }));
                            }
                        },

                        // Custom Palette Toggle — needs side-effect + experimental badge
                        {
                            name: t('custom_palette_toggle_title'),
                            desc: t('custom_palette_toggle_desc'),
                            render: (setting: Setting) => {
                                setting.addToggle(toggle => toggle
                                    .setValue(this.plugin.settings.enableCustomPalette)
                                    .onChange(async (value) => {
                                        this.plugin.settings.enableCustomPalette = value;
                                        await this.plugin.saveSettings({});
                                        this.update();
                                    }));

                                const nameEl = setting.nameEl;
                                nameEl.setText(t('custom_palette_toggle_title') + ' ');
                                nameEl.createSpan({ text: t('experimental_tag'), cls: 'typify-experimental-tag' });
                            }
                        },

                        // Favicons Toggle — needs side-effect + experimental badge
                        {
                            name: t('favicon_manager_title'),
                            desc: t('favicon_manager_toggle_desc'),
                            render: (setting: Setting) => {
                                setting.addToggle(toggle => toggle
                                    .setValue(this.plugin.settings.enableFavicons)
                                    .onChange(async (value) => {
                                        this.plugin.settings.enableFavicons = value;
                                        if (value) {
                                            await this.plugin.faviconManager.initialize();
                                        } else {
                                            this.plugin.faviconManager.cleanupActiveUrls();
                                        }
                                        await this.plugin.saveSettings({ rebuildStyles: true });
                                        this.update();
                                    }));

                                const favNameEl = setting.nameEl;
                                favNameEl.setText(t('favicon_manager_title') + ' ');
                                favNameEl.createSpan({ text: t('experimental_tag'), cls: 'typify-experimental-tag' });
                            }
                        }
                    ]
                }
            ]
        });

        // ================================================================
        // SECTION: EXPERIMENTAL (conditional on palette or favicons)
        // ================================================================
        defs.push({
            type: 'group' as const,
            heading: t('section_experimental_title'),
            cls: 'typify-experimental-heading',
            visible: () => this.plugin.settings.enableCustomPalette || this.plugin.settings.enableFavicons,
            items: [
                // Palette Manager
                {
                    ...createPalettePage(this.plugin, () => { this.update(); }, this.paletteGeneratorState),
                    desc: t('palette_manager_desc'),
                    visible: () => this.plugin.settings.enableCustomPalette
                },

                // Favicon Manager
                {
                    type: 'page' as const,
                    name: t('favicon_manager_title'),
                    desc: t('favicon_manager_desc'),
                    visible: () => this.plugin.settings.enableFavicons,
                    page: () => new FaviconsPage(this.app, this.plugin)
                }
            ]
        });

        // ================================================================
        // SECTION: DATA MANAGEMENT
        // ================================================================
        defs.push({
            type: 'group' as const,
            heading: t('section_data_management_title'),
            items: [
                // Export
                {
                    name: t('export_title'),
                    desc: t('export_desc'),
                    render: (setting: Setting) => {
                        setting.addButton(button => button
                            .setButtonText(t('export_button'))
                            .onClick(() => {
                                new ExportSettingsModal(this.app, this.plugin).open();
                            }));
                    }
                },
                // Import
                {
                    name: t('import_title'),
                    desc: t('import_desc'),
                    render: (setting: Setting) => {
                        setting.addButton(button => button
                            .setButtonText(t('import_button'))
                            .onClick(() => {
                                new ImportSettingsModal(this.app, this.plugin, () => { this.update(); }).open();
                            }));
                    }
                }
            ]
        });

        // The marked native entry supplies navigation for the manager's icon button.
        defs.push({
            type: 'group',
            cls: 'typify-target-properties-navigation',
            items: [createTargetPropertiesPage(this.plugin, () => { this.update(); })]
        });
        return defs;
    }

}
