import type {
  FinalJeopardy,
  JeopardyBoard,
  JeopardyCategory,
  JeopardyClue,
} from '../types/game';

export type { FinalJeopardy, JeopardyBoard, JeopardyCategory, JeopardyClue };
export type JeopardyValue = JeopardyClue['value'];

export const JEOPARDY_BOARDS: JeopardyBoard[] = [
  {
    id: 'board-xmas-classics',
    title: 'Christmas Eve Classics',
    theme: 'christmas',
    categories: [
      {
        title: 'Christmas Cinema',
        clues: [
          {
            value: 100,
            clue: 'In this 1990 comedy, 8-year-old Kevin McCallister defends his Chicago house from the Wet Bandits.',
            answer: 'What is Home Alone?',
          },
          {
            value: 200,
            clue: 'Buddy the Elf declares the four main food groups are candy, candy canes, candy corns, and this.',
            answer: 'What is syrup?',
          },
          {
            value: 300,
            clue: 'Every time a bell rings, an angel gets his wings in this 1946 Frank Capra classic starring Jimmy Stewart.',
            answer: "What is It's a Wonderful Life?",
          },
          {
            value: 400,
            clue: 'In A Christmas Story, Ralphie desperately wants an official Red Ryder carbine-action BB gun with this built into the stock.',
            answer: 'What is a compass (and a thing that tells time)?',
            isDailyDouble: true,
          },
          {
            value: 500,
            clue: 'Set on Christmas Eve at Nakatomi Plaza in Los Angeles, this 1988 Bruce Willis action hit sparked an endless holiday-movie debate.',
            answer: 'What is Die Hard?',
          },
        ],
      },
      {
        title: 'Holiday Traditions',
        clues: [
          {
            value: 100,
            clue: 'Standing beneath a sprig of this parasitic plant with white berries traditionally invites a holiday kiss.',
            answer: 'What is mistletoe?',
          },
          {
            value: 200,
            clue: 'The modern tradition of decorating an indoor evergreen tree popularized in Britain in the 1840s originated in this European country.',
            answer: 'What is Germany?',
          },
          {
            value: 300,
            clue: 'This cheerful red-and-green Mexican flower was introduced to the United States in 1828 by U.S. Minister Joel Roberts Poinsett.',
            answer: 'What is the poinsettia?',
          },
          {
            value: 400,
            clue: 'In Japan, millions of families celebrate Christmas Eve by pre-ordering a festive party barrel from this American fast-food chain.',
            answer: 'What is KFC (Kentucky Fried Chicken)?',
          },
          {
            value: 500,
            clue: 'Celebrated in the UK, Canada, and Australia on December 26, this holiday takes its name from alms boxes or gift boxes given to workers.',
            answer: 'What is Boxing Day?',
          },
        ],
      },
      {
        title: 'Winter Food & Drink',
        clues: [
          {
            value: 100,
            clue: 'Rich, creamy, and dusted with nutmeg, this holiday beverage is made from milk, cream, sugar, and whipped eggs.',
            answer: 'What is eggnog?',
          },
          {
            value: 200,
            clue: 'Inspired by the Brothers Grimm tale Hansel and Gretel, families build edible cottages out of this spiced baked treat.',
            answer: 'What is gingerbread?',
          },
          {
            value: 300,
            clue: 'Known as "Bûche de Noël" in France, this rolled sponge cake is frosted to resemble a hearthside piece of timber.',
            answer: 'What is a Yule log?',
          },
          {
            value: 400,
            clue: 'This tall, dome-shaped Italian sweet bread studded with candied citrus peel and raisins hails from Milan.',
            answer: 'What is panettone?',
          },
          {
            value: 500,
            clue: 'Literally meaning "glowing wine," this warm mulled red wine spiced with cloves, cinnamon, and orange is a staple of German Christmas markets.',
            answer: 'What is Glühwein?',
          },
        ],
      },
      {
        title: 'Holiday Hits',
        clues: [
          {
            value: 100,
            clue: 'Bing Crosby’s 1942 recording of this Irving Berlin tune remains the best-selling physical single of all time.',
            answer: 'What is "White Christmas"?',
          },
          {
            value: 200,
            clue: 'Released in 1994, this Mariah Carey anthem climbs back to #1 on the Billboard Hot 100 almost every December.',
            answer: 'What is "All I Want for Christmas Is You"?',
          },
          {
            value: 300,
            clue: 'In "The Twelve Days of Christmas," this is the gift given on the fifth day.',
            answer: 'What are five golden rings?',
          },
          {
            value: 400,
            clue: 'Written by James Lord Pierpont in 1857, "Jingle Bells" was originally composed to celebrate this other American holiday.',
            answer: 'What is Thanksgiving?',
          },
          {
            value: 500,
            clue: 'George Michael wrote and produced this 1984 Wham! holiday classic whose music video was filmed in a Swiss ski chalet.',
            answer: 'What is "Last Christmas"?',
          },
        ],
      },
      {
        title: 'Classic Movies',
        clues: [
          {
            value: 100,
            clue: 'Dorothy clicks her ruby slippers three times to leave Oz and return to this U.S. state.',
            answer: 'What is Kansas?',
          },
          {
            value: 200,
            clue: 'In 1975, Chief Brody famously says, "You’re gonna need a bigger boat" after seeing the shark in this thriller.',
            answer: 'What is Jaws?',
          },
          {
            value: 300,
            clue: 'Marlon Brando won his second Best Actor Oscar playing patriarch Vito Corleone in this 1972 masterpiece.',
            answer: 'What is The Godfather?',
          },
          {
            value: 400,
            clue: 'Humphrey Bogart runs Rick’s Café Américain in this Moroccan city during World War II.',
            answer: 'What is Casablanca?',
          },
          {
            value: 500,
            clue: 'In 1985’s Back to the Future, Doc Brown’s DeLorean must hit this exact speed in miles per hour to time-travel.',
            answer: 'What is 88 mph?',
          },
        ],
      },
      {
        title: 'Winter Wonders',
        clues: [
          {
            value: 100,
            clue: 'Every natural snowflake crystal grows with this many points or sides.',
            answer: 'What is six?',
          },
          {
            value: 200,
            clue: 'In the Northern Hemisphere, the shortest day of the year—usually December 21—is called this.',
            answer: 'What is the winter solstice?',
          },
          {
            value: 300,
            clue: 'Also called the Northern Lights, these glowing ribbons in the Arctic sky carry this Latin scientific name.',
            answer: 'What is the Aurora Borealis?',
          },
          {
            value: 400,
            clue: 'Reindeer are the only species in the deer family where both males and these grow antlers.',
            answer: 'What are females?',
          },
          {
            value: 500,
            clue: 'This Finnish Lapland town sits right on the Arctic Circle and markets itself as the official hometown of Santa Claus.',
            answer: 'What is Rovaniemi?',
          },
        ],
      },
    ],
    finalJeopardy: {
      category: 'Literary Christmas',
      clue: 'Published on December 19, 1843, this novella sold out its first printing of 6,000 copies by Christmas Eve and popularized the phrase "Merry Christmas."',
      answer: 'What is A Christmas Carol (by Charles Dickens)?',
    },
  },
  {
    id: 'board-retro-throwback',
    title: 'Retro & Pop Culture Throwback',
    theme: 'general',
    categories: [
      {
        title: '70s Grooves & History',
        clues: [
          {
            value: 100,
            clue: 'John Travolta strutted down a Brooklyn sidewalk in a white three-piece suit to "Stayin’ Alive" in this 1977 film.',
            answer: 'What is Saturday Night Fever?',
          },
          {
            value: 200,
            clue: 'Introduced by Sony in 1979, this portable cassette player let music fans carry their soundtrack in their pocket.',
            answer: 'What is the Walkman?',
          },
          {
            value: 300,
            clue: 'In 1975, Gary Dahl made millions selling smooth stones in cardboard air-hole boxes under this hilarious toy name.',
            answer: 'What is the Pet Rock?',
          },
          {
            value: 400,
            clue: 'Released in 1977, Fleetwood Mac’s blockbuster album of romantic drama spent 31 weeks at #1 and shares its name with gossip.',
            answer: 'What is Rumours?',
            isDailyDouble: true,
          },
          {
            value: 500,
            clue: 'In July 1976, this Romanian gymnast scored the first-ever perfect 10.0 in Olympic gymnastics history.',
            answer: 'Who is Nadia Comăneci?',
          },
        ],
      },
      {
        title: 'Name That Artist',
        clues: [
          {
            value: 100,
            clue: 'Swedish quartet Agnetha, Björn, Benny, and Anni-Frid took their initials to form this disco-pop powerhouse.',
            answer: 'Who is ABBA?',
          },
          {
            value: 200,
            clue: 'He released the 1982 mega-album Thriller, featuring "Billie Jean" and "Beat It."',
            answer: 'Who is Michael Jackson?',
          },
          {
            value: 300,
            clue: 'Known for "Superstition" and "Signed, Sealed, Delivered," this Motown legend won Album of the Year Grammys three times in four years.',
            answer: 'Who is Stevie Wonder?',
          },
          {
            value: 400,
            clue: 'Freddie Mercury wrote this 1975 six-minute operatic rock epic that famously has no chorus.',
            answer: 'What is "Bohemian Rhapsody" (by Queen)?',
          },
          {
            value: 500,
            clue: 'Born Reginald Kenneth Dwight, this flamboyant piano rocket man teamed with lyricist Bernie Taupin for decades of hits.',
            answer: 'Who is Elton John?',
          },
        ],
      },
      {
        title: 'TV & Sitcoms',
        clues: [
          {
            value: 100,
            clue: 'On Friends, Ross, Rachel, Monica, Chandler, Joey, and Phoebe constantly hang out at this Manhattan coffeehouse.',
            answer: 'What is Central Perk?',
          },
          {
            value: 200,
            clue: 'Henry Winkler gave a double thumbs-up and said "Ayyy!" as Arthur Fonzarelli on this nostalgic 1970s sitcom.',
            answer: 'What is Happy Days?',
          },
          {
            value: 300,
            clue: 'Dorothy, Rose, Blanche, and Sophia shared a Miami home—and plenty of cheesecake—on this beloved 1980s sitcom.',
            answer: 'What is The Golden Girls?',
          },
          {
            value: 400,
            clue: 'The 1983 series finale of this Korean War comedy-drama drew 106 million viewers, still the most-watched scripted TV episode in U.S. history.',
            answer: 'What is M*A*S*H?',
          },
          {
            value: 500,
            clue: 'Before spinning off Frasier, this Boston bar sitcom reminded viewers it was a place "where everybody knows your name."',
            answer: 'What is Cheers?',
          },
        ],
      },
      {
        title: 'Pop Culture Mashup',
        clues: [
          {
            value: 100,
            clue: 'Hungarian architect Ernő Rubik invented this colorful 3D twisty puzzle in 1974.',
            answer: "What is the Rubik's Cube?",
          },
          {
            value: 200,
            clue: 'In 1980, Namco unleashed this yellow pizza-shaped arcade hero chased by ghosts Blinky, Pinky, Inky, and Clyde.',
            answer: 'What is Pac-Man?',
          },
          {
            value: 300,
            clue: 'On August 1, 1981, MTV launched with "Video Killed the Radio Star" by this British new-wave band.',
            answer: 'Who are The Buggles?',
          },
          {
            value: 400,
            clue: 'This 1993 dinosaur blockbuster was the first film to cross $900 million at the worldwide box office.',
            answer: 'What is Jurassic Park?',
          },
          {
            value: 500,
            clue: 'Wayne Campbell and Garth Algar headbanged in a 1976 AMC Pacer to Queen’s "Bohemian Rhapsody" in this 1992 comedy.',
            answer: "What is Wayne's World?",
          },
        ],
      },
      {
        title: 'Silver Screen Legends',
        clues: [
          {
            value: 100,
            clue: 'In 1977, George Lucas introduced Luke Skywalker, Princess Leia, and Han Solo in this space opera.',
            answer: 'What is Star Wars (Episode IV: A New Hope)?',
          },
          {
            value: 200,
            clue: 'Sylvester Stallone sprinted up the 72 stone steps of the Philadelphia Museum of Art in this 1976 Best Picture winner.',
            answer: 'What is Rocky?',
          },
          {
            value: 300,
            clue: 'Harrison Ford cracked a bullwhip as archaeologist Indiana Jones for the first time in this 1981 adventure.',
            answer: 'What is Raiders of the Lost Ark?',
          },
          {
            value: 400,
            clue: 'In 1994, Tom Hanks won his second consecutive Best Actor Oscar playing this Alabama-born storyteller.',
            answer: 'Who is Forrest Gump?',
          },
          {
            value: 500,
            clue: 'Robin Williams improvised so many lines as the Genie in this 1992 Disney classic that the script was disqualified from the Adapted Screenplay Oscar.',
            answer: 'What is Aladdin?',
          },
        ],
      },
      {
        title: 'Game Show Hall of Fame',
        clues: [
          {
            value: 100,
            clue: 'Contestants are told to "Come on down!" to Contestants’ Row on this long-running CBS show.',
            answer: 'What is The Price Is Right?',
          },
          {
            value: 200,
            clue: 'For 37 seasons from 1984 to 2020, this beloved Canadian-American host presided over Jeopardy!.',
            answer: 'Who is Alex Trebek?',
          },
          {
            value: 300,
            clue: 'Pat Sajak hosted Wheel of Fortune for 41 seasons alongside this glamorous letter-turning co-host.',
            answer: 'Who is Vanna White?',
          },
          {
            value: 400,
            clue: 'Before Steve Harvey took over in 2010, this kiss-happy original host launched Family Feud in 1976.',
            answer: 'Who is Richard Dawson?',
          },
          {
            value: 500,
            clue: 'On Who Wants to Be a Millionaire, the three original lifelines were 50:50, Ask the Audience, and this.',
            answer: 'What is Phone a Friend?',
          },
        ],
      },
    ],
    finalJeopardy: {
      category: '1970s Music Milestones',
      clue: 'Spending a record-shattering 900+ weeks on the Billboard 200 chart, this 1973 Pink Floyd album features a prism refracting a beam of light on its cover.',
      answer: 'What is The Dark Side of the Moon?',
    },
  },
  {
    id: 'board-music-70s-today',
    title: "Music: 70s to Today",
    theme: 'general',
    categories: [
      {
        title: "70s Disco & Rock",
        clues: [
          {
            value: 100,
            clue: 'This Swedish supergroup topped charts in 1976 with "Dancing Queen."',
            answer: 'Who is ABBA?',
          },
          {
            value: 200,
            clue: 'Freddie Mercury and Queen released this nearly 6-minute operatic rock epic in 1975.',
            answer: 'What is "Bohemian Rhapsody"?',
          },
          {
            value: 300,
            clue: 'The Bee Gees wrote the chart-topping soundtrack for this 1977 John Travolta disco movie.',
            answer: 'What is Saturday Night Fever?',
          },
          {
            value: 400,
            clue: 'Fleetwood Mac’s blockbuster 1977 album features "Go Your Own Way," "Dreams," and "The Chain."',
            answer: 'What is Rumours?',
            isDailyDouble: true,
          },
          {
            value: 500,
            clue: 'Don McLean’s 1971 folk-rock anthem references "the day the music died."',
            answer: 'What is "American Pie"?',
          },
        ],
      },
      {
        title: "80s Pop & MTV Icons",
        clues: [
          {
            value: 100,
            clue: 'Michael Jackson’s 1982 album featuring "Beat It," "Billie Jean," and its title horror-themed hit remains the best-selling album ever.',
            answer: 'What is Thriller?',
          },
          {
            value: 200,
            clue: 'Released in 1981, Journey’s arena-rock anthem tells listeners to hold on to that feelin’.',
            answer: 'What is "Don’t Stop Believin’"?',
          },
          {
            value: 300,
            clue: 'Prince starred in and recorded the Oscar-winning soundtrack for this 1984 film.',
            answer: 'What is Purple Rain?',
          },
          {
            value: 400,
            clue: 'This 1985 charity supergroup single written by Michael Jackson and Lionel Richie raised funds for famine relief in Africa.',
            answer: 'What is "We Are the World"?',
          },
          {
            value: 500,
            clue: 'The very first music video ever aired on MTV on August 1, 1981, was this prophetic song by The Buggles.',
            answer: 'What is "Video Killed the Radio Star"?',
          },
        ],
      },
      {
        title: "90s Legends & Anthems",
        clues: [
          {
            value: 100,
            clue: 'In 1991, Nirvana brought grunge into the mainstream with this opening track from Nevermind.',
            answer: 'What is "Smells Like Teen Spirit"?',
          },
          {
            value: 200,
            clue: 'Whitney Houston’s powerhouse cover of this Dolly Parton ballad spent 14 weeks at #1 in 1992–93.',
            answer: 'What is "I Will Always Love You"?',
          },
          {
            value: 300,
            clue: 'This British girl group asked "If you wanna be my lover, you gotta get with my friends" in their 1996 debut smash.',
            answer: 'Who are the Spice Girls?',
          },
          {
            value: 400,
            clue: 'In 1999, this pop singer burst onto the charts with her pigtails and debut single "...Baby One More Time."',
            answer: 'Who is Britney Spears?',
          },
          {
            value: 500,
            clue: 'Alanis Morissette’s landmark 1995 alt-rock album featured "You Oughta Know" and "Ironic."',
            answer: 'What is Jagged Little Pill?',
          },
        ],
      },
      {
        title: "2000s Throwbacks",
        clues: [
          {
            value: 100,
            clue: 'OutKast’s infectious 2003 hit instructed listeners to "shake it like a Polaroid picture."',
            answer: 'What is "Hey Ya!"?',
          },
          {
            value: 200,
            clue: 'Beyoncé teamed up with Jay-Z on this brassy 2003 solo debut single.',
            answer: 'What is "Crazy in Love"?',
          },
          {
            value: 300,
            clue: 'In 2004, Usher ruled the radio with this crunk-infused club anthem featuring Lil Jon and Ludacris.',
            answer: 'What is "Yeah!"?',
          },
          {
            value: 400,
            clue: 'The Killers’ 2004 indie-rock staple has remained on the UK Singles Chart almost continuously for two decades.',
            answer: 'What is "Mr. Brightside"?',
            isDailyDouble: true,
          },
          {
            value: 500,
            clue: 'Eminem won an Academy Award for Best Original Song for this inspirational track from 8 Mile.',
            answer: 'What is "Lose Yourself"?',
          },
        ],
      },
      {
        title: "2010s Chart Toppers",
        clues: [
          {
            value: 100,
            clue: 'Mark Ronson and Bruno Mars spent 14 weeks at #1 in 2015 with this funk-pop smash.',
            answer: 'What is "Uptown Funk"?',
          },
          {
            value: 200,
            clue: 'Adele’s 2011 heartbreak album featured "Rolling in the Deep" and "Someone Like You."',
            answer: 'What is 21?',
          },
          {
            value: 300,
            clue: 'This 2017 Latin-pop remix featuring Luis Fonsi, Daddy Yankee, and Justin Bieber ruled the global charts for 16 weeks at #1.',
            answer: 'What is "Despacito"?',
          },
          {
            value: 400,
            clue: 'In 2019, Lil Nas X shattered the Billboard Hot 100 record with 19 weeks at #1 for this country-rap crossover.',
            answer: 'What is "Old Town Road"?',
          },
          {
            value: 500,
            clue: 'Ed Sheeran’s 2017 tropical-house pop song became one of the most-streamed tracks in Spotify history.',
            answer: 'What is "Shape of You"?',
          },
        ],
      },
      {
        title: "Today's Hits & Stars",
        clues: [
          {
            value: 100,
            clue: 'Taylor Swift’s record-shattering 2023–2024 global concert tour carried this title.',
            answer: 'What is The Eras Tour?',
          },
          {
            value: 200,
            clue: 'The Weeknd’s synth-wave hit "Blinding Lights" broke records as the longest-running song in the Billboard Hot 100 top 10 and #1 all-time chart song.',
            answer: 'What is "Blinding Lights"?',
          },
          {
            value: 300,
            clue: 'In 2023, Miley Cyrus swept Record of the Year at the Grammys with this self-love breakup anthem.',
            answer: 'What is "Flowers"?',
          },
          {
            value: 400,
            clue: 'This singer ruled summer 2024 with the breezy pop hit "Espresso."',
            answer: 'Who is Sabrina Carpenter?',
          },
          {
            value: 500,
            clue: 'At the 2024 Grammys, this artist became the first person in history to win Album of the Year four times.',
            answer: 'Who is Taylor Swift?',
          },
        ],
      },
    ],
    finalJeopardy: {
      category: 'Music Chart History',
      clue: 'Only one group has ever achieved the #1 Billboard Hot 100 song, #1 Billboard 200 album, and held all top 5 spots on the Hot 100 simultaneously — a feat they pulled off on April 4, 1964.',
      answer: 'Who are The Beatles?',
    },
  },
  {
    id: 'board-audio-music-70s-today',
    title: 'Audio Music: 70s to Today',
    theme: 'general',
    categories: [
      {
        title: '70s Classics',
        clues: [
          {
            value: 100,
            isAudioClue: true,
            audioQuery: 'Dancing Queen ABBA',
            clue: 'Listen to this 1976 disco classic and name the song & artist!',
            answer: '"Dancing Queen" — ABBA',
          },
          {
            value: 200,
            isAudioClue: true,
            audioQuery: 'Stayin Alive Bee Gees',
            clue: 'Listen to this 1977 disco anthem and name the song & artist!',
            answer: '"Stayin’ Alive" — Bee Gees',
          },
          {
            value: 300,
            isAudioClue: true,
            audioQuery: 'Hotel California Eagles',
            clue: 'Listen to this iconic 1976 rock track and name the song & artist!',
            answer: '"Hotel California" — Eagles',
          },
          {
            value: 400,
            isAudioClue: true,
            audioQuery: 'September Earth Wind and Fire',
            clue: 'Listen to this groovy 1978 hit and name the song & artist!',
            answer: '"September" — Earth, Wind & Fire',
          },
          {
            value: 500,
            isAudioClue: true,
            audioQuery: 'Dreams Fleetwood Mac',
            clue: 'Listen to this 1977 classic and name the song & artist!',
            answer: '"Dreams" — Fleetwood Mac',
            isDailyDouble: true,
          },
        ],
      },
      {
        title: '80s Hits',
        clues: [
          {
            value: 100,
            isAudioClue: true,
            audioQuery: 'Billie Jean Michael Jackson',
            clue: 'Listen to this 1982 pop smash and name the song & artist!',
            answer: '"Billie Jean" — Michael Jackson',
          },
          {
            value: 200,
            isAudioClue: true,
            audioQuery: 'Dont Stop Believin Journey',
            clue: 'Listen to this 1981 arena-rock anthem and name the song & artist!',
            answer: '"Don’t Stop Believin’" — Journey',
          },
          {
            value: 300,
            isAudioClue: true,
            audioQuery: 'Take On Me a-ha',
            clue: 'Listen to this 1985 synth-pop classic and name the song & artist!',
            answer: '"Take On Me" — a-ha',
          },
          {
            value: 400,
            isAudioClue: true,
            audioQuery: 'Girls Just Want to Have Fun Cyndi Lauper',
            clue: 'Listen to this 1983 anthem and name the song & artist!',
            answer: '"Girls Just Want to Have Fun" — Cyndi Lauper',
          },
          {
            value: 500,
            isAudioClue: true,
            audioQuery: 'Sweet Child O Mine Guns N Roses',
            clue: 'Listen to this 1987 rock classic and name the song & artist!',
            answer: '"Sweet Child o’ Mine" — Guns N’ Roses',
          },
        ],
      },
      {
        title: '90s Throwbacks',
        clues: [
          {
            value: 100,
            isAudioClue: true,
            audioQuery: 'Smells Like Teen Spirit Nirvana',
            clue: 'Listen to this 1991 grunge anthem and name the song & artist!',
            answer: '"Smells Like Teen Spirit" — Nirvana',
          },
          {
            value: 200,
            isAudioClue: true,
            audioQuery: 'Wannabe Spice Girls',
            clue: 'Listen to this 1996 pop smash and name the song & artist!',
            answer: '"Wannabe" — Spice Girls',
          },
          {
            value: 300,
            isAudioClue: true,
            audioQuery: 'Baby One More Time Britney Spears',
            clue: 'Listen to this 1998 debut hit and name the song & artist!',
            answer: '"...Baby One More Time" — Britney Spears',
          },
          {
            value: 400,
            isAudioClue: true,
            audioQuery: 'Wonderwall Oasis',
            clue: 'Listen to this 1995 Britpop classic and name the song & artist!',
            answer: '"Wonderwall" — Oasis',
          },
          {
            value: 500,
            isAudioClue: true,
            audioQuery: 'No Scrubs TLC',
            clue: 'Listen to this 1999 R&B classic and name the song & artist!',
            answer: '"No Scrubs" — TLC',
          },
        ],
      },
      {
        title: '2000s Favorites',
        clues: [
          {
            value: 100,
            isAudioClue: true,
            audioQuery: 'Hey Ya OutKast',
            clue: 'Listen to this 2003 hit and name the song & artist!',
            answer: '"Hey Ya!" — OutKast',
          },
          {
            value: 200,
            isAudioClue: true,
            audioQuery: 'Mr Brightside The Killers',
            clue: 'Listen to this 2004 rock favorite and name the song & artist!',
            answer: '"Mr. Brightside" — The Killers',
          },
          {
            value: 300,
            isAudioClue: true,
            audioQuery: 'Crazy in Love Beyonce',
            clue: 'Listen to this 2003 smash and name the song & artist!',
            answer: '"Crazy in Love" — Beyoncé',
          },
          {
            value: 400,
            isAudioClue: true,
            audioQuery: 'Yeah Usher',
            clue: 'Listen to this 2004 club hit and name the song & artist!',
            answer: '"Yeah!" — Usher',
            isDailyDouble: true,
          },
          {
            value: 500,
            isAudioClue: true,
            audioQuery: 'Umbrella Rihanna',
            clue: 'Listen to this 2007 chart-topper and name the song & artist!',
            answer: '"Umbrella" — Rihanna',
          },
        ],
      },
      {
        title: '2010s Smash Hits',
        clues: [
          {
            value: 100,
            isAudioClue: true,
            audioQuery: 'Uptown Funk Mark Ronson Bruno Mars',
            clue: 'Listen to this 2014 funk-pop hit and name the song & artist!',
            answer: '"Uptown Funk" — Mark Ronson ft. Bruno Mars',
          },
          {
            value: 200,
            isAudioClue: true,
            audioQuery: 'Rolling in the Deep Adele',
            clue: 'Listen to this 2010 powerhouse hit and name the song & artist!',
            answer: '"Rolling in the Deep" — Adele',
          },
          {
            value: 300,
            isAudioClue: true,
            audioQuery: 'Shake It Off Taylor Swift',
            clue: 'Listen to this 2014 pop smash and name the song & artist!',
            answer: '"Shake It Off" — Taylor Swift',
          },
          {
            value: 400,
            isAudioClue: true,
            audioQuery: 'Shape of You Ed Sheeran',
            clue: 'Listen to this 2017 mega-hit and name the song & artist!',
            answer: '"Shape of You" — Ed Sheeran',
          },
          {
            value: 500,
            isAudioClue: true,
            audioQuery: 'Old Town Road Lil Nas X',
            clue: 'Listen to this 2019 record-breaker and name the song & artist!',
            answer: '"Old Town Road" — Lil Nas X',
          },
        ],
      },
      {
        title: "Today's Chart Toppers",
        clues: [
          {
            value: 100,
            isAudioClue: true,
            audioQuery: 'Blinding Lights The Weeknd',
            clue: 'Listen to this synth-wave smash and name the song & artist!',
            answer: '"Blinding Lights" — The Weeknd',
          },
          {
            value: 200,
            isAudioClue: true,
            audioQuery: 'Flowers Miley Cyrus',
            clue: 'Listen to this Grammy-winning anthem and name the song & artist!',
            answer: '"Flowers" — Miley Cyrus',
          },
          {
            value: 300,
            isAudioClue: true,
            audioQuery: 'Espresso Sabrina Carpenter',
            clue: 'Listen to this 2024 summer smash and name the song & artist!',
            answer: '"Espresso" — Sabrina Carpenter',
          },
          {
            value: 400,
            isAudioClue: true,
            audioQuery: 'As It Was Harry Styles',
            clue: 'Listen to this 2022 global hit and name the song & artist!',
            answer: '"As It Was" — Harry Styles',
          },
          {
            value: 500,
            isAudioClue: true,
            audioQuery: 'Cruel Summer Taylor Swift',
            clue: 'Listen to this fan-favorite chart-topper and name the song & artist!',
            answer: '"Cruel Summer" — Taylor Swift',
          },
        ],
      },
    ],
    finalJeopardy: {
      category: 'Final Song Challenge',
      clue: 'Play the final song clip and name both the song title and the artist!',
      answer: '"Bohemian Rhapsody" — Queen',
    },
  },
  {
    id: 'board-video-clips-xmas-movies',
    title: 'Video Clips: Holiday Movie Moments',
    theme: 'christmas',
    categories: [
      {
        title: 'Buddy, Ralphie & Polar Express',
        clues: [
          {
            value: 100,
            isVideoClue: true,
            youtubeId: 'uIsgSQvsRj8',
            startSeconds: 15,
            endSeconds: 30,
            clue: 'Watch the frozen flagpole dare and name this 1983 Christmas classic!',
            answer: 'What is A Christmas Story?',
          },
          {
            value: 200,
            isVideoClue: true,
            youtubeId: 'HebbNljYRzE',
            startSeconds: 10,
            endSeconds: 25,
            clue: 'Watch the clip and name the movie (and the character shouting)!',
            answer: 'What is Elf (Buddy the Elf)?',
          },
          {
            value: 300,
            isVideoClue: true,
            youtubeId: 'NWS1dwrl2Lc',
            startSeconds: 15,
            endSeconds: 30,
            clue: 'Watch this animated musical scene and name the holiday film!',
            answer: 'What is The Polar Express?',
          },
        ],
      },
      {
        title: 'Lights & Lamps',
        clues: [
          {
            value: 100,
            isVideoClue: true,
            youtubeId: 'qdQ7tiWZHU8',
            startSeconds: 15,
            endSeconds: 30,
            clue: 'Watch Clark Griswold in action and name this 1989 holiday classic!',
            answer: "What is National Lampoon's Christmas Vacation?",
          },
          {
            value: 200,
            isVideoClue: true,
            youtubeId: 'F-Vz67p5kLQ',
            startSeconds: 15,
            endSeconds: 30,
            clue: 'Watch this "major award" arrive and name the 1983 movie!',
            answer: 'What is A Christmas Story?',
          },
          {
            value: 300,
            isVideoClue: true,
            youtubeId: 'sItcZ6dNcZU',
            startSeconds: 10,
            endSeconds: 25,
            clue: 'Name the character who finally gets the 25,000 lights working!',
            answer: 'Who is Clark Griswold?',
          },
        ],
      },
      {
        title: 'Classic Holiday Moments',
        clues: [
          {
            value: 100,
            isVideoClue: true,
            youtubeId: 'JmtCcLpoSe8',
            startSeconds: 15,
            endSeconds: 30,
            clue: 'Watch Ralphie unwrap his dream Red Ryder gift and name the movie!',
            answer: 'What is A Christmas Story?',
          },
          {
            value: 200,
            isVideoClue: true,
            youtubeId: 'oHVG2UrWNh0',
            startSeconds: 10,
            endSeconds: 25,
            clue: 'Name the movie featuring this disastrous holiday light display!',
            answer: "What is National Lampoon's Christmas Vacation?",
          },
          {
            value: 300,
            isVideoClue: true,
            youtubeId: 'FvWgThnWI9s',
            startSeconds: 10,
            endSeconds: 25,
            clue: 'Watch the heartwarming ending and name this 1946 Frank Capra classic!',
            answer: "What is It's a Wonderful Life?",
          },
        ],
      },
    ],
    finalJeopardy: {
      category: 'Final Holiday Scene',
      clue: 'Watch this restored 1946 finale: what happens every time a bell rings?',
      answer: 'An angel gets his wings!',
    },
  },
];
