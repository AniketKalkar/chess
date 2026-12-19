"use strict";
/* Chess engine: move generation, rules, alpha-beta search, evaluation. */
var VALUE = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 0 };
var PIECE_NAME = { k: "king", q: "queen", r: "rook", b: "bishop", n: "knight", p: "pawn" };

function opp(c) { return c === "w" ? "b" : "w"; }
function rowOf(i) { return (i / 8) | 0; }
function colOf(i) { return i % 8; }
function inside(r, c) { return r >= 0 && r < 8 && c >= 0 && c < 8; }

var nextId = 1;
function startState() {
  var back = ["r", "n", "b", "q", "k", "b", "n", "r"];
  var board = new Array(64).fill(null);
  for (var c = 0; c < 8; c++) {
    board[c] = { id: nextId++, t: back[c], c: "b" };
    board[8 + c] = { id: nextId++, t: "p", c: "b" };
    board[48 + c] = { id: nextId++, t: "p", c: "w" };
    board[56 + c] = { id: nextId++, t: back[c], c: "w" };
  }
  var s = {
    board: board, turn: "w",
    castling: { K: true, Q: true, k: true, q: true },
    ep: -1, half: 0,
    capByW: [], capByB: [],
    lastMove: null, moveCount: 0,
    posCounts: {}
  };
  s.posCounts[posKey(s)] = 1;
  return s;
}
function cloneState(s, light) {
  // light clones (engine search) share the bookkeeping arrays/objects and
  // never mutate them — only the board matters there.
  return {
    board: s.board.map(function (p) { return p ? { id: p.id, t: p.t, c: p.c } : null; }),
    turn: s.turn,
    castling: { K: s.castling.K, Q: s.castling.Q, k: s.castling.k, q: s.castling.q },
    ep: s.ep, half: s.half,
    capByW: light ? s.capByW : s.capByW.slice(),
    capByB: light ? s.capByB : s.capByB.slice(),
    lastMove: s.lastMove ? { from: s.lastMove.from, to: s.lastMove.to } : null,
    moveCount: s.moveCount,
    posCounts: light ? s.posCounts : Object.assign({}, s.posCounts)
  };
}
function posKey(s) {
  var k = s.turn;
  for (var i = 0; i < 64; i++) {
    var p = s.board[i];
    k += p ? (p.c === "w" ? p.t.toUpperCase() : p.t) : ".";
  }
  k += (s.castling.K ? "K" : "") + (s.castling.Q ? "Q" : "") +
       (s.castling.k ? "k" : "") + (s.castling.q ? "q" : "") + s.ep;
  return k;
}

var KNIGHT_D = [[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]];
var KING_D = [[-1,-1],[-1,0],[-1,1],[0,-1],[0,1],[1,-1],[1,0],[1,1]];
var BISHOP_D = [[-1,-1],[-1,1],[1,-1],[1,1]];
var ROOK_D = [[-1,0],[1,0],[0,-1],[0,1]];

function isAttacked(board, sq, by) {
  var r = rowOf(sq), c = colOf(sq), i, nr, nc, p;
  // pawns: a pawn of colour `by` sits one row behind its attack direction
  var pr = by === "w" ? r + 1 : r - 1;
  for (i = -1; i <= 1; i += 2) {
    nc = c + i;
    if (inside(pr, nc)) { p = board[pr * 8 + nc]; if (p && p.c === by && p.t === "p") return true; }
  }
  for (i = 0; i < 8; i++) {
    nr = r + KNIGHT_D[i][0]; nc = c + KNIGHT_D[i][1];
    if (inside(nr, nc)) { p = board[nr * 8 + nc]; if (p && p.c === by && p.t === "n") return true; }
    nr = r + KING_D[i][0]; nc = c + KING_D[i][1];
    if (inside(nr, nc)) { p = board[nr * 8 + nc]; if (p && p.c === by && p.t === "k") return true; }
  }
  var dirs = [[BISHOP_D, "b"], [ROOK_D, "r"]];
  for (var d = 0; d < 2; d++) {
    for (i = 0; i < 4; i++) {
      nr = r; nc = c;
      while (true) {
        nr += dirs[d][0][i][0]; nc += dirs[d][0][i][1];
        if (!inside(nr, nc)) break;
        p = board[nr * 8 + nc];
        if (p) {
          if (p.c === by && (p.t === dirs[d][1] || p.t === "q")) return true;
          break;
        }
      }
    }
  }
  return false;
}
function kingSq(board, color) {
  for (var i = 0; i < 64; i++) {
    var p = board[i];
    if (p && p.t === "k" && p.c === color) return i;
  }
  return -1;
}
function inCheck(board, color) {
  var k = kingSq(board, color);
  return k >= 0 && isAttacked(board, k, opp(color));
}

