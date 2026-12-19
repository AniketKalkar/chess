"use strict";
/* UI: board rendering, game modes, lessons, puzzle flow, sounds, storage. */
/* ============================================================
   Learn mode lessons
   Each step is a position (FEN), a plain-words coach line, optional
   highlighted squares, and optionally a task: the one move to make
   (the starred square is its destination). No chess notation appears
   in any text a learner reads — square names live only in the data.
   validateLessons() below checks every position and task against the
   engine: kings present and not touching, the side that just moved
   is not leaving its king in check, every task move is legal, and
   check / checkmate / stalemate claims are true.
   ============================================================ */
var START_FEN = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq -";
var LESSONS = [
  { id: "board", icon: "k", title: "The board and the goal",
    sub: "Who sits where, taking turns, and how a game is won",
    done: "You know the board and the goal: trap the king. Next, the pawn.",
    steps: [
      { fen: START_FEN, hl: ["a2","b2","c2","d2","e2","f2","g2","h2"],
        text: "Welcome! You play White, the light pieces at the bottom. Your pawns are highlighted." },
      { fen: START_FEN, hl: ["a8","b8","c8","d8","e8","f8","g8","h8"],
        text: "Black, the dark pieces, starts at the top. White moves first. Then you take turns." },
      { fen: "3R2k1/5ppp/8/8/8/8/8/6K1 b - -", hl: ["d8","g8"], expect: "mate",
        text: "You win by trapping the king. Attacked, with no way out, is checkmate. Here its own pawns trap it." },
      { fen: "4k3/8/8/3p4/4P3/8/8/4K3 w - -", hl: ["e4","d5"],
        text: "To capture, move onto the enemy piece's square. It leaves the board. Your pawn could take that black pawn." },
      { fen: START_FEN, hl: ["d4","e4","d5","e5"],
        text: "Light and dark squares, like a chequerboard. The four centre squares are the best ground early." },
      { fen: START_FEN, hl: ["e1","d1"],
        text: "Protect your king all game. Your queen is your strongest attacker. Next, we meet each piece." }
    ] },
  { id: "pawn", icon: "p", title: "How the pawn moves",
    sub: "Forward one, forward two, and capturing on the diagonal",
    done: "Pawns march straight, capture sideways. Next, the knight and its jump.",
    steps: [
      { fen: "4k3/8/8/8/8/8/4P3/4K3 w - -", hl: ["e3","e4"],
        text: "A pawn moves straight forward, one square. First move only, it may go two. Both are highlighted." },
      { fen: "4k3/8/8/8/8/8/4P3/4K3 w - -",
        text: "Your turn. Tap the pawn, then move it two squares forward to the starred square.",
        task: { move: "e2e4",
          praise: "Exactly. Two squares, first move only.",
          wrong: "Pawns go straight forward. First move, two squares. Aim for the star." } },
      { fen: "4k3/8/8/8/8/4P3/8/4K3 w - -",
        text: "This pawn already moved. Now one square at a time. Move it to the star.",
        task: { move: "e3e4",
          praise: "Right — one square at a time after the first move.",
          wrong: "One square straight forward now. Aim for the star." } },
      { fen: "4k3/8/8/4p3/4P3/8/8/4K3 w - -", hl: ["e5"],
        text: "A pawn cannot capture straight ahead. These two are stuck face to face." },
      { fen: "4k3/8/8/3p1p2/4P3/8/8/4K3 w - -",
        text: "Pawns capture diagonally, one square forward and sideways. Take the starred pawn.",
        task: { move: "e4d5",
          praise: "Beautiful. Straight to move, diagonal to capture.",
          wrong: "Capture diagonally forward. Take the starred pawn." } },
      { fen: "4k3/8/8/4P3/8/8/8/4K3 w - -", hl: ["e6"],
        text: "Pawns never move backwards. Reach the far end, and a pawn promotes. More on that later." }
    ] },
  { id: "knight", icon: "n", title: "How the knight moves",
    sub: "The L-shaped jump that hops over everyone",
    done: "Knights jump in an L and cannot be blocked. Next, the bishop and its long diagonals.",
    steps: [
      { fen: "7k/8/8/8/3N4/8/8/K7 w - -",
        hl: ["b3","b5","c2","c6","e2","e6","f3","f5"],
        text: "The knight moves in an L. Two squares one way, one to the side. Eight squares from the centre." },
      { fen: "7k/8/8/8/3N4/8/8/K7 w - -",
        text: "Your turn. Tap the knight to see its jumps, then land it on the starred square.",
        task: { move: "d4f5",
          praise: "Perfect L — two squares one way, one to the side.",
          wrong: "Knights move in an L. Land on the starred square." } },
      { fen: "4k3/8/8/8/8/8/PPP5/1N2K3 w - -",
        text: "Only the knight jumps. Nothing blocks it. Hop over your pawns to the star.",
        task: { move: "b1c3",
          praise: "See? Straight over the pawns.",
          wrong: "Two forward, one sideways. Jump over the pawns to the star." } },
      { fen: "7k/8/4p3/5p2/3N4/8/8/K7 w - -",
        text: "Knights capture by landing on the piece. Take the starred pawn.",
        task: { move: "d4f5",
          praise: "Got it. Landing on a piece captures it. Jumps cannot be blocked.",
          wrong: "Knights capture by landing on the piece. Jump in an L onto the starred pawn." } },
      { fen: "7k/8/8/8/8/8/8/N3K3 w - -", hl: ["b3","c2"],
        text: "In the corner, a knight has only two squares. Knights love the centre, with eight jumps." },
      { fen: "7k/8/8/4p3/3p4/5N2/8/K7 w - -",
        text: "One more. Capture the pawn on the starred square with your knight.",
        task: { move: "f3e5",
          praise: "Clean jump and capture. Bishop next.",
          wrong: "Two squares one way, one to the side, landing on the starred pawn." } }
    ] },
  { id: "bishop", icon: "b", title: "How the bishop moves",
    sub: "Long diagonals, and staying on one colour forever",
    done: "Bishops rule the diagonals. Next, the rook and its straight lines.",
    steps: [
      { fen: "k7/8/8/8/3B4/8/8/K7 w - -",
        hl: ["c3","b2","e3","f2","g1","c5","b6","a7","e5","f6","g7","h8"],
        text: "The bishop slides diagonally, any distance. Four directions, as highlighted." },
      { fen: "k7/8/8/8/3B4/8/8/K7 w - -",
        text: "Your turn. Slide the bishop along its diagonal to the starred square.",
        task: { move: "d4g7",
          praise: "Lovely long diagonal. Bishops love open lines like that.",
          wrong: "Bishops move only on diagonals. Follow the diagonal up to the starred square." } },
      { fen: "k7/8/5P2/2p5/3B4/8/8/K7 w - -", hl: ["c5","f6","g7"],
        text: "A bishop cannot jump. Your pawn blocks one diagonal. The black pawn can be captured." },
      { fen: "k7/8/5P2/2p5/3B4/8/8/K7 w - -",
        text: "Capture the black pawn on the starred square.",
        task: { move: "d4c5",
          praise: "Right. It captures the first enemy on the diagonal, then stops.",
          wrong: "Capture along the diagonal. Take the starred pawn." } },
      { fen: "7k/5Kp1/8/8/8/8/1B6/8 w - -",
        text: "Bishops strike from far away. Capture the pawn at the end of the diagonal.",
        task: { move: "b2g7",
          praise: "All the way across the board. Long diagonals are the bishop's superpower.",
          wrong: "Follow the diagonal to the starred pawn." } },
      { fen: "7k/8/8/8/4B3/8/8/K7 w - -", hl: ["d3","c2","f3","g2","d5","c6","f5","g6"],
        text: "A bishop never changes square colour. This one stays on light squares forever." }
    ] },
  { id: "rook", icon: "r", title: "How the rook moves",
    sub: "Straight lines along ranks and files",
    done: "Rooks own the straight lines. Next, the queen — rook and bishop in one piece.",
    steps: [
      { fen: "7k/8/8/8/3R4/8/8/K7 w - -",
        hl: ["d1","d2","d3","d5","d6","d7","d8","a4","b4","c4","e4","f4","g4","h4"],
        text: "The rook slides in straight lines. Up, down, left, right, any distance. Never diagonally." },
      { fen: "7k/8/8/8/3R4/8/8/K7 w - -",
        text: "Your turn. Slide the rook straight up the board to the starred square.",
        task: { move: "d4d7",
          praise: "Straight and simple. Open lines make rooks stronger.",
          wrong: "Straight lines only. Go up to the star." } },
      { fen: "7k/8/3P4/8/3R2p1/8/8/K7 w - -", hl: ["d6","d7","g4","h4"],
        text: "A rook cannot jump. Your pawn blocks the way up. The black pawn can be captured." },
      { fen: "7k/8/3P4/8/3R2p1/8/8/K7 w - -",
        text: "Capture the black pawn on the starred square.",
        task: { move: "d4g4",
          praise: "Exactly. Capture the first enemy on the line, then stop.",
          wrong: "Slide sideways along the row and capture the starred pawn." } },
      { fen: "7k/p7/8/8/8/8/8/R3K3 w - -",
        text: "Rooks raid the far side well. Capture the pawn near the top corner.",
        task: { move: "a1a7",
          praise: "All the way up. A rook there attacks sideways too.",
          wrong: "Straight up the edge of the board to the starred pawn." } },
      { fen: "7k/8/8/8/4R3/8/8/K7 w - -", hl: ["e1","e8","a4","h4"],
        text: "Rooks start sleepy in the corners. Open lines wake them up. Side by side, they protect each other." }
    ] },
  { id: "queen", icon: "q", title: "How the queen moves",
    sub: "Rook plus bishop — the strongest piece on the board",
    done: "The queen combines rook and bishop. Next, the king — slow, careful, and priceless.",
    steps: [
      { fen: "k7/8/8/8/3Q4/8/8/K7 w - -",
        hl: ["d1","d8","a4","h4","a7","h8","g1","b2"],
        text: "The queen is your strongest piece. Rook and bishop combined: straight and diagonal, any distance." },
      { fen: "k7/8/8/8/3Q4/8/8/K7 w - -",
        text: "Your turn. Send the queen along her diagonal to the starred corner square.",
        task: { move: "d4h8",
          praise: "Corner to corner. The black king is now in check.",
          wrong: "The queen slides diagonally like a bishop, too. Follow the diagonal to the starred corner." } },
      { fen: "k7/8/3p4/8/8/8/8/3QK3 w - -",
        text: "She also moves straight like a rook. Capture the pawn straight ahead of her.",
        task: { move: "d1d6",
          praise: "Straight up. Rook moves, bishop moves. She does both.",
          wrong: "Straight forward, like a rook, capturing the starred pawn." } },
      { fen: "k7/3p4/8/8/3Q1P2/8/8/K7 w - -", hl: ["f4","g4","d7","d8"],
        text: "Even the queen cannot jump. Your pawn blocks her. The black pawn can be captured." },
      { fen: "k7/3p4/8/8/3Q1P2/8/8/K7 w - -",
        text: "Capture the pawn on the starred square.",
        task: { move: "d4d7",
          praise: "Right. Powerful, but pieces still block her. Only knights jump.",
          wrong: "Straight up the board to capture the starred pawn." } },
      { fen: "k7/8/8/8/3Q4/8/8/K7 w - -", hl: ["d4"],
        text: "Do not rush the queen out early. Smaller pieces will chase her. Losing her usually loses the game." }
    ] },
  { id: "king", icon: "k", title: "How the king moves",
    sub: "One careful square at a time — and never into danger",
    done: "The king steps carefully, never into danger. Next, check and checkmate.",
    steps: [
      { fen: "4k3/8/8/8/4K3/8/8/8 w - -",
        hl: ["d3","e3","f3","d4","f4","d5","e5","f5"],
        text: "Lose the king, lose the game. He moves one square, any direction." },
      { fen: "4k3/8/8/8/4K3/8/8/8 w - -",
        text: "Your turn. Step the king one square forward to the star.",
        task: { move: "e4e5",
          praise: "One careful step. Late on, the king fights too.",
          wrong: "The king moves one square at a time, in any direction. Step forward to the star." } },
      { fen: "7k/8/8/r7/4K3/8/8/8 w - -", hl: ["d5","e5","f5","f4"],
        text: "The king may never move into danger. The rook attacks the row above him." },
      { fen: "7k/8/8/r7/4K3/8/8/8 w - -",
        text: "Move your king to the safe starred square.",
        task: { move: "e4f4",
          praise: "Safe. Always check what the enemy attacks first.",
          wrong: "The rook attacks that row. Move sideways to the star." } },
      { fen: "8/8/4k3/8/4K3/8/8/8 w - -", hl: ["d5","e5","f5","d4"],
        text: "Kings never stand side by side. Each attacks the squares around him." },
      { fen: "8/8/4k3/8/4K3/8/8/8 w - -",
        text: "Step your king sideways to the safe starred square.",
        task: { move: "e4d4",
          praise: "Good — keeping a respectful distance from the other king.",
          wrong: "Kings cannot stand side by side. Step sideways to the starred square instead." } },
      { fen: "4k3/8/8/8/4K3/8/8/8 w - -", hl: ["e4"],
        text: "Keep your king behind pawns early. Castling tucks him away. First, check and checkmate." }
    ] },
  { id: "check", icon: "r", title: "Check and checkmate",
    sub: "When the king is attacked, and the three ways out",
    done: "Check has three answers. Checkmate has none. Next, castling.",
    steps: [
      { fen: "k3r3/8/8/8/8/8/8/4K3 w - -", hl: ["e8","e1"],
        text: "Attacking the king is check. The rook attacks down the column. You must answer it at once." },
      { fen: "k3r3/8/8/8/8/8/8/4K3 w - -", hl: ["d1","f1","e4"],
        text: "Three ways out of check. Move the king, block the attack, or capture the attacker." },
      { fen: "k3r3/8/8/8/8/8/8/4K3 w - -",
        text: "First way out: move the king. Step him sideways to the safe starred square.",
        task: { move: "e1d1",
          praise: "Out of the rook's line. Simplest answer to check.",
          wrong: "The rook attacks that column. Step sideways to the star." } },
      { fen: "k3r3/8/8/8/8/8/2B5/4K3 w - -",
        text: "Second way: block. Put your bishop between rook and king, on the star.",
        task: { move: "c2e4",
          praise: "Blocked. The bishop stepped into the line. The rook may take it next.",
          wrong: "Put the bishop on the star, between rook and king." } },
      { fen: "k7/8/8/8/5N2/8/4r3/4K3 w - -",
        text: "Third way: capture the attacker. Jump your knight onto the rook.",
        task: { move: "f4e2",
          praise: "Attacker taken, check gone. Move, block, or capture.",
          wrong: "Capture the attacker: jump the knight in its L onto the starred rook." } },
      { fen: "3R2k1/5ppp/8/8/8/8/8/6K1 b - -", hl: ["d8","g8"], expect: "mate",
        text: "No safe square, no block, no capture: checkmate. Its own pawns trap this king." },
      { fen: "k7/2K5/1P6/8/8/8/8/8 b - -", hl: ["a8"], expect: "stalemate",
        text: "No legal move, but not in check? That is stalemate, a draw. Nobody wins." },
      { fen: "6k1/5ppp/8/8/8/8/8/3R2K1 w - -",
        text: "Now mate them yourself. Rook all the way up, to the star.",
        task: { move: "d1d8", expectMate: true,
          praise: "Checkmate! Its own pawns block the king's escape.",
          wrong: "Slide the rook up to the star. Trap the king behind its pawns." } }
    ] },
  { id: "castling", icon: "k", title: "Castling",
    sub: "The king and rook swap places in one special move",
    done: "King tucked away, rook brought out. Last lesson: promotion.",
    steps: [
      { fen: "4k3/8/8/8/8/8/5PPP/4K2R w K -", hl: ["e1","f1","g1","h1"],
        text: "Castling does two things. King tucks into the corner. Rook comes toward the centre. One move." },
      { fen: "4k3/8/8/8/8/8/5PPP/4K2R w K -",
        text: "Tap the king. Move him two squares toward the rook, to the star.",
        task: { move: "e1g1",
          praise: "Castled! King safe, rook ready. Castle in most games.",
          wrong: "King two squares toward the rook, onto the star." } },
      { fen: "4k3/8/8/8/8/8/PPP5/R3K3 w Q -", hl: ["a1","c1","d1","e1"],
        text: "Castle the other way too. King two squares toward that rook. It hops beside him." },
      { fen: "4k3/8/8/8/8/8/PPP5/R3K3 w Q -",
        text: "Castle on this side: move the king two squares toward the rook, to the starred square.",
        task: { move: "e1c1",
          praise: "Castled the other way. King tucked away, rook out.",
          wrong: "Move the king two squares toward the rook on the left, onto the star." } },
      { fen: START_FEN, hl: ["e1","f1","g1","h1"],
        text: "The path must be empty. Bishop and knight move first. King and rook must not have moved." },
      { fen: "k4r2/8/8/8/8/8/5PPP/4K2R w K -", hl: ["e1","f1","g1"],
        text: "No castling out of, through, or into check. That rook attacks the crossing square." },
      { fen: "4k3/5ppp/8/8/2B5/5N2/5PPP/4K2R w K -",
        text: "A real opening: pieces out, path clear. Castle to the star.",
        task: { move: "e1g1",
          praise: "Perfect. Pieces out, king safe. One lesson left.",
          wrong: "Path clear. King two squares toward the rook, onto the star." } }
    ] },
  { id: "promotion", icon: "q", title: "Promotion",
    sub: "A pawn reaches the far end and becomes a queen",
    done: "You know every rule now. Play Muse, or try Puzzles.",
    steps: [
      { fen: "k7/4P3/8/8/8/8/8/4K3 w - -", hl: ["e7","e8"],
        text: "Reach the far end, and a pawn promotes. Queen, rook, bishop, or knight. Usually, queen." },
      { fen: "k7/4P3/8/8/8/8/8/4K3 w - -",
        text: "Push the pawn to the star. Then choose the queen.",
        task: { move: "e7e8q",
          praise: "A new queen! One pawn, all the way across.",
          wrong: "Push to the far end. Then choose the queen." } },
      { fen: "k2r4/4P3/8/8/8/8/8/4K3 w - -",
        text: "Pawns can promote by capturing too. Take the rook, become a queen.",
        task: { move: "e7d8q",
          praise: "Rook gone, queen gained, check given. A huge swing.",
          wrong: "Capture the starred rook. Then choose the queen." } },
      { fen: "2R5/pkpP3p/pp4p1/8/7P/1P2BP1B/8/1K6 w - -", hl: ["d7","d8","b7"],
        text: "Rarely, queen is wrong. Here only a knight mates. Its jump covers new squares. Watch." },
      { fen: "2R5/pkpP3p/pp4p1/8/7P/1P2BP1B/8/1K6 w - -",
        text: "Promote on the star. Choose the knight this time.",
        task: { move: "d7d8n", expectMate: true, altMove: "d7d8q",
          praise: "Mate with a new knight! Not choosing queen is underpromotion.",
          wrong: "Promote on the star, choose the knight. Only it mates." } },
      { fen: "4k3/8/4P3/4K3/8/8/8/8 w - -", hl: ["e6","e7","e8"],
        text: "A pawn with a clear path is a passed pawn. Escort it with your king. Time to play!" }
    ] }
];

