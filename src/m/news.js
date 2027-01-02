/* ---------------- what's new ---------------- */
// newest first; bump the first entry's id when adding updates so the dot shows again
const UPDATES = [
  { id: '2027-01-01q', date: 'Jan 1', items: [
    ['Cleaner roster moves', 'Team pages and the Moves tab show each signing, trade and waiver on its own line, with the names easy to pick out.'],
  ] },
  { id: '2027-01-01p', date: 'Jan 1', items: [
    ['A better chat', 'Messages show up the moment you send them and the chat opens with the latest ones already there. Messages in a row are grouped, you can see who\'s typing, and a New line marks where you left off.'],
    ['Unread messages', 'The menu shows how many chat messages you haven\'t read.'],
  ] },
  { id: '2027-01-01n', date: 'Jan 1', items: [
    ['A fuller score card', 'Where to watch is now right under the score, and the officials sit in the bottom corners of the score card. Their separate cards are gone, so the charts and box score move up.'],
    ['Faster Bets and games', 'Bets downloads about a fifth of what it did, opening a game skips four seasons of old schedules until you scroll to them, and your phone does far less work while a game is open.'],
    ['Corrected stats', 'Stat lines the league changes after a game are now picked up in Ask, records and Bets.'],
  ] },
  { id: '2027-01-01a', date: 'Jan 1', items: [
    ['Lineup stats', 'A team page\'s Lineups card now rates every five-man group by points scored and allowed per 100 possessions, shows how the team does with each player on the floor and on the bench, and sorts by minutes or net rating. Pick the last 5 or 10 games or the whole season. The minutes grid is still there in its own tab.'],
    ['On/off on player pages', 'Each player page shows how his team does with him on and off the floor, and where his swing ranks on the team.'],
  ] },
  { id: '2026-12-31i', date: 'Dec 31', items: [
    ['Pictures in the chat', 'Tap the picture button, paste one in, or drag it onto the chat. GIFs keep moving. Tap a picture to see it full size.'],
  ] },
  { id: '2026-12-31h', date: 'Dec 31', items: [
    ['A tidier sidebar', 'On a computer, the Scores page sidebar is now one card with tabs for Standings, News, Pick\'em and Who\'s out, and it ends level with the games beside it instead of running far below them. Fullcourt remembers the tab you picked. News uses smaller pictures, with two lines for each story.'],
  ] },
  { id: '2026-12-31g', date: 'Dec 31', items: [
    ['One chat for everyone', 'Everybody on Fullcourt now shares one chat. Open it from the menu (More on a computer) or the chat button at the top of a live or finished game. Pick a name and you\'re in. Tap a message to react, mute or report.'],
  ] },
  { id: '2026-12-31d', date: 'Dec 31', items: [
    ['NBA Cup groups sort themselves', 'Open the NBA Cup tables and each group shuffles from A to Z into its real order by the tiebreakers. The group leader\'s edge glows, and the wild card team gets a gold Wild card stamp.'],
    ['New moves sweep in', 'The newest trades and signings in Moves slide in one after another with a quick sweep of the team\'s colour.'],
    ['Depth chart fills in', 'On a team page, players drop into their depth chart slots from point guard down, starters first, and anyone who\'s out fades back as their injury tag pops in.'],
    ['Closest matches fill up', 'Similar players now shows a match bar for each player. The bars fill to their score with the numbers counting up, best match first.'],
    ['The week is dealt in', 'This week deals each day\'s games in like cards, one day after another.'],
  ] },
  { id: '2026-12-31c', date: 'Dec 31', items: [
    ['News on the Scores page', 'Headlines from ESPN beside the games (under them on a phone), for the whole league or just your team. Move it or switch it off in Settings.'],
    ['Sync between your devices', 'Settings → Sync between devices gives you a code. Enter it on your phone and your bets, stars, teams, picks and saved filters stay the same everywhere. No account, and your data is locked before it leaves your device.'],
    ['Highlights during games', 'Live games now say how many highlights are in so far, newest first with how long ago each came in. A new one no longer interrupts the clip you\'re watching.'],
  ] },
  { id: '2026-12-31b', date: 'Dec 31', items: [
    ['Award races move', 'When an award ladder updates, the players who moved slide from their old spot to their new one and show how far they went since you last looked.'],
    ['Playoff odds fill in', 'Open playoff odds and the favourites\' bars fill with their numbers counting up, then the table shades in row by row.'],
    ['Shot zones heat up', 'On a player\'s shot profile, each zone warms up to its hot or cold colour one at a time, from the rim out.'],
    ['Rotation draws in', 'A game\'s rotation draws each player\'s minutes left to right through the game, stint by stint.'],
    ['Points over time', 'Game logs and career stats now open with a strip of points bars that rise one after another, with the best game or season marked.'],
    ['What\'s new slides in', 'Anything added since you last looked here slides in, and its tag pulses.'],
  ] },
  { id: '2026-12-31a', date: 'Dec 31', items: [
    ['A new way to open', 'The first time you open the Windows app each day, the logo draws itself like a court and opens onto your scores. Every other open is as quick as before.'],
    ['Switching leagues', 'The page closes and the new league opens out of the logo: a bouncing ball for the WNBA, a bracket for men\'s college, a pennant for women\'s college, and the court for the NBA. Links to a league now show its colours right away too.'],
    ['Triple-doubles and foul trouble', 'In a box score, a triple-double lights up its numbers one after another. In live games, dots under each player\'s name fill in with his fouls and turn red when he\'s one away from fouling out.'],
    ['Clinched', 'Standings now mark teams that have locked up a playoff spot, a division or the No. 1 seed, and teams that are out. A new one stamps on the first time you see it.'],
  ] },
  { id: '2026-12-30a', date: 'Dec 30', items: [
    ['Lighter while games are live', 'With games on, Fullcourt now uses about 40% less of your processor while it sits open and about 45% less graphics memory, and scrolling is smoother. Nothing looks different.'],
    ['Score updates do less work', 'Each update now changes only what moved: the ticker swaps just the scores that changed and keeps gliding, and the clock and win bars slide instead of resizing the cards.'],
  ] },
  { id: '2026-12-26b', date: 'Dec 26', items: [
    ['Bet Desk lines that hit', 'When a player\'s line gets hit during a live game, its check mark stamps on and the row flashes green.'],
    ['Compare face-off', 'Pick two players and they slide in from opposite sides, with their numbers counting up.'],
    ['Scores move everywhere', 'Scores in the ticker flip when they change, and in a game\'s quarter-by-quarter table the quarter that just changed glows.'],
    ['Today arrives', 'Open Today and its sections come in one after another.'],
    ['Mock draft deals', 'Run the lottery or change a pick, and every pick that moves is dealt in like a card.'],
    ['History turns the page', 'Step to another day or season in History and it slides in from that side.'],
  ] },
  { id: '2026-12-26a', date: 'Dec 26', items: [
    ['Top scorers race', 'During live games, a player\'s number on the Scores strip flips over when it goes up, and the cards slide past each other into their new order.'],
    ['Timeouts and the bonus', 'When a team calls a timeout, its dot pops out. When a team reaches the bonus, the Bonus tag stamps on. Both on Scores and in the game.'],
    ['Live box scores light up', 'In a live box score, the numbers that just changed glow for a moment, so you can see who scored.'],
    ['Your team wins', 'When your team wins a game you\'re watching on Scores, confetti in its colours falls from the card.'],
    ['Standings arrive', 'Open the standings, or switch conference, and the teams come in top to bottom. A team on a winning streak of 5 or more has its streak light up.'],
    ['More small touches', 'Leaders numbers count up with their bars. On the Capsheet, payroll fills its bar past the cap, the tax line and the aprons. Replay cards rise in as you scroll to them.'],
  ] },
  { id: '2026-12-25b', date: 'Dec 25', items: [
    ['Shots land on the court', 'Open a game\'s Shots tab and every shot drops onto the court in the order it was taken. During a live game a new make lands with a ring around it.'],
    ['Charts that draw themselves', 'Win probability and Game flow draw their line left to right the first time you scroll to them, and the latest point pops at the end.'],
    ['Crunch time', 'In the last two minutes of a game within 5 points, the game\'s card on Scores slowly glows in red so close finishes stand out.'],
    ['More small touches', 'Picking another day slides its games in from that side, and team calendars slide to the next month. A player\'s points, rebounds and assists count up when you open their page. A Pick\'em pick springs when you tap it, and its check mark pops when it comes in right.'],
  ] },
  { id: '2026-12-25a', date: 'Dec 25', items: [
    ['Scores that move', 'When a team scores, its number flips over. The win bar slides toward whoever is pulling ahead, and a game glows once when it goes final. With scores hidden, none of it plays.'],
    ['A real lottery drawing', 'Run the lottery on the Mock Draft and the teams tumble in the drum, then the top picks come out one at a time, saving No. 1 for last. Tap to skip.'],
    ['Trades cross over', 'When a trade works, the Trade machine shows everyone crossing to their new team.'],
    ['More small touches', 'Teams slide past each other when the standings change or you sort them, brackets open round by round, and starring a player or team pops. Motion is off if your device, or Settings, asks for less of it.'],
  ] },
  { id: '2026-12-22a', date: 'Dec 22', items: [
    ['Hide scores', 'Recording tonight\'s game? The eye button on Scores (or Settings) hides every live and final score from the last week until you tap a game. It also covers the ticker, the browser tab, Today, This week, Replay, search and team schedules, and opening a game asks first.'],
    ['Team schedules on your calendar', 'Every NBA and WNBA team page has "Add to my calendar" under its calendar: iPhone or Mac, Google or Outlook. Every game goes in with its time and TV channel, and it keeps up when games move.'],
    ['The screen stays on', 'On a phone or tablet, the screen no longer goes dark while a live game or Multi-view is open. You can turn this off in Settings.'],
    ['Faster and steadier', 'Live games now update only what changed instead of redrawing the whole page every 15 seconds, and stop downloading while the app is in the background. The Bet Desk builds only the rows that changed, and on phones only the columns you can see.'],
  ] },
  { id: '2026-11-26a', date: 'Nov 26', items: [
    ['Career highs in Ask', 'Ask "Draymond Green career highs" (or any player\'s) for a card with his best in every category: points, rebounds, assists, steals, blocks, threes, field goals and free throws, regular season like Basketball-Reference counts them, with a Playoffs switch and his playoff high noted when it\'s bigger. Tap any one to open that game\'s box score. Triple-doubles, double-doubles and games are counted too, and the card copies or shares as a picture.'],
    ['Missing games filled in', 'ESPN has no box score numbers for about one game in eight from 2012-13 to 2017-18. Those games are now filled in from Basketball-Reference, so the Game finder, career timelines and career highs count them.'],
  ] },
  { id: '2026-11-25a', date: 'Nov 25', items: [
    ['Alt lines fixed', 'The Bet Desk could show a first-quarter price as a full-game alt line (LeBron 1.5 rebounds at -124) once a game had started. Alt lines now only come from the full-game ladder that matches the main line\'s price, any rung priced out of order is dropped, and alt lines disappear once a game tips off (they\'re pre-game prices).'],
  ] },
  { id: '2026-11-21b', date: 'Nov 21', items: [
    ['Where they\'re from', 'History has a new Map: where every NBA player since 1946-47 was born, on a world map or the US by state, and every college, with how many players each produced. Filter by team or era (a decade, or players playing now) and tap a place or school for its players. Places too small for the map, like the US Virgin Islands, are listed beside it.'],
    ['More to share', 'Game finder results, career timelines, Similar players and franchise histories now have a share button too. On a computer it copies a picture to paste anywhere; on a phone it opens the share sheet.'],
    ['Accessibility', 'Settings has a new Accessibility section: color-blind friendly colors (blue and amber instead of green and red), larger text (two sizes), reduce motion, and high contrast.'],
  ] },
  { id: '2026-11-21a', date: 'Nov 21', items: [
    ['Franchise history on team pages', 'NBA team pages now end with the franchise\'s whole history: every season since it began (under every name, like the Seattle SuperSonics for the Thunder) on one chart coloured by how the playoffs went, its titles and Finals, its greatest players and the best of each decade, every season in a list, and team records since 2000-01: highest and lowest scores, biggest wins and losses, longest winning and losing runs, and the best single games by its players.'],
    ['Ask the Game finder', 'Ask now answers questions about games across every season since 2000-01: "Knicks 40-point games", "triple-doubles against the Celtics", "Kobe 50 point games", "Jokic triple doubles at home since 2023", "Warriors scored 150", "triple overtime games". You get the count, who has the most and the top games, with a button that opens the Game finder already filled in.'],
    ['Your team\'s card', 'On the scores page, your team\'s game card now shows its TV channels like every other game; the Your team tag sits beside the date.'],
  ] },
  { id: '2026-11-19a', date: 'Nov 19', items: [
    ['Game finder', 'History has a new Game finder: search every NBA game since 2000-01. Pick a player or any player, the team he played for, the opponent, seasons, home or away, wins or losses, and any stat conditions (40+ points, a triple-double, 10+ threes, 20-20...), or search team games (scored 150, won by 40, triple overtime). It shows who has the most of them, and every game opens its box score. Quick searches are one tap.'],
    ['Career timeline', 'NBA player pages have a Career timeline: his career season by season on one chart (points, rebounds, assists, Win Shares or PER) over the teams he played for, with All-Star seasons, MVPs and titles marked. Below it are the moments: the draft, moves and mid-season trades, awards, career-high games (tap one for the box score) and long runs of missed games with ESPN\'s reason.'],
    ['Similar players', 'Also on player pages: Similar players. It finds whose game looks most like his across every season since 1947, measuring each season against its own league so eras compare fairly. Compare his whole career or one season, all eras or since 1980, and tap a match for a side by side.'],
  ] },
  { id: '2026-11-18a', date: 'Nov 18', items: [
    ['Clearer, steadier dropdowns', 'In every dropdown list, the row you\'re on is now clearly lit with a bar down its edge, whether you move the mouse or use the arrow keys (they now work from the search box too). Picks also always register: before, choosing from a list while the panel behind it was still loading (like the stat list in a prop\'s detail) could do nothing. Dragging the list\'s scrollbar no longer picks a row by accident.'],
  ] },
  { id: '2026-11-17b', date: 'Nov 17', items: [
    ['Past drafts in the Draft tab', 'The Draft tab now has three views: Mock draft, Past classes and Team history. Past classes lets you pick any NBA draft from 2001 on and shows how every pick turned out: career points, rebounds and assists per game, seasons and games played, Win Shares, and tags for All-Star games, MVPs, Rookie of the Year, All-NBA and other awards. Players who never reached the NBA are marked.'],
    ['Redraft', 'In Past classes, switch to Redraft to re-rank the class by career value (Win Shares), with how far each player moved from where he was actually picked.'],
    ['Team draft history', 'Team history shows every pick a team has made since 2001, newest first or best careers first, with totals for first-rounders, All-Stars and the best pick. It opens on your favorite team.'],
  ] },
  { id: '2026-11-17a', date: 'Nov 17', items: [
    ['Draft classes', 'On an NBA player\'s page, the Draft line ("2018: Rd 1, Pk 10") opens that whole draft class: every pick in order with team, school, position and trade notes, starting at his pick. Switch rounds, step to the year before or after, and tap anyone for their page. The team name on a player\'s page opens the team too.'],
  ] },
  { id: '2026-11-16b', date: 'Nov 16', items: [
    ['Windows app 1.3.5: Game night no longer freezes the app', 'Turning on Game night (or opening the mini scoreboard) could lock up both windows in 1.3.4. Fixed: the windows still open where you left them, without the freeze. Update from the prompt in the app.'],
    ['Live lines on Game lines', 'Once a game tips off, its card shows DraftKings\' live spread, moneyline and total (with the score in place of the record) instead of blanks, plus how the line moved: open, pregame close and live now, and a small chart of the live spread and total as it moves (noted every 30 seconds while you\'re watching). Finished games show the closing line and whether it covered and went over.'],
    ['Without him', 'On the Bet Desk, when a key teammate is out tonight, the "out" tag now says how this player\'s stat has changed in games that teammate missed this season ("Wilson out · +6.8"). Hover it for the numbers with and without him.'],
    ['Shot chart zones and clutch', 'The game Shot chart has a Zones view (ten areas of the floor, sized by attempts and coloured by how the percentage compares with a typical rate) and a Clutch filter: just the last 5 minutes of the 4th and overtime, within 5 points.'],
    ['Win probability moments', 'Timeouts, technicals and flagrants, ejections and coach\'s challenges are marked along the win-probability chart (hover for what happened), and finished games say what flipped it: the moment the winner went ahead for good in the win chance.'],
    ['Shot profile', 'Player pages have a Shot profile card: his last 5 or 10 games by zone, with his percentage against a typical rate, his shot mix, and whether each zone is trending up or down. It loads when you open it.'],
    ['Game night', 'One tap (or G) on Scores: alerts for every close finish and overtime tonight, whoever is playing, multi-view with the live games first, and the mini scoreboard in the Windows app. It switches itself off when the day ends.'],
    ['Search everywhere', 'Search finds games now: type a matchup like "NYK BOS" or "knicks raptors" (or just one team) for today\'s game, the next one and the last few meetings. Players from the other leagues show up too and open there, and a question still goes to Ask.'],
  ] },
  { id: '2026-11-15e', date: 'Nov 15', items: [
    ['Windows app 1.3.4: no flash on the main screen', 'Opening the app (or the mini scoreboard) no longer shows it on the main monitor for a moment before it jumps to where you left it: it now starts hidden, moves to its spot, then appears.'],
    ['Windows app 1.3.3: opens where you left it', 'The app remembered its spot only when you quit it from the tray menu, so after Windows restarted (or the app was closed any other way) it came back centred on the main monitor. It now saves its position and size a moment after you move or resize it, and again when it goes to the tray, so it reopens on the same monitor, same size. Update from the prompt in the app.'],
  ] },
  { id: '2026-11-15c', date: 'Nov 15', items: [
    ['Cleaner dropdowns', 'Every dropdown (players on the shot chart, games on the Bet Desk, teams, seasons, conferences) now opens Fullcourt\'s own list instead of the plain system one: matching colours, a check on the current choice, and a search box on long lists. Arrow keys, Enter, Esc and typing a letter all work. The closed boxes share one look with a matching arrow. Phones keep their own picker, which is easier with a thumb.'],
  ] },
  { id: '2026-11-15b', date: 'Nov 15', items: [
    ['Shot chart by quarter', 'The Shot chart tab has a quarter picker (All, Q1 to Q4, OT, or halves in men\'s college): pick one to see only that quarter\'s shots, with the made/attempted numbers for just that stretch. It works with the team and player filters.'],
  ] },
  { id: '2026-11-15a', date: 'Nov 15', items: [
    ['Win probability, clearer', 'The two biggest swings under the chart are stretches of up to 90 seconds, not single plays, but they read as if the last play did it all (a free throw "worth" 17%). They now show the stretch, the run in it and its biggest play: "SC +17% · Q1 1:47–0:25 · 9-0 run · biggest: Agot Makeer three". ESPN sometimes adds a late-entered play to the end of its list, which made the chart\'s header show an older moment and score; points now go in game order. The Discord bot\'s chart has the same fix.'],
  ] },
  { id: '2026-11-14d', date: 'Nov 14', items: [
    ['Bet Desk opens much faster the second time', 'The Bet Desk reads a couple of hundred players\' game logs for its hit rates, about 25 MB each time it opened in a new window or after restarting the app. They\'re now kept on your device (under 1 MB) and only fetched again once a game finishes or the day turns over, so reopening it downloads next to nothing and the table is ready in about half the time.'],
    ['College lineups', 'The Lineups & minutes card didn\'t show for teams with 5 or fewer games, which was every college team so far. Fixed; role changes appear once there are 5 games to compare.'],
    ['Today, tidier', 'When your team isn\'t playing, Today shows its next game. On big college days the games list keeps to the live and next dozen, with a button to the full slate.'],
    ['Your team\'s score in the tab', 'While your team is playing, the browser tab shows the score and clock.'],
  ] },
  { id: '2026-11-14c', date: 'Nov 14', items: [
    ['More on Game lines', 'Each game now shows what the odds imply: each team\'s implied score (from the spread and total together), the win chance from the moneylines with the bookmaker\'s cut removed, and Fullcourt\'s own projected score beside them. Under that, a matchup panel: home and road records, the last 5 results (hover for scores), last 10 and streak, points scored and allowed with league ranks, pace, rest (back-to-backs and 3-in-4s in red), who\'s out or questionable, and the last time the two teams met. Cards are wider so full team names fit.'],
  ] },
  { id: '2026-11-14b', date: 'Nov 14', items: [
    ['Minutes by quarter', 'On a team page\'s Lineups & minutes card, hover any game\'s minutes (tap on a phone) to see how they split by quarter, with overtime when there was one.'],
  ] },
  { id: '2026-11-14a', date: 'Nov 14', items: [
    ['Injury news on your bets', 'With bet alerts on, your phone tells you when a player on one of your tracked bets is listed questionable, doubtful or ruled out before tip-off (once for each step), or leaves the game and won\'t return. It reads the league injury report every few minutes while those games are ahead, so there\'s time to cancel or hedge.'],
    ['Today', 'One page for everything you follow tonight: your team\'s game, every bet with a leg tonight (live, with each leg\'s progress), and your starred players\' lines, refreshing every 20 seconds. It\'s the ☆ button at the top, first in the phone menu, the D key, or a long-press on the home-screen icon (Android). The button shows a dot while something of yours is live.'],
    ['Icon badge', 'On the home-screen app, the Fullcourt icon shows how many alerts are waiting; opening the app clears it.'],
    ['Lineups and minutes', 'Each team page has a new Lineups & minutes card for its last 5 or 10 games: every player\'s minutes game by game with role changes flagged (up or down 5+ minutes a game over the last 3), and the five-man units used most with their minutes and plus/minus. A game\'s Rotation tab now lists both teams\' lineups too.'],
    ['Saved filters on the Bet Desk', 'Set up markets, Over or Under, an odds range and Under the radar the way you like, tap + Save, and name it. It sits in a Saved row under the filters: one tap brings it back, × removes it.'],
    ['More keyboard shortcuts', 'Every section now has a number (1 to 9, then 0 for Draft). D opens Today, B the Bet Desk, W this week, comma Settings, N What\'s new. On Scores, J and K walk the game cards; in an open game, [ and ] go to the previous or next game; on the Bet Desk, O and U switch overs and unders. Press ? for the full list.'],
  ] },
  { id: '2026-11-13d', date: 'Nov 13', items: [
    ['Odds range on the Bet Desk fixed', 'Setting a range like +150 and up could still show -200 overs: a row stayed in when either its over or its under was in range. The range now always applies to the side you\'re looking at, Over or Under (switching in the odds panel switches the table too), and lines no book prices are judged by their fair price.'],
  ] },
  { id: '2026-11-13c', date: 'Nov 13', items: [
    ['Alerts for your players and your bets', 'Phone alerts now cover more than your team. Players you starred: a 30, 40 or 50-point game, a triple-double, and their final line. Tracked bets: each leg as it hits or misses (with how many are left on a parlay), a leg that\'s one away late in a game, an under that\'s in danger, and when the whole thing cashes. Both come with Fullcourt closed, and both have their own switch in Settings under Game alerts. Bet alerts cover legs tied to a game on the schedule.'],
    ['Smoother phone menu', 'The menu on phones no longer runs off the bottom on smaller screens: the list scrolls with a soft fade, items are spaced evenly, the league switch fills the width, and the slide-in animation is quicker and doesn\'t stutter (the blur behind it was the heavy part on phones and is gone).'],
  ] },
  { id: '2026-11-13b', date: 'Nov 13', items: [
    ['Stays light when left open', 'Every game or player you opened, and every visit to the Bet Desk, used to stay in memory after you closed it, for as long as Fullcourt was open. After a day in the Windows app that added up to tens of thousands of hidden page pieces. Closed panels are now let go of, so memory stays level however long it runs. Leaving the Bet Desk before it finished loading also used to leave its loading paused in the background, to wake up again with the next visit and fetch everything twice; it now stops.'],
  ] },
  { id: '2026-11-13a', date: 'Nov 13', items: [
    ['Game alerts with Fullcourt closed', 'Turn on the bell next to your team and alerts now reach your phone or computer even when Fullcourt isn\'t open: tip-off, overtime, a close finish (within 5 in the last 5 minutes) and the final with the top scorers. On iPhone and iPad this works from the Home Screen app (iOS 16.4 or later). Settings has a new Game alerts section with a test button and an option for a heads-up on any close finish in the league, whoever is playing. The Windows app keeps sending alerts while it runs in the tray.'],
  ] },
  { id: '2026-11-12e', date: 'Nov 12', items: [
    ['Top scorers shows every top scorer', 'Points, rebounds and assists on the strip under the games came from the scoreboard, which only names each team\'s leader, so a teammate with 30 never showed. Once games tip off, all six stats now rank every player from the box scores (the top 20), refreshed about every 25 seconds while games are on. Before tip-off it still shows season averages. College is unchanged.'],
  ] },
  { id: '2026-11-12d', date: 'Nov 12', items: [
    ['Lighter and faster', 'The score ticker across the top of the computer layout now glides on the graphics card instead of being moved by the page\'s code every frame, which was most of what an open Fullcourt window used while you weren\'t touching it. It takes about an eighth of the processor time now, in the browser and in the Windows app. Player photos are now downloaded at the size they\'re shown: about a quarter of the data on a computer, and much less for small faces like the Bet Desk and Leaders lists on a phone. On a phone, the injury report under the scores (over 1 MB) now loads only when you scroll to it.'],
  ] },
  { id: '2026-11-12c', date: 'Nov 12', items: [
    ['Pick the stat on Top scorers', 'The strip of players under the games used to rank points only. It now has a row of buttons: PTS, REB, AST, STL, BLK and 3PM. Points, rebounds and assists show each team\'s leader and move with the live scores. Steals, blocks and threes read the box scores, so they rank every player in the day\'s games and refresh about every 45 seconds while games are on. Your pick is remembered. Before the first tip-off the strip shows season averages, and steals, blocks and threes wait until a game has started. College has points, rebounds and assists.'],
  ] },
  { id: '2026-11-12b', date: 'Nov 12', items: [
    ['Export puts your picks in the book\'s slip', 'In the Bet Desk slip, Export used to copy your picks and open the sportsbook for you to rebuild them. For FanDuel, DraftKings, Caesars and BetMGM it now shows how many of your picks that book has at your line ("all 3 picks", "2 of 3 picks") and opens a Send sheet. On a phone, Open takes you into the book\'s app with those picks already in the bet slip. On a computer the sheet shows a QR code to scan with your phone, plus Copy link and a button for the book\'s site. Each pick also has its own link in case the book drops one. Caesars and BetMGM run a separate site per state, so the sheet asks for yours once. When a book\'s link for a pick doesn\'t say over or under (some DraftKings ones don\'t), that pick is left out of the count and the book opens on the right game instead. Player props only, for now; other books and pick\'em apps still copy and open.'],
  ] },
  { id: '2026-11-12a', date: 'Nov 12', items: [
    ['WNBA history in Ask', 'In WNBA mode Ask now knows every season back to 1997, not only champions and MVPs: award races and voting by year ("2019 MVP race"), leaders ("top scorers 2008"), any two players or seasons side by side ("A\'ja Wilson 2024 vs Breanna Stewart 2018"), team seasons, every draft, career totals, All-WNBA and All-Defensive teams, playoff series, franchise records, and searches across all of it ("players who averaged 20 and 10", "best rookie seasons", "highest PER ever"). Not in yet: All-Star rosters, and questions that depend on a player\'s age.'],
    ['Share any answer as a picture', 'The share button used to appear only on the side-by-side player cards. Now any Ask answer with a list, a table or a fact sheet has one: a draft board, a list of champions, a roster, a franchise\'s history, career leaders, a player\'s bio. On a computer it copies the image; on a phone it opens the share sheet.'],
    ['Data jobs that fix themselves', 'On November 11 GitHub stopped handing out one kind of machine for a few hours, and the odds and highlights refreshes sat in a queue until they were cancelled. A watchdog now checks every 15 minutes and restarts any job that never got a machine on a kind that is working. The health check also flags a job that has waited more than 12 minutes.'],
  ] },
  { id: '2026-11-11a', date: 'Nov 11', items: [
    ['Ask understands far more', 'Ask used to answer a stat line or tell you it couldn\'t match the question. It now reads many more kinds of question, forgives typos ("gianis", "celtcs", "wembenyama"), knows more nicknames, and keeps the thread: after "who won the 1998 Finals" you can ask "what about 1999?", and after "how tall was Shaq" you can ask "how many rings does he have?"'],
    ['Who players are', 'Height, weight, age, birthday, hometown, college, number, position, draft pick, injury status and, in the NBA, contracts: "how tall is Wemby", "Brunson contract", "is Embiid playing tonight", "highest paid player". Across the league: "who is the oldest player in the NBA", "who wears number 23", "players from Kentucky", "best rookies".'],
    ['Teams, beyond the record', 'Rosters, last game\'s starters, coaches, injury reports, payroll, the next meeting between two teams, the last ten games, and where a team ranks in anything: "Knicks injuries", "who coaches the Lakers", "when do the Knicks play the Celtics", "best defense", "fastest pace", "longest win streak", "best record at home". Playoff and title chances come from the season sim ("will the Knicks make the playoffs", "title odds"), and the draft from the Mock Draft ("who has the first pick", "top prospects").'],
    ['All of NBA history', 'New data behind Ask: every draft, career totals, accolades and rings, every playoff series, team ratings back to 1947, and heights, colleges and birthdays for every player who has appeared. So: "who was drafted before Jordan", "how many rings does LeBron have", "who won the 1998 Finals", "how far did the Knicks go in 1999", "what teams did Shaq play for", "how tall was Manute Bol", "Knicks history", "best record ever", "how many 60-win seasons do the Spurs have".'],
    ['Search every season at once', 'Ask can now look across all of history for seasons that fit: "players who averaged 30 and 10", "50-40-90 seasons", "rookies who averaged 20 points", "best seasons at age 19", "best seasons after 35", "youngest MVP", "last player to average 15 rebounds", "highest PER ever", "best rebounding seasons by a guard". The top results come as a card you can share.'],
    ['Terms, rules and the calendar', '"What is true shooting", "what does PER mean", "how many fouls to foul out", "how far is the three-point line", "when is the All-Star Game". In WNBA mode Ask now knows champions, MVPs and career leaders; college mode gets rosters, coaches, team rankings and streaks.'],
  ] },
  { id: '2026-11-10b', date: 'Nov 10', items: [
    ['Ask knows every NBA season', 'Ask used to stop at this season. It now has every player\'s numbers for every season back to 1947, with award voting and team records. Try "1962 MVP race", "who won Defensive Player of the Year in 2004", "top scorers 1987", "best scoring seasons ever", "1996 Bulls", or just a name like "Wilt Chamberlain".'],
    ['Side-by-side graphics you can share', 'Those answers come as a card: each player in a column with his season, photo and numbers, and a bottom row for things like MVP finish. Compare anyone across eras ("Wilt 1962 vs Jordan 1988", "LeBron, Luka and Wemby rookie seasons", "Magic vs Bird career"), up to five at a time. Every card has a Share as image button.'],
    ['This season too', 'Player comparisons ("Luka vs Ant") now use the same card, and "MVP race" or "Rookie of the Year race" shows the top of Fullcourt\'s ladder that way. Add "graphic" to a question about one player to get his card.'],
  ] },
  { id: '2026-11-10a', date: 'Nov 10', items: [
    ['Faster all around', 'A tune-up release. Scores now refresh by changing only the cards whose score, clock or line moved instead of redrawing the whole page (a busy college day used to rebuild 150 cards every 15 seconds). Opening games, players and teams takes about a third of the work it did, the score ticker no longer makes the page re-measure itself 60 times a second, and bars and tables animate without stutter. Pages start loading the moment your pointer or finger lands on their button.'],
    ['Lighter on data', 'The Bet Desk only downloads player game logs while you\'re looking at it. Head to head and Ask\'s team questions keep finished seasons on your device, so only the current season is fetched again. College standings refresh when a game ends instead of every five minutes. On a weak signal, Fullcourt opens from its saved copy after 2.5 seconds instead of waiting on the network.'],
    ['Steadier live games', 'A live game page leaves itself alone when nothing has changed (timeouts, halftime), and when it does update, the box score stays scrolled where you had it.'],
    ['Sort the box score and standings', 'Tap any column heading in a box score (PTS, REB, +/- and the rest) to sort the players by it, and tap it again to go back. Standings sort the same way: tap PPG, OPP, L10, Strk or any column. A second tap flips the order and a third returns to the standings.'],
    ['Small things', 'A Today button appears next to the day\'s title whenever you\'re looking at another date. Search lists the players and teams you opened most recently before you type. In Ask, the up arrow brings back your earlier questions.'],
    ['Fixes', 'Bet Desk props on phones: player names were squeezed to a letter after the projection columns arrived. Phones now show Chance and L10, with the projection under the line. Also fixed: the mock draft\'s Big Board running past its card, buttons sitting beside the text on "NBA only" pages, and browsers\' automatic dark mode washing out player photos.'],
  ] },
  { id: '2026-11-09g', date: 'Nov 9', items: [
    ['Share the day\'s slate', 'A new share button on Scores (next to the date) makes an image of the day\'s games: each matchup with its tip-off time (or the score and status once it starts), the spread and total, and Fullcourt\'s pick with its win chance, marked ✓ or ✗ once games end. College shows the ranked games first. It works for any day you\'re looking at.'],
  ] },
  { id: '2026-11-09f', date: 'Nov 9', items: [
    ['Fullcourt prop projections', 'The Bet Desk now shows Fullcourt\'s own number for every prop (Proj), the chance the over or under hits (Chance), and how that compares with the sportsbook\'s price (Value: positive means the price is better than it should be). The projection is his per-minute rate, weighted toward recent games, times his expected minutes, adjusted for the defense against his position, pace, home court, rest and blowout risk. Tap a row to see the projection and its chance at any mark.'],
    ['Ask by voice', 'Tap the mic beside the typing bar and ask out loud. Your words show as you talk and the question sends when you stop. In the Windows app, press Windows key + H to dictate into the box instead.'],
  ] },
  { id: '2026-11-09e', date: 'Nov 9', items: [
    ['Rotation on game pages', 'A new Rotation tab on every game shows who was on the floor and when for both teams, quarter by quarter (halves in men\'s college), built from the play-by-play\'s substitutions. Starters are marked, minutes are on the right, and it works during live games too.'],
    ['Assist map', 'A new Assists tab draws who assisted whom for each team: arrows from passer to scorer, thicker for more assists, plus the top passing combos and the points they made.'],
    ['More women\'s college highlights', 'Replay now also pulls women\'s college videos from the Big Ten women\'s channel, FOX\'s women\'s channel, ESPN, the American and Sun Belt conferences, and official school channels (LSU, Florida, Mississippi State, Ole Miss, Oklahoma, Alabama, Kentucky, UConn), so far more Top 25 games have a video. Longer highlight cuts show as Extended.'],
  ] },
  { id: '2026-11-09d', date: 'Nov 9', items: [
    ['Depth charts on team pages', 'Every team page now has a Depth chart above the roster, in all four leagues. NBA teams show ESPN\'s depth chart, point guard to center. ESPN has none for the WNBA or college, so Fullcourt builds one: the starting five from who started the last few games, then everyone else by recent minutes, as guards, forwards and centers. Starters are highlighted, minutes per game and injuries are shown, and players who are out drop to the end of their row. Tap anyone to open their page.'],
  ] },
  { id: '2026-11-09c', date: 'Nov 9', items: [
    ['Team questions in Ask', 'Ask about any team split this season or any past one: "Knicks in back-to-backs", "Celtics at home vs the West", "Spurs after a loss", "Knicks in close games", "Thunder last season in the playoffs" or "Knicks vs Celtics history". You get the record, points for and against, and every game.'],
    ['With and without', '"Knicks without Brunson", "Sixers when LeBron sits" and "Maxey without Embiid" show the team\'s record or the player\'s numbers with and without a teammate, plus the games he missed. Game searches show the team\'s record too ("Knicks when Brunson scores 30+").'],
    ['Head to head on game pages', 'Every game page now shows the two teams\' meetings over the last four seasons (five in college), playoffs and NCAA Tournament included: who leads, average scores and each result. Tap one to open it.'],
    ['Live win chance on more games', 'Live games that ESPN has no win probability for, which is most college games, now show Fullcourt\'s own live estimate on the card. It starts from the pregame projection and updates with the score and the time left.'],
  ] },
  { id: '2026-11-09b', date: 'Nov 9', items: [
    ['Deeper player questions in Ask', 'Ask about any split of a player\'s career and get the per-game averages, a season-by-season table and the full game log: "Brunson stats vs the Spurs", "Luka at home this season", "Tatum in the playoffs", "Curry on the road last season", "Shai in wins", "Jokic in November", "Luka 2023-24" or "Wemby since 2025". Mix them ("Brunson vs the Celtics in the playoffs") or add them to a game search ("Luka 40-point games at home").'],
  ] },
  { id: '2026-11-09a', date: 'Nov 9', items: [
    ['Find any player\'s games in Ask', 'Ask Fullcourt can now search a player\'s whole career: "Luka 40-point games", "Jokic 30 and 10 this season", "LeBron 30/10/10", "Wemby games with 5+ blocks", "Brunson triple-doubles", "Tatum best scoring games" or "Luka most assists in a game". Add "this season", "in the playoffs" or "vs the Celtics" to narrow it. You get the count, the latest one and a list of the games; tap a game to open it.'],
  ] },
  { id: '2026-11-08j', date: 'Nov 8', items: [
    ['WNBA full game highlights in Replay', 'WNBA games now get the league\'s full game highlights from YouTube in Replay, including the playoffs and Finals, and a game\'s page shows Watch in Replay. This past season\'s last weeks are in now; next season fills in from May.'],
  ] },
  { id: '2026-11-08i', date: 'Nov 8', items: [
    ['Men\'s college game videos in Replay', 'Men\'s college Replay now has the same conference videos as the women\'s: ACC full game replays and highlights, Big 12 extended highlights and highlights, and Big East highlights, matched to each game. Game pages show Watch in Replay when there\'s one.'],
  ] },
  { id: '2026-11-08h', date: 'Nov 8', items: [
    ['Women\'s college game videos in Replay', 'Replay now finds women\'s college game videos from the ACC, Big 12 and Big East YouTube channels: full game replays and condensed games (ACC), extended highlights (Big 12) and highlights. Each game gets a button for every video there is, and games ESPN has no clip for still show up when a conference does. A game\'s page shows Watch in Replay when there\'s a video.'],
    ['More NBA full game highlights', 'NBA full game highlights now come from the NBA\'s nightly full game highlights list, so far more games have them, plus an Extended button when the NBA posts a longer cut.'],
  ] },
  { id: '2026-11-08g', date: 'Nov 8', items: [
    ['Career highs on player pages', 'Every NBA, WNBA and college player page now has Career highs: their best game for points, rebounds, assists, 3-pointers, steals and blocks, with the opponent, score and date. Tap one to open that game. NBA and WNBA show regular season and playoffs separately, and you also get career counts of 30, 40 and 50-point games, double-doubles and triple-doubles.'],
  ] },
  { id: '2026-11-08f', date: 'Nov 8', items: [
    ['Windows app 1.3.2', 'The mini scoreboard (and the main window) no longer flash plain, unstyled buttons for a moment while opening. The app now has the page\'s styling in hand before it draws anything.'],
  ] },
  { id: '2026-11-08e', date: 'Nov 8', items: [
    ['Win chances on upcoming games', 'Every upcoming NBA and college game now shows Fullcourt\'s own chance for each team, from the same ratings as Playoff Odds and Bracketology (injuries and the betting line included). The game\'s preview shows it next to ESPN\'s predictor, and NBA team pages show their playoff odds, linking to the full odds page.'],
    ['Faster Bet Desk', 'Rest and back-to-back flags now come from three small requests instead of every team\'s full schedule (tens of megabytes less on a phone), and the league\'s player table is kept on your device for a few minutes so Leaders, Compare and the Bet Desk open faster.'],
    ['Smoother everywhere', 'Each section keeps your place: go to Standings and back and Scores is right where you left it (tap the section you\'re on to jump to the top). Saved to your iPhone\'s home screen, Scores, Standings and the rest now have pull to refresh. Text fields no longer zoom the page on iPhone, quick taps don\'t zoom either, and if Fullcourt updates while it\'s open, it reloads into the new version instead of leaving a button that won\'t work.'],
    ['Fixes and polish', 'Team tiles show their big background logo as intended, the team stat grid ends cleanly, Bet Desk shows full player names on phones, score cards on laptops fit the top scorer\'s name, and the header and college tabs fit on the smallest phones. Panels keep the keyboard and screen readers inside them and return you to where you were when they close.'],
    ['Windows app 1.3.1', 'The mini scoreboard now runs the newest Fullcourt from the web too, the app shows a spinner while it starts, and if it opened without a connection it switches to the live site on its own once you\'re back online. The offline copy of the site keeps more of it, too.'],
  ] },
  { id: '2026-11-08d', date: 'Nov 8', items: [
    ['New: Bracketology', 'College Rankings has a Bracketology tab, for the men\'s and women\'s game. Fullcourt plays out the rest of the season 10,000 times, every conference tournament included, picks the field of 68 like the committee (conference champions plus the best at-large resumes) and plays the tournament. You get the projected bracket with the First Four, every team\'s chance to make the field, its likely seed and its odds of each round, the bubble (last four in, first four out), and each conference\'s favorites. Updated twice a day.'],
    ['Sim the tournament', 'One tap plays the projected bracket once, from the First Four to the title game, upsets and all. Tap any team for its seed range, odds over time and what its rating is built on.'],
  ] },
  { id: '2026-11-08c', date: 'Nov 8', items: [
    ['Smarter playoff odds', 'Team ratings now blend ESPN\'s Basketball Power Index with Fullcourt\'s own scoring margin, adjusted for who each team played and where, with recent games counting more. Injured players are taken out of the games they\'ll miss (until their expected return), teams get credit for games their regulars sat out, and today\'s games use the betting line. Standings follow the NBA\'s real tiebreakers, and the odds now come from 20,000 simulated seasons.'],
    ['Tap a team in Odds', 'Each team has its own page: projected record and win range, where it\'s likely to finish (seed by seed), its odds over time, how its next game swings them, and a breakdown of why its rating is what it is, with injured players listed. The table also shows each team\'s seed range at a glance.'],
  ] },
  { id: '2026-11-08b', date: 'Nov 8', items: [
    ['New: Playoff odds', 'Standings has an Odds tab. Fullcourt plays out the rest of the season thousands of times, Play-In and playoffs included, and shows each team\'s projected record, its chances at the playoffs, the Play-In, the #1 seed, the conference finals, the Finals and the title. It updates every few hours as games finish.'],
    ['Sim the season', 'One tap plays the rest of the season once: final standings, the Play-In, every playoff series and the champion. Tap again for a different outcome.'],
    ['Projected draft order', 'The NBA Mock Draft can now use the projected final standings instead of today\'s (Today / Projected at the top), with traded picks still applied.'],
    ['Data status', 'Settings shows whether Fullcourt\'s data, ESPN\'s feeds and the websites are all working. A check runs every 6 hours and flags anything that breaks or goes stale.'],
  ] },
  { id: '2026-11-08a', date: 'Nov 8', items: [
    ['Coaches and front offices', 'On any NBA or WNBA team page, tap the head coach\'s name. You get their record this season, with the team and in their career, playoff record and titles, every season they\'ve coached, their awards, the jobs that got them here, and, for NBA teams, who runs the front office, their record in charge, and the team\'s recent trades.'],
    ['Arrange the Scores page', 'Settings now has a Scores page section: move My bets, Your players, the games, Top scorers, the Conference race, Pick\'em and Who\'s out up or down, and switch off any you don\'t want (the Conference race can now be hidden too).'],
    ['The Windows app updates itself', 'From this version on, the app runs the newest Fullcourt straight from the web, so new features and fixes show up on their own without installing anything. Your saved data stays where it is, and if you\'re offline it opens the copy built into the app.'],
  ] },
  { id: '2026-11-07n', date: 'Nov 7', items: [
    ['Photo fix', 'Legend cards in History now always show the photo the player\'s profile shows. Some, like Gary Payton\'s, were falling back to initials.'],
  ] },
  { id: '2026-11-07m', date: 'Nov 7', items: [
    ['Nicknames', 'Players now show their real nicknames, the ones Basketball-Reference lists (Wemby, The Answer, His Airness...), on player pages, legend cards and History profiles. Search works with them too: type "The Answer" or "Wemby" and the player comes up. Players without a known nickname just don\'t show one.'],
  ] },
  { id: '2026-11-07l', date: 'Nov 7', items: [
    ['WNBA History', 'History now covers the WNBA too: games on any date back to 2002, every champion and MVP since 1997, past standings and stat leaders, the all-time career leader boards with a milestone watch, and 74 legends with full profiles, from Cynthia Cooper and Lisa Leslie to Taurasi, Bird and A\'ja Wilson. Switch to the WNBA and open History.'],
    ['Traded picks in the Mock Draft', 'The NBA mock now uses who actually owns each first-round pick, including protections and swaps (the Thunder, Rockets, Hornets and Grizzlies picks, the Jazz-Cavaliers-Timberwolves group and more), with "via" showing whose pick it was. The WNBA mock now follows the league\'s real 2027 lottery: seven teams, two picks drawn, with Washington holding Chicago\'s pick and Los Angeles holding Phoenix\'s.'],
    ['Polish', 'Cap lines label cleanly on phones, and a check across every section on phone, desktop, light and dark turned up nothing else broken.'],
  ] },
  { id: '2026-11-07k', date: 'Nov 7', items: [
    ['New: Mock Draft', 'A mock draft for the NBA and the WNBA (a Draft tab on wide screens, under More on smaller ones, and in the menu on phones). Fullcourt fills every pick from the standings, taking the best player left and leaning toward what each team needs. Change any pick and the rest re-flow around it, run the lottery as many times as you like, and share your first round as an image. Tap any prospect for their college stats and bio. Prospect rankings come from college stats for now, and switch to ESPN\'s big board once ESPN publishes it.'],
  ] },
  { id: '2026-11-07j', date: 'Nov 7', items: [
    ['Photos for Dave Bing, Fred Brown, Sleepy Floyd, World B. Free and Fat Lever', 'Five more classic players now have photos in History.'],
    ['123 more photos', 'Dennis Johnson, Lenny Wilkens, Kevin McHale, Walt Frazier, Earl Monroe, Chris Webber, Shawn Kemp and over a hundred more players now have real photos across History, including the Records lists. Nearly everyone on the all-time leader boards has a face now.'],
  ] },
  { id: '2026-11-07i', date: 'Nov 7', items: [
    ['55 more classic photos', 'Magic, Bird, Kareem, Wilt, Russell, Dr. J, Oscar, Jerry West, Hakeem, Barkley, Iverson, Isiah and dozens more legends now have real photos across History, cut out and framed to match the rest of the site.'],
  ] },
  { id: '2026-11-07h', date: 'Nov 7', items: [
    ['Michael Jordan\'s photo', 'Jordan now has a real photo everywhere in History: his profile, the records, the legends grid and On this day. More classic players\' photos are on the way.'],
  ] },
  { id: '2026-11-07g', date: 'Nov 7', items: [
    ['History, polished', 'On this day opens with the date\'s biggest night as a big spotlight, and arrows step a day back or forward. Seasons shows the champion with its logo and colours, cards for the Finals MVP and the MVP, and arrows to step through seasons. Records puts the top three on a podium, with bars for everyone else. Legend cards show career points, rebounds and assists, and can be sorted by all-time points, titles, MVPs, career scoring or name. Profiles add the teams a player played for and their best season. History also opens on the part you used last.'],
    ['Photos for more players', 'Every Finals MVP now has a full profile and photo, and more players are matched to their ESPN photos (accented names like Jokić were being missed). ESPN has no photos for many retired greats (Jordan, Bird, Magic and others), so they now get a card in their team\'s colours with their initials and team logo.'],
    ['Clearer cap lines', 'Cap bars now fill in colour, zone by zone: green under the cap, blue over it, yellow as a taxpayer, orange past the 1st apron and red past the 2nd. The cap, tax and apron lines are drawn in colour too, and a labelled scale sits above the team list.'],
  ] },
  { id: '2026-11-07f', date: 'Nov 7', items: [
    ['New: History', 'A whole new section for the NBA\'s past (a History tab on wide screens, under More on smaller ones, and in the menu on phones). On this day: every game played on today\'s date back to 2001, the biggest scoring nights, the closest finishes and legends born today, and you can pick any date. Seasons: every champion, Finals MVP and MVP since 1950, plus final standings and stat leaders from 2001-02 on. Records: the all-time career leader boards and a milestone watch for active players closing in on someone. Legends: the all-time greats with photos, and a search for any player past or present.'],
    ['Player profiles for anyone', 'Tap any name in History for a full profile: photo, bio, accolades, career averages, where they rank all-time, points per game season by season, their full season-by-season stats, and a link to watch their career highlights.'],
  ] },
  { id: '2026-11-07e', date: 'Nov 7', items: [
    ['Full game highlights in Replay', 'NBA games in Replay get a Full game button for the NBA\'s full-length highlights (usually around 10 minutes), playing right in the card. All Replay videos now start muted; tap the speaker for sound.'],
  ] },
  { id: '2026-11-07d', date: 'Nov 7', items: [
    ['More room on big screens', 'On wide screens (1640 px and up) the whole site is a bit wider, and Compare is back as its own tab in the header. Laptops, tablets and phones look the same as before.'],
  ] },
  { id: '2026-11-07c', date: 'Nov 7', items: [
    ['Leaders stay current', 'League leaders now refresh on their own while the page is open: every minute while games are live, every 10 minutes otherwise, and right after any game ends (season stats count finished games). The board updates in place without jumping, and a line under the title shows when it last updated. The same goes for the advanced boards and award races.'],
  ] },
  { id: '2026-11-07b', date: 'Nov 7', items: [
    ['Capsheet: every NBA contract', 'A new Cap tab has every team\'s cap sheet: each player\'s salary for the next six seasons, player and team options, non-guaranteed years, dead money from waived players and two-way deals, with the team\'s payroll against the cap, tax line and both aprons. The Players tab is searchable and sortable by team, salary, money left and contract end (try Expires after 2026-27 for next summer\'s free agents). Tap anyone for their full contract. NBA player pages now have a Contract card too. Contracts refresh every Monday.'],
    ['Deadline: the trade machine', 'Inside Cap, Trade machine lets you pick 2 to 4 teams, move players and draft picks, and see right away whether the deal works under 2026-27 rules: salary matching, the first and second aprons, cap room, roster limits, trade kickers and recently signed free agents, with a plain-English reason when it doesn\'t. Each team shows its payroll before and after. Save trades on your device or share a trade card image.'],
    ['Chalk: a live 2D court', 'Every game has a new Court tab (and a Court button on live and finished games on Scores): a top-down court where shots land as they happen, made or missed in team colors, building a running shot chart next to the scorebug and play log. Finished games replay at 1× to 60× with play, pause, a scrubber and quarter jumps; live games follow along. Tap any play in the log to jump there.'],
  ] },
  { id: '2026-11-07a', date: 'Nov 7', items: [
    ['Replay: every game\'s highlights', 'A new Replay tab is a clean feed of each finished game\'s highlights, newest first, with the final score on every card. Filter by team or jump to a date, scroll for older days, and open Top plays for the game\'s individual clips. Nothing plays until you tap, and a video pauses when you scroll past it. Finished games on Scores now show a Highlights marker, and the game sheet has a Highlights in Replay button. Works for the WNBA and college too.'],
    ['Compare moved to More', 'To make room for Replay, Compare is now in the More menu at the end of the header (and still in the phone menu).'],
  ] },
  { id: '2026-11-06e', date: 'Nov 6', items: [
    ['Move your data anywhere', 'Settings → Your data can now export everything you\'ve saved (tracked bets, stars, favorites, your players, Pick\'em and settings) as a file or copied text, and import it in another browser, on another device or in the Windows app.'],
    ['Mini scoreboard (Windows app)', 'A small always-on-top window with today\'s games and your tracked bets, live. Open it from the new header button, Settings or the tray icon. Pin or unpin it on top, and jump back to the full window any time.'],
    ['Runs in the tray (Windows app)', 'Closing the Windows app now keeps Fullcourt in the tray by the clock, so bet alerts keep coming. Click the icon to bring it back; right-click for Mini scoreboard, Bet desk or Quit. Turn it off in Settings if you\'d rather it quit.'],
  ] },
  { id: '2026-11-06d', date: 'Nov 6', items: [
    ['Check for updates (Windows app)', 'In the Windows app, Settings has a Windows app section with your version and a Check for updates button. If a new version is out, the same row becomes Update now: it downloads, installs and reopens Fullcourt for you. Release notes for every version are one tap away.'],
  ] },
  { id: '2026-11-06c', date: 'Nov 6', items: [
    ['Switch markets inside a prop', 'Prop detail has a market picker at the top of Game by game. Jump from P+R to points, rebounds, 3PA or any other stat without leaving the view: the line (tonight\'s real one when there is one), hit rates, chart and minutes projection all switch, and your Over/Under, range, home/away, opponent and teammate filters stay.'],
  ] },
  { id: '2026-11-06b', date: 'Nov 6', items: [
    ['Real lines and fair prices for FGA, 3PA and 2PT', 'Shot-attempt and 2-pointer props now use the market\'s consensus line (marked MKT) from the pick\'em apps that set them, instead of Fullcourt\'s estimate. No sportsbook on our feed prices them, so the Over/Under column shows a fair price instead: how often he\'s cleared that line in his last 20 games, turned into odds. Add one to a slip and it uses that fair price; you can still type your own.'],
  ] },
  { id: '2026-11-06a', date: 'Nov 6', items: [
    ['Fullcourt for Windows', 'Fullcourt is now also a Windows app: the same site in its own window, with live scores, odds and props, and bet alerts as Windows notifications. Outside links open in your normal browser. Download Fullcourt-Setup.exe from the link below and run it (if Windows says it protected your PC, click More info, then Run anyway). The app lets you know when a new version is out. Your bets, stars and favorites live separately in the app and the browser.', ['Get it for Windows', 'https://github.com/larosa023/fullcourt/releases/latest']],
  ] },
  { id: '2026-11-04b', date: 'Nov 4', items: [
    ['With / without on player pages', 'Every NBA and WNBA player page has a With / without card: his points, rebounds, assists and minutes in games each of his main teammates missed, and how that compares with games they played together. Biggest swings first; tap a teammate to open his page.'],
    ['Minutes projection on props', 'Prop detail now projects his minutes tonight from his last 5, last 10 and season, adjusted for a back-to-back, a lopsided spread and any teammates ruled out (using how his minutes changed when they sat before). It shows the likely range, every adjustment, and the stat he\'d get at his recent per-minute rate, which also appears under the line at the top.'],
  ] },
  { id: '2026-11-04a', date: 'Nov 4', items: [
    ['Teammate in / out on props', 'In a prop\'s detail view, pick any teammate under Game by game to see only the games he missed, then tap his chip to flip to games he played. The chart and the L5, L10, L15 and season hit rates all update. Stack more than one teammate, and anyone ruled out tonight shows up as a one-tap suggestion.'],
    ['All-Star games left out', 'All-Star games no longer show up in player game logs, prop charts or season highs.'],
  ] },
  { id: '2026-11-03f', date: 'Nov 3', items: [
    ['Bet milestone alerts', 'Tracked bets now give you a heads-up while games are live: when a player is one basket (or one rebound, steal and so on) away from hitting an over, when an over still needs more in the last five minutes, and when an under is about to be blown. Each alert fires once per leg. With notifications on and the site in the background, they come as notifications.'],
    ['Tap a leg for the box score', 'Tap any player leg on a tracked bet to open that game straight to his team\'s box score, with his row highlighted.'],
  ] },
  { id: '2026-11-03e', date: 'Nov 3', items: [
    ['Share a stat line', 'Every player in a box score (and every game in a player\'s season game log) has a small share icon. It makes a clean image of that game: photo over the team colours, the matchup and final score, points, rebounds and assists up big, then steals, blocks, turnovers, minutes, shooting and +/-, with a badge for a double-double, triple-double or season high. On a computer it\'s copied, ready to paste; on a phone it opens the share sheet.'],
    ['Sharper share images', 'All share images (bets, comparisons, games) now use the condensed headline font like the rest of the site.'],
  ] },
  { id: '2026-11-03d', date: 'Nov 3', items: [
    ['College player splits', 'College player pages have new Splits: pick any season to see home and away, wins and losses, conference vs non-conference games, games against AP Top 25 teams (ranked on the day they played), and month by month, with an Advanced view. Below it, career highs (points, rebounds, assists, threes, steals, blocks) from every college season, each a tap away from the box score.'],
  ] },
  { id: '2026-11-03c', date: 'Nov 3', items: [
    ['NBA Cup', 'Standings has an NBA Cup tab: all six groups with the official tiebreakers (head-to-head, point differential with overtime games counting as zero, points scored), wild cards marked, and the knockout bracket, projected during group play and filled in with real games in December. Cup games on the Scores page are tagged with their group.'],
    ['College bracket', 'Rankings has a Bracket tab for men\'s and women\'s: the NCAA Tournament by region plus the Final Four, and every conference tournament round by round, with live scores. Last season\'s brackets are there until this season\'s start.'],
    ['Top 25 clashes and upsets', 'College scores have a Top 25 clashes filter for ranked-vs-ranked games, and Upset tags (on cards, the ticker and alerts) when a ranked team loses to an unranked one, or to a much lower seed in March.'],
  ] },
  { id: '2026-11-03b', date: 'Nov 3', items: [
    ['Faster loading', 'Fonts now come from Fullcourt itself instead of Google, today\'s scores and standings start downloading the moment the page opens, and team logos are fetched once and reused everywhere (about half as many image downloads on a full night).'],
    ['College polish', 'Ask understands "Top 25" and polls, uses college-style answers ("The Gamecocks play next…", "leads Division I"), and has college example questions. College days only load the Top 25 games in the Pick\'em and injury panels, and saved scores work offline for college too.'],
    ['Header fit', 'The top bar now lines up with the page edges at every screen size, with or without a favorite team chip.'],
  ] },
  { id: '2026-11-03a', date: 'Nov 3', items: [
    ['College basketball', 'Tap NCAA in the league switch (or the menu on your phone) for women\'s and men\'s college hoops, with a Women | Men toggle beside it. Scores open on games with a ranked team, with every Division I game and each conference a pick away. Rankings has the AP and Coaches polls plus all 32 conference standings, Teams lists every school by conference, and games, box scores, play-by-play, win probability and team pages all work like they do for the pros.'],
  ] },
  { id: '2026-11-01d', date: 'Nov 1', items: [
    ['More sportsbooks', 'The Bet desk now pulls lines from FanDuel, ESPN BET and other books a few times a day. A new Best column shows the friendliest line and price across books, and when DraftKings hasn\'t posted a prop yet you get the real FanDuel (or other book) line instead of an estimate. The prop breakdown has a By book card to compare every book at a glance.'],
  ] },
  { id: '2026-11-01c', date: 'Nov 1', items: [
    ['Matchup card', 'Every prop breakdown now has a Matchup card: with/without numbers when a key teammate is out (his per-36 with that player on vs off the floor), game pace, rest, blowout risk, and for scoring props his shot zones against what tonight\'s defense allows there. Free data from PBPStats and ESPN.'],
    ['Minutes overlay', 'Tap MIN on the game-by-game chart to lay his minutes over every bar.'],
    ['New Bet desk flags', 'Rows now flag back-to-backs, 3 games in 4 nights, fast or slow matchups, and blowout risk for starters.'],
    ['First basket', 'Each game on the Game lines tab has a First basket section: how often each team gets the first possession and scores first, and who usually makes their first basket.'],
    ['Export to your book', 'The parlay slip has an Export button for DraftKings, FanDuel, Fanatics, Hard Rock, theScore Bet, bet365, PrizePicks and Sleeper. It copies your picks in that app\'s wording and opens it.'],
  ] },
  { id: '2026-11-01b', date: 'Nov 1', items: [
    ['New prop charts', 'The prop breakdown has a new game-by-game chart: green and red bars against your line, a dotted bar for games he sat, and L5 / L10 / L15 / Season / vs-opponent hit rates you can tap to change the range. Filter by home/away or opponent.'],
    ['Rebound and assist detail', 'Rebound bars now split offensive and defensive boards, with his share of available rebounds, and assist props show assist points, 3-point assists and at-rim assists, from PBPStats play-by-play.'],
  ] },
  { id: '2026-11-01a', date: 'Nov 1', items: [
    ['Share your bets', 'A share button on every bet card and on the parlay slip makes a clean image of the bet. On a phone it opens the share sheet; on a computer it copies the image so you can paste it straight into a chat.'],
    ['Live props', 'Once a game tips, every prop in the Bet desk shows his number so far and where he\'s pacing, green when it\'s on track and a check once it hits.'],
    ['Under the radar', 'A new Bet desk filter that shows only role players (under 15 a game) whose minutes have climbed lately, where lines tend to lag.'],
  ] },
  { id: '2026-10-31h', date: 'Oct 31', items: [
    ['Bet desk upgrades', 'Star a prop to pin it to the top and get an alert if its line moves a point or the book posts it. New DvP column (how players at his position do against tonight\'s defense), minutes-up/down and teammate-out flags, and your market and sort are remembered.'],
    ['Alt lines and compare', 'The prop breakdown now shows the DraftKings alt-line ladder with each rung\'s implied odds against his real hit rate, and a Compare picker to put two players\' last 10 games side by side.'],
    ['My bets and Record', 'Two new Bet desk tabs: My bets (record, profit, ROI, by week, leg hit rate by market, best win, closest call) and Record, which grades Fullcourt\'s top-Score props and game-line leans after the games.'],
    ['Live parlays', 'Live parlay cards now say what they still need, and you get a heads-up the moment a leg hits or misses.'],
    ['Win probability', 'Live score cards show a win-probability bar.'],
  ] },
  { id: '2026-10-31g', date: 'Oct 31', items: [
    ['Bet desk', 'A new Bets tab: today\'s DraftKings player props for every market with each player\'s hit rate on that exact line (last 5, last 10, season, vs tonight\'s opponent), averages, opponent defense and line moves, plus a Game lines view with projections. Tap a row for the full breakdown or + to track it.'],
    ['Themes', 'The palette button at the top now opens a theme menu: Midnight, Pure black, Hardwood, Forest, Paper, Clean white, Ice and more.'],
  ] },
  { id: '2026-10-31f', date: 'Oct 31', items: [
    ['Prop ideas in Ask', 'Ask "best props tonight", "Knicks game picks" or "Wembanyama props" for players who keep clearing their marks, matchup and injury notes, and how each game line compares with the teams\' scoring. Tap + to track one.'],
    ['Game log totals', 'The season game log now has a Totals row, and shooting percentages in the averages.'],
  ] },
  { id: '2026-10-31e', date: 'Oct 31', items: [
    ['Award races', 'MVP, Rookie, Defensive Player and Sixth Man races now blend sportsbook odds, the ESPN panel and staff picks from The Ringer, SI and Bleacher Report with Fullcourt\'s stats model, with stats on every row and sources listed.'],
    ['Track your bets', 'Type a bet or paste a slip screenshot into Ask to follow it live under My bets on Scores.'],
  ] },
  { id: '2026-10-31d', date: 'Oct 31', items: [
    ['Advanced stats', 'An Advanced switch on box scores (TS%, eFG%, usage, game score), team stats (ratings, pace, four factors), player splits, game logs and career stats (efficiency, shot profile, per 36), team rankings and Leaders. It remembers your choice everywhere.'],
    ['Team leaders', "Team pages show the team's top 5 in any stat. Tap Points, Rebounds, Assists, Steals, Blocks, 3-pointers, FG% or Minutes to switch."],
    ['Recent form', 'Team pages chart the last 10 games. Tap Margin, Points scored or Points allowed; tap a bar to open that game.'],
    ['Season game log', 'Player pages have an expandable log of every game this season, filterable by wins, losses, home, away, 20+ point games and double-doubles.'],
    ['Roster moves', 'A new Moves tab on Teams lists signings, trades and waivers league-wide, filterable by type and team. Team pages show their own recent moves.'],
    ['Settings', 'New Settings panel (sliders icon in the header, or the phone menu): switch off odds, Pick\'em, Who\'s out, Your players, Top scorers or the ticker, pick a theme, and reset your data.'],
    ['This week', "Every game for the next 7 days on one page, with national TV and lines. Filter to just your team."],
    ['Where to watch', 'Upcoming and live games list their channels, with links to the official ESPN, Prime Video, Peacock and League Pass pages.'],
    ['Cleanup', 'Removed leftover code from earlier features and tidied styles.'],
    ['Career stats', 'Player pages have a Career stats section: tap to expand season-by-season numbers, with playoffs and a show-all for long careers.'],
    ['Game header fits', 'Scores and team names no longer overlap at the top of a game.'],
  ] },
  { id: '2026-10-30c', date: 'Oct 30', items: [
    ['Mini scoreboard removed', 'The pop-out mini scoreboard has been taken out.'],
    ['Faster loading', 'The site now loads about 40% less up front. Extras like Ask, Compare, rankings and sharing load the first time you open them, and updates only re-download what changed.'],
    ['Big nights moved into the game', "40-point games, triple-doubles and comebacks now show inside the game (under the recap) instead of as a tag on the score cards."],
  ] },
  { id: '2026-10-29d', date: 'Oct 29', items: [
    ['Team-colored leader bars', "Bars on the Leaders page (and the MVP and Rookie races) use each player's team color."],
    ['Injured section', "Injured players sit in their own section at the bottom of the box score instead of with the bench."],
    ['Mini scoreboard', "Pop today's scores into a small window. In Chrome and Edge it stays on top of your other apps."],
    ['Your players', 'Star any player to follow their live stat line in a strip at the top of Scores.'],
    ["Who's out", "Injury report for every game on the day, in one panel on the Scores page."],
    ['Line movement', 'Arrows on game cards show how the spread and total moved since opening. Previews get a full line movement card.'],
    ["Pick'em", 'Pick the winners of each game. Picks lock at tip-off and your record and streak are tracked.'],
    ['Game recaps', 'Every finished game opens with a short summary written from the box score.'],
    ['Team rankings', 'Teams page has a Rankings tab: every team ranked in 14 stats, sortable by column.'],
    ['Copy as image', 'On a computer the share button now copies the picture, ready to paste.'],
    ["What's new", 'This list.'],
  ] },
  { id: '2026-10-29a', date: 'Oct 29 (overnight)', items: [
    ['Win probability', 'Biggest swings are marked, and you can hover the chart to read any moment.'],
    ['Play-by-play filters', 'Scoring plays only, either team, any quarter.'],
    ['Game previews', 'Win chance, last 5 games, season series and the stats where teams differ most.'],
    ['Highlights', 'ESPN clips inside finished games. They start muted.'],
    ['Officials', 'The referee crew for every game.'],
    ['Big-night badges', '40-point games, triple-doubles and big comebacks are flagged on the score cards.'],
    ['Team alerts', 'Notifications for your team at tip-off, overtime, close finishes and the final.'],
    ['Player trends', 'Last 10 games chart plus home/away and win/loss splits.'],
    ['Team calendar', 'Month view with back-to-backs and road trips marked.'],
    ['MVP and Rookie races', "Fullcourt's own estimate, under Leaders."],
    ['Home screen app', 'New icon and loading screen, and saved scores when you have no signal.'],
    ['Share images', 'Share a final score or a player card as a picture.'],
  ] },
  { id: '2026-10-28', date: 'Oct 28', items: [
    ['WNBA mode', 'Switch between NBA and WNBA from the header or the menu (shortcut L). Each league is its own mode.'],
    ['Timeouts and bonus', 'Live games show timeouts left, when a team is in the bonus, and when a timeout is on.'],
    ['Jersey numbers', 'Shown next to every player in the box score.'],
    ["Who's on the court", 'Live box scores list the five players on the floor first.'],
    ['Injuries', 'Injury report on team pages, and injured players in red at the bottom of box scores.'],
  ] },
  { id: '2026-10-27', date: 'Oct 27', items: [
    ['Tan light mode', 'Easier on the eyes than bright white.'],
    ['Back button', 'Mouse, keyboard and swipe Back close the open panel.'],
    ['Ask Fullcourt', 'Type stats questions in plain English.'],
    ['Desktop upgrades', 'Score ticker, multi-view, shot charts, game flow, search, keyboard shortcuts, favorite team, Compare and the playoff picture.'],
    ['Phone menu', 'A side menu replaces the bottom tab bar.'],
    ['Full-screen games', 'Expand any game to the whole screen.'],
    ['Shooting splits', 'Made/attempted and percentages for FG, 3PT and FT in box scores.'],
    ['Odds', 'Moneyline, spread and total on every game.'],
    ['Eastern time', "Times in ET, and the day rolls over at 4 AM so late games stay on last night's slate."],
    ['Fullcourt launched', 'Live scores, standings, teams, rosters, stats and light/dark mode.'],
  ] },
];
function openNews() {
  const sheet = openSheet("What's new");
  const seen = UPDATES.findIndex(u => u.id === lsGet(NEWS_KEY)), fresh = seen > 0 ? seen : 0; // entries added since your last visit
  sheet.body.innerHTML = `<div class="news">${UPDATES.map((u, i) => `
    <section class="news-day ${i < fresh ? 'news-fresh' : 'enter'}" style="--i:${i}">
      <div class="news-date"><span>${esc(u.date)}</span>${i === 0 ? '<em>Latest</em>' : i < fresh ? '<em>New</em>' : ''}</div>
      <ul>${u.items.map(([t, d, l]) => `<li><b>${esc(t)}</b><span>${esc(d)}${l ? ` <a href="${esc(l[1])}" target="_blank" rel="noopener">${esc(l[0])} →</a>` : ''}</span></li>`).join('')}</ul>
    </section>`).join('')}</div>`;
  if (fresh) newsIn(sheet.body);
  lsSet(NEWS_KEY, UPDATES[0].id);
  markNews();
}
// what's new since you last looked slides in, line by line, and its tag pulses; the rest arrives as before
function newsIn(root) {
  if (!canMove()) return;
  const items = $$('.news-fresh li', root).slice(0, 14), end = 120 + items.length * 60;
  items.forEach((li, n) => li.animate([{ opacity: 0, transform: 'translateX(-24px)' }, { opacity: 1, transform: 'none' }], { duration: 460, delay: 120 + n * 60, easing: 'cubic-bezier(.2,.9,.25,1)', fill: 'backwards' }));
  $$('.news-fresh .news-date em', root).forEach(e => e.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.18)', offset: .3 }, { transform: 'scale(1)', offset: .6 }, { transform: 'scale(1.1)', offset: .8 }, { transform: 'scale(1)' }], { duration: 1400, delay: end }));
  const c = 'color-mix(in oklab, var(--accent) ';
  $$('.news-fresh ul', root).forEach(u => u.animate([{ boxShadow: `0 0 0 0 ${c}0%, transparent)` }, { boxShadow: `0 0 0 2px ${c}55%, transparent)`, offset: .3 }, { boxShadow: `0 0 0 0 ${c}0%, transparent)` }], { duration: 1600, delay: end }));
}