function pseudoMoves(s, color) {
  var board = s.board, moves = [];
  for (var i = 0; i < 64; i++) {
    var p = board[i];
    if (!p || p.c !== color) continue;
    var r = rowOf(i), c = colOf(i), j, nr, nc, q;
    function add(to, extra) {
      var m = { from: i, to: to, piece: p.t, captured: board[to] ? board[to].t : null,
                promotion: null, castle: null, epCapture: false, double: false };
      if (extra) for (var k in extra) m[k] = extra[k];
      moves.push(m);
    }
    if (p.t === "p") {
      var dir = color === "w" ? -1 : 1;
      var startRow = color === "w" ? 6 : 1;
      var promoRow = color === "w" ? 0 : 7;
      nr = r + dir;
      if (inside(nr, c) && !board[nr * 8 + c]) {
        if (nr === promoRow) {
          ["q", "r", "b", "n"].forEach(function (pr) { add(nr * 8 + c, { promotion: pr }); });
        } else {
          add(nr * 8 + c);
          if (r === startRow && !board[(r + 2 * dir) * 8 + c]) {
            add((r + 2 * dir) * 8 + c, { double: true });
          }
        }
      }
      for (j = -1; j <= 1; j += 2) {
        nc = c + j;
        if (!inside(nr, nc)) continue;
        var to = nr * 8 + nc;
        q = board[to];
        if (q && q.c !== color) {
          if (nr === promoRow) {
            ["q", "r", "b", "n"].forEach(function (pr) { add(to, { promotion: pr }); });
          } else add(to);
        } else if (!q && to === s.ep) {
          add(to, { epCapture: true, captured: "p" });
        }
      }
    } else if (p.t === "n" || p.t === "k") {
      var ds = p.t === "n" ? KNIGHT_D : KING_D;
      for (j = 0; j < 8; j++) {
        nr = r + ds[j][0]; nc = c + ds[j][1];
        if (!inside(nr, nc)) continue;
        q = board[nr * 8 + nc];
        if (!q || q.c !== color) add(nr * 8 + nc);
      }
      if (p.t === "k") addCastles(s, color, i, add);
    } else {
      var slide = p.t === "b" ? BISHOP_D : p.t === "r" ? ROOK_D : KING_D;
      for (j = 0; j < slide.length; j++) {
        nr = r; nc = c;
        while (true) {
          nr += slide[j][0]; nc += slide[j][1];
          if (!inside(nr, nc)) break;
          q = board[nr * 8 + nc];
          if (!q) add(nr * 8 + nc);
          else { if (q.c !== color) add(nr * 8 + nc); break; }
        }
      }
    }
  }
  return moves;
}
function addCastles(s, color, kingFrom, add) {
  var board = s.board, enemy = opp(color);
  var home = color === "w" ? 60 : 4;
  if (kingFrom !== home || inCheck(board, color)) return;
  var rights = color === "w" ? ["K", "Q"] : ["k", "q"];
  // king side: squares home+1, home+2 empty and not attacked; rook at home+3
  if (s.castling[rights[0]] && board[home + 3] && board[home + 3].t === "r" && board[home + 3].c === color &&
      !board[home + 1] && !board[home + 2] &&
      !isAttacked(board, home + 1, enemy) && !isAttacked(board, home + 2, enemy)) {
    add(home + 2, { castle: "K" });
  }
  if (s.castling[rights[1]] && board[home - 4] && board[home - 4].t === "r" && board[home - 4].c === color &&
      !board[home - 1] && !board[home - 2] && !board[home - 3] &&
      !isAttacked(board, home - 1, enemy) && !isAttacked(board, home - 2, enemy)) {
    add(home - 2, { castle: "Q" });
  }
}

