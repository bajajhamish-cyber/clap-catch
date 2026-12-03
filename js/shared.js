// ======================================================================
//  shared.js: game data used by BOTH the server and the website.
//  (The website has an identical copy in site/js/shared.js.)
// ======================================================================
const RULES = {
  doubleClap:      { name: "Clap x2",          type: "passive", icon: "👏👏", desc: "You must clap twice before catching (and twice for a nuke)." },
  noJuke:          { name: "No Juke",          type: "passive", icon: "🚫🎭", desc: "Space throws instantly. No charging, no faking." },
  hotPotato:       { name: "Hot Potato",       type: "passive", icon: "🥔", desc: "Hold the ball longer than 3s and you're OUT." },
  spinning:        { name: "Spinning",         type: "passive", icon: "🌀", desc: "Your aim cycles to the next player every 5s by itself. You can't control it." },
  soulsteal:       { name: "Soulsteal",        type: "passive", icon: "👻", desc: "The first player you get out each round by making them mess up a catch (no clap, drop or fireball): you steal their unused abilities (not Redo)." },
  fireball:        { name: "Fireball",         type: "ability", icon: "🔥", desc: "Right after you throw (before 35% of the way): they don't need to clap, but if they press catch they're OUT. If it lands, it's theirs: wait for their bar to show before they can throw." },
  swap:            { name: "Swap",             type: "ability", icon: "🔄", desc: "While you hold the ball: swap places with whoever threw it to you. Not while the ball's flying, or once your bar is at 50%." },
  doubleForce:     { name: "Double Force",     type: "ability", icon: "⛓️", desc: "The holder must throw to you now AND the next time they get the ball. If you're out by then, they're out. If two people are forcing you to throw to them, you have 3 seconds to Ward or for someone to use Full Counter, or you're out. The forcer can press G G G to sacrifice themselves so the holder can't pass to them." },
  antiForce:       { name: "Anti Force",       type: "ability", icon: "🛡️", desc: "The holder can't throw to you this turn. Not in 1v1, not if they're double-forced." },
  counterForce:    { name: "Counter Force",    type: "ability", icon: "🎯", desc: "Click a player: the holder must throw to them this turn (can't be you). Not allowed if a force is already on them." },
  absoluteCounter: { name: "Full Counter", type: "ability", icon: "⛔", desc: "This turn, all active abilities and any used after it don't work. Also clears double forces on whoever has the ball, and cancels a nuke." },
  ward:            { name: "Ward",             type: "ability", icon: "🔰", desc: "While you hold the ball: remove every force, counter force and anti force on you." },
  nuke:            { name: "Nuke",             type: "ability", icon: "☢️", desc: "Throw it to the middle at half speed. EVERYONE (you too) must clap before it lands or they're out. If nobody claps, the round resets and everyone comes back." },
  brace:           { name: "Brace",            type: "ability", icon: "🧱", desc: "For 3 seconds, clapping on a fake doesn't get you out." },
  speedUp:         { name: "Speed Up",         type: "ability", icon: "⏩", desc: "Use when someone else has the ball: their next throw flies 40% faster, so it's harder to clap and catch." },
  decoy:           { name: "Decoy",            type: "ability", icon: "🪞", desc: "While you hold the ball: everyone else sees your aim line pointing at the wrong person until you throw." },
  redo:            { name: "Redo",             type: "ability", icon: "💖", desc: "Once per round, come back in after you get out. Can't be stolen." },
  // ---- Titan Pack (unlocked by beating the Story boss)
  heavyBall:     { name: "Heavy Ball",      type: "ability", story: true, icon: "🪨", desc: "When someone else has the ball: it turns to stone, so their bar fills 2x slower this turn." },
  boomerang:     { name: "Boomerang",       type: "ability", story: true, icon: "🪃", desc: "While you hold the ball: your next throw comes straight back after they catch it, so they never get a turn. Be ready to clap and catch it yourself!" },
  shockwave:     { name: "Shockwave",       type: "ability", story: true, icon: "💥", desc: "When someone else has the ball: their bar empties and they can't charge for 1.5 seconds." },
  titanThrow:    { name: "Titan Throw",     type: "ability", story: true, icon: "⚡", desc: "While you hold the ball: your next throw is a fireball that flies 40% faster, and nobody can use abilities until it lands." },
  // ---- Shadow Pack (unlocked by beating the World 2 boss)
  shortFuse:     { name: "Short Fuse",      type: "ability", story: 2, icon: "🧨", desc: "When someone else has the ball: they have 4 seconds to throw it or they're OUT. Not on a heavy or stunned ball." },
  smokescreen:   { name: "Smokescreen",     type: "ability", story: 2, icon: "💨", desc: "While you hold the ball: nobody else can see your throw bar until you throw, so they can't tell when it's coming." },
  silence:       { name: "Silence",         type: "ability", story: 2, icon: "🤫", desc: "Click a player: they can't use any abilities for 2 turns." },
  eclipse:       { name: "Eclipse",         type: "ability", story: 2, icon: "🌑", desc: "Everyone else's screen goes dark for 3 seconds. They can only see a small circle of light around themselves." },

  // ---- limited packs (only sold during their event; you keep them forever). Competitive only.
  // Illusioner
  mirage:        { name: "Mirage",          type: "ability", limited: true, icon: "🌫️", desc: "For 2 turns, everyone else can't see names and every player looks the same colour." },
  wideGrip:      { name: "Wide Grip",       type: "ability", limited: true, icon: "🙌", desc: "For 2 turns, your catch zone is 2.5x bigger: you can catch the ball much earlier." },
  ghostBall:     { name: "Ghost Ball",      type: "ability", limited: true, icon: "👻", desc: "While you hold the ball: your next throw is invisible until it's 10% away from them." },
  clone:         { name: "Clone",           type: "ability", limited: true, icon: "👥", desc: "When someone else has the ball: a clone of you appears that looks exactly like you. They must throw to you or the clone. Throw to the clone and THEY'RE OUT." },
  flash:         { name: "Flash",           type: "ability", limited: true, icon: "⚡", desc: "\"FLASH INCOMING\" + a beep, then everyone else's screen goes white for 1 second." },
  // Barbaric
  quake:         { name: "Quake",           type: "ability", limited: true, icon: "🌋", desc: "Shakes everyone else's screen for 2 seconds." },
  giant:         { name: "Giant",           type: "ability", limited: true, icon: "🦍", desc: "For 1 turn you're 1.5x bigger and so is your catch zone." },
  warCry:        { name: "War Cry",         type: "ability", limited: true, icon: "📢", desc: "When someone else has the ball: their bar fills up by itself and they can't let go (in No Juke they throw straight away)." },
  bullRush:      { name: "Bull Rush",       type: "ability", limited: true, icon: "🐂", desc: "When someone else has the ball and their bar is under 60%: you charge into them, steal the ball and run back with it." },
  stampede:      { name: "Stampede",        type: "ability", limited: true, icon: "🦬", desc: "A faster Bull Rush. They also can't throw to anyone except the players right next to them for 3 turns." },
  // Angel
  blindingLight: { name: "Blinding Light",  type: "ability", limited: true, icon: "🌟", desc: "When someone else has the ball: their next throw flies 3x slower." },
  angelicScream: { name: "Angelic Scream",  type: "ability", limited: true, icon: "🔊", desc: "When the ball is flying to you (before halfway): a sound wave throws it back to the thrower from midway. They must clap and catch!" },
  fullWipe:      { name: "Full Wipe",       type: "ability", limited: true, icon: "🧽", desc: "Removes every passive rule that's on right now." },
  neutralise:    { name: "Neutralise",      type: "ability", limited: true, icon: "🚫", desc: "Costs 5 of your points. Click a player: all their abilities are used up for this round." },
  heavenlyWrath: { name: "Heavenly Wrath",  type: "ability", limited: true, icon: "⚖️", desc: "Give a player 5 of your points. Then there's a 50% chance they're OUT." },
  // Devil
  hellfire:      { name: "Hellfire",        type: "ability", limited: true, icon: "😈", desc: "While you hold the ball: your next throw leaves a wall of flame on the floor between you and whoever you throw to. For the next 2 turns, nobody can throw across it (unless they're forced to). Throw across the circle to split it. Needs 4+ players." },
  jumpScare:     { name: "Jump Scare",      type: "ability", limited: true, icon: "👹", desc: "Jump scares a random player. It could be you! Not while you hold the ball." },
  phantomThrow:  { name: "Phantom Throw",   type: "ability", limited: true, icon: "🎭", desc: "While you hold the ball: your aim line is hidden and you throw two balls. One is a see-through fake: clap for the fake and you're OUT." },
  vengeance:     { name: "Vengeance",       type: "ability", limited: true, icon: "🗡️", desc: "After you're knocked out, within 1 turn: whoever got you out is OUT too." },
  devilsDeal:    { name: "Devil's Deal",    type: "ability", limited: true, icon: "🎡", desc: "Pay a player 500 of your points. The game pauses and a wheel spins: 10% chance to steal their rarest ability FOREVER." },
};

const RARITY = {
  common:    { label: "Common",    color: "#9aa4b2" },
  uncommon:  { label: "Uncommon",  color: "#66bb6a" },       // accessories only (Weekly Shop)
  rare:      { label: "Rare",      color: "#4fc3f7" },
  legendary: { label: "Legendary", color: "#ffb300" },
  mythical:  { label: "Mythical",  color: "#ff4dff" },
  platinum:  { label: "Platinum",  color: "#b9f2ff" },
  og:        { label: "OG",        color: "#ffd740" },
  diamond:   { label: "Diamond",   color: "#7df9ff" },        // OG skins (one per player, never tradeable)
};
const RARITY_RANK = { common: 0, uncommon: 0.5, rare: 1, legendary: 2, mythical: 3, og: 3.5, platinum: 4, diamond: 5 };

const ABILITY_PACKS = {
  guardian:  { name: "Guardian Pack",  icon: "🛡️", theme: "Defence: block and cancel",
               items: [["antiForce", 45, "common"], ["brace", 40, "common"], ["ward", 14, "rare"], ["absoluteCounter", 1, "legendary"]] },
  control:   { name: "Control Pack",   icon: "⛓️", theme: "Control: tell people where to throw",
               items: [["counterForce", 45, "common"], ["speedUp", 40, "common"], ["doubleForce", 14, "rare"], ["nuke", 1, "legendary"]] },
  trickster: { name: "Trickster Pack", icon: "🃏", theme: "Tricks: swap, come back, burn",
               items: [["swap", 45, "common"], ["decoy", 40, "common"], ["redo", 14, "rare"], ["fireball", 1, "legendary"]] },
  // unlocked by beating the Story boss
  titan:     { name: "Titan Pack",     icon: "⚡", theme: "The boss's power, now yours", story: true,
               items: [["heavyBall", 45, "common"], ["boomerang", 40, "common"], ["shockwave", 14, "rare"], ["titanThrow", 1, "legendary"]] },
  // unlocked by beating the World 2 boss (the Captain)
  shadow:    { name: "Shadow Pack",    icon: "🌑", theme: "The Captain's sneaky tricks", story: 2,
               items: [["shortFuse", 45, "common"], ["smokescreen", 40, "common"], ["silence", 14, "rare"], ["eclipse", 1, "legendary"]] },
};
// Every "2 uses" ability (these Platinum ones and every Diamond one): the 2nd use is ready 2 passes (throws) after the 1st.
const TWO_USES = "2 uses each round (2 passes apart).";
// ---- Platinum: risk an ability in the Platinum tab, 10% chance it becomes its better version
const PLATINUM = {
  fireball: "They can't even clap: clapping at it is OUT too. The only way to survive is to let it land.",
  swap: "Works at any charge, not just under 50%.",
  doubleForce: TWO_USES,
  antiForce: TWO_USES,
  counterForce: TWO_USES,
  absoluteCounter: "No abilities work for 2 more turns, and everyone else's abilities are DOWNGRADED for the rest of the game (Diamond to Platinum, Platinum to normal).",
  ward: TWO_USES,
  nuke: "Everyone has 35% less time to clap.",
  brace: "Lasts 6 seconds instead of 3.",
  speedUp: "Their throw is 60% faster instead of 40%.",
  decoy: TWO_USES,
  redo: "Also works when you join a game that's already running: use it to jump straight in.",
  mirage: "Lasts 4 turns.",
  wideGrip: "3x catch zone for 3 turns.",
  ghostBall: "Invisible almost the whole way (until it's 3% away).",
  clone: TWO_USES,
  flash: "Their screens stay white for 2 seconds.",
  quake: "Shakes for 4 seconds.",
  giant: "2x bigger with a 2x catch zone, for 2 turns.",
  warCry: TWO_USES,
  bullRush: "Works until their bar is 85% full.",
  stampede: "Neighbours only for 5 turns.",
  blindingLight: "Their throw is 4x slower.",
  angelicScream: "Works until the ball is 80% of the way to you.",
  fullWipe: TWO_USES,
  neutralise: "Only costs 2 points.",
  heavenlyWrath: "75% chance they're out.",
  hellfire: "The wall lasts 3 turns.",
  jumpScare: "Never scares you.",
  phantomThrow: "Throws two fakes as well as the real ball.",
  vengeance: "Works up to 2 turns after you're out.",
  devilsDeal: "20% chance to steal instead of 10%.",
  heavyBall: "Their bar fills 3x slower instead of 2x.",
  boomerang: TWO_USES,
  shockwave: "Stuns them for 3 seconds instead of 1.5.",
  titanThrow: "Flies 55% faster instead of 40%.",
  shortFuse: "Only 3 seconds to throw.",
  smokescreen: "Hides your aim line too.",
  silence: "Lasts 3 turns.",
  eclipse: "Lasts 5 seconds.",
};
const PLAT_TWO_USES = ["boomerang", "doubleForce", "antiForce", "counterForce", "ward", "decoy", "clone", "warCry", "fullWipe"];

