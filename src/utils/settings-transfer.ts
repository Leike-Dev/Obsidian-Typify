import { Notice } from 'obsidian';
import type TypifyPlugin from '../main';
import type { CustomStatusIconsSettings } from '../types';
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

    if (data.statusStyles.length > 0 && validStyles.length === 0) {
        new Notice(t('import_no_valid_styles'));
        return false;
    }

    // Prepare changes without modifying the active settings.
    const changes: Partial<CustomStatusIconsSettings> = { statusStyles: validStyles };
    const oldEnableCustomIcons = plugin.settings.enableCustomIcons;
    const oldEnableFavicons = plugin.settings.enableFavicons;

    if (typeof data.targetProperty === 'string') {
        changes.targetProperty = data.targetProperty;
    }
    if (typeof data.hideRemoveButton === 'string' && ['none', 'properties', 'bases', 'both'].includes(data.hideRemoveButton)) {
        changes.hideRemoveButton = data.hideRemoveButton as 'none' | 'properties' | 'bases' | 'both';
    }
    if (typeof data.hideRemoveButtonHover === 'boolean') {
        changes.hideRemoveButtonHover = data.hideRemoveButtonHover;
    }
    if (typeof data.enableLinkStyles === 'boolean') {
        changes.enableLinkStyles = data.enableLinkStyles;
    }
    if (typeof data.enableCustomPalette === 'boolean') {
        changes.enableCustomPalette = data.enableCustomPalette;
    }
    if (Array.isArray(data.colorPalettes) || Array.isArray(data.customPalette)) {
        Object.assign(changes, migratePaletteSettings(data, t('palette_default_name')));
    }
    if (typeof data.enableFavicons === 'boolean') {
        changes.enableFavicons = data.enableFavicons;
    }
    if (typeof data.autoFetchFavicons === 'boolean') {
        changes.autoFetchFavicons = data.autoFetchFavicons;
    }
    if (typeof data.faviconProvider === 'string' && ['google', 'duckduckgo', 'direct'].includes(data.faviconProvider)) {
        changes.faviconProvider = data.faviconProvider as 'google' | 'duckduckgo' | 'direct';
    }
    if (typeof data.enableCustomIcons === 'boolean') {
        changes.enableCustomIcons = data.enableCustomIcons;
    }

    // Load newly enabled assets before applying styles. Disabling waits for a
    // confirmed save so failed imports keep the current caches and appearance.
    try {
        if (changes.enableCustomIcons === true && !oldEnableCustomIcons) {
            await plugin.customIconsManager.initialize();
        }
        if (changes.enableFavicons === true && !oldEnableFavicons) {
            await plugin.faviconManager.initialize();
        }
        await plugin.saveSettings({}, changes);
    } catch (error) {
        if (changes.enableCustomIcons === true && !oldEnableCustomIcons && !plugin.settings.enableCustomIcons) {
            plugin.customIconsManager.clear();
        }
        if (changes.enableFavicons === true && !oldEnableFavicons && !plugin.settings.enableFavicons) {
            plugin.faviconManager.cleanupActiveUrls();
        }
        throw error;
    }

    if (changes.enableCustomIcons === false && oldEnableCustomIcons) plugin.customIconsManager.clear();
    if (changes.enableFavicons === false && oldEnableFavicons) plugin.faviconManager.cleanupActiveUrls();
    plugin.applySettings({ rebuildStyles: true, updateBodyClasses: true });

    if (skipped > 0) {
        new Notice(t('import_partial_success')
            .replace('{imported}', String(validStyles.length))
            .replace('{skipped}', String(skipped)));
    } else {
        new Notice(t('import_success'));
    }
    return true;
}
