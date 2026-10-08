// ============================================================================
// PALETTE PAGE — Native settings sub-page for managing the color palette
// ============================================================================

import { SettingPage } from 'obsidian';
import type TypifyPlugin from '../main';
import { t } from '../lang/helpers';
import { renderPaletteSection } from './PaletteSection';

/**
 * Native settings page for managing the custom color palette.
 * Provides harmony-based generation and manual color management.
 */
export class PalettePage extends SettingPage {
    constructor(private plugin: TypifyPlugin) {
        super();
        this.title = t('palette_title');
    }

    display(): void {
        this.containerEl.empty();
        this.containerEl.addClass('typify-palette-page');
        renderPaletteSection(this.containerEl, this.plugin);
    }

    hide(): void {
        this.containerEl.empty();
        this.containerEl.removeClass('typify-palette-page');
        super.hide();
    }
}
