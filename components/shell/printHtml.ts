export function printHtml(title: string, bodyHtml: string): void {
  const popup = window.open("", "_blank", "noopener,noreferrer,width=720,height=900");
  if (!popup) {
    window.print();
    return;
  }
  popup.document.write(`<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>${title}</title>
    <style>
      body { font-family: ui-sans-serif, system-ui, sans-serif; padding: 28px; color: #111; }
      h1 { font-size: 22px; margin: 0 0 8px; }
      p, td, th { font-size: 14px; }
      table { width: 100%; border-collapse: collapse; margin-top: 16px; }
      th, td { text-align: left; padding: 6px 0; border-bottom: 1px solid #ddd; }
      .muted { color: #555; }
      .total { font-weight: 700; }
    </style>
  </head>
  <body>${bodyHtml}</body>
</html>`);
  popup.document.close();
  popup.focus();
  popup.print();
}
