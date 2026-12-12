/**
 * Reads the position of a paste action from the page module markup.
 *
 * @exports @ehaerer/paste-reference/paste-target
 */

/**
 * Reads a negative target ("after this element") from a "new content element" URL,
 * either the wizard (uid_pid) or the edit form (edit[tt_content][-uid]=new).
 *
 * @param {string|null} rawUrl
 * @returns {number|null}
 */
export function readTargetFromNewContentUrl(rawUrl) {
  if (!rawUrl) {
    return null;
  }
  let params;
  try {
    params = new URL(rawUrl, document.baseURI).searchParams;
  } catch {
    return null;
  }
  const uidPid = parseInt(params.get('uid_pid') ?? '', 10);
  if (uidPid < 0) {
    return uidPid;
  }
  for (const [key, value] of params.entries()) {
    const match = key.match(/^edit\[tt_content\]\[(-\d+)\]$/);
    if (match && value === 'new') {
      return parseInt(match[1], 10);
    }
  }
  return null;
}

/**
 * At the top of an EXT:container column the target must be negative: a positive page uid
 * would sort the new element at the top of the whole page, as EXT:container only rewrites
 * such targets for command maps, not for the datamap of a reference.
 * EXT:container already calculates the right target for its "new content element" control
 * in the same action bar (after the container for the first column, after the last child of
 * the previous column otherwise), so it is taken from there.
 *
 * @param {HTMLElement} element
 * @param {number} containerParent
 * @returns {number}
 */
function readContainerColumnTopTarget(element, containerParent) {
  const control = element.closest('.t3js-page-new-ce')
    ?.querySelector('typo3-backend-new-content-element-wizard-button[url], a[href]');
  const target = readTargetFromNewContentUrl(control?.getAttribute('url') ?? control?.getAttribute('href') ?? null);
  return target ?? -containerParent;
}

/**
 * True when pasting at the top of a column, false when pasting after a content element.
 *
 * @param {HTMLElement} element
 * @returns {boolean}
 */
export function isPasteInto(element) {
  return element.closest('.t3js-page-ce')?.dataset.uid === undefined;
}

/**
 * Reads the paste target from the same data attributes the core paste module uses.
 *
 * @param {HTMLElement} element
 * @returns {import('@ehaerer/paste-reference/command.js').PasteTarget}
 */
export function readPasteTarget(element) {
  const contentElement = element.closest('.t3js-page-ce');
  const uid = contentElement?.dataset.uid;
  const containerParent = parseInt(element.closest('[data-tx-container-parent]')?.dataset.txContainerParent ?? '0', 10);
  let target;
  if (uid !== undefined) {
    target = -parseInt(uid, 10);
  } else if (containerParent > 0) {
    target = readContainerColumnTopTarget(element, containerParent);
  } else {
    target = parseInt(contentElement?.dataset.page ?? '0', 10);
  }
  return {
    target,
    colPos: parseInt(element.closest('[data-colpos]')?.dataset.colpos ?? '0', 10),
    language: parseInt(element.closest('[data-language-uid]')?.dataset.languageUid ?? '0', 10),
    containerParent,
  };
}
