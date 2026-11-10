import { apiVersion, Platform } from 'obsidian';
import { locale, t } from '../lang/helpers';
import type { CustomStatusIconsSettings } from '../types';
import { parseTargetProperties } from './property-helpers';

export const DIAGNOSTIC_CONTEXTS = [
    { id: 'properties', label: 'diagnostic_context_properties' },
    { id: 'bases', label: 'diagnostic_context_bases' },
    { id: 'links', label: 'diagnostic_context_links' },
    { id: 'settings', label: 'diagnostic_context_settings' }
] as const;

type DiagnosticSettings = Pick<CustomStatusIconsSettings,
    'enableLinkStyles' | 'enableCustomIcons' | 'enableCustomPalette' | 'enableFavicons' |
    'faviconProvider' | 'statusStyles' | 'targetProperty' | 'colorPalettes'>;

const FAVICON_PROVIDERS = [
    { id: 'direct', label: 'favicon_provider_direct' },
    { id: 'google', label: 'favicon_provider_google' },
    { id: 'duckduckgo', label: 'favicon_provider_duckduckgo' }
] as const;

export function createDiagnosticReport(
    pluginVersion: string,
    settings: DiagnosticSettings,
    appearance: 'light' | 'dark' | 'unknown',
    context = ''
): string {
    const system = Platform.isIosApp ? 'iOS'
        : Platform.isAndroidApp ? 'Android'
        : Platform.isWin ? 'Windows'
        : Platform.isMacOS ? 'macOS'
        : Platform.isLinux ? 'Linux'
        : t('diagnostic_unknown');

    const device = Platform.isDesktopApp ? t('diagnostic_desktop')
        : Platform.isTablet ? t('diagnostic_tablet')
        : Platform.isPhone ? t('diagnostic_phone')
        : Platform.isMobileApp ? t('diagnostic_mobile')
        : t('diagnostic_unknown');
    const theme = appearance === 'light' ? t('diagnostic_light')
        : appearance === 'dark' ? t('diagnostic_dark')
        : t('diagnostic_unknown');
    const status = (enabled: boolean) => t(enabled ? 'diagnostic_enabled' : 'diagnostic_disabled');
    const properties = typeof settings.targetProperty === 'string'
        ? parseTargetProperties(settings.targetProperty).length
        : 0;
    const lines = [
        `Typify: ${pluginVersion}`,
        `Obsidian (API): ${apiVersion}`,
        `${t('diagnostic_os')}: ${system}`,
        `${t('diagnostic_language')}: ${locale}`,
        `${t('diagnostic_device')}: ${device}`,
        `${t('diagnostic_appearance')}: ${theme}`,
        `${t('link_styles_toggle_title')}: ${status(settings.enableLinkStyles)}`,
        `${t('custom_icons_toggle_title')}: ${status(settings.enableCustomIcons)}`,
        `${t('custom_palette_toggle_title')}: ${status(settings.enableCustomPalette)}`,
        `${t('diagnostic_favicons')}: ${status(settings.enableFavicons)}`
    ];

    if (settings.enableFavicons) {
        const provider = FAVICON_PROVIDERS.find(({ id }) => id === settings.faviconProvider);
        lines.push(
            `${t('favicon_provider_heading')}: ${t(provider?.label ?? 'diagnostic_unknown')}`,
            `${t('diagnostic_favicon_fetch')}: ${t('diagnostic_manual')}`
        );
    }
    lines.push(
        `${t('section_styles_title')}: ${String(settings.statusStyles.length)}`,
        `${t('diagnostic_target_properties')}: ${String(properties)}`,
        `${t('palette_saved_heading')}: ${String(settings.colorPalettes.length)}`
    );
    const location = DIAGNOSTIC_CONTEXTS.find(({ id }) => id === context);
    if (location) lines.push(`${t('diagnostic_context')}: ${t(location.label)}`);
    return lines.join('\n');
}
