export const en = {
    'section_data_management_title': 'Data management',

    // Commands & Context Menus
    'command_create_style': 'Create style',
    'command_manage_styles': 'Manage styles',
    'command_manage_favicons': 'Manage favicons',
    'command_plugin_notices': 'Plugin notices',
    'context_create_link_style': 'Create style for this link',
    'context_edit_link_style': 'Edit style for this link',

    // Target Property
    'target_property_title': 'Target property',
    'target_property_desc': 'The property name(s) to apply styles to (e.g., "status", "priority")',
    'target_property_placeholder': 'Type a property, then select to add',
    'target_properties_manage': 'Manage properties',
    'target_properties_add': 'Add property',
    'target_properties_list': 'Added properties',
    'target_properties_empty': 'No properties added.',
    'target_properties_remove': 'Remove {property}',
    'target_properties_more': '{count} more properties',
    'target_properties_save_error': 'Could not save properties.',
    'target_properties_invalid': 'Add one property at a time, without commas.',
    'target_properties_placeholder': 'Property name',
    'target_properties_search': 'Search properties',

    // Create Style
    'add_status_title': 'Create a new style',
    'add_status_desc': 'Define custom colors and icons for your tags.',

    // Styles List
    'new_status_name': 'New style',

    // Style Controls
    'group_design_title': 'Appearance',
    'group_behavior_title': 'Behavior',
    'group_preview_title': 'Preview',
    'status_name_title': 'Style name',
    'status_name_desc': 'Identifies the style in the style list. Also serves as the display text for associated links when that feature is enabled.',
    'style_value_title': 'Value to style',
    'style_value_desc': 'The property value that will receive this style. If left empty, the style name will be used when saving.',
    'base_color_title': 'Base color',
    'base_color_desc': 'Defines the color used to generate the style\'s visual variations.',
    'icon_title': 'Icon',
    'icon_desc': 'Icon displayed next to values and links that use this style.',
    'add_icon_tooltip': 'Choose icon',
    'remove_icon_tooltip': 'Remove icon',
    'applies_to_title': 'Applies to',
    'applies_to_desc': 'Limits the style to a specific property or applies it to all target properties.',
    'applies_to_all_option': 'All properties',
    'catch_all_title': 'Apply to all values',
    'catch_all_desc': 'Choose a specific property first. Uses this style for values without a more specific style; the associated link still matches separately.',

    // Delete
    'delete_button': 'Delete style',
    'duplicate_style': 'Duplicate style',
    'copy_suffix': 'copy',

    // Icon Picker
    'icon_picker_placeholder': 'Type to search icons...',
    'icon_picker_navigate': 'Navigate',
    'icon_picker_select': 'Select',
    'icon_picker_close': 'Close',

    // Export/Import
    'export_title': 'Export settings',
    'export_desc': 'Copy your style settings to share or back up.',
    'export_button': 'Export',
    'import_title': 'Import settings',
    'import_desc': 'Paste a previously exported JSON to restore your styles.',
    'import_button': 'Import',
    'import_success': 'Styles imported successfully!',
    'import_error': 'Error importing styles. Invalid file format.',

    // Custom Icons
    'custom_icons_toggle_title': 'Custom icons',
    'custom_icons_toggle_desc': 'Enable custom SVG icons in the plugin.',
    'custom_icons_loaded': '{count} custom icon(s) loaded successfully!',
    'custom_icons_empty': 'No SVG files found in the icons/ folder. Add .svg files and enable again.',
    'custom_icons_error': 'Error loading custom icons.',
    'custom_icons_missing': '{count} custom icon(s) not found: {names}.',

    // Custom Images
    'custom_images_oversized': '{count} image(s) skipped (exceeds 50KB limit): {names}',
    'custom_images_missing': '{count} image(s) not found in img/ folder: {names}.',

    // Export Messages
    'export_error': 'Failed to export settings.',

    // Export/Import Modals
    'export_modal_title': 'Export settings',
    'copy_clipboard_button': 'Copy to clipboard',
    'copy_clipboard_success': 'Settings copied to clipboard!',
    'import_modal_title': 'Import settings',
    'import_paste_placeholder': 'Paste your JSON configuration here...',
    'import_empty_notice': 'Please paste your configuration first.',
    'import_invalid_json': 'Invalid JSON format. Check your data and try again.',
    'import_no_valid_styles': 'No valid styles found in the imported data.',
    'import_partial_success': '{imported} style(s) imported. {skipped} invalid style(s) were skipped.',

    // Styles Management
    'section_styles_title': 'Styles',
    'manage_styles_title': 'Manage styles',
    'manage_styles_desc': 'Edit, reorder, or delete your status styles.',

    // Create Style Modal
    'create_style_title': 'Create style',
    'status_name_placeholder': 'Enter style name...',
    'style_value_placeholder': 'Enter the value as it appears in the property...',
    'save_button': 'Save',
    'cancel_button': 'Cancel',
    'style_name_required': 'Style name is required.',
    'shape_color_required': 'Please select a shape and color mode.',
    'style_saved': 'Style "{name}" saved!',
    'style_duplicate': 'A style with the same name or matching value already exists for this property.',
    'style_overlap_warning': 'A style with the same name or matching value also covers another scope. The more specific style takes priority.',

    // Style Manager Modal
    'manage_styles_modal_title': 'Manage styles',
    'manage_styles_search': 'Search...',
    'manage_styles_count': '{count} style(s)',
    'manage_styles_empty': 'No styles created yet.',
    'manage_styles_no_results': 'No styles match your search.',
    'sort_recent': 'Recent',
    'sort_alpha': 'Alphabetical',
    'sort_icon': 'Icon',
    'sort_hasicon': 'With icon',
    'sort_noicon': 'No icon',
    'sort_icon_lucide': 'Lucide',
    'sort_icon_emoji': 'Emoji',
    'sort_icon_custom': 'Custom',
    'sort_icon_img': 'Image',
    'sort_colormode': 'Fill mode',
    'sort_link': 'Link',
    'sort_hasurl': 'With link',
    'sort_nourl': 'No link',
    'manage_styles_sort_label': 'Sort',
    'manage_styles_filter_label': 'Filters',
    'delete_style_confirm': 'Delete "{name}"?',
    'style_deleted': 'Style "{name}" deleted.',
    'confirm_button': 'Confirm',
    'scope_all': 'Any property',
    'scope_show_all': 'Show all',
    'batch_create_detected_before': 'Found {count} unstyled value(s) for this property. ',
    'batch_create_detected_action': 'Create them all',
    'batch_create_detected_after': '?',
    'batch_create_already_global_before': 'Note: ',
    'batch_create_already_global_after': ' already exist as global styles.',
    'batch_create_all_global_before': 'Note: ',
    'batch_create_all_global_after': ' already exist as global styles. No batch creation needed.',
    'batch_create_too_many': 'Found {count} values for this property (exceeds the limit of 50 for batch creation).',
    'batch_create_confirm_desc': 'Styles will be created for the following values: {values}',
    'batch_create_success': '{count} style(s) created in batch.',

    // Shape
    'shape_title': 'Shape',
    'shape_pill': 'Pill',
    'shape_rectangle': 'Rectangle',
    'shape_flat': 'Flat',

    // Tabs
    'tab_icons': 'Icons',
    'tab_emoji': 'Emojis',
    'tab_custom': 'SVGs',
    'tab_images': 'Images',

    // Color Mode
    'color_mode_title': 'Color mode',
    'color_mode_subtle': 'Subtle',
    'color_mode_solid': 'Solid',
    'color_mode_simple': 'Outline',

    // Edit Style
    'edit_style_title': 'Edit style',
    'style_updated': 'Style "{name}" updated!',

    // Hide Remove Button
    'hide_remove_button_title': 'Hide "x" button on tags',
    'hide_remove_button_desc': 'Hides the remove icon for a cleaner and more discreet look.',
    'hide_remove_button_hover_title': 'Reveal remove button on hover',
    'hide_remove_button_hover_desc': 'If enabled, the remove button will appear when you hover over the tag.',
    'hide_remove_button_none': 'None (default)',
    'hide_remove_button_properties': 'Only in Properties',
    'hide_remove_button_bases': 'Only in Bases',
    'hide_remove_button_both': 'In both',

    // Link Styles
    'link_styles_toggle_title': 'Associated links',
    'link_styles_toggle_desc': 'Replaces URLs in pills with the style name, keeping the native link click behavior.',
    'link_url_title': 'Associated link',
    'link_url_desc': 'Optional URL matched separately from the property value. With associated links enabled, matching links show the style name and remain clickable.',
    'link_url_placeholder': 'Enter a URL\u2026',
    'prefix_match_title': 'Prefix match',
    'prefix_match_desc': 'Applies the style to any URL that starts with the address in "Associated link", ignoring letter case.',

    // UI Components
    'ui_components_title': 'Other styles',
    'ui_components_desc': 'Enable or disable visual components for the tags.',

    // Experimental / Palette
    'section_experimental_title': 'Experimental',
    'experimental_tag': 'Experimental',
    'custom_palette_toggle_title': 'Custom color palette',
    'custom_palette_toggle_desc': 'Enables the palette manager (below) and adds color shortcuts when creating styles.',
    'palette_title': 'Color palette',
    'palette_manager_desc': 'Add, remove or automatically generate color combinations to use in your styles.',
    'palette_your_colors': 'My colors',
    'palette_saved_count': 'Saved colors: {count} / {max}',
    'palette_max_reached': 'Maximum of {max} colors reached.',
    'palette_harmony_heading': 'Generate palette',
    'palette_harmony_analogous': 'Analogous',
    'palette_harmony_complementary': 'Complementary',
    'palette_harmony_shades': 'Shades',
    'palette_harmony_random': 'Random',
    'palette_clear_tooltip': 'Clear all',
    'palette_add_color_aria': 'Add color',
    'palette_color_copied': 'Color copied!',
    'palette_copy_aria': 'Copy',
    'palette_remove_aria': 'Remove',
    'palette_add_to_palette_aria': 'Add to palette',
    'palette_regenerate_aria': 'Regenerate',

    // Favicons
    'favicon_manager_title': 'Manage favicons',
    'favicon_manager_desc': 'Manage, refresh or remove downloaded and cached favicons.',
    'favicon_manager_toggle_desc': 'Enable automatic favicon fetching and management for your associated links.',
    'favicon_refresh_all': 'Refresh all',
    'favicon_refreshing': 'Refreshing...',
    'favicon_refresh_success': '{count} favicon(s) refreshed.',
    'favicon_refresh_partial': '{count} favicon(s) refreshed. {failed} failed.',
    'favicon_provider_direct': 'Direct search',
    'favicon_provider_google': 'Google',
    'favicon_provider_duckduckgo': 'DuckDuckGo',
    'favicon_provider_heading': 'Favicon provider',
    'favicon_search_placeholder': 'Search domain...',
    'favicon_meta_saved': 'Saved {days} {day_word} ago · {size}KB',
    'favicon_meta_today': 'Saved today · {size}KB',
    'favicon_meta_outdated': 'May be outdated · 30+ days',
    'favicon_meta_failed': 'Failed to download',
    'day_singular': 'day',
    'day_plural': 'days',
    'favicon_retry': 'Retry',
    'favicon_remove': 'Remove from cache',
    'favicon_empty_cache': 'No favicons in cache.',
    'favicon_no_results': 'No domains found.',
    'favicon_fetch_tooltip': 'Fetch favicon',
    'favicon_invalid_url': 'Invalid or incomplete URL.',
    'favicon_fetch_failed': 'Failed to fetch favicon for {domain}',

    // Changelog
    'information_more_news': 'Show {count} more changes',
    'information_more_notices': 'Show {count} more notices',
    'information_show_less': 'Show less',
    'information_title': 'News and notices',
    'information_desc': 'Updates and information about Typify features.',
    'information_tab_news': 'News',
    'information_tab_notices': 'Notices',
    'information_mark_read': 'Mark news as read',
    'information_read': 'News read',
    'changelog_tab_all': 'All',
    'changelog_badge_new': 'New',
    'btn_github': 'View on GitHub',
    'group_new': 'New features',
    'group_imp': 'Improvements',
    'group_fix': 'Fixes',
    'group_brk': 'Breaking changes',
    'changelog_error': 'Could not load update history.',

    // Plugin Notices
    'notices_empty': 'No notices at the moment.',
    'notice_internet_title': 'Internet connection',
    'notice_internet_desc': 'To fetch site favicons, this plugin needs internet access. The domain of the links you use in the associated links option is sent to an external service (like Google or DuckDuckGo) exclusively to locate the corresponding favicon.',
    'notice_favicon_title': 'Favicon providers',
    'notice_favicon_desc': 'Google: best coverage, best results. DuckDuckGo: privacy, variable quality. Direct fetch: often blocked by CORS, dubious quality.',
    'notice_custom_icons_title': 'Custom icons',
    'notice_custom_icons_desc': 'Place .svg files up to 100 KB in icons/ in the plugin directory.',
    'notice_cache_title': 'Local cache active',
    'notice_cache_desc': 'When a favicon is successfully downloaded, it is saved permanently on your machine. The plugin will no longer send the domain to the internet when you visit the same site again, unless you wish to update the favicon.',

    // Static Tips / Usage Tips
    'notice_usage_list_title': 'List property',
    'notice_usage_list_desc': 'The style effect is only applied to List-type properties in Obsidian.',
    'notice_usage_case_title': 'Case-insensitive matching',
    'notice_usage_case_desc': 'Matching property names, values to style, and associated link URLs ignores letter case. For example, `Status` and `status` are the same property.',
    'notice_usage_priority_title': 'Scope priority',
    'notice_usage_priority_desc': 'When two styles match the same exact value, one in "All properties" and another in a specific property, the property-specific style takes priority. The styles can have different names.',
    'notice_usage_multiple_title': 'Multiple target properties',
    'notice_usage_multiple_desc': 'You can target more than one property. Just add a comma between the options. Example: `Status, Priority`.',
    'notice_custom_images_title': 'Custom images',
    'notice_custom_images_desc': 'Place your image files (PNG, JPG, etc.) up to 50KB in the img/ folder in the plugin directory.',
    'notice_usage_prefix_title': 'Prefix match',
    'notice_usage_prefix_desc': 'Applies the style to URLs that start with the address in "Associated link", ignoring letter case.',

    // Notices Tabs
    'notices_tab_all': 'All notices',
    'notices_tab_warning': 'Warning',
    'notices_tab_info': 'Info',
    'notices_tab_system': 'System'
};
