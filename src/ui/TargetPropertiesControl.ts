import { ButtonComponent, Notice, Setting, setTooltip, TextComponent } from 'obsidian';
import type TypifyPlugin from '../main';
import { t } from '../lang/helpers';
import { addProperty, getAllPropertyNames, parseTargetProperties, removeProperty } from '../utils/property-helpers';
import { PropertySuggest } from './property-suggest';

const PREVIEW_LIMIT = 4;

export function renderTargetPropertyPreview(container: HTMLElement, plugin: TypifyPlugin): void {
    container.empty();
    const properties = parseTargetProperties(plugin.settings.targetProperty);
    for (const property of properties.slice(0, PREVIEW_LIMIT)) {
        const chip = container.createSpan({ cls: 'setting-hotkey' });
        chip.createSpan({ text: property });
        const label = t('target_properties_remove').replace('{property}', property);
        const remove = new ButtonComponent(chip).setIcon('x').setTooltip(label).onClick(event => {
            event.stopPropagation();
            const saved = removeProperty(plugin, property);
            renderTargetPropertyPreview(container, plugin);
            void saved.catch(() => { new Notice(t('target_properties_save_error')); });
        });
        remove.buttonEl.addClass('clickable-icon', 'typify-target-property-remove');
        remove.buttonEl.setAttribute('aria-label', label);
    }
    const remaining = properties.length - PREVIEW_LIMIT;
    if (remaining > 0) {
        const badge = container.createSpan({ cls: 'setting-hotkey typify-target-property-overflow', text: `+${String(remaining)}` });
        setTooltip(badge, t('target_properties_more').replace('{count}', String(remaining)));
    }
}

/** Render the quick controls independently of the manager's navigation entry. */
export function renderTargetPropertiesControl(setting: Setting, plugin: TypifyPlugin, openManager: () => void): () => void {
    setting.settingEl.addClass('typify-target-property-setting');
    const wrapper = setting.controlEl.createDiv({ cls: 'typify-target-property-wrapper' });
    const row = wrapper.createDiv({ cls: 'typify-target-property-input-row' });
    const input = new TextComponent(row).setPlaceholder(t('target_property_placeholder'));
    input.inputEl.addClass('typify-target-property-input');
    input.inputEl.spellcheck = false;
    input.inputEl.setAttribute('aria-label', t('target_property_title'));
    const manage = new ButtonComponent(row).setIcon('list').setTooltip(t('target_properties_manage'))
        .onClick(openManager);
    manage.buttonEl.addClass('clickable-icon');
    manage.buttonEl.setAttribute('aria-label', t('target_properties_manage'));
    const chips = wrapper.createDiv({ cls: 'typify-target-property-chips' });

    const suggest = new PropertySuggest(plugin.app, input.inputEl, () => getAllPropertyNames(plugin.app, plugin));
    suggest.onSelect(property => {
        const saved = addProperty(plugin, property);
        input.setValue('');
        renderTargetPropertyPreview(chips, plugin);
        void saved.catch(() => { new Notice(t('target_properties_save_error')); });
    });
    renderTargetPropertyPreview(chips, plugin);
    return () => { suggest.close(); };
}
