import { App, SettingPage } from 'obsidian';
import type TypifyPlugin from '../main';
import { t } from '../lang/helpers';
import { StyleEditorForm } from './StyleEditorForm';

/** Native settings host. Back discards the draft; only Save creates a style. */
export class StyleEditorPage extends SettingPage {
    private form: StyleEditorForm | null = null;

    constructor(private app: App, private plugin: TypifyPlugin) {
        super();
        this.title = t('create_style_title');
    }

    display(): void {
        // Preserve the in-memory draft if Obsidian redraws this open page.
        this.form ??= new StyleEditorForm(this.app, this.plugin, () => {
            this.form?.dispose();
            this.form = null;
            this.display();
        });
        this.form.render(this.containerEl);
    }

    hide(): void {
        this.form?.dispose();
        this.form = null;
        this.containerEl.empty();
        this.containerEl.removeClass('typify-editor-modal', 'typify-editor-form');
        super.hide();
    }
}
