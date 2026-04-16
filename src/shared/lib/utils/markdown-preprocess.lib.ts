/**
 * Preprocesses markdown content from backend to fix escaped characters
 * Converts escaped newlines, tabs, and other escape sequences to their actual characters
 * Handles Markdown line break requirements
 * Protects LaTeX math expressions from being corrupted during preprocessing
 * @param markdown - Raw markdown string from backend (may contain escaped characters)
 * @returns Processed markdown string with actual line breaks and characters
 */
export const preprocessMarkdown = (markdown: string | undefined | null): string => {
  if (!markdown) {
    return "";
  }

  let processed = markdown;

  // Debug: Log if we detect escaped newlines
  const hasEscapedNewlines = processed.includes("\\n");
  if (hasEscapedNewlines) {
    console.log("preprocessMarkdown", { 
      hasEscapedNewlines, 
      sample: processed.substring(0, 200) 
    });
  }

  // Protect LaTeX math expressions before preprocessing
  // Store math expressions with placeholders to restore later
  const mathPlaceholders: string[] = [];
  const mathPlaceholderPrefix = "___MATH_PLACEHOLDER___";

  // Protect display math blocks ($$...$$) - must be done first as they can contain $
  // Match non-greedy to handle multiple math blocks
  processed = processed.replace(/\$\$[\s\S]*?\$\$/g, (match) => {
    const placeholder = `${mathPlaceholderPrefix}${mathPlaceholders.length}___`;
    mathPlaceholders.push(match);
    return placeholder;
  });

  // Protect inline math ($...$) - but avoid matching display math
  // Match $ followed by content until closing $, handling LaTeX commands and escaped characters
  // This pattern handles LaTeX commands like \left, \right, \theta, \frac, etc.
  processed = processed.replace(/\$(?![$])((?:[^$\\]|\\.|\\[a-zA-Z@]+)+?)\$(?![$])/g, (match) => {
    const placeholder = `${mathPlaceholderPrefix}${mathPlaceholders.length}___`;
    mathPlaceholders.push(match);
    return placeholder;
  });

  // Handle escaped backslashes first to avoid conflicts
  // Replace \\ with a temporary placeholder
  const backslashPlaceholder = "___BS_PLACEHOLDER___";
  processed = processed.replace(/\\\\/g, backslashPlaceholder);
  
  // Replace escaped newlines (\n) with actual newlines
  // This regex matches a literal backslash followed by 'n'
  processed = processed.replace(/\\n/g, "\n");
  
  // Replace escaped tabs (\t) with actual tabs
  processed = processed.replace(/\\t/g, "\t");
  
  // Replace escaped carriage returns (\r) with actual carriage returns
  processed = processed.replace(/\\r/g, "\r");
  
  // Restore backslashes
  processed = processed.replace(new RegExp(backslashPlaceholder, "g"), "\\");
  
  // In Markdown, single newlines within paragraphs don't create line breaks by default
  // Double newlines create paragraph breaks (which is correct)
  // For single newlines that should create line breaks, we need two spaces before them
  
  // Split by double newlines to preserve paragraph breaks
  const paragraphs = processed.split(/\n\n+/);
  
  const processedParagraphs = paragraphs.map((paragraph) => {
    const trimmed = paragraph.trim();
    if (!trimmed) {
      return paragraph;
    }
    
    // Check if this is a markdown block element (header, list, code, etc.)
    const isBlockElement = /^#{1,6}\s/.test(trimmed) || // Headers
                          /^[-*+]\s/.test(trimmed) || // Unordered list
                          /^\d+\.\s/.test(trimmed) || // Ordered list
                          /^```/.test(trimmed) || // Code block
                          /^>\s/.test(trimmed) || // Blockquote
                          /^\|/.test(trimmed) || // Table
                          /^---/.test(trimmed); // Horizontal rule
    
    if (isBlockElement) {
      // For block elements, preserve structure
      return paragraph;
    }
    
    // For regular paragraphs, convert single newlines to Markdown line breaks
    // by adding two spaces before the newline (Markdown standard)
    // This ensures line breaks are rendered in react-markdown
    return paragraph.replace(/([^\n])\n(?!\n)/g, "$1  \n");
  });
  
  processed = processedParagraphs.join("\n\n");

  // Restore LaTeX math expressions
  mathPlaceholders.forEach((mathExpr, index) => {
    const placeholder = `${mathPlaceholderPrefix}${index}___`;
    processed = processed.replace(placeholder, mathExpr);
  });
  
  return processed;
};
