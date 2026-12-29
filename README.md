# LXTextMend

**0.2.1**  In the offline page, press **Alt + /** to find a button or field. Enter moves focus without activating it. Esc returns to your work. Keyboard focus is easier to see and the page respects reduced motion.


Repair pasted paragraphs and line breaks without losing the original text.

[**Download LXTextMend.html**](https://github.com/xytlx/LXTextMend/releases/latest/download/LXTextMend.html) · [All downloads](https://github.com/xytlx/LXTextMend/releases/latest) · [Chinese guide](README.zh-CN.md)

![The LXTextMend workspace using demonstration data](docs/preview.png)

## Getting started

Save **LXTextMend.html** and open it in a recent desktop version of Edge or Chrome. The source ZIP is for developers. The interface starts in English. Switch to Simplified Chinese in the app. If local preference storage is unavailable, the switch works for the current session.

1. Choose **Try a sample**, or paste your own text into **Original**. The cleaned copy appears beside it.
2. Select **Everyday** for spacing and paragraphs. Use **PDF text** for lines copied from a document, or **Code** to remove only shared indentation.
3. Open **Options** to control the individual rules. Select **Review edits** to restore a specific change. Copy the result or download a UTF-8 text file.

Changing a mode or an option recalculates the suggestions. Undo restores recent changes. If clipboard access is unavailable, use the keyboard shortcuts for paste and copy. Import one UTF-8 or BOM-marked UTF-16 TXT file at a time, up to 200,000 UTF-16 code units. Output uses LF and a UTF-8 byte order mark.

PDF cleanup works on copied text, without opening PDFs or recognizing scans. Inspect headings, tables and code before using the result. No text is uploaded. Edits remain in memory until the page reloads. The optional extension opens a local tab and requires no page or clipboard permissions at installation.

## Browser extension

Download [LXTextMend-Extension.zip](https://github.com/xytlx/LXTextMend/releases/latest/download/LXTextMend-Extension.zip) and extract it. In the browser extension settings, enable developer mode, choose **Load unpacked**, and select the folder containing `manifest.json`. Remove the extension from the same settings page. Managed browsers may restrict this option.

## Verification and support

The latest release provides the downloadable files and SHA256SUMS.txt. Keep the old version and export important data before upgrading. Check the new copy before retiring the previous one. For bug reports, include a small synthetic example and the app version. Never post private files or credentials.

[Build and test](docs/verification.md) · [Release notes](CHANGELOG.md) · [Rights and credits](RIGHTS.md) · [MIT license](LICENSE)
