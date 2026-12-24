import type { GameId } from '../types/game';

export interface GameRuleSheet {
  gameId: GameId;
  title: string;
  tagline: string;
  players: string;
  scoring: string;
  steps: string[];
  hostTip: string;
}

export const GAME_RULES: Record<GameId, GameRuleSheet> = {
  lobby: {
    gameId: 'lobby',
    title: 'Christmas Eve Game Night Studio',
    tagline: 'One big TV, phone buzzers, and 15 family-favorite games!',
    players: '2–8 Teams or Solo Players (All Ages)',
    scoring: 'In-game points decide each game/pack winner; winners earn Host-set Night Points (or toggle 🎉 Fun Only anytime)!',
    steps: [
      'Scan the TV QR code on any phone to join as a live wireless buzzer.',
      'The Host picks any game, sets "How many Games" (default 1) and "Night Pts Worth" (default 1), and switches games anytime!',
      'In-game points only decide who wins the current game or pack—winning players/teams automatically earn the configured Night Points (or flip on 🎉 Fun Only to play with no Night Points).',
      'Check the Grand Leaderboard between rounds to see Night Points and crown the Christmas Champion!',
    ],
    hostTip: 'Use 🎉 Fun Only for warm-up rounds, or turn on Single-Screen Mirror Mode when sharing one screen!',
  },

  scoreboard: {
    gameId: 'scoreboard',
    title: 'Full Night Scoreboard',
    tagline: 'Track Current Game scores, Entire Night Totals, and Game-by-Game results!',
    players: 'All Teams & Players',
    scoring: 'In-game points decide the winner of each game or pack; winners automatically earn the Host-set Night Points.',
    steps: [
      'Click "Save Game & Start Next" (or Finish Game in a Pack) to record the winner and award the configured Night Points.',
      'Your Current Game resets to 0 for the next game while your Night Points keep climbing!',
      'Switch to Full Scoreboard anytime between games to show everyone the standings.',
      'Crown the Christmas Eve Champion with a Victory Fanfare & Confetti blast!',
    ],
    hostTip: 'Use "TV Strip: Both / Game / Night" in Teams & Scores to pick what shows in the bottom TV strip during games.',
  },

  'mystery-scene': {
    gameId: 'mystery-scene',
    title: 'Mystery Scene Reveal',
    tagline: 'Uncover the hidden holiday artwork tile by tile — 1 guess per team!',
    players: 'Individual or 2-Team Mode (Team One vs. Team Two, 1–6 players/team)',
    scoring: '3-Scene Match (+5 Night Pts to winner/team) or Quick Single Scene (+2 Night Pts) — skipped in Fun Only mode!',
    steps: [
      'A festive mystery scene starts hidden behind 16 numbered gift tiles—Host flips tiles one by one!',
      'ONE GUESS PER TEAM/PLAYER: Buzz in or shout out when you know the scene—miss and you’re LOCKED OUT for that scene!',
      '3-SCENE MATCH (+5 PTS): Play a 3-scene set (first to 2 wins or most wins after 3) to automatically earn +5 Game Night pts each!',
      'QUICK SINGLE SCENE (+2 PTS): Or play standalone scenes for +2 Night Total pts per solve (all awards skipped when Fun Only is ON).',
    ],
    hostTip: 'Switch between Individual or 2-Team Mode (with 1-click Import Teams) and 3-Scene Match vs. Quick Single Scene anytime!',
  },

  'family-feud': {
    gameId: 'family-feud',
    title: 'Family Feud',
    tagline: 'Survey says… Team One vs. Team Two in the race to 300 points!',
    players: 'Team One vs. Team Two (Assign Rosters in Host Console)',
    scoring: 'Single (1×), Double (2×), Triple (3×) rounds — first to 300 pts wins the Host-set Night Points per player (default 1, unless Fun Only is ON)!',
    steps: [
      'FACE-OFF: 2 players step up to buzz in—#1 answer wins instantly (or higher rank wins), then choose PLAY or PASS!',
      'MAIN PLAY & STEAL: Controlling team rotates down the line; 3 Strikes (XXX) give the other team ONE answer to STEAL the whole bank!',
      'RACE TO 300: Play 1×, 1×, 2×, 3× rounds (plus a 3× #1-answer-only Sudden Death tie-breaker if needed)—winners automatically earn the Host-set Night Points each!',
      'FAST MONEY: 2 teammates tackle 5 questions (20s + 25s, duplicate "Uh-oh!" buzzer)—score 200+ combined pts for bonus glory!',
    ],
    hostTip: 'Assign Team One & Team Two rosters and set "Night Pts" in the header so Face-Off buzzers lock to the 2 active players and Night Points auto-award to winners!',
  },

  jeopardy: {
    gameId: 'jeopardy',
    title: 'Holiday Jeopardy!',
    tagline: 'Play Single Players (1–5) or Team One vs. Team Two — buzz in, rebound, and win Night Points!',
    players: 'Single Players (1–5) or Two Team Mode (1–6 Players per Team, Alternating Turns)',
    scoring: '+/- $100–$500 per clue, Daily Double & Final Jeopardy wagers — winner(s) earn the Host-set Night Points each (default 1)!',
    steps: [
      'MODES & BUZZERS: Choose Single Players (1–5 individual podiums) or Two Team Mode (players alternate down each roster with Strict Podium or Open Team Buzzers).',
      'SCORING & REBOUNDS: Correct adds $ and wins Board Control; wrong deducts $ and opens a live Rebound steal for remaining players or the other team!',
      'DAILY DOUBLE: Only the player or team with Board Control plays—wager up to your score (or $500) before answering.',
      'FINAL JEOPARDY: All players/teams wager before the final clue—winner(s) automatically receive the Host-set Night Points!',
    ],
    hostTip: 'In Two Team Mode, use "Import Teams from Family Feud" for instant rosters, and click Arm Buzzers right after reading each clue!',
  },

  wheel: {
    gameId: 'wheel',
    title: 'Wheel of Fortune',
    tagline: 'Spin the glowing prize wheel, call letters, and solve the phrase!',
    players: 'Classic Mode (Any Players) or Team Mode (Team One vs. Team Two, 1–6 per team)',
    scoring: 'Wedge value × matching consonants, Buy a Vowel for $250 (Free on Free Play) — winning team’s players earn the Host-set Night Points each!',
    steps: [
      'MODES: Play Classic Mode or switch to Team Mode (Team One vs. Team Two, 1–6 players alternating turns down each roster!).',
      'SPIN & CALL CONSONANTS: Spin the wheel and call a consonant to earn its wedge value per match!',
      'BUY A VOWEL ($250): Once you have at least $250 in your round bank (or land on Free Play for $0), buy A, E, I, O, or U to reveal all matching vowels on the board!',
      'SOLVE TO BANK: Bankrupt or Lose a Turn passes control—solve the puzzle to lock in your bank, and in Team Mode the winning team’s players automatically earn the Host-set Night Points!',
    ],
    hostTip: 'Toggle Classic vs. Team Mode anytime, and import your Family Feud/Jeopardy rosters with one click!',
  },

  'word-scramble': {
    gameId: 'word-scramble',
    title: 'Word Scramble',
    tagline: 'Wait for the reveal, buzz in fast, and unscramble before the 5-second clock runs out!',
    players: 'Individual or 2-Team Mode (Host-set "How many Games", default 1)',
    scoring: 'Host-configurable Night Points Worth (default 1) auto-awarded to the winner (skipped in Fun Only mode)!',
    steps: [
      'GET READY: TV holds on "GET READY" with phone buzzers locked until the Host clicks ▶ Reveal Scramble!',
      '5-SECOND BUZZ-IN: First player to buzz in gets 5 seconds to answer—nail it to win the scramble!',
      'PENALTY & STEAL: A wrong guess or timeout gives a penalty and locks that player/team out while remaining buzzers immediately re-arm!',
      'WINNER & NIGHT POINTS: Play any number of games (default 1, Individual or 2-Team)—the winner automatically earns the Host-set Night Points!',
    ],
    hostTip: 'Use Easy words for younger players, Reshuffle/Hint if stumped, or toggle Speed Round for a 60s relay!',
  },

  'emoji-rebus': {
    gameId: 'emoji-rebus',
    title: 'Emoji Rebus',
    tagline: 'Decode the emojis to name the famous movie or song!',
    players: 'All Teams Racing Together',
    scoring: '+100 pts per solved puzzle',
    steps: [
      'A string of giant emojis lights up the screen with a category badge.',
      'Say what you see—combine the clues to guess the movie, song, or classic!',
      'Need a nudge? The Host can flash a clue hint or reveal letters.',
      'First player or team to buzz in with the exact title wins the round!',
    ],
    hostTip: 'Great warm-up game for mixed ages—kids and grandparents spot different clues fast!',
  },

  'music-trivia': {
    gameId: 'music-trivia',
    title: 'Name That Tune & Finish the Lyric',
    tagline: 'Hear the live synth melody or belt out the missing line!',
    players: 'All Teams Competing Together',
    scoring: '+150 pts per song (bonus laughs for singing it!)',
    steps: [
      'NAME THAT TUNE: Listen closely as the TV plays a real melody hook—buzz in fast!',
      'FINISH THE LYRIC: Read the opening lines and sing or shout the missing words.',
      'Need help? Ask the Host to reveal the Artist & Year hint.',
      'Hit Reveal to see the title, artist, and year—then cue the sing-along!',
    ],
    hostTip: 'Make sure TV audio is unmuted! You can replay the melody anytime with Play Melody on TV.',
  },

  'price-year': {
    gameId: 'price-year',
    title: 'Price Is Right & Guess the Year',
    tagline: 'Lock in your bid—how close can you get to the real number?',
    players: 'All Teams Bid Simultaneously',
    scoring: '+200 pts to the closest guess!',
    steps: [
      'Each round shows a classic movie, album, or iconic holiday toy/gadget.',
      'Every team locks in their best guess for the original release YEAR or launch PRICE.',
      'Play "Closest Overall" or classic Price Is Right "Closest Without Going Over."',
      'Watch the dramatic count-up reveal and enjoy the fun fact!',
    ],
    hostTip: 'Enter every team’s guess before hitting Reveal—the app automatically highlights the winner!',
  },

  'quick-fire': {
    gameId: 'quick-fire',
    title: 'Quick-Fire Trivia Showdown',
    tagline: 'Fast A/B/C/D trivia with 50/50 lifelines and hot streaks!',
    players: 'All Teams (Buzz In or Take Turns)',
    scoring: '+100 pts × Streak multiplier for consecutive right answers!',
    steps: [
      'Read the trivia question and 4 glowing A/B/C/D choices on the big screen.',
      'Beat the countdown timer—buzz in or lock your team’s letter choice!',
      'Unsure? Use the 50/50 Lifeline to wipe out two wrong answers.',
      'Chain correct answers together to build a blazing Streak bonus!',
    ],
    hostTip: 'Filter by Christmas or General and Easy/Medium/Hard to match whoever is in the hot seat.',
  },

  'five-second': {
    gameId: 'five-second',
    title: '5-Second Rule',
    tagline: 'Name 3 things before the 5-second buzzer blasts!',
    players: '1 Player in the Hot Seat per Turn',
    scoring: '+100 pts if you beat the buzzer!',
    steps: [
      'One player steps into the spotlight while the Host reads a "Name 3…" prompt.',
      'Start the giant 5-second countdown—shout 3 valid answers before time hits ZERO!',
      'Silly or creative answers count as long as the family approves!',
      'Freeze up? Pass the prompt to the next team—no repeating answers!',
    ],
    hostTip: 'Press Start 5s Timer the instant you finish reading the prompt for maximum giggles!',
  },

  charades: {
    gameId: 'charades',
    title: 'Holiday Charades',
    tagline: 'Act it out silently while your team yells out guesses!',
    players: '1 Actor + Guessing Team',
    scoring: '+150 pts per prompt guessed before time runs out',
    steps: [
      'The Actor peeks at the secret prompt on the Host screen (no peeking from the couch!).',
      'NO TALKING, NO SOUND EFFECTS, NO POINTING AT OBJECTS—pure acting only!',
      'Your team shouts out guesses as fast as they can before the 60-second timer expires.',
      'Nailed it? Hit Correct and jump right into the next card!',
    ],
    hostTip: 'Keep the TV on "Acting in Progress" so the secret word stays hidden until you press Reveal!',
  },

  'who-said-it': {
    gameId: 'who-said-it',
    title: 'Who Said It?',
    tagline: 'Name the character and movie behind the iconic quote!',
    players: 'All Teams Competing Together',
    scoring: '+100 pts for the movie, +50 bonus for the character!',
    steps: [
      'A famous Christmas or classic movie quote appears in spotlight typography.',
      'Buzz in to name the movie—and the character who said it for full bragging rights!',
      'Stuck? The Host can flash the release year or a subtle scene hint.',
      'Reveal the answer card to see the character, film title, and year!',
    ],
    hostTip: 'Encourage dramatic impressions when reading the quote out loud!',
  },

  scattergories: {
    gameId: 'scattergories',
    title: 'Holiday Scattergories',
    tagline: 'One rolled letter, 6 categories, type on your phones—be creative!',
    players: 'Everyone Submits on Their Phones',
    scoring: '+1 pt per "good" unique answer (duplicates cancel out; optional +1 alliteration bonus)',
    steps: [
      'Wait for the Host to start the timer, then type one answer starting with the spun letter for each of the 6 categories on your phone.',
      'The Host reveals players’ answers on the TV one category at a time—matching answers cancel each other out!',
      'At the end of each round, all players vote on contestants’ answers to determine if each answer is "good" or "bad."',
      'Every "good" unique answer is awarded 1 point—highest total wins the round!',
    ],
    hostTip: 'Use Reveal Answer #1–#6 to judge one category at a time, and tap ✕ on any answer voted "bad"!',
  },

  'two-truths': {
    gameId: 'two-truths',
    title: 'Two Truths & a Lie',
    tagline: 'Two wild facts are real—can you spot the sneaky fib?',
    players: 'All Teams Vote Together',
    scoring: '+1 pt for spotting the lie on your phone!',
    steps: [
      'Read the 3 surprising statements (#1, #2, #3) about a holiday or pop-culture topic.',
      'Debate with your team: two are 100% true, and ONE is completely made up!',
      'Everyone locks in #1, #2, or #3 on their phones before the Host hits Reveal.',
      'Watch the lie get busted, points auto-award to winners, and read the true backstory!',
    ],
    hostTip: 'Watch the Locked In counter on the Host screen before clicking Reveal the Lie & Score!',
  },

  'kids-corner': {
    gameId: 'kids-corner',
    title: 'Kids Corner · Prize Challenges',
    tagline: 'Just-for-fun solo prize challenges built for Age 7 (Little Elves) & Age 14 (Teen Challenge)!',
    players: 'Solo Challenge — Little Elves (Age 7) & Teen Challenge (Age 14)',
    scoring: 'Reach the Prize Goal (default 500 pts) across any of the 6 games to unlock a prize!',
    steps: [
      'SET THE PRIZE GOAL: Pick Little Elves (Age 7) or Teen Challenge (Age 14) and set how many points unlock a prize (default 500 pts).',
      'LITTLE ELVES (AGE 7): 6 games — Dino/Hero/Gaming Quiz, True or Silly?, Odd One Out, I Spy & Count, Picture Riddles, and Silly Charades!',
      'TEEN CHALLENGE (AGE 14): 6 games — Higher or Lower, Emoji Movie & Game Decode, Fact or Cap?, Gaming & Pop Trivia, 5-Second Rule, and Would You Rather!',
      'UNLOCK THE PRIZE: Tap "+100 pts (Got It!)" or "+50 Bonus" as he plays—when the TV Prize Meter hits 100%, confetti and fanfare announce PRIZE UNLOCKED!',
    ],
    hostTip: 'Each boy has his own independent Prize Challenge progress bar, so you can switch back and forth anytime!',
  },
};
