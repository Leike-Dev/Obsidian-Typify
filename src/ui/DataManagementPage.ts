import { ButtonComponent, Notice, Setting, SettingGroup, SettingPage, TextAreaComponent } from 'obsidian';
import type TypifyPlugin from '../main';
import { t, type TranslationKey } from '../lang/helpers';
import { createDiagnosticReport, DIAGNOSTIC_CONTEXTS } from '../utils/diagnostic-report';
import { exportSettings, importSettings } from '../utils/settings-transfer';

const DATA_TABS = [
    { id: 'export', label: 'export_button' },
    { id: 'import', label: 'import_button' },
    { id: 'diagnostic', label: 'diagnostic_title' }
] as const;
type DataTab = typeof DATA_TABS[number]['id'];
let nextPageId = 0;

export class DataManagementPage extends SettingPage {
    private readonly id = ++nextPageId;
    private activeTab: DataTab = 'export';
    private importDraft = '';
    private diagnosticReport = '';
    private diagnosticContext = '';
    private refreshDiagnostic?: () => void;
    private importing = false;

    constructor(private plugin: TypifyPlugin, private onImport: () => void) {
        super();
        this.title = t('section_data_management_title');
    }

    display(): void {
        this.containerEl.empty();
        this.containerEl.addClass('typify-data-page');
        const header = this.containerEl.createDiv({ cls: 'typify-information-header' });
        const nav = header.createDiv({
            cls: 'typify-information-tabs',
            attr: { role: 'tablist', 'aria-label': this.title }
        });
        const views = new Map<DataTab, { button: HTMLButtonElement; panel: HTMLElement }>();
        let exportInput: TextAreaComponent | undefined;

        const activate = (tab: DataTab) => {
            this.activeTab = tab;
            views.forEach(({ button, panel }, key) => {
                const selected = key === tab;
                button.setAttribute('aria-selected', String(selected));
                button.tabIndex = selected ? 0 : -1;
                panel.hidden = !selected;
            });
            if (tab === 'export') exportInput?.setValue(exportSettings(this.plugin));
        };

        for (const { id, label } of DATA_TABS) {
            const tabId = `typify-data-${String(this.id)}-${id}`;
            const button = new ButtonComponent(nav).setButtonText(t(label))
                .onClick(() => { activate(id); }).buttonEl;
            button.addClass('typify-information-tab');
            button.id = tabId;
            button.setAttribute('role', 'tab');
            button.setAttribute('aria-controls', `${tabId}-panel`);
            const panel = this.containerEl.createDiv({
                cls: `typify-data-panel typify-data-${id}`,
                attr: { role: 'tabpanel', id: `${tabId}-panel`, 'aria-labelledby': tabId }
            });
            views.set(id, { button, panel });
            if (id === 'export') exportInput = this.renderExport(panel);
            else if (id === 'import') this.renderImport(panel);
            else this.renderDiagnostic(panel);
        }

        nav.addEventListener('keydown', event => {
            const current = DATA_TABS.findIndex(tab => tab.id === this.activeTab);
            const size = DATA_TABS.length;
            const next = event.key === 'ArrowRight' ? DATA_TABS[(current + 1) % size]
                : event.key === 'ArrowLeft' ? DATA_TABS[(current + size - 1) % size]
                : event.key === 'Home' ? DATA_TABS[0]
                : event.key === 'End' ? DATA_TABS[size - 1] : undefined;
            if (!next) return;
            event.preventDefault();
            activate(next.id);
            views.get(next.id)?.button.focus();
        });
        activate(this.activeTab);
    }

    hide(): void {
        this.importDraft = '';
        this.diagnosticReport = '';
        this.diagnosticContext = '';
        this.refreshDiagnostic = undefined;
        this.containerEl.empty();
        this.containerEl.removeClass('typify-data-page');
        super.hide();
    }

