"use strict";
/* FEN parsing, the 75 engine-verified puzzles, coach lines, and the random picker. */
/* ---------- FEN + puzzle data ---------- */
function parseFEN(fen) {
  var parts = fen.trim().split(/\s+/);
  var rows = parts[0].split("/");
  var board = new Array(64).fill(null);
  rows.forEach(function (row, r) {
    var c = 0;
    for (var i = 0; i < row.length; i++) {
      var ch = row[i];
      if (/\d/.test(ch)) c += +ch;
      else {
        board[r * 8 + c] = { id: nextId++, t: ch.toLowerCase(), c: ch === ch.toUpperCase() ? "w" : "b" };
        c++;
      }
    }
  });
  var cast = parts[2] || "-";
  var s = {
    board: board, turn: parts[1] || "w",
    castling: { K: cast.indexOf("K") >= 0, Q: cast.indexOf("Q") >= 0, k: cast.indexOf("k") >= 0, q: cast.indexOf("q") >= 0 },
    ep: -1, half: 0, capByW: [], capByB: [], lastMove: null, moveCount: 0, posCounts: {}
  };
  if (parts[3] && parts[3] !== "-") {
    s.ep = (8 - (+parts[3][1])) * 8 + (parts[3].charCodeAt(0) - 97);
  }
  s.posCounts[posKey(s)] = 1;
  return s;
}
function sqName(i) { return "abcdefgh"[colOf(i)] + (8 - rowOf(i)); }
function moveUCI(m) { return sqName(m.from) + sqName(m.to) + (m.promotion || ""); }
function uciToSquares(u) {
  function sq(s) { return (8 - (+s[1])) * 8 + (s.charCodeAt(0) - 97); }
  return { from: sq(u.slice(0, 2)), to: sq(u.slice(2, 4)), promotion: u[4] || null };
}
/* [fen, goal, motif, rating, solution line] — every puzzle engine-verified.
   Goal is mate-in-N (1/2/3), 0 = win material, or "queen" / "trap" /
   "promo" / "save" (only one move saves the position). The set is mixed
   on purpose and served in random order (see pickPuzzleId), so the array
   order carries no meaning. */
