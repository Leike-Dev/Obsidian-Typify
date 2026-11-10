import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Platform } from 'obsidian';
import { createDiagnosticReport } from '../src/utils/diagnostic-report';
import { DEFAULT_SETTINGS } from '../src/types';

test('diagnostics expose only environment, feature states, counts and the chosen context', () => {
    const settings = {
        ...DEFAULT_SETTINGS,
        targetProperty: 'qa-private-property, ,qa-private-other',
        statusStyles: [{ name: 'qa-private-style', matchValue: 'https://qa-private.example', baseColor: '#112233' }],
        colorPalettes: [{ id: 'qa-private-id', name: 'qa-private-palette', colors: ['#445566'] }],
        enableLinkStyles: true,
        enableCustomPalette: true,
        enableFavicons: true,
        autoFetchFavicons: true,
        faviconProvider: 'duckduckgo'
    };
    assert.deepEqual(createDiagnosticReport('1.6.0', settings, 'dark', 'bases').split('\n'), [
        'Typify: 1.6.0',
        'Obsidian (API): 1.15.0',
        'Operating system: Windows',
        'Language: en',
        'Device: Desktop',
        'Appearance: Dark',
        'Associated links: Enabled',
        'Custom icons: Disabled',
        'Custom color palette: Enabled',
        'Favicons: Enabled',
        'Favicon provider: DuckDuckGo',
        'Favicon fetching: Manual',
        'Styles: 1',
        'Target properties: 2',
        'Saved palettes: 1',
        'Problem location: Bases'
    ]);
});

test('diagnostics distinguish the Android app from Linux', () => {
    const original = { ...Platform };
    try {
        Object.assign(Platform, { isWin: false, isAndroidApp: true, isLinux: true, isDesktopApp: false, isMobileApp: true, isPhone: true });
        const report = createDiagnosticReport('1.6.0', DEFAULT_SETTINGS, 'light', 'qa-private-context');
        assert.match(report, /^Operating system: Android$/m);
        assert.match(report, /^Device: Phone$/m);
        assert.match(report, /^Appearance: Light$/m);
        assert.doesNotMatch(report, /Favicon provider|Favicon fetching|Problem location|qa-private/);
    } finally {
        Object.assign(Platform, original);
    }
});

test('unrecognized favicon providers are never copied verbatim', () => {
    const report = createDiagnosticReport('1.6.0', {
        ...DEFAULT_SETTINGS,
        enableFavicons: true,
        faviconProvider: 'https://qa-private.example'
    }, 'unknown');
    assert.match(report, /^Favicon provider: Unknown$/m);
    assert.doesNotMatch(report, /qa-private/);
});