function applyMove(s, m, light) {
  var n = cloneState(s, light);
  var piece = n.board[m.from];
  var capturedPiece = null;
  if (m.epCapture) {
    var capSq = m.to + (piece.c === "w" ? 8 : -8);
    capturedPiece = n.board[capSq];
    n.board[capSq] = null;
  } else if (n.board[m.to]) {
    capturedPiece = n.board[m.to];
  }
  n.board[m.to] = piece;
  n.board[m.from] = null;
  if (m.promotion) piece.t = m.promotion;
  if (m.castle === "K") {
    n.board[m.to - 1] = n.board[m.to + 1]; n.board[m.to + 1] = null;
  } else if (m.castle === "Q") {
    n.board[m.to + 1] = n.board[m.to - 2]; n.board[m.to - 2] = null;
  }
  // castling rights
  if (piece.t === "k" || m.castle) {
    if (piece.c === "w") { n.castling.K = false; n.castling.Q = false; }
    else { n.castling.k = false; n.castling.q = false; }
  }
  var cornerRight = { 63: "K", 56: "Q", 7: "k", 0: "q" };
  if (cornerRight[m.from]) n.castling[cornerRight[m.from]] = false;
  if (cornerRight[m.to]) n.castling[cornerRight[m.to]] = false;
  n.ep = m.double ? (m.from + m.to) / 2 : -1;
  n.half = (m.piece === "p" || capturedPiece) ? 0 : n.half + 1;
  if (capturedPiece && !light) {
    if (piece.c === "w") n.capByW.push(capturedPiece.t);
    else n.capByB.push(capturedPiece.t);
  }
  n.lastMove = { from: m.from, to: m.to };
  n.moveCount = s.moveCount + 1;
  n.turn = opp(s.turn);
  if (!light) {
    var key = posKey(n);
    n.posCounts[key] = (n.posCounts[key] || 0) + 1;
  }
  return n;
}

function legalMoves(s, color) {
  return pseudoMoves(s, color).filter(function (m) {
    var n = applyMove(s, m, true);
    return !inCheck(n.board, color);
  });
}
function insufficientMaterial(board) {
  var minors = [];
  for (var i = 0; i < 64; i++) {
    var p = board[i];
    if (!p || p.t === "k") continue;
    if (p.t === "p" || p.t === "r" || p.t === "q") return false;
    minors.push({ t: p.t, c: p.c, sqColor: (rowOf(i) + colOf(i)) % 2 });
  }
  if (minors.length <= 1) return true;
  if (minors.length === 2 && minors[0].t === "b" && minors[1].t === "b" &&
      minors[0].c !== minors[1].c && minors[0].sqColor === minors[1].sqColor) return true;
  return false;
}
/* Returns null if game continues, else {type:'checkmate'|'stalemate'|'draw', winner} */
function gameResult(s) {
  var moves = legalMoves(s, s.turn);
  if (moves.length === 0) {
    if (inCheck(s.board, s.turn)) return { type: "checkmate", winner: opp(s.turn) };
    return { type: "stalemate", winner: null };
  }
  if (s.half >= 100 || insufficientMaterial(s.board)) return { type: "draw", winner: null };
  if ((s.posCounts[posKey(s)] || 0) >= 3) return { type: "draw", winner: null };
  return null;
}

