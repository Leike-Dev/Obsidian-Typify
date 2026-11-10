import { Notice } from 'obsidian';
import type TypifyPlugin from '../main';
import { t } from '../lang/helpers';
import { validateStatusStyles } from './style-validator';
import { migratePaletteSettings } from './palette-settings';

export function exportSettings(plugin: Pick<TypifyPlugin, 'settings' | 'manifest'>): string {
    const data = {
        version: plugin.manifest.version,
        exportedAt: new Date().toISOString(),
        // Core
        targetProperty: plugin.settings.targetProperty,
        statusStyles: plugin.settings.statusStyles,
        // UI Components
        hideRemoveButton: plugin.settings.hideRemoveButton,
        hideRemoveButtonHover: plugin.settings.hideRemoveButtonHover,
        enableLinkStyles: plugin.settings.enableLinkStyles,
        // Custom Palette
        enableCustomPalette: plugin.settings.enableCustomPalette,
        colorPalettes: plugin.settings.colorPalettes,
        activePaletteId: plugin.settings.activePaletteId,
        // Favicons
        enableFavicons: plugin.settings.enableFavicons,
        autoFetchFavicons: plugin.settings.autoFetchFavicons,
        faviconProvider: plugin.settings.faviconProvider,
        // Custom Icons
        enableCustomIcons: plugin.settings.enableCustomIcons,
    };
    return JSON.stringify(data, null, 2);
}

export async function importSettings(plugin: TypifyPlugin, text: string): Promise<boolean> {
    const jsonString = text.trim();
    if (!jsonString) {
        new Notice(t('import_empty_notice'));
        return false;
    }

    let data: Record<string, unknown>;
    try {
        const parsed: unknown = JSON.parse(jsonString);
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error('Invalid settings');
        data = parsed as Record<string, unknown>;
    } catch {
        new Notice(t('import_invalid_json'));
        return false;
    }

    // Must have statusStyles array
    if (!Array.isArray(data.statusStyles)) {
        new Notice(t('import_error'));
        return false;
    }

    // Validate each style individually
    const validStyles = validateStatusStyles(data.statusStyles as Record<string, unknown>[]);
    const skipped = data.statusStyles.length - validStyles.length;

    if (validStyles.length === 0) {
        new Notice(t('import_no_valid_styles'));
        return false;
    }

    // Apply settings
    const oldEnableCustomIcons = plugin.settings.enableCustomIcons;
    const oldEnableFavicons = plugin.settings.enableFavicons;

    if (typeof data.targetProperty === 'string' && data.targetProperty.trim()) {
        plugin.settings.targetProperty = data.targetProperty;
    }
    if (typeof data.hideRemoveButton === 'string' && ['none', 'properties', 'bases', 'both'].includes(data.hideRemoveButton)) {
        plugin.settings.hideRemoveButton = data.hideRemoveButton as 'none' | 'properties' | 'bases' | 'both';
    }
    if (typeof data.hideRemoveButtonHover === 'boolean') {
        plugin.settings.hideRemoveButtonHover = data.hideRemoveButtonHover;
    }
    if (typeof data.enableLinkStyles === 'boolean') {
        plugin.settings.enableLinkStyles = data.enableLinkStyles;
    }
    if (typeof data.enableCustomPalette === 'boolean') {
        plugin.settings.enableCustomPalette = data.enableCustomPalette;
    }
    if (Array.isArray(data.colorPalettes) || Array.isArray(data.customPalette)) {
        Object.assign(plugin.settings, migratePaletteSettings(data, t('palette_default_name')));
    }
    if (typeof data.enableFavicons === 'boolean') {
        plugin.settings.enableFavicons = data.enableFavicons;
    }
    if (typeof data.autoFetchFavicons === 'boolean') {
        plugin.settings.autoFetchFavicons = data.autoFetchFavicons;
    }
    if (typeof data.faviconProvider === 'string' && ['google', 'duckduckgo', 'direct'].includes(data.faviconProvider)) {
        plugin.settings.faviconProvider = data.faviconProvider as 'google' | 'duckduckgo' | 'direct';
    }
    if (typeof data.enableCustomIcons === 'boolean') {
        plugin.settings.enableCustomIcons = data.enableCustomIcons;
    }

    plugin.settings.statusStyles = validStyles;

    // Handle side-effects for managers BEFORE saving, so buildCache sees the loaded assets
    if (plugin.settings.enableCustomIcons !== oldEnableCustomIcons) {
        if (plugin.settings.enableCustomIcons) {
            await plugin.customIconsManager.initialize();
        } else {
            plugin.customIconsManager.clear();
        }
    }

    if (plugin.settings.enableFavicons !== oldEnableFavicons) {
        if (plugin.settings.enableFavicons) {
            await plugin.faviconManager.initialize();
        } else {
            plugin.faviconManager.cleanupActiveUrls();
        }
    }

    await plugin.saveSettings({ rebuildStyles: true, updateBodyClasses: true });

    if (skipped > 0) {
        new Notice(t('import_partial_success')
            .replace('{imported}', String(validStyles.length))
            .replace('{skipped}', String(skipped)));
    } else {
        new Notice(t('import_success'));
    }
    return true;
}
