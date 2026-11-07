import { App, ButtonComponent, Modal, Notice, Setting, TextComponent } from 'obsidian';
import { t } from '../lang/helpers';

/** Collects a name for creating or renaming a saved palette. */
export class PaletteNameModal extends Modal {
    constructor(app: App, private heading: string, private initialName: string, private onSave: (name: string) => boolean) {
        super(app);
    }

    onOpen(): void {
        this.setTitle(this.heading);
        const setting = new Setting(this.contentEl).setName(t('palette_name'));
        const input = new TextComponent(setting.controlEl).setValue(this.initialName).setPlaceholder(t('palette_name'));
        input.inputEl.setAttribute('aria-label', t('palette_name'));
        const save = () => {
            const name = input.getValue().trim();
            if (!name) {
                new Notice(t('palette_name_required'));
                input.inputEl.focus();
                return;
            }
            if (this.onSave(name)) this.close();
        };
        const actions = this.contentEl.createDiv({ cls: 'modal-button-container' });
        new ButtonComponent(actions).setButtonText(t('cancel_button')).onClick(() => { this.close(); });
        new ButtonComponent(actions).setButtonText(t('save_button')).setCta().onClick(save);
        input.inputEl.addEventListener('keydown', event => {
            if (event.key === 'Enter' && !event.isComposing) { event.preventDefault(); save(); }
        });
        input.inputEl.focus();
        input.inputEl.select();
    }

    onClose(): void { this.contentEl.empty(); }
}
