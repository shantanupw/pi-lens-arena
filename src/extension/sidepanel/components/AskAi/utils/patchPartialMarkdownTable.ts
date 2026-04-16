/**
 * Finds all complete GFM table blocks in a string and returns their
 * character ranges. A table block is a contiguous run of lines starting
 * with `|` that includes at least a header, separator, and one data row.
 */
export interface TableRange {
  start: number;
  end: number;
}

export function findTableRanges(text: string): TableRange[] {
  if (!text.includes("|")) return [];

  const ranges: TableRange[] = [];
  const lines = text.split("\n");
  let charOffset = 0;
  let i = 0;

  while (i < lines.length) {
    const trimmed = lines[i].trimStart();
    if (trimmed.startsWith("|") && trimmed.endsWith("|")) {
      const blockStart = charOffset;
      let j = i;
      while (j < lines.length) {
        const lt = lines[j].trimStart();
        if (!lt.startsWith("|")) break;
        j++;
      }
      const lineCount = j - i;
      if (lineCount >= 3) {
        const sepLine = lines[i + 1]?.trimStart() ?? "";
        if (/^\|[\s\-:|]+\|/.test(sepLine)) {
          let blockEnd = blockStart;
          for (let k = i; k < j; k++) {
            blockEnd += lines[k].length + (k < lines.length - 1 ? 1 : 0);
          }
          ranges.push({ start: blockStart, end: blockEnd });
        }
      }
      charOffset = blockStart;
      for (let k = i; k < j; k++) {
        charOffset += lines[k].length + (k < lines.length - 1 ? 1 : 0);
      }
      i = j;
    } else {
      charOffset += lines[i].length + (i < lines.length - 1 ? 1 : 0);
      i++;
    }
  }

  return ranges;
}

/**
 * Given a target reveal index into `text`, snap it forward past any
 * table block it would land inside. If the index is before a table's end
 * but after its start, jump to the table's end so the table renders
 * completely in one frame.
 */
export function snapPastTables(text: string, index: number): number {
  const ranges = findTableRanges(text);
  for (const range of ranges) {
    if (index > range.start && index < range.end) {
      return range.end;
    }
  }
  return index;
}
