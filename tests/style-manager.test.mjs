import assert from 'node:assert/strict';
import { test } from 'node:test';
import { StyleManager } from '../src/managers/style-manager';

function restoreGlobal(name, descriptor) {
    if (descriptor) {
        Object.defineProperty(globalThis, name, descriptor);
    } else {
        delete globalThis[name];
    }
}

function installFakeStyleDocument() {
    const createElDescriptor = Object.getOwnPropertyDescriptor(globalThis, 'createEl');
    const documentDescriptor = Object.getOwnPropertyDescriptor(globalThis, 'document');

    Object.defineProperty(globalThis, 'createEl', {
        configurable: true,
        value: (tagName) => {
            assert.equal(tagName, 'style');
            return {
                id: '',
                isConnected: false,
                textContent: '',
                remove() {
                    this.isConnected = false;
                },
            };
        },
    });

    Object.defineProperty(globalThis, 'document', {
        configurable: true,
        value: {
            head: {
                appendChild(element) {
                    element.isConnected = true;
                    return element;
                },
            },
        },
    });

    return () => {
        restoreGlobal('createEl', createElDescriptor);
        restoreGlobal('document', documentDescriptor);
    };
}

function createStyle(overrides = {}) {
    return {
        name: 'GitHub',
        matchValue: 'https://github.com',
        appliesTo: ['link'],
        icon: '',
        baseColor: '#4078c0',
        colorMode: 'subtle',
        shape: 'pill',
        ...overrides,
    };
}

function createManager(styles) {
    return new StyleManager({
        settings: {
            statusStyles: styles,
        },
    });
}

test('runtime styles use the target document and update without recreating the element', () => {
    function createStyleDocument() {
        const elements = [];
        return {
            elements,
            createElement(tagName) {
                assert.equal(tagName, 'style');
                return {
                    id: '',
                    isConnected: false,
                    textContent: '',
                    remove() {
                        this.isConnected = false;
                    },
                };
            },
            head: {
                appendChild(element) {
                    element.isConnected = true;
                    elements.push(element);
                    return element;
                },
            },
        };
    }

    const mainDocument = createStyleDocument();
    const popoutDocument = createStyleDocument();
    const documents = [mainDocument, popoutDocument];
    const plugin = {
        settings: { statusStyles: [createStyle()] },
        windowManager: { getDocuments: () => documents },
    };
    const manager = new StyleManager(plugin);

    try {
        manager.buildCache();
        for (const doc of documents) {
            assert.equal(doc.elements.length, 1);
            assert.equal(doc.elements[0].id, 'typify-dynamic-styles');
            assert.match(doc.elements[0].textContent, /typify-style-0/);
        }

        plugin.settings.statusStyles = [];
        manager.buildCache();
        for (const doc of documents) {
            assert.equal(doc.elements.length, 1);
            assert.equal(doc.elements[0].textContent, '');
        }
    } finally {
        manager.cleanup();
    }

    for (const doc of documents) {
        assert.equal(doc.elements[0].isConnected, false);
    }
});

test('legacy styles with omitted prefixMatch default to exact match', () => {
    const restoreDocument = installFakeStyleDocument();
    const manager = createManager([createStyle()]);

    try {
        manager.buildCache();

        assert.equal(
            manager.findMatchingClass('https://github.com/Leike-Dev/Obsidian-Typify', 'LINK'),
            undefined,
        );
        assert.equal(
            manager.findMatchingClass('https://github.com/Leike-Dev/Obsidian-Typify', 'other'),
            undefined,
        );
    } finally {
        manager.cleanup();
        restoreDocument();
    }
});

test('prefixMatch false keeps exact matching without accepting longer values', () => {
    const restoreDocument = installFakeStyleDocument();
    const manager = createManager([
        createStyle({
            prefixMatch: false,
        }),
    ]);

    try {
        manager.buildCache();

        assert.equal(
            manager.findMatchingClass('https://github.com', 'link'),
            'typify-style-0',
        );
        assert.equal(
            manager.findMatchingClass('https://github.com/Leike-Dev', 'link'),
            undefined,
        );
    } finally {
        manager.cleanup();
        restoreDocument();
    }
});

test('the longest matching prefix wins', () => {
    const restoreDocument = installFakeStyleDocument();
    const manager = createManager([
        createStyle({
            name: 'GitHub',
            appliesTo: [],
            prefixMatch: true,
        }),
        createStyle({
            name: 'Typify repository',
            matchValue: 'https://github.com/Leike-Dev',
            appliesTo: [],
            prefixMatch: true,
        }),
    ]);

    try {
        manager.buildCache();

        assert.equal(
            manager.findMatchingClass('https://github.com/Leike-Dev/Obsidian-Typify', 'link'),
            'typify-style-1',
        );
    } finally {
        manager.cleanup();
        restoreDocument();
    }
});

test('one style matches an independent property value and associated link', () => {
    const manager = createManager([createStyle({
        name: 'Portal',
        styleValue: 'Em análise',
        matchValue: 'https://example.com',
    })]);

    try {
        manager.buildCache();
        assert.equal(manager.findMatchingClass('Em análise', 'link'), 'typify-style-0');
        assert.equal(manager.findMatchingClass('https://example.com', 'link'), 'typify-style-0');
        assert.equal(manager.findMatchingClass('Portal', 'link'), undefined);
        assert.equal(manager.getLinkDisplayName('typify-style-0', 'https://example.com'), 'Portal');
        assert.equal(manager.getLinkDisplayName('typify-style-0', 'Em análise'), undefined);
    } finally {
        manager.cleanup();
    }
});

test('legacy associated links keep their original target before persistence', () => {
    const manager = createManager([createStyle({ name: 'Portal' })]);

    try {
        manager.buildCache();
        assert.equal(manager.findMatchingClass('https://github.com', 'link'), 'typify-style-0');
        assert.equal(manager.findMatchingClass('Portal', 'link'), undefined);
        assert.equal(manager.getLinkDisplayName('typify-style-0', 'https://github.com'), 'Portal');
    } finally {
        manager.cleanup();
    }
});

test('catch-all remains a fallback while its associated link matches by prefix', () => {
    const manager = createManager([
        createStyle({
            name: 'General',
            styleValue: 'Ignored',
            matchValue: 'https://example.com/',
            prefixMatch: true,
            catchAll: true,
            appliesTo: ['status'],
        }),
        createStyle({
            name: 'Specific',
            styleValue: 'Urgent',
            matchValue: '',
            appliesTo: ['status'],
        }),
    ]);

    try {
        manager.buildCache();
        assert.equal(manager.findMatchingClass('Urgent', 'status'), 'typify-style-1');
        assert.equal(manager.findMatchingClass('Ordinary', 'status'), 'typify-style-0');
        assert.equal(manager.findMatchingClass('https://example.com/page', 'status'), 'typify-style-0');
        assert.equal(manager.getLinkDisplayName('typify-style-0', 'https://example.com/page'), 'General');
        assert.equal(manager.getLinkDisplayName('typify-style-0', 'https://other.com/'), undefined);
    } finally {
        manager.cleanup();
    }
});
