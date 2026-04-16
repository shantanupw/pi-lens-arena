import { useEffect, useRef } from "react";
import katex from "katex";
import "katex/dist/katex.min.css";

interface MathRendererProps {
  html: string;
  className?: string;
}

/**
 * Renders HTML content with KaTeX math expressions.
 * Supports inline math: $...$, \(...\), \\(...\\)
 * Supports display math: $$...$$, \[...\], \\[...\\]
 * Also preserves MathML tags for browser-native rendering
 *
 * This component is CSP-safe and works in Chrome Extensions.
 */
const MathRenderer = ({ html, className = "" }: MathRendererProps) => {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!containerRef.current || !html) return;

    const container = containerRef.current;

    /**
     * Processes HTML string and replaces math expressions with KaTeX-rendered HTML
     */
    const processMathInHTML = (htmlString: string): string => {
      // Replace literal escape sequences from API payloads (render as visible text otherwise)
      // Use (?!\w) to avoid breaking LaTeX: \right, \nu, \tan etc. must stay intact
      let processed = htmlString.replace(/\\r\\n/g, "\n");
      processed = processed.replace(/\\n(?!\w)/g, "\n");
      processed = processed.replace(/\\r(?!\w)/g, "\n");
      processed = processed.replace(/\\t(?!\w)/g, "\t");

      // Strip zero-width/invisible chars that can break layout or selection
      processed = processed.replace(/[\u200B-\u200D\uFEFF\u2060]/g, "");

      // Decode double-encoded HTML entities (e.g. &amp;lt; -> &lt; -> <)
      const decodeHTMLEntities = (text: string): string => {
        const textarea = document.createElement("textarea");
        textarea.innerHTML = text;
        return textarea.value;
      };
      for (let i = 0; i < 2; i++) {
        const decoded = decodeHTMLEntities(processed);
        if (decoded === processed) break;
        processed = decoded;
      }

      // Normalize excessive non-breaking spaces (multiple &nbsp; in a row)
      // Replace sequences of &nbsp; with a single space to prevent layout issues
      processed = processed.replace(/(&nbsp;\s*){2,}/g, " ");

      // Normalize double-backslash math delimiters to single backslash
      // API sometimes returns \\( \\) instead of \( \)
      processed = processed.replace(/\\\\\(/g, "\\(");
      processed = processed.replace(/\\\\\)/g, "\\)");
      processed = processed.replace(/\\\\\[/g, "\\[");
      processed = processed.replace(/\\\\\]/g, "\\]");

      // Also handle cases with extra spaces like "\ \)" -> "\)"
      processed = processed.replace(/\\\s+\\\)/g, "\\)");
      processed = processed.replace(/\\\s+\\\]/g, "\\]");

      // Some API payloads send encoded KaTeX/MathML markup (e.g. &lt;span class="katex"&gt;)
      // Decode once so browser can build proper nodes instead of showing literal tags.
      const decodeEncodedMathBlocks = (input: string): string =>
        input.replace(
          /(&lt;span\b(?=[^&]*(?:\bclass\s*=\s*(?:"|&quot;|'))[^"'&]*(?:\bkatex\b|\bkatex-html\b|\bkatex-display\b)[^"'&]*(?:"|&quot;|'))[\s\S]*?&lt;\/span&gt;|&lt;(?:math|mrow|mi|mo|mn|msup|msub|msubsup|mfrac|msqrt|mroot|mtext|mspace|mover|munder|munderover|mtable|mtr|mtd|semantics|annotation|annotation-xml)\b[\s\S]*?&lt;\/(?:math|mrow|mi|mo|mn|msup|msub|msubsup|mfrac|msqrt|mroot|mtext|mspace|mover|munder|munderover|mtable|mtr|mtd|semantics|annotation|annotation-xml)&gt;)/gi,
          (encodedBlock) => decodeHTMLEntities(encodedBlock),
        );

      processed = decodeEncodedMathBlocks(processed);

      // Remove HTML line break tags from LaTeX content
      // <br /> tags should not appear in LaTeX math expressions
      const removeBRTags = (text: string): string => {
        // Match <br>, <br/>, <br />, <BR>, etc. with optional whitespace
        return text.replace(/<br\s*\/?>/gi, "");
      };

      // First, preserve MathML tags by replacing them with placeholders
      // MathML will be rendered natively by the browser
      const mathmlPlaceholders: string[] = [];
      processed = processed.replace(
        /<math[^>]*>[\s\S]*?<\/math>/gi,
        (match) => {
          const placeholder = `__MATHML_PLACEHOLDER_${mathmlPlaceholders.length}__`;
          mathmlPlaceholders.push(match);
          return placeholder;
        },
      );

      // Render equation environments commonly returned by APIs
      // Example: \begin{equation} ... \end{equation}
      processed = processed?.replace(
        /\\begin\{equation\*?\}([\s\S]*?)\\end\{equation\*?\}/g,
        (match, mathContent) => {
          try {
            let cleaned = mathContent.trim();
            cleaned = removeBRTags(cleaned);
            const decodedContent = decodeHTMLEntities(cleaned);
            return katex.renderToString(decodedContent, {
              throwOnError: false,
              displayMode: true,
            });
          } catch (error) {
            console.warn("KaTeX equation environment error:", error);
            return match;
          }
        },
      );

      // Process display math first ($$...$$ and \[...\])
      // This must be done before inline math to avoid conflicts
      // Smart mode: only use display (centered block) for complex expressions
      // containing block-level commands; simple expressions render inline
      processed = processed?.replace(
        /\$\$([^$]+?)\$\$/g,
        (match, mathContent) => {
          try {
            let cleaned = mathContent.trim();
            // Remove HTML line break tags
            cleaned = removeBRTags(cleaned);
            // Decode HTML entities in math content before rendering
            const decodedContent = decodeHTMLEntities(cleaned);
            // Use display mode only for expressions with block-level commands
            const hasBlockCommands =
              /\\(?:frac|dfrac|cfrac|tfrac|sqrt|sum|prod|int|iint|iiint|oint|lim|begin|matrix|pmatrix|bmatrix|vmatrix|cases|align|array|gathered|split)/.test(
                decodedContent,
              );
            return katex.renderToString(decodedContent, {
              throwOnError: false,
              displayMode: hasBlockCommands,
            });
          } catch (error) {
            console.warn("KaTeX display math error:", error);
            return match;
          }
        },
      );

      // Handle \[...\] - display math
      // Need to handle nested brackets correctly (same as \(...\))
      const processDisplayMath = (str: string): string => {
        const results: Array<{ start: number; end: number; content: string }> =
          [];
        let i = 0;

        // Find all \[...\] pairs
        while (i < str.length) {
          const openIndex = str.indexOf("\\[", i);
          if (openIndex === -1) break;

          // Find the matching \]
          let depth = 0;
          let j = openIndex + 2; // Skip past \[
          let found = false;

          while (j < str.length) {
            // Check for nested \[
            if (str[j] === "\\" && j + 1 < str.length && str[j + 1] === "[") {
              depth++;
              j += 2;
            }
            // Check for \]
            else if (
              str[j] === "\\" &&
              j + 1 < str.length &&
              str[j + 1] === "]"
            ) {
              if (depth === 0) {
                // Found matching closing delimiter
                results.push({
                  start: openIndex,
                  end: j + 2,
                  content: str.substring(openIndex + 2, j),
                });
                i = j + 2;
                found = true;
                break;
              } else {
                depth--;
                j += 2;
              }
            } else {
              j++;
            }
          }

          if (!found) {
            i = openIndex + 2; // Skip this \[ if no match found
          }
        }

        // Replace from right to left to avoid index shifting
        for (let k = results.length - 1; k >= 0; k--) {
          const { start, end, content } = results[k];
          try {
            let cleaned = content.trim();
            // Remove HTML line break tags
            cleaned = removeBRTags(cleaned);
            if (cleaned) {
              // Only render if content is not empty
              // Decode HTML entities before rendering
              const decodedContent = decodeHTMLEntities(cleaned);
              const rendered = katex.renderToString(decodedContent, {
                throwOnError: false,
                displayMode: true,
              });
              str = str.substring(0, start) + rendered + str.substring(end);
            }
          } catch (error) {
            console.warn(
              "KaTeX display math error:",
              error,
              "Content:",
              content,
            );
            // Keep original if rendering fails
          }
        }

        return str;
      };

      processed = processDisplayMath(processed);

      // Process inline math ($...$ and \(...\))
      // Since display math is already processed, we can safely match single $ delimiters
      // Note: $ delimiters are less common in the API, but we support them
      processed = processed.replace(/\$([^$\n]+?)\$/g, (match, mathContent) => {
        try {
          let cleaned = mathContent.trim();
          // Remove HTML line break tags
          cleaned = removeBRTags(cleaned);
          // Skip empty math expressions
          if (!cleaned) {
            return match;
          }
          // Check if already rendered
          if (match.includes("katex")) {
            return match;
          }
          // Decode HTML entities before rendering
          const decodedContent = decodeHTMLEntities(cleaned);
          return katex.renderToString(decodedContent, {
            throwOnError: false,
            displayMode: false,
          });
        } catch (error) {
          console.warn("KaTeX inline math error:", error);
          return match;
        }
      });

      // Handle \(...\) - this is the common case from API
      // Need to handle nested parentheses correctly
      // Use a function to find and replace all \(...\) patterns
      const processInlineMath = (str: string): string => {
        const results: Array<{ start: number; end: number; content: string }> =
          [];
        let i = 0;

        // Find all \(...\) pairs
        while (i < str.length) {
          const openIndex = str.indexOf("\\(", i);
          if (openIndex === -1) break;

          // Find the matching \)
          let depth = 0;
          let j = openIndex + 2; // Skip past \(
          let found = false;

          while (j < str.length) {
            // Check for nested \(
            if (str[j] === "\\" && j + 1 < str.length && str[j + 1] === "(") {
              depth++;
              j += 2;
            }
            // Check for \)
            else if (
              str[j] === "\\" &&
              j + 1 < str.length &&
              str[j + 1] === ")"
            ) {
              if (depth === 0) {
                // Found matching closing delimiter
                results.push({
                  start: openIndex,
                  end: j + 2,
                  content: str.substring(openIndex + 2, j),
                });
                i = j + 2;
                found = true;
                break;
              } else {
                depth--;
                j += 2;
              }
            } else {
              j++;
            }
          }

          if (!found) {
            i = openIndex + 2; // Skip this \( if no match found
          }
        }

        // Replace from right to left to avoid index shifting
        for (let k = results.length - 1; k >= 0; k--) {
          const { start, end, content } = results[k];
          try {
            let cleaned = content.trim();
            // Remove HTML line break tags
            cleaned = removeBRTags(cleaned);
            // Normalize whitespace
            cleaned = cleaned.replace(/\s+/g, " ");
            // Skip empty math expressions
            if (!cleaned) {
              continue;
            }
            // Check if already rendered (contains KaTeX class)
            if (str.substring(start, end).includes("katex")) {
              continue;
            }
            // Decode HTML entities before rendering
            const decodedContent = decodeHTMLEntities(cleaned);
            const rendered = katex.renderToString(decodedContent, {
              throwOnError: false,
              displayMode: false,
            });
            str = str.substring(0, start) + rendered + str.substring(end);
          } catch (error) {
            console.warn(
              "KaTeX inline math error:",
              error,
              "Content:",
              content,
            );
            // Keep original if rendering fails
          }
        }

        return str;
      };

      processed = processInlineMath(processed);

      // Restore MathML placeholders
      mathmlPlaceholders.forEach((mathml, index) => {
        processed = processed.replace(
          `__MATHML_PLACEHOLDER_${index}__`,
          mathml,
        );
      });

      return processed;
    };

    /**
     * Recover malformed pre-rendered KaTeX blocks from API payloads.
     * Some responses include only .katex-mathml (which KaTeX CSS hides)
     * or broken/incomplete .katex-html trees. We rebuild from annotation LaTeX
     * whenever possible, otherwise fall back to visible text.
     */
    const recoverMalformedKatex = (fragment: DocumentFragment): void => {
      const stripInvisibleChars = (text: string): string =>
        text.replace(/[\u200B-\u200D\uFEFF\s]+/g, "").trim();

      const createNodeFromKatex = (
        latex: string,
        displayMode = false,
      ): Element | null => {
        try {
          const rendered = katex.renderToString(latex, {
            throwOnError: false,
            displayMode,
          });
          const wrapper = document.createElement("span");
          wrapper.innerHTML = rendered;
          return wrapper.firstElementChild;
        } catch (error) {
          console.warn("KaTeX recovery render error:", error, "Latex:", latex);
          return null;
        }
      };

      const katexNodes = Array.from(fragment.querySelectorAll("span.katex"));

      for (const katexNode of katexNodes) {
        const htmlNode = katexNode.querySelector(".katex-html");
        const hasVisibleKatexHtml =
          !!htmlNode &&
          stripInvisibleChars(htmlNode.textContent ?? "").length > 0;

        if (hasVisibleKatexHtml) {
          continue;
        }

        const mathmlNode = katexNode.querySelector(".katex-mathml");
        if (!mathmlNode) {
          continue;
        }

        const annotation = mathmlNode
          .querySelector('annotation[encoding="application/x-tex"]')
          ?.textContent?.trim();

        if (annotation) {
          const recoveredNode = createNodeFromKatex(annotation);
          if (recoveredNode) {
            katexNode.replaceWith(recoveredNode);
            continue;
          }
        }

        const fallbackText = (mathmlNode.textContent ?? "").trim();
        if (fallbackText) {
          katexNode.replaceWith(document.createTextNode(fallbackText));
        }
      }
    };

    // Process the HTML and set it
    const processedHTML = processMathInHTML(html);
    // Avoid direct innerHTML assignment (MV3 hardening)
    const fragment = document
      .createRange()
      .createContextualFragment(processedHTML);
    recoverMalformedKatex(fragment);

    // Apply subtle font-size boost for math readability without breaking layout
    fragment.querySelectorAll("span.katex").forEach((node) => {
      const element = node as HTMLElement;
      element.style.fontSize = "1.3em";
    });

    fragment.querySelectorAll("math").forEach((node) => {
      const math = node as HTMLElement;
      // Subtle size increase only - avoid layout-breaking properties
      math.style.fontSize = "1.3em";
    });

    container.replaceChildren(fragment);
  }, [html]);

  return (
    <div
      ref={containerRef}
      className={`math-renderer ${className}`}
      style={{
        wordWrap: "break-word",
        overflowWrap: "break-word",
        whiteSpace: "normal",
      }}
    />
  );
};

export default MathRenderer;
