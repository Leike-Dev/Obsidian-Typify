import { SettingPage } from 'obsidian';
import type TypifyPlugin from '../main';
import { t } from '../lang/helpers';
import { InformationSection } from './InformationSection';

export class InformationPage extends SettingPage {
    private section: InformationSection | null = null;

    constructor(private plugin: TypifyPlugin) {
        super();
        this.title = t('information_title');
    }

    display(): void {
        this.section ??= new InformationSection(this.plugin, this.containerEl);
        this.section.display();
    }

    hide(): void {
        this.section?.dispose();
        this.section = null;
        super.hide();
    }
}