var PUZZLES = [["3r2k1/5ppp/n6b/p5B1/8/P6N/5PPP/6K1 b - -", 1, "Back-rank mate", 600, "d8d1"], ["rr4k1/p4ppp/3p4/8/1n6/4P3/5PPP/Q3K1N1 b - -", 0, "Knight fork", 750, "b4c2 e1d1 c2a1"], ["3k4/5ppp/4p3/1p1q4/5N2/N2P4/5PPP/2BR2K1 w - -", "queen", "Pinned queen", 800, "f4d5"], ["1n4k1/6p1/b7/p2N4/P7/5R2/1PP5/1NB3K1 w - -", 2, "Anastasia's mate", 900, "d5e7 g8h8 f3h3"], ["r3k3/8/PPN1pp1b/6pp/6b1/2N5/8/1R1R2K1 w - -", "trap", "Trapped rook", 800, "b6b7 a8b8 c6b8"], ["1n2k3/pp6/8/8/8/8/PPP2nPP/1N5K w - -", "save", "Only king move", 700, "h1g1"], ["2k5/8/n1r5/p7/6q1/1Bn5/5PPP/6K1 b - -", 3, "Knight check", 1300, "c3e2 g1f1 c6c1 b3d1 c1d1"], ["1rk5/P4pp1/5n2/5b2/7P/N4PP1/8/R2R2K1 w - -", "promo", "Deflection", 850, "d1d8 c8d8 a7b8q"], ["1k2r3/ppp5/n6p/1B6/7P/N6N/PPP5/1K6 b - -", 1, "Back-rank mate", 630, "e8e1"], ["4r1k1/5ppp/1pp2n2/8/1P1n4/R7/5PPP/2R3K1 b - -", 0, "Knight fork", 800, "d4e2 g1h1 e2c1"], ["r1b3k1/2n1n3/3pppp1/8/8/3PBN2/5PP1/6KQ b - -", "queen", "Skewer", 880, "a8a1 g1h2 a1h1"], ["1k4n1/1p6/7b/4N2p/7P/2R4B/5PP1/1K4N1 w - -", 2, "Anastasia's mate", 930, "e5d7 b8a8 c3a3"], ["r3k3/pppp1ppp/4n3/8/5P2/8/PPP5/R3R1K1 w - -", "trap", "Pinned knight", 900, "f4f5 e8f8 f5e6"], ["1n5k/ppp2Npp/8/8/8/8/PP6/1N2K3 b - -", "save", "Only king move", 810, "h8g8"], ["5k2/8/5r1n/7p/1q6/5nB1/PPP5/1K6 b - -", 3, "Knight check", 1350, "f3d2 b1c1 f6f1 g3e1 f1e1"], ["rn1r2k1/8/6p1/7p/1P6/5P1B/p7/1RK3NR b - -", "promo", "Deflection", 950, "d8d1 c1d1 a2b1q"], ["2k3q1/8/nppb4/p7/P4n2/1PP5/3N2PP/7K b - -", 1, "Queen mate", 650, "g8g2"], ["6k1/1b2nppp/1p1b4/8/1n6/4P3/5PPP/Q3K1N1 b - -", 0, "Knight fork", 850, "b4c2 e1d1 c2a1"], ["r5k1/pp3ppp/8/3q1N2/8/8/PP3PPP/R5K1 w - -", "queen", "Knight fork", 950, "f5e7 g8h8 e7d5"], ["r6k/ppp3pp/7N/8/2Q5/8/PPP5/1N4K1 w - -", 2, "Smothered mate", 970, "c4g8 a8g8 h6f7"], ["r3r1k1/ppp5/8/5p2/8/4N3/PPPP1PPP/R3K3 b - -", "trap", "Pinned knight", 1000, "f5f4 e1f1 f4e3"], ["4k3/7p/8/8/P2P3P/RP5b/1B2nqP1/5R1K w - -", "save", "Capture the attacker", 920, "f1f2"], ["k1n5/2p5/1p6/8/5B2/2r5/PPP3q1/1K6 b - -", 3, "Queen sacrifice", 1400, "g2c2 b1a1 c2d1 f4c1 c3c1"], ["r5k1/pppP1pp1/4N3/8/q7/8/P4PPP/6K1 w - -", "promo", "Promotion check", 1050, "d7d8q a8d8 e6d8"], ["1q3k2/8/4pn1p/6p1/2n5/6PP/PP2PP2/K4B2 b - -", 1, "Queen mate", 680, "b8b2"], ["6q1/5kpp/pp4pb/8/B4B2/4P2R/3P4/1NR3K1 w - -", 0, "Skewer", 900, "a4b3 f7f8 b3g8"], ["1k3r1r/3pn3/1p2pn2/5b2/8/2N1PN2/1PP5/QK6 b - -", "queen", "Skewer", 1030, "h8h1 b1a2 h1a1"], ["1n4k1/1pp5/b4r2/p7/P2n4/B7/6P1/1N4K1 b - -", 2, "Anastasia's mate", 1000, "d4e2 g1h1 f6h6"], ["4k3/b4p2/5n2/P5pp/1P1N4/4P2P/2P2P2/4R2K w - -", "trap", "Trapped bishop", 1100, "d4c6 a7b8 c6b8"], ["1nbr1r1k/4NQp1/7B/3p3p/8/8/6B1/4K2R b - -", "save", "Capture the attacker", 1030, "f8f7"], ["5n1k/8/5p2/7p/2B5/5r2/1q3PPP/6K1 b - -", 3, "Queen sacrifice", 1450, "b2f2 g1h1 f2e1 c4f1 f3f1"], ["6k1/p4ppp/8/Q7/8/4n3/PPPp1PP1/R5K1 b - -", "promo", "Promotion check", 1150, "d2d1q a1d1 e3d1"], ["2b3rk/2n3pp/7N/p7/2B5/B2PPP2/1P6/6K1 w - -", 1, "Smothered mate", 710, "h6f7"], ["6q1/5kpp/6pr/6B1/B6P/5NP1/1P1PP3/1N4K1 w - -", 0, "Skewer", 950, "a4b3 f7f8 b3g8"], ["1k3b1r/4n3/1pn2p2/5b2/2B5/3PPP2/1PP5/QK6 b - -", "queen", "Skewer", 1100, "h8h1 b1a2 h1a1"], ["1k3bn1/5pp1/2r4P/7p/4n3/7B/1P6/1K4N1 b - -", 2, "Anastasia's mate", 1030, "e4d2 b1a1 c6a6"], ["1n5k/3p1p2/r3p3/1p1n4/p7/5N2/B4PP1/4K1N1 b - -", "trap", "Trapped bishop", 1200, "d5c3 a2b1 c3b1"], ["6k1/6pp/6B1/8/q7/8/P4PPP/2B3K1 w - -", "save", "Block the mate", 1140, "g6h5"], ["5b1k/6pp/n4B2/8/P7/1P6/5Q2/1KR5 w - -", 3, "Bishop sacrifice", 1500, "f6g7 h8g7 c1g1 g7h8 f2f8"], ["r6k/1p1p1Ppp/p3N2n/8/8/2P5/2N5/4R1K1 w - -", "promo", "Promotion decoy", 1250, "f7f8q a8f8 e6f8"], ["1r3k2/8/4bp1p/6p1/8/2n1B1PN/5PBP/K5N1 b - -", 1, "Arabian mate", 730, "b8b1"], ["1k3r2/ppp5/b7/4N1pp/8/R3P3/PPP5/1K2R3 w - -", 0, "Knight fork", 1000, "e5d7 b8a8 d7f8"], ["1k2r2r/p7/1pn5/5b2/Pb6/2NP1N2/1PP5/QK6 b - -", "queen", "Skewer", 1180, "h8h1 b1a2 h1a1"], ["r5k1/1b3ppp/7n/6B1/8/7N/5PPP/R2R2K1 w - -", 2, "Deflection", 1070, "a1a8 b7a8 d1d8"], ["6k1/3p4/b1p1pn2/6p1/8/ppn2N2/6BP/R3K3 b - -", "trap", "Trapped rook", 1300, "b3b2 a1b1 c3b1"], ["3Q2k1/3Nqppp/6B1/3NB3/8/8/5r2/2bR2K1 b - -", "save", "Capture the attacker", 1250, "e7d8"], ["k1b5/pp6/2B5/6pp/8/6P1/2Q5/5RK1 w - -", 3, "Bishop sacrifice", 1550, "c6b7 a8b7 f1b1 b7a8 c2c8"], ["2r3k1/2pp4/7b/6p1/8/4n3/1P1P1pPP/R6K b - -", "promo", "Promotion decoy", 1350, "f2f1q a1f1 e3f1"], ["6k1/8/r7/8/2p5/P4P2/1PPPPpP1/2B4K b - -", 1, "Rook mate", 760, "a6h6"], ["1n1k4/pppq2p1/7n/8/8/5N1R/PPP1B3/1K5R w - -", 0, "Pin", 1050, "h1d1 d8e8 d1d7"], ["r5k1/ppp1qppp/8/6P1/4N3/8/PPP2P1P/4R1K1 w - -", "queen", "Discovered check", 1250, "e4f6 g7f6 e1e7"], ["r2r2k1/5ppp/7n/8/6b1/7N/1B3PPP/R5K1 b - -", 2, "Deflection", 1100, "a8a1 b2a1 d8d1"], ["r4b1k/3BN1pp/np6/8/Q7/8/8/5K2 w - -", 3, "Knight sacrifice", 1600, "e7g6 h7g6 a4h4 h8g8 d7e6"], ["4k3/2bp1p1p/3Q4/p5B1/6P1/2P2N1B/1P6/6K1 w - -", 1, "Dovetail mate", 790, "d6e7"], ["r3k3/pp3ppp/2n5/1B6/3P4/6P1/PPP5/1R4K1 w - -", 0, "Pin", 1100, "d4d5 a7a6 d5c6"], ["4k1r1/5ppp/4q3/8/P1B1N3/N7/2P2PPP/4R1K1 w - -", "queen", "Discovered attack", 1330, "e4d6 e8d8 e1e6"], ["1n4k1/ppp5/8/2q5/8/7n/PPP3PP/R6K b - -", 2, "Smothered mate", 1130, "c5g1 a1g1 h3f2"], ["k1b4r/pp1NB3/6pn/8/7Q/8/8/2K5 w - -", 3, "Knight sacrifice", 1650, "d7b6 a7b6 h4a4 a8b8 e7d6"], ["2k3r1/5p2/1p2b3/2b5/8/7q/1PPN1PPP/2B3K1 b - -", 1, "Pin mate", 820, "h3g2"], ["1r4k1/ppp5/6p1/3p4/1b6/2N5/PP3PPP/R3K3 b - -", 0, "Pin", 1150, "d5d4 a2a3 d4c3"], ["r3k3/1p2qp2/8/6B1/4B3/7N/PPP2PPP/4R1K1 w - -", "queen", "Discovered check", 1400, "e4c6 b7c6 e1e7"], ["1k5r/ppp3b1/b7/1B6/8/N7/PPP5/1K2R2R w - -", 2, "Deflection", 1170, "h1h8 g7h8 e1e8"], ["1k6/ppp1pnp1/Q4p1p/8/8/2P2N2/2N5/1R3K2 w - -", 1, "Pin mate", 840, "a6b7"], ["1n2r1k1/4nppp/7r/Q7/8/2P2N2/5PPP/4K2R b - -", 0, "Discovered attack", 1200, "e7c6 e1d1 c6a5"], ["k7/5ppp/8/5q2/8/n7/PP3PPP/K6R b - -", 2, "Smothered mate", 1200, "f5b1 h1b1 a3c2"], ["2rk4/2p4p/1p2p3/pB6/P7/1PPP2B1/3N4/1K6 w - -", 1, "Boden's mate", 870, "g3h4"], ["4k3/5ppp/2p4b/8/q5b1/7N/4NPPP/1R2R1K1 w - -", 0, "Discovered attack", 1250, "e2c3 e8d8 c3a4"], ["1k2r3/pppp4/B1b5/4N3/8/N7/PPP5/1K2R3 w - -", 2, "Removing the defender", 1230, "e5c6 d7c6 e1e8"], ["5rrk/3n3p/2p2P2/1p4N1/8/B1P5/P3N2R/6K1 w - -", 1, "Hook mate", 900, "h2h7"], ["1k1r1rn1/pppn4/8/5P1Q/8/5N2/PPP4P/3K4 b - -", 0, "Discovered attack", 1300, "d7f6 d1e1 f6h5"], ["3r2k1/4pppp/5b1B/3N4/p4p2/8/5PPP/3R2K1 w - -", 2, "Removing the defender", 1270, "d5f6 e7f6 d1d8"], ["krr5/p7/2P1p3/1N6/8/3PB1P1/R4P1P/1K3B2 w - -", 1, "Hook mate", 920, "a2a7"], ["r2k4/ppp4p/8/8/5p1q/R7/PPPN4/1K1R2N1 w - -", 0, "Discovered attack", 1350, "d2f3 d8e8 f3h4"], ["1k2r3/ppp5/8/7p/4n3/b1B5/PPPP4/1K2R3 b - -", 2, "Removing the defender", 1300, "e4c3 d2c3 e8e1"], ["2R5/pkpP3p/pp4p1/8/7P/1P2BP1B/8/1K6 w - -", 1, "Underpromotion mate", 950, "d7d8n"]];