Object.keys(PLATINUM).forEach(id => {
  const b = RULES[id];
  RULES["plat_" + id] = { name: "Platinum " + b.name, type: "ability", platinum: true, base: id, limited: b.limited, icon: b.icon, desc: b.desc + " PLATINUM: " + PLATINUM[id] };
});
const PLAT_CHANCE = 0.1;
// ---- Diamond (Platinum tab): risk a Platinum ability. 20% it becomes Diamond, 80% it drops back to the normal ability.
// Platinum ones that were "something unique" get 2 uses each round as Diamond.
// Platinum ones that were already "2 uses each round" get something new as Diamond (and keep 2 uses).
const DIAMOND_CHANCE = 0.2;
const DIAMOND_UNIQUE = {
  doubleForce: "They must throw to you the next 3 times instead of 2.",
  antiForce: "Also braces you: fakes can't get you for 3 seconds.",
  counterForce: "The throw you force is also 40% faster.",
  ward: "Also lifts any Silence on you and braces you against fakes for 3 seconds.",
  decoy: "Also hides your throw bar (like Smokescreen).",
  clone: "Their bar also fills 2x slower while they decide.",
  warCry: "Also makes their panicked throw 40% faster.",
  fullWipe: "Also wipes every force in play (Double, Counter and Anti Force).",
  boomerang: "Your throw is also invisible (like Ghost Ball).",
};
const DIAMOND = {};
Object.keys(PLATINUM).forEach(id => {
  DIAMOND[id] = PLAT_TWO_USES.includes(id) ? DIAMOND_UNIQUE[id] + " Still " + TWO_USES : PLATINUM[id] + " And " + TWO_USES;
  const b = RULES[id];
  RULES["dia_" + id] = { name: "Diamond " + b.name, type: "ability", platinum: true, diamond: true, base: id, limited: b.limited, icon: b.icon, desc: b.desc + " DIAMOND: " + DIAMOND[id] };
});

// ---- Story mode: World 1 (levels 1-10) and World 2 (levels 11-20, switched on by the admin)
const SK_MOVE = "<b>W</b>/<b>S</b>";
const STORY_LEVELS = [
  // ---------------- World 1: get your power back
  { world: 1, name: "Warm Up", icon: "🌱", title: "Level 1: Warm Up",
    text: "Someone stole your full power and gave it to the boss. First, get back into shape: beat <b>3 easy bots</b> in a normal game. Clap with <b>B</b>, catch with <b>Space</b>." },
  { world: 1, name: "Two Lanes", icon: "↕️", title: "Level 2: Two Lanes",
    text: `New move! You stand on the left, the enemy on the right. Press ${SK_MOVE} to move up and down between the <b>white dots</b>. The enemy throws to one of them: get there, <b>clap</b>, then <b>catch</b>. No fakes here. Catch <b>8 in a row</b>, then throw it back with <b>Space</b>.` },
  { world: 1, name: "Dodge!", icon: "🔴", title: "Level 3: Dodge!",
    text: `Watch out for <b>dodgeballs</b>: red with a white outline. <b>Don't catch them, get out of their lane</b> with ${SK_MOVE}. Now there are 3 lanes. Survive the waves, then catch the normal ball, press <b>T</b> to turn it into a dodgeball and <b>Space</b> to throw it.` },
  { world: 1, name: "Turn the Tables", icon: "🎯", title: "Level 4: Turn the Tables",
    text: "Now <b>you</b> have the ball. The enemy moves between 2 lanes to a rhythm. Aim at a lane with <b>A</b>/<b>D</b> and throw a dodgeball with <b>Space</b>. Time it so they're in that lane when it gets there. You have <b>3 balls</b>." },
  { world: 1, name: "Crossfire", icon: "⚔️", title: "Level 5: Crossfire",
    text: `Two enemies, one on each side, both throwing dodgeballs at you. Keep dodging with ${SK_MOVE}. Sometimes one throws a <b>normal ball</b>: clap and catch it. Then aim at one of the enemy lanes with <b>A</b>/<b>D</b> and throw with <b>Space</b>. Hit both enemies to win.` },
  { world: 1, name: "Quick Hands", icon: "✋", title: "Level 6: Quick Hands",
    text: "The boss's guard has been training. Now there are <b>3 lanes</b> and the balls are faster. Clap and catch <b>10 in a row</b>, then throw it back with <b>Space</b>." },
  { world: 1, name: "Dodge Storm", icon: "🌪️", title: "Level 7: Dodge Storm",
    text: `<b>4 lanes</b> and up to <b>3 dodgeballs</b> at once. Find the safe lane with ${SK_MOVE}. Survive every wave, then catch the normal ball, press <b>T</b> and throw it back.` },
  { world: 1, name: "Moving Target", icon: "🏃", title: "Level 8: Moving Target",
    text: "The guard moves between <b>3 lanes</b>, and faster. Aim with <b>A</b>/<b>D</b> and throw with <b>Space</b>. You have <b>3 balls</b> to hit them." },
  { world: 1, name: "Twin Trouble", icon: "👯", title: "Level 9: Twin Trouble",
    text: `The twins are back, and they've got faster. You have <b>4 lanes</b> to dodge in with ${SK_MOVE}. Catch their normal balls and hit both twins to reach the boss.` },
  { world: 1, name: "The Boss", icon: "👹", title: "Level 10: The Boss",
    text: "The boss has your full power. Dodge waves of 1, 2, 3, then 4 dodgeballs across <b>5 lanes</b>. At the end, he throws normal balls in the only safe lane: <b>clap and catch</b> each one and it flies back as a dodgeball. Hit him <b>5 times</b> to win! If he gets you, you start again from wave 1." },
  // ---------------- World 2: the Shadow League
  { world: 2, name: "New Rivals", icon: "🌒", title: "Level 11: New Rivals",
    text: "With your power back, you find out the boss was only following orders from <b>the Captain</b> of the Shadow League. Their players want a game: beat <b>3 bots</b> (1 medium, 2 hard) in a normal game." },
  { world: 2, name: "Shadow Lanes", icon: "🌑", title: "Level 12: Shadow Lanes",
    text: "A Shadow League thrower blocks the way. <b>3 lanes</b>, faster balls. Clap and catch <b>12 in a row</b>, then throw it back." },
  { world: 2, name: "Night Dodge", icon: "🌃", title: "Level 13: Night Dodge",
    text: `<b>4 lanes</b> of fast dodgeballs. Move with ${SK_MOVE}, survive every wave, then catch the normal ball, press <b>T</b> and throw it back.` },
  { world: 2, name: "Slippery", icon: "🦎", title: "Level 14: Slippery",
    text: "This one is quick: <b>3 lanes</b>, and they barely stop. Aim with <b>A</b>/<b>D</b> and throw with <b>Space</b>. <b>3 balls</b>." },
  { world: 2, name: "Ambush", icon: "🪤", title: "Level 15: Ambush",
    text: `The Shadow Twins attack from both sides. <b>4 lanes</b>, faster dodgeballs. Catch their normal balls and hit both twins.` },
  { world: 2, name: "Rapid Fire", icon: "💨", title: "Level 16: Rapid Fire",
    text: "<b>4 lanes</b> and the fastest balls yet. Clap and catch <b>12 in a row</b>, then throw it back." },
  { world: 2, name: "Blackout Storm", icon: "⛈️", title: "Level 17: Blackout Storm",
    text: `<b>5 lanes</b> and up to <b>4 dodgeballs</b> at once. Survive every wave, then catch the normal ball, press <b>T</b> and throw it back.` },
  { world: 2, name: "Sharpshooter", icon: "🏹", title: "Level 18: Sharpshooter",
    text: "The Captain's guard moves between <b>4 lanes</b>. You have <b>4 balls</b> to hit them. Aim with <b>A</b>/<b>D</b>, throw with <b>Space</b>." },
  { world: 2, name: "The Captain's Guard", icon: "🛡️", title: "Level 19: The Captain's Guard",
    text: `The last two guards, from both sides, as fast as they get. <b>5 lanes</b> to dodge in. Hit both of them and the Captain has nowhere left to hide.` },
  { world: 2, name: "The Captain", icon: "🦹", title: "Level 20: The Captain",
    text: "The leader of the Shadow League. Dodge waves of up to <b>5 dodgeballs</b> across <b>6 lanes</b>. At the end, catch his normal balls to send them back. Hit him <b>7 times</b> to win! If he gets you, you start again from wave 1." },
  // ---------------- World 3: the Founder (only after the update is switched on).
  { world: 3, name: "The Founders' Trial", icon: "🏛️", title: "Level 21: The Founders' Trial",
    text: "The Shadow League was started by someone: <b>the Founder</b>. To get an audience, beat <b>3 bots</b> (1 hard, 2 medium) in a normal game." },
  { world: 3, name: "Iron Hands", icon: "🧤", title: "Level 22: Iron Hands",
    text: `<b>5 lanes</b> and up to <b>3 dodgeballs</b> at once. Every dodgeball is a <b>curve ball</b>: it heads for one lane, then <b>turns into another early in its flight</b>. Watch where it ends up, not where it starts. Move with ${SK_MOVE}, survive every wave, then catch the normal ball, press <b>T</b> and throw it back.` },
  { world: 3, name: "Hailstorm", icon: "🌨️", title: "Level 23: Hailstorm",
    text: "<b>4 lanes</b>, and every ball is a <b>ghost ball</b>: it vanishes partway and only shows again just before it reaches you. Remember which lane it was heading for. Clap and catch <b>10 in a row</b>, then throw it back with <b>Space</b>." },
  { world: 3, name: "Blur", icon: "👤", title: "Level 24: Blur",
    text: `<b>6 lanes</b> and every dodgeball is a <b>bomb</b>: it hits its lane <b>and the lane on each side</b>, so 3 lanes at once. Up to <b>2 bombs</b> at a time, but there is always one safe lane. Stay well clear with ${SK_MOVE}, survive every wave, then catch the normal ball, press <b>T</b> and throw it back.` },
  { world: 3, name: "Pincer", icon: "🦂", title: "Level 25: Pincer",
    text: `<b>5 lanes</b> and the dodgeballs <b>split in two</b> partway through their flight, so one ball can end up in two lanes. Watch both halves and find the lane that's still safe with ${SK_MOVE}. Survive every wave, then catch the normal ball, press <b>T</b> and throw it back.` },
  { world: 3, name: "No Mercy", icon: "🔩", title: "Level 26: No Mercy",
    text: "The guard moves between <b>4 lanes</b> and now has a <b>shield</b> that's only down for a moment. Time your throw so it lands when the shield is down <b>and</b> he's in that lane. Aim with <b>A</b>/<b>D</b>, throw with <b>Space</b>. You have <b>6 balls</b>." },
  { world: 3, name: "Avalanche", icon: "🏔️", title: "Level 27: Avalanche",
    text: `<b>6 lanes</b> and up to <b>4 dodgeballs</b> at once, now a mix of <b>curve balls</b>, <b>ghost balls</b> and <b>bombs</b>. There's always one safe lane: find it with ${SK_MOVE}. Survive every wave, then catch the normal ball, press <b>T</b> and throw it back.` },
  { world: 3, name: "Phantom Guard", icon: "🎯", title: "Level 28: Phantom Guard",
    text: `Two <b>Trick Twins</b> attack from both sides across <b>5 lanes</b>. Some of their dodgeballs <b>curve</b>, and the normal balls they throw are <b>ghost balls</b>: clap and catch them. Then aim with <b>A</b>/<b>D</b>, throw with <b>Space</b>, and hit both twins.` },
  { world: 3, name: "Last Line", icon: "🧱", title: "Level 29: Last Line",
    text: "<b>5 lanes</b>, fast balls, and every ball is a <b>curve ball</b>: it heads for one lane, then turns into another. Be in the lane it ends up in. Clap and catch <b>12 in a row</b>, then throw it back with <b>Space</b>." },
  { world: 3, name: "The Founder", icon: "🗝️", title: "Level 30: The Founder",
    text: `The one who started it all. Dodge waves of up to <b>6 dodgeballs</b> across <b>7 lanes</b>, in <b>3 phases</b>: plain balls first, then <b>curve balls</b>, then <b>bombs, ghosts and curves</b> all mixed. At the end, he throws normal balls in the only safe lane: clap and catch them to send them back. Hit him <b>9 times</b> to win! If he gets you, you start again from wave 1.` },
  // ---------------- World 4: "you" (off until bajajhamish switches it on)
  { world: 4, name: "Strange Signal", icon: "📡", title: "Level 31: Strange Signal",
    text: `With the Founder gone, something else is in the game. Something that calls itself <b>you</b>. <b>5 lanes</b> of dodgeballs, and some are <b>glitched</b>: they flicker and leave fake copies of themselves in other lanes. Only the solid one is real. Survive every wave with ${SK_MOVE}, then catch the normal ball, press <b>T</b> and throw it back.` },
  { world: 4, name: "Wrong Way", icon: "🔄", title: "Level 32: Wrong Way",
    text: "you has learned how to <b>flip your controls</b>. Every few seconds, up becomes down and down becomes up for a while. A warning flashes first. <b>4 lanes</b>: clap and catch <b>10 in a row</b>, then throw it back." },
  { world: 4, name: "Deleted", icon: "🗑️", title: "Level 33: Deleted",
    text: `you starts <b>deleting lanes</b>. A lane flashes red, then it's gone for a few seconds: be in it when it goes and you're out, and you can't move into it while it's gone. <b>6 lanes</b> of dodgeballs. Survive every wave with ${SK_MOVE}, then catch the normal ball, press <b>T</b> and throw it back.` },
  { world: 4, name: "Is It Real?", icon: "❓", title: "Level 34: Is It Real?",
    text: `Some dodgeballs are <b>fakes</b>: they look real until most of the way, then vanish. You can't tell which until late, but there's always a lane that's safe from real <b>and</b> fake balls. <b>6 lanes</b>. Survive every wave, then catch the normal ball, press <b>T</b> and throw it back.` },
  { world: 4, name: "Firewall", icon: "🔥", title: "Level 35: Firewall",
    text: "you hides behind a <b>firewall</b> (a shield that's only down for a moment) and moves between <b>4 lanes</b>. And your aim controls <b>flip</b> now and then too. Aim with <b>A</b>/<b>D</b>, throw with <b>Space</b>. You have <b>6 balls</b>." },
  { world: 4, name: "Corrupted", icon: "👾", title: "Level 36: Corrupted",
    text: `Two copies of you attack from both sides across <b>5 lanes</b>, with <b>glitched</b> and <b>fake</b> dodgeballs. Catch their normal balls, then aim with <b>A</b>/<b>D</b>, throw with <b>Space</b>, and hit both copies.` },
  { world: 4, name: "Upside Down", icon: "🙃", title: "Level 37: Upside Down",
    text: `<b>Curve balls</b> and <b>flipped controls</b> together. <b>5 lanes</b>, up to <b>3 dodgeballs</b>. Survive every wave, then catch the normal ball, press <b>T</b> and throw it back.` },
  { world: 4, name: "Low Memory", icon: "💾", title: "Level 38: Low Memory",
    text: "<b>5 lanes</b>, <b>ghost balls</b>, and lanes keep getting <b>deleted</b>. The ball is never thrown into a deleted lane. Clap and catch <b>12 in a row</b>, then throw it back." },
  { world: 4, name: "Overclock", icon: "⚡", title: "Level 39: Overclock",
    text: `Everything at once: <b>7 lanes</b>, up to <b>5 dodgeballs</b>, curve balls, ghosts, bombs, glitches, fakes and deleted lanes, for <b>12 waves</b>. There's always one safe lane. Survive, then catch the normal ball, press <b>T</b> and throw it back.` },
  { world: 4, name: "you", icon: "🤖", title: "Level 40: you",
    text: `<b>you</b> has become sentient, and it wants to be the one playing. This is the hardest fight in the game: <b>40 waves</b> across <b>7 lanes</b> in <b>4 phases</b>. Glitches and fakes, then flipped controls, then deleted lanes and bombs, then… something goes very wrong. Don't close the game. At the end, catch its normal balls to send them back. Hit it <b>12 times</b> to win! The first time it gets you, it catches you and you carry on (<b>1 extra life</b> each try). If it gets you again, you start from wave 1.` },
];
const STORY_W1 = 10, STORY_W2 = 20, STORY_W3 = 30, STORY_W4 = 40, STORY_VERSION = 3;   // 3: the reset also re-locks the story packs
const STORY_BOTS = { 1: ["easy", "easy", "easy"], 11: ["medium", "hard", "hard"], 21: ["hard", "medium", "medium"] };   // levels that are normal games against bots

