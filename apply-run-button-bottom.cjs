/**
 * 1) Brings the Run button in front of the footer bar (it was hidden behind it).
 * 2) Fixes page heights on phones/tablets so the bottom of the page is not cut off
 *    by the browser's address bar.
 *
 * Run once from the PROJECT ROOT (the folder that contains package.json):
 *
 *     node fix-run-button-and-mobile.cjs
 *
 * It only edits the end of src/pages/main/main.scss (safe to run twice).
 */
const fs = require('fs');
const path = require('path');

const file = path.join(process.cwd(), 'src', 'pages', 'main', 'main.scss');
if (!fs.existsSync(file)) {
    console.error('Could not find src/pages/main/main.scss - run this from the project root (next to package.json).');
    process.exit(1);
}

const START = '/* ===== RUN BUTTON AT BOTTOM (start) ===== */';
const END = '/* ===== RUN BUTTON AT BOTTOM (end) ===== */';
const VERSION = '/* run-button-fix v2 */';

const original = fs.readFileSync(file, 'utf8');
if (original.includes(VERSION)) {
    console.log('Already applied - nothing to do.');
    process.exit(0);
}

const eol = original.includes('\r\n') ? '\r\n' : '\n';
const text = original.replace(/\r\n/g, '\n');

const block = `${START}
${VERSION}
// ---- Run button: bottom centre, in front of the footer bar (desktop only) ----
// The wrapper and the footer bar both had z-index 2 and the footer is drawn later, so
// the footer was covering the button. Only the button moves; the Run panel
// (Summary / Transactions / Journal) stays where it was. No transform is put on the
// wrapper, because that would break the fixed-position Run panel.
@include desktop-screen {
    .main__run-strategy-wrapper {
        z-index: 3;
    }

    .main__run-strategy-wrapper .toolbar__section {
        position: fixed;
        bottom: 0;
        left: 50%;
        transform: translateX(-50%);
    }
}

// ---- Phones and tablets: use the visible height, not the full-screen height ----
// 100vh includes the browser's address bar, which cut off the bottom of the page.
// Browsers that do not know "dvh" simply ignore this and keep the old behaviour.
@supports (height: 100dvh) {
    .layout {
        height: 100dvh;
    }

    .bot.bot {
        --tab-content-height: calc(100dvh - 16.6rem);
        --tab-content-height-mobile: calc(100dvh - 12.6rem);
    }

    @include mobile-or-tablet-screen {
        .main {
            height: calc(100dvh - 6rem);
        }
    }
}
${END}`;

let next;
const s = text.indexOf(START);
const e = text.indexOf(END);
if (s !== -1 && e !== -1) {
    next = text.slice(0, s) + block + text.slice(e + END.length);
    console.log('Updated the earlier Run button block.');
} else {
    next = text.replace(/\s*$/, '\n') + '\n' + block + '\n';
    console.log('Added the Run button and phone-height block.');
}

fs.writeFileSync(file, next.replace(/\n/g, eol), 'utf8');
console.log('Done. Restart with:  npm run dev   (then refresh the browser with Ctrl + F5)');