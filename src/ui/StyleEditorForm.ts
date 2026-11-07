import { App, Notice, SettingGroup, setIcon, TextComponent, ToggleComponent } from 'obsidian';
import type TypifyPlugin from '../main';
import { StatusStyle, DEFAULT_STATUS_COLOR } from '../types';
import { generatePalette } from '../utils';
import { getActivePalette } from '../utils/palette-settings';
import { t, type TranslationKey } from '../lang/helpers';
import { IconPickerModal } from './icon-picker';
import { THUMB_PILL, THUMB_RECT, THUMB_FLAT, THUMB_SOFT, THUMB_SOLID, THUMB_SIMPLE } from './format-thumbs';
import { FaviconManager } from '../managers/favicon-manager';
import { insertSvg } from '../utils/svg-utils';
import { getStyleValue, stylesShareTarget } from '../utils/style-value';

/**
 * Shared form for creating or editing a status style in either host.
 * In create mode, a blank form is presented. In edit mode (when `editStyle`
 * and `editIndex` are provided), the form is pre-populated and saving updates
 * the existing style in-place.
 */
export class StyleEditorForm {
    plugin: TypifyPlugin;
    private onSave?: () => void;
    private saving = false;
    private disposed = false;
    private saved = false;

    // Edit mode: when set, we update an existing style instead of creating new
    private editIndex: number | null = null;

    // Form state
    private styleName = '';
    private baseColor = DEFAULT_STATUS_COLOR;
    private icon = '';
    private appliesTo: string[] = [];
    private shape: 'pill' | 'rectangle' | 'flat' | '' = 'pill';
    private colorMode: 'subtle' | 'solid' | 'simple' | '' = 'subtle';
    private styleValue = '';
    private styleValueEdited = false;
    private syncingStyleValue = false;
    private matchValue = '';
    private prefixMatch = false;
    private catchAll = false;

    // DOM references for live preview updates
    private previewPillLight: HTMLElement | null = null;
    private previewPillDark: HTMLElement | null = null;
    private iconBtnEl: HTMLElement | null = null;
    private styleValueInput: TextComponent | null = null;
    private catchAllToggle: ToggleComponent | null = null;

    constructor(
        private app: App,
        plugin: TypifyPlugin,
        onSave?: () => void,
        editStyle?: StatusStyle,
        editIndex?: number,
        private onCancel?: () => void,
        initialValues?: Partial<StatusStyle>
    ) {
        this.plugin = plugin;
        this.onSave = onSave;

        // Pre-populate form if editing or duplicating
        if (editStyle) {
            const isDuplicate = editIndex === undefined;
            if (!isDuplicate) {
                this.editIndex = editIndex;
            }
            this.styleName = isDuplicate ? `${editStyle.name} (${t('copy_suffix')})` : editStyle.name;
            // A copy keeps the appearance, but starts with its own match target.
            this.styleValue = isDuplicate ? this.styleName : getStyleValue(editStyle);
            this.styleValueEdited = !isDuplicate;
            this.baseColor = editStyle.baseColor;
            this.icon = editStyle.icon || '';
            this.appliesTo = editStyle.appliesTo ? [...editStyle.appliesTo] : [];
            this.shape = editStyle.shape || 'pill';
            this.colorMode = editStyle.colorMode || 'subtle';
            this.matchValue = isDuplicate ? '' : editStyle.matchValue || '';
            this.prefixMatch = !isDuplicate && editStyle.prefixMatch === true;
            this.catchAll = !isDuplicate && editStyle.catchAll === true;
        }

        // Apply any explicit initial values ONLY when creating a new style (useful for Context Menus)
        if (!editStyle && initialValues) {
            if (initialValues.name !== undefined) this.styleName = initialValues.name;
            if (initialValues.styleValue !== undefined) {
                this.styleValue = initialValues.styleValue;
                this.styleValueEdited = true;
            } else if (initialValues.name !== undefined) {
                this.styleValue = initialValues.name;
            }
            if (initialValues.baseColor !== undefined) this.baseColor = initialValues.baseColor;
            if (initialValues.icon !== undefined) this.icon = initialValues.icon;
            if (initialValues.appliesTo !== undefined) this.appliesTo = [...initialValues.appliesTo];
            if (initialValues.shape !== undefined) this.shape = initialValues.shape;
            if (initialValues.colorMode !== undefined) this.colorMode = initialValues.colorMode;
            if (initialValues.matchValue !== undefined) this.matchValue = initialValues.matchValue;
            if (initialValues.prefixMatch !== undefined) this.prefixMatch = initialValues.prefixMatch;
            if (initialValues.catchAll !== undefined) this.catchAll = initialValues.catchAll;
        }
    }