    private form(panel: HTMLElement, title: TranslationKey, desc: TranslationKey, readOnly: boolean) {
        const group = new SettingGroup(panel);
        const setting = new Setting(group.listEl).setName(t(title)).setDesc(t(desc));
        const field = new Setting(group.listEl);
        field.settingEl.empty();
        const input = new TextAreaComponent(field.settingEl);
        input.inputEl.addClass('typify-data-textarea');
        input.inputEl.setAttribute('aria-label', t(title));
        input.inputEl.readOnly = readOnly;
        return { group, setting, input };
    }

    private renderExport(panel: HTMLElement): TextAreaComponent {
        const { setting, input } = this.form(panel, 'export_title', 'export_desc', true);
        this.copyButton(setting, input, 'copy_clipboard_success', 'export_error');
        return input;
    }

    private renderImport(panel: HTMLElement): void {
        const { setting, input } = this.form(panel, 'import_title', 'import_desc', false);
        input.setPlaceholder(t('import_paste_placeholder')).setValue(this.importDraft)
            .onChange(value => { this.importDraft = value; });
        const button = new ButtonComponent(setting.controlEl).setButtonText(t('import_button')).setCta();
        button.onClick(async () => {
            if (this.importing) return;
            this.importing = true;
            button.setDisabled(true);
            input.setDisabled(true);
            let imported: boolean;
            try {
                imported = await importSettings(this.plugin, input.getValue());
            } catch {
                new Notice(t('import_apply_error'));
                return;
            } finally {
                this.importing = false;
                button.setDisabled(false);
                input.setDisabled(false);
            }
            if (!imported) return;
            this.importDraft = '';
            input.setValue('');
            if (this.diagnosticReport) this.refreshDiagnostic?.();
            this.onImport();
        });
    }

    private renderDiagnostic(panel: HTMLElement): void {
        const { group, setting, input } = this.form(panel, 'diagnostic_title', 'diagnostic_desc', true);
        const showReport = () => {
            input.setValue(this.diagnosticReport);
            input.inputEl.rows = this.diagnosticReport.split('\n').length;
        };
        showReport();
        const generate = new ButtonComponent(setting.controlEl).setButtonText(t('diagnostic_generate')).setCta();
        const copy = this.copyButton(setting, input, 'diagnostic_copied', 'diagnostic_copy_error')
            .setDisabled(!this.diagnosticReport);
        const generateReport = () => {
            const classes = input.inputEl.ownerDocument.body.classList;
            const appearance = classes.contains('theme-dark') ? 'dark'
                : classes.contains('theme-light') ? 'light' : 'unknown';
            this.diagnosticReport = createDiagnosticReport(
                this.plugin.manifest.version, this.plugin.settings, appearance, this.diagnosticContext
            );
            showReport();
            copy.setDisabled(false);
        };
        generate.onClick(generateReport);
        this.refreshDiagnostic = generateReport;

        const context = new Setting(group.listEl)
            .setClass('typify-data-context')
            .setName(t('diagnostic_context_prompt'));
        context.addDropdown(dropdown => {
            dropdown.selectEl.setAttribute('aria-label', t('diagnostic_context_prompt'));
            dropdown.addOption('', t('diagnostic_context_none'));
            for (const { id, label } of DIAGNOSTIC_CONTEXTS) dropdown.addOption(id, t(label));
            dropdown.setValue(this.diagnosticContext).onChange(value => {
                this.diagnosticContext = value;
                if (this.diagnosticReport) generateReport();
            });
        });
        setting.settingEl.after(context.settingEl);
    }

    private copyButton(setting: Setting, input: TextAreaComponent, success: TranslationKey, failure: TranslationKey): ButtonComponent {
        const label = t('copy_clipboard_button');
        const button = new ButtonComponent(setting.controlEl).setIcon('copy').setTooltip(label).onClick(async () => {
            try {
                const clipboard = input.inputEl.ownerDocument.defaultView?.navigator.clipboard;
                if (!clipboard) {
                    new Notice(t(failure));
                    return;
                }
                await clipboard.writeText(input.getValue());
                new Notice(t(success));
            } catch {
                new Notice(t(failure));
            }
        });
        button.buttonEl.addClass('clickable-icon');
        button.buttonEl.setAttribute('aria-label', label);
        return button;
    }
}