var PUZZLE_GOAL_LABELS = {
  0: "Win material", queen: "Win the queen", trap: "Trap the piece",
  promo: "Promote the pawn", save: "Only one move saves you"
};
function puzzleGoalLabel(goal) {
  if (typeof goal === "number" && goal > 0) return "Checkmate in " + goal;
  return PUZZLE_GOAL_LABELS[goal] || "Win material";
}
/* Random next puzzle: from the ones not yet seen this cycle (unsolved
   first), weighted loosely toward the player's rating, and steered away
   from repeating the current goal, motif, or side to move so consecutive
   puzzles feel different. The caller resets `seen` when the cycle is
   exhausted, which reshuffles the set. */
function pickPuzzleId(puzzles, solved, seen, currentId, rating, rand, recentGoals) {
  rand = rand || Math.random;
  var pool = [], i, id;
  for (i = 0; i < puzzles.length; i++) {
    id = i + 1;
    if (id !== currentId && !seen[id] && !solved[id]) pool.push(id);
  }
  if (!pool.length) {
    for (i = 0; i < puzzles.length; i++) {
      id = i + 1;
      if (id !== currentId && !seen[id]) pool.push(id);
    }
  }
  if (!pool.length) {
    for (i = 0; i < puzzles.length; i++) {
      id = i + 1;
      if (id !== currentId) pool.push(id);
    }
  }
  var cur = currentId >= 1 && currentId <= puzzles.length ? puzzles[currentId - 1] : null;
  var total = 0, weights = [];
  for (i = 0; i < pool.length; i++) {
    var row = puzzles[pool[i] - 1];
    var d = (row[3] - rating) / 300;
    var w = Math.exp(-d * d) + 0.02;
    if (cur) {
      if (row[1] === cur[1]) w *= 0.08;
      if (row[2] === cur[2]) w *= 0.06;
      if (row[0].split(" ")[1] === cur[0].split(" ")[1]) w *= 0.65;
    }
    if (recentGoals) {
      for (var r = 0; r < recentGoals.length; r++) {
        if (recentGoals[r] === row[1]) w *= 0.5;
      }
    }
    weights.push(w);
    total += w;
  }
  var x = rand() * total;
  for (i = 0; i < pool.length; i++) {
    x -= weights[i];
    if (x <= 0) return pool[i];
  }
  return pool[pool.length - 1];
}