    private updateStyleName(value: string): void {
        this.styleName = value;
        if (!this.styleValueEdited) {
            this.styleValue = value;
            this.syncingStyleValue = true;
            try {
                this.styleValueInput?.setValue(value);
            } finally {
                this.syncingStyleValue = false;
            }
        }
        this.updatePreview();
    }

    private updateStyleValue(value: string): void {
        this.styleValue = value;
        if (!this.syncingStyleValue) this.styleValueEdited = true;
        this.updatePreview();
    }

    get title(): string {
        return this.editIndex !== null ? t('edit_style_title') : t('create_style_title');
    }

    render(contentEl: HTMLElement): void {
        contentEl.empty();
        contentEl.addClass('typify-editor-modal', 'typify-editor-form');

        // ============================================================
        // INPUTS (Groups)
        // ============================================================

        const generalGroup = new SettingGroup(contentEl);

        // Style Name
        generalGroup.addSetting(setting => {
            setting.setClass('typify-stack-on-phone')
                .setName(t('status_name_title'))
                .setDesc(t('status_name_desc'))
                .addText(text => text
                    .setPlaceholder(t('status_name_placeholder'))
                    .setValue(this.styleName)
                    .onChange(value => {
                        this.updateStyleName(value);
                    }));
        });

        generalGroup.addSetting(setting => {
            setting.setClass('typify-stack-on-phone')
                .setName(t('style_value_title'))
                .setDesc(t('style_value_desc'))
                .addText(text => {
                    this.styleValueInput = text;
                    text.setPlaceholder(t('style_value_placeholder'))
                        .setValue(this.styleValue)
                        .onChange(value => {
                            this.updateStyleValue(value);
                        });
                });
        });

        const designGroup = new SettingGroup(contentEl)
            .setHeading(t('group_design_title'))
            .addClass('typify-editor-section');

        // Shape — card grid
        designGroup.addSetting(setting => {
            setting.settingEl.empty();
            setting.settingEl.addClass('typify-card-setting');
            this.renderCardSection(setting.settingEl, 'shape_title', [
                { key: 'pill', labelKey: 'shape_pill', svg: THUMB_PILL },
                { key: 'rectangle', labelKey: 'shape_rectangle', svg: THUMB_RECT },
                { key: 'flat', labelKey: 'shape_flat', svg: THUMB_FLAT },
            ], this.shape, (key) => {
                this.shape = key as 'pill' | 'rectangle' | 'flat';
                this.updatePreview();
            });
        });

        // Color Mode — card grid
        designGroup.addSetting(setting => {
            setting.settingEl.empty();
            setting.settingEl.addClass('typify-card-setting');
            this.renderCardSection(setting.settingEl, 'color_mode_title', [
                { key: 'simple', labelKey: 'color_mode_simple', svg: THUMB_SIMPLE },
                { key: 'subtle', labelKey: 'color_mode_subtle', svg: THUMB_SOFT },
                { key: 'solid', labelKey: 'color_mode_solid', svg: THUMB_SOLID },
            ], this.colorMode, (key) => {
                this.colorMode = key as 'subtle' | 'solid' | 'simple';
                this.updatePreview();
            });
        });

        // Base Color
        designGroup.addSetting(setting => {
            setting.setClass('typify-color-picker-setting')
                .setClass('typify-stack-on-phone')
                .setName(t('base_color_title'))
                .setDesc(t('base_color_desc'))
                .addColorPicker(color => {
                    color.setValue(this.baseColor);

                    // Native datalist for color palette shortcuts
                    const paletteColors = getActivePalette(this.plugin.settings)?.colors ?? [];
                    if (this.plugin.settings.enableCustomPalette && paletteColors.length > 0) {
                        const datalistId = 'typify-palette-list-' + Math.random().toString(36).substring(7);
                        const datalist = contentEl.createEl('datalist', { attr: { id: datalistId } });
                        for (const hex of paletteColors) {
                            datalist.createEl('option', { value: hex });
                        }

                        const pickerInput = setting.controlEl.querySelector('input[type="color"]');
                        if (pickerInput?.instanceOf(HTMLInputElement)) {
                            pickerInput.setAttribute('list', datalistId);
                        }
                    }

                    color.onChange(value => {
                        this.baseColor = value;
                        this.updatePreview();
                    });
                });
        });

        // Icon
        designGroup.addSetting(setting => {
            setting.setClass('typify-stack-on-phone')
                .setName(t('icon_title'))
                .setDesc(t('icon_desc'))
                .addButton(btn => {
                    this.iconBtnEl = btn.buttonEl;
                    this.renderIconButton();
                    btn.onClick(() => {
                        new IconPickerModal(
                            this.app,
                            this.plugin.settings.recentIcons,
                            this.plugin.settings.enableCustomIcons
                                ? this.plugin.customIconsManager
                                : null,
                            this.plugin.customImagesManager,
                            (chosenIcon: string) => {
                                if (this.disposed) return;
                                this.icon = chosenIcon;
                                this.renderIconButton();
                                this.updatePreview();
                            }
                        ).open();
                    });
                })
                .addButton(btn => {
                    btn.setIcon('x');
                    btn.setTooltip(t('remove_icon_tooltip'));
                    btn.buttonEl.addClass('typify-btn-remove-icon');
                    btn.onClick(() => {
                        this.icon = '';
                        this.renderIconButton();
                        this.updatePreview();
                    });
                });
        });

        contentEl.createDiv({ cls: 'typify-spacer' });

        const behaviorGroup = new SettingGroup(contentEl)
            .setHeading(t('group_behavior_title'))
            .addClass('typify-editor-section');

        // Applies To (Scope)
        behaviorGroup.addSetting(setting => {
            setting.setClass('typify-stack-on-phone')
                .setName(t('applies_to_title'))
                .setDesc(t('applies_to_desc'))
                .addDropdown(dropdown => {
                    dropdown.addOption('all', t('applies_to_all_option'));

                    // Parse target properties from settings
                    const properties = this.plugin.settings.targetProperty
                        .split(',')
                        .map(p => p.trim())
                        .filter(p => p.length > 0);

                    // Add each property as an option
                    properties.forEach(prop => {
                        dropdown.addOption(prop, prop);
                    });

                    // Keep a saved scope selectable even if it is no longer a target property.
                    const initialValue = (this.appliesTo.length > 0) ? this.appliesTo[0]! : 'all';
                    if (initialValue !== 'all' && !properties.includes(initialValue)) {
                        dropdown.addOption(initialValue, initialValue);
                    }
                    dropdown.setValue(initialValue);
                    dropdown.onChange(value => {
                        this.appliesTo = value === 'all' ? [] : [value];
                        if (this.appliesTo.length === 0) {
                            this.catchAll = false;
                            this.catchAllToggle?.setValue(false);
                        }
                        this.catchAllToggle?.setDisabled(this.appliesTo.length === 0);
                        this.updatePreview();
                    });
                });
        });

        // Catch-all toggle
        behaviorGroup.addSetting(setting => {
            setting.setName(t('catch_all_title'))
                .setDesc(t('catch_all_desc'))
                .addToggle(toggle => {
                    this.catchAllToggle = toggle;
                    toggle.setValue(this.catchAll)
                        .setDisabled(this.appliesTo.length === 0)
                        .onChange(value => {
                            this.catchAll = value;
                            this.updatePreview();
                        });
                });
        });

        // Link URL (only shown when link styles are enabled)
        if (this.plugin.settings.enableLinkStyles) {
            behaviorGroup.addSetting(setting => {
                setting.setClass('typify-stack-on-phone')
                    .setName(t('link_url_title'))
                    .setDesc(t('link_url_desc'))
                    .addText(text => {
                        text.setPlaceholder(t('link_url_placeholder'))
                            .setValue(this.matchValue)
                            .onChange(value => {
                                this.matchValue = value;
                            });
                    });

                if (this.plugin.settings.enableFavicons) {
                    setting.addButton(btn => {
                        btn.setIcon('search');
                        btn.setTooltip(t('favicon_fetch_tooltip'));
                        btn.onClick(async () => {
                            const domain = FaviconManager.extractDomain(this.matchValue);
                            if (!domain) {
                                new Notice(t('favicon_invalid_url'));
                                return;
                            }

                            btn.setDisabled(true);
                            btn.setIcon('loader');

                            const uri = await this.plugin.faviconManager.fetchFavicon(domain);
                            if (this.disposed) return;

                            if (uri) {
                                this.icon = `favicon:${domain}`;
                                this.renderIconButton();
                                this.updatePreview();
                            }

                            btn.setDisabled(false);
                            btn.setIcon('search');
                        });
                    });
                }
            });

            behaviorGroup.addSetting(setting => {
                setting.setName(t('prefix_match_title'))
                    .setDesc(t('prefix_match_desc'))
                    .addToggle(toggle => toggle
                        .setValue(this.prefixMatch)
                        .onChange(value => {
                            this.prefixMatch = value;
                        }));
            });
        }

        // ============================================================
        // PREVIEW
        // ============================================================
        contentEl.createDiv({ cls: 'typify-spacer' });
        const previewGroup = new SettingGroup(contentEl)
            .setHeading(t('group_preview_title'))
            .addClass('typify-editor-section');

        previewGroup.addSetting(setting => {
            setting.settingEl.empty();
            setting.settingEl.addClass('typify-card-setting');

            const previewContainer = setting.settingEl.createDiv({ cls: 'typify-preview-card' });

            // Light preview
            const lightWrapper = previewContainer.createDiv({ cls: 'typify-preview-wrapper typify-preview-light' });
            this.previewPillLight = lightWrapper.createSpan({ cls: 'typify-preview-pill' });

            // Dark preview
            const darkWrapper = previewContainer.createDiv({ cls: 'typify-preview-wrapper typify-preview-dark' });
            this.previewPillDark = darkWrapper.createSpan({ cls: 'typify-preview-pill' });
        });

        this.updatePreview();

        // ============================================================
        // FOOTER BUTTONS
        // ============================================================
        const buttonContainer = contentEl.createDiv({ cls: 'modal-button-container typify-editor-actions' });

        const saveBtn = buttonContainer.createEl('button', { text: t('save_button'), cls: 'mod-cta' });
        saveBtn.addEventListener('click', () => { void this.handleSave(); });

        if (this.onCancel) {
            const cancelBtn = buttonContainer.createEl('button', { text: t('cancel_button'), cls: 'mod-cancel' });
            cancelBtn.addEventListener('click', () => { this.onCancel?.(); });
        }
    }

