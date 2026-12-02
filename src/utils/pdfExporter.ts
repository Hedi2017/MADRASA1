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
  filename: string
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
    windowWidth: element.scrollWidth,
    windowHeight: element.scrollHeight,
  });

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

  const pdfBlob = pdf.output('blob');
  const safeFilename = filename.endsWith('.pdf') ? filename : `${filename}.pdf`;
  triggerBlobDownload(pdfBlob, safeFilename);
}

/**
 * Isolates a specific printable element inside #print-root so window.print()
 * prints ONLY the receipt/report card cleanly instead of the dimmed modal backdrop.
 */
export function printElementIsolated(element: HTMLElement): void {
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

  const cleanup = () => {
    if (printRoot) {
      printRoot.innerHTML = '';
    }
    window.removeEventListener('afterprint', cleanup);
  };

  window.addEventListener('afterprint', cleanup);
  setTimeout(() => {
    try {
      window.print();
    } finally {
      setTimeout(cleanup, 1000);
    }
  }, 50);
}
