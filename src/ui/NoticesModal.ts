import { App, Modal } from 'obsidian';
import type TypifyPlugin from '../main';
import { t } from '../lang/helpers';
import { InformationSection } from './InformationSection';

/** Retains the existing command and shortcut, opening the notices tab. */
export class NoticesModal extends Modal {
    private section: InformationSection | null = null;

    constructor(app: App, private plugin: TypifyPlugin) { super(app); }

    onOpen(): void {
        this.setTitle(t('information_title'));
        this.section = new InformationSection(this.plugin, this.contentEl, 'notices');
        this.section.display();
    }

    onClose(): void {
        this.section?.dispose();
        this.section = null;
    }
}
