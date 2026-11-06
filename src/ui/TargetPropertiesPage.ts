import { ButtonComponent, Notice, type SettingDefinitionPage, TextComponent } from 'obsidian';
import type TypifyPlugin from '../main';
import { t } from '../lang/helpers';
import { addProperty, getAllPropertyNames, parseTargetProperties, removeProperty } from '../utils/property-helpers';
import { PropertySuggest } from './property-suggest';

export function createTargetPropertiesPage(plugin: TypifyPlugin, refresh: () => void): SettingDefinitionPage {
    function save(operation: Promise<void>): void {
        refresh();
        void operation.catch(() => { new Notice(t('target_properties_save_error')); });
    }

    return {
        type: 'page',
        name: t('target_properties_manage'),
        items: [
            {
                name: t('target_properties_add'),
                searchable: false,
                render: setting => {
                    setting.settingEl.addClass('typify-target-properties-add');
                    const row = setting.controlEl.createDiv({ cls: 'typify-target-property-input-row' });
                    const input = new TextComponent(row).setPlaceholder(t('target_properties_placeholder'));
                    const label = t('target_properties_add');
                    input.inputEl.setAttribute('aria-label', label);
                    input.inputEl.spellcheck = false;
                    const suggest = new PropertySuggest(plugin.app, input.inputEl, () => getAllPropertyNames(plugin.app, plugin));
                    const add = (value: string) => {
                        const property = value.trim();
                        if (!property) return;
                        if (property.includes(',')) {
                            new Notice(t('target_properties_invalid'));
                            return;
                        }
                        suggest.close();
                        input.setValue('');
                        save(addProperty(plugin, property));
                    };
                    const submit = new ButtonComponent(row).setIcon('plus')
                        .setTooltip(label).onClick(() => { add(input.getValue()); });
                    submit.buttonEl.addClass('clickable-icon');
                    submit.buttonEl.setAttribute('aria-label', label);
                    suggest.onSelect(add);
                    input.inputEl.addEventListener('keydown', event => {
                        if (event.key === 'Enter' && !event.defaultPrevented && !event.isComposing) {
                            event.preventDefault();
                            add(input.getValue());
                        }
                    });
                    return () => { suggest.close(); };
                }
            },
            {
                type: 'list',
                cls: 'typify-target-properties-list',
                heading: t('target_properties_list'),
                emptyState: t('target_properties_empty'),
                search: {
                    placeholder: t('target_properties_search'),
                    match: (item, query) => item.name.toLowerCase().includes(query.trim().toLowerCase())
                },
                get items() {
                    return parseTargetProperties(plugin.settings.targetProperty).map(name => ({ name }));
                },
                onDelete: index => {
                    const property = parseTargetProperties(plugin.settings.targetProperty)[index];
                    if (property !== undefined) save(removeProperty(plugin, property));
                }
            }
        ]
    };
}