// limited packs: only in the shop while their event is on
const LIMITED_PACKS = {
  illusioner: { name: "Illusioner Pack", icon: "🎩", kind: "ability", cost: 150, theme: "Tricks of the eye",
                items: [["mirage", 44.9, "common"], ["wideGrip", 40, "common"], ["ghostBall", 14, "rare"], ["clone", 1, "legendary"], ["flash", 0.1, "mythical"]] },
  barbaric:   { name: "Barbaric Pack", icon: "🪓", kind: "ability", cost: 150, theme: "Brute force",
                items: [["quake", 44.9, "common"], ["giant", 40, "common"], ["warCry", 14, "rare"], ["bullRush", 1, "legendary"], ["stampede", 0.1, "mythical"]] },
  angel:      { name: "Angel Pack", icon: "😇", kind: "ability", cost: 200, theme: "Holy powers",
                items: [["blindingLight", 44.95, "common"], ["angelicScream", 40, "common"], ["fullWipe", 14, "rare"], ["neutralise", 1, "legendary"], ["heavenlyWrath", 0.05, "mythical"]] },
  devil:      { name: "Devil Pack", icon: "😈", kind: "ability", cost: 200, theme: "Dirty tricks",
                items: [["hellfire", 44.95, "common"], ["jumpScare", 40, "common"], ["phantomThrow", 14, "rare"], ["vengeance", 1, "legendary"], ["devilsDeal", 0.05, "mythical"]] },
  legendary:  { name: "Legendary Skin Pack", icon: "💎", kind: "skin", cost: 500, theme: "The rarest looks",
                items: [["brown", 60, "common"], ["gold", 5, "legendary"], ["rainbow", 5, "legendary"], ["lava", 5, "legendary"], ["blackHole", 5, "legendary"],
                        ["sprinkles", 5, "legendary"], ["glitch", 5, "legendary"], ["mage", 3, "mythical"], ["barbarian", 3, "mythical"], ["angel", 2, "mythical"], ["devil", 2, "mythical"]] },
};
// limited-time events (the admin turns one on, with a timer)
const EVENTS = {
  golden:     { name: "Golden Games",  icon: "🏆", desc: "Everything turns gold. 2x points for wins and getting people out. 1 in 10,000 wins gives a FREE legendary ability (Fireball, Full Counter or Nuke). If your game has one, the ball glows rainbow!" },
  lucky:      { name: "Lucky Event",   icon: "🍀", desc: "Every legendary and mythical item is 1.5% more likely in every pack." },
  bounty:     { name: "Bounty Hunt",   icon: "🎯", desc: "Every round one random player wears a 💰 bounty. Get them out for +25 extra points (Find a match and High Risk)." },
  blackout:   { name: "Blackout",      icon: "🌑", desc: "The lights go out. You only see the glowing players and ball, and aim lines stay hidden until the bar is half full." },
  illusioner: { name: "Illusioner Pack", icon: "🎩", pack: "illusioner", desc: "The Illusioner Pack is in the shop (⭐ 150). It leaves when the event ends; what you get is yours forever." },
  barbaric:   { name: "Barbaric Pack",   icon: "🪓", pack: "barbaric",   desc: "The Barbaric Pack is in the shop (⭐ 150). It leaves when the event ends; what you get is yours forever." },
  angel:      { name: "Angel Pack",      icon: "😇", pack: "angel",      desc: "The Angel Pack is in the shop (⭐ 200). It leaves when the event ends; what you get is yours forever." },
  devil:      { name: "Devil Pack",      icon: "😈", pack: "devil",      desc: "The Devil Pack is in the shop (⭐ 200). It leaves when the event ends; what you get is yours forever." },
  legendary:  { name: "Legendary Skins", icon: "💎", pack: "legendary",  desc: "The Legendary Skin Pack is in the shop (⭐ 500). It leaves when the event ends; what you get is yours forever." },
};
const GOLDEN_JACKPOT = 1 / 10000;
const JACKPOT_PRIZES = ["fireball", "absoluteCounter", "nuke"];
// Bonus Star: one pops up for everyone at the same moment, once every 10 minutes, for 60 seconds.
// The exact moment inside each 10 minutes is different every time (but the same for everybody).
// what a Bonus Star gives: points, or "x2:<minutes>" = double points from games for that long (they add up)
const STAR = { EVERY: 10 * 60 * 1000, SHOW: 60 * 1000, ODDS: [[5, 50], [10, 21], ["x2:5", 15], ["x2:10", 8], [25, 5], ["x2:60", 1]] };
const starBoost = r => typeof r === "string" && /^x2:\d+$/.test(r) ? +r.slice(3) : 0;       // minutes of 2x points (0 = it's points)
function starAt(w) { const h = Math.imul((w ^ 0x5bd1e995) >>> 0, 2654435761) >>> 0; return w * STAR.EVERY + (h % 540) * 1000; }
function starReward(r) { let x = r * 100; for (const [n, pct] of STAR.ODDS) { if ((x -= pct) < 0) return n; } return STAR.ODDS[0][0]; }
// Lucky event: every legendary/mythical item +1.5%, taken from the most common item
function luckyOdds(items) {
  const out = items.map(it => it.slice());
  const boosted = out.filter(it => it[2] === "legendary" || it[2] === "mythical");
  if (!boosted.length) return out;
  const top = out.reduce((a, b) => (b[1] > a[1] ? b : a));
  boosted.forEach(it => { it[1] = +(it[1] + 1.5).toFixed(2); });
  top[1] = +(top[1] - 1.5 * boosted.length).toFixed(2);
  return out;
}
function abilityRarity(id) {
  if (id && id.startsWith("plat_")) return "platinum";
  if (id && id.startsWith("dia_")) return "diamond";
  for (const p of [...Object.values(ABILITY_PACKS), ...Object.values(LIMITED_PACKS)]) if (p.kind !== "skin") for (const [a, , r] of p.items) if (a === id) return r;
  return "common";
}