    /**
     * Renders the icon button content based on current icon state.
     */
    private renderIconButton(): void {
        if (!this.iconBtnEl) return;
        this.iconBtnEl.empty();
        this.iconBtnEl.removeClass('typify-img-preview', 'typify-img-btn-preview');
        this.iconBtnEl.setCssProps({ '--typify-bg-image': '' });
        this.iconBtnEl.setCssStyles({ fontSize: '' });

        if (this.icon) {
            if (this.icon.startsWith('emoji:')) {
                const emoji = this.icon.replace('emoji:', '');
                this.iconBtnEl.textContent = emoji;
                this.iconBtnEl.setCssStyles({ fontSize: '16px' });
            } else if (this.icon.startsWith('img:')) {
                const name = this.icon.replace('img:', '');
                const cssUrl = this.plugin.customImagesManager?.getImageCssUrl(name);
                if (cssUrl) {
                    const span = this.iconBtnEl.createSpan();
                    span.addClass('typify-img-preview', 'typify-img-btn-preview');
                    span.setCssProps({ '--typify-bg-image': cssUrl });
                    span.setCssStyles({ backgroundImage: 'var(--typify-bg-image)' });
                } else {
                    setIcon(this.iconBtnEl, 'image');
                }
            } else if (this.icon.startsWith('custom:')) {
                const name = this.icon.replace('custom:', '');
                const svgContent = this.plugin.customIconsManager?.getSvgContent(name);
                if (svgContent) {
                    this.iconBtnEl.empty();
                    insertSvg(this.iconBtnEl, svgContent, true);
                } else {
                    setIcon(this.iconBtnEl, 'image');
                }
            } else if (this.icon.startsWith('favicon:')) {
                const domain = this.icon.replace('favicon:', '');
                const cssUrl = this.plugin.faviconManager?.getFaviconCssUrl(domain);
                if (cssUrl) {
                    const span = this.iconBtnEl.createSpan();
                    span.addClass('typify-img-preview', 'typify-img-btn-preview');
                    span.setCssProps({ '--typify-bg-image': cssUrl });
                    span.setCssStyles({ backgroundImage: 'var(--typify-bg-image)' });
                } else {
                    setIcon(this.iconBtnEl, 'globe');
                }
            } else {
                setIcon(this.iconBtnEl, this.icon);
            }
            this.iconBtnEl.setAttr('aria-label', this.icon);
        } else {
            setIcon(this.iconBtnEl, 'plus');
            this.iconBtnEl.setAttr('aria-label', t('add_icon_tooltip'));
        }
    }