function sqIndex(name) {
  return (8 - (+name[1])) * 8 + (name.charCodeAt(0) - 97);
}
/* Engine-check every lesson. Returns a list of problems (empty = all good). */
function validateLessons(lessons) {
  var errors = [];
  var notation = /\b[a-h][1-8]\b/;
  var seenIds = {};
  (lessons || LESSONS).forEach(function (lesson) {
    if (seenIds[lesson.id]) errors.push(lesson.id + ": duplicate id");
    seenIds[lesson.id] = true;
    [lesson.title, lesson.sub, lesson.done].forEach(function (t) {
      if (notation.test(t)) errors.push(lesson.id + ": notation in text: " + t);
    });
    if (!lesson.steps.length) errors.push(lesson.id + ": no steps");
    lesson.steps.forEach(function (step, i) {
      var where = lesson.id + " step " + (i + 1);
      [step.text, step.task && step.task.praise, step.task && step.task.wrong]
        .forEach(function (t) {
          if (t && notation.test(t)) errors.push(where + ": notation in text: " + t);
        });
      var s = parseFEN(step.fen);
      var wk = kingSq(s.board, "w"), bk = kingSq(s.board, "b");
      if (wk < 0 || bk < 0) { errors.push(where + ": missing a king"); return; }
      if (Math.abs(rowOf(wk) - rowOf(bk)) <= 1 && Math.abs(colOf(wk) - colOf(bk)) <= 1) {
        errors.push(where + ": kings touching");
      }
      // The side that just moved may not leave its own king in check.
      if (inCheck(s.board, opp(s.turn))) {
        errors.push(where + ": side not to move is in check");
      }
      (step.hl || []).forEach(function (name) {
        if (!/^[a-h][1-8]$/.test(name)) errors.push(where + ": bad highlight " + name);
      });
      var result = gameResult(s);
      if (step.expect === "mate" &&
          !(result && result.type === "checkmate")) {
        errors.push(where + ": claims checkmate, engine disagrees");
      }
      if (step.expect === "stalemate" &&
          !(result && result.type === "stalemate")) {
        errors.push(where + ": claims stalemate, engine disagrees");
      }
      if (step.task) {
        if (s.turn !== "w") errors.push(where + ": task is not White to move");
        var legal = legalMoves(s, "w");
        var m = legal.filter(function (x) { return moveUCI(x) === step.task.move; })[0];
        if (!m) {
          errors.push(where + ": task move " + step.task.move + " is not legal");
          return;
        }
        var after = applyMove(s, m, true);
        var afterResult = gameResult(after);
        if (step.task.expectMate &&
            !(afterResult && afterResult.type === "checkmate" &&
              afterResult.winner === "w")) {
          errors.push(where + ": task claims mate, engine disagrees");
        }
        if (step.task.altMove) {
          var alt = legal.filter(function (x) {
            return moveUCI(x) === step.task.altMove;
          })[0];
          if (!alt) {
            errors.push(where + ": alt move " + step.task.altMove + " is not legal");
          } else if (step.task.altExpect === "stalemate") {
            var altResult = gameResult(applyMove(s, alt, true));
            if (!(altResult && altResult.type === "stalemate")) {
              errors.push(where + ": alt move claims stalemate, engine disagrees");
            }
          }
        }
      }
    });
  });
  return errors;
}

/* ============================================================
   UI
   ============================================================ */
