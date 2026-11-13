// ============================================================================
// STYLE DELETE CONFIRMATION — Inline confirmation for deleting a style
// ============================================================================

import { ButtonComponent } from 'obsidian';
import { t } from '../../lang/helpers';

/** Temporarily replaces the row content with its delete confirmation. */
export function showDeleteConfirmation(
    itemEl: HTMLElement,
    styleName: string,
    trigger: HTMLElement,
    onConfirm: () => void
): () => void {
    const message = t('delete_style_confirm').replace('{name}', () => styleName);
    itemEl.addClass('typify-manager-confirming');
    const confirmEl = itemEl.createDiv({
        cls: 'typify-manager-confirm',
        attr: { role: 'group', 'aria-label': message },
    });
    confirmEl.createSpan({
        text: message,
        cls: 'typify-manager-confirm-text'
    });

    const dismiss = () => {
        confirmEl.remove();
        itemEl.removeClass('typify-manager-confirming');
    };
    const cancel = () => {
        dismiss();
        trigger.focus();
    };

    const btnGroup = confirmEl.createDiv({ cls: 'typify-manager-confirm-btns' });
    const cancelButton = new ButtonComponent(btnGroup)
        .setButtonText(t('cancel_button'))
        .onClick(cancel);

    new ButtonComponent(btnGroup)
        .setButtonText(t('delete_button'))
        .setDestructive()
        .setCta()
        .onClick(onConfirm);

    confirmEl.addEventListener('keydown', event => {
        if (event.key !== 'Escape') return;
        event.preventDefault();
        event.stopPropagation();
        cancel();
    });
    cancelButton.buttonEl.focus();
    return dismiss;
}
