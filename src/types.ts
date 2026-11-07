// ============================================================================
// TYPES & INTERFACES
// ============================================================================

export interface StatusStyle {
    name: string;
    /** Value in a property that receives this style. Optional for legacy settings. */
    styleValue?: string;
    /** Optional associated URL, independent from the property value. */
    matchValue?: string;
    prefixMatch?: boolean;
    catchAll?: boolean;
    baseColor: string;
    icon: string;
    appliesTo?: string[];
    shape?: 'pill' | 'rectangle' | 'flat';
    colorMode?: 'subtle' | 'solid' | 'simple';
}

export interface NamedColorPalette {
    id: string;
    name: string;
    colors: string[];
}

export interface CustomStatusIconsSettings {
    targetProperty: string;
    statusStyles: StatusStyle[];
    recentIcons: string[];
    enableCustomIcons: boolean;
    hideRemoveButton: 'none' | 'properties' | 'bases' | 'both';
    hideRemoveButtonHover: boolean;
    enableLinkStyles: boolean;
    enableCustomPalette: boolean;
    colorPalettes: NamedColorPalette[];
    activePaletteId: string | null;
    enableFavicons: boolean;
    autoFetchFavicons: boolean;
    faviconProvider: 'google' | 'duckduckgo' | 'direct';
    lastSeenVersion: string;
}

export const DEFAULT_SETTINGS: CustomStatusIconsSettings = {
    targetProperty: '',
    statusStyles: [],
    recentIcons: [],
    enableCustomIcons: false,
    hideRemoveButton: 'none',
    hideRemoveButtonHover: false,
    enableLinkStyles: false,
    enableCustomPalette: false,
    colorPalettes: [],
    activePaletteId: null,
    enableFavicons: false,
    autoFetchFavicons: false,
    faviconProvider: 'direct',
    lastSeenVersion: ''
};

// Default color for new status styles
export const DEFAULT_STATUS_COLOR = '#6366f1';