    /**
     * Updates the live preview pills with current form state.
     */
    private updatePreview(): void {
        if (!this.previewPillLight || !this.previewPillDark) return;

        const previewMode = this.colorMode === '' ? 'subtle' : this.colorMode;
        const palette = generatePalette(this.baseColor, previewMode);
        const displayName = (this.catchAll ? this.styleName : this.styleValue || this.styleName) || t('new_status_name');

        // Light pill
        this.previewPillLight.empty();
        this.previewPillLight.createSpan({ text: displayName, cls: 'typify-preview-pill-text' });
        const previewRadius = this.shape === 'flat' ? '0px' : this.shape === 'rectangle' ? '4px' : '10px';
        this.previewPillLight.setCssStyles({
            backgroundColor: palette.light.bg,
            color: palette.light.text,
            border: `1px solid ${palette.light.border}`,
            borderRadius: previewRadius
        });

        // Dark pill
        this.previewPillDark.empty();
        this.previewPillDark.createSpan({ text: displayName, cls: 'typify-preview-pill-text' });
        this.previewPillDark.setCssStyles({
            backgroundColor: palette.dark.bg,
            color: palette.dark.text,
            border: `1px solid ${palette.dark.border}`,
            borderRadius: previewRadius
        });

        // Add icon preview to pills if icon is set
        if (this.icon) {
            this.addIconToPill(this.previewPillLight);
            this.addIconToPill(this.previewPillDark);
        }
    }

