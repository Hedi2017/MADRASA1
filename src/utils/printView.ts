import { downloadElementAsPdf } from './pdfExporter';

export interface PrintViewOptions {
  /** Filename used when falling back to print-ready PDF download inside sandboxed iframes */
  fallbackFilename?: string;
  /** Extra CSS selectors to remove inside the printed clone */
  hideSelectors?: string[];
  /** Optional document title during native print */
  title?: string;
  /** Hook executed right after switching into print mode */
  onBeforePrint?: () => void;
  /** Hook executed when restoring back to web mode */
  onAfterPrint?: () => void;
}

export type PrintViewResult = 'native' | 'pdf-fallback';

declare global {
  interface Window {
    printView?: typeof printView;
  }
}

/**
 * Global utility that cleanly switches between Web Display and Print Display:
 * - Isolates the target element into `#print-root`
 * - Automatically hides all open modals, backdrops, headers, navbars, and `.no-print` UI chrome
 * - Restores the web UI cleanly via `afterprint`
 * - Automatically falls back to a print-ready PDF download if `window.print()` is blocked (e.g. sandboxed iframe)
 */
export async function printView(
  target?: HTMLElement | string | null,
  options: PrintViewOptions = {}
): Promise<PrintViewResult> {
  const {
    fallbackFilename = 'Document_Print.pdf',
    hideSelectors = [],
    title,
    onBeforePrint,
    onAfterPrint,
  } = options;

  const sourceEl =
    typeof target === 'string'
      ? document.querySelector<HTMLElement>(target)
      : target || document.querySelector<HTMLElement>('main') || document.body;

  if (!sourceEl) {
    throw new Error('printView: no printable target element found');
  }

  let printRoot = document.getElementById('print-root');
  if (!printRoot) {
    printRoot = document.createElement('div');
    printRoot.id = 'print-root';
    document.body.appendChild(printRoot);
  }

  // Clone target into #print-root and strip UI-only chrome (.no-print, buttons marked data-no-print, etc.)
  printRoot.innerHTML = '';
  printRoot.setAttribute('dir', document.documentElement.dir || 'ltr');

  const clone = sourceEl.cloneNode(true) as HTMLElement;
  clone.style.maxHeight = 'none';
  clone.style.overflow = 'visible';
  clone.style.width = '100%';
  clone.style.position = 'static';

  const selectorsToStrip = ['.no-print', '[data-no-print="true"]', ...hideSelectors];
  selectorsToStrip.forEach((selector) => {
    clone.querySelectorAll(selector).forEach((node) => node.remove());
  });

  // Expand any scrollable nested containers inside the clone so nothing clips on paper
  clone.querySelectorAll('.overflow-y-auto, .overflow-x-auto').forEach((node) => {
    const htmlNode = node as HTMLElement;
    htmlNode.style.overflow = 'visible';
    htmlNode.style.maxHeight = 'none';
    htmlNode.scrollTop = 0;
  });

  printRoot.appendChild(clone);

  // Switch from Web Mode -> Print Mode (hide #root, all modals/portals, navs, toolbars)
  const previousTitle = document.title;
  if (title) {
    document.title = title;
  }

  const hiddenSiblings: Array<{ el: HTMLElement; prevAriaHidden: string | null }> = [];
  Array.from(document.body.children).forEach((child) => {
    if (child !== printRoot && child instanceof HTMLElement) {
      hiddenSiblings.push({
        el: child,
        prevAriaHidden: child.getAttribute('aria-hidden'),
      });
      child.setAttribute('data-print-hidden', 'true');
      child.setAttribute('aria-hidden', 'true');
    }
  });

  document.documentElement.classList.add('print-mode-active');
  document.body.classList.add('print-mode-active');

  onBeforePrint?.();

  let beforePrintFired = false;
  let cleanedUp = false;

  const restoreWebView = () => {
    if (cleanedUp) return;
    cleanedUp = true;

    document.documentElement.classList.remove('print-mode-active');
    document.body.classList.remove('print-mode-active');

    hiddenSiblings.forEach(({ el, prevAriaHidden }) => {
      el.removeAttribute('data-print-hidden');
      if (prevAriaHidden === null) {
        el.removeAttribute('aria-hidden');
      } else {
        el.setAttribute('aria-hidden', prevAriaHidden);
      }
    });

    if (printRoot) {
      printRoot.innerHTML = '';
    }

    if (title) {
      document.title = previousTitle;
    }

    window.removeEventListener('beforeprint', handleBeforePrint);
    window.removeEventListener('afterprint', restoreWebView);
    onAfterPrint?.();
  };

  const handleBeforePrint = () => {
    beforePrintFired = true;
  };

  window.addEventListener('beforeprint', handleBeforePrint);
  window.addEventListener('afterprint', restoreWebView);

  // Give the browser a frame to mount #print-root and apply print-mode state
  await new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve, 60)));

  try {
    window.print();
  } catch {
    beforePrintFired = false;
  }

  // Verify whether native print dialog actually opened
  await new Promise((resolve) => setTimeout(resolve, 220));

  if (beforePrintFired) {
    // Safety net in case browser misses afterprint after dialog closes
    setTimeout(restoreWebView, 1500);
    return 'native';
  }

  // Native window.print() was blocked silently (sandboxed iframe):
  // restore web display immediately and download a print-ready A4 PDF.
  restoreWebView();
  await downloadElementAsPdf(sourceEl, fallbackFilename, { autoPrint: true });
  return 'pdf-fallback';
}

if (typeof window !== 'undefined') {
  window.printView = printView;
}
