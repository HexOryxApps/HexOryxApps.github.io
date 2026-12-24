/* Every app on the home page comes from this list. To add an app:
   1. Put its icon and at least four screens (600 x 1303 WebP) in assets/<app>/.
   2. Copy one block below, change the words, colours and paths, and add it to the list.
   The hero, the "inside" steps, the cards, the chooser and the footer all pick it up.
   colour = page background for the app, deep = colour of the back of its phone. */
window.HEX_APPS=[
  {
    id:'wordwick', name:'WordWick', colour:'#e8b65f', deep:'#5b3412',
    icon:'assets/wordwick/icon.png', page:'apps/wordwick/index.html',
    store:'https://apps.apple.com/app/id6840568705', state:'On the App Store',
    support:'https://hexoryxapps.github.io/wordwick/support', privacy:'https://hexoryxapps.github.io/wordwick/privacy',
    tagline:'Grow your vocabulary, one remarkable word at a time.',
    card:'Over 10,000 uncommon, useful words with meanings, examples and quizzes.',
    screens:['assets/wordwick/01-word-feed.webp','assets/wordwick/04-quiz-question.webp','assets/wordwick/05-streak.webp','assets/wordwick/06-dark-theme-feed.webp'],
    steps:[ /* screen = position in the list above; the second step always shows the back of the phone */
      {head:['A new','word every','time'],cap:['Uncommon, useful words,','matched to your level.'],screen:0},
      {head:['10,000+','words,','A1 to C2'],cap:['Graded on the scale','language teachers use.']},
      {head:['Quizzes','that make','it stick'],cap:['Short practice sessions,','streaks and awards.'],screen:1},
      {head:['WordWick'],cap:['On the App Store for','iPhone, iPad and Watch.'],screen:3}
    ],
    facts:[['Category','Education'],['Works on','iPhone, iPad, Watch'],['Requires','iOS 18 or later'],['Library','10,000+ words'],['Levels','A1 to C2'],['Themes','15'],['Account','Not needed'],['Ads','None']],
    inside:'Word of the day, quizzes, streaks, topics, pronunciation, widgets, reminders.',
    bits:['word:Neutralize','hex:A1','word:Immemorial','hex:W','hex:C2','word:Dehydrate'],
    picks:[['Learn new words','assets/wordwick/02-word-details.webp'],['Test myself','assets/wordwick/04-quiz-question.webp'],['Keep a streak','assets/wordwick/05-streak.webp']]
  },
  {
    id:'coin-nest', name:'Coin Nest', colour:'#86cbbf', deep:'#12275f',
    icon:'assets/coin-nest/icon.png', page:'apps/coin-nest/index.html',
    store:'', state:'Coming soon',
    support:'https://hexoryxapps.github.io/coin-nest/support', privacy:'https://hexoryxapps.github.io/coin-nest/privacy',
    tagline:'All your money in one clear picture.',
    card:'Wallets, budgets, savings goals, gold and silver in one net worth.',
    screens:['assets/coin-nest/app-dashboard.webp','assets/coin-nest/app-budgets.webp','assets/coin-nest/app-reports.webp','assets/coin-nest/app-wallets.webp'],
    steps:[
      {head:['All your','money, one','picture'],cap:['Wallets, cards, cash,','loans, gold and silver.'],screen:0},
      {head:['Your','records,','your device'],cap:['Never connects','to your bank.']},
      {head:['Budgets','that keep','on track'],cap:['Plan a week, a month,','a trip or an event.'],screen:1},
      {head:['Coin','Nest'],cap:['Coming soon for','iPhone and iPad.'],screen:3}
    ],
    facts:[['Category','Finance'],['Works on','iPhone and iPad'],['Currencies','Up to three'],['Lock','Face ID, passcode'],['Sync','Private iCloud'],['Export','CSV'],['Account','Not needed'],['Ads','None']],
    inside:'Wallets, budgets, savings goals, receipts, reports, calendar, gold and silver.',
    bits:['coin:AED','silver:$','hex:%','coin:€','silver:g','coin:£'],
    picks:[['See my net worth','assets/coin-nest/app-dashboard.webp'],['Set a budget','assets/coin-nest/app-budgets.webp'],['Track my gold','assets/coin-nest/app-assets.webp']]
  }
];
