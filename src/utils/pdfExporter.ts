import html2canvas from 'html2canvas-pro';
import { jsPDF } from 'jspdf';

/**
 * Triggers a clean browser file download from a Blob without navigating
 * or opening popups (works reliably inside sandboxed iframes).
 */
export function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.rel = 'noopener';
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 1500);
}

/**
 * Captures a DOM element (preserving Tailwind v4 colors, Google fonts,
 * Arabic RTL text & ligatures, and base64 logos) into a crisp A4 PDF download.
 */
export async function downloadElementAsPdf(
  element: HTMLElement,
  filename: string,
  options?: { autoPrint?: boolean }
): Promise<void> {
  if (document.fonts && document.fonts.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Ignore font readiness errors and continue rendering
    }
  }

  const canvas = await html2canvas(element, {
    scale: 2,
    useCORS: true,
    allowTaint: false,
    backgroundColor: '#ffffff',
    logging: false,
    scrollX: 0,
    scrollY: 0,
    onclone: (clonedDoc) => {
      // Reset scrollable parent containers in the clone so nothing gets clipped
      clonedDoc.querySelectorAll('.overflow-y-auto').forEach((el) => {
        (el as HTMLElement).scrollTop = 0;
        (el as HTMLElement).style.overflow = 'visible';
        (el as HTMLElement).style.maxHeight = 'none';
      });
    },
  });

  if (!canvas.width || !canvas.height) {
    throw new Error('Empty canvas generated');
  }

  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  const margin = 10;
  const usableWidth = pageWidth - margin * 2;
  const usableHeight = pageHeight - margin * 2;

  const imgWidth = usableWidth;
  const imgHeight = (canvas.height * imgWidth) / canvas.width;

  const imgData = canvas.toDataURL('image/png', 1.0);

  // If the receipt or report card nearly fits on a single A4 page,
  // scale proportionally so it sits cleanly on 1 official page.
  if (imgHeight <= usableHeight * 1.18) {
    const scaleFactor = imgHeight > usableHeight ? usableHeight / imgHeight : 1;
    const finalW = imgWidth * scaleFactor;
    const finalH = imgHeight * scaleFactor;
    const xOffset = (pageWidth - finalW) / 2;
    pdf.addImage(imgData, 'PNG', xOffset, margin, finalW, finalH, undefined, 'FAST');
  } else {
    let heightLeft = imgHeight;
    let position = margin;

    pdf.addImage(imgData, 'PNG', margin, position, imgWidth, imgHeight, undefined, 'FAST');
    heightLeft -= usableHeight;

    while (heightLeft > 0) {
      position = heightLeft - imgHeight + margin;
      pdf.addPage();
      pdf.addImage(imgData, 'PNG', margin, position, imgWidth, imgHeight, undefined, 'FAST');
      heightLeft -= usableHeight;
    }
  }

  if (options?.autoPrint) {
    pdf.autoPrint();
  }

  const pdfBlob = pdf.output('blob');
  const safeFilename = filename.endsWith('.pdf') ? filename : `${filename}.pdf`;
  triggerBlobDownload(pdfBlob, safeFilename);
}

/**
 * Attempts isolated native printing via #print-root.
 * If the browser/sandboxed iframe blocks window.print() (no `beforeprint` event fires),
 * automatically falls back to generating and downloading a print-ready PDF with autoPrint().
 */
export async function printElementIsolated(
  element: HTMLElement,
  fallbackFilename = 'Document_Print.pdf'
): Promise<'native' | 'pdf-fallback'> {
  let printRoot = document.getElementById('print-root');
  if (!printRoot) {
    printRoot = document.createElement('div');
    printRoot.id = 'print-root';
    document.body.appendChild(printRoot);
  }

  printRoot.innerHTML = '';
  printRoot.setAttribute('dir', document.documentElement.dir || 'ltr');

  const clone = element.cloneNode(true) as HTMLElement;
  clone.style.maxHeight = 'none';
  clone.style.overflow = 'visible';
  clone.style.width = '100%';
  printRoot.appendChild(clone);

  let beforePrintFired = false;
  const onBeforePrint = () => {
    beforePrintFired = true;
  };

  const cleanup = () => {
    if (printRoot) {
      printRoot.innerHTML = '';
    }
    window.removeEventListener('beforeprint', onBeforePrint);
    window.removeEventListener('afterprint', cleanup);
  };

  window.addEventListener('beforeprint', onBeforePrint);
  window.addEventListener('afterprint', cleanup);

  // Give the browser one frame to attach #print-root before calling print()
  await new Promise((resolve) => setTimeout(resolve, 60));

  try {
    window.print();
  } catch {
    beforePrintFired = false;
  }

  // Wait briefly to see if the native print dialog actually opened
  await new Promise((resolve) => setTimeout(resolve, 220));

  if (beforePrintFired) {
    setTimeout(cleanup, 1200);
    return 'native';
  }

  // Native window.print() was silently blocked (e.g., sandboxed preview iframe):
  // fall back to downloading a print-ready PDF with embedded autoPrint metadata.
  cleanup();
  await downloadElementAsPdf(element, fallbackFilename, { autoPrint: true });
  return 'pdf-fallback';
}
