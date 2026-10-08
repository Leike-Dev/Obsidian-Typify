import { App, Modal } from 'obsidian';
import type TypifyPlugin from '../main';
import type { StatusStyle } from '../types';
import { StyleEditorForm } from './StyleEditorForm';

/** Modal host retained for commands, context menus, and existing style editing. */
export class StyleEditorModal extends Modal {
    private form: StyleEditorForm;
    private saved = false;

    constructor(
        app: App,
        plugin: TypifyPlugin,
        onSave?: () => void,
        editStyle?: StatusStyle,
        editIndex?: number,
        private onCancel?: () => void,
        initialValues?: Partial<StatusStyle>
    ) {
        super(app);
        this.form = new StyleEditorForm(app, plugin, () => {
            this.saved = true;
            onSave?.();
            this.close();
        }, editStyle, editIndex, () => { this.close(); }, initialValues);
    }

    onOpen(): void {
        this.setTitle(this.form.title);
        this.form.render(this.contentEl);
    }

    onClose(): void {
        this.form.dispose();
        this.contentEl.empty();
        if (!this.saved) this.onCancel?.();
    }
}
