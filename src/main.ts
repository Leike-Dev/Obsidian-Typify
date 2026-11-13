import { addIcon, Plugin, Notice, removeIcon } from 'obsidian';
import { CustomStatusIconsSettings, DEFAULT_SETTINGS, type StatusStyle } from './types';
import { CustomStatusIconsSettingTab } from './settings';
import { CustomIconsManager } from './managers/custom-icons';
import { CustomImagesManager } from './managers/custom-images';
import { t } from './lang/helpers';
import { StyleManager } from './managers/style-manager';
import { DOMManager } from './managers/dom-manager';
import { WindowManager } from './managers/window-manager';
import { FaviconManager } from './managers/favicon-manager';
import { registerCommands } from './commands';
import { registerContextMenus } from './context-menus';
import { migrateStyleValues } from './utils/style-value';
import { migratePaletteSettings } from './utils/palette-settings';
import { PALETTE_PLUS_ICON, PALETTE_PLUS_SVG } from './ui/palette-icons';

export interface SaveOptions {
    /** Rebuild O(1) style lookup maps and dynamic stylesheet. */
    rebuildStyles?: boolean;

    /** Re-evaluate already rendered pills against current settings/styles.
     *  Always enabled when rebuildStyles is true. */
    reprocessPills?: boolean;

    /** Apply Typify body classes (hide-x / reveal-on-hover). */
    updateBodyClasses?: boolean;
}

export default class TypifyPlugin extends Plugin {
    settings!: CustomStatusIconsSettings;
    customIconsManager!: CustomIconsManager;
    customImagesManager!: CustomImagesManager;
    faviconManager!: FaviconManager;
    windowManager!: WindowManager;
    styleManager!: StyleManager;
    domManager!: DOMManager;
    private cachedTargetProps: string[] | null = null;
    private settingsSaveQueue: Promise<void> = Promise.resolve();
    private deletingStyle = false;

    async onload() {
        await this.loadSettings();

        this.registerEvent(this.app.workspace.on('typify:version-seen', (version: string) => {
            this.settings.lastSeenVersion = version;
            void this.saveSettings({});
        }));

        // Register global commands and context menus
        registerCommands(this);
        registerContextMenus(this);

        // Instantiate asset managers
        this.customIconsManager = new CustomIconsManager(this.app, this.manifest.id);
        this.customImagesManager = new CustomImagesManager(this.app, this.manifest.id);
        this.faviconManager = new FaviconManager(this);

        // Prepare initialization promises to load all local assets concurrently
        const initPromises = [
            this.settings.enableCustomIcons ? this.customIconsManager.initialize() : Promise.resolve(),
            this.customImagesManager.initialize(),
            this.settings.enableFavicons ? this.faviconManager.initialize() : Promise.resolve()
        ] as const;

        const [, imgResult] = await Promise.all(initPromises);

        // Post-load synchronous checks and warnings
        if (this.settings.enableCustomIcons) {
            const missingIcons = this.settings.statusStyles
                .filter(s => s.icon?.startsWith('custom:'))
                .filter(s => !this.customIconsManager.getSvgDataUri(s.icon.replace('custom:', '')));

            if (missingIcons.length > 0) {
                const names = missingIcons.map(s => s.icon.replace('custom:', '')).join(', ');
                new Notice(t('custom_icons_missing').replace('{count}', String(missingIcons.length)).replace('{names}', names));
            }
        }

        // Warn about oversized images that were skipped
        if (imgResult && imgResult.errors && imgResult.errors.length > 0) {
            new Notice(
                t('custom_images_oversized')
                    .replace('{count}', String(imgResult.errors.length))
                    .replace('{names}', imgResult.errors.join('; '))
            );
        }

        // Warn about missing images referenced in styles
        const missingImages = this.settings.statusStyles
            .filter(s => s.icon?.startsWith('img:'))
            .filter(s => !this.customImagesManager.getImageCssUrl(s.icon.replace('img:', '')));

        if (missingImages.length > 0) {
            const names = missingImages.map(s => s.icon.replace('img:', '')).join(', ');
            new Notice(
                t('custom_images_missing')
                    .replace('{count}', String(missingImages.length))
                    .replace('{names}', names)
            );
        }

        addIcon(PALETTE_PLUS_ICON, PALETTE_PLUS_SVG);
        this.register(() => { removeIcon(PALETTE_PLUS_ICON); });
        this.addSettingTab(new CustomStatusIconsSettingTab(this.app, this));

        this.windowManager = new WindowManager(this);
        this.windowManager.initialize();

        this.styleManager = new StyleManager(this);
        // Build style cache O(1) and CSS stylesheet before parsing the DOM
        this.styleManager.buildCache();

        this.domManager = new DOMManager(this, this.styleManager);
        this.domManager.init();

        this.updateBodyClasses();
        this.updateThemeCompat();

        // Re-check theme compat when user switches themes
        this.registerEvent(this.app.workspace.on('css-change', () => {
            this.updateThemeCompat();
        }));
    }

    onunload() {
        if (this.domManager) {
            this.domManager.cleanup();
        }
        if (this.styleManager) {
            this.styleManager.cleanup();
        }
        if (this.faviconManager) {
            this.faviconManager.cleanupActiveUrls();
        }
        if (this.windowManager) {
            const docs = this.windowManager.getDocuments();
            docs.forEach(doc => {
                doc.body.classList.remove(
                    'typify-hide-x-none', 'typify-hide-x-properties',
                    'typify-hide-x-bases', 'typify-hide-x-both',
                    'typify-compat-minimal', 'typify-reveal-x-on-hover'
                );
            });
            this.windowManager.cleanup();
        }
    }

