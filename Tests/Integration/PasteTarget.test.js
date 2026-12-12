import { afterEach, describe, expect, it } from 'vitest';

const { isPasteInto, readPasteTarget, readTargetFromNewContentUrl } = await import('../../Resources/Public/JavaScript/paste-target.js');

/**
 * Builds the action bar of a column and returns the element mounted into it.
 */
function mount(html) {
  document.body.innerHTML = html;
  const actions = document.querySelector('.t3js-page-new-ce');
  const toolbar = document.createElement('paste-reference-toolbar');
  actions.append(toolbar);
  return toolbar;
}

const pageColumn = (actions) => `
  <div data-colpos="0" data-language-uid="0">
    <div class="t3js-page-ce" data-page="1">${actions}</div>
  </div>`;

const containerColumn = (colPos, actions) => `
  <div data-colpos="${colPos}" data-language-uid="0" data-tx-container-parent="3">
    <div class="t3js-page-ce" data-page="1">${actions}</div>
  </div>`;

const wizardButton = (uidPid) => `
  <div class="t3-page-ce-actions t3js-page-new-ce">
    <typo3-backend-new-content-element-wizard-button
      url="/typo3/record/content/wizard/new?id=1&amp;sys_language_uid=0&amp;colPos=101&amp;tx_container_parent=3&amp;uid_pid=${uidPid}&amp;returnUrl=%2Ftypo3%2Fmodule%2Fweb%2Flayout">
    </typo3-backend-new-content-element-wizard-button>
  </div>`;

describe('paste target', () => {
  afterEach(() => {
    document.body.innerHTML = '';
  });

  it('uses the page uid at the top of a page column', () => {
    const toolbar = mount(pageColumn('<div class="t3js-page-new-ce"></div>'));

    expect(readPasteTarget(toolbar)).toEqual({ target: 1, colPos: 0, language: 0, containerParent: 0 });
    expect(isPasteInto(toolbar)).toBe(true);
  });

  it('uses the negative uid after a content element', () => {
    const toolbar = mount(`
      <div data-colpos="101" data-language-uid="0" data-tx-container-parent="3">
        <div class="t3js-page-ce" data-page="1" data-uid="12"><div class="t3js-page-new-ce"></div></div>
      </div>`);

    expect(readPasteTarget(toolbar)).toEqual({ target: -12, colPos: 101, language: 0, containerParent: 3 });
    expect(isPasteInto(toolbar)).toBe(false);
  });

  it('uses the target of the wizard button at the top of the first container column', () => {
    const toolbar = mount(containerColumn(101, wizardButton(-3)));

    expect(readPasteTarget(toolbar)).toEqual({ target: -3, colPos: 101, language: 0, containerParent: 3 });
    expect(isPasteInto(toolbar)).toBe(true);
  });

  it('uses the last child of the previous column at the top of a following container column', () => {
    const toolbar = mount(containerColumn(102, wizardButton(-7)));

    expect(readPasteTarget(toolbar).target).toBe(-7);
  });

  it('uses the target of the edit link when the wizard is skipped', () => {
    const toolbar = mount(containerColumn(102, `
      <div class="t3-page-ce-actions t3js-page-new-ce">
        <a href="/typo3/record/edit?edit%5Btt_content%5D%5B-7%5D=new&amp;defVals%5Btt_content%5D%5BcolPos%5D=102" class="btn btn-default btn-sm"></a>
      </div>`));

    expect(readPasteTarget(toolbar).target).toBe(-7);
  });

  it('falls back to the container uid without a new content element control', () => {
    const toolbar = mount(containerColumn(101, '<div class="t3js-page-new-ce"></div>'));

    expect(readPasteTarget(toolbar).target).toBe(-3);
  });

  it('ignores urls without a negative target', () => {
    expect(readTargetFromNewContentUrl('/typo3/record/content/wizard/new?id=1&uid_pid=1')).toBeNull();
    expect(readTargetFromNewContentUrl('/typo3/record/edit?edit%5Btt_content%5D%5B1%5D=new')).toBeNull();
    expect(readTargetFromNewContentUrl(null)).toBeNull();
  });

  it('reads relative urls of the backend', () => {
    expect(readTargetFromNewContentUrl('/typo3/record/content/wizard/new?id=1&uid_pid=-3')).toBe(-3);
    expect(readTargetFromNewContentUrl('/typo3/record/edit?edit%5Btt_content%5D%5B-3%5D=new')).toBe(-3);
  });
});