    /**
     * Prepends an icon element to a preview pill.
     */
    private addIconToPill(pill: HTMLElement): void {
        const iconSpan = createSpan();

        if (this.icon.startsWith('emoji:')) {
            const emoji = this.icon.replace('emoji:', '');
            iconSpan.addClass('typify-preview-pill-icon');
            iconSpan.textContent = emoji;
            iconSpan.setCssStyles({ backgroundColor: 'transparent', maskImage: 'none' });
        } else if (this.icon.startsWith('img:')) {
            const name = this.icon.replace('img:', '');
            const cssUrl = this.plugin.customImagesManager?.getImageCssUrl(name);
            if (cssUrl) {
                iconSpan.addClass('typify-img-preview', 'typify-img-pill-icon');
                iconSpan.setCssProps({ '--typify-bg-image': cssUrl });
                iconSpan.setCssStyles({ backgroundImage: 'var(--typify-bg-image)' });
            } else {
                iconSpan.addClass('typify-preview-pill-icon');
                setIcon(iconSpan, 'image');
            }
        } else if (this.icon.startsWith('custom:')) {
            iconSpan.addClass('typify-preview-pill-icon');
            const name = this.icon.replace('custom:', '');
            const svgContent = this.plugin.customIconsManager?.getSvgContent(name);
            if (svgContent) {
                iconSpan.empty();
                insertSvg(iconSpan, svgContent, true);
            }
        } else if (this.icon.startsWith('favicon:')) {
            const domain = this.icon.replace('favicon:', '');
            const cssUrl = this.plugin.faviconManager?.getFaviconCssUrl(domain);
            if (cssUrl) {
                iconSpan.addClass('typify-img-preview', 'typify-img-pill-icon');
                iconSpan.setCssProps({ '--typify-bg-image': cssUrl });
                iconSpan.setCssStyles({ backgroundImage: 'var(--typify-bg-image)' });
            } else {
                iconSpan.addClass('typify-preview-pill-icon');
                setIcon(iconSpan, 'globe');
            }
        } else {
            iconSpan.addClass('typify-preview-pill-icon');
            setIcon(iconSpan, this.icon);
        }

        pill.prepend(iconSpan);
    }

