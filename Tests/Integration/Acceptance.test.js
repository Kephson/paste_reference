import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { JSDOM } from 'jsdom';

vi.mock('~labels/paste_reference.db', () => ({
  default: {
    get: (key, args) => (key.endsWith('no_title') ? `Reference: [${args.uid}]` : `Reference: ${args.title}`),
  },
}));

let readPasteTarget;
let buildReferenceData;
let buildCopyCommand;

beforeEach(async () => {
  const pasteTargetMod = await import('../../Resources/Public/JavaScript/paste-target.js');
  readPasteTarget = pasteTargetMod.readPasteTarget;

  const commandMod = await import('../../Resources/Public/JavaScript/command.js');
  buildReferenceData = commandMod.buildReferenceData;
  buildCopyCommand = commandMod.buildCopyCommand;
});

describe('Paste Reference Acceptance Tests', () => {
  let dom;
  let document;
  let window;

  beforeEach(() => {
    dom = new JSDOM(`
      <!DOCTYPE html>
      <html>
        <head><title>Acceptance Test</title></head>
        <body>
          <div data-page="1" class="t3js-page-columns">
            <!-- Regular page column -->
            <div class="t3js-page-column" data-colpos="0">
              <div class="t3js-page-new-ce" data-language-uid="0">
                <button class="t3js-paste-new">Copy from page</button>
              </div>
              <div class="t3js-page-ce" data-uid="100">
                <div class="t3js-page-new-ce" data-language-uid="0">
                  <button class="t3js-paste-new">Copy from page</button>
                </div>
              </div>
            </div>

            <!-- First container column (b13/container) -->
            <div class="t3js-page-column" data-colpos="101" data-tx-container-parent="200">
              <div class="t3js-page-new-ce" data-language-uid="0">
                <button class="t3js-paste-new">Copy from page</button>
              </div>
              <div class="t3js-page-ce" data-uid="101">
                <div class="t3js-page-new-ce" data-language-uid="0">
                  <button class="t3js-paste-new">Copy from page</button>
                </div>
              </div>
            </div>

            <!-- Second container column -->
            <div class="t3js-page-column" data-colpos="102" data-tx-container-parent="200">
              <div class="t3js-page-new-ce" data-language-uid="0">
                <button class="t3js-paste-new">Copy from page</button>
              </div>
              <div class="t3js-page-ce" data-uid="102">
                <div class="t3js-page-new-ce" data-language-uid="0">
                  <button class="t3js-paste-new">Copy from page</button>
                </div>
              </div>
            </div>

            <!-- Nested container column -->
            <div class="t3js-page-column" data-colpos="301" data-tx-container-parent="400">
              <div class="t3js-page-new-ce" data-language-uid="0">
                <button class="t3js-paste-new">Copy from page</button>
              </div>
              <div class="t3js-page-ce" data-uid="400" data-tx-container-parent="400">
                <div class="t3js-page-new-ce" data-language-uid="0">
                  <button class="t3js-paste-new">Copy from page</button>
                </div>
              </div>
            </div>
          </div>
        </body>
      </html>
    `, { 
      url: 'http://localhost',
      pretendToBeVisual: true,
      resources: 'usable'
    });

    document = dom.window.document;
    window = dom.window;
    global.document = document;
    global.window = window;
  });

  afterEach(() => {
    delete global.document;
    delete global.window;
    dom.window.close();
  });

  describe('readPasteTarget function', () => {
    it('should read target from container column', () => {
      const containerColumn = document.querySelector('[data-colpos="101"]');
      const toolbar = document.createElement('paste-reference-toolbar');
      toolbar.setAttribute('data-colpos', '101');
      toolbar.setAttribute('data-tx-container-parent', '200');
      toolbar.setAttribute('data-language-uid', '0');
      containerColumn.appendChild(toolbar);

      const target = readPasteTarget(toolbar);
      expect(target.target).toBe(-200);
      expect(target.colPos).toBe(101);
      expect(target.language).toBe(0);
      expect(target.containerParent).toBe(200);
    });

    it('should fallback to -containerParent when no wizard button exists', () => {
      const containerColumn = document.querySelector('[data-colpos="102"]');
      const toolbar = document.createElement('paste-reference-toolbar');
      toolbar.setAttribute('data-colpos', '102');
      toolbar.setAttribute('data-tx-container-parent', '200');
      toolbar.setAttribute('data-language-uid', '0');
      containerColumn.appendChild(toolbar);

      const target = readPasteTarget(toolbar);
      expect(target.target).toBe(-200);
      expect(target.colPos).toBe(102);
      expect(target.language).toBe(0);
      expect(target.containerParent).toBe(200);
    });

    it('should handle multi-language container columns', () => {
      const defaultColumn = document.querySelector('[data-colpos="101"]');
      defaultColumn.dataset.languageUid = '0';
      const defaultToolbar = document.createElement('paste-reference-toolbar');
      defaultToolbar.setAttribute('data-colpos', '101');
      defaultToolbar.setAttribute('data-tx-container-parent', '200');
      defaultToolbar.setAttribute('data-language-uid', '0');
      defaultColumn.appendChild(defaultToolbar);

      const defaultTarget = readPasteTarget(defaultToolbar);
      expect(defaultTarget.target).toBe(-200);
      expect(defaultTarget.language).toBe(0);

      const translatedColumn = document.querySelector('[data-colpos="101"]');
      translatedColumn.dataset.languageUid = '1';
      const translatedToolbar = document.createElement('paste-reference-toolbar');
      translatedToolbar.setAttribute('data-colpos', '101');
      translatedToolbar.setAttribute('data-tx-container-parent', '200');
      translatedToolbar.setAttribute('data-language-uid', '1');
      translatedColumn.appendChild(translatedToolbar);

      const translatedTarget = readPasteTarget(translatedToolbar);
      expect(translatedTarget.target).toBe(-200);
      expect(translatedTarget.language).toBe(1);
    });
  });

  describe('buildReferenceData function', () => {
    it('should build reference data with container parent when present', () => {
      const context = { target: -200, colPos: 101, language: 0, containerParent: 200 };
      const result = buildReferenceData(12, 'Test Title', context);

      const newRecord = Object.values(result.data.tt_content)[0];
      expect(newRecord.pid).toBe(-200);
      expect(newRecord.CType).toBe('shortcut');
      expect(newRecord.records).toBe('tt_content_12');
      expect(newRecord.header).toBe('Reference: Test Title');
      expect(newRecord.sys_language_uid).toBe(0);
      expect(newRecord.tx_container_parent).toBe(200);
    });

    it('should not include tx_container_parent when containerParent is 0', () => {
      const context = { target: -5, colPos: 1, language: 0, containerParent: 0 };
      const result = buildReferenceData(12, 'Test Title', context);

      const newRecord = Object.values(result.data.tt_content)[0];
      expect(newRecord).not.toHaveProperty('tx_container_parent');
    });

    it('should apply source language -1 correctly via buildReferenceData', () => {
      const context = { target: 7, colPos: 0, language: 0, containerParent: 0, sourceLanguage: -1 };
      const result = buildReferenceData(12, 'Test Title', context, -1);

      const newRecord = Object.values(result.data.tt_content)[0];
      expect(newRecord.sys_language_uid).toBe(-1);
    });

    it('should preserve language when sourceLanguage is not -1 via buildReferenceData', () => {
      const context = { target: 7, colPos: 0, language: 1, containerParent: 0, sourceLanguage: 0 };
      const result = buildReferenceData(12, 'Test Title', context, 0);

      const newRecord = Object.values(result.data.tt_content)[0];
      expect(newRecord.sys_language_uid).toBe(1);
    });
  });

  describe('buildCopyCommand function', () => {
    it('should build copy command with container parent', () => {
      const context = { target: -200, colPos: 101, language: 0, containerParent: 200 };
      const result = buildCopyCommand(12, context);

      expect(result.cmd.tt_content[12].copy.action).toBe('paste');
      expect(result.cmd.tt_content[12].copy.target).toBe(-200);
      expect(result.cmd.tt_content[12].copy.update.tx_container_parent).toBe(200);
    });

    it('should not include tx_container_parent when containerParent is 0', () => {
      const context = { target: -5, colPos: 1, language: 0, containerParent: 0 };
      const result = buildCopyCommand(12, context);

      expect(result.cmd.tt_content[12].copy.update).not.toHaveProperty('tx_container_parent');
    });
  });
});