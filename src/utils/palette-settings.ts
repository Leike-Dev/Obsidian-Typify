import type { CustomStatusIconsSettings, NamedColorPalette } from '../types';
import { HEX_COLOR_RE } from './style-validator';

export const MAX_PALETTE_COLORS = 15;
export type PaletteSettings = Pick<CustomStatusIconsSettings, 'colorPalettes' | 'activePaletteId'>;

function readColors(value: unknown): string[] {
    return Array.isArray(value)
        ? value.filter((color): color is string => typeof color === 'string' && HEX_COLOR_RE.test(color))
        : [];
}

/** Converts legacy data once, and respects an explicitly empty new palette list. */
export function migratePaletteSettings(data: Record<string, unknown>, defaultName: string): PaletteSettings {
    const colorPalettes: NamedColorPalette[] = [];
    const ids = new Set<string>();
    if (Array.isArray(data.colorPalettes)) {
        for (const [index, entry] of data.colorPalettes.entries()) {
            if (!entry || typeof entry !== 'object' || Array.isArray(entry)) continue;
            const palette = entry as Record<string, unknown>;
            if (!Array.isArray(palette.colors)) continue;
            const preferredId = typeof palette.id === 'string' && palette.id.trim() ? palette.id : `paleta-${String(index + 1)}`;
            let id = preferredId;
            let suffix = 2;
            while (ids.has(id)) id = `${preferredId}-${String(suffix++)}`;
            ids.add(id);
            colorPalettes.push({
                id,
                name: typeof palette.name === 'string' && palette.name.trim() ? palette.name.trim() : defaultName,
                colors: readColors(palette.colors)
            });
        }
    } else if (Array.isArray(data.customPalette)) {
        colorPalettes.push({ id: 'paleta-1', name: defaultName, colors: readColors(data.customPalette) });
    }
    const selected = colorPalettes.find(palette => palette.id === data.activePaletteId);
    return { colorPalettes, activePaletteId: selected?.id ?? colorPalettes[0]?.id ?? null };
}

export function getActivePalette(settings: PaletteSettings): NamedColorPalette | undefined {
    return settings.colorPalettes.find(palette => palette.id === settings.activePaletteId);
}