const SKIN_ODDS = [["common", 65], ["rare", 28], ["legendary", 7]];
const SKIN_PACKS = {
  classic: { name: "Classic Pack", icon: "🎨", skins: ["mint", "sunset", "gold"] },
  neon:    { name: "Neon Pack",    icon: "💡", skins: ["neonPink", "neonCyan", "rainbow"] },
  nature:  { name: "Nature Pack",  icon: "🌿", skins: ["leaf", "ocean", "lava"] },
  space:   { name: "Space Pack",   icon: "🌌", skins: ["moon", "galaxy", "blackHole"] },
  candy:   { name: "Candy Pack",   icon: "🍬", skins: ["candyStripe", "cookie", "sprinkles"] },
  tech:    { name: "Tech Pack",    icon: "💾", skins: ["circuit", "checker", "glitch"] },
  // unlocked by beating the Story boss
  storm:   { name: "Storm Pack",   icon: "⛈️", skins: ["rain", "lightning", "tornado"], story: true },
  royal:   { name: "Royal Pack",   icon: "👑", skins: ["velvet", "crown", "dragon"], story: true },
  stone:   { name: "Stone Pack",   icon: "🗿", skins: ["pebble", "crystal", "titanCore"], story: true },
};
const EXTRA_SKINS = { brown: "common", mage: "mythical", barbarian: "mythical", angel: "mythical", devil: "mythical" };   // Legendary Skin Pack only
const SKIN_IDS = [].concat(...Object.values(SKIN_PACKS).map(p => p.skins), Object.keys(EXTRA_SKINS), ["creator_c", "creator_r", "creator_l"]);
function skinRarity(id) {
  if (EXTRA_SKINS[id]) return EXTRA_SKINS[id];
  if (id === "creator_c") return "common"; if (id === "creator_r") return "rare"; if (id === "creator_l") return "legendary";
  for (const p of Object.values(SKIN_PACKS)) { const i = p.skins.indexOf(id); if (i >= 0) return SKIN_ODDS[i][0]; }
  return "common";
}

// ---- Weekly accessory shop (unlocked by beating World 3; only after the update is switched on)
// slot: where it goes on your character. Only one per slot can be worn at a time.
const ACCESSORIES = {
  pulse:     { name: "Pulse Ring",     rarity: "common",    slot: "aura",      desc: "A ring that pulses out from your character." },
  wave:      { name: "Wave",           rarity: "common",    slot: "aura",      desc: "A shine that sweeps from the top of your character to the bottom." },
  shake:     { name: "Jitter",         rarity: "common",    slot: "motion",    desc: "Your character shakes slightly all the time." },
  shades:    { name: "Sunglasses",     rarity: "uncommon",  slot: "face",      desc: "A pair of sunglasses." },
  fade:      { name: "Fade Out",       rarity: "uncommon",  slot: "death",     desc: "When you're out, you fade away." },
  tophat:    { name: "Top Hat",        rarity: "uncommon",  slot: "hat",       desc: "A tall black top hat." },
  smiley:    { name: "Smiley",         rarity: "uncommon",  slot: "face",      desc: "A hand-drawn smiley face." },
  split:     { name: "Split",          rarity: "rare",      slot: "death",     desc: "When you're out, you split in half and fall off." },
  cap:       { name: "Cap",            rarity: "rare",      slot: "hat",       desc: "A cap. Pick its colour in your inventory." },
  fill:      { name: "Fill Up",        rarity: "rare",      slot: "charge",    desc: "Red liquid fills your character from the bottom while you charge a throw, in time with your bar." },
  bluewall:  { name: "Blue Wallpaper", rarity: "rare",      slot: "wallpaper", desc: "A blue background for your game screen." },
  explode:   { name: "Explosion",      rarity: "legendary", slot: "death",     desc: "When you're out, you explode." },
  backpack:  { name: "Backpack",       rarity: "legendary", slot: "gear",      desc: "Lets you equip 4 abilities at a time instead of 3." },
  lightning: { name: "Lightning Strike", rarity: "legendary", slot: "kill",    desc: "When you get someone out, lightning strikes them before their own out animation." },
};
const ACC_ODDS = [["common", 60], ["uncommon", 25], ["rare", 14], ["legendary", 1]];
const ACC_PRICE = { common: 120, uncommon: 250, rare: 500, legendary: 1500 };
const CAP_COLORS = ["#e53935", "#1e88e5", "#43a047", "#fdd835", "#8e24aa", "#fb8c00", "#212121", "#f5f5f5"];
const WEEKLY = { SLOTS: 3, REFRESH_POOL: 12500, MIN_CHIP: 10 };
// Creator Pack: 3 skins made by friends. The admin uploads the pictures. Unlocked by beating World 3.
const CREATOR_SKINS = ["creator_c", "creator_r", "creator_l"];
const CREATOR_PACK = { name: "Creator Pack", cost: 300, items: [["creator_c", 60, "common"], ["creator_r", 32, "rare"], ["creator_l", 8, "legendary"]] };

// ---- OG skins: one special skin each for these players (bajajhamish uploads the pictures)
const OG = { USERS: ["dooomm", "kythor", "cookie_clicker", "imsmaat"], GAMES: 50, WINS: 10, COST: 1000 };
// ---- Announcements (admin panel). Temp ones last 10 seconds; long ones get their own tab until their timer ends or the admin stops them.
// kythor unlocks the Announcements tab with a quest: the OG skin quest, but twice the wins.
const ANN = { TEMP_MS: 10000, TEMP_MAX: 200, TITLE_MAX: 60, LONG_MAX: 1500, MAX_LONG: 5, MIN_MINUTES: 1, MAX_MINUTES: 60 * 24 * 30, GAMES: 50, WINS: 20, COST: 1000 };
// ---- Boss Rush (rogue-like): beat boss after boss; every level is harder. Needs World 3 beaten.
const ROGUE = { MAX: 250 };
// Boss Rush: pay to carry on from the level you died on. Levels 1-5: 100, 6-10: 1,000, 11-20: 1,100, 21-30: 1,200, then +100 every 10 levels
function rogueContinueCost(level) {
  const L = Math.max(1, Math.floor(+level || 1));
  return L <= 5 ? 100 : L <= 10 ? 1000 : 1100 + 100 * Math.floor((L - 11) / 10);
}
function rogueReward(level) {             // points for beating a boss: 5 each, every 10th 50, every 100th 1000, level 250 10000 (the biggest one only)
  if (level >= 250 && level % 250 === 0) return 10000;
  if (level % 100 === 0) return 1000;
  if (level % 10 === 0) return 50;
  return 5;
}
// the boss for a Boss Rush level. 1 = the World 1 boss, 30 = the Captain, 60 = the Founder,
// 100 = close to impossible, and it keeps getting worse up to 250.
function rogueLevel(L) {
  const K = [   // level, lanes, most balls at once, speed (lower = faster), health, waves, curveball %, ghost %, bomb %
    [1,   5, 4, 1.00, 3, 10, 0,    0,    0],
    [30,  6, 5, 0.90, 5, 14, 0.10, 0,    0],
    [60,  7, 6, 0.82, 7, 18, 0.30, 0.15, 0.10],
    [100, 7, 6, 0.50, 9, 24, 0.60, 0.40, 0.25],
    [250, 7, 6, 0.27, 12, 30, 0.90, 0.70, 0.40],
  ];
  L = Math.max(1, Math.min(ROGUE.MAX, Math.floor(L)));
  let i = 0; while (i < K.length - 2 && L > K[i + 1][0]) i++;
  const [a, b] = [K[i], K[i + 1]], f = (L - a[0]) / (b[0] - a[0]), mix = j => a[j] + (b[j] - a[j]) * f;
  return {
    lanes: Math.round(mix(1)), maxBalls: Math.round(mix(2)), speed: +mix(3).toFixed(3), hp: Math.round(mix(4)), waves: Math.round(mix(5)),
    curve: +mix(6).toFixed(3), ghost: +mix(7).toFixed(3), bomb: +mix(8).toFixed(3),
    slow: L >= 100 ? 1 : L <= 60 ? 1.25 : 1.25 - 0.25 * (L - 60) / 40,     // big waves come a bit slower early on; not any more by level 100
  };
}

const ECON = {
  START_POINTS: 0, PACK_COST: 50, SKIN_PACK_COST: 100, TRADE_COST: 5,
  WIN_POINTS: 25, ELIM_POINTS: 5, RISK_MIN_STAKE: 5, BAN_MS: 30 * 60 * 1000,
  TEAM_STREAK: 3, TEAM_COOLDOWN: 3, BOUNTY_POINTS: 25, NEUTRALISE_COST: 5, WRATH_COST: 5, DEAL_COST: 500, BOARD_SLOTS: 100, POOL_MIN: 10, POOL_BACK: 0.5, POOL_BONUS: 1000, PLAT_INSURE: 1500, DIA_INSURE: 3000, TUTORIAL_VERSION: 4, PLACE_POINTS: [20, 15, 10, 5], STORY_POINTS: 20, BOARD_SLOT_COST: 100, WHATS_NEW: 8, ADMIN_USERNAME: "bajajhamish", HELPER_USERNAME: "kythor", MAX_PLAYERS: 6,
};

