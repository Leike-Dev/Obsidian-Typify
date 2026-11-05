import changelogEn from '../../changelogs/en.md';
import changelogPt from '../../changelogs/pt-br.md';
import changelogEs from '../../changelogs/es.md';
import changelogFr from '../../changelogs/fr.md';
import changelogZh from '../../changelogs/zh-cn.md';
import type { CustomStatusIconsSettings } from '../types';
import { locale, t, type TranslationKey } from '../lang/helpers';
import { parseChangelog } from './changelog-parser';

export const NOTICE_TYPES = ['warning', 'info', 'system'] as const;
export type NoticeType = typeof NOTICE_TYPES[number];
export const NOTICE_TAB_KEYS = {
    warning: 'notices_tab_warning', info: 'notices_tab_info', system: 'notices_tab_system',
} satisfies Record<NoticeType, TranslationKey>;

export interface NoticeItem { type: NoticeType; icon: string; title: string; desc: string }

export function getLatestChangelog() {
    const language = locale.toLowerCase();
    const text = language.startsWith('pt') ? changelogPt
        : language.startsWith('es') ? changelogEs
        : language.startsWith('fr') ? changelogFr
        : language.startsWith('zh') ? changelogZh : changelogEn;
    return parseChangelog(text)[0];
}

export function getActiveNotices(settings: CustomStatusIconsSettings): NoticeItem[] {
    const notices: NoticeItem[] = [];
    const add = (type: NoticeType, icon: string, title: TranslationKey, desc: TranslationKey) => {
        notices.push({ type, icon, title: t(title), desc: t(desc) });
    };
    if (settings.enableFavicons) {
        add('warning', 'megaphone', 'notice_internet_title', 'notice_internet_desc');
        add('info', 'globe', 'notice_favicon_title', 'notice_favicon_desc');
    }
    if (settings.enableCustomIcons) add('info', 'info', 'notice_custom_icons_title', 'notice_custom_icons_desc');
    if (settings.enableFavicons) add('system', 'database', 'notice_cache_title', 'notice_cache_desc');
    add('info', 'list', 'notice_usage_list_title', 'notice_usage_list_desc');
    add('info', 'case-sensitive', 'notice_usage_case_title', 'notice_usage_case_desc');
    add('info', 'layers', 'notice_usage_priority_title', 'notice_usage_priority_desc');
    add('info', 'tags', 'notice_usage_multiple_title', 'notice_usage_multiple_desc');
    add('info', 'image', 'notice_custom_images_title', 'notice_custom_images_desc');
    add('info', 'search', 'notice_usage_prefix_title', 'notice_usage_prefix_desc');
    return notices;
}