    async loadSettings() {
        const saved = Object.assign({}, await this.loadData()) as Record<string, unknown>;
        const palettes = migratePaletteSettings(saved, t('palette_default_name'));
        delete saved.customPalette;
        this.settings = Object.assign({}, DEFAULT_SETTINGS, saved, palettes);
        // Migrate in memory only; a regular settings save persists the new field.
        this.settings.statusStyles = migrateStyleValues(this.settings.statusStyles);
    }

    applySettings(options: SaveOptions): void {
        const {
            rebuildStyles = false,
            updateBodyClasses = false,
        } = options;

        // rebuildStyles always implies reprocessPills
        const reprocessPills = rebuildStyles || options.reprocessPills === true;

        this.cachedTargetProps = null;

        if (rebuildStyles) {
            this.styleManager.buildCache();
        }

        if (updateBodyClasses) {
            this.updateBodyClasses();
        }

        if (reprocessPills && this.domManager) {
            this.domManager.reprocessAllPills();
        }
    }

    async saveSettings(options: SaveOptions, importedSettings?: Partial<CustomStatusIconsSettings>): Promise<void> {
        const changes = importedSettings
            ? JSON.parse(JSON.stringify(importedSettings)) as Partial<CustomStatusIconsSettings>
            : undefined;
        if (!changes) this.applySettings(options);

        // Keep the interface responsive: visual effects are synchronous and disk
        // writes are serialized afterwards so rapid changes cannot finish out of order.
        await this.enqueueSettingsSave(async () => {
            if (!changes) {
                await this.saveData(this.settings);
                return;
            }

            // Obsidian can resolve saveData even when the underlying write fails.
            // Keep imported settings inactive until the saved JSON is confirmed.
            await this.writeVerifiedSettings({ ...this.settings, ...changes });
            Object.assign(this.settings, changes);
            this.applySettings(options);
        });
    }

    async deleteStyle(style: StatusStyle): Promise<boolean> {
        if (this.deletingStyle) return false;
        this.deletingStyle = true;
        let deleted = false;
        try {
            await this.enqueueSettingsSave(async () => {
                const styles = this.settings.statusStyles;
                const index = styles.indexOf(style);
                if (index === -1) return;

                const remaining = [...styles];
                remaining.splice(index, 1);
                await this.writeVerifiedSettings({ ...this.settings, statusStyles: remaining });

                // Keep edits to other styles made while the write was pending.
                const activeStyles = this.settings.statusStyles;
                const activeIndex = activeStyles.indexOf(style);
                if (activeIndex === -1) return;
                activeStyles.splice(activeIndex, 1);
                this.applySettings({ rebuildStyles: true });
                deleted = true;
            });
            return deleted;
        } finally {
            this.deletingStyle = false;
        }
    }

    private async writeVerifiedSettings(settings: CustomStatusIconsSettings): Promise<void> {
        const serialized = JSON.stringify(settings);
        await this.saveData(JSON.parse(serialized));
        const saved: unknown = await this.loadData();
        if (JSON.stringify(saved) !== serialized) {
            throw new Error('Saved settings could not be verified on disk.');
        }
    }

    private enqueueSettingsSave(operation: () => Promise<void>): Promise<void> {
        const saveOperation = this.settingsSaveQueue.then(operation);
        this.settingsSaveQueue = saveOperation.catch((error: unknown) => {
            console.error('[Typify] Failed to save settings:', error);
        });
        return saveOperation;
    }

    getTargetProperties(): string[] {
        if (!this.cachedTargetProps) {
            this.cachedTargetProps = this.settings.targetProperty
                .split(',')
                .map(p => p.trim().toLowerCase())
                .filter(p => p.length > 0);
        }
        return this.cachedTargetProps;
    }

    public updateBodyClasses() {
        const docs = this.windowManager ? this.windowManager.getDocuments() : [document];
        docs.forEach(doc => {
            doc.body.classList.remove('typify-hide-x-none', 'typify-hide-x-properties', 'typify-hide-x-bases', 'typify-hide-x-both', 'typify-reveal-x-on-hover');
            if (this.settings.hideRemoveButton && this.settings.hideRemoveButton !== 'none') {
                doc.body.classList.add(`typify-hide-x-${this.settings.hideRemoveButton}`);
                
                if (this.settings.hideRemoveButtonHover) {
                    doc.body.classList.add('typify-reveal-x-on-hover');
                }
            }
        });
    }

    /**
     * Detects theme-specific quirks and toggles compat body classes.
     * Currently handles Minimal theme's tighter Bases card heights.
     */
    private updateThemeCompat() {
        const rawTheme = this.app.vault.getConfig?.('cssTheme');
        const cssTheme = typeof rawTheme === 'string' ? rawTheme : '';
        const docs = this.windowManager ? this.windowManager.getDocuments() : [document];
        docs.forEach(doc => {
            doc.body.classList.toggle(
                'typify-compat-minimal',
                cssTheme.toLowerCase().includes('minimal')
            );
        });
    }

    /**
     * Public API for external plugins (like Obsidian-Folio) to style pills.
     */
    processPill(pill: Element, propertyKey: string) {
        if (this.domManager) {
            this.domManager.processPill(pill, propertyKey);
        }
    }
}
