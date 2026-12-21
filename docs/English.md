# XytlxTextMend

A local, bilingual whitespace cleaner. Download [XytlxTextMend.html](../XytlxTextMend.html), open it in Edge or Chrome, and choose **EN**. Try a sample or paste plain text, inspect the preview, then copy it or save a TXT file. If the clipboard buttons are blocked, use your usual paste and copy shortcuts.

- **Everyday** reduces redundant spacing, trims ordinary line edges and joins lines after commas.
- **PDF text** works on text you already copied. It also joins unfinished lines and closes gaps between Chinese characters. Review headings, tables and formulas. No OCR or PDF parsing.
- **Code** removes only the exact indentation shared across nonempty lines. Relative indentation, line breaks and trailing spaces remain. Always check before running commands elsewhere.

Use **Options** to change rules and **Review edits** to restore individual changes. Changing the input, mode or rules recalculates edits. **Undo** returns to recent states. The page keeps a limited in-memory history. Reload to discard it.

The app makes no network requests and runs no pasted text. It reads clipboard text only when you paste or click Paste text. It does not control the system clipboard history or downloaded files. Input is limited to 200,000 UTF-16 code units per pass. Import UTF-8 TXT or BOM-marked UTF-16 TXT. Output is UTF-8 with BOM and LF line breaks.

The optional unpacked Manifest V3 extension opens a local tab. It requests no host or clipboard permissions at installation. See [development notes](testing.md) and the [MIT license](../LICENSE).
