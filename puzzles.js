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
/* [fen, goal, motif, rating, solution line] — 120 checkmate puzzles:
   40 Easy (mate in 1), 40 Medium (mate in 2), 40 Hard (mate in 3).
   Every puzzle is engine-verified: forced mate in exactly the stated
   number of moves, with a unique key move. Served in random order
   within the chosen difficulty section (see pickPuzzleId), so the
   array order carries no meaning. */
var PUZZLES = [
  // Easy — mate in 1 (ids 1-40)
  ["2b1nbnr/3p1k1p/1R6/4pN2/2P5/3p3P/P3B1P1/3K2NR w - -", 1, "Bishop mate", 880, "e2h5"],
  ["2bkr3/3n2p1/2PQ4/6Pp/4p3/1PK2P2/5P2/n2R4 w - -", 1, "Pawn mate", 840, "c6c7"],
  ["5rrk/3n3p/2p2P2/1p4N1/8/B1P5/P3N2R/6K1 w - -", 1, "Hook mate", 900, "h2h7"],
  ["r6k/3R4/p1r1Bn2/4B3/p5PP/8/8/4K1R1 w - -", 1, "Boden's mate", 610, "e5f6"],
  ["3r2k1/5ppp/n6b/p5B1/8/P6N/5PPP/6K1 b - -", 1, "Back-rank mate", 600, "d8d1"],
  ["1q3k2/8/4pn1p/6p1/2n5/6PP/PP2PP2/K4B2 b - -", 1, "Queen mate", 680, "b8b2"],
  ["krr5/p7/2P1p3/1N6/8/3PB1P1/R4P1P/1K3B2 w - -", 1, "Hook mate", 920, "a2a7"],
  ["5k2/8/7b/2p2p2/3Pr3/2NB1Kp1/P5P1/3R4 b - -", 1, "Rook mate", 820, "e4e3"],
  ["1rNk4/1P6/4r3/p4p1p/P6P/2bp2PR/3p4/3K2N1 b - -", 1, "Rook mate", 870, "e6e1"],
  ["r7/7R/p2Nnkp1/5p2/Pp6/2p2N2/2P5/2B1K3 w - -", 1, "Rook mate", 910, "h7f7"],
  ["4k3/p2n4/1r6/P3bP2/1p2p2q/BP6/1R1P3R/3Q3K b - -", 1, "Queen mate", 740, "h4h2"],
  ["2k3q1/8/nppb4/p7/P4n2/1PP5/3N2PP/7K b - -", 1, "Queen mate", 650, "g8g2"],
  ["8/3p1k2/1q3p1r/3P2p1/N5P1/6bp/8/3Q1KR1 b - -", 1, "Queen mate", 890, "b6f2"],
  ["1k4b1/NP5R/6P1/4p1b1/4n1P1/3p4/1P1P1P2/4K3 w - -", 1, "Knight mate", 670, "a7c6"],
  ["rn1k2n1/8/2P2Pp1/p2Nr3/2p5/P6b/2PP3P/R1BK4 b - -", 1, "Bishop mate", 780, "h3g4"],
  ["6k1/8/r7/8/2p5/P4P2/1PPPPpP1/2B4K b - -", 1, "Rook mate", 760, "a6h6"],
  ["2rk4/2p4p/1p2p3/pB6/P7/1PPP2B1/3N4/1K6 w - -", 1, "Boden's mate", 870, "g3h4"],
  ["3N2k1/1b3p1p/r4p1P/1pp5/6PP/1P6/3B1K2/4R3 w - -", 1, "Back-rank mate", 640, "e1e8"],
  ["1n5r/7p/r1pk4/1p3P2/P2B4/4R3/2P2K2/3Q4 w - -", 1, "Discovered check", 950, "d4b6"],
  ["2k3n1/1r2P3/p7/4Bb2/7p/2p5/P6P/R5K1 w - -", 1, "Promotion mate", 680, "e7e8q"],
  ["6kr/4P2b/5B1p/p7/2p3pP/8/1P6/4K2R w K -", 1, "Promotion mate", 700, "e7e8q"],
  ["4kr2/4p3/b3P1pP/2pQ4/3p3p/8/2r3PP/1K5R w - -", 1, "Queen mate", 920, "d5d7"],
  ["4k3/2bp1p1p/3Q4/p5B1/6P1/2P2N1B/1P6/6K1 w - -", 1, "Dovetail mate", 790, "d6e7"],
  ["1k6/ppp1pnp1/Q4p1p/8/8/2P2N2/2N5/1R3K2 w - -", 1, "Pin mate", 840, "a6b7"],
  ["1r3k2/8/4bp1p/6p1/8/2n1B1PN/5PBP/K5N1 b - -", 1, "Arabian mate", 730, "b8b1"],
  ["1n2k2r/7P/1R4r1/p1N5/p1P5/5P1K/P7/8 b k -", 1, "Rook mate", 600, "h8h7"],
  ["1k2r3/ppp5/n6p/1B6/7P/N6N/PPP5/1K6 b - -", 1, "Back-rank mate", 630, "e8e1"],
  ["2R5/pkpP3p/pp4p1/8/7P/1P2BP1B/8/1K6 w - -", 1, "Underpromotion mate", 950, "d7d8n"],
  ["4k3/2P2pn1/B4P1r/6pp/3pP3/7P/3K4/4N3 w - -", 1, "Promotion mate", 750, "c7c8q"],
  ["4n3/p7/8/1N6/npp1p1pk/2P1Pb2/R4K2/2Br4 b - -", 1, "Pawn mate", 770, "g4g3"],
  ["r7/8/b2P4/6pk/Pp5P/3pBK2/7R/1Nr1b1NR b - -", 1, "Boden's mate", 800, "a6b7"],
  ["4kb1r/p1p1pp2/nrP3bp/1p6/8/1P3PP1/P2Q1K2/R1B2BN1 w k -", 1, "Dovetail mate", 940, "d2d7"],
  ["2k3r1/5p2/1p2b3/2b5/8/7q/1PPN1PPP/2B3K1 b - -", 1, "Pin mate", 820, "h3g2"],
  ["2b3rk/2n3pp/7N/p7/2B5/B2PPP2/1P6/6K1 w - -", 1, "Smothered mate", 710, "h6f7"],
  ["2R5/2b5/2kp4/p7/3P3p/4pp1P/1R1r4/5K2 b - -", 1, "Rook mate", 660, "d2d1"],
  ["1B2k2B/8/2p1P3/7P/3P2n1/7n/8/3b3K b - -", 1, "Bishop mate", 710, "d1f3"],
  ["2k5/7N/8/1Pp2P1n/2R5/P5P1/P3r1r1/7K b - -", 1, "Knight mate", 630, "h5g3"],
  ["8/p1B2k1p/P7/1p5P/8/2P1p1pN/1P1rP3/n3KB1R b - -", 1, "Knight mate", 810, "a1c2"],
  ["r3k2r/3NPp1p/3B3n/8/2b5/p7/1p1K2PR/R2Q4 w - -", 1, "Knight mate", 730, "d7f6"],
  ["4k1nr/r7/pp1R3p/7P/1nP5/N7/PB1P1p2/1R1K2N1 b - -", 1, "Promotion mate", 850, "f2f1q"],
  // Medium — mate in 2 (ids 41-80)
  ["4k3/8/2Pp1B2/RNp1P3/P1Pn4/6Pb/4r3/6K1 b - -", 2, "Bishop mate", 1100, "d4f3 g1h1 h3g2"],
  ["2bk4/3pb3/p7/pN3q2/4p3/2P1P1p1/P2P2K1/B3R1N1 b - -", 2, "Queen sacrifice", 1300, "f5f2 g2h3 d7d6"],
  ["3krQ2/r6P/1pppB3/3P4/8/p3b3/4K3/R7 w - -", 2, "Queen mate", 920, "f8d6 a7d7 d6d7"],
  ["1n2kb2/1p5P/2p5/3pp1Rb/5p1P/1PK5/r4N2/1Nn5 b - -", 2, "Pawn mate", 1130, "d5d4 c3c4 b7b5"],
  ["1nB5/3P4/1p1k3p/1p3p2/1p1P3P/1P2RN1P/6r1/rNK5 w - -", 2, "Queen mate", 1070, "d7d8q b8d7 d8d7"],
  ["3R4/kP6/6P1/4p3/1P4P1/3p2P1/b2b4/5K2 w - -", 2, "Rook mate", 980, "b7b8q a7a6 d8d6"],
  ["3qk2r/2R3p1/4p3/np3p1p/1bb2Pn1/2N4P/6B1/2B1K1NR b k -", 2, "Discovered check", 1080, "b4c3 c1d2 d8d2"],
  ["1rb2bkr/pBqQp1p1/6P1/8/5Ppp/1PP5/P3p3/RNB1K2R w KQ -", 2, "Bishop mate", 1190, "b7d5 e7e6 d5e6"],
  ["8/4k3/2p5/PP6/7p/R1P3PP/3p1r2/3K1R1b b - -", 2, "Promotion mate", 1160, "h1f3 d1c2 d2d1q"],
  ["5r2/3bk1K1/pr6/4p2P/1P6/N4N2/RB6/8 b - -", 2, "Rook sacrifice", 1180, "f8f7 g7g8 b6b8"],
  ["r6k/ppp3pp/7N/8/2Q5/8/PPP5/1N4K1 w - -", 2, "Smothered mate", 970, "c4g8 a8g8 h6f7"],
  ["1n5r/3k1N2/1P1P1n2/1p1P4/1B4P1/3bRP2/5K1P/r7 w - -", 2, "Rook sacrifice", 1210, "e3e7 d7c8 e7c7"],
  ["1n4k1/1pp5/b4r2/p7/P2n4/B7/6P1/1N4K1 b - -", 2, "Anastasia's mate", 1000, "d4e2 g1h1 f6h6"],
  ["8/3k4/5B2/1p1P4/6pp/1p6/P3p2P/6K1 b - -", 2, "Pawn mate", 1040, "e2e1q g1g2 h4h3"],
  ["r1bqk1nr/1pB1p2R/6p1/3N1p2/p7/P4P2/1PP1K3/R2Q1B2 w kq -", 2, "Knight sacrifice", 1250, "d5f6 e8f8 d1d8"],
  ["1k4n1/1p6/7b/4N2p/7P/2R4B/5PP1/1K4N1 w - -", 2, "Anastasia's mate", 930, "e5d7 b8a8 c3a3"],
  ["7k/7p/p4p1P/2r2P1P/8/3p3N/1R6/3K4 w - -", 2, "Rook mate", 930, "b2b8 c5c8 b8c8"],
  ["r5k1/1b3ppp/7n/6B1/8/7N/5PPP/R2R2K1 w - -", 2, "Deflection", 1070, "a1a8 b7a8 d1d8"],
  ["3k2nr/pP1N3p/8/1pN1p3/4n3/7P/6P1/4K1NR w - -", 2, "Queen mate", 1020, "b7b8q d8e7 b8f8"],
  ["1k3rr1/4pp2/1n4p1/1N6/Q2P4/6n1/PP2P1KR/1Rb5 w - -", 2, "Queen sacrifice", 1220, "a4a7 b8c8 a7c7"],
  ["2k5/7N/8/1Pp2P1n/2R5/P5P1/P3r2r/6K1 b - -", 2, "Rook sacrifice", 1280, "h2g2 g1f1 h5g3"],
  ["7r/5k2/8/2P3p1/P5np/R1P2b2/1BPK4/8 b - -", 2, "Back-rank mate", 950, "h8d8 d2c1 d8d1"],
  ["2n1Q3/7k/8/4P3/7N/2rpP3/3K1n1P/7B w - -", 2, "Knight mate", 1120, "e8f7 h7h8 h4g6"],
  ["1k2r3/pppp4/B1b5/4N3/8/N7/PPP5/1K2R3 w - -", 2, "Removing the defender", 1230, "e5c6 d7c6 e1e8"],
  ["3q4/3k4/2pp3n/P7/4B1b1/3QRP2/5K1b/6rB b - -", 2, "Dovetail mate", 1050, "d8h4 f2e2 h4e1"],
  ["1B6/7p/k1N2p2/7P/2P1p3/N7/4pnr1/4K3 b - -", 2, "Promotion mate", 1150, "f2d3 e1d2 e2e1q"],
  ["4k1rB/7R/6p1/p3BB2/p2p1p2/Rn6/8/4K3 w - -", 2, "Bishop sacrifice", 1270, "f5d7 e8d8 h8f6"],
  ["1n4k1/6p1/b7/p2N4/P7/5R2/1PP5/1NB3K1 w - -", 2, "Anastasia's mate", 900, "d5e7 g8h8 f3h3"],
  ["2r1kbB1/1p3r2/pP6/2P5/1P6/2PpP3/3B1p1n/2RK4 b - -", 2, "Queen mate", 1010, "f2f1q d2e1 f1e2"],
  ["2r5/4q1k1/8/p2p3p/8/1P2BP2/5R2/1N2KB2 b - -", 2, "Back-rank mate", 900, "e7e3 f2e2 c8c1"],
  ["3r2k1/4pppp/5b1B/3N4/p4p2/8/5PPP/3R2K1 w - -", 2, "Removing the defender", 1270, "d5f6 e7f6 d1d8"],
  ["r2r2k1/5ppp/7n/8/6b1/7N/1B3PPP/R5K1 b - -", 2, "Deflection", 1100, "a8a1 b2a1 d8d1"],
  ["1k5r/ppp3b1/b7/1B6/8/N7/PPP5/1K2R2R w - -", 2, "Deflection", 1170, "h1h8 g7h8 e1e8"],
  ["r5b1/8/p1n5/1p1Pp3/1P2P1k1/P3B3/5KP1/3R1B2 w - -", 2, "Rook mate", 960, "f1e2 g4h4 d1h1"],
  ["4k2r/4p3/b3P1pP/2pQ4/3p3p/8/1r4PP/3K3R w - -", 2, "Queen sacrifice", 1240, "d5d7 e8f8 d7d8"],
  ["rB2k3/p4p2/1pP4p/1P1n4/P2pP2P/3B4/3N1nr1/2R1K1R1 b q -", 2, "Knight mate", 990, "f2d3 e1d1 d5e3"],
  ["k7/5ppp/8/5q2/8/n7/PP3PPP/K6R b - -", 2, "Smothered mate", 1200, "f5b1 h1b1 a3c2"],
  ["1k3bn1/5pp1/2r4P/7p/4n3/7B/1P6/1K4N1 b - -", 2, "Anastasia's mate", 1030, "e4d2 b1a1 c6a6"],
  ["1n4k1/ppp5/8/2q5/8/7n/PPP3PP/R6K b - -", 2, "Smothered mate", 1130, "c5g1 a1g1 h3f2"],
  ["1k2r3/ppp5/8/7p/4n3/b1B5/PPPP4/1K2R3 b - -", 2, "Removing the defender", 1300, "e4c3 d2c3 e8e1"],
  // Hard — mate in 3 (ids 81-120)
  ["r1b3k1/p3Qp1r/4p2p/q1p5/4n2p/P1P3PP/6B1/R3K1NR b K -", 3, "Knight mate", 1400, "a5c3 e1e2 c8a6 e2d1 e4f2"],
  ["1B1N4/7p/k4p2/1NP4P/2K1p3/1r6/8/4n3 w - -", 3, "Knight mate", 1450, "b5c7 a6a5 c4b3 h7h6 d8b7"],
  ["5n1k/8/5p2/7p/2B5/5r2/1q3PPP/6K1 b - -", 3, "Queen sacrifice", 1450, "b2f2 g1h1 f2e1 c4f1 f3f1"],
  ["1nq4r/3p1k2/rP2p3/4QPpR/P4Pp1/pP3N2/8/1NB1KB2 w - -", 3, "Pawn mate", 1530, "f3g5 f7e8 h5h8 e8e7 f5f6"],
  ["4k3/8/2Pp1B2/RNp1P3/P1Pn4/6Pb/5K2/4r3 b - -", 3, "Rook sacrifice", 1630, "e1e2 f2g1 d4f3 g1h1 h3g2"],
  ["4k2r/3NPp1p/r7/6B1/2b5/p1K5/r5PR/3Q4 w - -", 3, "Knight sacrifice", 1600, "d7f6 e8e7 d1d7 e7f8 g5h6"],
  ["5k2/8/5r1n/7p/1q6/5nB1/PPP5/1K6 b - -", 3, "Knight check", 1350, "f3d2 b1c1 f6f1 g3e1 f1e1"],
  ["2b1k2r/2p5/5q2/1P1p2N1/5N2/1PP1P1P1/4RK1P/2r5 b - -", 3, "Discovered check", 1440, "h8h2 f2f3 c1f1 e2f2 h2f2"],
  ["r1k5/7p/4N2P/p7/P1P2p1P/7r/8/3Q1K2 w - -", 3, "Queen sacrifice", 1620, "d1d8 c8b7 d8c7 b7a6 e6c5"],
  ["7r/4kp1p/2bNp3/3pP3/8/P2nn3/8/RK4R1 b - -", 3, "Rook mate", 1370, "h8b8 d6b7 b8b7 b1a2 b7b2"],
  ["k1n5/2p5/1p6/8/5B2/2r5/PPP3q1/1K6 b - -", 3, "Queen sacrifice", 1400, "g2c2 b1a1 c2d1 f4c1 c3c1"],
  ["5b1k/6pp/n4B2/8/P7/1P6/5Q2/1KR5 w - -", 3, "Bishop sacrifice", 1500, "f6g7 h8g7 c1g1 g7h8 f2f8"],
  ["5k2/6R1/5P2/p2p2qr/P1P3p1/4pn2/1N2K2P/3R4 b - -", 3, "Queen mate", 1320, "h5h2 e2d3 g5f5 d3c3 f5c2"],
  ["1n1qk3/1R6/8/8/3pp3/1p2P3/4P3/1R1K1B2 b - -", 3, "Queen mate", 1300, "d4e3 b7d7 d8d7 d1c1 d7d2"],
  ["5r2/1b1n4/2p3k1/prPP1p1p/P4P2/4PR1B/7Q/qN1K4 b - -", 3, "Bishop mate", 1470, "b5b1 d1c2 a1b2 c2d3 b7a6"],
  ["r4b1k/3BN1pp/np6/8/Q7/8/8/5K2 w - -", 3, "Knight sacrifice", 1600, "e7g6 h7g6 a4h4 h8g8 d7e6"],
  ["k1b5/pp6/2B5/6pp/8/6P1/2Q5/5RK1 w - -", 3, "Bishop sacrifice", 1550, "c6b7 a8b7 f1b1 b7a8 c2c8"],
  ["4k3/2P4n/4P3/7P/3Pn1p1/1PN1K2P/8/r7 w - -", 3, "Queen mate", 1380, "c7c8q e8e7 c3d5 e7d6 c8d7"],
  ["1n6/B2p1k2/7R/8/2b1P1P1/P3P3/r2r4/2K5 b - -", 3, "Rook sacrifice", 1580, "a2c2 c1b1 c4a2 b1a1 c2c1"],
  ["3k4/3n4/1P2pP2/6pr/4Q1p1/pP6/8/1N2KB2 w - -", 3, "Bishop mate", 1460, "e4a8 d7b8 a8b8 d8d7 f1b5"],
  ["1nbk4/3p1p2/1p2P3/r6R/6r1/1P2p3/2Pn3K/1NB2B2 b - -", 3, "Arabian mate", 1390, "a5h5 f1h3 d2f3 h2h1 h5h3"],
  ["rn5k/2q5/5P2/RP5p/3B3P/3b2b1/1PP5/1N1R2K1 b - -", 3, "Bishop sacrifice", 1640, "g3h2 g1g2 c7g3 g2h1 d3e4"],
  ["R2qk2r/8/4p3/pPn2p1P/P7/8/1p2K3/RN1Q4 w k -", 3, "Rook mate", 1330, "d1d8 e8f7 a8a7 c5b7 a7b7"],
  ["rn6/pP6/8/4k3/1B3pr1/R1Pp3B/4p2P/1N2K3 b - -", 3, "Queen mate", 1410, "g4g1 h3f1 e2f1q e1d2 f1e2"],
  ["4k3/3b3P/3p2N1/2p1p2B/4K3/2P4P/r7/2R5 w - -", 3, "Dovetail mate", 1500, "h7h8q e8f7 h8f8 f7e6 f8e7"],
  ["6R1/4Pk2/1N1Pp2r/8/r6p/1p2K3/8/2B5 w - -", 3, "Queen mate", 1420, "e7e8q f7f6 e8d8 f6f7 d8f8"],
  ["k1b4r/pp1NB3/6pn/8/7Q/8/8/2K5 w - -", 3, "Knight sacrifice", 1650, "d7b6 a7b6 h4a4 a8b8 e7d6"],
  ["6n1/2n1B1pk/8/4P3/8/2p5/1p4br/rR2K2R b - -", 3, "Promotion mate", 1650, "g2h1 e7g5 a1b1 g5c1 b2c1q"],
  ["8/8/r3k3/1R2p2p/3qBr1R/4P3/6P1/n4RK1 b - -", 3, "Rook mate", 1310, "d4e3 f1f2 e3f2 g1h2 f4h4"],
  ["4kbn1/5ppr/1ppP4/4pPp1/Q5P1/2nP3P/8/rN2K1NR w K -", 3, "Back-rank mate", 1360, "a4c6 e8d8 c6c7 d8e8 c7c8"],
  ["4k1r1/2P3b1/6p1/p3p3/p5b1/R1P1Ppp1/3B3P/4K3 b - -", 3, "Promotion mate", 1490, "f3f2 e1f1 g4h3 f1e2 f2f1q"],
  ["4rk2/p4P2/1p2R3/3p2pr/3P3p/P2R3P/8/4KbN1 w - -", 3, "Rook mate", 1350, "f7e8q f8g7 e8d7 g7f8 e6e8"],
  ["rn3N2/pb1q4/3p2p1/PPPkp3/3P2PP/R7/4PK2/1NB2B2 w - -", 3, "Boden's mate", 1550, "e2e4 d5d4 a3a4 d4c5 c1a3"],
  ["rn4q1/p3k3/8/1PNp4/8/PQ5p/5p1p/R4K1R b - -", 3, "Queen sacrifice", 1570, "g8g2 f1e2 f2f1q e2e3 g2f2"],
  ["1rbqkb2/ppBpp1p1/8/6N1/P1nPP3/6P1/1PP2r2/R2QK1R1 w - -", 3, "Dovetail mate", 1480, "d1h5 g7g6 h5g6 f2f7 g6f7"],
  ["6kr/R7/1P6/2p3B1/7p/8/7P/1R1bKn2 w - -", 3, "Rook mate", 1510, "b1d1 f1d2 d1d2 g8f8 d2d8"],
  ["3rkb1r/2p3P1/n1pp3n/P7/7p/1QpP3N/R3P1bP/2B1K2R w Kk -", 3, "Back-rank mate", 1540, "b3e6 f8e7 g7h8q h6g8 h8g8"],
  ["r4nr1/6p1/pBk5/P4R2/3R3P/8/2p3p1/2K5 w - -", 3, "Rook sacrifice", 1590, "f5c5 c6b7 c5c7 b7b8 d4d8"],
  ["2r4Q/2R5/4k1P1/1p1p3p/5q2/8/1K2b3/1Rn5 b - -", 3, "Discovered check", 1560, "f4b4 b2c2 c8c7 h8c3 b4c3"],
  ["2k5/8/n1r5/p7/6q1/1Bn5/5PPP/6K1 b - -", 3, "Knight check", 1300, "c3e2 g1f1 c6c1 b3d1 c1d1"]
];