if (typeof document !== "undefined") (function () {
  var SAVE_KEY = "karta-chess-v1";
  var PUZZLE_KEY = "karta-chess-puzzles-v2";
  var PUZZLE_KEY_V1 = "karta-chess-puzzles-v1";
  var FRIEND_KEY = "karta-chess-friend-v1";
  var LEARN_KEY = "muse-chess-learn-v1";
  var LINES = {
    startWhite: ["Your move. White goes first — no pressure.",
      "Alright, let's play. You first. I'll try to be gentle. Probably.",
      "Board's set. Show me what you've got."],
    startBlack: ["You take Black? Bold. I'll open, you respond.",
      "Playing Black, I see. Fine, I'll make the first move."],
    firstCaptureByYou: ["Oh, taking my piece already? Rude. Noted.",
      "First blood to you. Enjoy it while it lasts."],
    firstCaptureByMuse: ["I'll just take that, thanks. First one mine.",
      "And that's mine now. Plenty more where that came from."],
    captureByYou: ["Ouch.", "Okay, that one stung a little.", "Fine, take it. I have plans."],
    captureByMuse: ["Mine now.", "You left that hanging, so…", "I'll keep that one."],
    checkByYou: ["Check? On me? Okay, now I'm awake.",
      "Alright, alright — my king's moving, calm down.", "Sneaky. I respect it."],
    checkByMuse: ["Check. Your king looks nervous.",
      "Check! Don't panic. Or do, a little.", "That's check, by the way."],
    promoYou: ["A brand new queen. Show-off.", "Promotion! Look at you go."],
    promoMuse: ["New queen for me. This is going well."],
    castleYou: ["Castled. Playing it safe, I see."],
    castleMuse: ["King tucked away. Come and get me."],
    winYou: ["Checkmate. You actually beat me. Rematch?",
      "That's mate — well played. I want a rematch."],
    winMuse: ["Checkmate. Good game though — you made me work for it.",
      "And that's mate. Shake hands, run it back?"],
    stalemate: ["Stalemate. Nobody wins, we both pretend it was strategy."],
    draw: ["A draw. Honestly? Fair result."],
    resign: ["Resigning? Fair enough — fresh board, fresh start."],
    undo: ["Take-back granted. I saw nothing."],
    resumed: ["Welcome back. We left off right here — your move."],
    resumedMuse: ["Welcome back. My move, one second."]
  };
  function pick(arr) { return arr[(Math.random() * arr.length) | 0]; }

  var els = {};
  ["board", "boardWrap", "squares", "pieces", "speech", "status", "modeSeg", "soundBtn", "soundLabel",
   "topAvatar", "topName", "topSide", "topCaptured",
   "bottomAvatar", "bottomName", "bottomSide", "bottomCaptured",
   "speechPanel", "historyPanel", "history", "playPanel", "learnPanel", "puzzlePanel", "friendPanel",
   "learnListView", "learnCount", "learnProgress", "lessonList",
   "learnLessonView", "learnBackToListBtn", "learnRestartBtn", "learnLessonTitle",
   "learnStepLabel", "learnStepDots", "learnCoachRow", "learnCoachLabel", "learnCoachLine", "learnShowBtn",
   "coachSlot",
   "learnPrevBtn", "learnNextBtn", "learnDoneView", "learnDoneTitle",
   "learnDoneText", "learnNextLessonBtn", "learnDoneListBtn",
   "diffSeg", "undoBtn", "resignBtn", "resignLabel", "newBtn", "flipBtn", "playAsBtn",
   "puzzleGoal", "puzzleGoalWrap", "puzzleToMove", "puzzleMeta", "puzzleProgress", "statRating", "statStreak", "wrongX",
   "coachRow", "coachToMove", "coachLine", "coachToggleBtn",
   "statSolved", "puzzleFeedback", "nextPuzzleBtn", "hintBtn", "solutionBtn", "skipBtn",
   "friendNewBtn", "friendUndoBtn", "friendFlipBtn",
   "promoOverlay", "promoRow", "overOverlay", "overIcon", "overTitle", "overText",
   "playAgainBtn", "reviewBtn"]
   .forEach(function (id) { els[id] = document.getElementById(id); });

  var mode = "play";
  var soundOn = true;

  /* play vs Muse */
  var game = null; // {state,history,playerColor,difficulty,gameOver,flags,moveList}
  var thinking = false, museTimer = null, flipView = false;
  var resignArmed = false, resignTimer = null;

  /* puzzles */
  var pz = {
    rating: 800, streak: 0, solved: {}, seen: {}, currentId: 0,
    state: null, color: "w", ply: 0, misses: 0, hints: 0,
    hintLevel: 0, solvedNow: false, solutionShown: false,
    locked: false, penalty: 0, startMaterial: 0, lineOverride: null, recentGoals: [],
    wrongOnMove: 0, autoHint: false, wrongAnimating: false,
    coachOn: true, coachText: ""
  };

  /* ---------- puzzle coach ----------
     Muse coaches puzzles only — the game itself stays clean. Before a
     puzzle the coach asks a guiding question (pools per goal type and
     per motif, rotated by puzzle so it never feels canned); a wrong
     move earns a nudge, general first then motif-specific; solving or
     revealing the solution earns a plain-words explanation of the
     pattern. No chess notation anywhere, and no line names the exact
     move. The toggle is persisted with the puzzle save; off restores
     the plain goal label and feedback. */
  var COACH_QUESTIONS = {
    mate1: ["One move ends this. Which piece delivers mate?",
      "Checkmate is one move away. Can you spot it?",
      "Their king has no escape. Which move proves it?",
      "Mate in one. Which check is the final one?"],
    mate2: ["Mate in two. What check starts it?",
      "Two moves to mate. Check first — then what?",
      "Their king is nearly trapped. Can you force mate in two?",
      "Check, forced reply, mate. Where do you start?"],
    mate3: ["Mate in three. Does a sacrifice open the door?",
      "Three moves to mate. What check starts the hunt?",
      "Their king looks safe. It is not. Mate in three?",
      "Checks first. One line mates in three. Find it."],
    material: ["You can win a piece. Which one is short of defenders?",
      "Something of theirs is hanging. Attack it twice?",
      "What is undefended here? What is pinned?",
      "One move wins a piece. Look for checks and double attacks."],
    queen: ["Their queen is exposed. Can you attack it while giving check?",
      "The queen can be won. What threat can she not answer?",
      "Their queen is in trouble. Trap her, or skewer her?",
      "Win the queen. Look for a check, pin, or fork."],
    trap: ["One piece has nowhere to run. Close the door?",
      "That piece wandered too far. Cut off its escape.",
      "Trap the piece: which escape squares can you cover or block?",
      "Its exits are closing. Can you shut the last one?"],
    promo: ["Your pawn is nearly home. How do you get it promoted?",
      "That pawn wants to become a queen. Remove the piece stopping it.",
      "Promotion is close. Can you deflect the defender?",
      "One push from a new queen. What must move first?"],
    save: ["Only one move keeps you alive. Find it.",
      "Mate is threatened against you. Which single move stops it?",
      "Almost every move loses. What is the one rescue?",
      "Block, capture, or run. Only one works. Which?"]
  };
  var COACH_MOTIF_QUESTIONS = {
    "Anastasia's mate": ["Their king hugs the edge. Who covers its escapes?",
      "Knight near the corner, rook on the edge. See the pair?"],
    "Arabian mate": ["King in the corner. How do rook and knight finish it?",
      "Which two pieces trap a king in the corner?"],
    "Back-rank mate": ["Their king is boxed in by pawns. Who reaches the back row?",
      "No breathing room for that king. Which check ends it?"],
    "Bishop sacrifice": ["Give up a bishop to drag their king out?",
      "Their king shelter looks solid. Which sacrifice tears it open?"],
    "Block the mate": ["Mate is coming down one line. Block it how?",
      "Their attacker aims at your king. What steps between?"],
    "Boden's mate": ["Two bishops, crossing diagonals. Can they mate that king?",
      "Its own pieces block the king. How do bishops use that?"],
    "Capture the attacker": ["One piece is about to mate you. Can you take it?",
      "What if you just capture the attacker?"],
    "Deflection": ["A defender guards something key. Lure it away how?",
      "Something guards the key square. Tempt the guard away?"],
    "Discovered attack": ["One piece blocks another. What if it steps aside?",
      "Move one piece, unleash the one behind. See it?"],
    "Discovered check": ["A check hides behind your piece. Which piece steps aside?",
      "Move the front piece with a threat. What check appears?"],
    "Dovetail mate": ["Its own pieces fence in the king. Mate it up close?",
      "Queen beside the king, protected. How do you set that up?"],
    "Hook mate": ["Rook protected by a knight. Can you set the hook?",
      "Rook and knight mate near the corner. How?"],
    "Knight check": ["A knight check drives the king out. Where does it run?",
      "Check with the knight first — then what finishes the job?"],
    "Knight fork": ["One knight, two targets. Which jump hits both?",
      "Find the jump hitting king and something valuable."],
    "Knight sacrifice": ["Offer a knight to open their king's shelter?",
      "Their pawn shield guards the king. Which sacrifice breaks it open?"],
    "Only king move": ["Only one square is safe for your king. Which?",
      "Every move but one loses. Where can your king step to survive?"],
    "Pin": ["That piece cannot move. How do you attack it again?",
      "A pinned piece is stuck. Pile on another attacker?"],
    "Pin mate": ["The defender is pinned. How do you mate anyway?",
      "Their defender is pinned. What mate does that allow?"],
    "Pinned knight": ["Their knight is tied down. How do you trap it?",
      "A pawn can hunt that knight. Do you see the push?"],
    "Pinned queen": ["Their queen is pinned against the king. Who can attack her now?",
      "She shields her king, so she cannot run. Collect her how?"],
    "Promotion check": ["Promote with check, gain a tempo. What does it win?",
      "A new queen with check cannot be ignored. What falls?"],
    "Promotion decoy": ["Promote, and the defender must capture. What is left behind?",
      "Promoting lures a defender away. What do you win then?"],
    "Queen mate": ["Your queen mates up close if protected. Who guards her?",
      "No flight squares for the king. How does the queen mate?"],
    "Queen sacrifice": ["Give up your queen to force their king out?",
      "The biggest sacrifice might win. Do you dare?"],
    "Removing the defender": ["One piece guards the mating square. Capture the guard?",
      "Mate is impossible while that defender stands. How do you remove it?"],
    "Rook mate": ["Your rook mates along the edge. See the line?",
      "A rook check on the back row. Can the king escape?"],
    "Skewer": ["Two pieces, one line, valuable one first. Skewer them how?",
      "Check the front piece. What sits behind it?"],
    "Smothered mate": ["Their king is smothered by its own pieces. Who mates it?",
      "Only a knight mates a surrounded king. Force it how?"],
    "Trapped bishop": ["Their bishop is in a corner. Shut its exits?",
      "Bishops need diagonals. Which of theirs has run out of them?"],
    "Trapped rook": ["Their rook is short of squares. Cover the last escape?",
      "That rook has nowhere to run. Trap it how?"],
    "Underpromotion mate": ["A queen is not always best. What mates here?",
      "Only one promotion mates. Which piece, and why?"]
  };
  var COACH_WRONG_GENERAL = [
    "Not quite. Checks, captures, threats — look there first.",
    "Not that one. What is undefended, pinned, or trapped?",
    "Close. There is something stronger. Scan every check.",
    "Not it. What can their king not escape?"
  ];
  var COACH_MOTIF_NUDGES = {
    "Anastasia's mate": "Knight covers the escapes. Rook mates along the edge.",
    "Arabian mate": "Knight guards the escapes. Rook delivers mate.",
    "Back-rank mate": "Look at the back row. Their pawns trap the king.",
    "Bishop sacrifice": "Give the bishop up. Drag the king into the open.",
    "Block the mate": "Mate comes down one line. Step into that line.",
    "Boden's mate": "Two bishops, crossing diagonals. Their pieces fence the king in.",
    "Capture the attacker": "Just capture the mating piece. No attacker, no mate.",
    "Deflection": "Find the key defender. Lure it away with a threat.",
    "Discovered attack": "Move the front piece with a threat. Two attacks at once.",
    "Discovered check": "Step aside with a threat. The hidden check wins the queen.",
    "Dovetail mate": "Queen mates beside the king. Its own pieces block escape.",
    "Hook mate": "Rook mates, knight protects it. Set the hook.",
    "Knight check": "Check with the knight first. Drive the king out.",
    "Knight fork": "One jump, two targets. Find the square hitting both.",
    "Knight sacrifice": "Offer the knight. Tear open the pawn shelter.",
    "Only king move": "Only one king square is safe. Check each escape.",
    "Pin": "It cannot move. Attack it once more.",
    "Pin mate": "The defender is pinned. It cannot stop mate.",
    "Pinned knight": "No safe squares for that knight. Push a pawn at it.",
    "Pinned queen": "She shields her king. Attack her — she cannot flee.",
    "Promotion check": "Promote with check. That free tempo wins material.",
    "Promotion decoy": "Promote to decoy the defender. Then its piece falls.",
    "Queen mate": "Queen mates up close, protected. Cover every flight square.",
    "Queen sacrifice": "Give up the queen. Force the mating line open.",
    "Removing the defender": "Capture the guard. Even a recapture leaves it gone.",
    "Rook mate": "Rook mates along the edge. Their pawns block escape.",
    "Skewer": "Check the front piece. Take the one behind it.",
    "Smothered mate": "Only a knight mates a smothered king. Find the jump.",
    "Trapped bishop": "Cover its last diagonal. Then attack it again.",
    "Trapped rook": "Cover every escape. Then attack the rook.",
    "Underpromotion mate": "Not a queen. Which piece mates instead?"
  };
  var COACH_EXPLANATIONS = {
    "Anastasia's mate": "The knight covered the escapes. The rook mated along the edge.",
    "Arabian mate": "The knight covered the escapes. The rook delivered mate.",
    "Back-rank mate": "Its own pawns trapped the king. The back-row check was mate.",
    "Bishop sacrifice": "The bishop dragged the king out. Then checks finished it.",
    "Block the mate": "A piece stepped into the line. The mate was blocked.",
    "Boden's mate": "Two bishops crossed on diagonals. Its own pieces blocked escape.",
    "Capture the attacker": "You took the mating piece. No attacker, no mate.",
    "Deflection": "The defender was lured away. What it guarded fell.",
    "Discovered attack": "One move, two threats. Only one could be answered.",
    "Discovered check": "Stepping aside gave check and attacked the queen. She fell.",
    "Dovetail mate": "The queen mated beside the king. Its pieces blocked escape.",
    "Hook mate": "The rook mated. The knight protected it and covered escape.",
    "Knight check": "The knight check drove the king out. Then mate followed.",
    "Knight fork": "The knight hit two pieces at once. One had to fall.",
    "Knight sacrifice": "The knight tore open the shelter. Attackers poured in.",
    "Only king move": "Every other move lost. That square was the only safe one.",
    "Pin": "It could not move. Attacking again won it.",
    "Pin mate": "The defender was pinned. It could not stop mate.",
    "Pinned knight": "The knight had no safe squares. The pawn hunted it down.",
    "Pinned queen": "She shielded her king and could not run. You collected her.",
    "Promotion check": "Promoting with check forced a reply. That tempo won material.",
    "Promotion decoy": "The defender captured the new queen. Its piece then fell.",
    "Queen mate": "The queen mated up close, protected. No flight squares remained.",
    "Queen sacrifice": "The queen sacrifice forced a capture. The mating line opened.",
    "Removing the defender": "You captured the guard. The key square was open.",
    "Rook mate": "The rook mated along the edge. Its pawns blocked escape.",
    "Skewer": "The front piece fled check. The piece behind it fell.",
    "Smothered mate": "Its own pieces smothered the king. Only a knight mates that.",
    "Trapped bishop": "Its diagonals were covered. The bishop had nowhere to run.",
    "Trapped rook": "Every escape was covered. The rook was trapped.",
    "Underpromotion mate": "Only the knight mated. Its jump covered the escapes."
  };
  var COACH_CORRECT = [
    "Yes! What does their reply leave open?",
    "Exactly right. What finishes it?",
    "Good start. Their reply is forced. What next?"
  ];
  var COACH_SOLVED_OPENERS = ["Exactly. ", "Beautiful. ", "Yes! ", "Clean solve. ", "That is it. "];
  var COACH_SOLUTION_OPENERS = ["Here is the idea. ", "Study this one. ",
    "This was ", "Watch for this. "];
  function coachPick(arr, seed) { return arr[Math.abs(seed) % arr.length]; }
  function coachGoalKey(p) {
    if (p.goal === 1) return "mate1";
    if (p.goal === 2) return "mate2";
    if (p.goal === 3) return "mate3";
    if (p.goal === 0) return "material";
    return p.goal; // queen / trap / promo / save
  }
  function coachQuestion(p) {
    var pool = (COACH_QUESTIONS[coachGoalKey(p)] || COACH_QUESTIONS.material)
      .concat(COACH_MOTIF_QUESTIONS[p.motif] || []);
    return coachPick(pool, p.id * 7 + 3);
  }
  function coachNudge(p) {
    return COACH_MOTIF_NUDGES[p.motif] ||
      "Checks, captures, threats. One of them is forcing.";
  }
  function coachExplanation(p, revealed) {
    var openers = revealed ? COACH_SOLUTION_OPENERS : COACH_SOLVED_OPENERS;
    var why = COACH_EXPLANATIONS[p.motif] ||
      "The forcing move left them with no good reply.";
    return coachPick(openers, p.id * 5 + (revealed ? 1 : 0)) + p.motif + ": " + why;
  }
  function setCoach(text) {
    pz.coachText = text;
    if (els.coachLine) els.coachLine.textContent = text;
  }

  /* friend pass-and-play */
  var friend = null; // {state,history,gameOver,moveList,autoFlip,orient}

  /* learn mode */
  var learn = {
    view: "list", lessonIdx: 0, stepIdx: 0, state: null,
    done: {}, progress: {}, solvedStep: false, misses: 0,
    locked: false, coachText: ""
  };

  var selected = -1, selectedMoves = [], pendingPromo = null;
  var pieceEls = {}, squareEls = [];
  var wrongSq = -1, correctSq = -1, hintFrom = -1, hintTo = -1;

  /* ---------- persistence ---------- */
  function saveGame() {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify({
        state: game.state, history: game.history, playerColor: game.playerColor,
        difficulty: game.difficulty, soundOn: soundOn, gameOver: game.gameOver,
        flags: game.flags, moveList: game.moveList, nextId: nextId
      }));
    } catch (e) {}
  }
  function loadGame() {
    try {
      var raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return false;
      var d = JSON.parse(raw);
      if (!d || !d.state || !d.state.board || d.state.board.length !== 64) return false;
      game = {
        state: d.state, history: d.history || [],
        playerColor: d.playerColor === "b" ? "b" : "w",
        difficulty: ["easy", "medium", "hard"].indexOf(d.difficulty) >= 0 ? d.difficulty : "medium",
        gameOver: d.gameOver || null, flags: d.flags || {}, moveList: d.moveList || []
      };
      soundOn = d.soundOn !== false;
      nextId = Math.max(nextId, d.nextId || 1000);
      return true;
    } catch (e) { return false; }
  }
  function savePuzzles() {
    try {
      localStorage.setItem(PUZZLE_KEY, JSON.stringify({
        rating: pz.rating, streak: pz.streak, solved: pz.solved,
        seen: pz.seen, currentId: pz.currentId, coachOn: pz.coachOn
      }));
    } catch (e) {}
  }
  function loadPuzzles() {
    try {
      var raw = localStorage.getItem(PUZZLE_KEY);
      if (raw) {
        var d = JSON.parse(raw);
        if (!d) return;
        pz.rating = typeof d.rating === "number" ? d.rating : 800;
        pz.streak = d.streak || 0;
        pz.solved = d.solved || {};
        pz.seen = d.seen || {};
        pz.currentId = d.currentId >= 1 && d.currentId <= PUZZLES.length ? d.currentId : 0;
        pz.coachOn = d.coachOn !== false;
        return;
      }
      // The puzzle set was rebuilt and shuffled: keep rating and streak
      // from the old set, start solved/seen fresh on the new one.
      var old = localStorage.getItem(PUZZLE_KEY_V1);
      if (old) {
        var od = JSON.parse(old);
        if (od) {
          pz.rating = typeof od.rating === "number" ? od.rating : 800;
          pz.streak = od.streak || 0;
        }
      }
    } catch (e) {}
  }
  function saveFriend() {
    try {
      localStorage.setItem(FRIEND_KEY, JSON.stringify({
        state: friend.state, history: friend.history, gameOver: friend.gameOver,
        moveList: friend.moveList, autoFlip: friend.autoFlip, orient: friend.orient, nextId: nextId
      }));
    } catch (e) {}
  }
  function loadFriend() {
    try {
      var raw = localStorage.getItem(FRIEND_KEY);
      if (!raw) return false;
      var d = JSON.parse(raw);
      if (!d || !d.state || !d.state.board || d.state.board.length !== 64) return false;
      friend = {
        state: d.state, history: d.history || [], gameOver: d.gameOver || null,
        moveList: d.moveList || [], autoFlip: d.autoFlip !== false,
        orient: d.orient === "b" ? "b" : "w"
      };
      nextId = Math.max(nextId, d.nextId || 1000);
      return true;
    } catch (e) { return false; }
  }

  /* ---------- sound: wooden pieces, synthesized, no audio files ----------
     Every knock is a short filtered-noise click over a low body thump
     with a faint inharmonic wood resonance, all decaying fast — pieces
     on a wooden board, not beeps. A compressor on the master bus keeps
     layered sounds from clipping, and each knock's pitch varies a touch
     so repeated moves don't sound stamped out. */
  var audioCtx = null, masterGain = null, noiseBuf = null;
  function ensureAudio() {
    if (!soundOn) return null;
    try {
      if (!audioCtx) {
        var AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        audioCtx = new AC();
        var comp = audioCtx.createDynamicsCompressor();
        comp.threshold.value = -20; comp.knee.value = 24; comp.ratio.value = 8;
        comp.attack.value = 0.003; comp.release.value = 0.18;
        masterGain = audioCtx.createGain();
        masterGain.gain.value = 0.9;
        masterGain.connect(comp); comp.connect(audioCtx.destination);
        var len = Math.floor(audioCtx.sampleRate * 0.6);
        noiseBuf = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
        var data = noiseBuf.getChannelData(0), last = 0;
        for (var i = 0; i < len; i++) {
          var white = Math.random() * 2 - 1;
          last = last * 0.72 + white * 0.28; // soften the hiss toward wood
          data[i] = last * 2.2;
        }
      }
      if (audioCtx.state === "suspended") audioCtx.resume();
      return audioCtx;
    } catch (e) { return null; }
  }
  function env(t, peak, dur) {
    var g = audioCtx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(peak, 0.0002), t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    g.connect(masterGain);
    return g;
  }
  function noiseHit(t, filterType, freq, freqEnd, q, peak, dur) {
    var src = audioCtx.createBufferSource();
    src.buffer = noiseBuf;
    src.playbackRate.value = 0.92 + Math.random() * 0.16;
    var f = audioCtx.createBiquadFilter();
    f.type = filterType; f.frequency.setValueAtTime(freq, t); f.Q.value = q;
    if (freqEnd) f.frequency.exponentialRampToValueAtTime(freqEnd, t + dur);
    src.connect(f); f.connect(env(t, peak, dur));
    src.start(t, Math.random() * 0.35);
    src.stop(t + dur + 0.05);
  }
  function sineHit(t, f0, f1, peak, dur) {
    var o = audioCtx.createOscillator();
    o.type = "sine";
    o.frequency.setValueAtTime(f0, t);
    if (f1 && f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    o.connect(env(t, peak, dur));
    o.start(t); o.stop(t + dur + 0.05);
  }
  /* One wooden knock. strength scales loudness; depth > 1 lowers the
     body pitch (duller/heavier), depth < 1 brightens it. */
  function knock(delay, strength, depth) {
    var t = audioCtx.currentTime + delay;
    var vary = 0.96 + Math.random() * 0.08;
    var s = strength || 1, d = depth || 1;
    noiseHit(t, "bandpass", 2100 * vary / d, 1300 * vary / d, 0.8, 0.5 * s, 0.075);
    noiseHit(t, "bandpass", 820 * vary / d, 520 * vary / d, 1.1, 0.34 * s, 0.1);
    sineHit(t, 205 * vary / d, 92 / d, 0.3 * s, 0.13);
    sineHit(t, 342 * vary / d, 330 * vary / d, 0.07 * s, 0.07);
    sineHit(t, 947 * vary / d, 920 * vary / d, 0.025 * s, 0.045);
  }
  function slide(delay, strength) { // piece dragged across the board
    noiseHit(audioCtx.currentTime + delay, "bandpass", 520, 1500, 1.4, 0.16 * strength, 0.1);
  }
  function tick(delay, strength) { // small wooden tick, for check / select
    var t = audioCtx.currentTime + delay, s = strength || 1;
    noiseHit(t, "bandpass", 3300, 2600, 2.2, 0.2 * s, 0.045);
    sineHit(t, 1560, 1490, 0.035 * s, 0.05);
  }
  function chime(delay, freq, peak, dur) { // soft bell: fundamental + faint harmonics
    var t = audioCtx.currentTime + delay;
    sineHit(t, freq, freq, peak, dur);
    sineHit(t, freq * 2, freq * 2, peak * 0.32, dur * 0.55);
    sineHit(t, freq * 2.99, freq * 2.99, peak * 0.1, dur * 0.3);
  }
  function playSound(kind) {
    if (!kind || !ensureAudio()) return;
    var parts = String(kind).split("+"), base = parts[0];
    if (base === "move") knock(0, 0.85, 1);
    else if (base === "capture") { slide(0, 1); knock(0.055, 1.18, 1.12); }
    else if (base === "castle") { knock(0, 0.9, 1.05); knock(0.14, 0.8, 0.95); }
    else if (base === "promotion") {
      knock(0, 0.95, 0.95);
      chime(0.07, 1174.66, 0.07, 0.5);
      chime(0.16, 1567.98, 0.045, 0.55);
    }
    else if (base === "select") tick(0, 0.55);
    else if (base === "wrong") { // low dull thud, never a buzz
      knock(0, 1.0, 1.55);
      sineHit(audioCtx.currentTime, 118, 64, 0.22, 0.2);
    }
    else if (base === "correct") {
      chime(0, 659.25, 0.075, 0.42);
      chime(0.11, 987.77, 0.07, 0.5);
    }
    else if (base === "solved") {
      chime(0, 659.25, 0.075, 0.45);
      chime(0.12, 987.77, 0.07, 0.55);
      chime(0.24, 1318.51, 0.06, 0.65);
    }
    else if (base === "win") {
      chime(0, 523.25, 0.07, 0.45);
      chime(0.13, 659.25, 0.07, 0.5);
      chime(0.26, 783.99, 0.07, 0.55);
      chime(0.39, 1046.5, 0.065, 0.7);
    }
    else if (base === "lose") {
      chime(0, 392, 0.07, 0.5);
      chime(0.17, 329.63, 0.07, 0.55);
      chime(0.34, 261.63, 0.075, 0.8);
    }
    else if (base === "draw" || base === "end") {
      chime(0, 440, 0.065, 0.45);
      chime(0.19, 392, 0.06, 0.65);
    }
    else if (base === "check") { knock(0, 0.9, 1); tick(0.1, 1); }
    // a checking move layers a subtle tick over its own knock
    if (parts.indexOf("check") > 0) tick(base === "capture" ? 0.17 : 0.11, 1);
  }
  function moveSound(m, stateAfter) {
    var base = m.castle ? "castle" : m.promotion ? "promotion" :
               m.captured ? "capture" : "move";
    if (!gameResult(stateAfter) && inCheck(stateAfter.board, stateAfter.turn)) {
      return base + "+check";
    }
    return base;
  }

  /* ---------- speech ---------- */
  var speechTimer = null;
  function say(text) {
    els.speech.classList.add("fading");
    clearTimeout(speechTimer);
    speechTimer = setTimeout(function () {
      els.speech.textContent = text;
      els.speech.classList.remove("fading");
    }, 170);
  }

  /* ---------- active context ---------- */
  function activeState() {
    return mode === "play" ? game.state : mode === "puzzle" ? pz.state :
      mode === "learn" ? learn.state : friend.state;
  }
  function orientation() {
    if (mode === "play") return flipView ? opp(game.playerColor) : game.playerColor;
    if (mode === "puzzle") return pz.color;
    if (mode === "learn") return "w"; // lessons always from White's side
    return friend.autoFlip ? friend.state.turn : friend.orient;
  }
  function userColor() {
    if (mode === "play") return game.playerColor;
    if (mode === "puzzle") return pz.color;
    if (mode === "learn") return "w";
    return friend.state.turn;
  }
  function canMove() {
    if (pendingPromo) return false;
    var s = activeState();
    if (mode === "play") return !game.gameOver && !thinking && s.turn === game.playerColor;
    if (mode === "puzzle") return !pz.locked && !pz.solvedNow && !pz.solutionShown && s.turn === pz.color;
    if (mode === "learn") {
      return learn.view === "lesson" && !learn.locked && !learn.solvedStep &&
        !!currentStep().task && s.turn === "w";
    }
    return !friend.gameOver;
  }
  function materialOf(state, color) {
    var v = 0;
    state.board.forEach(function (p) { if (p) v += p.c === color ? VALUE[p.t] : -VALUE[p.t]; });
    return v;
  }

  /* ---------- rendering ---------- */
  function displayPos(sq) {
    var r = rowOf(sq), c = colOf(sq);
    if (orientation() === "b") { r = 7 - r; c = 7 - c; }
    return { r: r, c: c };
  }
  function buildSquares() {
    els.squares.innerHTML = "";
    squareEls = [];
    var orient = orientation();
    for (var dr = 0; dr < 8; dr++) {
      for (var dc = 0; dc < 8; dc++) {
        var r = orient === "b" ? 7 - dr : dr;
        var c = orient === "b" ? 7 - dc : dc;
        var sq = r * 8 + c;
        var d = document.createElement("div");
        d.className = "sq " + ((r + c) % 2 === 0 ? "light" : "dark");
        d.dataset.sq = sq;
        els.squares.appendChild(d);
        squareEls[sq] = d;
      }
    }
  }
  function renderSquares(hoverSq) {
    var state = activeState();
    var checkSq = -1;
    if (inCheck(state.board, state.turn)) checkSq = kingSq(state.board, state.turn);
    var dests = {};
    selectedMoves.forEach(function (m) { dests[m.to] = m; });
    var learnHl = {}, learnFrom = -1, learnTarget = -1;
    if (mode === "learn" && learn.view === "lesson") {
      var lstep = currentStep();
      (lstep.hl || []).forEach(function (name) { learnHl[sqIndex(name)] = true; });
      if (lstep.task && !learn.solvedStep) {
        var tsq = learnTaskSquares();
        learnFrom = tsq.from;
        learnTarget = tsq.to;
      }
    }
    for (var sq = 0; sq < 64; sq++) {
      var el = squareEls[sq];
      if (!el) continue;
      el.classList.toggle("last", !!state.lastMove && (state.lastMove.from === sq || state.lastMove.to === sq));
      el.classList.toggle("selected", sq === selected);
      el.classList.toggle("check", sq === checkSq);
      el.classList.toggle("hover", sq === hoverSq);
      el.classList.toggle("wrong", sq === wrongSq);
      el.classList.toggle("correct", sq === correctSq);
      el.classList.toggle("hint-from", sq === hintFrom);
      el.classList.toggle("hint-to", sq === hintTo);
      el.classList.toggle("learn-hl", !!learnHl[sq]);
      el.classList.toggle("learn-from", sq === learnFrom && sq !== selected);
      el.classList.toggle("learn-target", sq === learnTarget);
      var marker = el.firstChild;
      if (dests[sq]) {
        var isCap = !!dests[sq].captured;
        if (!marker) {
          marker = document.createElement("span");
          marker.appendChild(document.createElement("i"));
          el.appendChild(marker);
        }
        marker.className = "marker" + (isCap ? " ring" : "");
      } else if (marker) {
        el.removeChild(marker);
      }
    }
  }
  function renderPieces(noAnim) {
    var state = activeState();
    var seen = {};
    for (var sq = 0; sq < 64; sq++) {
      var p = state.board[sq];
      if (!p) continue;
      seen[p.id] = true;
      var el = pieceEls[p.id];
      if (!el) {
        el = document.createElement("div");
        pieceEls[p.id] = el;
        els.pieces.appendChild(el);
        el.classList.add("no-anim");
      }
      var mine = canMove() && p.c === userColor();
      el.className = "piece pt-" + p.t + " " + p.c + (mine ? " mine" : "") +
        (noAnim || el.classList.contains("no-anim") ? " no-anim" : "") +
        (el.classList.contains("dragging") ? " dragging" : "");
      var pieceKey = p.t + p.c;
      if (el.dataset.key !== pieceKey) {
        el.dataset.key = pieceKey;
        setPieceContent(el, p.t);
      }
      el.setAttribute("aria-hidden", "true");
      if (!el.classList.contains("dragging")) {
        var pos = displayPos(sq);
        el.style.transform = "translate(" + pos.c * 100 + "%, " + pos.r * 100 + "%)";
        el.style.zIndex = sq === (state.lastMove && state.lastMove.to) ? 4 : 2;
      }
    }
    Object.keys(pieceEls).forEach(function (id) {
      if (!seen[id]) { els.pieces.removeChild(pieceEls[id]); delete pieceEls[id]; }
    });
    if (noAnim) {
      requestAnimationFrame(function () {
        Object.keys(pieceEls).forEach(function (id) { pieceEls[id].classList.remove("no-anim"); });
      });
    } else {
      Object.keys(pieceEls).forEach(function (id) {
        if (!pieceEls[id].classList.contains("dragging")) pieceEls[id].classList.remove("no-anim");
      });
    }
  }
  /* Captured row convention (chess.com): beside a player's name go the
     pieces THAT player captured, drawn in the opponent's colour — black
     pieces beside the White player, white pieces beside the Black player.
     renderBars passes opp(barColour) as capturedColor, and barInfo feeds
     it capByW/capByB (pieces captured BY that colour), so it flips
     correctly whichever colour the user plays. */
  function fillCaptured(el, types, capturedColor, adv) {
    var order = { q: 0, r: 1, b: 2, n: 3, p: 4 };
    var sorted = types.slice().sort(function (a, b) { return order[a] - order[b]; });
    el.innerHTML = "";
    // Long rows shrink a step at a time so the row always fits on one line
    // beside the name, whatever the phone width.
    var n = sorted.length;
    el.style.setProperty("--cap", (n <= 7 ? 28 : n <= 10 ? 26 : n <= 12 ? 24 : 22) + "px");
    sorted.forEach(function (t, i) {
      var s = document.createElement("span");
      s.className = "cap cap-" + capturedColor + " cap-" + t;
      if (i > 0 && sorted[i - 1] !== t) s.classList.add("group-start");
      setPieceContent(s, t);
      el.appendChild(s);
    });
    if (adv > 0) {
      var a = document.createElement("span");
      a.className = "adv";
      a.textContent = "+" + adv;
      el.appendChild(a);
    }
    // Final safety net for narrow phones: keep shrinking the icons until
    // the whole row (pieces + score) fits the space beside the name.
    var cap = parseFloat(el.style.getPropertyValue("--cap")) || 28;
    while (cap > 13 && el.clientWidth > 0 && el.scrollWidth > el.clientWidth) {
      cap -= 1;
      el.style.setProperty("--cap", cap + "px");
    }
  }
  function barInfo(color) {
    var state = activeState();
    var caps = color === "w" ? state.capByW : state.capByB;
    var adv = mode === "puzzle" || mode === "learn" ? 0 :
      Math.round(materialOf(state, color) / 100);
    var name, sub, initial, avatarClass;
    if (mode === "play") {
      if (color === game.playerColor) {
        name = "You"; initial = "Y"; avatarClass = "avatar you";
        sub = "play " + (color === "w" ? "White" : "Black");
      } else {
        name = "Muse"; initial = "M"; avatarClass = "avatar muse";
        sub = "plays " + (color === "w" ? "White" : "Black");
      }
    } else if (mode === "learn") {
      if (color === "w") {
        name = "You"; initial = "Y"; avatarClass = "avatar you";
        sub = "learning as White";
      } else {
        name = "Muse"; initial = "M"; avatarClass = "avatar muse";
        sub = "your coach";
      }
    } else if (mode === "puzzle") {
      if (color === pz.color) {
        name = "You"; initial = "Y"; avatarClass = "avatar you";
        sub = "play " + (color === "w" ? "White" : "Black");
      } else {
        name = "Opponent"; initial = "O"; avatarClass = "avatar";
        sub = "plays " + (color === "w" ? "White" : "Black");
      }
    } else {
      name = color === "w" ? "White" : "Black";
      initial = color === "w" ? "W" : "B";
      avatarClass = "avatar " + (color === "w" ? "white-side" : "black-side");
      sub = friend.gameOver ? "game over" : (friend.state.turn === color ? "to move" : "waiting");
    }
    return { caps: caps, adv: adv, name: name, sub: sub, initial: initial, avatarClass: avatarClass };
  }
  function renderBars() {
    var bottom = orientation(), top = opp(bottom);
    [["top", top], ["bottom", bottom]].forEach(function (pair) {
      var info = barInfo(pair[1]);
      els[pair[0] + "Avatar"].textContent = info.initial;
      els[pair[0] + "Avatar"].className = info.avatarClass;
      els[pair[0] + "Name"].textContent = info.name;
      els[pair[0] + "Side"].textContent = info.sub;
      fillCaptured(els[pair[0] + "Captured"], info.caps, opp(pair[1]), info.adv);
    });
  }
  function renderHistory() {
    var list = mode === "play" ? game.moveList : mode === "friend" ? friend.moveList : [];
    // learn and puzzle modes keep no move list
    els.history.innerHTML = "";
    for (var i = 0; i < list.length; i += 2) {
      var row = document.createElement("div");
      row.className = "hist-row";
      var num = document.createElement("span");
      num.className = "hist-num";
      num.textContent = (i / 2 + 1) + ".";
      row.appendChild(num);
      [list[i], list[i + 1]].forEach(function (mv, j) {
        var cell = document.createElement("span");
        cell.className = "hist-move";
        if (mv) {
          cell.classList.add(mv.c === "w" ? "hist-w" : "hist-b");
          if (i + j === list.length - 1) cell.classList.add("last");
          appendPieceIcon(cell, mv.castle ? "k" : mv.p);
          if (mv.cap) {
            var x = document.createElement("span");
            x.className = "cap-x";
            x.textContent = "×";
            appendPieceIcon(x, mv.cap);
            cell.appendChild(x);
          }
          if (mv.promo) {
            var pr = document.createElement("span");
            pr.className = "promo";
            pr.textContent = "→";
            appendPieceIcon(pr, mv.promo);
            cell.appendChild(pr);
          }
          if (mv.check) cell.appendChild(document.createTextNode("+"));
          if (mv.mate) cell.appendChild(document.createTextNode("#"));
        }
        row.appendChild(cell);
      });
      els.history.appendChild(row);
    }
    els.history.scrollTop = els.history.scrollHeight;
  }
  function renderStatus() {
    var html = "";
    if (mode === "play") {
      if (game.gameOver) {
        html = game.gameOver.result === "win" ? "You win" :
               game.gameOver.result === "lose" ? "Muse wins" : "Draw";
      } else if (thinking) {
        html = '<span class="thinking">Muse is thinking<span class="dots"></span></span>';
      } else if (game.state.turn === game.playerColor) {
        html = inCheck(game.state.board, game.playerColor) ? "Check! Your move" : "Your move";
      } else {
        html = '<span class="thinking">Muse to move</span>';
      }
      els.undoBtn.disabled = thinking ||
        !game.history.some(function (snap) { return snap.turn === game.playerColor; });
      els.resignBtn.disabled = !!game.gameOver || thinking;
    } else if (mode === "learn") {
      if (learn.view === "list") html = "Choose a lesson";
      else if (learn.view === "done") html = "Lesson complete";
      else if (learn.solvedStep) html = "Well done — tap Next";
      else if (currentStep().task) html = "Your move — aim for the star";
      else html = "Tap Next when you are ready";
    } else if (mode === "puzzle") {
      if (pz.solvedNow) html = "Puzzle solved";
      else if (pz.solutionShown) html = "Solution shown";
      else if (pz.wrongAnimating) html = "Not quite — try again";
      else if (pz.locked) html = '<span class="thinking">Opponent replies<span class="dots"></span></span>';
      else html = inCheck(pz.state.board, pz.color) ? "Check! Find the move" : "Your move — find the best one";
    } else {
      if (friend.gameOver) html = friend.gameOver.title;
      else {
        var side = friend.state.turn === "w" ? "White" : "Black";
        html = (inCheck(friend.state.board, friend.state.turn) ? "Check! " : "") + side + " to move";
      }
      els.friendUndoBtn.disabled = !friend.history.length;
    }
    els.status.innerHTML = html;
  }
  /* Mobile coach placement: in Puzzles and in a Learn lesson, the coach
     bubble sits above the board (under the mode tabs) instead of below it
     in the side panel, so the instruction is readable without scrolling.
     The existing coach rows are relocated into #coachSlot and put back in
     their panel spots on desktop or in other modes. The puzzle goal label
     (shown when the coach is off) travels with the coach row. */
  var coachHomes = [
    { el: els.coachRow, parent: els.coachRow.parentNode, next: els.coachRow.nextSibling },
    { el: els.puzzleGoalWrap, parent: els.puzzleGoalWrap.parentNode, next: els.puzzleGoalWrap.nextSibling },
    { el: els.learnCoachRow, parent: els.learnCoachRow.parentNode, next: els.learnCoachRow.nextSibling }
  ];
  function placeCoachNode(home, inSlot) {
    var parent = inSlot ? els.coachSlot : home.parent;
    if (home.el.parentNode === parent) return;
    if (inSlot) parent.appendChild(home.el);
    else parent.insertBefore(home.el, home.next);
  }
  function syncCoachPlacement() {
    var mobile = window.matchMedia &&
      window.matchMedia("(max-width: 979px)").matches;
    var puzzleCoach = mobile && mode === "puzzle";
    var learnCoach = mobile && mode === "learn" && learn.view === "lesson";
    placeCoachNode(coachHomes[0], puzzleCoach);
    placeCoachNode(coachHomes[1], puzzleCoach);
    placeCoachNode(coachHomes[2], learnCoach);
    els.coachSlot.hidden = !(puzzleCoach || learnCoach);
    document.querySelector("main").classList.toggle(
      "coach-above", puzzleCoach || learnCoach);
  }
  function renderChrome() {
    Array.prototype.forEach.call(els.modeSeg.children, function (b) {
      b.classList.toggle("on", b.dataset.mode === mode);
      b.setAttribute("aria-pressed", b.dataset.mode === mode ? "true" : "false");
    });
    els.playPanel.hidden = mode !== "play";
    els.learnPanel.hidden = mode !== "learn";
    els.puzzlePanel.hidden = mode !== "puzzle";
    els.friendPanel.hidden = mode !== "friend";
    els.speechPanel.hidden = mode !== "play";
    els.historyPanel.hidden = mode === "puzzle" || mode === "learn";
    if (mode !== "learn") {
      document.querySelector("main").classList.remove("learn-list");
    }
    Array.prototype.forEach.call(els.diffSeg.children, function (b) {
      b.classList.toggle("on", b.dataset.diff === game.difficulty);
      b.setAttribute("aria-pressed", b.dataset.diff === game.difficulty ? "true" : "false");
    });
    els.playAsBtn.textContent = game.playerColor === "w" ? "Play as Black" : "Play as White";
    els.soundLabel.textContent = soundOn ? "Sound" : "Muted";
    els.soundBtn.setAttribute("aria-pressed", soundOn ? "true" : "false");
    Array.prototype.forEach.call(els.soundBtn.querySelectorAll(".sound-waves"), function (p) {
      p.style.display = soundOn ? "" : "none";
    });
    els.friendFlipBtn.textContent = "Auto-flip: " + (friend.autoFlip ? "On" : "Off");
    els.friendFlipBtn.setAttribute("aria-pressed", friend.autoFlip ? "true" : "false");
    if (mode === "puzzle") renderPuzzlePanel();
    if (mode === "learn") renderLearnPanel();
  }
  function renderAll(noAnim) {
    renderSquares(-1);
    renderPieces(noAnim);
    renderBars();
    renderHistory();
    renderChrome();
    renderStatus();
    syncCoachPlacement();
  }
  function resetBoardView() {
    clearSelection();
    wrongSq = correctSq = hintFrom = hintTo = -1;
    els.wrongX.classList.remove("show");
    pieceEls = {};
    els.pieces.innerHTML = "";
    buildSquares();
  }
  function clearSelection() { selected = -1; selectedMoves = []; }
  function select(sq) {
    var state = activeState();
    selected = sq;
    var moves = legalMoves(state, state.turn).filter(function (m) { return m.from === sq; });
    var byTo = {};
    moves.forEach(function (m) { if (!byTo[m.to]) byTo[m.to] = m; });
    selectedMoves = Object.keys(byTo).map(function (k) { return byTo[k]; });
    renderSquares(-1);
  }

  /* ---------- play vs Muse ---------- */
  function recordMove(list, m, color, stateAfter) {
    var result = gameResult(stateAfter);
    list.push({
      p: m.piece, c: color, cap: m.captured, promo: m.promotion, castle: m.castle,
      check: !result && inCheck(stateAfter.board, stateAfter.turn),
      mate: !!result && result.type === "checkmate"
    });
  }
  function doPlayMove(m, byPlayer) {
    game.history.push(cloneState(game.state));
    var wasFirstCapture = !game.flags.firstCapture && !!m.captured;
    if (m.captured) game.flags.firstCapture = true;
    var color = game.state.turn;
    game.state = applyMove(game.state, m);
    recordMove(game.moveList, m, color, game.state);
    clearSelection();
    var result = gameResult(game.state);
    var givesCheck = !result && inCheck(game.state.board, game.state.turn);
    renderAll(false);
    playSound(moveSound(m, game.state));
    if (result) {
      var endKind = result.type === "checkmate" ?
        (result.winner === game.playerColor ? "win" : "lose") : "draw";
      setTimeout(function () { playSound(endKind); }, 210);
      finishPlayGame(result);
    } else if (givesCheck) {
      say(pick(byPlayer ? LINES.checkByYou : LINES.checkByMuse));
    } else if (m.castle) {
      if (Math.random() < 0.7) say(pick(byPlayer ? LINES.castleYou : LINES.castleMuse));
    } else if (m.promotion) {
      say(pick(byPlayer ? LINES.promoYou : LINES.promoMuse));
    } else if (m.captured) {
      if (wasFirstCapture) say(pick(byPlayer ? LINES.firstCaptureByYou : LINES.firstCaptureByMuse));
      else if (Math.random() < 0.45) say(pick(byPlayer ? LINES.captureByYou : LINES.captureByMuse));
    }
    saveGame();
    if (!result && game.state.turn !== game.playerColor && mode === "play") scheduleMuse();
    else renderStatus();
  }
  function finishPlayGame(result, resigned) {
    var resultKind, title, text, icon;
    if (resigned) {
      resultKind = "lose"; title = "You resigned"; icon = GLYPH.k;
      text = "Muse takes this one. Fresh board whenever you're ready.";
      say(pick(LINES.resign));
    } else if (result.type === "checkmate") {
      if (result.winner === game.playerColor) {
        resultKind = "win"; title = "You win!"; icon = GLYPH.q;
        text = "Checkmate — Muse's king has nowhere to go. Beautifully played.";
        say(pick(LINES.winYou));
      } else {
        resultKind = "lose"; title = "Checkmate — Muse wins"; icon = GLYPH.k;
        text = "Your king is trapped. Shake it off and run it back.";
        say(pick(LINES.winMuse));
      }
    } else if (result.type === "stalemate") {
      resultKind = "draw"; title = "Draw — stalemate"; icon = GLYPH.n;
      text = "No legal moves, but no check either — it's a draw.";
      say(pick(LINES.stalemate));
    } else {
      resultKind = "draw"; title = "It's a draw"; icon = GLYPH.n;
      text = "Neither side can force a win from here.";
      say(pick(LINES.draw));
    }
    game.gameOver = { result: resultKind, title: title, text: text, icon: icon };
    clearSelection();
    renderAll(false);
    saveGame();
    setTimeout(function () {
      if (mode !== "play") return;
      els.overIcon.textContent = icon;
      els.overTitle.textContent = title;
      els.overText.textContent = text;
      els.overOverlay.classList.add("show");
    }, 650);
  }
  function scheduleMuse() {
    thinking = true;
    renderStatus();
    renderPieces(false);
    clearTimeout(museTimer);
    museTimer = setTimeout(function () {
      var m = pickEngineMove(game.state, game.difficulty);
      thinking = false;
      if (m && !game.gameOver) doPlayMove(m, false);
      else renderAll(false);
    }, 550 + Math.random() * 450);
  }
  function newPlayGame(color) {
    clearTimeout(museTimer);
    thinking = false; pendingPromo = null; flipView = false;
    game = {
      state: startState(), history: [],
      playerColor: color || game.playerColor,
      difficulty: game.difficulty, gameOver: null, flags: {}, moveList: []
    };
    disarmResign();
    els.overOverlay.classList.remove("show");
    els.promoOverlay.classList.remove("show");
    resetBoardView();
    renderAll(true);
    say(pick(game.playerColor === "w" ? LINES.startWhite : LINES.startBlack));
    saveGame();
    if (game.state.turn !== game.playerColor) scheduleMuse();
  }
  function disarmResign() {
    resignArmed = false;
    clearTimeout(resignTimer);
    els.resignBtn.classList.remove("armed");
    els.resignLabel.textContent = "Resign";
  }

  /* ---------- puzzles ---------- */
  function currentPuzzle() {
    var row = PUZZLES[pz.currentId - 1];
    return { id: pz.currentId, fen: row[0], goal: row[1], motif: row[2], rating: row[3],
      line: pz.lineOverride || row[4].split(" ") };
  }
  function solvedCount() { return Object.keys(pz.solved).length; }
  function loadPuzzle(id, announce) {
    pz.currentId = id;
    pz.seen[id] = true;
    var p = currentPuzzle();
    pz.recentGoals.push(p.goal);
    if (pz.recentGoals.length > 5) pz.recentGoals.shift();
    pz.state = parseFEN(p.fen);
    pz.color = pz.state.turn;
    pz.ply = 0; pz.misses = 0; pz.hints = 0; pz.hintLevel = 0;
    pz.wrongOnMove = 0; pz.autoHint = false; pz.wrongAnimating = false;
    els.hintBtn.classList.remove("hint-pulse");
    pz.solvedNow = false; pz.solutionShown = false; pz.locked = false; pz.penalty = 0;
    pz.lineOverride = null;
    pz.startMaterial = materialOf(pz.state, pz.color);
    pendingPromo = null;
    els.overOverlay.classList.remove("show");
    els.promoOverlay.classList.remove("show");
    els.nextPuzzleBtn.hidden = true;
    setFeedback("", "");
    setCoach(coachQuestion(p));
    resetBoardView();
    renderAll(true);
    savePuzzles();
  }
  function fillToMove(el) {
    el.innerHTML = "";
    var kg = document.createElement("span");
    kg.className = "king-glyph " + pz.color;
    kg.textContent = GLYPH.k;
    el.appendChild(kg);
    /* The bubble label carries what the status line used to say under the
       board, so on mobile (where that line is dropped) nothing is lost. */
    var label;
    if (pz.solvedNow) label = "Puzzle solved";
    else if (pz.solutionShown) label = "Solution shown";
    else if (pz.wrongAnimating) label = "Not quite — try again";
    else if (pz.locked) label = "Opponent replies\u2026";
    else {
      label = (pz.color === "w" ? "White" : "Black") + " to move";
      if (pz.state && inCheck(pz.state.board, pz.color)) label += " \u00B7 Check!";
    }
    el.appendChild(document.createTextNode(" " + label));
  }
  function renderPuzzlePanel() {
    var p = currentPuzzle();
    els.coachRow.hidden = !pz.coachOn;
    els.puzzleGoalWrap.hidden = pz.coachOn;
    els.coachToggleBtn.textContent = pz.coachOn ? "On" : "Off";
    els.coachToggleBtn.classList.toggle("on", pz.coachOn);
    els.coachToggleBtn.setAttribute("aria-pressed", pz.coachOn ? "true" : "false");
    fillToMove(els.coachToMove);
    if (!pz.coachText) pz.coachText = coachQuestion(p);
    els.coachLine.textContent = pz.coachText;
    els.puzzleGoal.textContent = puzzleGoalLabel(p.goal);
    fillToMove(els.puzzleToMove);
    els.puzzleMeta.textContent = "Rated about " + p.rating +
      (pz.solved[p.id] ? " · solved before" : "");
    els.puzzleProgress.style.width = Math.round(solvedCount() / PUZZLES.length * 100) + "%";
    els.statRating.textContent = pz.rating;
    els.statStreak.textContent = pz.streak;
    els.statSolved.textContent = solvedCount() + "/" + PUZZLES.length;
    els.hintBtn.disabled = pz.solvedNow || pz.solutionShown || pz.locked;
    els.solutionBtn.disabled = pz.solvedNow || pz.solutionShown || pz.locked;
    els.skipBtn.disabled = pz.locked;
  }
  function setFeedback(kind, text) {
    els.puzzleFeedback.className = "feedback" + (kind ? " show " + kind : "");
    els.puzzleFeedback.textContent = text;
  }
  function expectedMove() {
    var p = currentPuzzle();
    return pz.ply < p.line.length ? p.line[pz.ply] : null;
  }
  function applyPuzzleMove(m) {
    pz.state = applyMove(pz.state, m);
    clearSelection();
    hintFrom = hintTo = -1;
    pz.autoHint = false;
    els.hintBtn.classList.remove("hint-pulse");
    renderAll(false);
  }
  /* Wrong puzzle move: the piece glides to the square, a red X marks it
     with a low thud, it pauses briefly, then glides home and stays
     selected with its move dots up, so retrying is one tap. The whole
     cycle is ~830ms and input is locked only for that long. Only the
     first wrong try on a puzzle costs rating; retries are free. After
     2 wrong tries on the same move the correct piece is highlighted
     for free; after 3 the Hint button pulses. */
  function puzzleWrongMove(m) {
    pz.misses++;
    pz.wrongOnMove++;
    var penalty = pz.misses === 1 ? Math.min(6, Math.max(0, pz.rating - 100)) : 0;
    if (penalty > 0) {
      pz.penalty += penalty;
      pz.rating -= penalty;
    }
    var feedback = penalty > 0 ?
      "Not quite — try again. (−" + penalty + " rating; more retries are free)" :
      "Not quite — try again, no more rating loss.";
    if (pz.wrongOnMove === 2) feedback += " The right piece is highlighted.";
    else if (pz.wrongOnMove >= 3 && pz.hintLevel < 2) feedback += " Hint can show you the square.";
    setFeedback("bad", feedback);
    var cp = currentPuzzle();
    if (pz.wrongOnMove <= 1) {
      setCoach(coachPick(COACH_WRONG_GENERAL, cp.id + pz.misses));
    } else if (pz.wrongOnMove === 2) {
      setCoach(coachNudge(cp) + " The right piece is highlighted.");
    } else if (pz.hintLevel >= 2) {
      setCoach("The outlined square is the one. Play the highlighted piece there.");
    } else {
      setCoach(coachNudge(cp) + " Tap Hint to see the square.");
    }
    savePuzzles();

    var puzzleId = pz.currentId;
    var piece = pz.state.board[m.from];
    var el = piece ? pieceEls[piece.id] : null;
    var reduced = window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var arriveMs = reduced ? 30 : 190;
    var pauseMs = reduced ? 320 : 380;
    var returnMs = reduced ? 30 : 260;

    pz.locked = true;
    pz.wrongAnimating = true;
    clearSelection();
    wrongSq = m.to;
    renderSquares(-1);
    renderPuzzlePanel();
    renderBars();
    renderStatus();

    var dest = displayPos(m.to), home = displayPos(m.from);
    els.wrongX.style.left = dest.c * 12.5 + "%";
    els.wrongX.style.top = dest.r * 12.5 + "%";
    if (el) {
      el.classList.remove("no-anim", "dragging");
      el.classList.add("wrong-anim");
      el.style.zIndex = 6;
      el.style.transition = "transform " + arriveMs + "ms cubic-bezier(.3,.8,.35,1)";
      // next frame so the transition picks up from wherever the piece is
      // (its home square for a tap, the drop point for a drag)
      requestAnimationFrame(function () {
        el.style.transform = "translate(" + dest.c * 100 + "%, " + dest.r * 100 + "%)";
      });
    }
    function stillHere() { return mode === "puzzle" && pz.currentId === puzzleId; }
    setTimeout(function () { // landed: mark it and thud
      if (!stillHere()) { els.wrongX.classList.remove("show"); return; }
      els.wrongX.classList.add("show");
      playSound("wrong");
    }, arriveMs);
    setTimeout(function () { // glide home
      els.wrongX.classList.remove("show");
      if (!stillHere() || !el) return;
      el.style.transition = "transform " + returnMs + "ms cubic-bezier(.3,.8,.35,1)";
      el.style.transform = "translate(" + home.c * 100 + "%, " + home.r * 100 + "%)";
    }, arriveMs + pauseMs);
    setTimeout(function () { // home: hand control back, piece still selected
      pz.locked = false;
      pz.wrongAnimating = false;
      wrongSq = -1;
      els.wrongX.classList.remove("show");
      if (el) {
        el.classList.remove("wrong-anim");
        el.style.transition = "";
      }
      if (!stillHere()) return;
      if (pz.wrongOnMove >= 2 && pz.hintLevel < 2) {
        var expected = expectedMove();
        if (expected) {
          var sq = uciToSquares(expected);
          hintFrom = sq.from;
          if (pz.hintLevel === 0) { hintTo = -1; pz.autoHint = true; }
          if (pz.wrongOnMove >= 3) els.hintBtn.classList.add("hint-pulse");
        }
      }
      select(m.from);
      renderAll(false);
    }, arriveMs + pauseMs + returnMs);
  }
  function puzzleSolved() {
    var p = currentPuzzle();
    pz.solvedNow = true;
    pz.locked = false;
    var firstTime = !pz.solved[p.id];
    pz.solved[p.id] = true;
    pz.streak++;
    var base = typeof p.goal === "number" && p.goal > 0 ? 10 + p.goal * 3 :
      p.goal === "queen" || p.goal === "save" ? 14 : 13;
    var diffBonus = Math.max(-6, Math.min(10, Math.round((p.rating - pz.rating) / 60)));
    var delta = Math.max(4, base + diffBonus - pz.hints * 4);
    if (!firstTime) delta = Math.min(delta, 4);
    pz.rating += delta;
    setTimeout(function () { playSound("solved"); }, 180);
    setFeedback("good", "Solved — " + p.motif + "! +" + delta + " rating.");
    setCoach(coachExplanation(p, false));
    els.nextPuzzleBtn.hidden = false;
    els.nextPuzzleBtn.textContent = solvedCount() >= PUZZLES.length ? "Keep Practising" : "Next Puzzle";
    savePuzzles();
    renderAll(false);
  }

  /* Find a forced-mate line for the puzzle colour from a position where
     it is their move, mating within movesLeft moves. Returns UCI list
     (attacker, defender, attacker, ...) or null. Used to accept a
     different move that still forces mate on schedule instead of
     marking it wrong for not matching the stored line. */
  function findMateLine(state, movesLeft) {
    if (movesLeft <= 0) return null;
    var opp = pz.color === "w" ? "b" : "w";
    var moves = legalMoves(state, pz.color).map(function (m) {
      var after = applyMove(state, m, true);
      var score = (inCheck(after.board, opp) ? 2 : 0) + (m.captured ? 1 : 0);
      return { m: m, after: after, score: score };
    }).sort(function (a, b) { return b.score - a.score; });
    for (var i = 0; i < moves.length; i++) {
      var m = moves[i].m, after = moves[i].after;
      var result = gameResult(after);
      if (result && result.type === "checkmate" && result.winner === pz.color) {
        return [moveUCI(m)];
      }
      if (movesLeft === 1) continue;
      var replies = legalMoves(after, opp);
      if (!replies.length) continue;
      var worst = null, ok = true;
      for (var j = 0; j < replies.length; j++) {
        var sub = findMateLine(applyMove(after, replies[j], true), movesLeft - 1);
        if (!sub) { ok = false; break; }
        var line = [moveUCI(replies[j])].concat(sub);
        if (!worst || line.length > worst.length) worst = line;
      }
      if (ok) return [moveUCI(m)].concat(worst);
    }
    return null;
  }
  function tryPuzzleMove(m) {
    var p = currentPuzzle();
    var expected = expectedMove();
    var isFinal = pz.ply === p.line.length - 1;
    var after = applyMove(pz.state, m);
    var result = gameResult(after);
    var matesNow = result && result.type === "checkmate" && result.winner === pz.color;
    // A different move that plainly achieves the goal counts too: taking
    // the queen, promoting, or (on the last move of a material/trap line)
    // capturing a piece — as long as the engine agrees it really wins
    // material once the reply comes, not just on paper.
    var claimsGoal = !(typeof p.goal === "number" && p.goal > 0) &&
      (m.captured === "q" || !!m.promotion ||
        ((p.goal === 0 || p.goal === "trap") && isFinal && m.captured && VALUE[m.captured] >= 300));
    var goalMet = matesNow;
    if (!goalMet && claimsGoal) {
      if (moveUCI(m) === expected) goalMet = true;
      else {
        var evalAfter = search(after, 2, -Infinity, Infinity, 1);
        var adv = pz.color === "w" ? evalAfter : -evalAfter;
        goalMet = adv - pz.startMaterial >= 200;
      }
    }
    if (moveUCI(m) !== expected && !goalMet &&
        typeof p.goal === "number" && p.goal > 0 && pz.ply >= 2) {
      // A different continuation that still mates on schedule counts:
      // rebuild the remaining line around the move actually played.
      var movesLeft = p.goal - pz.ply / 2;
      var opp = pz.color === "w" ? "b" : "w";
      var replies = legalMoves(after, opp);
      var worst = null, stillMates = replies.length > 0;
      for (var j = 0; j < replies.length && stillMates; j++) {
        var sub = findMateLine(applyMove(after, replies[j], true), movesLeft - 1);
        if (!sub) stillMates = false;
        else {
          var cand = [moveUCI(replies[j])].concat(sub);
          if (!worst || cand.length > worst.length) worst = cand;
        }
      }
      if (stillMates) {
        pz.lineOverride = p.line.slice(0, pz.ply).concat([moveUCI(m)], worst);
        p = currentPuzzle();
        isFinal = pz.ply === p.line.length - 1;
      }
    }
    if (moveUCI(m) !== expectedMove() && !goalMet) {
      puzzleWrongMove(m);
      return;
    }
    correctSq = m.to;
    pz.wrongOnMove = 0;
    playSound(moveSound(m, after));
    applyPuzzleMove(m);
    pz.ply++;
    setTimeout(function () { correctSq = -1; if (mode === "puzzle") renderSquares(-1); }, 800);
    if (isFinal || goalMet) {
      puzzleSolved();
      return;
    }
    setFeedback("good", "Correct — keep going.");
    setTimeout(function () { playSound("correct"); }, 150);
    setCoach(coachPick(COACH_CORRECT, p.id + pz.ply));
    pz.locked = true;
    renderAll(false);
    var replyUci = p.line[pz.ply];
    setTimeout(function () {
      if (mode !== "puzzle") { pz.locked = false; return; }
      var reply = legalMoves(pz.state, pz.state.turn).filter(function (x) {
        return moveUCI(x) === replyUci;
      })[0];
      pz.locked = false;
      if (reply) {
        var afterReply = applyMove(pz.state, reply);
        playSound(moveSound(reply, afterReply));
        applyPuzzleMove(reply);
        pz.ply++;
        var now = currentPuzzle();
        var movesLeft = Math.ceil((now.line.length - pz.ply) / 2);
        if (movesLeft <= 1) {
          setCoach(now.goal === "queen" ? "Now collect the queen." :
            now.goal === "trap" ? "Now close the trap." :
            now.goal === "promo" ? "Now promote that pawn." :
            now.goal === 0 ? "Now collect the piece." :
            "One move left — which piece delivers mate?");
        } else {
          setCoach("Keep pushing. " + movesLeft + " of your moves left.");
        }
      }
      renderAll(false);
    }, 600);
  }
  function nextPuzzle() {
    if (Object.keys(pz.seen).length >= PUZZLES.length) {
      // Whole set seen: reshuffle for a fresh cycle.
      pz.seen = {};
      pz.seen[pz.currentId] = true;
    }
    loadPuzzle(pickPuzzleId(PUZZLES, pz.solved, pz.seen, pz.currentId, pz.rating, null, pz.recentGoals), true);
  }

  /* ---------- learn mode ----------
     Coach-led lessons on the same board. The list shows progress ticks;
     a lesson is a sequence of steps, each a position with a coach line
     and sometimes a task move to the starred square. Only the task
     piece can be picked up, wrong tries glide back like puzzle
     retries with a specific correction, and after two misses Muse
     offers to show the move. Progress persists in localStorage. */
  function currentLesson() { return LESSONS[learn.lessonIdx]; }
  function currentStep() { return currentLesson().steps[learn.stepIdx]; }
  function learnTaskSquares() {
    var step = currentStep();
    if (!step || !step.task) return null;
    return uciToSquares(step.task.move);
  }
  function saveLearn() {
    try {
      localStorage.setItem(LEARN_KEY, JSON.stringify({
        done: learn.done, progress: learn.progress
      }));
    } catch (e) {}
  }
  function loadLearn() {
    try {
      var raw = localStorage.getItem(LEARN_KEY);
      if (!raw) return;
      var d = JSON.parse(raw);
      if (!d) return;
      if (d.done && typeof d.done === "object") learn.done = d.done;
      if (d.progress && typeof d.progress === "object") learn.progress = d.progress;
    } catch (e) {}
  }
  function renderLearnPanel() {
    var listView = learn.view === "list";
    els.learnListView.hidden = !listView;
    els.learnLessonView.hidden = learn.view !== "lesson";
    els.learnDoneView.hidden = learn.view !== "done";
    document.querySelector("main").classList.toggle("learn-list", listView);
    if (listView) {
      var doneCount = LESSONS.filter(function (l) { return learn.done[l.id]; }).length;
      els.learnCount.textContent = doneCount + " of " + LESSONS.length + " done";
      els.learnProgress.style.width =
        Math.round(doneCount / LESSONS.length * 100) + "%";
      els.lessonList.innerHTML = "";
      LESSONS.forEach(function (lesson, idx) {
        var row = document.createElement("button");
        row.type = "button";
        row.className = "lesson-row" + (learn.done[lesson.id] ? " done" : "");
        row.dataset.lesson = idx;
        var icon = document.createElement("span");
        icon.className = "lesson-icon";
        icon.setAttribute("aria-hidden", "true");
        setPieceContent(icon, lesson.icon);
        row.appendChild(icon);
        var main = document.createElement("span");
        main.className = "lesson-main";
        var title = document.createElement("span");
        title.className = "lesson-title";
        title.textContent = (idx + 1) + ". " + lesson.title;
        var sub = document.createElement("span");
        sub.className = "lesson-sub";
        sub.textContent = lesson.sub;
        main.appendChild(title);
        main.appendChild(sub);
        row.appendChild(main);
        var state = document.createElement("span");
        state.className = "lesson-state";
        var prog = learn.progress[lesson.id] || 0;
        if (learn.done[lesson.id]) {
          var tick = document.createElement("span");
          tick.className = "tick";
          tick.textContent = "\u2713";
          state.appendChild(tick);
          state.appendChild(document.createTextNode("Done"));
          row.setAttribute("aria-label", lesson.title + ", completed. Tap to do it again.");
        } else if (prog > 0 && prog < lesson.steps.length) {
          state.textContent = "Continue \u00B7 Step " + (prog + 1);
          row.setAttribute("aria-label", lesson.title + ", continue at step " + (prog + 1));
        } else {
          state.textContent = "Start \u2192";
          row.setAttribute("aria-label", "Start lesson: " + lesson.title);
        }
        row.appendChild(state);
        els.lessonList.appendChild(row);
      });
      return;
    }
    var lesson = currentLesson();
    if (learn.view === "done") {
      els.learnDoneTitle.textContent = lesson.title + " — complete";
      els.learnDoneText.textContent = lesson.done;
      var hasNext = learn.lessonIdx < LESSONS.length - 1;
      els.learnNextLessonBtn.hidden = !hasNext;
      if (hasNext) {
        els.learnNextLessonBtn.textContent =
          "Next: " + LESSONS[learn.lessonIdx + 1].title;
      }
      return;
    }
    var step = currentStep();
    els.learnLessonTitle.textContent = lesson.title;
    els.learnStepLabel.textContent =
      "Step " + (learn.stepIdx + 1) + " of " + lesson.steps.length;
    els.learnStepDots.innerHTML = "";
    lesson.steps.forEach(function (_, i) {
      var dot = document.createElement("i");
      dot.className = i < learn.stepIdx || (i === learn.stepIdx && learn.solvedStep) ?
        "done" : i === learn.stepIdx ? "now" : "";
      els.learnStepDots.appendChild(dot);
    });
    els.learnCoachLabel.textContent = lesson.title + " \u00B7 Step " +
      (learn.stepIdx + 1) + " of " + lesson.steps.length +
      (learn.solvedStep ? " \u00B7 Well done" : "");
    els.learnCoachLine.textContent = learn.coachText;
    els.learnPrevBtn.disabled = learn.stepIdx === 0 || learn.locked;
    var isTask = !!step.task;
    els.learnNextBtn.disabled = learn.locked || (isTask && !learn.solvedStep);
    els.learnNextBtn.textContent = learn.stepIdx === lesson.steps.length - 1 ?
      "Finish lesson" : "Next";
    els.learnShowBtn.hidden = !(isTask && !learn.solvedStep && learn.misses >= 2);
    els.learnShowBtn.disabled = learn.locked;
  }
  function loadLearnStep(idx) {
    var lesson = currentLesson();
    learn.stepIdx = Math.max(0, Math.min(idx, lesson.steps.length - 1));
    var step = currentStep();
    learn.state = parseFEN(step.fen);
    learn.solvedStep = false;
    learn.misses = 0;
    learn.locked = false;
    learn.coachText = step.text;
    pendingPromo = null;
    els.promoOverlay.classList.remove("show");
    els.overOverlay.classList.remove("show");
    if (!learn.done[lesson.id]) {
      learn.progress[lesson.id] = learn.stepIdx;
      saveLearn();
    }
    resetBoardView();
    renderAll(true);
  }
  function openLesson(idx, restart) {
    learn.lessonIdx = idx;
    learn.view = "lesson";
    var lesson = currentLesson();
    var prog = restart ? 0 : (learn.progress[lesson.id] || 0);
    if (prog >= lesson.steps.length) prog = 0;
    playSound("select");
    loadLearnStep(prog);
  }
  function enterLearnList() {
    learn.view = "list";
    learn.locked = false;
    pendingPromo = null;
    els.promoOverlay.classList.remove("show");
    clearSelection();
    renderAll(false);
  }
  function completeLesson() {
    var lesson = currentLesson();
    learn.done[lesson.id] = true;
    learn.progress[lesson.id] = lesson.steps.length;
    learn.view = "done";
    saveLearn();
    playSound("solved");
    clearSelection();
    renderAll(false);
  }
  function learnNextStep() {
    if (learn.stepIdx >= currentLesson().steps.length - 1) completeLesson();
    else loadLearnStep(learn.stepIdx + 1);
  }
  function applyLearnCorrect(m, shown) {
    var step = currentStep();
    learn.state = applyMove(learn.state, m);
    learn.solvedStep = true;
    learn.locked = false;
    clearSelection();
    correctSq = m.to;
    playSound(moveSound(m, learn.state));
    setTimeout(function () { playSound("correct"); }, 170);
    setTimeout(function () {
      correctSq = -1;
      if (mode === "learn") renderSquares(-1);
    }, 900);
    learn.coachText = (shown ? "Watch — " : "") + step.task.praise;
    var lesson = currentLesson();
    if (!learn.done[lesson.id]) {
      learn.progress[lesson.id] = learn.stepIdx + 1;
      saveLearn();
    }
    renderAll(false);
  }
  function learnCorrection() {
    var step = currentStep();
    learn.misses++;
    learn.coachText = step.task.wrong +
      (learn.misses >= 2 ? " Still stuck? Tap \u201CShow me the move\u201D." : "");
    playSound("wrong");
    renderLearnPanel();
    renderStatus();
  }
  /* A legal but wrong task move: glide there, red X, glide home and
     stay selected — the same kind retry as puzzles. */
  function learnWrongMove(m) {
    var lessonIdx = learn.lessonIdx, stepIdx = learn.stepIdx;
    learn.misses++;
    var step = currentStep();
    learn.coachText = step.task.wrong +
      (learn.misses >= 2 ? " Still stuck? Tap \u201CShow me the move\u201D." : "");
    var piece = learn.state.board[m.from];
    var el = piece ? pieceEls[piece.id] : null;
    var reduced = window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var arriveMs = reduced ? 30 : 190;
    var pauseMs = reduced ? 320 : 380;
    var returnMs = reduced ? 30 : 260;
    learn.locked = true;
    clearSelection();
    wrongSq = m.to;
    renderSquares(-1);
    renderLearnPanel();
    renderStatus();
    var dest = displayPos(m.to), home = displayPos(m.from);
    els.wrongX.style.left = dest.c * 12.5 + "%";
    els.wrongX.style.top = dest.r * 12.5 + "%";
    if (el) {
      el.classList.remove("no-anim", "dragging");
      el.classList.add("wrong-anim");
      el.style.zIndex = 6;
      el.style.transition = "transform " + arriveMs + "ms cubic-bezier(.3,.8,.35,1)";
      requestAnimationFrame(function () {
        el.style.transform = "translate(" + dest.c * 100 + "%, " + dest.r * 100 + "%)";
      });
    }
    function stillHere() {
      return mode === "learn" && learn.view === "lesson" &&
        learn.lessonIdx === lessonIdx && learn.stepIdx === stepIdx;
    }
    setTimeout(function () {
      if (!stillHere()) { els.wrongX.classList.remove("show"); return; }
      els.wrongX.classList.add("show");
      playSound("wrong");
    }, arriveMs);
    setTimeout(function () {
      els.wrongX.classList.remove("show");
      if (!stillHere() || !el) return;
      el.style.transition = "transform " + returnMs + "ms cubic-bezier(.3,.8,.35,1)";
      el.style.transform = "translate(" + home.c * 100 + "%, " + home.r * 100 + "%)";
    }, arriveMs + pauseMs);
    setTimeout(function () {
      learn.locked = false;
      wrongSq = -1;
      els.wrongX.classList.remove("show");
      if (el) {
        el.classList.remove("wrong-anim");
        el.style.transition = "";
      }
      if (!stillHere()) return;
      select(m.from);
      renderAll(false);
    }, arriveMs + pauseMs + returnMs);
  }
  function tryLearnMove(m) {
    var step = currentStep();
    if (!step.task || learn.solvedStep) return;
    if (moveUCI(m) === step.task.move) {
      applyLearnCorrect(m, false);
    } else if (m.promotion) {
      // Right square, wrong piece choice: no glide, just the correction,
      // and the pawn stays selected so they can choose again.
      learnCorrection();
      renderSquares(-1);
    } else {
      learnWrongMove(m);
    }
  }
  function showLearnMove() {
    var step = currentStep();
    if (!step.task || learn.solvedStep || learn.locked) return;
    var m = legalMoves(learn.state, "w").filter(function (x) {
      return moveUCI(x) === step.task.move;
    })[0];
    if (m) applyLearnCorrect(m, true);
  }

  /* ---------- friend pass-and-play ---------- */
  function doFriendMove(m) {
    friend.history.push(cloneState(friend.state));
    var color = friend.state.turn;
    friend.state = applyMove(friend.state, m);
    recordMove(friend.moveList, m, color, friend.state);
    clearSelection();
    var result = gameResult(friend.state);
    playSound(moveSound(m, friend.state));
    if (result) {
      var title, text;
      if (result.type === "checkmate") {
        title = "Checkmate — " + (result.winner === "w" ? "White" : "Black") + " wins";
        text = "Good game, both of you. Run it back?";
      } else if (result.type === "stalemate") {
        title = "Draw — stalemate";
        text = "No legal moves, but no check either.";
      } else {
        title = "It's a draw";
        text = "Neither side can force a win from here.";
      }
      setTimeout(function () {
        playSound(result.type === "checkmate" ? "win" : "draw");
      }, 210);
      friend.gameOver = { title: title, text: text, icon: GLYPH.k };
      renderAll(false);
      saveFriend();
      setTimeout(function () {
        if (mode !== "friend") return;
        els.overIcon.textContent = GLYPH.k;
        els.overTitle.textContent = title;
        els.overText.textContent = text;
        els.overOverlay.classList.add("show");
      }, 650);
      return;
    }
    if (friend.autoFlip) buildSquares();
    renderAll(false);
    saveFriend();
  }
  function newFriendGame() {
    pendingPromo = null;
    friend = {
      state: startState(), history: [], gameOver: null, moveList: [],
      autoFlip: friend ? friend.autoFlip : true, orient: "w"
    };
    els.overOverlay.classList.remove("show");
    els.promoOverlay.classList.remove("show");
    resetBoardView();
    renderAll(true);
    saveFriend();
  }

  /* ---------- move entry (tap + drag) ---------- */
  function askPromotion(moves, color, onPick) {
    pendingPromo = moves;
    els.promoRow.innerHTML = "";
    ["q", "r", "b", "n"].forEach(function (t) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "promo-btn pt-" + t + " " + color;
      setPieceContent(b, t);
      b.setAttribute("aria-label", "Become a " + PIECE_NAME[t]);
      b.addEventListener("click", function () {
        var m = pendingPromo.filter(function (x) { return x.promotion === t; })[0];
        pendingPromo = null;
        els.promoOverlay.classList.remove("show");
        if (m) onPick(m);
        else renderAll(false);
      });
      els.promoRow.appendChild(b);
    });
    els.promoOverlay.classList.add("show");
  }
  function submitMove(m) {
    if (mode === "play") doPlayMove(m, true);
    else if (mode === "puzzle") tryPuzzleMove(m);
    else if (mode === "learn") tryLearnMove(m);
    else doFriendMove(m);
  }
  function tryUserMove(from, to) {
    var state = activeState();
    var moves = legalMoves(state, state.turn).filter(function (m) {
      return m.from === from && m.to === to;
    });
    if (!moves.length) return false;
    if (moves[0].promotion) {
      askPromotion(moves, state.turn, submitMove);
      renderSquares(-1);
      return true;
    }
    submitMove(moves[0]);
    return true;
  }
  function squareAt(clientX, clientY) {
    var rect = els.board.getBoundingClientRect();
    var dc = Math.floor((clientX - rect.left) / rect.width * 8);
    var dr = Math.floor((clientY - rect.top) / rect.height * 8);
    if (dc < 0 || dc > 7 || dr < 0 || dr > 7) return -1;
    var r = orientation() === "b" ? 7 - dr : dr;
    var c = orientation() === "b" ? 7 - dc : dc;
    return r * 8 + c;
  }
  var press = null;
  els.board.addEventListener("pointerdown", function (e) {
    if (!canMove()) return;
    e.preventDefault();
    var sq = squareAt(e.clientX, e.clientY);
    if (sq < 0) return;
    var state = activeState();
    var piece = state.board[sq];
    press = { sq: sq, x: e.clientX, y: e.clientY, dragging: false, pieceEl: null,
              wasSelected: sq === selected, pendingDest: -1, from: selected };
    if (mode === "learn") {
      var tsq = learnTaskSquares();
      if (piece && piece.c === "w" && tsq && sq !== tsq.from) {
        // Only the highlighted piece moves in a lesson task.
        learn.coachText = "Start with the highlighted " +
          PIECE_NAME[state.board[tsq.from].t] + " — tap it, then aim for the star.";
        playSound("select");
        renderLearnPanel();
        press = null;
        return;
      }
      if (selected >= 0 && !(piece && piece.c === "w") &&
          !selectedMoves.some(function (m) { return m.to === sq; })) {
        // Tapped somewhere the piece cannot go: specific correction,
        // selection and move dots stay up for the retry.
        learnCorrection();
        wrongSq = sq;
        renderSquares(-1);
        setTimeout(function () {
          if (wrongSq === sq) { wrongSq = -1; if (mode === "learn") renderSquares(-1); }
        }, 650);
        press = null;
        return;
      }
    }
    if (piece && piece.c === userColor()) {
      if (sq !== selected) { select(sq); playSound("select"); }
      press.from = sq;
    } else if (selected >= 0 && selectedMoves.some(function (m) { return m.to === sq; })) {
      press.pendingDest = sq;
    } else {
      clearSelection(); renderSquares(-1);
      press = null;
    }
    try { els.board.setPointerCapture(e.pointerId); } catch (err) {}
  });
  els.board.addEventListener("pointermove", function (e) {
    if (!press || !canMove()) return;
    var dx = e.clientX - press.x, dy = e.clientY - press.y;
    var state = activeState();
    var piece = state.board[press.from];
    if (!piece || piece.c !== userColor()) return;
    if (!press.dragging && Math.hypot(dx, dy) > 9) {
      press.dragging = true;
      press.pieceEl = pieceEls[piece.id];
      if (press.pieceEl) press.pieceEl.classList.add("dragging");
    }
    if (press.dragging && press.pieceEl) {
      var rect = els.board.getBoundingClientRect();
      var size = rect.width / 8;
      press.pieceEl.style.transform =
        "translate(" + (e.clientX - rect.left - size / 2) + "px, " +
                        (e.clientY - rect.top - size / 2) + "px) scale(1.12)";
      renderSquares(squareAt(e.clientX, e.clientY));
    }
  });
  function endPress(e, cancelled) {
    if (!press) return;
    var p = press; press = null;
    if (p.pieceEl) p.pieceEl.classList.remove("dragging");
    if (!canMove() || cancelled) { renderAll(false); return; }
    if (p.dragging) {
      var drop = squareAt(e.clientX, e.clientY);
      if (drop >= 0 && drop !== p.from && tryUserMove(p.from, drop)) return;
      if (mode === "learn" && drop >= 0 && drop !== p.from) learnCorrection();
      renderAll(false);
      return;
    }
    if (p.pendingDest >= 0) { tryUserMove(p.from, p.pendingDest); return; }
    if (p.wasSelected && p.sq === selected) { clearSelection(); renderSquares(-1); }
  }
  els.board.addEventListener("pointerup", function (e) { endPress(e, false); });
  els.board.addEventListener("pointercancel", function (e) { endPress(e, true); });
  els.board.addEventListener("contextmenu", function (e) { e.preventDefault(); });

  /* ---------- controls ---------- */
  function setMode(next) {
    if (mode === next) return;
    mode = next;
    pendingPromo = null;
    els.overOverlay.classList.remove("show");
    els.promoOverlay.classList.remove("show");
    resetBoardView();
    renderAll(true);
    if (mode === "play") {
      if (game.gameOver) say("That game is finished — fancy another?");
      else if (!thinking && game.state.turn !== game.playerColor) scheduleMuse();
    } else if (mode === "puzzle") {
      if (!pz.coachText) setCoach(coachQuestion(currentPuzzle()));
      renderPuzzlePanel();
    } else if (mode === "learn") {
      learn.locked = false;
      renderLearnPanel();
    }
  }
  els.modeSeg.addEventListener("click", function (e) {
    var b = e.target.closest("button[data-mode]");
    if (b) setMode(b.dataset.mode);
  });
  document.addEventListener("pointerdown", function () { ensureAudio(); });
  els.soundBtn.addEventListener("click", function () {
    soundOn = !soundOn;
    renderChrome();
    if (soundOn) playSound("select");
    saveGame();
  });
  els.diffSeg.addEventListener("click", function (e) {
    var b = e.target.closest("button[data-diff]");
    if (!b) return;
    game.difficulty = b.dataset.diff;
    renderAll(false);
    saveGame();
  });
  els.undoBtn.addEventListener("click", function () {
    if (thinking || !game.history.length) return;
    clearTimeout(museTimer);
    var target = null;
    while (game.history.length) {
      var snap = game.history.pop();
      if (snap.turn === game.playerColor) { target = snap; break; }
    }
    if (!target) return;
    game.state = target;
    game.moveList = game.moveList.slice(0, target.moveCount);
    game.gameOver = null;
    pendingPromo = null;
    els.overOverlay.classList.remove("show");
    els.promoOverlay.classList.remove("show");
    clearSelection();
    disarmResign();
    renderAll(false);
    say(pick(LINES.undo));
    saveGame();
  });
  els.resignBtn.addEventListener("click", function () {
    if (game.gameOver || thinking) return;
    if (!resignArmed) {
      resignArmed = true;
      els.resignBtn.classList.add("armed");
      els.resignLabel.textContent = "Sure?";
      resignTimer = setTimeout(disarmResign, 3000);
      return;
    }
    disarmResign();
    playSound("lose");
    finishPlayGame(null, true);
  });
  els.newBtn.addEventListener("click", function () { newPlayGame(game.playerColor); });
  els.playAsBtn.addEventListener("click", function () { newPlayGame(opp(game.playerColor)); });
  els.flipBtn.addEventListener("click", function () {
    flipView = !flipView;
    buildSquares();
    renderAll(true);
  });
  els.playAgainBtn.addEventListener("click", function () {
    els.overOverlay.classList.remove("show");
    if (mode === "friend") newFriendGame();
    else newPlayGame(game.playerColor);
  });
  els.reviewBtn.addEventListener("click", function () {
    els.overOverlay.classList.remove("show");
  });

  els.hintBtn.addEventListener("click", function () {
    if (pz.solvedNow || pz.solutionShown || pz.locked) return;
    var expected = expectedMove();
    if (!expected) return;
    var sq = uciToSquares(expected);
    els.hintBtn.classList.remove("hint-pulse");
    if (pz.autoHint && pz.hintLevel === 0) {
      // the piece was already highlighted for free after wrong tries,
      // so this tap shows where it goes (one hint charge, not two)
      pz.autoHint = false;
      pz.hintLevel = 2;
      pz.hints++;
      hintFrom = sq.from; hintTo = sq.to;
      setFeedback("info", "Hint: move it to the outlined square.");
      setCoach("Move the highlighted piece to the outlined square. Then look at what it threatens.");
    } else if (pz.hintLevel === 0) {
      pz.hintLevel = 1;
      pz.hints++;
      hintFrom = sq.from; hintTo = -1;
      setFeedback("info", "Hint: move the highlighted piece.");
      setCoach("Start with the highlighted piece. What does it attack, and what does moving it uncover?");
    } else {
      if (pz.hintLevel === 1) { pz.hintLevel = 2; pz.hints++; }
      hintFrom = sq.from; hintTo = sq.to;
      setFeedback("info", "Hint: move it to the outlined square.");
      setCoach("Move the highlighted piece to the outlined square. Then look at what it threatens.");
    }
    playSound("select");
    renderSquares(-1);
    renderPuzzlePanel();
  });
  els.solutionBtn.addEventListener("click", function () {
    if (pz.solvedNow || pz.solutionShown || pz.locked) return;
    var p = currentPuzzle();
    pz.solutionShown = true;
    pz.streak = 0;
    els.hintBtn.classList.remove("hint-pulse");
    pz.locked = true;
    clearSelection();
    hintFrom = hintTo = -1;
    setFeedback("info", "Solution — " + p.motif + ". Watch the line play out.");
    setCoach(coachExplanation(p, true));
    els.nextPuzzleBtn.hidden = false;
    savePuzzles();
    pz.state = parseFEN(p.fen);
    pz.ply = 0;
    resetBoardView();
    renderAll(true);
    var step = 0;
    function playStep() {
      if (mode !== "puzzle" || step >= p.line.length) {
        pz.locked = false;
        if (mode === "puzzle") renderAll(false);
        return;
      }
      var m = legalMoves(pz.state, pz.state.turn).filter(function (x) {
        return moveUCI(x) === p.line[step];
      })[0];
      if (!m) { pz.locked = false; return; }
      var after = applyMove(pz.state, m);
      playSound(moveSound(m, after));
      pz.state = after;
      step++;
      pz.ply = step;
      renderAll(false);
      setTimeout(playStep, 750);
    }
    setTimeout(playStep, 450);
  });
  els.skipBtn.addEventListener("click", function () {
    if (pz.locked) return;
    if (!pz.solvedNow && !pz.solutionShown) {
      pz.rating = Math.max(100, pz.rating - 8);
      pz.streak = 0;
      savePuzzles();
    }
    nextPuzzle();
  });
  els.nextPuzzleBtn.addEventListener("click", function () { nextPuzzle(); });
  els.coachToggleBtn.addEventListener("click", function () {
    pz.coachOn = !pz.coachOn;
    if (pz.coachOn && !pz.coachText) setCoach(coachQuestion(currentPuzzle()));
    playSound("select");
    savePuzzles();
    renderPuzzlePanel();
  });

  els.lessonList.addEventListener("click", function (e) {
    var row = e.target.closest("button[data-lesson]");
    if (row) openLesson(+row.dataset.lesson, false);
  });
  els.learnBackToListBtn.addEventListener("click", function () {
    playSound("select");
    enterLearnList();
  });
  els.learnRestartBtn.addEventListener("click", function () {
    playSound("select");
    loadLearnStep(0);
  });
  els.learnPrevBtn.addEventListener("click", function () {
    if (learn.stepIdx > 0 && !learn.locked) loadLearnStep(learn.stepIdx - 1);
  });
  els.learnNextBtn.addEventListener("click", function () {
    if (!learn.locked) learnNextStep();
  });
  els.learnShowBtn.addEventListener("click", function () { showLearnMove(); });
  els.learnNextLessonBtn.addEventListener("click", function () {
    if (learn.lessonIdx < LESSONS.length - 1) {
      openLesson(learn.lessonIdx + 1, false);
    }
  });
  els.learnDoneListBtn.addEventListener("click", function () {
    playSound("select");
    enterLearnList();
  });

  els.friendNewBtn.addEventListener("click", function () { newFriendGame(); });
  els.friendUndoBtn.addEventListener("click", function () {
    if (!friend.history.length) return;
    friend.state = friend.history.pop();
    friend.moveList = friend.moveList.slice(0, friend.state.moveCount);
    friend.gameOver = null;
    pendingPromo = null;
    els.overOverlay.classList.remove("show");
    els.promoOverlay.classList.remove("show");
    clearSelection();
    buildSquares();
    renderAll(false);
    saveFriend();
  });
  els.friendFlipBtn.addEventListener("click", function () {
    friend.autoFlip = !friend.autoFlip;
    if (!friend.autoFlip) friend.orient = friend.state.turn;
    buildSquares();
    renderAll(true);
    saveFriend();
  });

  /* The board scales with the viewport (height-aware sizing); re-fit the
     captured-piece rows when the window changes size so they never overflow
     their player bar. */
  window.addEventListener("resize", function () {
    syncCoachPlacement();
    renderBars();
  });

  /* ---------- boot ---------- */
  var resumedGame = loadGame();
  if (!resumedGame) {
    game = {
      state: startState(), history: [], playerColor: "w",
      difficulty: "medium", gameOver: null, flags: {}, moveList: []
    };
  }
  loadPuzzles();
  if (!pz.currentId) {
    pz.currentId = pickPuzzleId(PUZZLES, pz.solved, pz.seen, 0, pz.rating);
    pz.seen[pz.currentId] = true;
  }
  if (!loadFriend()) {
    friend = { state: startState(), history: [], gameOver: null, moveList: [], autoFlip: true, orient: "w" };
  }
  loadLearn();
  learn.state = startState();
  var lessonErrors = validateLessons();
  if (lessonErrors.length && window.console) {
    console.error("Lesson validation:", lessonErrors);
  }
  var bootPuzzle = currentPuzzle();
  pz.state = parseFEN(bootPuzzle.fen);
  pz.color = pz.state.turn;
  pz.startMaterial = materialOf(pz.state, pz.color);
  pz.coachText = coachQuestion(bootPuzzle);
  buildSquares();
  renderAll(true);
  if (game.gameOver) {
    els.speech.textContent = "That game is finished — fancy another?";
  } else if (resumedGame && game.state.moveCount > 0) {
    els.speech.textContent = pick(game.state.turn === game.playerColor ? LINES.resumed : LINES.resumedMuse);
    if (game.state.turn !== game.playerColor) scheduleMuse();
  } else {
    els.speech.textContent = pick(game.playerColor === "w" ? LINES.startWhite : LINES.startBlack);
    if (game.state.turn !== game.playerColor) scheduleMuse();
  }
  saveGame();
})();