// ---- Level up system. Everyone starts at level 1. Each level has 3 quests; finish all 3, press Level Up.
// Quests get harder every level. No quest ever asks you to spend points directly.
// Level 10 matches the OG skin quest in size: play 50 games, win 10 matchmade Competitive games, open 20 packs (1000 points' worth).
// Level 20 needs a Mythical item traded away; levels 30, 40, 50 need more. Levels 25, 35, 45 need a Mythical pulled from a pack.
// A level never has more than one Mythical quest. Some levels have one-off quests (beat a Story level, win a High Risk game...).
// Level 50 is the last level with its own quests: after that every level repeats the level 50 quests, 15% harder each level.
const LEVEL = { MAX_UNIQUE: 50, GROWTH: 1.15 };
const LEVEL_STATS = {
  play:      { stat: "games",      base: 50,   min: 3,   w: 1,   icon: "🎮", text: n => `Play ${n} games` },
  compWin:   { stat: "compWins",   base: 10,   min: 1,   w: 1,   icon: "🏆", text: n => `Win ${n} matchmade Competitive game${n === 1 ? "" : "s"}` },
  elim:      { stat: "elims",      base: 40,   min: 5,   w: 1,   icon: "💥", text: n => `Get ${n} players out` },
  packs:     { stat: "packs",      base: 20,   min: 2,   w: 1,   icon: "🎁", text: n => `Open ${n} packs` },
  trade:     { stat: "trades",     base: 5,    min: 1,   w: 1,   icon: "🔁", text: n => `Complete ${n} trade${n === 1 ? "" : "s"} with other players` },
  hardWin:   { stat: "hardWins",   base: 8,    min: 1,   w: 1,   icon: "🤖", text: n => `Win ${n} Hard Bot Grind round${n === 1 ? "" : "s"}` },
  riskWin:   { stat: "riskWins",   base: 3,    min: 1,   w: 1,   icon: "🎲", text: n => `Win ${n} High Risk game${n === 1 ? "" : "s"}` },
  rares:     { stat: "rares",      base: 5,    min: 1,   w: 1,   icon: "💠", text: n => `Get ${n} Rare or better item${n === 1 ? "" : "s"} from packs` },
  superWin:  { stat: "superWins",  base: 5,    min: 1,   w: 1,   icon: "🤖", text: n => `Win ${n} Super Hard Bot Grind round${n === 1 ? "" : "s"}` },
  legends:   { stat: "legends",    base: 1,    min: 1,   w: 0.5, icon: "🌟", text: n => `Get ${n} Legendary or better item${n === 1 ? "" : "s"} from packs` },
  plat:      { stat: "plats",      base: 1,    min: 1,   w: 0.5, icon: "💎", text: n => `Make ${n} Platinum abilit${n === 1 ? "y" : "ies"}` },
  mythTrade: { stat: "mythTrades", base: 1,    min: 1,   w: 1,   icon: "🔮", text: n => `Trade away ${n} Mythical item${n === 1 ? "" : "s"}` },
  mythPull:  { stat: "mythPulls",  base: 1,    min: 1,   w: 1,   icon: "🔮", text: n => `Get ${n} Mythical item${n === 1 ? "" : "s"} from a pack` },
};
// one-off Story quests (checked against your beaten levels, not counted from the start of the level)
const LEVEL_STORY = { 5: [5, "Crossfire"], 8: [8, "Moving Target"], 15: [10, "The Boss"] };   // level -> [story level, its name]
function levelNice(n) { return n >= 1000 ? Math.round(n / 50) * 50 : n >= 100 ? Math.round(n / 5) * 5 : Math.round(n); }
// the 3 quests for a level: [{ id, stat, target, text, icon, abs }]
function levelQuests(L) {
  L = Math.max(1, Math.floor(+L || 1));
  const e = Math.min(L, LEVEL.MAX_UNIQUE), extra = L > LEVEL.MAX_UNIQUE ? Math.pow(LEVEL.GROWTH, L - LEVEL.MAX_UNIQUE) : 1;
  const f = Math.max(0.2, Math.pow(e / 10, 1.2)) * extra;     // difficulty: 1.0 at level 10
  let ids;
  if (e === 10) ids = ["play", "compWin", "packs"];
  else if (e === 20) ids = ["compWin", "riskWin", "mythTrade"];
  else {
    const g1 = ["play", "compWin", "elim"][e % 3];
    const o2 = ["packs"]; if (e >= 3) o2.push("hardWin"); if (e >= 6) o2.push("trade"); if (e >= 8) o2.push("riskWin");
    const g2 = o2[(e + 1) % o2.length];
    const o3 = ["rares"]; if (e >= 6) o3.push("superWin"); if (e >= 12) o3.push("legends"); if (e >= 16) o3.push("plat");
    let g3 = o3[e % o3.length];
    if (e >= 30 && e % 10 === 0) g3 = "mythTrade";
    else if (e >= 25 && e % 10 === 5) g3 = "mythPull";
    ids = [g1, g2, g3];
    if (LEVEL_STORY[e]) ids[2] = "story";
  }
  return ids.map(id => {
    if (id === "story") {
      const [lv, name] = LEVEL_STORY[e];
      return { id, stat: "story" + lv, target: 1, text: lv === 10 ? "Beat the Story boss (level 10)" : `Beat Story level ${lv}: ${name}`, icon: "📖", abs: true };
    }
    const d = LEVEL_STATS[id];
    const n = id === "mythTrade" ? Math.max(1, Math.ceil(((e - 10) / 10) * extra - 1e-9))
      : id === "mythPull" ? Math.max(1, Math.ceil(extra - 1e-9))
      : Math.max(d.min, levelNice(d.base * d.w * f));
    return { id, stat: d.stat, target: n, text: d.text(n), icon: d.icon };
  });
}
// points for reaching a level: 100 x, where x = level / 5 rounded down (but rounded up when rounding down would give 0)
function levelReward(L) {
  const d = Math.max(1, Math.floor(+L || 1)) / 5, x = Math.floor(d) > 0 ? Math.floor(d) : Math.ceil(d);
  return 100 * x;
}

// ---- Unlocking by level (NEW players only: accounts made after this update have lvGate set).
// Everyone who had an account before keeps everything. Story rewards (Titan / Shadow packs, story skins, Boss Rush,
// Weekly Shop, Level Maker...) are still unlocked by beating Story levels, not by levels. By level 12 you have it all.
// The level quests (levelQuests) only ever ask for things you've already unlocked by then.
const UNLOCKS = {
  match:     { at: 1,  icon: "🏆", name: "Find a match",          desc: "Competitive games against other players (and bots) for points" },
  grindE:    { at: 1,  icon: "🤖", name: "Bot Grind: Easy and Medium", desc: "You against 2 bots, for points" },
  pack_guardian: { at: 1, icon: "🛡️", name: "Guardian Pack",       desc: "Your first ability pack" },
  skin_classic:  { at: 1, icon: "🎨", name: "Classic skin pack",   desc: "Your first skins" },
  private:   { at: 2,  icon: "🔑", name: "Private rooms and Casual", desc: "Play with friends using a room code" },
  friends:   { at: 2,  icon: "👥", name: "Friends",                desc: "Add friends, message them and join their games" },
  pack_control:  { at: 2, icon: "🎯", name: "Control Pack",        desc: "Forces, Speed Up and the Nuke" },
  skin_neon:     { at: 2, icon: "🎨", name: "Neon skin pack",      desc: "" },
  story:     { at: 3,  icon: "📖", name: "Story mode",             desc: "Beat levels for points. The bosses unlock their own packs" },
  mini:      { at: 3,  icon: "🎮", name: "Daily minigame",         desc: "A different minigame every day" },
  pack_trickster: { at: 3, icon: "🃏", name: "Trickster Pack",     desc: "Swap, Decoy, Redo and the Fireball" },
  grindH:    { at: 4,  icon: "🤖", name: "Bot Grind: Hard",        desc: "+20 a win" },
  leaders:   { at: 4,  icon: "📊", name: "Leaderboards",           desc: "Get on one for a free pack each day" },
  skin_nature:   { at: 4, icon: "🎨", name: "Nature skin pack",    desc: "" },
  board:     { at: 5,  icon: "🎟️", name: "The Board",              desc: "Buy slots: 1 wins a limited pack, the rest get packs too" },
  skin_space:    { at: 5, icon: "🎨", name: "Space skin pack",     desc: "" },
  trade:     { at: 6,  icon: "🔁", name: "Trading",                desc: "Swap abilities, skins and points with other players" },
  skin_candy:    { at: 6, icon: "🎨", name: "Candy skin pack",     desc: "" },
  grindS:    { at: 7,  icon: "🤖", name: "Bot Grind: Super Hard",  desc: "+40 a win" },
  platinum:  { at: 8,  icon: "💎", name: "Platinum",               desc: "Risk an ability for a 10% chance at its Platinum version" },
  skin_tech:     { at: 8, icon: "🎨", name: "Tech skin pack",      desc: "" },
  risk:      { at: 9,  icon: "🎲", name: "High Risk",              desc: "Everyone pays a stake, the winner takes the lot" },
  limited:   { at: 10, icon: "⏳", name: "Limited packs and events", desc: "Special packs that are only around for a while" },
  diamond:   { at: 11, icon: "🔷", name: "Diamond",                desc: "Risk a Platinum ability for a 20% chance at Diamond" },
  pool:      { at: 12, icon: "🏦", name: "Daily Pool",             desc: "Everyone puts points in, one player wins the lot plus 1,000" },
};
const UNLOCK_MAX = 12;
// what level something needs for this player (0 = they can use it). p: their account (or what the website knows about it)
function lockedAt(p, key) {
  const u = UNLOCKS[key]; if (!u || !p || !p.lvGate) return 0;
  const lv = (p.lv && p.lv.level) || (typeof p.level === "object" ? p.level.level : p.level) || 1;
  return lv >= u.at ? 0 : u.at;
}
// the unlock key for an ability / skin pack (null = not level-locked, e.g. story packs)
function packKey(kind, id) { const k = (kind === "skin" ? "skin_" : "pack_") + id; return UNLOCKS[k] ? k : null; }
function unlocksAt(level) { return Object.entries(UNLOCKS).filter(([, u]) => u.at === level).map(([key, u]) => Object.assign({ key }, u)); }

