"use client";

import { useEffect, useRef, useState } from "react";

// Shows every page of the PDF at src inside the page, drawn with pdf.js. Works on phones whose
// browsers cannot show a PDF inside a page. The pages are drawn from the very same file that
// Print Out downloads (the server builds identical bytes for the same student data).
// Used for the filled 4-page admission form (branch portal, Head Office review, student portal).
export default function PdfPreview({ src, downloadHref, label = "the filled admission form" }) {
  const pagesRef = useRef(null);
  const [status, setStatus] = useState("loading");

  useEffect(() => {
    let cancelled = false;
    let doc = null;
    (async () => {
      try {
        // The legacy build also runs on older phone browsers.
        const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
        pdfjs.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/legacy/build/pdf.worker.min.mjs", import.meta.url).toString();
        const response = await fetch(src, { cache: "no-store", credentials: "same-origin" });
        if (!response.ok) throw new Error(`PDF ${response.status}`);
        doc = await pdfjs.getDocument({ data: new Uint8Array(await response.arrayBuffer()) }).promise;
        const container = pagesRef.current;
        if (cancelled || !container) return;
        container.replaceChildren();
        for (let n = 1; n <= doc.numPages; n += 1) {
          const page = await doc.getPage(n);
          const base = page.getViewport({ scale: 1 });
          const scale = (container.clientWidth / base.width) * Math.min(window.devicePixelRatio || 1, 2.5);
          const viewport = page.getViewport({ scale: Math.max(scale, 1) });
          const canvas = document.createElement("canvas");
          canvas.width = Math.floor(viewport.width);
          canvas.height = Math.floor(viewport.height);
          canvas.className = "enrol-page-canvas";
          canvas.setAttribute("role", "img");
          canvas.setAttribute("aria-label", `Page ${n} of ${doc.numPages} of ${label}`);
          container.append(canvas);
          await page.render({ canvas, viewport }).promise;
          if (cancelled) return;
        }
        setStatus("done");
      } catch (error) {
        console.error("Preview failed", error);
        if (!cancelled) setStatus("error");
      }
    })();
    return () => {
      cancelled = true;
      doc?.destroy();
    };
  }, [src, label]);

  return (
    <section aria-label={`Preview of ${label}`} aria-busy={status === "loading"}>
      {status === "loading" && <p className="bp-muted enrol-loading">Preparing the form…</p>}
      {status === "error" && (
        <p className="bp-alert bp-alert-error" role="alert">
          The preview could not be shown on this device. Use Print Out to download the form, or{" "}
          <a href={downloadHref} className="bp-link" download>download it here</a>.
        </p>
      )}
      <div ref={pagesRef} className="enrol-pages" />
    </section>
  );
}
