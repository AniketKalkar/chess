"use strict";
/* Piece glyphs and SVG shapes for pawn/bishop. */
var GLYPH = { k: "\u265A", q: "\u265B", r: "\u265C", b: "\u265D", n: "\u265E", p: "\u265F" };
/* Pawn and bishop are drawn as shapes instead of font glyphs: in the symbol
   fonts the pawn renders as a fat blob and the bishop as a thin cross.
   Colours come from the --pf/--ps/--pd variables of the surrounding element,
   matching the white-fill/dark-outline and black-fill/cream-outline glyphs. */
function pieceSVG(t) {
  if (t === "p") {
    // slim Staunton pawn: small round head, collar, body tapering up, flared base
    return '<svg class="psvg psvg-p" viewBox="0 0 45 45" aria-hidden="true" focusable="false">' +
      '<path class="f" d="M18.7 19.4 A6.2 5.8 0 1 1 26.3 19.4' +
      ' C27.8 20.4 28.4 21.4 28.3 22.5 C27.4 23.3 26.5 23.7 26.2 24.4' +
      ' C26.4 28.6 27.9 33 30.3 36.3 C31.7 37.5 32.4 38.8 32.4 40.6' +
      ' L12.6 40.6 C12.6 38.8 13.3 37.5 14.7 36.3' +
      ' C17.1 33 18.6 28.6 18.8 24.4 C18.5 23.7 17.6 23.3 16.7 22.5' +
      ' C16.6 21.4 17.2 20.4 18.7 19.4 Z"/>' +
      '<path class="d" d="M17.1 22.5 Q22.5 24.1 27.9 22.5"/>' +
      '<path class="d" d="M14.9 37.4 Q22.5 38.8 30.1 37.4"/></svg>';
  }
  if (t === "b") {
    // wide mitre with a bold diagonal slit, ball on top, collar, solid base
    return '<svg class="psvg psvg-b" viewBox="0 0 45 45" aria-hidden="true" focusable="false">' +
      '<circle class="f" cx="22.5" cy="7.3" r="2.7"/>' +
      '<path class="f" d="M22.5 9.4 C27.8 13 32.5 17.2 32.5 21.9' +
      ' C32.5 26.5 29.5 29.9 26.5 31.5 C29 32.1 30.8 33.1 31.2 34.5' +
      ' C29.7 35.3 28.3 35.7 27.1 36 C30.2 37.3 33.8 38.7 34 41.4' +
      ' L11 41.4 C11.2 38.7 14.8 37.3 17.9 36' +
      ' C16.7 35.7 15.3 35.3 13.8 34.5 C14.2 33.1 16 32.1 18.5 31.5' +
      ' C15.5 29.9 12.5 26.5 12.5 21.9 C12.5 17.2 17.2 13 22.5 9.4 Z"/>' +
      '<path class="d slit" d="M18.2 15.2 L26.8 22.8"/>' +
      '<path class="d" d="M16.8 29.9 Q22.5 31.7 28.2 29.9"/>' +
      '<path class="d" d="M12.4 38.7 Q22.5 39.9 32.6 38.7"/></svg>';
  }
  return null;
}
function setPieceContent(el, t) {
  var svg = pieceSVG(t);
  if (svg) el.innerHTML = svg;
  else el.textContent = GLYPH[t];
}
function appendPieceIcon(parent, t) {
  var svg = pieceSVG(t);
  if (!svg) {
    var glyph = document.createElement("span");
    glyph.className = "picon picon-" + t;
    glyph.textContent = GLYPH[t];
    parent.appendChild(glyph);
    return;
  }
  var wrap = document.createElement("span");
  wrap.innerHTML = svg;
  parent.appendChild(wrap.firstChild);
}