    /**
     * Handles the Save button click.
     * Validates input, saves the style, and closes the modal.
     */
    private async handleSave(): Promise<void> {
        if (this.saving || this.saved || this.disposed) return;
        // Validate
        const name = this.styleName.trim();
        if (!name) {
            new Notice(t('style_name_required'));
            return;
        }
        if (this.shape === '' || this.colorMode === '') {
            new Notice(t('shape_color_required'));
            return;
        }
        const style: StatusStyle = {
            name: name,
            styleValue: this.styleValue.trim() || name,
            baseColor: this.baseColor,
            icon: this.icon
        };

        if (this.matchValue.trim()) {
            style.matchValue = this.matchValue.trim();
            style.prefixMatch = this.prefixMatch;
        }

        // Only add appliesTo if scoped
        if (this.appliesTo.length > 0) {
            style.appliesTo = this.appliesTo;

            // Only persist catchAll when a specific property is selected
            if (this.catchAll) {
                style.catchAll = true;
            }
        }

        // Only add shape if not the default
        if (this.shape !== 'pill') {
            style.shape = this.shape;
        }

        // Only add colorMode if not the default
        if (this.colorMode !== 'subtle') {
            style.colorMode = this.colorMode;
        }

        let hasDuplicate = false;
        let hasOverlap = false;
        const newScope = style.appliesTo?.map(prop => prop.toLowerCase()) || [];

        this.plugin.settings.statusStyles.forEach((existing, idx) => {
            if (this.editIndex !== null && idx === this.editIndex) return;

            const existingScope = existing.appliesTo?.map(prop => prop.toLowerCase()) || [];
            const bothGlobal = newScope.length === 0 && existingScope.length === 0;
            const bothScoped = newScope.length > 0 && existingScope.length > 0;
            const overlappingScope = bothGlobal || !bothScoped
                || newScope.some(prop => existingScope.includes(prop));
            if (!overlappingScope) return;

            const sameName = existing.name.toLowerCase() === name.toLowerCase();
            const sameTarget = stylesShareTarget(existing, style);
            if (!sameName && !sameTarget) return;

            const identicalScope = bothGlobal || (bothScoped
                && newScope.length === existingScope.length
                && newScope.every(prop => existingScope.includes(prop)));
            if ((sameTarget && bothScoped) || identicalScope) {
                hasDuplicate = true;
            } else {
                hasOverlap = true;
            }
        });

        if (hasDuplicate) {
            new Notice(t('style_duplicate'));
            return;
        }
        if (hasOverlap) new Notice(t('style_overlap_warning'));

        // Update existing or push new
        if (this.editIndex !== null) {
            this.plugin.settings.statusStyles[this.editIndex] = style;
        } else {
            this.plugin.settings.statusStyles.push(style);
        }
        this.saving = true;
        try {
            await this.plugin.saveSettings({ rebuildStyles: true });
        } finally {
            this.saving = false;
        }

        const noticeKey = this.editIndex !== null ? 'style_updated' : 'style_saved';
        new Notice(t(noticeKey).replace('{name}', name));

        // Notify caller to refresh
        this.saved = true;
        if (!this.disposed) this.onSave?.();
    }

    /**
     * Renders a card-selection section (title + description + grid of SVG cards).
     */
    private renderCardSection(
        parent: HTMLElement,
        titleKey: TranslationKey,
        options: { key: string; labelKey: TranslationKey; svg: string }[],
        currentValue: string,
        onChange: (key: string) => void
    ): void {
        const section = parent.createDiv({ cls: 'typify-card-section' });
        section.createDiv({ text: t(titleKey), cls: 'typify-card-section-title' });

        const grid = section.createDiv({ cls: 'typify-card-grid' });

        for (const opt of options) {
            const card = grid.createDiv({ cls: 'typify-fmt-card' });
            if (currentValue === opt.key) card.addClass('is-selected');

            const thumb = card.createDiv({ cls: 'typify-fmt-thumb' });
            insertSvg(thumb, opt.svg);

            card.createSpan({ text: t(opt.labelKey), cls: 'typify-fmt-label' });

            card.setAttribute('role', 'button');
            card.setAttribute('tabindex', '0');
            card.setAttribute('aria-label', t(opt.labelKey));

            const selectCard = () => {
                grid.findAll('.typify-fmt-card').forEach(c => { c.removeClass('is-selected'); });
                card.addClass('is-selected');
                onChange(opt.key);
            };

            card.addEventListener('click', selectCard);
            card.addEventListener('keydown', (e: KeyboardEvent) => {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    selectCard();
                }
            });
        }
    }

    dispose(): void {
        this.disposed = true;
        this.previewPillLight = null;
        this.previewPillDark = null;
        this.iconBtnEl = null;
        this.styleValueInput = null;
        this.catchAllToggle = null;
    }
}
