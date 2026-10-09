import { App, SettingPage } from 'obsidian';
import type TypifyPlugin from '../main';
import { t } from '../lang/helpers';
import { FaviconsSection } from './FaviconsSection';

/** Settings host for the same manager used by the command's modal. */
export class FaviconsPage extends SettingPage {
    private section: FaviconsSection | null = null;

    constructor(private app: App, private plugin: TypifyPlugin) {
        super();
        this.title = t('favicon_manager_title');
    }

    display(): void {
        this.containerEl.addClass('typify-favicons-page');
        this.section ??= new FaviconsSection(this.app, this.plugin, this.containerEl);
        this.section.display();
    }

    hide(): void {
        this.section?.dispose();
        this.section = null;
        this.containerEl.empty();
        this.containerEl.removeClass('typify-favicons-page');
        super.hide();
    }
}
