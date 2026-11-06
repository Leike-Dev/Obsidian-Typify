export const es = {
    'section_data_management_title': 'Gestión de datos',

    // Comandos y Menús contextuales
    'command_create_style': 'Crear estilo',
    'command_manage_styles': 'Gestionar estilos',
    'command_manage_favicons': 'Gestionar favicons',
    'command_plugin_notices': 'Avisos del plugin',
    'context_create_link_style': 'Crear estilo para este enlace',
    'context_edit_link_style': 'Editar estilo de este enlace',

    // Propiedad Objetivo
    'target_property_title': 'Propiedad objetivo',
    'target_property_desc': 'Nombre(s) de propiedad(es) a las que aplicar estilos (ej: "status", "priority")',
    'target_property_placeholder': 'Propiedad',
    'target_properties_manage': 'Gestionar propiedades',
    'target_properties_add': 'Añadir propiedad',
    'target_properties_list': 'Propiedades añadidas',
    'target_properties_empty': 'No se han añadido propiedades.',
    'target_properties_remove': 'Eliminar {property}',
    'target_properties_more': '{count} propiedades más',
    'target_properties_save_error': 'No se pudieron guardar las propiedades.',
    'target_properties_invalid': 'Añade una propiedad a la vez, sin comas.',
    'target_properties_placeholder': 'Nombre de la propiedad',
    'target_properties_search': 'Buscar propiedades',

    // Crear Estilo
    'add_status_title': 'Crear un nuevo estilo',
    'add_status_desc': 'Define colores e íconos personalizados para tus etiquetas.',

    // Lista de Estilos
    'new_status_name': 'Nuevo estilo',

    // Controles de Estilo
    'status_name_title': 'Nombre del estilo',
    'status_name_desc': 'Identifica el estilo en la lista de estilos. También es el texto que se muestra en los enlaces asociados cuando esta función está activada.',
    'style_value_title': 'Valor que se estiliza',
    'style_value_desc': 'Valor de la propiedad que recibirá el estilo. Si se deja vacío, se usará el nombre del estilo al guardar.',
    'base_color_title': 'Color base',
    'base_color_desc': 'Define el color utilizado para generar las variaciones visuales del estilo.',
    'icon_title': 'Ícono',
    'icon_desc': 'Ícono que se muestra junto a los valores y enlaces que usan este estilo.',
    'add_icon_tooltip': 'Elegir ícono',
    'remove_icon_tooltip': 'Quitar ícono',
    'applies_to_title': 'Aplica a',
    'applies_to_desc': 'Limita el estilo a una propiedad específica o lo aplica a todas las propiedades objetivo.',
    'applies_to_all_option': 'Todas las propiedades',
    'catch_all_title': 'Aplicar a todos los valores',
    'catch_all_desc': 'Selecciona primero una propiedad concreta. Aplica este estilo a los valores sin otro más específico; el enlace asociado sigue siendo independiente.',

    // Eliminar
    'delete_button': 'Eliminar estilo',
    'duplicate_style': 'Duplicar estilo',
    'copy_suffix': 'copia',

    // Selector de Íconos
    'icon_picker_placeholder': 'Escribe para buscar íconos...',
    'icon_picker_navigate': 'Navegar',
    'icon_picker_select': 'Seleccionar',
    'icon_picker_close': 'Cerrar',

    // Exportar/Importar
    'export_title': 'Exportar configuración',
    'export_desc': 'Copia tu configuración de estilos para compartir o respaldar.',
    'export_button': 'Exportar',
    'import_title': 'Importar configuración',
    'import_desc': 'Pega un JSON exportado previamente para restaurar tus estilos.',
    'import_button': 'Importar',
    'import_success': '¡Estilos importados exitosamente!',
    'import_error': 'Error al importar estilos. Formato de archivo inválido.',

    // Íconos Personalizados
    'custom_icons_toggle_title': 'Íconos personalizados',
    'custom_icons_toggle_desc': 'Habilitar íconos SVG personalizados en el plugin.',
    'custom_icons_loaded': '¡{count} ícono(s) personalizado(s) cargado(s) exitosamente!',
    'custom_icons_empty': 'No se encontraron archivos SVG en la carpeta icons/. Agrega archivos .svg y habilita nuevamente.',
    'custom_icons_error': 'Error al cargar íconos personalizados.',
    'custom_icons_missing': '{count} ícono(s) personalizado(s) no encontrado(s): {names}.',

    // Imágenes Personalizadas
    'custom_images_oversized': '{count} imagen(es) omitida(s) (excede el límite de 50KB): {names}',
    'custom_images_missing': '{count} imagen(es) no encontrada(s) en la carpeta img/: {names}.',

    // Mensajes de Exportación
    'export_error': 'Error al exportar configuración.',

    // Modales de Exportar/Importar
    'export_modal_title': 'Exportar configuración',
    'copy_clipboard_button': 'Copiar al portapapeles',
    'copy_clipboard_success': '¡Configuración copiada al portapapeles!',
    'import_modal_title': 'Importar configuración',
    'import_paste_placeholder': 'Pega tu configuración JSON aquí...',
    'import_empty_notice': 'Pega tu configuración primero.',
    'import_invalid_json': 'Formato JSON inválido. Verifica los datos e intenta de nuevo.',
    'import_no_valid_styles': 'No se encontraron estilos válidos en los datos importados.',
    'import_partial_success': '{imported} estilo(s) importado(s). {skipped} estilo(s) inválido(s) fueron omitidos.',

    // Gestión de Estilos
    'section_styles_title': 'Estilos',
    'manage_styles_title': 'Gestionar estilos',
    'manage_styles_desc': 'Edita, reordena o elimina tus estilos de estado.',

    // Modal Crear Estilo
    'create_style_title': 'Crear estilo',
    'status_name_placeholder': 'Ingresa el nombre del estilo...',
    'style_value_placeholder': 'Ingresa el valor tal como aparece en la propiedad...',
    'save_button': 'Guardar',
    'cancel_button': 'Cancelar',
    'style_name_required': 'El nombre del estilo es obligatorio.',
    'shape_color_required': 'Selecciona una forma y un modo de color.',
    'style_saved': '¡Estilo "{name}" guardado!',
    'style_duplicate': 'Ya existe un estilo con este nombre o valor coincidente para la misma propiedad.',
    'style_overlap_warning': 'Un estilo con el mismo nombre o valor coincidente también cubre otro ámbito. Tiene prioridad el más específico.',

    // Modal Gestor de Estilos
    'manage_styles_modal_title': 'Gestionar estilos',
    'manage_styles_search': 'Buscar...',
    'manage_styles_count': '{count} estilo(s)',
    'manage_styles_empty': 'No se han creado estilos aún.',
    'manage_styles_no_results': 'Ningún estilo coincide con la búsqueda.',
    'sort_recent': 'Reciente',
    'sort_alpha': 'Alfabético',
    'sort_icon': 'Ícono',
    'sort_hasicon': 'Con ícono',
    'sort_noicon': 'Sin ícono',
    'sort_icon_lucide': 'Lucide',
    'sort_icon_emoji': 'Emoji',
    'sort_icon_custom': 'Personalizado',
    'sort_icon_img': 'Imagen',
    'sort_colormode': 'Relleno',
    'sort_link': 'Enlace',
    'sort_hasurl': 'Con enlace',
    'sort_nourl': 'Sin enlace',
    'manage_styles_sort_label': 'Orden',
    'manage_styles_filter_label': 'Filtros',
    'delete_style_confirm': '¿Eliminar "{name}"?',
    'style_deleted': 'Estilo "{name}" eliminado.',
    'confirm_button': 'Confirmar',
    'scope_all': 'General',
    'scope_show_all': 'Mostrar todos',
    'batch_create_detected_before': 'Se encontraron {count} valor(es) sin estilo para esta propiedad. ¿',
    'batch_create_detected_action': 'Crear todos',
    'batch_create_detected_after': '?',
    'batch_create_already_global_before': 'Nota: ',
    'batch_create_already_global_after': ' ya existen como estilos globales.',
    'batch_create_all_global_before': 'Nota: ',
    'batch_create_all_global_after': ' ya existen como estilos globales. No se requiere creación en lote.',
    'batch_create_too_many': 'Se encontraron {count} valores para esta propiedad (excede el límite de 50 para creación en lote).',
    'batch_create_confirm_desc': 'Se crearán estilos para los siguientes valores: {values}',
    'batch_create_success': '{count} estilo(s) creado(s) en lote.',

    // Formato
    'shape_title': 'Forma',
    'shape_pill': 'Píldora',
    'shape_rectangle': 'Rectángulo',
    'shape_flat': 'Plano',

    // Tabs
    'tab_icons': 'Íconos',
    'tab_emoji': 'Emojis',
    'tab_custom': 'SVGs',
    'tab_images': 'Imágenes',

    // Modo de Color
    'color_mode_title': 'Modo de color',
    'color_mode_subtle': 'Sutil',
    'color_mode_solid': 'Sólido',
    'color_mode_simple': 'Contorno',

    // Editar Estilo
    'edit_style_title': 'Editar estilo',
    'style_updated': '¡Estilo "{name}" actualizado!',

    // Hide Remove Button
    'hide_remove_button_title': 'Ocultar botón "x" de las etiquetas',
    'hide_remove_button_desc': 'Oculta el ícono de eliminación para un aspecto más limpio y discreto.',
    'hide_remove_button_hover_title': 'Revelar botón "x" al pasar el ratón',
    'hide_remove_button_hover_desc': 'Si está activado, el botón de eliminación aparecerá cuando pases el ratón sobre la etiqueta.',
    'hide_remove_button_none': 'Ninguno (predeterminado)',
    'hide_remove_button_properties': 'Solo en Propiedades',
    'hide_remove_button_bases': 'Solo en Bases',
    'hide_remove_button_both': 'En ambos',

    // Enlaces Asociados
    'link_styles_toggle_title': 'Enlaces asociados',
    'link_styles_toggle_desc': 'Reemplaza las URL en las píldoras por el nombre del estilo, manteniendo el comportamiento de clic nativo.',
    'link_url_title': 'Enlace asociado',
    'link_url_desc': 'URL opcional, independiente del valor de la propiedad. Con enlaces asociados activados, los enlaces coincidentes muestran el nombre del estilo y siguen siendo clicables.',
    'link_url_placeholder': 'Ingresa una URL\u2026',
    'prefix_match_title': 'Coincidencia por prefijo',
    'prefix_match_desc': 'Aplica el estilo a cualquier URL que comience con la dirección de "Enlace asociado", sin distinguir mayúsculas de minúsculas.',

    // UI Components
    'ui_components_title': 'Otros estilos',
    'ui_components_desc': 'Habilita o deshabilita componentes visuales de las etiquetas.',

    // Experimental / Paleta
    'section_experimental_title': 'Experimental',
    'experimental_tag': 'Experimental',
    'custom_palette_toggle_title': 'Paleta de colores personalizada',
    'custom_palette_toggle_desc': 'Habilita el gestor de paletas (abajo) y añade atajos de color al crear estilos.',
    'palette_title': 'Paleta de colores',
    'palette_manager_desc': 'Añade, elimina o genera combinaciones de colores automáticamente para usar en tus estilos.',
    'palette_your_colors': 'Mis colores',
    'palette_saved_count': 'Colores guardados: {count} / {max}',
    'palette_max_reached': 'Máximo de {max} colores alcanzado.',
    'palette_harmony_heading': 'Generar paleta',
    'palette_harmony_analogous': 'Análogos',
    'palette_harmony_complementary': 'Complementarios',
    'palette_harmony_shades': 'Tonos',
    'palette_harmony_random': 'Aleatorios',
    'palette_clear_tooltip': 'Borrar todo',
    'palette_add_color_aria': 'Añadir color',
    'palette_color_copied': '¡Color copiado!',
    'palette_copy_aria': 'Copiar',
    'palette_remove_aria': 'Eliminar',
    'palette_add_to_palette_aria': 'Añadir a la paleta',
    'palette_regenerate_aria': 'Regenerar',

    // Favicons
    'favicon_manager_title': 'Gestionar favicons',
    'favicon_manager_desc': 'Gestiona, actualiza o elimina los favicons descargados y almacenados en caché.',
    'favicon_manager_toggle_desc': 'Habilita la búsqueda y gestión automática de favicons para tus enlaces asociados.',
    'favicon_refresh_all': 'Actualizar todos',
    'favicon_refreshing': 'Actualizando...',
    'favicon_refresh_success': '{count} favicon(s) actualizado(s).',
    'favicon_refresh_partial': '{count} favicon(s) actualizado(s). {failed} fallaron.',
    'favicon_provider_direct': 'Búsqueda directa',
    'favicon_provider_google': 'Google',
    'favicon_provider_duckduckgo': 'DuckDuckGo',
    'favicon_provider_heading': 'Proveedor de favicon',
    'favicon_search_placeholder': 'Buscar dominio...',
    'favicon_meta_saved': 'Guardado hace {days} {day_word} · {size}KB',
    'favicon_meta_today': 'Guardado hoy · {size}KB',
    'favicon_meta_outdated': 'Puede estar desactualizado · 30+ días',
    'favicon_meta_failed': 'No se pudo descargar',
    'day_singular': 'día',
    'day_plural': 'días',
    'favicon_retry': 'Intentar de nuevo',
    'favicon_remove': 'Eliminar de la caché',
    'favicon_empty_cache': 'No hay favicons en la caché.',
    'favicon_no_results': 'No se encontraron dominios.',
    'favicon_fetch_tooltip': 'Obtener favicon',
    'favicon_invalid_url': 'URL inválida o incompleta.',
    'favicon_fetch_failed': 'Error al descargar el favicon de {domain}',

    // Registro de cambios
    'information_more_news': 'Ver {count} cambios más',
    'information_more_notices': 'Ver {count} avisos más',
    'information_show_less': 'Mostrar menos',
    'information_title': 'Novedades y avisos',
    'information_desc': 'Actualizaciones e información sobre las funciones de Typify.',
    'information_tab_news': 'Novedades',
    'information_tab_notices': 'Avisos',
    'information_mark_read': 'Marcar novedades como leídas',
    'information_read': 'Novedades leídas',
    'changelog_tab_all': 'Todo',
    'changelog_badge_new': 'Nuevo',
    'btn_github': 'Ver en GitHub',
    'group_new': 'Novedades',
    'group_imp': 'Mejoras',
    'group_fix': 'Correcciones',
    'group_brk': 'Cambios incompatibles',
    'changelog_error': 'No se pudo cargar el historial de actualizaciones.',

    // Plugin Notices
    'notices_empty': 'No hay avisos en este momento.',
    'notice_internet_title': 'Conexión a Internet',
    'notice_internet_desc': 'Para buscar los favicons de los sitios, este plugin necesita acceso a internet. El dominio de los enlaces que utilices en la opción de Enlaces asociados se envía a un servicio externo (como Google o DuckDuckGo) exclusivamente para localizar el favicon correspondiente.',
    'notice_favicon_title': 'Proveedores de favicon',
    'notice_favicon_desc': 'Google: mejor cobertura, mejores resultados. DuckDuckGo: privacidad, calidad variable. Búsqueda directa: a menudo bloqueada por CORS, calidad dudosa.',
    'notice_custom_icons_title': 'Íconos personalizados',
    'notice_custom_icons_desc': 'Coloca archivos .svg de hasta 100 KB en icons/ en el directorio del plugin.',
    'notice_cache_title': 'Caché local activa',
    'notice_cache_desc': 'Cuando se descarga con éxito un favicon, se guarda de forma permanente en tu equipo. El plugin no volverá a enviar el dominio a internet en futuras visitas a ese mismo sitio a menos que quieras actualizar el favicon.',

    // Static Tips / Usage Tips
    'notice_usage_list_title': 'Propiedad de lista',
    'notice_usage_list_desc': 'El efecto del estilo solo se aplica a las propiedades de tipo Lista en Obsidian.',
    'notice_usage_case_title': 'Mayúsculas y minúsculas',
    'notice_usage_case_desc': 'La coincidencia de nombres de propiedades, valores que se estilizan y URL de enlaces asociados no distingue entre mayúsculas y minúsculas. Ejemplo: `Status` y `status` son la misma propiedad.',
    'notice_usage_priority_title': 'Prioridad de ámbito',
    'notice_usage_priority_desc': 'Cuando dos estilos coinciden con el mismo valor exacto, uno en "Todas las propiedades" y otro en una propiedad específica, el estilo de esa propiedad tiene prioridad. Los estilos pueden tener nombres distintos.',
    'notice_usage_multiple_title': 'Múltiples propiedades objetivo',
    'notice_usage_multiple_desc': 'Puedes usar más de una propiedad como objetivo. Añade una coma entre las opciones. Ejemplo: `Status, Priority`.',
    'notice_custom_images_title': 'Imágenes personalizadas',
    'notice_custom_images_desc': 'Coloca tus archivos de imagen (PNG, JPG, etc.) de hasta 50KB en la carpeta img/ en el directorio del plugin.',
    'notice_usage_prefix_title': 'Coincidencia por prefijo',
    'notice_usage_prefix_desc': 'Aplica el estilo a las URL que comienzan con la dirección de "Enlace asociado", sin distinguir mayúsculas de minúsculas.',

    // Notices Tabs
    'notices_tab_all': 'Todos los avisos',
    'notices_tab_warning': 'Aviso',
    'notices_tab_info': 'Info',
    'notices_tab_system': 'Sistema',
    'group_design_title': 'Apariencia',
    'group_behavior_title': 'Comportamiento',
    'group_preview_title': 'Vista previa'
};