function puzzleGoalLabel(goal) {
  return "Checkmate in " + goal;
}
/* Difficulty sections: Easy = mate in 1, Medium = mate in 2,
   Hard = mate in 3, Mixed = all 120. */
var TIER_GOAL = { easy: 1, medium: 2, hard: 3 };
var TIER_LABEL = { 1: "Easy", 2: "Medium", 3: "Hard" };
function inSection(goal, difficulty) {
  return difficulty === "mixed" || TIER_GOAL[difficulty] === goal;
}
/* Random next puzzle within the chosen difficulty section: from the
   ones not yet seen this cycle (unsolved first), weighted loosely
   toward the player's rating, and steered away from repeating the
   current goal, motif, or side to move so consecutive puzzles feel
   different. No repeats until the section is exhausted; the caller
   then resets `seen` for that section, which reshuffles it. */
function pickPuzzleId(puzzles, solved, seen, currentId, rating, rand, recentGoals, difficulty) {
  rand = rand || Math.random;
  difficulty = difficulty || "mixed";
  var pool = [], i, id;
  function collect(allowSeen, allowSolved) {
    pool = [];
    for (i = 0; i < puzzles.length; i++) {
      id = i + 1;
      if (id === currentId || !inSection(puzzles[i][1], difficulty)) continue;
      if (!allowSeen && seen[id]) continue;
      if (!allowSolved && solved[id]) continue;
      pool.push(id);
    }
  }
  collect(false, false);
  if (!pool.length) collect(false, true);
  if (!pool.length) collect(true, true);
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