/* ---------- engine: minimax + alpha-beta, material + piece-square tables ---------- */
var PST = {
  p: [0,0,0,0,0,0,0,0, 50,50,50,50,50,50,50,50, 10,10,20,30,30,20,10,10,
      5,5,10,25,25,10,5,5, 0,0,0,20,20,0,0,0, 5,-5,-10,0,0,-10,-5,5,
      5,10,10,-20,-20,10,10,5, 0,0,0,0,0,0,0,0],
  n: [-50,-40,-30,-30,-30,-30,-40,-50, -40,-20,0,0,0,0,-20,-40,
      -30,0,10,15,15,10,0,-30, -30,5,15,20,20,15,5,-30,
      -30,0,15,20,20,15,0,-30, -30,5,10,15,15,10,5,-30,
      -40,-20,0,5,5,0,-20,-40, -50,-40,-30,-30,-30,-30,-40,-50],
  b: [-20,-10,-10,-10,-10,-10,-10,-20, -10,0,0,0,0,0,0,-10,
      -10,0,5,10,10,5,0,-10, -10,5,5,10,10,5,5,-10,
      -10,0,10,10,10,10,0,-10, -10,10,10,10,10,10,10,-10,
      -10,5,0,0,0,0,5,-10, -20,-10,-10,-10,-10,-10,-10,-20],
  r: [0,0,0,0,0,0,0,0, 5,10,10,10,10,10,10,5, -5,0,0,0,0,0,0,-5,
      -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5,
      -5,0,0,0,0,0,0,-5, 0,0,0,5,5,0,0,0],
  q: [-20,-10,-10,-5,-5,-10,-10,-20, -10,0,0,0,0,0,0,-10,
      -10,0,5,5,5,5,0,-10, -5,0,5,5,5,5,0,-5,
      0,0,5,5,5,5,0,-5, -10,5,5,5,5,5,0,-10,
      -10,0,5,0,0,0,0,-10, -20,-10,-10,-5,-5,-10,-10,-20],
  k: [-30,-40,-40,-50,-50,-40,-40,-30, -30,-40,-40,-50,-50,-40,-40,-30,
      -30,-40,-40,-50,-50,-40,-40,-30, -30,-40,-40,-50,-50,-40,-40,-30,
      -20,-30,-30,-40,-40,-30,-30,-20, -10,-20,-20,-20,-20,-20,-20,-10,
      20,20,0,0,0,0,20,20, 20,30,10,0,0,10,30,20]
};
function evaluate(s) { // from White's perspective
  var score = 0;
  for (var i = 0; i < 64; i++) {
    var p = s.board[i];
    if (!p) continue;
    var idx = p.c === "w" ? i : (7 - rowOf(i)) * 8 + colOf(i);
    var v = VALUE[p.t] + PST[p.t][idx];
    score += p.c === "w" ? v : -v;
  }
  return score;
}
function orderMoves(moves) {
  moves.sort(function (a, b) {
    var sa = (a.captured ? 10 * VALUE[a.captured] - VALUE[a.piece] / 10 : 0) + (a.promotion ? 900 : 0);
    var sb = (b.captured ? 10 * VALUE[b.captured] - VALUE[b.piece] / 10 : 0) + (b.promotion ? 900 : 0);
    return sb - sa;
  });
  return moves;
}
function search(s, depth, alpha, beta, ply) {
  if (depth === 0) return evaluate(s);
  var moves = orderMoves(legalMoves(s, s.turn));
  if (moves.length === 0) {
    if (inCheck(s.board, s.turn)) return s.turn === "w" ? -100000 + ply : 100000 - ply;
    return 0;
  }
  if (s.half >= 100 || insufficientMaterial(s.board)) return 0;
  var i, v;
  if (s.turn === "w") {
    v = -Infinity;
    for (i = 0; i < moves.length; i++) {
      v = Math.max(v, search(applyMove(s, moves[i], true), depth - 1, alpha, beta, ply + 1));
      alpha = Math.max(alpha, v);
      if (alpha >= beta) break;
    }
    return v;
  }
  v = Infinity;
  for (i = 0; i < moves.length; i++) {
    v = Math.min(v, search(applyMove(s, moves[i], true), depth - 1, alpha, beta, ply + 1));
    beta = Math.min(beta, v);
    if (alpha >= beta) break;
  }
  return v;
}
function pickEngineMove(s, difficulty) {
  var moves = orderMoves(legalMoves(s, s.turn));
  if (!moves.length) return null;
  var depth = difficulty === "easy" ? 1 : difficulty === "hard" ? 3 : 2;
  var noise = difficulty === "easy" ? 130 : difficulty === "medium" ? 18 : 0;
  var maximizing = s.turn === "w";
  var best = null, bestScore = maximizing ? -Infinity : Infinity;
  var scored = [];
  for (var i = 0; i < moves.length; i++) {
    var v = search(applyMove(s, moves[i], true), depth - 1, -Infinity, Infinity, 1);
    var jitter = noise ? (Math.random() * 2 - 1) * noise : 0;
    scored.push({ m: moves[i], v: v });
    var adj = v + (maximizing ? jitter : -jitter);
    if (maximizing ? adj > bestScore : adj < bestScore) { bestScore = adj; best = moves[i]; }
  }
  // Easy mode: sometimes just blunder a random move (but not into instant mate if avoidable)
  if (difficulty === "easy" && moves.length > 1 && Math.random() < 0.22) {
    var pool = scored.filter(function (x) {
      return maximizing ? x.v > -90000 : x.v < 90000;
    });
    if (pool.length) best = pool[(Math.random() * pool.length) | 0].m;
  }
  return best;
}