// ---- Level Maker (the World 4 reward). A level is a few settings packed into a share code (nothing is stored
// unless someone publishes it). Both the site and the server use these, and the server always re-checks a code.
const LMAKER = {
  TOUR: 3,                 // the Level Maker tutorial version: everyone who hasn't watched this one sees it when they open the Level Maker
  TYPES: ["dodge", "catch", "boss"],
  LIMITS: { lanes: [3, 7], speed: [0.6, 1.4], waves: [3, 20], maxBalls: [1, 5], need: [3, 20], hp: [2, 15], bossWaves: [10, 40] },
  MODS: ["curve", "ghost", "bomb", "split", "glitch", "fake"],
  SLOTS: 3,                 // published levels per player
  NAME_MAX: 24,
  COST: 150,               // points to make a new level (editing it, playing it and publishing it are free)
  DRAFTS: 10,              // levels you can keep at once (delete one to make room)
  NEWEST: 50, TOP: 20,      // how many show in the Newest / Most liked lists
  PICKS: { owner: 3, helper: 2 },   // Admin's choice: 3 picked by bajajhamish, 2 by kythor
};
const lmClamp = (v, [a, b], d) => { v = Number(v); return Number.isFinite(v) ? Math.max(a, Math.min(b, v)) : d; };
// turns whatever someone typed/sent into a safe level config the story engine can run
function levelClean(x) {
  x = x && typeof x === "object" ? x : {};
  const L = LMAKER.LIMITS, type = LMAKER.TYPES.includes(x.t) ? x.t : "dodge";
  const n = Math.round(lmClamp(x.l, L.lanes, 5)), top = n >= 6 ? 100 : n === 5 ? 110 : 150, bot = n >= 6 ? 540 : n === 5 ? 530 : 520;
  const mods = {}; LMAKER.MODS.forEach(k => { const v = Math.round(lmClamp(x.m && x.m[k], [0, 100], 0)); if (v) mods[k] = v / 100; });
  const out = { n: String(x.n || "Custom level").replace(/[<>&"]/g, "").slice(0, LMAKER.NAME_MAX) || "Custom level", t: type, l: n,
    s: Math.round(lmClamp(x.s, L.speed, 1) * 100) / 100, m: Object.keys(mods).length ? Object.fromEntries(Object.entries(mods).map(([k, v]) => [k, Math.round(v * 100)])) : undefined,
    inv: x.inv ? 1 : 0, del: x.del ? 1 : 0 };
  const cfg = { type, lanes: [n, top, bot], start: Math.floor(n / 2), speed: out.s, enemy: out.n, mods: type === "catch" ? {} : mods, custom: out.n };
  if (type === "dodge") {
    out.w = Math.round(lmClamp(x.w, L.waves, 8)); out.b = Math.round(lmClamp(x.b, L.maxBalls, 3));
    const mx = Math.min(out.b, n - 1);
    cfg.waves = Array.from({ length: out.w }, (_, i) => Math.max(1, Math.min(mx, 1 + Math.floor(i * mx / out.w))));
  }
  if (type === "catch") {
    out.k = Math.round(lmClamp(x.k, L.need, 10)); cfg.need = out.k;
    cfg.normalMods = {}; if (mods.ghost) cfg.normalMods.ghost = mods.ghost; if (mods.curve) cfg.normalMods.curve = mods.curve;
  }
  if (type === "boss") {
    out.h = Math.round(lmClamp(x.h, L.hp, 5)); out.w = Math.round(lmClamp(x.w, L.bossWaves, 20)); out.b = Math.round(lmClamp(x.b, L.maxBalls, 4));
    Object.assign(cfg, { name: out.n, hp: out.h, waves: out.w, maxBalls: Math.min(out.b, n - 1), perStep: Math.max(1, Math.ceil(out.w / Math.min(out.b, n - 1))), look: "boss",
      hits: ["Ow!", "Hey!", "Stop!", "Grr…", "No!"], end: "You beat my level!" });
  }
  if (out.inv) cfg.invert = { every: 7000, for: 3500, warn: 1200 };
  if (out.del) cfg.del = { every: 7500, for: 3500, n: 1, warn: 1600 };
  return { cfg, data: out };
}
function b64(s) { return typeof btoa === "function" ? btoa(unescape(encodeURIComponent(s))) : Buffer.from(s, "utf8").toString("base64"); }
function unb64(s) { return typeof atob === "function" ? decodeURIComponent(escape(atob(s))) : Buffer.from(s, "base64").toString("utf8"); }
// ---- "Build your own" levels (Level Maker v2): dots you move between, arrows for W/S, enemies anywhere.
//  Grid is 48 x 30 squares (20px each on a 960 x 640 screen, 20px from the top).
//  Code format: { v:2, n:name, p:[[x,y]..] dots, a:[next dot or -1 for each dot], st:start dot,
//    e:[{ n,x,y, m:[[x,y]..] path, ms:speed, r:ms between shots, wh:% white, a:"you"|"rand"|"pat", pt:[dot..], t:[[sec,text]..] }],
//    k: white catches to win (0 = survive instead), w: seconds to survive, l: lives, sp: ball speed, i: intro line }
const ARENA = { GX: 48, GY: 30, DOTS: 16, ENEMIES: 6, WPTS: 6, LINE_MAX: 60, PAT: 12, CLEAR: 2,
  PHASES: 3, MAX_SEC: 120, MIN_PHASE: 5, SAYS: 16, FX: 16, TR: ["none", "fade", "left", "right", "up", "down"], TR_MS: 1000,
  LIMITS: { k: [0, 30], l: [1, 5], sp: [0.6, 1.6], ms: [0, 8], r: [500, 6000], wh: [0, 100], fxMs: [100, 2000], fxStr: [1, 10],
    tt: [400, 4000], br: [1, 30], z: [1, 16], legSec: [0.2, 30], turn: [-1080, 1080] },
  // ball types an enemy can throw in a set order (looping): white, red, trick (heads for another dot, then turns to the real one),
  // ghost (red, vanishes in the middle of its flight), decoy (a small see-through ball that can't hurt you)
  BALLS: { n: "White", d: "Red", t: "Trick", g: "Ghost", x: "Decoy" }, BT_MAX: 12,
  SHAPES: 12, SH_LEGS: 8, SH_TURNS: 8, SHX: 40, FL: 10, FL_LEN: [0.5, 30], SH_KINDS: { t: "Triangle", s: "Square", c: "Circle" },
  CRACK_MS: 1000,                // a brittle dot breaks this long after you step on it
  BG: "#151821" };
const arenaPx = (x, y) => [x * 20, 20 + y * 20];
function segDist(p, a, b) {                  // distance from point p to the line a-b (grid squares)
  const dx = b[0] - a[0], dy = b[1] - a[1], L = dx * dx + dy * dy;
  const t = L ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L)) : 0;
  return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy);
}
const arTxt = (s, n) => String(s || "").replace(/[<>&"]/g, "").replace(/\s+/g, " ").trim().slice(0, n);
const arInt = (v, lo, hi, d) => Math.round(lmClamp(v, [lo, hi], d));
// one phase: its dots, arrows, start dot and enemies
function arenaPhaseClean(x) {
  x = x && typeof x === "object" ? x : {};
  const A = ARENA, L = A.LIMITS, int = arInt;
  const pt = q => Array.isArray(q) ? [int(q[0], 0, A.GX, 0), int(q[1], 0, A.GY, 0)] : null;
  const dots = [];
  (Array.isArray(x.p) ? x.p : []).slice(0, A.DOTS).forEach(q => {
    const d = pt(q); if (!d || !dots.every(o => Math.hypot(o[0] - d[0], o[1] - d[1]) >= 1.5)) return;
    if (Array.isArray(q) && q[2]) { const br = int(q[2], 0, L.br[1], 0); if (br) d.push(Math.max(L.br[0], br)); }   // brittle: comes back after this many seconds
    dots.push(d);
  });
  if (!dots.length) dots.push([6, 15]);
  // arrows: every dot has at most one arrow out (W) and one arrow in (S)
  const next = dots.map(() => -1), taken = new Set();
  (Array.isArray(x.a) ? x.a : []).forEach((to, i) => { to = Math.round(Number(to)); if (i < dots.length && to >= 0 && to < dots.length && to !== i && !taken.has(to)) { next[i] = to; taken.add(to); } });
  const clear = q => dots.every(d => Math.hypot(d[0] - q[0], d[1] - q[1]) >= A.CLEAR);
  const enemies = [];
  (Array.isArray(x.e) ? x.e : []).slice(0, A.ENEMIES).forEach(e => {
    if (!e || typeof e !== "object") return;
    const at = pt([e.x, e.y]); if (!clear(at)) return;              // enemies can't stand on your dots
    const path = [at];
    for (const q of (Array.isArray(e.m) ? e.m : []).slice(0, A.WPTS)) {  // ...or walk through them
      const w = pt(q); if (!w || !clear(w) || dots.some(d => segDist(d, path[path.length - 1], w) < A.CLEAR)) break;
      path.push(w);
    }
    const aim = ["you", "rand", "pat"].includes(e.a) ? e.a : "you";
    const pat = (Array.isArray(e.pt) ? e.pt : []).map(Number).filter(i => Number.isInteger(i) && i >= 0 && i < dots.length).slice(0, A.PAT);
    const en = { n: arTxt(e.n, 16) || "Enemy " + (enemies.length + 1), x: at[0], y: at[1], m: path.slice(1), ms: Math.round(lmClamp(e.ms, L.ms, 3) * 10) / 10,
      r: int(e.r, L.r[0], L.r[1], 2000), wh: int(e.wh, 0, 100, 40), a: aim === "pat" && !pat.length ? "you" : aim, pt: aim === "pat" ? pat : [] };
    const bt = String(e.bt || "").split("").filter(c => A.BALLS[c]).slice(0, A.BT_MAX).join("");
    if (bt) en.bt = bt;                                                // its balls in this order (loops); otherwise White % decides
    if (e.tt) en.tt = int(e.tt, L.tt[0], L.tt[1], 1000);               // how long its balls take to land (ms); otherwise worked out from the distance
    enemies.push(en);
  });
  if (!enemies.length) enemies.push({ n: "Enemy 1", x: 40, y: 15, m: [], ms: 0, r: 2000, wh: 40, a: "you", pt: [] });
  if (!clear([enemies[0].x, enemies[0].y])) { enemies[0].x = 46; enemies[0].y = 2; }
  const out = { d: 0, tr: ARENA.TR.includes(x.tr) ? x.tr : "none", p: dots, a: next, st: int(x.st, 0, dots.length - 1, 0), e: enemies };
  if (/^#[0-9a-f]{6}$/i.test(x.bg || "") && x.bg.toLowerCase() !== A.BG) out.bg = x.bg.toLowerCase();     // background colour
  if (x.g != null && x.g !== -1) { const g = int(x.g, -1, dots.length - 1, -1); if (g >= 0) out.g = g; }   // the goal dot ("Reach the goal" levels)
  return out;
}
// ---- shapes: triangles, squares and circles on top of the board (the whole level, every phase).
//  { k: "t"|"s"|"c", x, y, z: size (squares), c: colour, o: see-through 0-100 (100 = solid), a: start angle,
//    m: [[x, y, seconds]] where it moves to (each with how long that move takes), r: [[degrees, seconds]] turns,
//    lp: 1 = keep repeating (moves go there and back, turns go round again), iv: 1 = starts invisible,
//    bb: 1 = blocks balls, bp: 1 = blocks walking (enemies and you), ol: outline colour (no outline unless set) }
//  shx: [[second, shape number, "c" colour | "k" kind | "o" see-through | "v" visible | "bb" blocks balls | "bp" blocks walking, value]]
function arenaShapeClean(q) {
  const A = ARENA, L = A.LIMITS, int = arInt;
  if (!q || typeof q !== "object" || !A.SH_KINDS[q.k]) return null;
  const sh = { k: q.k, x: int(q.x, 0, A.GX, 24), y: int(q.y, 0, A.GY, 15), z: Math.round(lmClamp(q.z, L.z, 3) * 2) / 2,
    c: /^#[0-9a-f]{6}$/i.test(q.c || "") ? q.c.toLowerCase() : "#78909c", o: int(q.o, 0, 100, 100) };
  const a = int(q.a, -360, 360, 0); if (a) sh.a = a;
  const m = (Array.isArray(q.m) ? q.m : []).filter(Array.isArray).slice(0, A.SH_LEGS).map(w => [int(w[0], 0, A.GX, 0), int(w[1], 0, A.GY, 0), Math.round(lmClamp(w[2], L.legSec, 2) * 10) / 10]);
  if (m.length) sh.m = m;
  const r = (Array.isArray(q.r) ? q.r : []).filter(Array.isArray).slice(0, A.SH_TURNS).map(w => [int(w[0], L.turn[0], L.turn[1], 90), Math.round(lmClamp(w[1], L.legSec, 1) * 10) / 10]).filter(w => w[0]);
  if (r.length) sh.r = r;
  ["lp", "iv", "bb", "bp"].forEach(k => { if (q[k]) sh[k] = 1; });
  if (q.ol) sh.ol = /^#[0-9a-f]{6}$/i.test(q.ol) ? q.ol.toLowerCase() : "#ffffff";       // an outline (off unless the maker turns it on)
  // which phase it belongs to (0, 1, 2). Shapes from before this (no "pi") show in every phase, like they always did.
  if (q.pi != null && Number.isInteger(+q.pi) && +q.pi >= 0 && +q.pi < A.PHASES) sh.pi = +q.pi;
  return sh;
}
function arenaShapesClean(x, end) {
  const A = ARENA, int = arInt;
  const sh = (Array.isArray(x.sh) ? x.sh : []).map(arenaShapeClean).filter(Boolean).slice(0, A.SHAPES);
  const shx = !sh.length ? [] : (Array.isArray(x.shx) ? x.shx : []).filter(Array.isArray).map(v => {
    const t = Math.round(lmClamp(v[0], [0, end], 0) * 10) / 10, i = int(v[1], 0, sh.length - 1, 0), k = v[2];
    if (k === "c") return /^#[0-9a-f]{6}$/i.test(v[3] || "") ? [t, i, k, v[3].toLowerCase()] : null;
    if (k === "k") return A.SH_KINDS[v[3]] ? [t, i, k, v[3]] : null;
    if (k === "o") return [t, i, k, int(v[3], 0, 100, 100)];
    if (k === "v" || k === "bb" || k === "bp") return [t, i, k, v[3] ? 1 : 0];      // show/hide, blocks balls, blocks walking
    return null;
  }).filter(v => v && v[0] < end).sort((a, b) => a[0] - b[0])
    .filter((v, k, a) => !a.some((w, j) => j > k && w[0] === v[0] && w[1] === v[1] && w[2] === v[2]))   // the same change twice at one moment: the last one counts
    .slice(0, A.SHX);
  return { sh, shx };
}
// a shape at a moment (seconds into the level): where it is, its angle, and its look after the timeline changes
// ph: the phase to show it for (the editor passes the phase being edited; otherwise it's the phase at that second)
function arenaShapeAt(A, i, sec, ph) {
  const q = A.sh[i]; if (!q) return null;
  const o = { k: q.k, x: q.x, y: q.y, z: q.z, c: q.c, o: q.o, v: q.iv ? 0 : 1, ang: q.a || 0, bb: q.bb ? 1 : 0, bp: q.bp ? 1 : 0, ol: q.ol || null };
  if (q.pi != null && q.pi !== (ph != null ? ph : arenaPhaseAt(A, sec))) { o.v = 0; o.off = 1; return o; }   // another phase's shape: not there at all
  (A.shx || []).forEach(e => { if (e[1] === i && e[0] <= sec) o[e[2]] = e[3]; });
  if (q.m) {                                       // moves: each leg takes its own time. Repeating: there and back.
    const pts = [[q.x, q.y], ...q.m.map(w => [w[0], w[1]])], legs = q.m.map(w => w[2]), tot = legs.reduce((a, b) => a + b, 0);
    let s = sec, back = false;
    if (q.lp) { s = s % (2 * tot); if (s > tot) { s = 2 * tot - s; back = true; } } else s = Math.min(s, tot);
    let k = 0; while (k < legs.length - 1 && s > legs[k]) { s -= legs[k]; k++; }
    const f = legs[k] ? Math.min(1, s / legs[k]) : 1;
    o.x = pts[k][0] + (pts[k + 1][0] - pts[k][0]) * f; o.y = pts[k][1] + (pts[k + 1][1] - pts[k][1]) * f;
  }
  if (q.r) {                                       // turns: each takes its own time; repeating goes round again
    const tot = q.r.reduce((a, w) => a + w[1], 0), full = q.r.reduce((a, w) => a + w[0], 0);
    let s = sec, base = 0;
    if (q.lp) { const n = Math.floor(s / tot); base = n * full; s -= n * tot; } else s = Math.min(s, tot);
    let ang = base; for (const w of q.r) { if (s >= w[1]) { ang += w[0]; s -= w[1]; } else { ang += w[0] * (s / w[1]); break; } }
    o.ang += ang;
  }
  return o;
}
// is grid point p inside shape o (grown by pad squares)?
function arenaInShape(o, p, pad) {
  if (!o || !o.v) return false;
  pad = pad || 0;
  const r = o.z / 2 + pad, dx = p[0] - o.x, dy = p[1] - o.y;
  if (o.k === "c") return dx * dx + dy * dy <= r * r;
  const a = -(o.ang || 0) * Math.PI / 180, lx = dx * Math.cos(a) - dy * Math.sin(a), ly = dx * Math.sin(a) + dy * Math.cos(a);
  if (o.k === "s") return Math.abs(lx) <= r && Math.abs(ly) <= r;
  // triangle: points up, fits the same box as the square
  if (ly > r || ly < -r) return false;
  return Math.abs(lx) <= r * (ly + r) / (2 * r) + 0.0001;
}
// does the straight line a -> b go through a shape with this flag ("bb" balls, "bp" walking) at that moment?
function arenaLineBlocked(A, sec, a, b, flag, pad) {
  if (!A.sh || !A.sh.length) return -1;
  const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.25));
  for (let i = 0; i < A.sh.length; i++) {
    const o = arenaShapeAt(A, i, sec); if (!o.v || !o[flag]) continue;           // (the timeline can switch blocking on and off)
    for (let k = 0; k <= n; k++) { const f = k / n; if (arenaInShape(o, [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f], pad)) return i; }
  }
  return -1;
}
// where a ball is (in squares) part way (p = 0..1) through its flight: the SAME path the game draws, so a shape
// that blocks balls stops exactly what you see. Balls fly in a small arc (1.5 squares up at the middle);
// trick balls head for another dot first and bend to the real one.
function arenaBallAt(b, p) {
  let ax = b.tx, ay = b.ty;
  if (b.tk) { const k = Math.max(0, Math.min(1, (p - 0.55) / 0.3)), e = k * k * (3 - 2 * k); ax = b.kx + (b.tx - b.kx) * e; ay = b.ky + (b.ty - b.ky) * e; }
  return [b.fx + (ax - b.fx) * p, b.fy + (ay - b.fy) * p - Math.sin(p * Math.PI) * 1.5];
}
// the first p (0..1) between p0 and p1 where a ball-blocking shape stops this ball, or -1
function arenaBallBlocked(A, sec, b, p0, p1) {
  if (!A.sh || !A.sh.length || p1 <= p0) return -1;
  const n = Math.max(1, Math.ceil((p1 - p0) * 40));
  for (let k = 0; k < n; k++) {
    const a = p0 + (p1 - p0) * k / n, c = p0 + (p1 - p0) * (k + 1) / n;
    if (arenaLineBlocked(A, sec, arenaBallAt(b, a), arenaBallAt(b, c), "bb", 0.3) >= 0) return a;
  }
  return -1;
}
const arenaWalls = A => !!(A.sh && (A.sh.some(q => q.bp) || (A.shx || []).some(v => v[2] === "bp" && v[3])));      // shapes that stop walking: enemies keep their own walk clocks then
// the whole level. Format: { v:2, n:name, k: white catches to win (0 = survive to the end), l: lives, sp: ball speed, i: intro line,
//   ph: [ up to 3 phases { d: seconds, tr: transition into it, p, a, st, e } ] (all phases together: 120 seconds at most),
//   say: [[second, who (0 = no one / 1-6 = enemy in that phase), text]], fx: [[second, "f" flash | "s" shake, ms, strength 1-10, flash colour]] }
function arenaClean(x) {
  x = x && typeof x === "object" ? x : {};
  const A = ARENA, L = A.LIMITS, int = arInt;
  let phases;
  if (Array.isArray(x.ph) && x.ph.length) phases = x.ph.slice(0, A.PHASES).map(q => Object.assign(arenaPhaseClean(q), { d: lmClamp(q && q.d, [A.MIN_PHASE, A.MAX_SEC], 30) }));
  else phases = [Object.assign(arenaPhaseClean(x), { d: x.k === 0 || (x.k == null && x.w) ? lmClamp(x.w, [10, A.MAX_SEC], 45) : 60 })];   // an older one-phase level
  phases.forEach(q => { q.d = Math.round(q.d); });
  let total = 0;                                  // 120 seconds at most: later phases are cut short, or dropped
  phases = phases.filter(q => { if (total + A.MIN_PHASE > A.MAX_SEC) return false; q.d = Math.min(q.d, A.MAX_SEC - total); total += q.d; return true; });
  phases[0].tr = "none";
  const end = total, starts = []; phases.reduce((s, q) => { starts.push(s); return s + q.d; }, 0);
  const phaseAt = t => { let i = 0; while (i + 1 < starts.length && t >= starts[i + 1]) i++; return i; };
  const sec = v => Math.round(lmClamp(v, [0, end], 0) * 10) / 10;
  // speech: the old per-enemy lines become timeline lines
  let says = Array.isArray(x.say) ? x.say : [];
  if (!Array.isArray(x.ph)) (Array.isArray(x.e) ? x.e : []).forEach((e, i) => (e && Array.isArray(e.t) ? e.t : []).forEach(l => says.push([l && l[0], i + 1, l && l[1]])));
  says = says.filter(Array.isArray).map(l => [sec(l[0]), int(l[1], 0, A.ENEMIES, 0), arTxt(l[2], A.LINE_MAX)]).filter(l => l[2] && l[0] < end)
    .map(l => { if (l[1] > phases[phaseAt(l[0])].e.length) l[1] = 0; return l; })
    .sort((a, b) => a[0] - b[0]).slice(0, A.SAYS);
  // flashes and shakes: never two at once, and flashes at most 3 a second
  const fx = []; let busyUntil = -1, lastFlash = -9;
  (Array.isArray(x.fx) ? x.fx : []).filter(Array.isArray).map(f => [sec(f[0]), f[1] === "s" ? "s" : "f", int(f[2], L.fxMs[0], L.fxMs[1], 400), int(f[3], 1, 10, 5),
    /^#[0-9a-f]{6}$/i.test(f[4]) ? f[4].toLowerCase() : "#ffffff"]).sort((a, b) => a[0] - b[0]).forEach(f => {
      if (fx.length >= A.FX || f[0] >= end || f[0] < busyUntil || (f[1] === "f" && f[0] - lastFlash < 0.34)) return;
      f[2] = Math.min(f[2], Math.round((end - f[0]) * 1000)); busyUntil = f[0] + f[2] / 1000; if (f[1] === "f") lastFlash = f[0];
      if (f[1] === "s") f.length = 4;
      fx.push(f);
    });
  const out = { v: 2, n: arTxt(x.n, LMAKER.NAME_MAX) || "Custom level", k: int(x.k, 0, 30, 5), l: int(x.l, 1, 5, 3), sp: Math.round(lmClamp(x.sp, L.sp, 1) * 100) / 100,
    i: arTxt(x.i, A.LINE_MAX), ph: phases, say: says, fx };
  // newer settings (only saved when they're used, so older levels stay exactly the same)
  if (x.wm === "r" && phases.some(q => q.g != null)) { out.wm = "r"; out.k = 0; }    // win by reaching the goal dot
  phases.forEach(q => { if (out.wm !== "r") delete q.g; });
  if (x.ep) out.ep = 1;                                                              // players can see where enemies walk
  if (x.mv === "h") out.mv = "h";                    // hop movement: W/A/S/D jump to the nearest dot that way (no arrows)
  // flipped controls: [start second, how long] (never overlapping)
  const fl = []; (Array.isArray(x.fl) ? x.fl : []).filter(Array.isArray).map(f => [sec(f[0]), Math.round(lmClamp(f[1], A.FL_LEN, 3) * 10) / 10]).sort((a, b) => a[0] - b[0])
    .forEach(f => { if (fl.length >= A.FL || f[0] >= end) return; const last = fl[fl.length - 1]; if (last && f[0] < last[0] + last[1]) return; f[1] = Math.min(f[1], Math.round((end - f[0]) * 10) / 10); fl.push(f); });
  if (fl.length) out.fl = fl;
  const S = arenaShapesClean(x, end);
  if (S.sh.length) { out.sh = S.sh; if (S.shx.length) out.shx = S.shx; }
  return out;
}
// when each phase starts (seconds), and which phase is on at a time (seconds)
function arenaStarts(A) { const s = []; A.ph.reduce((t, q) => { s.push(t); return t + q.d; }, 0); return s; }
function arenaEnd(A) { return A.ph.reduce((t, q) => t + q.d, 0); }
function arenaPhaseAt(A, sec) { const s = arenaStarts(A); let i = 0; while (i + 1 < s.length && sec >= s[i + 1]) i++; return i; }
// are the controls flipped at this second of the timeline?
function arenaFlipped(A, sec) { return !!(A.fl && A.fl.some(f => sec >= f[0] && sec < f[0] + f[1])); }
// hop movement: the nearest dot in a direction ("u" up, "d" down, "l" left, "r" right) from dot `from`, or -1.
// Anything up to about 70 degrees off counts, but the further off to the side a dot is, the further away it "feels":
// so a dot straight that way beats a slightly closer one at an angle.
const HOP_DIR = { u: [0, -1], d: [0, 1], l: [-1, 0], r: [1, 0] }, HOP_FLIP = { u: "d", d: "u", l: "r", r: "l" };
function arenaHop(P, from, dir) {
  const a = P.p[from], v = HOP_DIR[dir]; if (!a || !v) return -1;
  let best = -1, bestS = Infinity;
  P.p.forEach((q, k) => {
    if (k === from || !q) return;
    const dx = q[0] - a[0], dy = q[1] - a[1], along = dx * v[0] + dy * v[1], perp = Math.abs(dx * v[1] - dy * v[0]);
    if (along <= 0.01 || perp > along * 3) return;
    const sc = Math.hypot(dx, dy) * (1 + perp / along);
    if (sc < bestS - 1e-9) { bestS = sc; best = k; }
  });
  return best;
}
// where an enemy is after ms milliseconds: walks its path and back again (ping-pong)
function arenaPos(e, ms) {
  const pts = [[e.x, e.y], ...(e.m || [])];
  if (pts.length < 2 || !e.ms) return pts[0];
  const seg = []; let tot = 0;
  for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push(d); tot += d; }
  if (!tot) return pts[0];
  let s = (ms / 1000 * e.ms) % (2 * tot); if (s > tot) s = 2 * tot - s;
  for (let i = 0; i < seg.length; i++) { if (s <= seg[i] || i === seg.length - 1) { const f = seg[i] ? Math.min(1, s / seg[i]) : 0; return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * f, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * f]; } s -= seg[i]; }
  return pts[0];
}
function levelToCode(x) { const d = x && x.v === 2 ? arenaClean(x) : levelClean(x).data; return "CC4-" + b64(JSON.stringify(d)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); }
function levelFromCode(code) {        // null if it isn't a real level code
  try {
    code = String(code || "").trim();
    // a real code ends in ".signature": the server signs every level you save, so only paid-for levels work
    const m = /^CC4-([A-Za-z0-9_-]{8,14000})(?:\.([A-Za-z0-9_-]{16,64}))?$/.exec(code); if (!m) return null;
    const raw = m[1].replace(/-/g, "+").replace(/_/g, "/");
    const x = JSON.parse(unb64(raw + "===".slice((raw.length + 3) % 4)));
    const out = x && x.v === 2 ? (d => ({ data: d, cfg: { type: "arena", custom: d.n, arena: d } }))(arenaClean(x)) : levelClean(x);
    out.body = m[1]; out.sig = m[2] || null;
    return out;
  } catch (e) { return null; }
}
// ---- Daily minigame: one each day (changes at midnight Canberra time), in this order. Admins can pick the next one.
// ---------------------------------------------------------------- competitive maps (the "new" competitive mode)
// Before every round, the real players vote for 1 of 3 random maps (20s), then on the conditions (20s).
const MAPS = {
  regular:   { name: "Regular Grounds", icon: "🟩", desc: "The normal game." },
  space:     { name: "Space",           icon: "🌌", desc: "Stars all around. The ball flies 35% slower." },
  open:      { name: "Open World",      icon: "⛰️", desc: "A mountain in the middle. A pass across it might bounce off to someone else." },
  water:     { name: "Water",           icon: "🌊", desc: "Everyone bobs on the water. Now and then a wave shuffles where people are, even mid-throw." },
  lightning: { name: "Chaos Lightning", icon: "⚡", desc: "Rain on concrete. Lightning strikes random players: stunned for 2.5s (can't throw or use abilities)." },
  lava:      { name: "Lava",            icon: "🌋", desc: "Everyone's on a rock drifting over the lava. A and D still aim round the circle in order." },
  wheel:     { name: "Wheel",           icon: "🎡", desc: "A wheel of everyone spins. Whoever it lands on wins; everyone else loses (no points)." },
  spin:      { name: "Spinnnnnnnn",     icon: "🌀", desc: "The whole circle spins round and round." },
};
const MAP = {
  IDS: Object.keys(MAPS), CHOICES: 3, VOTE_MAP_MS: 20000, VOTE_COND_MS: 20000, PICK_MS: 10000,
  NOAB_NEED: 0.8, BOTS_NEED: 0.51,             // "No abilities" needs 80% of the real players, "Bots" 51%
  SPACE_SLOW: 1 / 0.65, REBOUND: 0.45, REBOUND_SLOW: 1.3, CROSS: 0.34,
  WAVE_MS: [16000, 28000], BOLT_MS: [8000, 15000], STUN_MS: 2500, WHEEL_MS: 6000,
  COMP_MULT: 2,                                 // matchmade competitive games (new and original): 2x points
};

