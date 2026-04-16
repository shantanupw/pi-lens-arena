import {
  KATEX_CSS,
  KATEX_JS,
  KATEX_AUTO_RENDER_JS,
  MARKED_JS,
} from "./inlined-libraries";

export interface PdfOptions {
  filename?: string;
  format?: "a4" | "letter";
  orientation?: "portrait" | "landscape";
  margin?: number;
  quality?: number;
}

/**
 * Generate styled HTML with raw markdown that renders client-side with KaTeX.
 * Downloads as HTML file - user can open in browser and use Print > Save as PDF.
 * Works in Chrome extension sidepanel context.
 */
export const convertMarkdownToPdf = async (
  containerElement: HTMLElement,
  options: PdfOptions = {},
  _rawMarkdown?: string,
): Promise<void> => {
  const {
    filename = "video-summary",
    format = "a4",
    orientation = "portrait",
    margin = 15,
  } = options;

  if (!containerElement) {
    console.error("No container element provided");
    throw new Error("No container element provided");
  }

  try {
    // Get the already rendered HTML from the container
    // This includes already processed markdown and KaTeX math
    const renderedHtml = containerElement.innerHTML;

    // Generate standalone HTML document with static content
    const htmlContent = generateStaticStandaloneHtml({
      content: renderedHtml,
      format,
      orientation,
      margin,
    });

    // Create a blob and open it in a new tab
    const blob = new Blob([htmlContent], { type: "text/html;charset=utf-8" });
    const url = URL.createObjectURL(blob);

    // Open in new tab instead of downloading
    window.open(url, "_blank");

    console.log("HTML summary opened in new tab");
  } catch (error) {
    console.error("Markdown to HTML conversion error", { error, options });
    throw new Error("Failed to convert markdown to HTML");
  }
};

interface HtmlGeneratorOptions {
  content: string;
  format: "a4" | "letter";
  orientation: "portrait" | "landscape";
  margin: number;
}

/**
 * Generate a standalone static HTML document 
 */
const generateStaticStandaloneHtml = (options: HtmlGeneratorOptions): string => {
  const { content, format, orientation, margin } = options;

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Video Summary</title>
  
  <!-- Font - Loaded from Google Fonts -->
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Patrick+Hand&display=swap" rel="stylesheet">
  
  <!-- KaTeX CSS - Inlined for Manifest V3 compliance -->
  <style>${KATEX_CSS}</style>
  
  <style>
    /* Page setup for printing */
    @page {
      size: ${format === "a4" ? "A4" : "letter"} ${orientation};
      margin: ${margin}mm;
    }

    /* Reset and base styles */
    * {
      box-sizing: border-box;
    }

    html, body {
      background-color: #101014;
      color: #BFBFBF;
      font-family: "Patrick Hand", system-ui, -apple-system, sans-serif;
      font-size: 18px;
      line-height: 1.6;
      margin: 0;
      padding: 0;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
      color-adjust: exact;
    }

    .font-patrick {
      font-family: "Patrick Hand", cursive;
    }

    body {
      padding: 24px;
      max-width: 800px;
      margin: 0 auto;
    }

    #content {
      min-height: 100vh;
    }

    /* KaTeX styles */
    .katex {
      font-size: 1.1em !important;
    }

    .katex-display {
      margin: 1.2em 0 !important;
      overflow-x: auto;
      overflow-y: hidden;
      text-align: center;
      width: 100%;
      page-break-inside: avoid;
    }

    .katex-display > .katex {
      white-space: nowrap;
    }

    /* Paragraphs */
    p {
      margin: 0.8em 0;
      line-height: 1.6;
      word-wrap: break-word;
      overflow-wrap: break-word;
    }

    /* Headings */
    h1, h2, h3, h4, h5, h6 {
      margin-top: 1.2em;
      margin-bottom: 0.6em;
      font-weight: bold;
      line-height: 1.3;
      page-break-after: avoid;
      color: #E5E5E5;
    }

    h1 { font-size: 1.8em; }
    h2 { font-size: 1.5em; }
    h3 { font-size: 1.3em; }
    h4 { font-size: 1.1em; }

    /* Code blocks */
    code {
      background-color: rgba(255, 255, 255, 0.1);
      padding: 2px 6px;
      border-radius: 3px;
      font-family: 'Courier New', monospace;
      font-size: 0.9em;
    }

    pre {
      background-color: rgba(255, 255, 255, 0.1);
      padding: 12px;
      border-radius: 5px;
      overflow-x: auto;
      white-space: pre-wrap;
      word-wrap: break-word;
      margin: 1em 0;
      page-break-inside: avoid;
    }

    pre code {
      background-color: transparent;
      padding: 0;
    }

    /* Lists */
    ul, ol {
      margin: 0.8em 0;
      padding-left: 2em;
      line-height: 1.6;
    }

    li {
      margin: 0.4em 0;
      line-height: 1.6;
    }

    /* Blockquotes */
    blockquote {
      border-left: 3px solid rgba(255, 255, 255, 0.3);
      padding-left: 1em;
      margin: 1em 0;
      padding-top: 0.5em;
      padding-bottom: 0.5em;
      color: #9E9E9E;
    }

    /* Links */
    a {
      color: #8B7BF7;
      text-decoration: underline;
    }

    /* Tables */
    table {
      border-collapse: collapse;
      width: 100%;
      margin: 1em 0;
      page-break-inside: avoid;
    }

    th, td {
      border: 1px solid rgba(255, 255, 255, 0.2);
      padding: 10px;
      text-align: left;
    }

    th {
      background-color: rgba(255, 255, 255, 0.1);
      font-weight: bold;
    }

    /* Horizontal rules */
    hr {
      margin: 1.5em 0;
      border: none;
      border-top: 1px solid rgba(255, 255, 255, 0.2);
    }

    /* Images */
    img {
      max-width: 100%;
      height: auto;
      display: block;
      margin: 1em auto;
      page-break-inside: avoid;
    }

    /* Strong and emphasis */
    strong, b {
      font-weight: bold;
      color: #E5E5E5;
    }

    em, i {
      font-style: italic;
    }

    /* Print button - hidden when printing */
    .print-button {
      position: fixed;
      bottom: 20px;
      left: 50%;
      transform: translateX(-50%);
      background-color: #8B7BF7;
      color: white;
      border: none;
      padding: 12px 24px;
      border-radius: 8px;
      cursor: pointer;
      font-size: 16px;
      font-weight: bold;
      z-index: 1000;
      box-shadow: 0 4px 12px rgba(0,0,0,0.4);
      font-family: system-ui, -apple-system, sans-serif;
      white-space: nowrap;
    }

    .print-button:hover {
      background-color: #7B6BE7;
    }

    /* Desktop - move to top right */
    @media (min-width: 768px) {
      .print-button {
        top: 20px;
        bottom: auto;
        right: 20px;
        left: auto;
        transform: none;
      }
    }

    @media print {
      .print-button {
        display: none !important;
      }
      
      body {
        padding: 0;
      }
    }
  </style>
</head>
<body>
  <button class="print-button" onclick="window.print()">Save as PDF</button>
  <div id="content">${content}</div>
</body>
</html>`;
};