const MINI = {
  // (new ones go on the END, so the days already planned don't move)
  ORDER: ["color", "ultra", "duel", "tag", "clicker", "react", "memory", "king", "lava", "rlgl", "lights"],
  NAMES: { color: "Color Mode", ultra: "Ultra Boss", duel: "Dodgeball", tag: "Buildups", clicker: "Idle Clicker", react: "Reaction Clap", memory: "Memory Lanes", king: "King of the Dot", lava: "Floor is Lava", rlgl: "Red Light Green Light", lights: "Lights Out" },
  ICONS: { color: "🎨", ultra: "🐉", duel: "🔴", tag: "🧟", clicker: "🟦", react: "⚡", memory: "🧠", king: "👑", lava: "🌋", rlgl: "🚦", lights: "🔦" },
  DESC: {
    color: "A colour is called out. Get onto that colour before the timer runs out, or you're out. It gets faster every round. Everyone still in at the end gets 30 points.",
    ultra: "Everyone in the game against one giant boss. Doors open at 11:15 am (Canberra time), the boss attacks from 11:20 to 11:30 am. You have 3 lives: a hit takes one (and you're safe for a moment after). Everyone still standing at 11:30 gets 120 points.",
    duel: "1 on 1, one ball. Throw it down your lane, dodge theirs. The lanes shrink and the ball gets faster. Winner gets 50 points.",
    tag: "One random player is IT. Get touched and you're IT too. Last one standing wins 100 points. Stay to the end: +10 (+20 for whoever started as IT). Leave mid-game: -5 (-10 for the first IT).",
    clicker: "Click to make squares and buy upgrades that make more. New upgrades unlock as you go. Whoever has the most squares at midnight wins 800 points. Squares don't carry over to next time.",
    react: "People only (no bots): it needs 2 players to start. Wait for CLAP! then clap (Space) as fast as you can. Clap too early, or on a fake word like CLAM!, and you lose a point. 8 rounds: fastest gets 3, then 2, then 1. Most points wins 60. Stay to the end: +5.",
    memory: "Dots light up one at a time. Click them (or press 1-9) in the same order. One more every round. Get one wrong and you're out. Last one standing wins 80. +2 for every round you get right.",
    lava: "Squares of the floor glow orange, then turn to lava. Don't be standing on one when it does! It speeds up as it goes. Shift = dash. Everyone still standing after 75 seconds (or the last one left) wins 70. Stay to the end: +5.",
    rlgl: "Race to the finish line on the right, but only move on GREEN. When it turns RED, stop: anyone still moving is out. First 3 over the line win 80, 40 and 20. Stay to the end: +5.",
    lights: "Hide and seek in the dark. The HUNTERS have bright torches; everyone else HIDES and can only see a little around them. Hiders get a head start. Still free after 60 seconds: +70. Hunters: +15 for everyone they find. Shift = dash. Stay to the end: +5.",
    king: "One gold dot: a point a second, split between everyone on it. Cubes are solid, so nobody can walk through you. Shift = dash, which shoves people out of the way. It moves every 15 seconds. Most points after 100 seconds wins 80 (2nd: 40, 3rd: 20).",
  },
  SLOTS: { color: 8, tag: 8, duel: 2, react: 8, memory: 8, king: 8, lava: 8, rlgl: 8, lights: 8 },
  LAVA_WIN: 70, LAVA_STAY: 5, LAVA_SECS: 75, LAVA_DASH_CD: 6000, RL_PTS: [80, 40, 20], RL_STAY: 5, RL_SECS: 60, RL_SPEED: 150, RL_GRACE: 350,
  LO_HIDE: 8, LO_SECS: 60, LO_TORCH: 170, LO_GLOW: 95, LO_HUNT_SPEED: 300, LO_HIDE_SPEED: 270, LO_DASH_CD: 8000, LO_WIN: 70, LO_CATCH: 15, LO_STAY: 5,
  REACT_ROUNDS: 8, REACT_MIN: 2, REACT_WIN: 60, REACT_STAY: 5, MEM_WIN: 80, MEM_ROUND: 2, MEM_ROUNDS: 12, KING_PTS: [80, 40, 20], KING_STAY: 5, KING_SECS: 100, KING_DASH_CD: 5000,
  COLOR_PTS: 30, ULTRA_PTS: 120, ULTRA_LIVES: 3, ULTRA_SAFE: 1500, ULTRA_RUN_LOBBY: 5 * 60000, ULTRA_RUN_LEN: 10 * 60000, DUEL_PTS: 50, TAG_WIN: 100, TAG_STAY: 10, TAG_IT_STAY: 20, TAG_LEAVE: 5, TAG_IT_LEAVE: 10, CLICK_WIN: 800,
  ULTRA_JOIN: [11, 15], ULTRA_START: [11, 20], ULTRA_END: [11, 30],
  DASH_MS: 180, DASH_X: 3.5, DASH_CD: 10000,     // Ultra Boss dash (Shift): 3.5x speed for 0.18s, then 10 seconds to recharge
  // In this order. The first two are open from the start; each one after that unlocks once you own the one before it.
  // click: squares added per click, auto: squares per second, boost: doubles all your squares per second.
  CLICK_UPGRADES: {
    click:   { name: "Bigger clicks",  icon: "👆", cost: 25,         grow: 1.55, click: 1,      desc: "+1 square per click" },
    auto:    { name: "Auto square",    icon: "⏱️", cost: 60,         grow: 1.6,  auto: 1,       desc: "+1 square every second" },
    helper:  { name: "Square helper",  icon: "🧑‍🔧", cost: 400,     grow: 1.65, auto: 5,       desc: "+5 squares every second" },
    factory: { name: "Square factory", icon: "🏭", cost: 1500,       grow: 1.75, auto: 15,      desc: "+15 squares every second" },
    glove:   { name: "Golden glove",   icon: "🧤", cost: 4000,       grow: 1.7,  click: 10,     desc: "+10 squares per click" },
    mine:    { name: "Square mine",    icon: "⛏️", cost: 9000,       grow: 1.8,  auto: 60,      desc: "+60 squares every second" },
    mega:    { name: "Mega factory",   icon: "🏗️", cost: 25000,      grow: 1.9,  auto: 200,     desc: "+200 squares every second" },
    hammer:  { name: "Square hammer",  icon: "🔨", cost: 80000,      grow: 1.8,  click: 100,    desc: "+100 squares per click" },
    tower:   { name: "Square tower",   icon: "🗼", cost: 180000,     grow: 2.0,  auto: 800,     desc: "+800 squares every second" },
    boost:   { name: "Double time",    icon: "⚡", cost: 500000,     grow: 8,    boost: 1, max: 3, desc: "Doubles ALL your squares per second (max 3)" },
    city:    { name: "Square city",    icon: "🏙️", cost: 1200000,    grow: 2.1,  auto: 3500,    desc: "+3,500 squares every second" },
    rocket:  { name: "Square rocket",  icon: "🚀", cost: 9000000,    grow: 2.2,  auto: 15000,   desc: "+15,000 squares every second" },
    planet:  { name: "Square planet",  icon: "🪐", cost: 70000000,   grow: 2.3,  auto: 80000,   desc: "+80,000 squares every second" },
    galaxy:  { name: "Square galaxy",  icon: "🌌", cost: 600000000,  grow: 2.5,  auto: 500000,  desc: "+500,000 squares every second" },
  },
};
function clickCost(item, lv) { const u = MINI.CLICK_UPGRADES[item]; return Math.round(u.cost * Math.pow(u.grow, lv || 0)); }
// Is this upgrade open yet? (the first two always; the rest once you own one of the upgrade before it)
function clickOpen(item, lvs) { const ks = Object.keys(MINI.CLICK_UPGRADES), i = ks.indexOf(item); return i >= 0 && (i < 2 || ((lvs || {})[ks[i - 1]] || 0) > 0); }
function clickRates(lvs) {
  const l = lvs || {}; let click = 1, auto = 0;
  for (const [k, u] of Object.entries(MINI.CLICK_UPGRADES)) { click += (u.click || 0) * (l[k] || 0); auto += (u.auto || 0) * (l[k] || 0); }
  return { click, auto: auto * Math.pow(2, Math.min(l.boost || 0, MINI.CLICK_UPGRADES.boost.max)) };
}
