// Football Knowledge — shared game engine (pure logic, no DOM, no network).
// The host's browser runs these functions; everyone else only sees the views it sends.

/* ====================== CARD DECK (configurable) ====================== */
// Exactly three categories. Add cards by adding keys to a category below.
// "pow" (power cards) is not a table category: power cards are actions and never go on a slot.
export const CATS = {
  in:  { label: 'Played In' },
  pos: { label: 'Position' },
  nat: { label: 'Nationality' },
  pow: { label: 'Power' },
};
export const COUNTRIES = { EN:'England', ES:'Spain', IT:'Italy', DE:'Germany', FR:'France', PT:'Portugal', NL:'Netherlands', TR:'Turkey', SA:'Saudi Arabia', US:'USA' };
export const CITIES = { LON:'London', MAN:'Manchester', LIV:'Liverpool', MAD:'Madrid', BCN:'Barcelona', MIL:'Milan', TUR:'Turin', ROM:'Rome', MUN:'Munich', PAR:'Paris', LIS:'Lisbon', IST:'Istanbul' };
export const POSITIONS = {
  GK:'Goalkeeper', CB:'Centre-back', RB:'Right-back', LB:'Left-back', DM:'Defensive midfielder', CM:'Central midfielder',
  AM:'Attacking midfielder', RW:'Right winger', LW:'Left winger', ST:'Striker',
  K:'Captain', W:'World Cup Winner', E:'Euro Winner', A:'Copa América Winner', L:'League Title Winner', C:'Cup Winner', U:'Europa League Winner', M:'Club World Cup Winner',
  RET:'Retired', O30:'Over 30',
};
export const SPECIAL_POS = { K:'Captained a club or their national team', W:'In a World Cup-winning squad', E:'In a European Championship-winning squad', A:'In a Copa América-winning squad', L:'Won a top-flight national league title', C:'Won a main national cup (FA Cup, Copa del Rey, Coppa Italia, DFB-Pokal…)', U:'Won the Europa League (or the UEFA Cup, its old name)', M:'Won the FIFA Club World Cup', RET:'Has retired from playing', O30:'Is 30 or older today' };
export const POWERS = { Y:'Yellow Card', R:'Red Card', S:'Switch Play', X:'Extra Time', I:'Intercept' };
export const POWER_TEXT = { Y:'The next player draws 2 cards. Ends your turn.', R:'The next player draws 3 cards. Ends your turn.', S:'Reverses the direction of play. Ends your turn.', X:'Adds 15 seconds to your clock. Play it before your card, once per turn. As your last card it wins.', I:'Take over someone else’s turn. No power cards after it, and a miss draws 3. As your last card you can also play it on your own turn: name a footballer for the table to win.' };
export const isSpecial = k => Object.prototype.hasOwnProperty.call(SPECIAL_POS, k);
export const NATS = {
  BRA:'Brazilian', ARG:'Argentinian', FRA:'French', ENG:'English', ESP:'Spanish', GER:'German', POR:'Portuguese', NED:'Dutch',
  ITA:'Italian', BEL:'Belgian', URU:'Uruguayan', CRO:'Croatian', EGY:'Egyptian', MAR:'Moroccan',
  WAL:'Welsh', SRB:'Serbian', SWE:'Swedish', ARM:'Armenian', KOR:'South Korean', JPN:'Japanese', MEX:'Mexican', COL:'Colombian',
  BUL:'Bulgarian', CIV:'Ivorian', NOR:'Norwegian', ALG:'Algerian', BIH:'Bosnian', TOG:'Togolese', SEN:'Senegalese', SCO:'Scottish',
  CZE:'Czech', GAB:'Gabonese', GHA:'Ghanaian', UKR:'Ukrainian', USA:'American', CAN:'Canadian', AUT:'Austrian', POL:'Polish',
  SVN:'Slovenian', TUR:'Turkish', DEN:'Danish', CHI:'Chilean', LBR:'Liberian', GEO:'Georgian', CRC:'Costa Rican', NGA:'Nigerian',
  SVK:'Slovak', MLI:'Malian', SUI:'Swiss', CMR:'Cameroonian', IRN:'Iranian', AUS:'Australian', RUS:'Russian', IRL:'Irish', ISL:'Icelandic',
};
// [category, key, copies]
export const DECK = [
  ...['EN','ES','IT','DE','FR'].map(k => ['in', k, 3]),
  ...['PT','NL','TR','SA','US'].map(k => ['in', k, 2]),
  ...['LON','MAD','MIL'].map(k => ['in', k, 2]),
  ...['MAN','LIV','BCN','TUR','ROM','MUN','PAR','LIS','IST'].map(k => ['in', k, 1]),
  ...['GK','CB','RB','LB','DM','CM','AM','RW','LW','ST'].map(k => ['pos', k, 2]),
  ...['K','W','E','A','L','C','U','M','RET','O30'].map(k => ['pos', k, 2]),
  ...['BRA','ARG','FRA','ENG','ESP','GER','POR','NED','ITA'].map(k => ['nat', k, 3]),
  ...['BEL','URU','CRO','EGY','MAR'].map(k => ['nat', k, 2]),
  ...['SWE','SRB','TUR','SEN','NGA','COL','ALG','POL','CMR','CIV'].map(k => ['nat', k, 2]),
  ['pow', 'Y', 6], ['pow', 'R', 4], ['pow', 'S', 6], ['pow', 'X', 6], ['pow', 'I', 5],
];
export const DECK_SIZE = DECK.reduce((s, d) => s + d[2], 0);
export const HAND_SIZE = 7;

/* ====================== FOOTBALLER DATABASE ====================== */
// name | nationality (national team) | positions | countries played club football in | honours (W World Cup, E Euro, A Copa América, K captain) | aliases
const RAW = `
Cristiano Ronaldo|POR|LW RW ST|EN ES IT PT SA|EK|cr7;cristiano;ronaldo
Wayne Rooney|ENG|ST AM|EN US|K|
Paul Scholes|ENG|CM AM|EN||
Ryan Giggs|WAL|LW CM|EN|K|
David Beckham|ENG|RW CM|EN ES IT FR US|K|becks
Rio Ferdinand|ENG|CB|EN|K|
Nemanja Vidić|SRB|CB|EN IT|K|
Patrice Evra|FRA|LB|EN IT FR|K|
Edwin van der Sar|NED|GK|EN IT NL|K|
Anderson|BRA|CM|EN IT PT|A|anderson oliveira
Ruud van Nistelrooy|NED|ST|EN ES DE NL||rvn
Robin van Persie|NED|ST|EN NL TR|K|rvp
Bruno Fernandes|POR|AM CM|EN IT PT|K|
Marcus Rashford|ENG|LW ST|EN ES||
Ángel Di María|ARG|RW LW|EN ES IT FR PT|WA|
Zlatan Ibrahimović|SWE|ST|EN ES IT FR NL US|K|zlatan;ibra
Paul Pogba|FRA|CM|EN IT FR|W|
Romelu Lukaku|BEL|ST|EN IT||
David de Gea|ESP|GK|EN ES IT||
Juan Mata|ESP|AM RW|EN ES TR|WE|
Radamel Falcao|COL|ST|EN ES FR PT TR|K|falcao
Casemiro|BRA|DM|EN ES PT|A|
Raphaël Varane|FRA|CB|EN ES FR|W|
Lisandro Martínez|ARG|CB LB DM|EN NL|WA|
Alexis Sánchez|CHI|LW RW ST|EN ES IT FR|A|alexis
Henrikh Mkhitaryan|ARM|AM|EN IT DE|K|
Edinson Cavani|URU|ST|EN ES IT FR|A|
Shinji Kagawa|JPN|AM|EN ES DE TR||
Javier Hernández|MEX|ST|EN ES DE US||chicharito
Diego Forlán|URU|ST|EN ES IT|A|
Gerard Piqué|ESP|CB|EN ES|WE|
Carlos Tevez|ARG|ST|EN IT|K|
Owen Hargreaves|ENG|DM RB|EN DE||
Dimitar Berbatov|BUL|ST|EN DE FR|K|
Michael Owen|ENG|ST|EN ES||
Mesut Özil|GER|AM|EN ES DE TR|W|
Sergio Agüero|ARG|ST|EN ES|A|kun aguero;kun
Kevin De Bruyne|BEL|AM CM|EN IT DE|K|kdb
David Silva|ESP|AM|EN ES|WEK|
Yaya Touré|CIV|CM DM|EN ES FR|K|
Vincent Kompany|BEL|CB|EN DE|K|
Erling Haaland|NOR|ST|EN DE||
Rodri|ESP|DM|EN ES|E|rodrigo hernandez
Bernardo Silva|POR|RW AM CM|EN FR PT||
Riyad Mahrez|ALG|RW|EN FR SA|K|
Phil Foden|ENG|AM LW|EN||
Kyle Walker|ENG|RB CB|EN IT|K|
Ederson|BRA|GK|EN PT TR|A|ederson moraes
İlkay Gündoğan|GER|CM|EN ES DE TR|K|
Leroy Sané|GER|RW LW|EN DE TR||
Raheem Sterling|ENG|LW RW|EN||
Gabriel Jesus|BRA|ST|EN|A|
Julián Álvarez|ARG|ST|EN ES|WA|
Samir Nasri|FRA|AM|EN ES FR TR||
Edin Džeko|BIH|ST|EN IT DE TR|K|
Mario Balotelli|ITA|ST|EN IT FR TR||
Emmanuel Adebayor|TOG|ST|EN ES FR TR|K|
Nicolas Anelka|FRA|ST|EN ES IT FR TR||
Rúben Dias|POR|CB|EN PT||
Joško Gvardiol|CRO|CB LB|EN DE||
Jack Grealish|ENG|LW AM|EN|K|
Frank Lampard|ENG|CM|EN US||
Mohamed Salah|EGY|RW|EN IT|K|mo salah
Virgil van Dijk|NED|CB|EN NL|K|vvd
Steven Gerrard|ENG|CM|EN US|K|
Fernando Torres|ESP|ST|EN ES IT|WEK|el nino
Luis Suárez|URU|ST|EN ES NL US|A|
Sadio Mané|SEN|LW ST|EN DE FR SA||
Roberto Firmino|BRA|ST AM|EN DE SA|A|bobby firmino
Alisson|BRA|GK|EN IT|A|alisson becker
Trent Alexander-Arnold|ENG|RB|EN ES||trent;taa
Xabi Alonso|ESP|DM CM|EN ES DE|WE|
Philippe Coutinho|BRA|AM LW|EN ES IT DE|A|
Javier Mascherano|ARG|DM CB|EN ES|K|
Dirk Kuyt|NED|RW ST|EN NL TR||
Jamie Carragher|ENG|CB|EN||
Fabinho|BRA|DM|EN FR SA||
Jordan Henderson|ENG|CM DM|EN NL SA|K|
Andrew Robertson|SCO|LB|EN|K|andy robertson
Darwin Núñez|URU|ST|EN ES PT SA||
Luis Díaz|COL|LW|EN DE PT||
Alexis Mac Allister|ARG|CM|EN|WA|
Florian Wirtz|GER|AM|EN DE||
Emre Can|GER|DM CB|EN IT DE|K|
Xherdan Shaqiri|SUI|RW AM|EN IT DE US||
Georginio Wijnaldum|NED|CM|EN IT FR NL SA|K|gini wijnaldum
Thierry Henry|FRA|ST LW|EN ES IT FR US|WEK|titi
Dennis Bergkamp|NED|ST AM|EN IT NL||
Patrick Vieira|FRA|DM CM|EN IT FR|WEK|
Robert Pirès|FRA|LW AM|EN ES FR|WE|
Cesc Fàbregas|ESP|CM AM|EN ES FR|WEK|cesc
Sol Campbell|ENG|CB|EN||
Ashley Cole|ENG|LB|EN IT US||
Bukayo Saka|ENG|RW|EN||
Martin Ødegaard|NOR|AM|EN ES NL|K|
Declan Rice|ENG|DM CM|EN|K|
William Saliba|FRA|CB|EN FR||
Pierre-Emerick Aubameyang|GAB|ST|EN ES FR SA|K|auba
Santi Cazorla|ESP|CM AM|EN ES|E|
Olivier Giroud|FRA|ST|EN IT FR US|W|
Lukas Podolski|GER|LW ST|EN IT DE TR|W|poldi
Per Mertesacker|GER|CB|EN DE|WK|
Emmanuel Petit|FRA|DM CM|EN ES FR|WE|
Kai Havertz|GER|ST AM|EN DE||
Granit Xhaka|SUI|CM DM|EN DE|K|
Gabriel Martinelli|BRA|LW|EN||
Jorginho|ITA|DM|EN IT|E|
Thomas Partey|GHA|DM CM|EN ES||
Petr Čech|CZE|GK|EN FR|K|
Jens Lehmann|GER|GK|EN IT DE||
Marc Overmars|NED|LW|EN ES NL||
Kolo Touré|CIV|CB|EN||
Didier Drogba|CIV|ST|EN FR TR US|K|
John Terry|ENG|CB|EN|K|
Eden Hazard|BEL|LW AM|EN ES FR|K|
N'Golo Kanté|FRA|DM CM|EN FR SA|W|
Michael Essien|GHA|CM DM|EN ES IT FR||
Claude Makélélé|FRA|DM|EN ES FR||
Arjen Robben|NED|RW|EN ES DE NL||
Willian|BRA|RW LW|EN|A|
Diego Costa|ESP|ST|EN ES PT||
Thibaut Courtois|BEL|GK|EN ES||
César Azpilicueta|ESP|RB CB|EN ES FR|K|azpi
Andriy Shevchenko|UKR|ST|EN IT|K|sheva
Hernán Crespo|ARG|ST|EN IT||
Ricardo Carvalho|POR|CB|EN ES FR PT|E|
Gianfranco Zola|ITA|ST AM|EN IT||
Thiago Silva|BRA|CB|EN IT FR|AK|
Cole Palmer|ENG|AM RW|EN||
Enzo Fernández|ARG|CM|EN PT|WA|
Mason Mount|ENG|AM CM|EN NL||
Álvaro Morata|ESP|ST|EN ES IT TR|EK|
Gonzalo Higuaín|ARG|ST|EN ES IT US||pipita
Christian Pulisic|USA|LW RW AM|EN IT DE||
Antonio Rüdiger|GER|CB|EN ES IT DE||
Hakim Ziyech|MAR|RW|EN NL TR||
Achraf Hakimi|MAR|RB|ES IT DE FR||
Harry Kane|ENG|ST|EN DE|K|
Son Heung-min|KOR|LW ST|EN DE US|K|son;sonny;heung min son
Gareth Bale|WAL|RW LW|EN ES US|K|
Luka Modrić|CRO|CM|EN ES IT|K|
Christian Eriksen|DEN|AM CM|EN IT NL||
Hugo Lloris|FRA|GK|EN FR US|WK|
Jürgen Klinsmann|GER|ST|EN IT DE FR|WEK|
Rafael van der Vaart|NED|AM|EN ES DE NL||
Zinedine Zidane|FRA|AM|ES IT FR|WEK|zizou
Ronaldo Nazário|BRA|ST|ES IT NL|WA|ronaldo;r9;ronaldo fenomeno
Luís Figo|POR|RW|ES IT PT|K|
Raúl|ESP|ST|ES DE US|K|raul gonzalez
Iker Casillas|ESP|GK|ES PT|WEK|
Sergio Ramos|ESP|CB RB|ES FR|WEK|
Karim Benzema|FRA|ST|ES FR SA|K|
Kaká|BRA|AM|ES IT US|W|ricardo kaka
Roberto Carlos|BRA|LB|ES IT TR|WA|
Fabio Cannavaro|ITA|CB|ES IT|WK|
Toni Kroos|GER|CM|ES DE|W|
Marcelo|BRA|LB|ES|K|
Vinícius Júnior|BRA|LW|ES||vinicius;vini;vini jr;vinicius jr
Jude Bellingham|ENG|AM CM|EN ES DE||
Kylian Mbappé|FRA|ST LW|ES FR|WK|
Federico Valverde|URU|CM RW|ES||fede valverde
Wesley Sneijder|NED|AM|ES IT FR NL TR|K|
Clarence Seedorf|NED|CM AM|ES IT NL||
Fernando Hierro|ESP|CB DM|EN ES|K|
Fernando Redondo|ARG|DM|ES IT||
Dani Carvajal|ESP|RB|ES DE|E|
James Rodríguez|COL|AM|EN ES DE FR PT|K|james
Éder Militão|BRA|CB|ES PT|A|
Rodrygo|BRA|RW LW|ES||
Aurélien Tchouaméni|FRA|DM|ES FR||
Eduardo Camavinga|FRA|CM DM|ES FR||
Lionel Messi|ARG|RW AM ST|ES FR US|WAK|leo messi;leo
Xavi|ESP|CM|ES|WEK|xavi hernandez
Andrés Iniesta|ESP|CM AM LW|ES|WEK|
Carles Puyol|ESP|CB RB|ES|WEK|
Sergio Busquets|ESP|DM|ES US|WEK|
Neymar|BRA|LW|ES FR SA|K|neymar jr
Ronaldinho|BRA|LW AM|ES IT FR|WA|
Rivaldo|BRA|LW AM|ES IT|WA|
Samuel Eto'o|CMR|ST|EN ES IT TR|K|
Johan Cruyff|NED|ST AM|ES NL US|K|cruijff
Hristo Stoichkov|BUL|LW ST|ES IT US|K|
Ronald Koeman|NED|CB DM|ES NL|E|
Pep Guardiola|ESP|DM|ES IT|K|
Patrick Kluivert|NED|ST|EN ES IT NL||
Dani Alves|BRA|RB|ES IT FR|AK|daniel alves
Ivan Rakitić|CRO|CM|ES DE SA||
Antoine Griezmann|FRA|ST AM|ES|W|
Ousmane Dembélé|FRA|RW|ES DE FR|W|
Frenkie de Jong|NED|CM|ES NL||
Robert Lewandowski|POL|ST|ES DE|K|lewa
Pedri|ESP|CM AM|ES|E|
Lamine Yamal|ESP|RW|ES|E|yamal
Raphinha|BRA|RW LW|EN ES FR PT||
Marc-André ter Stegen|GER|GK|ES DE|K|
Jordi Alba|ESP|LB|ES US|E|
David Villa|ESP|ST|ES US|WE|
Gary Lineker|ENG|ST|EN ES|K|
Diego Maradona|ARG|AM ST|ES IT|WK|maradona
Romário|BRA|ST|ES NL|WA|
Edgar Davids|NED|CM DM|EN ES IT NL||
Jules Koundé|FRA|RB CB|ES FR||
Eric Abidal|FRA|LB CB|ES FR||
Seydou Keita|MLI|CM|ES FR|K|
Diego Godín|URU|CB|ES IT|AK|
Koke|ESP|CM|ES|K|
Jan Oblak|SVN|GK|ES PT|K|
Diego Simeone|ARG|DM CM|ES IT|A|cholo
Christian Vieri|ITA|ST|ES IT FR||bobo vieri
João Félix|POR|ST AM|EN ES IT PT SA||
Arda Turan|TUR|AM LW|ES TR|K|
Thomas Müller|GER|AM ST|DE|W|
Manuel Neuer|GER|GK|DE|WK|
Philipp Lahm|GER|RB LB DM|DE|WK|
Bastian Schweinsteiger|GER|CM DM|EN DE US|WK|schweini
Franck Ribéry|FRA|LW|IT DE FR TR||
Joshua Kimmich|GER|DM RB|DE|K|
Alphonso Davies|CAN|LB|DE||
David Alaba|AUT|CB LB|ES DE|K|
Oliver Kahn|GER|GK|DE|EK|
Lothar Matthäus|GER|CM|IT DE US|WEK|
Gerd Müller|GER|ST|DE US|WE|
Franz Beckenbauer|GER|CB|DE US|WEK|der kaiser
Michael Ballack|GER|CM|EN DE|K|
Kingsley Coman|FRA|RW LW|IT DE FR SA||
Mario Götze|GER|AM|DE NL|W|
Mario Mandžukić|CRO|ST|ES IT DE||
Thiago Alcântara|ESP|CM|EN ES DE||
Javi Martínez|ESP|DM CB|ES DE|WE|
Luca Toni|ITA|ST|IT DE|W|
Leon Goretzka|GER|CM|DE||
Michael Olise|FRA|RW|EN DE||
Marco Reus|GER|LW AM|DE US|K|
Mats Hummels|GER|CB|IT DE|WK|
Jadon Sancho|ENG|RW LW|EN DE||
Nuri Şahin|TUR|CM|EN ES DE NL TR||
Ciro Immobile|ITA|ST|ES IT DE TR|EK|
Karl-Heinz Riedle|GER|ST|EN IT DE|W|
Andreas Möller|GER|AM|IT DE|WE|
Paulo Sousa|POR|CM|IT DE PT||
Jürgen Kohler|GER|CB|IT DE|WE|
Gianluigi Buffon|ITA|GK|IT FR|WK|gigi buffon
Alessandro Del Piero|ITA|ST|IT|WK|
Pavel Nedvěd|CZE|AM LW|IT|K|
Andrea Pirlo|ITA|CM DM|IT US|W|
Giorgio Chiellini|ITA|CB LB|IT US|EK|
Leonardo Bonucci|ITA|CB|IT DE TR|EK|
Paulo Dybala|ARG|ST AM|IT|W|
David Trezeguet|FRA|ST|ES IT FR|WE|trezegol
Filippo Inzaghi|ITA|ST|IT|W|pippo inzaghi
Arturo Vidal|CHI|CM|ES IT DE|A|
Claudio Marchisio|ITA|CM|IT||
Gianluca Vialli|ITA|ST|EN IT|K|
Michel Platini|FRA|AM|IT FR|EK|
Roberto Baggio|ITA|AM ST|IT||
Dušan Vlahović|SRB|ST|IT||
Matthijs de Ligt|NED|CB|EN IT DE NL|K|
Wojciech Szczęsny|POL|GK|EN ES IT||
Federico Chiesa|ITA|RW LW|EN IT|E|
Paolo Maldini|ITA|LB CB|IT|K|
Franco Baresi|ITA|CB|IT|WK|
Marco van Basten|NED|ST|IT NL|E|
Ruud Gullit|NED|AM ST|EN IT NL|EK|
Frank Rijkaard|NED|DM CB|ES IT NL|E|
Gennaro Gattuso|ITA|DM|IT|W|rino gattuso
Alessandro Nesta|ITA|CB|IT|W|
Rafael Leão|POR|LW|IT FR PT||
Theo Hernández|FRA|LB|ES IT SA||theo
Mike Maignan|FRA|GK|IT FR||
George Weah|LBR|ST|EN IT FR|K|
Dida|BRA|GK|IT|WA|
Cafu|BRA|RB|IT|WAK|
Alexandre Pato|BRA|ST|EN IT US||
Robinho|BRA|LW ST|EN ES IT TR|A|
Hakan Çalhanoğlu|TUR|CM DM|IT DE|K|
Javier Zanetti|ARG|RB DM|IT|K|pupi zanetti
Diego Milito|ARG|ST|ES IT||
Lautaro Martínez|ARG|ST|IT|WAK|lautaro
Júlio César|BRA|GK|EN IT PT|A|julio cesar
Maicon|BRA|RB|EN IT FR|A|
Lúcio|BRA|CB|IT DE|WK|
Esteban Cambiasso|ARG|CM DM|EN ES IT||
Walter Samuel|ARG|CB|ES IT||
Nicolò Barella|ITA|CM|IT|E|
Marcus Thuram|FRA|ST|IT DE FR||
Marco Verratti|ITA|CM|FR|E|
Marquinhos|BRA|CB|IT FR|AK|
Gianluigi Donnarumma|ITA|GK|EN IT FR|EK|gigio
Khvicha Kvaratskhelia|GEO|LW|IT FR||kvara
Vitinha|POR|CM|EN FR PT||
Keylor Navas|CRC|GK|EN ES FR|K|
Javier Pastore|ARG|AM|IT FR||
Pauleta|POR|ST|ES FR PT|K|
Dries Mertens|BEL|ST LW|IT NL TR||
Marek Hamšík|SVK|AM CM|IT TR|K|
Lorenzo Insigne|ITA|LW|IT|EK|
Kalidou Koulibaly|SEN|CB|EN IT SA|K|
Victor Osimhen|NGA|ST|IT DE FR TR||
Scott McTominay|SCO|CM|EN IT||
Pepe Reina|ESP|GK|EN ES IT DE|WE|
Raúl Albiol|ESP|CB|ES IT|WE|
Francesco Totti|ITA|ST AM|IT|WK|
Daniele De Rossi|ITA|DM|IT|WK|
Gabriel Batistuta|ARG|ST|IT|A|batigol
Miralem Pjanić|BIH|CM|ES IT FR TR||
Mehdi Benatia|MAR|CB|IT DE|K|
Fabien Barthez|FRA|GK|EN FR|WE|
Didier Deschamps|FRA|DM|EN ES IT FR|WEK|
Marcel Desailly|FRA|CB DM|EN IT FR|WEK|
Lilian Thuram|FRA|RB CB|ES IT FR|WE|
Dimitri Payet|FRA|AM LW|EN FR||
Ludovic Giuly|FRA|RW|ES IT FR||
Thomas Lemar|FRA|LW AM|ES FR|W|
Deco|POR|AM|EN ES PT||
Nani|POR|RW LW|EN ES IT PT TR US|E|
Pepe|POR|CB|ES PT TR|E|kepler pepe
João Cancelo|POR|RB LB|EN ES IT DE PT SA||
Diogo Jota|POR|LW ST|EN PT||
Kieran Trippier|ENG|RB|EN ES||
Steve McManaman|ENG|RW AM|EN ES||macca
Dani Olmo|ESP|AM|ES DE|E|
Mohamed Elneny|EGY|CM DM|EN TR||
Omar Marmoush|EGY|ST LW|EN DE||
Mido|EGY|ST|EN ES IT FR NL||ahmed hossam
Sofyan Amrabat|MAR|DM|EN IT NL TR||
Yassine Bounou|MAR|GK|ES SA||bono
Noussair Mazraoui|MAR|RB|EN DE NL||
Brahim Díaz|MAR|AM RW|EN ES IT||brahim
Youssef En-Nesyri|MAR|ST|ES TR||
Jan Vertonghen|BEL|CB LB|EN NL PT|K|
Toby Alderweireld|BEL|CB|EN ES NL||
Marouane Fellaini|BEL|CM|EN||
Axel Witsel|BEL|DM CM|ES DE PT||
Leandro Trossard|BEL|LW|EN||
Youri Tielemans|BEL|CM|EN FR||
Davor Šuker|CRO|ST|EN ES DE|K|
Mateo Kovačić|CRO|CM|EN ES IT||
Ivan Perišić|CRO|LW|EN IT DE NL||
Dejan Lovren|CRO|CB|EN FR||
Rodrigo Bentancur|URU|CM|EN IT||
Ronald Araújo|URU|CB RB|ES||
Memphis Depay|NED|ST LW|EN ES FR NL||memphis
Denzel Dumfries|NED|RB|IT NL||
Cody Gakpo|NED|LW ST|EN NL||
Ryan Gravenberch|NED|DM CM|EN DE NL||
Jaap Stam|NED|CB|EN IT NL||
Phillip Cocu|NED|CM|ES NL|K|
Mark van Bommel|NED|DM|ES IT DE NL|K|
Giovanni van Bronckhorst|NED|LB|EN ES NL|K|gio
Marco Materazzi|ITA|CB|EN IT|W|
Gianluca Zambrotta|ITA|RB LB|ES IT|W|
Riccardo Calafiori|ITA|CB LB|EN IT||
Sandro Tonali|ITA|CM|EN IT||
Pedro|ESP|RW LW|EN ES IT|WE|pedro rodriguez
Marco Asensio|ESP|RW AM|EN ES FR TR||
Isco|ESP|AM|ES||
Fernando Morientes|ESP|ST|EN ES FR||
Fernando Llorente|ESP|ST|EN ES IT|WE|
Mikel Arteta|ESP|CM|EN ES FR|K|
Álvaro Arbeloa|ESP|RB|EN ES|WE|
Jesús Navas|ESP|RW RB|EN ES|WEK|
Jérôme Boateng|GER|CB|EN DE FR|W|
Miroslav Klose|GER|ST|IT DE|W|
André Schürrle|GER|LW|EN DE|W|
Timo Werner|GER|ST|EN DE||
Serge Gnabry|GER|RW|EN DE||
Jamal Musiala|GER|AM|DE||
Benjamin Pavard|FRA|RB CB|IT DE FR|W|
Lucas Hernández|FRA|LB CB|ES DE FR|W|
Blaise Matuidi|FRA|CM|IT FR US|W|
Adrien Rabiot|FRA|CM|IT FR||
Laurent Koscielny|FRA|CB|EN FR|K|
Mathieu Flamini|FRA|DM|EN ES IT FR||
Gaël Clichy|FRA|LB|EN TR||
Bacary Sagna|FRA|RB|EN FR||
Éric Cantona|FRA|ST|EN FR|K|king eric
Laurent Blanc|FRA|CB|EN ES IT FR|WE|
Youri Djorkaeff|FRA|AM|EN IT DE FR US|WE|
Joe Cole|ENG|AM LW|EN FR US||
Peter Crouch|ENG|ST|EN||
Ashley Young|ENG|LW RB|EN IT||
Paul Gascoigne|ENG|CM|EN IT||gazza
David Platt|ENG|CM|EN IT|K|
Glenn Hoddle|ENG|CM|EN FR||
Chris Waddle|ENG|RW|EN FR||
Mark Hughes|WAL|ST|EN ES DE||
Ian Rush|WAL|ST|EN IT||
Juan Sebastián Verón|ARG|CM|EN IT||veron
Gabriel Heinze|ARG|LB CB|EN ES IT FR||
Martín Demichelis|ARG|CB|EN ES DE||
Mauro Icardi|ARG|ST|IT FR TR|K|
Alejandro Garnacho|ARG|LW|EN|A|
Pablo Zabaleta|ARG|RB|EN ES||
Juan Román Riquelme|ARG|AM|ES|K|riquelme
Emiliano Martínez|ARG|GK|EN ES|WA|dibu martinez;emi martinez
Cristian Romero|ARG|CB|EN IT|WA|cuti romero
Rodrigo De Paul|ARG|CM|ES IT US|WA|
Nahuel Molina|ARG|RB|ES IT|WA|
Leandro Paredes|ARG|DM|IT FR|WA|
Lucas Moura|BRA|RW|EN FR||
Oscar|BRA|AM|EN||
Ramires|BRA|CM|EN PT||
David Luiz|BRA|CB|EN FR PT||
Fernandinho|BRA|DM|EN|AK|
Douglas Costa|BRA|LW RW|IT DE US||
Alex Sandro|BRA|LB|IT PT|A|
Antony|BRA|RW|EN ES NL||
Richarlison|BRA|ST|EN|A|
Adriano|BRA|ST|IT|A|
Gilberto Silva|BRA|DM|EN|WA|
Zé Roberto|BRA|LW LB|ES DE||
Giovane Élber|BRA|ST|DE FR||elber
Peter Schmeichel|DEN|GK|EN PT|E|
`;

export const PLAYERS = RAW.trim().split('\n').map((line, id) => {
  const [name, nat, pos, ctry, hon, al] = line.split('|').map(s => (s || '').trim());
  return {
    id, name, nat,
    pos: new Set(pos.split(' ').filter(Boolean)),
    countries: new Set(ctry.split(' ').filter(Boolean)),
    hon: new Set(hon.split('').filter(Boolean)),
    aliases: (al || '').split(';').map(s => s.trim()).filter(Boolean),
  };
});

// League title (L) and main national cup (C): most players on the list won both, so only the exceptions are listed.
// Cups = the main national cup only (FA Cup, Copa del Rey, Coppa Italia, DFB-Pokal, Coupe de France, Taça de Portugal, KNVB Cup, Copa do Brasil…), not league cups or super cups.
const NO_LEAGUE = new Set(['Bruno Fernandes','Marcus Rashford','Steven Gerrard','Fernando Torres','Jamie Carragher','Bukayo Saka','Martin Ødegaard','Declan Rice','William Saliba','Pierre-Emerick Aubameyang','Santi Cazorla','Per Mertesacker','Kai Havertz','Gabriel Martinelli','Jorginho','Thomas Partey','Mason Mount','Christian Pulisic','Son Heung-min','Hugo Lloris','Antoine Griezmann','Gary Lineker','Marco Reus','Jadon Sancho','Ciro Immobile','Dušan Vlahović','Pauleta','Marek Hamšík','Lorenzo Insigne','Dimitri Payet','Omar Marmoush','Sofyan Amrabat','Youssef En-Nesyri','Marouane Fellaini','Leandro Trossard','Riccardo Calafiori','Sandro Tonali','Timo Werner','Laurent Koscielny','Bacary Sagna','Youri Djorkaeff','Peter Crouch','Alejandro Garnacho','Emiliano Martínez','Cristian Romero','Rodrigo De Paul','Nahuel Molina','Richarlison','Emmanuel Adebayor']);
const NO_CUP = new Set(['Rio Ferdinand','Nemanja Vidić','Javier Hernández','Diego Forlán','Dimitar Berbatov','Samir Nasri','Darwin Núñez','Alexis Mac Allister','Martin Ødegaard','Declan Rice','William Saliba','Kai Havertz','Gabriel Martinelli','Jorginho','Thomas Partey','Cole Palmer','Enzo Fernández','Mason Mount','Harry Kane','Son Heung-min','Jürgen Klinsmann','Ronaldinho','Christian Vieri','João Félix','Michael Olise','Karl-Heinz Riedle','David Trezeguet','Franco Baresi','Rafael Leão','Theo Hernández','Mike Maignan','Alexandre Pato','Marcus Thuram','Dimitri Payet','Thomas Lemar','Kieran Trippier','Omar Marmoush','Youssef En-Nesyri','Leandro Trossard','Davor Šuker','Riccardo Calafiori','Sandro Tonali','Fernando Llorente','Timo Werner','Chris Waddle','Cristian Romero','Rodrigo De Paul','Nahuel Molina','Oscar','Richarlison']);
for (const set of [NO_LEAGUE, NO_CUP]) for (const n of set) if (!PLAYERS.some(p => p.name === n)) throw new Error('Unknown player in honours list: ' + n);
for (const p of PLAYERS) { if (!NO_LEAGUE.has(p.name)) p.hon.add('L'); if (!NO_CUP.has(p.name)) p.hon.add('C'); }

// name | date of birth (YYYY or YYYY-MM-DD) | cities played club football in | R = retired
// Cities: LON London, MAN Manchester, LIV Liverpool, MAD Madrid, BCN Barcelona, MIL Milan, TUR Turin, ROM Rome, MUN Munich, PAR Paris, LIS Lisbon, IST Istanbul
const BIO = `
Cristiano Ronaldo|1985-02-05|MAN MAD TUR LIS|
Wayne Rooney|1985-10-24|MAN LIV|R
Paul Scholes|1974|MAN|R
Ryan Giggs|1973|MAN|R
David Beckham|1975|MAN MAD MIL PAR|R
Rio Ferdinand|1978|LON MAN|R
Nemanja Vidić|1981|MAN MIL|R
Patrice Evra|1981|MAN TUR LON|R
Edwin van der Sar|1970|MAN TUR LON|R
Anderson|1988|MAN|R
Ruud van Nistelrooy|1976|MAN MAD|R
Robin van Persie|1983|LON MAN IST|R
Bruno Fernandes|1994-09-08|MAN LIS|
Marcus Rashford|1997-10-31|MAN BCN|
Ángel Di María|1988-02-14|MAD MAN PAR TUR LIS|
Zlatan Ibrahimović|1981|TUR MIL BCN PAR MAN|R
Paul Pogba|1993-03-15|MAN TUR|
Romelu Lukaku|1993-05-13|LON LIV MAN MIL ROM|
David de Gea|1990-11-07|MAD MAN|
Juan Mata|1988-04-28|LON MAN IST|
Radamel Falcao|1986-02-10|MAD MAN LON IST|
Casemiro|1992-02-23|MAD MAN|
Raphaël Varane|1993|MAD MAN|R
Lisandro Martínez|1998-01-18|MAN|
Alexis Sánchez|1988-12-19|BCN LON MAN MIL|
Henrikh Mkhitaryan|1989-01-21|MAN LON ROM MIL|
Edinson Cavani|1987-02-14|PAR MAN|
Shinji Kagawa|1989-03-17|MAN|
Javier Hernández|1988-06-01|MAN MAD LON|
Diego Forlán|1979|MAN MAD MIL|R
Gerard Piqué|1987|MAN BCN|R
Carlos Tevez|1984|LON MAN TUR|R
Owen Hargreaves|1981|MUN MAN|R
Dimitar Berbatov|1981|LON MAN|R
Michael Owen|1979|LIV MAD MAN|R
Mesut Özil|1988|MAD LON IST|R
Sergio Agüero|1988|MAD MAN BCN|R
Kevin De Bruyne|1991-06-28|LON MAN|
David Silva|1986|MAN|R
Yaya Touré|1983|BCN MAN|R
Vincent Kompany|1986|MAN|R
Erling Haaland|2000-07-21||
Rodri|1996-06-22|MAD MAN|
Bernardo Silva|1994-08-10|MAN LIS|
Riyad Mahrez|1991-02-21|MAN|
Phil Foden|2000-05-28|MAN|
Kyle Walker|1990-05-28|LON MAN MIL|
Ederson|1993-08-17|MAN LIS IST|
İlkay Gündoğan|1990-10-24|MAN BCN IST|
Leroy Sané|1996-01-11|MAN MUN IST|
Raheem Sterling|1994-12-08|LIV MAN LON|
Gabriel Jesus|1997-04-03|MAN LON|
Julián Álvarez|2000-01-31|MAN MAD|
Samir Nasri|1987|LON MAN|R
Edin Džeko|1986-03-17|MAN ROM MIL IST|
Mario Balotelli|1990-08-12|MIL MAN LIV|
Emmanuel Adebayor|1984|LON MAN MAD IST|R
Nicolas Anelka|1979|PAR LON MAD LIV MAN IST TUR|R
Rúben Dias|1997-05-14|MAN LIS|
Joško Gvardiol|2002-01-23|MAN|
Jack Grealish|1995-09-10|MAN LIV|
Frank Lampard|1978|LON MAN|R
Mohamed Salah|1992-06-15|LON ROM LIV|
Virgil van Dijk|1991-07-08|LIV|
Steven Gerrard|1980|LIV|R
Fernando Torres|1984|MAD LIV LON MIL|R
Luis Suárez|1987-01-24|LIV BCN MAD|
Sadio Mané|1992-04-10|LIV MUN|
Roberto Firmino|1991-10-02|LIV|
Alisson|1992-10-02|ROM LIV|
Trent Alexander-Arnold|1998-10-07|LIV MAD|
Xabi Alonso|1981|LIV MAD MUN|R
Philippe Coutinho|1992-06-12|MIL LIV BCN MUN|
Javier Mascherano|1984|LON LIV BCN|R
Dirk Kuyt|1980|LIV IST|R
Jamie Carragher|1978|LIV|R
Fabinho|1993-10-23|LIV|
Jordan Henderson|1990-06-17|LIV LON|
Andrew Robertson|1994-03-11|LIV|
Darwin Núñez|1999-06-24|LIV LIS|
Luis Díaz|1997-01-13|LIV MUN|
Alexis Mac Allister|1998-12-24|LIV|
Florian Wirtz|2003-05-03|LIV|
Emre Can|1994-01-12|MUN LIV TUR|
Xherdan Shaqiri|1991-10-10|MUN MIL LIV|
Georginio Wijnaldum|1990-11-11|LIV PAR ROM|
Thierry Henry|1977|TUR LON BCN|R
Dennis Bergkamp|1969|MIL LON|R
Patrick Vieira|1976|MIL LON TUR MAN|R
Robert Pirès|1973|LON|R
Cesc Fàbregas|1987|LON BCN|R
Sol Campbell|1974|LON|R
Ashley Cole|1980|LON ROM|R
Bukayo Saka|2001-09-05|LON|
Martin Ødegaard|1998-12-17|MAD LON|
Declan Rice|1999-01-14|LON|
William Saliba|2001-03-24|LON|
Pierre-Emerick Aubameyang|1989-06-18|LON BCN|
Santi Cazorla|1984-12-13|LON|
Olivier Giroud|1986-09-30|LON MIL|
Lukas Podolski|1985-06-04|MUN LON MIL IST|
Per Mertesacker|1984|LON|R
Emmanuel Petit|1970|LON BCN|R
Kai Havertz|1999-06-11|LON|
Granit Xhaka|1992-09-27|LON|
Gabriel Martinelli|2001-06-18|LON|
Jorginho|1991-12-20|LON|
Thomas Partey|1993-06-13|MAD LON|
Petr Čech|1982|LON|R
Jens Lehmann|1969|MIL LON|R
Marc Overmars|1973|LON BCN|R
Kolo Touré|1981|LON MAN LIV|R
Didier Drogba|1978|LON IST|R
John Terry|1980|LON|R
Eden Hazard|1991|LON MAD|R
N'Golo Kanté|1991-03-29|LON|
Michael Essien|1982|LON MAD MIL|R
Claude Makélélé|1973|MAD LON PAR|R
Arjen Robben|1984|LON MAD MUN|R
Willian|1988-08-09|LON|
Diego Costa|1988-10-07|MAD LON|
Thibaut Courtois|1992-05-11|MAD LON|
César Azpilicueta|1989-08-28|LON MAD|
Andriy Shevchenko|1976|MIL LON|R
Hernán Crespo|1975|MIL ROM LON|R
Ricardo Carvalho|1978|LON MAD|R
Gianfranco Zola|1966|LON|R
Thiago Silva|1984-09-22|MIL PAR LON|
Cole Palmer|2002-05-06|MAN LON|
Enzo Fernández|2001-01-17|LON LIS|
Mason Mount|1999-01-10|LON MAN|
Álvaro Morata|1992-10-23|MAD TUR LON MIL IST|
Gonzalo Higuaín|1987|MAD TUR MIL LON|R
Christian Pulisic|1998-09-18|LON MIL|
Antonio Rüdiger|1993-03-03|ROM LON MAD|
Hakim Ziyech|1993-03-19|LON IST|
Achraf Hakimi|1998-11-04|MAD MIL PAR|
Harry Kane|1993-07-28|LON MUN|
Son Heung-min|1992-07-08|LON|
Gareth Bale|1989|LON MAD|R
Luka Modrić|1985-09-09|LON MAD MIL|
Christian Eriksen|1992-02-14|LON MIL MAN|
Hugo Lloris|1986-12-26|LON|
Jürgen Klinsmann|1964|MIL LON MUN|R
Rafael van der Vaart|1983|MAD LON|R
Zinedine Zidane|1972|TUR MAD|R
Ronaldo Nazário|1976|BCN MIL MAD|R
Luís Figo|1972|LIS BCN MAD MIL|R
Raúl|1977|MAD|R
Iker Casillas|1981|MAD|R
Sergio Ramos|1986-03-30|MAD PAR|
Karim Benzema|1987-12-19|MAD|
Kaká|1982|MIL MAD|R
Roberto Carlos|1973|MIL MAD IST|R
Fabio Cannavaro|1973|MIL TUR MAD|R
Toni Kroos|1990|MUN MAD|R
Marcelo|1988|MAD|R
Vinícius Júnior|2000-07-12|MAD|
Jude Bellingham|2003-06-29|MAD|
Kylian Mbappé|1998-12-20|PAR MAD|
Federico Valverde|1998-07-22|MAD|
Wesley Sneijder|1984|MAD MIL IST|R
Clarence Seedorf|1976|MAD MIL|R
Fernando Hierro|1968|MAD|R
Fernando Redondo|1969|MAD MIL|R
Dani Carvajal|1992-01-11|MAD|
James Rodríguez|1991-07-12|MAD MUN LIV|
Éder Militão|1998-01-18|MAD|
Rodrygo|2001-01-09|MAD|
Aurélien Tchouaméni|2000-01-27|MAD|
Eduardo Camavinga|2002-11-10|MAD|
Lionel Messi|1987-06-24|BCN PAR|
Xavi|1980|BCN|R
Andrés Iniesta|1984|BCN|R
Carles Puyol|1978|BCN|R
Sergio Busquets|1988|BCN|R
Neymar|1992-02-05|BCN PAR|
Ronaldinho|1980|PAR BCN MIL|R
Rivaldo|1972|BCN MIL|R
Samuel Eto'o|1981|MAD BCN MIL LON LIV IST|R
Johan Cruyff|1947|BCN|R
Hristo Stoichkov|1966|BCN|R
Ronald Koeman|1963|BCN|R
Pep Guardiola|1971|BCN ROM|R
Patrick Kluivert|1976|MIL BCN|R
Dani Alves|1983|BCN TUR PAR|R
Ivan Rakitić|1988|BCN|R
Antoine Griezmann|1991-03-21|MAD BCN|
Ousmane Dembélé|1997-05-15|BCN PAR|
Frenkie de Jong|1997-05-12|BCN|
Robert Lewandowski|1988-08-21|MUN BCN|
Pedri|2002-11-25|BCN|
Lamine Yamal|2007-07-13|BCN|
Raphinha|1996-12-14|BCN LIS|
Marc-André ter Stegen|1992-04-30|BCN|
Jordi Alba|1989|BCN|R
David Villa|1981|BCN MAD|R
Gary Lineker|1960|BCN LON LIV|R
Diego Maradona|1960|BCN|R
Romário|1966|BCN|R
Edgar Davids|1973|MIL TUR BCN LON|R
Jules Koundé|1998-11-12|BCN|
Eric Abidal|1979|BCN|R
Seydou Keita|1980|BCN|R
Diego Godín|1986|MAD MIL|R
Koke|1992-01-08|MAD|
Jan Oblak|1993-01-07|MAD LIS|
Diego Simeone|1970|MAD MIL ROM|R
Christian Vieri|1973|TUR MAD MIL|R
João Félix|1999-11-10|MAD LON BCN MIL LIS|
Arda Turan|1987|MAD BCN IST|R
Thomas Müller|1989-09-13|MUN|
Manuel Neuer|1986-03-27|MUN|
Philipp Lahm|1983|MUN|R
Bastian Schweinsteiger|1984|MUN MAN|R
Franck Ribéry|1983|MUN IST|R
Joshua Kimmich|1995-02-08|MUN|
Alphonso Davies|2000-11-02|MUN|
David Alaba|1992-06-24|MUN MAD|
Oliver Kahn|1969|MUN|R
Lothar Matthäus|1961|MUN MIL|R
Gerd Müller|1945|MUN|R
Franz Beckenbauer|1945|MUN|R
Michael Ballack|1976|MUN LON|R
Kingsley Coman|1996-06-13|PAR TUR MUN|
Mario Götze|1992-06-03|MUN|
Mario Mandžukić|1986|MUN MAD TUR MIL|R
Thiago Alcântara|1991|BCN MUN LIV|R
Javi Martínez|1988-09-02|MUN|
Luca Toni|1977|MUN ROM TUR|R
Leon Goretzka|1995-02-06|MUN|
Michael Olise|2001-12-12|LON MUN|
Marco Reus|1989-05-31||
Mats Hummels|1988|MUN ROM|R
Jadon Sancho|2000-03-25|MAN LON|
Nuri Şahin|1988|MAD LIV|R
Ciro Immobile|1990-02-20|TUR ROM IST|
Karl-Heinz Riedle|1965|LIV ROM|R
Andreas Möller|1967|TUR|R
Paulo Sousa|1970|TUR MIL LIS|R
Jürgen Kohler|1965|MUN TUR|R
Gianluigi Buffon|1978|TUR PAR|R
Alessandro Del Piero|1974|TUR|R
Pavel Nedvěd|1972|TUR ROM|R
Andrea Pirlo|1979|MIL TUR|R
Giorgio Chiellini|1984|TUR|R
Leonardo Bonucci|1987|MIL TUR IST|R
Paulo Dybala|1993-11-15|TUR ROM|
David Trezeguet|1977|TUR|R
Filippo Inzaghi|1973|TUR MIL|R
Arturo Vidal|1987-05-22|TUR MUN BCN MIL|
Claudio Marchisio|1986|TUR|R
Gianluca Vialli|1964|TUR LON|R
Michel Platini|1955|TUR|R
Roberto Baggio|1967|TUR MIL|R
Dušan Vlahović|2000-01-28|TUR|
Matthijs de Ligt|1999-08-12|TUR MUN MAN|
Wojciech Szczęsny|1990-04-18|LON ROM TUR BCN|
Federico Chiesa|1997-10-25|TUR LIV|
Paolo Maldini|1968|MIL|R
Franco Baresi|1960|MIL|R
Marco van Basten|1964|MIL|R
Ruud Gullit|1962|MIL LON|R
Frank Rijkaard|1962|MIL|R
Gennaro Gattuso|1978|MIL|R
Alessandro Nesta|1976|ROM MIL|R
Rafael Leão|1999-06-10|MIL LIS|
Theo Hernández|1997-10-06|MAD MIL|
Mike Maignan|1995-07-03|MIL|
George Weah|1966|PAR MIL LON MAN|R
Dida|1973|MIL|R
Cafu|1970|ROM MIL|R
Alexandre Pato|1989-09-02|MIL LON|
Robinho|1984|MAD MAN MIL IST|R
Hakan Çalhanoğlu|1994-02-08|MIL|
Javier Zanetti|1973|MIL|R
Diego Milito|1979|MIL|R
Lautaro Martínez|1997-08-22|MIL|
Júlio César|1979|MIL LIS LON|R
Maicon|1981|MIL MAN ROM|R
Lúcio|1978|MUN MIL TUR|R
Esteban Cambiasso|1980|MAD MIL|R
Walter Samuel|1978|ROM MAD MIL|R
Nicolò Barella|1997-02-07|MIL|
Marcus Thuram|1997-08-06|MIL|
Marco Verratti|1992-11-05|PAR|
Marquinhos|1994-05-14|ROM PAR|
Gianluigi Donnarumma|1999-02-25|MIL PAR MAN|
Khvicha Kvaratskhelia|2001-02-12|PAR|
Vitinha|2000-02-13|PAR|
Keylor Navas|1986-12-15|MAD PAR|
Javier Pastore|1989-06-20|PAR ROM|
Pauleta|1973|PAR|R
Dries Mertens|1987|IST|R
Marek Hamšík|1987|||R
Lorenzo Insigne|1991-06-04||
Kalidou Koulibaly|1991-06-20|LON|
Victor Osimhen|1998-12-29|IST|
Scott McTominay|1996-12-08|MAN|
Pepe Reina|1982|BCN LIV MUN MIL ROM|R
Raúl Albiol|1985-09-04|MAD|
Francesco Totti|1976|ROM|R
Daniele De Rossi|1983|ROM|R
Gabriel Batistuta|1969|ROM MIL|R
Miralem Pjanić|1990-04-02|ROM TUR BCN IST|
Mehdi Benatia|1987|ROM MUN TUR|R
Fabien Barthez|1971|MAN|R
Didier Deschamps|1968|TUR LON|R
Marcel Desailly|1968|MIL LON|R
Lilian Thuram|1972|TUR BCN|R
Dimitri Payet|1987-03-29|LON|
Ludovic Giuly|1976|BCN ROM PAR|R
Thomas Lemar|1995-11-12|MAD|
Deco|1977|BCN LON|R
Nani|1986|LIS MAN ROM IST|R
Pepe|1983|MAD IST|R
João Cancelo|1994-05-27|LIS MIL TUR MAN MUN BCN|
Diogo Jota|1996-12-04|LIV|R
Kieran Trippier|1990-09-19|LON MAD|
Steve McManaman|1972|LIV MAD MAN|R
Dani Olmo|1998-05-07|BCN|
Mohamed Elneny|1992-07-11|LON IST|
Omar Marmoush|1999-02-07|MAN|
Mido|1983|ROM LON|R
Sofyan Amrabat|1996-08-21|MAN IST|
Yassine Bounou|1991-04-05||
Noussair Mazraoui|1997-11-14|MUN MAN|
Brahim Díaz|1999-08-03|MAN MAD MIL|
Youssef En-Nesyri|1997-06-01|IST|
Jan Vertonghen|1987|LON LIS|R
Toby Alderweireld|1989|MAD LON|R
Marouane Fellaini|1987|LIV MAN|R
Axel Witsel|1989-01-12|MAD LIS|
Leandro Trossard|1994-12-04|LON|
Youri Tielemans|1997-05-07||
Davor Šuker|1968|MAD LON|R
Mateo Kovačić|1994-05-06|MIL MAD LON MAN|
Ivan Perišić|1989-02-02|MIL MUN LON|
Dejan Lovren|1989-07-05|LIV|
Rodrigo Bentancur|1997-06-25|TUR LON|
Ronald Araújo|1999-03-07|BCN|
Memphis Depay|1994-02-13|MAN BCN MAD|
Denzel Dumfries|1996-04-18|MIL|
Cody Gakpo|1999-05-07|LIV|
Ryan Gravenberch|2002-05-16|MUN LIV|
Jaap Stam|1972|MAN MIL ROM|R
Phillip Cocu|1970|BCN|R
Mark van Bommel|1977|BCN MUN MIL|R
Giovanni van Bronckhorst|1975|LON BCN|R
Marco Materazzi|1973|LIV MIL|R
Gianluca Zambrotta|1977|TUR BCN MIL|R
Riccardo Calafiori|2002-05-19|ROM LON|
Sandro Tonali|2000-05-08|MIL|
Pedro|1987-07-28|BCN LON ROM|
Marco Asensio|1996-01-21|MAD PAR IST|
Isco|1992-04-21|MAD|
Fernando Morientes|1976|MAD LIV|R
Fernando Llorente|1985|TUR LON|R
Mikel Arteta|1982|PAR LON LIV|R
Álvaro Arbeloa|1983|MAD LIV|R
Jesús Navas|1985|MAN|R
Jérôme Boateng|1988-09-03|MAN MUN|
Miroslav Klose|1978|MUN ROM|R
André Schürrle|1990|LON|R
Timo Werner|1996-03-06|LON|
Serge Gnabry|1995-07-14|LON MUN|
Jamal Musiala|2003-02-26|MUN|
Benjamin Pavard|1996-03-28|MUN MIL|
Lucas Hernández|1996-02-14|MAD MUN PAR|
Blaise Matuidi|1987|PAR TUR|R
Adrien Rabiot|1995-04-03|PAR TUR MIL|
Laurent Koscielny|1985|LON|R
Mathieu Flamini|1984|LON MIL|R
Gaël Clichy|1985|LON MAN IST|R
Bacary Sagna|1983|LON MAN|R
Éric Cantona|1966|MAN|R
Laurent Blanc|1965|BCN MIL MAN|R
Youri Djorkaeff|1968|PAR MIL|R
Joe Cole|1981|LON LIV|R
Peter Crouch|1981|LIV LON|R
Ashley Young|1985-07-09|MAN MIL LIV|
Paul Gascoigne|1967|LON ROM|R
David Platt|1966|TUR LON|R
Glenn Hoddle|1957|LON|R
Chris Waddle|1960|LON|R
Mark Hughes|1963|MAN BCN MUN LON|R
Ian Rush|1961|LIV TUR|R
Juan Sebastián Verón|1975|MAN LON MIL ROM|R
Gabriel Heinze|1978|PAR MAN MAD ROM|R
Martín Demichelis|1980|MUN MAN|R
Mauro Icardi|1993-02-19|MIL PAR IST|
Alejandro Garnacho|2004-07-01|MAN LON|
Pablo Zabaleta|1985|BCN MAN LON|R
Juan Román Riquelme|1978|BCN|R
Emiliano Martínez|1992-09-02|LON|
Cristian Romero|1998-04-27|LON|
Rodrigo De Paul|1994-05-24|MAD|
Nahuel Molina|1998-04-06|MAD|
Leandro Paredes|1994-06-29|ROM PAR TUR|
Lucas Moura|1992-08-13|PAR LON|
Oscar|1991-09-09|LON|
Ramires|1987|LON LIS|R
David Luiz|1987-04-22|LON PAR LIS|
Fernandinho|1985-05-04|MAN|R
Douglas Costa|1990-09-14|MUN TUR|
Alex Sandro|1991-01-26|TUR|
Antony|2000-02-24|MAN|
Richarlison|1997-05-10|LIV LON|
Adriano|1982|MIL ROM|R
Gilberto Silva|1976|LON|R
Zé Roberto|1974|MAD MUN|R
Giovane Élber|1972|MUN|R
Peter Schmeichel|1963|MAN LIS|R
`;
const bio = new Map(BIO.trim().split('\n').map(l => { const [n, b, c, r] = l.split('|').map(s => (s || '').trim()); return [n, { b, c, r }]; }));
for (const p of PLAYERS) {
  const x = bio.get(p.name);
  if (!x) throw new Error('No birth date / cities for ' + p.name);
  const [y, m = '07', d = '01'] = x.b.split('-');
  p.born = Date.UTC(+y, +m - 1, +d);
  p.cities = new Set(x.c.split(' ').filter(Boolean));
  p.retired = x.r === 'R';
  for (const c of p.cities) if (!CITIES[c]) throw new Error(`Unknown city ${c} for ${p.name}`);
}
for (const n of bio.keys()) if (!PLAYERS.some(p => p.name === n)) throw new Error('Unknown player in BIO: ' + n);

// More footballers from the 2000–2026 era, with every field given explicitly (no league/cup defaults):
// name | nationality | positions | countries | honours (W E A K L C) | aliases | date of birth | cities | R = retired
const MORE = `
Islam Slimani|ALG|ST|PT EN TR FR|C||1988-06-18|LIS IST|
Yacine Brahimi|ALG|LW AM|FR ES PT|L||1990-02-08||
Ismaël Bennacer|ALG|CM DM|EN IT FR|L||1997-12-01|LON MIL|
Sofiane Feghouli|ALG|RW CM|FR ES EN TR|LC||1989-12-26|LON IST|
Rayan Aït-Nouri|ALG|LB|FR EN|||2001-06-06|MAN|
Aïssa Mandi|ALG|CB|FR ES|||1991-10-22||
Amine Gouiri|ALG|ST LW|FR|||2000-02-16||
Bryan Mbeumo|CMR|RW ST|FR EN|||1999-08-07|LON MAN|
Joël Matip|CMR|CB|DE EN|LC||1991-08-08|LIV|R
Eric Maxim Choupo-Moting|CMR|ST|DE EN FR US|LC|choupo moting;choupo|1989-03-23|PAR MUN|
Rigobert Song|CMR|CB|FR IT EN DE TR|KLC||1976-07-01|LIV LON IST|R
Vincent Aboubakar|CMR|ST|FR PT TR SA|KLC||1992-01-22|IST|
André-Frank Zambo Anguissa|CMR|CM|FR EN ES IT|L|anguissa|1995-11-16|LON|
Gervinho|CIV|RW ST|FR EN IT TR|LC||1987-05-27|LON ROM|
Sébastien Haller|CIV|ST|FR NL DE EN ES|LC||1994-06-22|LON|
Nicolas Pépé|CIV|RW|FR EN TR ES|C||1995-05-29|LON|
Franck Kessié|CIV|CM DM|IT ES SA|L||1996-12-19|MIL BCN|
Wilfried Zaha|CIV|RW LW|EN TR US|L||1992-11-10|LON MAN IST|
Jakub Błaszczykowski|POL|RW|DE IT|KLC|kuba|1985-12-14||R
Arkadiusz Milik|POL|ST|DE NL IT FR|C||1994-02-28|TUR|
Łukasz Fabiański|POL|GK|EN|C||1985-04-18|LON|
Jerzy Dudek|POL|GK|NL EN ES|LC||1973-03-23|LIV MAD|R
Édouard Mendy|SEN|GK|FR EN SA|||1992-03-01|LON|
Nicolas Jackson|SEN|ST|ES EN DE|L||2001-06-20|LON MUN|
Demba Ba|SEN|ST|DE EN TR|L||1985-05-25|LON IST|R
Jay-Jay Okocha|NGA|AM|DE TR FR EN|K|okocha|1973-08-14|IST PAR|R
Ademola Lookman|NGA|LW ST|EN DE IT ES|||1997-10-20|LON MAD|
Victor Moses|NGA|RW RB|EN IT TR|LC||1990-12-12|LON LIV MIL IST|
Alex Iwobi|NGA|CM RW|EN|C||1996-05-03|LON LIV|
Michael Carrick|ENG|CM DM|EN|LC||1981|LON MAN|R
Gary Neville|ENG|RB|EN|KLC||1975|MAN|R
Phil Neville|ENG|LB RB DM|EN|KLC||1977|MAN LIV|R
Jamie Vardy|ENG|ST|EN IT|LC||1987-01-11||
Jermain Defoe|ENG|ST|EN|L||1982|LON|R
Emile Heskey|ENG|ST|EN|C||1978|LIV|R
Robbie Fowler|ENG|ST|EN|C||1975|LIV MAN|R
Ledley King|ENG|CB|EN|K||1980|LON|R
Joe Hart|ENG|GK|EN IT|LC||1987|MAN TUR|R
Gareth Barry|ENG|CM DM|EN|LC||1981|MAN LIV|R
James Milner|ENG|CM RB LW|EN|LC||1986-01-04|MAN LIV|
Theo Walcott|ENG|RW|EN|C||1989|LON LIV|R
Aaron Lennon|ENG|RW|EN TR|||1987|LON LIV|R
Danny Welbeck|ENG|ST|EN|LC||1990-11-26|MAN LON|
Chris Smalling|ENG|CB|EN IT SA|LC||1989-11-22|LON MAN ROM|
Harry Maguire|ENG|CB|EN|KC||1993-03-05|MAN|
Luke Shaw|ENG|LB|EN|||1995-07-12|MAN|
Jordan Pickford|ENG|GK|EN|||1994-03-07|LIV|
John Stones|ENG|CB|EN|LC||1994-05-28|LIV MAN|
Jesse Lingard|ENG|AM|EN|C||1992-12-15|MAN LON|
Ross Barkley|ENG|AM|EN FR|C||1993-12-05|LIV LON|
Dele Alli|ENG|AM|EN IT TR|||1996-04-11|LON LIV IST|
Eric Dier|ENG|CB DM|EN DE FR PT|L||1994-01-15|LON MUN LIS|
Ollie Watkins|ENG|ST|EN|||1995-12-30||
Jack Wilshere|ENG|CM|EN|C||1992|LON|R
Alex Oxlade-Chamberlain|ENG|CM RW|EN TR|LC|ox|1993-08-15|LON LIV IST|
Adam Lallana|ENG|AM|EN|L||1988|LIV|R
Daniel Sturridge|ENG|ST|EN TR|LC||1989|MAN LON LIV|R
Andy Carroll|ENG|ST|EN FR|||1989-01-06|LIV LON|
Glen Johnson|ENG|RB|EN|LC||1984|LON LIV|R
Wes Brown|ENG|CB RB|EN|LC||1979|MAN|R
Nicky Butt|ENG|CM|EN|LC||1975|MAN|R
Gary Cahill|ENG|CB|EN|KLC||1985|LON|R
Leighton Baines|ENG|LB|EN|||1984|LIV|R
David Albelda|ESP|DM|ES|KLC||1977||R
Joaquín|ESP|RW|ES IT|C|joaquin sanchez|1981||R
Marcos Senna|ESP|DM|ES US|E||1976||R
Carlos Marchena|ESP|CB DM|ES PT|WELC||1979||R
Joan Capdevila|ESP|LB|ES PT|WEC||1978|BCN|R
Víctor Valdés|ESP|GK|EN ES|WELC||1982|BCN MAN|R
Juanfran|ESP|RB|ES|ELC||1985|MAD BCN|R
Gabi|ESP|DM|ES|KLC|gabi fernandez|1983|MAD|R
Saúl Ñíguez|ESP|CM|EN ES|L|saul|1994-11-21|MAD LON|
Marcos Llorente|ESP|CM RB|ES|L||1995-01-30|MAD|
Ander Herrera|ESP|CM|EN ES FR|LC||1989|MAN PAR|
Dani Parejo|ESP|CM|EN ES|C||1989|MAD LON|
Iago Aspas|ESP|ST|EN ES|||1987|LIV|
Nacho Fernández|ESP|CB|ES SA|ELC|nacho|1990|MAD|
Lucas Vázquez|ESP|RW RB|ES DE|LC||1991|MAD BCN|
Mikel Oyarzabal|ESP|ST|ES|EKC||1997-04-21||
Nico Williams|ESP|LW|ES|EC||2002-07-12||
Unai Simón|ESP|GK|ES|EC||1997-06-11||
Fabián Ruiz|ESP|CM|ES IT FR|ELC||1996-04-03|PAR|
Mikel Merino|ESP|CM|EN ES DE|EC||1996-06-22|LON|
Ferran Torres|ESP|RW ST|EN ES|LC||2000-02-29|MAN BCN|
Dani Ceballos|ESP|CM|EN ES|LC||1996-08-07|MAD LON|
Aymeric Laporte|ESP|CB|EN ES SA|ELC||1994-05-27|MAN|
Marc Cucurella|ESP|LB|EN ES|E||1998-07-22|LON MAD|
Gavi|ESP|CM|ES|LC||2004-08-05|BCN|
Ansu Fati|ESP|LW|EN ES FR|LC||2002-10-31|BCN|
Kepa Arrizabalaga|ESP|GK|EN ES|L|kepa|1994-10-03|LON MAD|
Raúl García|ESP|AM ST|ES|LC||1986|MAD|R
Andrea Barzagli|ITA|CB|IT DE|WLC||1981|TUR|R
Mauro Camoranesi|ITA|RW|IT DE|WLC||1976|TUR|R
Alberto Gilardino|ITA|ST|IT|W||1982|MIL|R
Antonio Di Natale|ITA|ST|IT|||1977||R
Antonio Cassano|ITA|ST|ES IT|L||1982|ROM MAD MIL|R
Leonardo Spinazzola|ITA|LB|IT|EL||1993-03-25|ROM TUR|
Lorenzo Pellegrini|ITA|CM AM|IT|K||1996-06-19|ROM|
Alessandro Bastoni|ITA|CB|IT|ELC||1999-04-13|MIL|
Federico Dimarco|ITA|LB|IT|ELC||1997-11-10|MIL|
Giacomo Raspadori|ITA|ST|ES IT|EL||2000-02-18|MAD|
Davide Frattesi|ITA|CM|IT|LC||1999-09-22|MIL|
Matteo Darmian|ITA|RB|EN IT|LC||1989-12-02|MAN TUR MIL|
Moise Kean|ITA|ST|EN IT FR|LC||2000-02-28|TUR PAR LIV|
Stephan El Shaarawy|ITA|LW|IT FR|||1992-10-27|MIL ROM|
Sebastian Giovinco|ITA|AM ST|IT SA|L||1987|TUR|R
Salvatore Sirigu|ITA|GK|ES IT FR|EL||1987|PAR TUR|
Alessio Romagnoli|ITA|CB|IT|K||1995-01-12|ROM MIL|
Francesco Acerbi|ITA|CB|IT|ELC||1988|MIL ROM|
Manuel Locatelli|ITA|CM|IT|EKC||1998-01-08|MIL TUR|
Bernd Leno|GER|GK|EN DE|||1992-03-04|LON|
Torsten Frings|GER|DM|DE|C||1976||R
Sami Khedira|GER|CM|ES IT DE|WLC||1987|MAD TUR|R
Mario Gómez|GER|ST|IT DE TR|LC||1985|MUN IST|R
Benedikt Höwedes|GER|CB|IT DE|WLC||1988|TUR|R
Christoph Kramer|GER|DM|DE|W||1991-02-19||
Julian Draxler|GER|AM LW|DE FR PT|WLC||1993-09-20|PAR LIS|
Matthias Ginter|GER|CB|DE|WC||1994-01-19||
Niklas Süle|GER|CB|DE|LC||1995-09-03|MUN|
Jonathan Tah|GER|CB|DE|LC||1996-02-11|MUN|
Robin Gosens|GER|LB|IT DE|C||1994-07-05|MIL|
Oliver Bierhoff|GER|ST|IT FR DE|EL||1968|MIL|R
Christoph Metzelder|GER|CB|ES DE|LC||1980|MAD|R
Florent Malouda|FRA|LW|EN FR TR|LC||1980|LON|R
Sylvain Wiltord|FRA|ST RW|EN FR|ELC||1974|LON|R
Djibril Cissé|FRA|ST|EN IT FR|LC||1981|LIV ROM|R
Louis Saha|FRA|ST|EN IT FR|LC||1978|MAN LIV LON ROM|R
Mikaël Silvestre|FRA|CB LB|EN IT FR DE US|LC||1977|MAN MIL LON|R
William Gallas|FRA|CB|EN FR|LC||1977|LON|R
Willy Sagnol|FRA|RB|DE FR|LC||1977|MUN|R
Bixente Lizarazu|FRA|LB|ES DE FR|WELC||1969|MUN|R
Lassana Diarra|FRA|DM|EN ES FR|LC||1985|LON MAD PAR|R
Yoann Gourcuff|FRA|AM|IT FR|L||1986|MIL|R
Hatem Ben Arfa|FRA|RW|EN ES FR|LC||1987|PAR|R
Mamadou Sakho|FRA|CB|EN FR|LC||1990|PAR LIV LON|
Moussa Sissoko|FRA|CM|EN FR|C||1989-08-16|LON|
Kurt Zouma|FRA|CB|EN FR SA|LC||1994-10-27|LON|
Presnel Kimpembe|FRA|CB|FR|WLC||1995-08-13|PAR|
Benjamin Mendy|FRA|LB|EN FR|WLC||1994-07-17|MAN|
Samuel Umtiti|FRA|CB|ES IT FR|WLC||1993|BCN|R
Corentin Tolisso|FRA|CM|DE FR|WLC||1994-08-03|MUN|
Steven N'Zonzi|FRA|DM|EN ES IT FR TR|W||1988|ROM IST|
Nabil Fekir|FRA|AM|ES FR|WC||1993-07-18||
Florian Thauvin|FRA|RW|EN IT FR|W||1993-01-26||
Alphonse Areola|FRA|GK|EN ES FR|WLC||1993|PAR LON MAD|
Steve Mandanda|FRA|GK|EN FR|WKL||1985|LON|
Adil Rami|FRA|CB|ES IT FR|WLC||1985|MIL|R
Djibril Sidibé|FRA|RB|EN FR|WL||1992|LIV|
Ferland Mendy|FRA|LB|ES FR|LC||1995-06-08|MAD|
Ibrahima Konaté|FRA|CB|EN DE|LC||1999-05-25|LIV|
Randal Kolo Muani|FRA|ST|EN IT DE FR|LC||1998-12-05|PAR TUR LON|
Warren Zaïre-Emery|FRA|CM|FR|LC||2006-03-08|PAR|
Bradley Barcola|FRA|LW|FR|LC||2002-09-02|PAR|
Désiré Doué|FRA|AM|FR|LC||2005-06-03|PAR|
Lucas Digne|FRA|LB|EN ES IT FR|LC||1993|PAR ROM BCN LIV|
Yohan Cabaye|FRA|CM|EN FR|LC||1986|PAR LON|R
Jérémy Ménez|FRA|RW|IT FR|L||1987|ROM PAR MIL|R
Kevin Gameiro|FRA|ST|ES FR|L||1987|MAD PAR|
André-Pierre Gignac|FRA|ST|FR|||1985||
Rui Costa|POR|AM|IT PT|LC||1972|MIL LIS|R
Ricardo Quaresma|POR|RW|EN ES IT PT TR|EL|quaresma|1983|BCN MIL LON IST LIS|R
Simão Sabrosa|POR|LW|ES PT|LC|simao|1979|BCN LIS MAD|R
Tiago Mendes|POR|CM|EN ES IT FR PT|L||1981|LON TUR MAD LIS|R
João Moutinho|POR|CM|EN FR PT|ELC||1986|LIS|
Rui Patrício|POR|GK|EN IT PT|EC||1988|LIS ROM|
Raphaël Guerreiro|POR|LB|DE FR|ELC||1993-12-22|MUN|
William Carvalho|POR|DM|ES PT|EC||1992|LIS|
Renato Sanches|POR|CM|EN IT DE FR PT|EL||1997-08-18|MUN PAR ROM LIS|
Danilo Pereira|POR|DM CB|FR PT|EL||1991|PAR|
José Fonte|POR|CB|EN FR PT|EL||1983|LON|
Éder|POR|ST|EN FR PT|E||1987||
Gonçalo Ramos|POR|ST|FR PT|LC||2001-06-20|PAR LIS|
Nuno Mendes|POR|LB|FR PT|LC||2002-06-19|PAR LIS|
João Neves|POR|CM|FR PT|LC||2004-09-27|PAR LIS|
Pedro Neto|POR|RW|EN IT PT|||2000-03-09|LON ROM|
Diogo Dalot|POR|RB|EN IT PT|LC||1999-03-18|MAN MIL|
Nélson Semedo|POR|RB|EN ES PT TR|L||1993|BCN LIS IST|
Paulo Ferreira|POR|RB|EN PT|LC||1979|LON|R
Juninho Pernambucano|BRA|CM AM|FR US|LC|juninho|1975||R
Emerson|BRA|DM|ES IT DE|AL||1976|ROM TUR MAD MIL|R
Edmílson|BRA|CB DM|ES FR|WL||1976|BCN|R
Juliano Belletti|BRA|RB|EN ES|WLC|belletti|1976|BCN LON|R
Silvinho|BRA|LB|EN ES|L||1974|LON BCN MAN|R
Elano|BRA|CM|EN TR|AL||1981|MAN IST|R
Júlio Baptista|BRA|AM ST|EN ES IT|AL||1981|MAD LON ROM|R
Luís Fabiano|BRA|ST|ES PT|AC||1980||R
Diego|BRA|AM|ES IT DE TR|LC|diego ribas|1985|TUR MAD IST|R
Hulk|BRA|RW ST|PT|LC||1986||
Paulinho|BRA|CM|EN ES|LC||1988|BCN LON|R
Lucas Leiva|BRA|DM|EN IT|C||1987|LIV ROM|R
Fred|BRA|CM|EN TR|LC||1993-03-05|MAN IST|
Filipe Luís|BRA|LB|EN ES|ALC||1985|MAD LON|R
Miranda|BRA|CB|ES IT|ALC||1984|MAD MIL|R
Bruno Guimarães|BRA|CM|EN FR|||1997-11-16||
Gabriel Magalhães|BRA|CB|EN FR|L||1997-12-19|LON|
Lucas Paquetá|BRA|AM|EN IT FR|A||1997-08-27|MIL LON|
Arthur|BRA|CM|EN ES IT|AL|arthur melo|1996-08-12|BCN TUR LIV|
Allan|BRA|DM|EN IT|AC||1991|LIV|
Endrick|BRA|ST|ES FR|L||2006-07-21|MAD|
Rafael da Silva|BRA|RB|EN FR|L||1990|MAN|
Danilo|BRA|RB CB|EN ES IT PT|KLC||1991-07-15|MAD MAN TUR|
Alex Telles|BRA|LB|EN ES IT PT TR SA|L||1992|MAN MIL IST|
Gleison Bremer|BRA|CB|IT|C|bremer|1997-03-18|TUR|
Javier Saviola|ARG|ST|ES FR PT|L|saviola|1981|BCN MAD LIS|R
Pablo Aimar|ARG|AM|ES PT|L||1979|LIS|R
Roberto Ayala|ARG|CB|ES IT|L||1973|MIL|R
Fernando Gago|ARG|DM|ES IT|L||1986|MAD ROM|R
Ever Banega|ARG|CM|ES IT SA|C||1988|MIL MAD|
Ezequiel Garay|ARG|CB|ES PT|LC||1986|MAD LIS|R
Nicolás Otamendi|ARG|CB|EN ES PT|WALC||1988|MAN LIS|
Marcos Rojo|ARG|CB LB|EN PT|C||1990|MAN LIS|
Erik Lamela|ARG|RW|EN ES IT|||1992|ROM LON|
Giovani Lo Celso|ARG|CM|EN ES FR|WAL||1996-04-09|PAR LON|
Ángel Correa|ARG|ST RW|ES|WAL||1995-03-09|MAD|
Papu Gómez|ARG|AM|ES IT|WA|papu|1988||
Germán Pezzella|ARG|CB|ES IT|WAC||1991||
Gonzalo Montiel|ARG|RB|EN ES|WA||1997-01-01||
Nicolás Tagliafico|ARG|LB|FR NL|WAL||1992||
Marcos Acuña|ARG|LB|ES PT|WAC||1991|LIS|
Exequiel Palacios|ARG|CM|DE|WALC||1998-10-05||
Nicolás González|ARG|LW|ES IT DE|A||1998-04-06|TUR MAD|
Gerónimo Rulli|ARG|GK|ES FR NL|WAC||1992||
Juan Foyth|ARG|CB RB|EN ES|WA||1998-01-12|LON|
Maxi Rodríguez|ARG|LW|EN ES|||1981|MAD LIV BCN|R
Sergio Romero|ARG|GK|EN IT FR NL|LC||1987|MAN|
Lucas Biglia|ARG|DM|IT TR|C||1986|ROM MIL IST|R
Rodrigo Palacio|ARG|ST|IT|||1982|MIL|R
Nigel de Jong|NED|DM|EN IT DE NL TR US|LC||1984|MAN MIL IST|R
Klaas-Jan Huntelaar|NED|ST|ES IT DE NL|LC||1983|MAD MIL|R
John Heitinga|NED|CB|EN ES DE NL|LC||1983|MAD LIV LON|R
Daley Blind|NED|LB CB DM|EN ES DE NL|KLC||1990|MAN MUN|
Stefan de Vrij|NED|CB|IT NL|LC||1992|ROM MIL|
Nathan Aké|NED|CB LB|EN|LC||1995-02-18|MAN LON|
Xavi Simons|NED|AM|EN DE FR NL|LC||2003-04-21|PAR LON|
Jeremie Frimpong|NED|RB|EN DE|LC||2000-12-10|LIV|
Tijjani Reijnders|NED|CM|EN IT NL|||1998-07-29|MIL MAN|
Ibrahim Afellay|NED|LW|EN ES NL|LC||1986|BCN|R
Ryan Babel|NED|LW|EN ES DE NL TR|L||1986|LIV LON IST|R
Jasper Cillessen|NED|GK|ES NL|LC||1989|BCN|
Mousa Dembélé|BEL|CM|EN NL|L||1987|LON|R
Thorgan Hazard|BEL|LW|DE|C||1993||
Yannick Carrasco|BEL|LW|ES FR SA|L||1993|MAD|
Michy Batshuayi|BEL|ST|EN ES DE FR TR|LC||1993|LON IST|
Jérémy Doku|BEL|LW|EN FR|L||2002-05-27|MAN|
Thomas Meunier|BEL|RB|DE FR TR|LC||1991|PAR IST|
Charles De Ketelaere|BEL|AM ST|IT|||2001-03-10|MIL|
Daniel Van Buyten|BEL|CB|EN DE FR|LC||1978|MUN MAN|R
Ivica Olić|CRO|ST|DE|LC||1979|MUN|R
Niko Kranjčar|CRO|AM|EN|C||1984|LON|R
Vedran Ćorluka|CRO|CB RB|EN|||1986|LON MAN|R
Marcelo Brozović|CRO|DM|IT SA|LC||1992|MIL|
Šime Vrsaljko|CRO|RB|ES IT|L||1992|MAD MIL|R
Diego Lugano|URU|CB|EN ES FR TR|KAL||1980|IST PAR|R
Martín Cáceres|URU|CB|EN ES IT US|ALC||1987|BCN TUR ROM|
Álvaro Recoba|URU|AM|IT|L||1976|MIL TUR|R
Fernando Muslera|URU|GK|IT TR|ALC||1986|ROM IST|
José María Giménez|URU|CB|ES|L||1995-01-20|MAD|
Lucas Torreira|URU|DM|EN ES IT TR|LC||1996-02-11|LON MAD IST|
Manuel Ugarte|URU|DM|EN FR PT|L||2001-04-11|PAR MAN LIS|
Mostafa Mohamed|EGY|ST|FR TR|L||1997-11-28|IST|
Mohamed Zidan|EGY|ST|DE|||1981||R
Amr Zaki|EGY|ST|EN|||1983||R
Ahmed Elmohamady|EGY|RB|EN|||1987||R
Ahmed Hegazi|EGY|CB|EN SA|L||1991||
Romain Saïss|MAR|CB|EN FR TR|K||1990|IST|
Younès Belhanda|MAR|AM|FR TR|L||1990|IST|
Sofiane Boufal|MAR|LW|EN ES FR|||1993||
Salomon Kalou|CIV|LW|EN FR DE NL|LC||1985|LON|R
Nwankwo Kanu|NGA|ST|EN IT NL|LC|kanu|1976|LON MIL|R
John Obi Mikel|NGA|DM|EN TR|LC|mikel;obi mikel|1987|LON|R
Wilfred Ndidi|NGA|DM|EN TR|C||1996-12-16|IST|
Idrissa Gueye|SEN|DM|EN FR|LC||1989|PAR LIV|
El Hadji Diouf|SEN|ST|EN|||1981|LIV|R
Kevin-Prince Boateng|GHA|AM|EN ES IT DE TR|LC||1987|LON MIL BCN IST|R
Sulley Muntari|GHA|CM|EN IT|LC||1984|MIL|R
Mohammed Kudus|GHA|AM|EN NL|L||2000-08-02|LON|
Iñaki Williams|GHA|ST|ES|C||1994-06-15||
Alex Song|CMR|DM|EN ES|L||1987|LON BCN|R
André Onana|CMR|GK|EN IT NL TR|LC||1996-04-02|MIL MAN|
Frédéric Kanouté|MLI|ST|EN ES FR|C||1977|LON|R
Mahamadou Diarra|MLI|DM|EN ES FR NL|L||1981|MAD LON|R
Park Ji-sung|KOR|CM RW|EN NL|LC||1981|MAN LON|R
Kim Min-jae|KOR|CB|IT DE TR|L||1996-11-15|MUN IST|
Lee Kang-in|KOR|AM|ES FR|LC||2001-02-19|PAR|
Takumi Minamino|JPN|AM|EN FR|LC||1995-01-16|LIV|
Takehiro Tomiyasu|JPN|CB RB|EN IT|||1998-11-05|LON|
Hidetoshi Nakata|JPN|AM|EN IT|LC||1977|ROM|R
Keisuke Honda|JPN|AM|IT NL|LC||1986|MIL|R
Mehdi Taremi|IRN|ST|IT PT|LC||1992|MIL|
Tim Cahill|AUS|AM|EN US|||1979|LIV LON|R
Harry Kewell|AUS|LW|EN TR|LC||1978|LIV IST|R
Clint Dempsey|USA|AM|EN US|||1983|LON|R
Landon Donovan|USA|AM ST|EN DE US|||1982|MUN LIV|R
Tim Howard|USA|GK|EN US|C||1979|MAN LIV|R
Weston McKennie|USA|CM|EN IT DE|C||1998-08-28|TUR|
Jonathan David|CAN|ST|IT FR|LC||2000-01-14|TUR|
Rafael Márquez|MEX|CB DM|ES IT FR US|KLC||1979|BCN|R
Hirving Lozano|MEX|RW|IT NL US|L||1995-07-30||
Andrés Guardado|MEX|LW CM|ES NL|KLC||1986||R
Raúl Jiménez|MEX|ST|EN ES PT|L||1991|MAD LIS LON|
Carlos Vela|MEX|RW|EN ES US|||1989|LON|R
Juan Cuadrado|COL|RW RB|EN IT TR|LC||1988|LON TUR MIL|
Davinson Sánchez|COL|CB|EN NL TR|L||1996-06-12|LON IST|
Yerry Mina|COL|CB|EN ES IT|L||1994|BCN LIV|
Claudio Bravo|CHI|GK|EN ES|AKLC||1983|BCN MAN|R
Gary Medel|CHI|DM CB|EN ES IT TR|AL||1987|MIL IST|
Henrik Larsson|SWE|ST|EN ES NL|LC||1971|BCN MAN|R
Freddie Ljungberg|SWE|LW|EN US|LC||1977|LON|R
Ole Gunnar Solskjær|NOR|ST|EN|LC||1973|MAN|R
John Arne Riise|NOR|LB|EN IT FR|LC||1980|LIV ROM LON|R
Simon Kjær|DEN|CB|ES IT DE FR TR|KL||1989|ROM MIL IST|R
Kasper Schmeichel|DEN|GK|EN FR|LC||1986-11-05|MAN|
Rasmus Højlund|DEN|ST|EN IT|C||2003-02-04|MAN|
Victor Lindelöf|SWE|CB|EN PT|LC||1994-07-17|MAN LIS|
Dejan Kulusevski|SWE|RW|EN IT|C||2000-04-25|TUR LON|
Alexander Isak|SWE|ST|EN ES DE NL|C||1999-09-21|LIV|
Viktor Gyökeres|SWE|ST|EN PT|LC||1998-06-04|LON LIS|
Łukasz Piszczek|POL|RB|DE|LC||1985||R
Piotr Zieliński|POL|CM|IT|L||1994-05-20|MIL|
Tomáš Rosický|CZE|AM|EN DE|LC||1980|LON|R
Milan Baroš|CZE|ST|EN FR TR|L||1981|LIV IST|R
Marko Arnautović|AUT|ST|EN IT DE NL|LC||1989|MIL LON|
Yann Sommer|SUI|GK|DE IT|LC||1988|MUN MIL|
Manuel Akanji|SUI|CB|EN DE IT|LC||1995-07-19|MAN MIL|
Stephan Lichtsteiner|SUI|RB|EN IT DE FR|LC||1984|TUR ROM LON|R
Aleksandar Kolarov|SRB|LB|EN IT|LC||1985|MAN ROM MIL|R
Branislav Ivanović|SRB|RB CB|EN|LC||1984|LON|R
Sergej Milinković-Savić|SRB|CM|IT SA|LC|sms|1995-02-27|ROM|
Nemanja Matić|SRB|DM|EN IT FR PT|LC||1988|LON MAN ROM LIS|
Dejan Stanković|SRB|CM|IT|LC||1978|ROM MIL|R
Oleksandr Zinchenko|UKR|LB CM|EN|LC||1996-12-15|MAN LON|
Andrey Arshavin|RUS|LW|EN|||1981|LON|R
Hakan Şükür|TUR|ST|EN IT TR|L||1971|MIL TUR IST|R
Rüştü Reçber|TUR|GK|ES TR|L||1973|BCN IST|R
Emre Belözoğlu|TUR|CM|EN ES IT TR|KL||1980|MIL MAD IST|R
Arda Güler|TUR|AM|ES TR|LC||2005-02-25|MAD IST|
Kenan Yıldız|TUR|LW|IT|C||2005-05-04|TUR|
Milan Škriniar|SVK|CB|IT FR TR|LC||1995-02-11|MIL PAR IST|
Robbie Keane|IRL|ST|EN IT US|K||1980|LON MIL LIV|R
Roy Keane|IRL|CM|EN|KLC||1971|MAN|R
Damien Duff|IRL|LW|EN|L||1979|LON|R
Seamus Coleman|IRL|RB|EN|K||1988|LIV|
Darren Fletcher|SCO|CM|EN|KLC||1984|MAN|R
Aaron Ramsey|WAL|CM|EN IT FR|LC||1990|LON TUR|
Craig Bellamy|WAL|ST|EN|||1979|LIV MAN LON|R
Gylfi Sigurðsson|ISL|AM|EN DE|||1989|LIV LON|
David Raya|ESP|GK|EN|WEL||1995-09-15|LON|
Pedro Porro|ESP|RB|EN ES PT|WL||1999-09-13|LON LIS|
Pau Cubarsí|ESP|CB|ES|WLC|cubarsi|2007-01-22|BCN|
Martín Zubimendi|ESP|DM|EN ES|WELC|zubimendi|1999-02-02|LON|
Álex Grimaldo|ESP|LB|DE PT|WELC|grimaldo|1995-09-20|LIS|
Eric García|ESP|CB|EN ES|WLC||2001-01-09|MAN BCN|
Yéremy Pino|ESP|RW|EN ES|W||2002-10-20|LON|
Borja Iglesias|ESP|ST|ES DE|WC||1993-01-17||
Joan García|ESP|GK|ES|WL||2001-05-04|BCN|
Álex Baena|ESP|AM|ES|WE|baena|1997-07-20|MAD|
Antoine Semenyo|GHA|RW|EN|C|semenyo|2000-01-07|MAN|
`;
const CITY_COUNTRY = { LON: 'EN', MAN: 'EN', LIV: 'EN', MAD: 'ES', BCN: 'ES', MIL: 'IT', TUR: 'IT', ROM: 'IT', MUN: 'DE', PAR: 'FR', LIS: 'PT', IST: 'TR' };
for (const line of MORE.trim().split('\n')) {
  const [name, nat, pos, ctry, hon, al, b, c, r] = line.split('|').map(s => (s || '').trim());
  if (PLAYERS.some(p => p.name === name)) throw new Error('Duplicate player: ' + name);
  if (!NATS[nat]) throw new Error(`Unknown nationality ${nat} for ${name}`);
  const [y, m = '07', d = '01'] = b.split('-');
  const p = {
    id: PLAYERS.length, name, nat,
    pos: new Set(pos.split(' ').filter(Boolean)),
    countries: new Set(ctry.split(' ').filter(Boolean)),
    hon: new Set(hon.split('').filter(Boolean)),
    aliases: al.split(';').map(s => s.trim()).filter(Boolean),
    born: Date.UTC(+y, +m - 1, +d),
    cities: new Set(c.split(' ').filter(Boolean)),
    retired: r === 'R',
  };
  for (const k of p.pos) if (!POSITIONS[k]) throw new Error(`Unknown position ${k} for ${name}`);
  for (const k of p.countries) if (!COUNTRIES[k]) throw new Error(`Unknown country ${k} for ${name}`);
  PLAYERS.push(p);
}
// ---- 2026 updates (World Cup 2026, 2025–26 league and cup winners, 2026 retirements and transfers) ----
const U2026 = {
  // Spain won the 2026 World Cup (1–0 a.e.t. v Argentina, 19 July 2026)
  W: ['Unai Simón','Marcos Llorente','Aymeric Laporte','Marc Cucurella','Mikel Merino','Fabián Ruiz','Gavi','Rodri','Pedri','Ferran Torres','Dani Olmo','Nico Williams','Lamine Yamal','Mikel Oyarzabal'],
  // 2025–26 champions: Arsenal (EN), Barcelona (ES), Inter (IT), Bayern (DE), PSG (FR), Porto (PT), PSV (NL), Galatasaray (TR), Al-Nassr (SA)
  L: ['Bukayo Saka','Declan Rice','William Saliba','Martin Ødegaard','Kai Havertz','Gabriel Martinelli','Gabriel Magalhães','Leandro Trossard','Mikel Merino','Viktor Gyökeres','Riccardo Calafiori','Kepa Arrizabalaga','Marcus Rashford'],
  // 2026 cups: FA Cup Man City, Coppa Italia Inter, DFB-Pokal Bayern, Copa del Rey Real Sociedad
  C: ['Omar Marmoush','Tijjani Reijnders','Marcus Thuram','Harry Kane','Michael Olise','Kim Min-jae'],
  // retired during 2026
  R: ['Juan Mata','Pedro','Lukas Podolski','Mamadou Sakho','Aaron Ramsey','Diego Costa','Oscar','Ashley Young','Kasper Schmeichel','James Milner','César Azpilicueta'],
  // summer 2026 moves: [player, country, city]
  moves: [['Enzo Fernández','EN','MAN'],['Bradley Barcola','EN','LIV'],['Sandro Tonali','EN','LON'],['Rodri','ES','BCN'],['Bruno Guimarães','EN','LON'],['Mohamed Salah','TR',''],['Casemiro','US','']],
};
const byName = n => { const p = PLAYERS.find(x => x.name === n); if (!p) throw new Error('2026 update: unknown player ' + n); return p; };
for (const k of ['W', 'L', 'C']) for (const n of U2026[k]) byName(n).hon.add(k);
for (const n of U2026.R) byName(n).retired = true;
// Europa League, or the UEFA Cup as it was called until 2009
const EUROPA = ["Deco","Ricardo Carvalho","Paulo Ferreira","Maniche","Costinha","Derlei","Vítor Baía","Santiago Cañizares","Pablo Aimar","Vágner Love","Dani Alves","Jesús Navas","Frédéric Kanouté","Luís Fabiano","Andrey Arshavin","Fernandinho","Willian","Darijo Srna","Diego Forlán","Sergio Agüero","David de Gea","José Antonio Reyes","Radamel Falcao","Koke","Arda Turan","Thibaut Courtois","Diego Godín","Filipe Luís","Antoine Griezmann","Saúl Ñíguez","Jan Oblak","Fernando Torres","Diego Costa","Thomas Partey","Lucas Hernandez","Lucas Hernández","José María Giménez","Hulk","James Rodríguez","João Moutinho","Nicolás Otamendi","Frank Lampard","Juan Mata","Oscar","David Luiz","Branislav Ivanović","Petr Čech","César Azpilicueta","Ashley Cole","Ramires","John Obi Mikel","Victor Moses","John Terry","Eden Hazard","N'Golo Kanté","N’Golo Kanté","Jorginho","Olivier Giroud","Pedro","Kepa Arrizabalaga","Antonio Rüdiger","Mateo Kovačić","Gonzalo Higuaín","Ross Barkley","Andreas Christensen","Emerson Palmieri","Ivan Rakitić","Carlos Bacca","Kevin Gameiro","Éver Banega","Alberto Moreno","Paul Pogba","Zlatan Ibrahimović","Wayne Rooney","Michael Carrick","Henrikh Mkhitaryan","Ander Herrera","Marcus Rashford","Jesse Lingard","Anthony Martial","Antonio Valencia","Chris Smalling","Marouane Fellaini","Jules Koundé","Lucas Ocampos","Yassine Bounou","Youssef En-Nesyri","Marcos Acuña","Gonzalo Montiel","Papu Gómez","Gerard Moreno","Pau Torres","Raúl Albiol","Dani Parejo","Francis Coquelin","Samuel Chukwueze","Filip Kostić","Kevin Trapp","Ademola Lookman","Teun Koopmeiners","Charles De Ketelaere","Gianluca Scamacca","Son Heung-min","James Maddison","Cristian Romero","Micky van de Ven","Dejan Kulusevski","Richarlison","Rodrigo Bentancur","Dominic Solanke","Pedro Porro","Jürgen Klinsmann","Ronaldo Nazário","Javier Zanetti","Diego Simeone","Iván Zamorano","Roberto Baggio","Gianluigi Buffon","Fabio Cannavaro","Lilian Thuram","Hernán Crespo","Juan Sebastián Verón","Gheorghe Hagi","Hakan Şükür","Emre Belözoğlu","Michael Owen","Steven Gerrard","Jamie Carragher","Robbie Fowler","Emile Heskey","Robin van Persie"];
for (const p of PLAYERS) if (EUROPA.includes(p.name)) p.hon.add('U');
// FIFA Club World Cup (not the old Intercontinental Cup)
const CLUB_WORLD = ["Dida","Rogério Ceni","Alexandre Pato","Kaká","Paolo Maldini","Andrea Pirlo","Gennaro Gattuso","Clarence Seedorf","Filippo Inzaghi","Alessandro Nesta","Cafu","Alberto Gilardino","Massimo Ambrosini","Wayne Rooney","Cristiano Ronaldo","Rio Ferdinand","Nemanja Vidić","Patrice Evra","Ryan Giggs","Paul Scholes","Michael Carrick","Carlos Tevez","Edwin van der Sar","Park Ji-sung","Dimitar Berbatov","Anderson","Nani","Gary Neville","Lionel Messi","Xavi","Xavi Hernández","Andrés Iniesta","Carles Puyol","Gerard Piqué","Sergio Busquets","Dani Alves","Eric Abidal","Thierry Henry","Zlatan Ibrahimović","Yaya Touré","Pedro","David Villa","Cesc Fàbregas","Alexis Sánchez","Javier Mascherano","Neymar","Luis Suárez","Ivan Rakitić","Jordi Alba","Samuel Eto'o","Wesley Sneijder","Javier Zanetti","Diego Milito","Maicon","Lúcio","Júlio César","Esteban Cambiasso","Dejan Stanković","Paulinho","Manuel Neuer","Philipp Lahm","Bastian Schweinsteiger","Franck Ribéry","Thomas Müller","Mario Götze","David Alaba","Jérôme Boateng","Javi Martínez","Thiago Alcântara","Thiago","Xherdan Shaqiri","Toni Kroos","Robert Lewandowski","Alphonso Davies","Joshua Kimmich","Serge Gnabry","Leon Goretzka","Kingsley Coman","Leroy Sané","Benjamin Pavard","Lucas Hernandez","Lucas Hernández","Niklas Süle","Eric Maxim Choupo-Moting","Sergio Ramos","Marcelo","Luka Modrić","Karim Benzema","Gareth Bale","Iker Casillas","Dani Carvajal","Pepe","Isco","James Rodríguez","Raphaël Varane","Casemiro","Marco Asensio","Nacho","Mateo Kovačić","Thibaut Courtois","Vinícius Júnior","Federico Valverde","Rodrygo","Éder Militão","Antonio Rüdiger","Eduardo Camavinga","Aurélien Tchouaméni","Keylor Navas","Javier Hernández","Mohamed Salah","Sadio Mané","Roberto Firmino","Virgil van Dijk","Alisson","Jordan Henderson","Trent Alexander-Arnold","Andrew Robertson","Naby Keïta","James Milner","N'Golo Kanté","N’Golo Kanté","Mason Mount","Kai Havertz","Romelu Lukaku","Thiago Silva","César Azpilicueta","Jorginho","Timo Werner","Christian Pulisic","Hakim Ziyech","Kepa Arrizabalaga","Édouard Mendy","Andreas Christensen","Marcos Alonso","Saúl Ñíguez","Rodri","Phil Foden","Bernardo Silva","Julián Álvarez","Rúben Dias","Kyle Walker","Jack Grealish","Nathan Aké","John Stones","Manuel Akanji","Joško Gvardiol","Cole Palmer","Enzo Fernández","Moisés Caicedo","João Pedro","Marc Cucurella","Reece James","Pedro Neto","Christopher Nkunku","Nicolas Jackson"];
for (const p of PLAYERS) if (CLUB_WORLD.includes(p.name)) p.hon.add('M');
for (const [n, c, city] of U2026.moves) { const p = byName(n); p.countries.add(c); if (city) p.cities.add(city); }

// a city always implies its country
for (const p of PLAYERS) for (const c of p.cities) { if (!CITY_COUNTRY[c]) throw new Error(`Unknown city ${c} for ${p.name}`); p.countries.add(CITY_COUNTRY[c]); }

export function ageOf(p, now = Date.now()) {
  const b = new Date(p.born), t = new Date(now);
  let a = t.getUTCFullYear() - b.getUTCFullYear();
  if (t.getUTCMonth() < b.getUTCMonth() || (t.getUTCMonth() === b.getUTCMonth() && t.getUTCDate() < b.getUTCDate())) a--;
  return a;
}

/* ====================== NAME MATCHING ====================== */
export function norm(s) {
  return String(s).toLowerCase().replace(/ø/g, 'o').replace(/æ/g, 'ae').replace(/ß/g, 'ss').replace(/ı/g, 'i').replace(/ł/g, 'l').replace(/đ/g, 'd')
    .normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/['’`.]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
}
const compact = s => norm(s).replace(/ /g, '');
const primary = new Map(), secondary = new Map();
const addKey = (m, k, id) => { if (!k) return; if (!m.has(k)) m.set(k, new Set()); m.get(k).add(id); };
for (const p of PLAYERS) {
  addKey(primary, compact(p.name), p.id);
  p.aliases.forEach(a => addKey(primary, compact(a), p.id));
  const t = norm(p.name).split(' ');
  for (let i = 1; i < t.length; i++) addKey(secondary, t.slice(i).join(''), p.id);
}
function lev(a, b) {
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = cur;
  }
  return prev[b.length];
}
// -> {kind:'one', p, fuzzy} | {kind:'many'} | {kind:'none'}
export function lookup(input) {
  const k = compact(input);
  if (k.length < 2) return { kind: 'none' };
  for (const m of [primary, secondary]) {
    const s = m.get(k);
    if (s) return s.size === 1 ? { kind: 'one', p: PLAYERS[[...s][0]] } : { kind: 'many' };
  }
  if (k.length >= 5) {
    const tol = k.length >= 9 ? 2 : 1;
    for (const m of [primary, secondary]) {
      let best = 99, ids = new Set();
      for (const [key, s] of m) {
        if (key.length < 5 || Math.abs(key.length - k.length) > tol) continue;
        const d = lev(k, key);
        if (d > tol) continue;
        if (d < best) { best = d; ids = new Set(s); } else if (d === best) s.forEach(i => ids.add(i));
      }
      if (ids.size === 1) return { kind: 'one', p: PLAYERS[[...ids][0]], fuzzy: true };
      if (ids.size > 1) return { kind: 'many' };
    }
  }
  return { kind: 'none' };
}

/* ====================== CARDS ====================== */
// card instance id: "cat.KEY.n"  e.g. "pos.CB.1"
export const cardCat = id => id.split('.')[0];
export const cardKey = id => id.split('.')[1];
export function cardName(id) {
  const c = cardCat(id), k = cardKey(id);
  return c === 'in' ? (COUNTRIES[k] || CITIES[k]) : c === 'pos' ? POSITIONS[k] : c === 'pow' ? POWERS[k] : NATS[k];
}
export const isCity = id => cardCat(id) === 'in' && !!CITIES[cardKey(id)];
export function fits(id, p, now = Date.now()) {
  const c = cardCat(id), k = cardKey(id);
  if (c === 'in') return p.countries.has(k) || p.cities.has(k);
  if (c === 'nat') return p.nat === k;
  if (k === 'RET') return p.retired;
  if (k === 'O30') return ageOf(p, now) >= 30;
  if (isSpecial(k)) return p.hon.has(k);
  return p.pos.has(k);
}
export function whyNot(id, p, now = Date.now()) {
  const c = cardCat(id), k = cardKey(id);
  if (c === 'in') return CITIES[k] ? `never played for a club in ${CITIES[k]}` : `never played in ${COUNTRIES[k]}`;
  if (k === 'RET') return `hasn't retired`;
  if (k === 'O30') return `is only ${ageOf(p, now)}`;
  if (c === 'nat') return `is ${NATS[p.nat] || p.nat}, not ${NATS[k]}`;
  if (k === 'K') return `was never a regular captain`;
  if (k === 'W') return `never won the World Cup`;
  if (k === 'E') return `never won the Euros`;
  if (k === 'A') return `never won the Copa América`;
  if (k === 'L') return `never won a top-flight league title`;
  if (k === 'C') return `never won a national cup`;
  return `isn't a ${POSITIONS[k].toLowerCase()}`;
}
export const solutions = table => PLAYERS.filter(p => ['in', 'pos', 'nat'].every(c => fits(table[c], p)));

/* ====================== GAME STATE (host only) ====================== */
const ALPH = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export const rid = (n, a = 'abcdefghijkmnpqrstuvwxyz23456789') => Array.from({ length: n }, () => a[Math.floor(Math.random() * a.length)]).join('');
export const roomCode = () => rid(5, ALPH);
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const cleanName = s => (String(s || '').replace(/\s+/g, ' ').trim().slice(0, 16) || 'Player');
export class GameError extends Error {}
const fail = m => { throw new GameError(m); };
const OPENING_MS = 90000;
const EXTRA_MS = 15000; // what an Extra Time card adds

export function buildDeck() {
  const d = [];
  for (const [c, k, n] of DECK) for (let i = 1; i <= n; i++) d.push(`${c}.${k}.${i}`);
  return shuffle(d);
}

export function newGame(code, hostName, seats = 4) {
  seats = Math.min(SEATS, Math.max(2, Math.round(+seats) || 4));
  const st = { code, hostId: null, settings: { turnSecs: 45, seats }, phase: 'lobby', players: [], cur: 0, deck: [], discard: [],
    table: null, used: [], history: [], deadline: null, winnerId: null, event: null, seq: 0, openTries: 0, startedAt: null };
  const host = addPlayer(st, hostName);
  st.hostId = host.id; host.ready = true;
  return { st, player: host };
}
function addPlayer(st, name) {
  let nm = cleanName(name), n = 2;
  while (st.players.some(p => p.name.toLowerCase() === nm.toLowerCase())) nm = cleanName(name).slice(0, 13) + ' ' + n++;
  const i = st.players.length;
  const p = { id: rid(8), token: rid(24), name: nm, hand: [], ready: false, online: true, seat: null, kit: { c: i % KITS.length, n: [10, 7, 9, 11, 8, 4, 5, 1][i % 8] } };
  st.players.push(p);
  return p;
}
export const KITS = ['#d62f2f', '#2d64a8', '#f4c430', '#f5f5f0', '#1f9d55', '#7b3fb5', '#f07c1f', '#151515'];
export function setKit(st, p, c, n) {
  if (st.phase !== 'lobby') fail('Shirts are fixed once the game starts.');
  c = +c; n = Math.round(+n);
  if (!KITS[c] || !(n >= 1 && n <= 99)) fail('Pick a colour and a number from 1 to 99.');
  p.kit = { c, n };
}
export function join(st, name) {
  if (st.phase !== 'lobby') fail('This game has already started. Ask the host to start a new round.');
  if (st.players.length >= seatCount(st)) fail(`This room is full (${seatCount(st)} players).`);
  return addPlayer(st, name);
}
export const byToken = (st, token) => st.players.find(p => p.token === token);
const idx = (st, p) => st.players.findIndex(x => x.id === p.id);
function emit(st, ev) { st.seq++; st.event = { seq: st.seq, ...ev }; }
function log(st, entry) { st.history.unshift({ at: Date.now(), ...entry }); if (st.history.length > 80) st.history.length = 80; }

export const SEATS = 8; // most seats a table can have
export const seatCount = st => st.settings.seats || SEATS; // seats at this room's table (chosen by the creator)
export function setReady(st, p, ready) {
  if (st.phase !== 'lobby') fail('The game has started.');
  if (ready && p.seat == null) fail('Pick a seat at the table first.');
  p.ready = !!ready;
}
// pick (or move to) a seat around the table; only in the lobby
export function sit(st, p, seat) {
  if (st.phase !== 'lobby') fail('Seats are fixed once the game starts.');
  seat = +seat;
  if (!Number.isInteger(seat) || seat < 0 || seat >= seatCount(st)) fail('That seat doesn’t exist.');
  const taken = st.players.find(x => x.seat === seat);
  if (taken && taken.id !== p.id) fail(`${taken.name} is sitting there.`);
  p.seat = seat;
}
export function setSettings(st, p, s) {
  if (p.id !== st.hostId) fail('Only the host can change settings.');
  if (st.phase !== 'lobby') fail('Settings are locked once the game starts.');
  const t = +s.turnSecs; if ([20, 30, 45, 60, 90].includes(t)) st.settings.turnSecs = t;
  if (s.seats != null) {
    const n = Math.round(+s.seats);
    if (!(n >= 2 && n <= SEATS)) fail('A table has 2 to 8 seats.');
    if (n < st.players.length) fail(`${st.players.length} players are already in the room.`);
    st.settings.seats = n;
    // anyone whose seat no longer exists stands up and picks again
    for (const x of st.players) if (x.seat != null && x.seat >= n) { x.seat = null; if (x.id !== st.hostId) x.ready = false; }
  }
}

function draw(st, p, n) {
  let got = 0;
  for (let i = 0; i < n; i++) {
    if (!st.deck.length) { st.deck = shuffle(st.discard); st.discard = []; }
    if (!st.deck.length) break;
    p.hand.push(st.deck.pop()); got++;
  }
  return got;
}
function dealTable(st) {
  if (st.table) for (const c of ['in', 'pos', 'nat']) st.discard.push(st.table[c]);
  for (let tries = 0; tries < 400; tries++) {
    const pickOne = c => { const opts = st.deck.filter(id => cardCat(id) === c); return opts[Math.floor(Math.random() * opts.length)]; };
    const t = { in: pickOne('in'), pos: pickOne('pos'), nat: pickOne('nat') };
    if (!t.in || !t.pos || !t.nat) break;
    if (solutions(t).filter(f => !st.used.includes(f.id)).length >= 4 || tries === 399) {
      st.deck = st.deck.filter(id => id !== t.in && id !== t.pos && id !== t.nat);
      st.table = t; return;
    }
  }
  fail('Could not deal the table.');
}

export function start(st, p, now = Date.now()) {
  if (st.phase !== 'lobby') fail('The game has already started.');
  if (p.id !== st.hostId) fail('Only the host can start the game.');
  if (st.players.length < 2) fail('You need at least 2 players.');
  const waiting = st.players.filter(x => !x.ready && x.id !== st.hostId);
  if (waiting.length) fail(`Waiting for ${waiting.map(x => x.name).join(', ')} to be ready.`);
  const standing = st.players.filter(x => x.seat == null);
  if (standing.length) fail(`${standing.map(x => x.name).join(', ')} still need${standing.length === 1 ? 's' : ''} to pick a seat.`);
  st.players.sort((a, b) => a.seat - b.seat); // turns go round the table in seat order
  st.deck = buildDeck(); st.discard = []; st.used = []; st.history = []; st.table = null; st.winnerId = null; st.openTries = 0; st.power = null; st.dir = 1; st.extraUsed = false; st.result = null; st.icp = null; st.votes = {}; st.paused = null; st.undo = []; st.undoAsk = null; st.stats = {}; st.awards = [];
  for (const x of st.players) { x.hand = []; draw(st, x, HAND_SIZE); }
  dealTable(st);
  // a random player starts by playing a card
  st.cur = Math.floor(Math.random() * st.players.length);
  st.phase = 'play'; st.deadline = now + st.settings.turnSecs * 1000; st.startedAt = now;
  const first = st.players[st.cur];
  log(st, { kind: 'start', pid: first.id, name: first.name, table: { ...st.table } });
  emit(st, { kind: 'start', pid: first.id, text: `${first.name} was picked at random to start. Play a card!` });
}

// which way the turns go round the table: 1 clockwise (seat order), -1 anticlockwise
const dirOf = st => (st.dir === -1 ? -1 : 1);
function nextTurn(st, now, fromIndex = st.cur) {
  st.lastPlay = null; st.icp = null; st.votes = {}; st.extraUsed = false;
  st.cur = (fromIndex + dirOf(st) + st.players.length) % st.players.length;
  st.phase = 'play'; st.deadline = now + st.settings.turnSecs * 1000;
}
// per game: right and wrong answers, intercepts, and the current run of right answers
function statsFor(st, pid) {
  st.stats = st.stats || {};
  return (st.stats[pid] = st.stats[pid] || { right: 0, wrong: 0, steals: 0, streak: 0 });
}
const AWARDS = [['right', '⚽', 'Top Scorer', 'right answer'], ['steals', '🥷', 'Most Intercepts', 'intercept'], ['wrong', '🤥', 'Biggest Bluffer', 'wrong answer']];
function awardsFor(st) {
  return AWARDS.flatMap(([key, icon, title, unit]) => {
    const best = Math.max(0, ...st.players.map(p => st.stats?.[p.id]?.[key] || 0));
    if (!best) return [];
    return [{ icon, title, names: st.players.filter(p => st.stats?.[p.id]?.[key] === best).map(p => p.name), detail: `${best} ${unit}${best === 1 ? '' : 's'}` }];
  });
}
function penalty(st, p, n, kind, text, now, extra = {}) {
  const s = statsFor(st, p.id); s.streak = 0;
  if (kind === 'wrong' || kind === 'repeat') s.wrong++;
  if (st.icp === p.id) n = 3; // any miss on a turn taken with Intercept costs 3
  const got = draw(st, p, n);
  log(st, { kind, pid: p.id, name: p.name, draw: got, table: { ...st.table }, ...extra });
  if (got < n) { endFewest(st); return; }
  emit(st, { kind, pid: p.id, text: `${text} ${p.name} draws ${got} card${got === 1 ? '' : 's'}.`, bad: true });
  nextTurn(st, now, idx(st, p));
}
// every card is already in someone's hand: the game can't go on, fewest cards wins
// points by place in one game; players with the same cards left share the better place
export const PLACE_POINTS = [10, 7, 5, 3, 2, 1, 0, 0];
function finish(st, winnerId) {
  st.phase = 'over'; st.winnerId = winnerId; st.deadline = null; st.votes = {}; st.paused = null; st.undo = []; st.undoAsk = null;
  const key = r => (r.pid === winnerId ? -1 : r.cards);
  const rows = st.players.map(p => ({ pid: p.id, name: p.name, cards: p.hand.length }));
  for (const r of rows) {
    r.place = 1 + rows.filter(o => key(o) < key(r)).length;
    r.points = PLACE_POINTS[r.place - 1] ?? 0;
  }
  rows.sort((a, b) => a.place - b.place || a.name.localeCompare(b.name));
  st.result = rows;
  st.awards = awardsFor(st);
  st.seasonPending = true; // the room creator's browser adds this game to the season table
  st.scores = st.scores || {};
  for (const r of rows) {
    const sc = st.scores[r.pid] = st.scores[r.pid] || { name: r.name, points: 0, wins: 0, games: 0 };
    sc.name = r.name; sc.points += r.points; sc.games++; if (r.place === 1) sc.wins++;
  }
  st.gamesPlayed = (st.gamesPlayed || 0) + 1;
}
// the season table lives on across rooms, so players are matched by name
export function addToSeason(season, result) {
  const players = { ...(season?.players || {}) };
  for (const r of result) {
    const key = '~' + r.name.toLowerCase();
    const old = players[key] || { points: 0, wins: 0, games: 0 };
    players[key] = { name: r.name, points: old.points + r.points, wins: old.wins + (r.place === 1 ? 1 : 0), games: old.games + 1 };
  }
  return { games: (season?.games || 0) + 1, players };
}
// someone changed their name: move their points to the new one, adding them up if it's already in the table
export function renameInSeason(season, from, to) {
  const players = { ...(season?.players || {}) };
  const oldKey = '~' + String(from).toLowerCase(), old = players[oldKey];
  const name = String(to || '').trim() && cleanName(to);
  if (!old || !name) return season;
  delete players[oldKey];
  const key = '~' + name.toLowerCase(), had = players[key] || { points: 0, wins: 0, games: 0 };
  players[key] = { name, points: had.points + old.points, wins: had.wins + old.wins, games: had.games + old.games };
  return { games: season.games, players };
}
export function seasonTable(season) {
  const rows = Object.values(season?.players || {}).sort((a, b) => b.points - a.points || b.wins - a.wins || a.name.localeCompare(b.name));
  return { games: season?.games || 0, rows: rows.map(r => ({ ...r, rank: 1 + rows.filter(o => o.points > r.points || (o.points === r.points && o.wins > r.wins)).length })) };
}
export function leaderboard(st) {
  const here = new Set(st.players.map(p => p.id));
  const rows = Object.entries(st.scores || {}).map(([pid, sc]) => ({ pid, ...sc, here: here.has(pid) }))
    .sort((a, b) => b.points - a.points || b.wins - a.wins || a.name.localeCompare(b.name));
  for (const r of rows) r.rank = 1 + rows.filter(o => o.points > r.points || (o.points === r.points && o.wins > r.wins)).length;
  return rows;
}
function endFewest(st) {
  const best = st.players.reduce((a, b) => (b.hand.length < a.hand.length ? b : a));
  finish(st, best.id);
  emit(st, { kind: 'win', pid: best.id, text: `The draw pile is empty. ${best.name} wins with the fewest cards (${best.hand.length}).` });
}

function playPower(st, p, cardId, now) {
  notPaused(st);
  const k = cardKey(cardId), i = p.hand.indexOf(cardId);
  if (i < 0) fail('That card isn’t in your hand.');
  const cur = st.players[st.cur];
  if (st.icp === p.id) fail('You used Intercept: no power cards for the rest of this turn.');
  if (k === 'I' && cur.id === p.id && st.phase === 'play' && p.hand.length === 1) { // your last card, on your own turn: answer the table as it is
    p.hand.splice(i, 1); st.discard.push(cardId); st.power = { card: cardId, pid: p.id };
    st.icp = p.id; st.icpCard = cardId; st.phase = 'answer'; st.lastPlay = null; st.votes = {};
    log(st, { kind: 'intercept', pid: p.id, name: p.name, own: true, table: { ...st.table } });
    emit(st, { kind: 'intercept', pid: p.id, text: `${p.name} played Intercept as their last card and answers the table. A right answer wins!`, bad: true });
    return;
  }
  if (k === 'I') {
    if (!['play', 'answer', 'judge'].includes(st.phase)) fail('You can only intercept during someone else’s turn.');
    if (cur.id === p.id) fail('You can’t intercept your own turn.');
    p.hand.splice(i, 1); st.discard.push(cardId); st.power = { card: cardId, pid: p.id };
    // they already played a card this turn: it goes back to their hand and the table is put back
    const lp = st.phase !== 'play' && st.lastPlay && st.lastPlay.pid === cur.id ? st.lastPlay : null;
    if (lp) {
      cur.hand.push(lp.card);
      st.table[lp.cat] = lp.replaced;
      const d = st.discard.lastIndexOf(lp.replaced); if (d >= 0) st.discard.splice(d, 1);
    }
    // intercepted while answering on a last-card Intercept: that Intercept goes back to their hand
    if (st.icp === cur.id && !cur.hand.length) {
      const j = st.discard.indexOf(st.icpCard);
      if (j >= 0) cur.hand.push(...st.discard.splice(j, 1));
    }
    st.lastPlay = null; st.votes = {};
    statsFor(st, p.id).steals++;
    log(st, { kind: 'intercept', pid: p.id, name: p.name, target: cur.name, returned: lp ? lp.card : null, table: { ...st.table } });
    emit(st, { kind: 'intercept', pid: p.id, text: `${p.name} intercepted ${cur.name} and plays instead!${lp ? ` ${cur.name} takes back ${cardName(lp.card)}.` : ''}`, bad: true });
    st.cur = idx(st, p); st.phase = 'play'; st.deadline = now + st.settings.turnSecs * 1000;
    st.icp = p.id; st.icpCard = cardId;
    if (!p.hand.some(c => cardCat(c) !== 'pow')) { // no normal card to put down: they answer the table as it is
      st.phase = 'answer';
      emit(st, { kind: 'intercept', pid: p.id, text: `${p.name} intercepted ${cur.name} and answers the table as it is.${p.hand.length ? '' : ' A right answer wins!'}`, bad: true });
    }
    return;
  }
  if (k === 'X') { // Extra Time: more clock, before you play your card
    if (cur.id !== p.id) fail('It’s not your turn.');
    if (st.phase !== 'play') fail('Extra Time only works before you play your card.');
    if (p.hand.length === 1) { // as your last card it wins, like a Yellow or Red Card
      p.hand.splice(i, 1); st.discard.push(cardId); st.power = { card: cardId, pid: p.id };
      log(st, { kind: 'extra', pid: p.id, name: p.name, win: true, table: { ...st.table } });
      finish(st, p.id);
      emit(st, { kind: 'win', pid: p.id, text: `${p.name} played Extra Time as their last card and wins!` });
      return;
    }
    if (st.extraUsed) fail('You already used Extra Time this turn.');
    p.hand.splice(i, 1); st.discard.push(cardId); st.power = { card: cardId, pid: p.id };
    st.deadline += EXTRA_MS; st.extraUsed = true;
    log(st, { kind: 'extra', pid: p.id, name: p.name, table: { ...st.table } });
    emit(st, { kind: 'extra', pid: p.id, text: `${p.name} used Extra Time: +15 seconds.` });
    return;
  }
  if (st.phase !== 'play') fail(st.phase === 'answer' ? 'You already played a card. Now name a footballer.' : 'You can’t play that right now.');
  if (cur.id !== p.id) fail('It’s not your turn.');
  if (k === 'S') { // Switch Play: the turns now go round the other way
    p.hand.splice(i, 1); st.discard.push(cardId); st.power = { card: cardId, pid: p.id };
    st.dir = -dirOf(st);
    log(st, { kind: 'switch', pid: p.id, name: p.name, table: { ...st.table } });
    if (!p.hand.length) {
      finish(st, p.id);
      emit(st, { kind: 'win', pid: p.id, text: `${p.name} switched play with their last card and wins!` });
      return;
    }
    emit(st, { kind: 'switch', pid: p.id, text: `${p.name} switched play. Now going ${st.dir === 1 ? 'clockwise' : 'anticlockwise'}.` });
    nextTurn(st, now, idx(st, p));
    return;
  }
  const n = k === 'Y' ? 2 : 3;
  const target = st.players[(st.cur + dirOf(st) + st.players.length) % st.players.length];
  p.hand.splice(i, 1); st.discard.push(cardId); st.power = { card: cardId, pid: p.id, target: target.id };
  const got = draw(st, target, n);
  log(st, { kind: k === 'Y' ? 'yellow' : 'red', pid: p.id, name: p.name, target: target.name, draw: got, table: { ...st.table } });
  if (!p.hand.length) { // a yellow or red card as the last card wins
    finish(st, p.id);
    emit(st, { kind: 'win', pid: p.id, text: `${p.name} showed ${target.name} a ${POWERS[k].toLowerCase()} with their last card and wins!` });
    return;
  }
  if (got < n) { endFewest(st); return; }
  emit(st, { kind: k === 'Y' ? 'yellow' : 'red', pid: p.id, text: `${p.name} showed ${target.name} a ${POWERS[k].toLowerCase()}. ${target.name} draws ${got}.`, bad: true });
  nextTurn(st, now, idx(st, p));
}

export function play(st, p, cardId, now = Date.now()) {
  notPaused(st);
  const before = snapshot(st);
  playCard(st, p, cardId, now);
  remember(st, before);
}
function playCard(st, p, cardId, now) {
  if (cardCat(cardId) === 'pow') return playPower(st, p, cardId, now);
  if (st.phase !== 'play') fail(st.phase === 'answer' ? 'You already played a card. Now name a footballer.' : 'You can’t play a card right now.');
  if (st.players[st.cur].id !== p.id) fail('It’s not your turn.');
  const i = p.hand.indexOf(cardId); if (i < 0) fail('That card isn’t in your hand.');
  const c = cardCat(cardId);
  st.lastPlay = { pid: p.id, card: cardId, cat: c, replaced: st.table[c] };
  st.discard.push(st.table[c]); st.table[c] = cardId; p.hand.splice(i, 1);
  st.phase = 'answer'; st.votes = {};
  emit(st, { kind: 'played', pid: p.id, text: `${p.name} played ${cardName(cardId)} on ${CATS[c].label}.`, card: cardId });
}

// returns {msg, kind} for the answering player; mutates only when the answer counts
export function answer(st, p, name, now = Date.now()) {
  const opening = st.phase === 'opening';
  if (!opening && st.phase !== 'answer') fail(st.phase === 'play' ? 'Play a card first.' : 'You can’t answer right now.');
  if (!opening && st.players[st.cur].id !== p.id) fail('It’s not your turn.');
  const r = lookup(name);
  if (r.kind === 'none') return { changed: false, kind: 'info', msg: `“${String(name).slice(0, 40)}” isn’t in our footballer list (${PLAYERS.length} players). Try another name. No penalty.` };
  if (r.kind === 'many') return { changed: false, kind: 'info', msg: `More than one footballer matches “${String(name).slice(0, 40)}”. Type the full name. No penalty.` };
  const f = r.p;
  const misses = ['in', 'pos', 'nat'].filter(c => !fits(st.table[c], f));
  if (opening) {
    if (st.used.includes(f.id)) return { changed: false, kind: 'bad', msg: `${f.name} has already been used.` };
    if (misses.length) return { changed: false, kind: 'bad', msg: `${f.name} ${misses.map(c => whyNot(st.table[c], f)).join(' and ')}. Keep trying.` };
    st.used.push(f.id);
    log(st, { kind: 'opening', pid: p.id, name: p.name, footballer: f.name, table: { ...st.table } });
    emit(st, { kind: 'correct', pid: p.id, text: `${p.name} named ${f.name} and starts the game!`, footballer: f.name });
    st.cur = idx(st, p); st.phase = 'play'; st.deadline = now + st.settings.turnSecs * 1000;
    return { changed: true, kind: 'good', msg: `${f.name} is correct. You start: play a card.` };
  }
  if (st.used.includes(f.id)) {
    penalty(st, p, 2, 'repeat', `${f.name} was already used.`, now, { footballer: f.name });
    return { changed: true, kind: 'bad', msg: `${f.name} was already used this game. Draw 2.` };
  }
  if (misses.length) {
    const why = `${f.name} ${misses.map(c => whyNot(st.table[c], f)).join(' and ')}.`;
    penalty(st, p, 2, 'wrong', why, now, { footballer: f.name });
    return { changed: true, kind: 'bad', msg: `${why} Draw 2.` };
  }
  st.used.push(f.id);
  log(st, { kind: 'correct', pid: p.id, name: p.name, footballer: f.name, table: { ...st.table }, fuzzy: !!r.fuzzy });
  if (p.hand.length === 0) {
    finish(st, p.id);
    emit(st, { kind: 'win', pid: p.id, text: `${p.name} named ${f.name} with their last card and wins!`, footballer: f.name });
    return { changed: true, kind: 'good', msg: `${f.name}! That was your last card. You win!` };
  }
  emit(st, { kind: 'correct', pid: p.id, text: `${p.name}: ${f.name} ✓`, footballer: f.name });
  nextTurn(st, now, idx(st, p));
  return { changed: true, kind: 'good', msg: `${f.name} is correct${r.fuzzy ? ` (we read your answer as ${f.name})` : ''}.` };
}

// Answers are said out loud and everyone except the answering player votes ✓ or ✗.
// More than half of the voters decides it. An even split clears the votes so they can talk and vote again.
export function vote(st, p, verdict, now = Date.now()) {
  notPaused(st);
  if (st.phase !== 'answer' && st.phase !== 'judge') fail(st.phase === 'play' ? `${st.players[st.cur].name} hasn’t played a card yet.` : 'There’s nothing to vote on right now.');
  if (st.players[st.cur].id === p.id) fail('You can’t vote on your own answer.');
  if (verdict !== 'right' && verdict !== 'wrong') fail('Vote ✓ or ✗.');
  st.votes = { ...st.votes, [p.id]: verdict };
  countVotes(st, now);
}
function countVotes(st, now) {
  const target = st.players[st.cur];
  const voters = st.players.filter(x => x.id !== target.id);
  const cast = voters.map(x => st.votes?.[x.id]).filter(Boolean);
  const right = cast.filter(v => v === 'right').length, wrong = cast.length - right;
  const before = snapshot(st);
  if (wrong * 2 > voters.length) { penalty(st, target, 2, 'wrong', `Wrong answer from ${target.name}.`, now); remember(st, before); return; }
  if (right * 2 > voters.length) {
    log(st, { kind: 'correct', pid: target.id, name: target.name, table: { ...st.table } });
    const s = statsFor(st, target.id); s.right++; s.streak++;
    if (target.hand.length === 0) {
      finish(st, target.id);
      emit(st, { kind: 'win', pid: target.id, text: `${target.name} got it right with their last card and wins!` });
      return;
    }
    emit(st, { kind: 'correct', pid: target.id, text: `${target.name} ✓ right answer` });
    nextTurn(st, now, idx(st, target));
    remember(st, before);
    return;
  }
  if (cast.length === voters.length) {
    st.votes = {};
    emit(st, { kind: 'tie', text: 'It’s a tie. Talk it over and vote again.' });
  }
}

/* ---------- undo ---------- */
const UNDO_STEPS = 5;
// everything a move can change
const snapshot = st => JSON.stringify({ phase: st.phase, cur: st.cur, deck: st.deck, discard: st.discard, table: st.table, used: st.used, history: st.history,
  lastPlay: st.lastPlay ?? null, icp: st.icp ?? null, icpCard: st.icpCard ?? null, power: st.power ?? null, stats: st.stats ?? {}, dir: dirOf(st), extraUsed: !!st.extraUsed, hands: Object.fromEntries(st.players.map(p => [p.id, p.hand])) });
// keep how things were before a move. A finished game can't be undone.
function remember(st, before) {
  if (st.phase === 'over') return;
  st.undo = [...(st.undo || []), before].slice(-UNDO_STEPS);
}
const undoNeeded = st => Math.floor(st.players.length / 2) + 1; // more than half of all players

// anyone can ask; the clock stops while the others decide
export function askUndo(st, p, now = Date.now()) {
  if (!['play', 'answer', 'judge'].includes(st.phase)) fail('There’s nothing to undo right now.');
  if (st.undoAsk) fail('An undo vote is already running.');
  if (!st.undo?.length) fail('There’s nothing to undo yet.');
  const wasPaused = !!st.paused;
  if (!wasPaused) setPaused(st, p, true, now);
  st.undoAsk = { by: p.id, votes: { [p.id]: true }, wasPaused };
  emit(st, { kind: 'undoAsk', pid: p.id, text: `${p.name} wants to undo the last move.` });
}
export function voteUndo(st, p, yes, now = Date.now()) {
  const ask = st.undoAsk;
  if (!ask) fail('That undo vote is over.');
  ask.votes[p.id] = !!yes;
  const all = st.players.map(x => ask.votes[x.id]);
  const ayes = all.filter(v => v === true).length, noes = all.filter(v => v === false).length;
  const need = undoNeeded(st);
  if (ayes >= need) return undo(st, now);
  // the one who asked can take it back; otherwise it fails once a majority is out of reach
  if ((p.id === ask.by && !yes) || st.players.length - noes < need) cancelUndo(st, 'Undo rejected. The game carries on.', now);
}
function cancelUndo(st, text, now) {
  const { wasPaused } = st.undoAsk;
  st.undoAsk = null;
  if (!wasPaused) { st.deadline = st.paused.ms == null ? null : now + st.paused.ms; st.paused = null; }
  emit(st, { kind: 'undoNo', text });
}
function undo(st, now) {
  const { by, wasPaused } = st.undoAsk;
  const { hands, ...before } = JSON.parse(st.undo.pop());
  Object.assign(st, before);
  for (const p of st.players) p.hand = hands[p.id];
  st.votes = {}; st.undoAsk = null;
  // the turn we return to gets a full clock
  const ms = st.settings.turnSecs * 1000 + (st.extraUsed ? EXTRA_MS : 0);
  if (st.phase === 'judge') st.phase = 'answer';
  st.paused = wasPaused ? { ms, by } : null;
  st.deadline = wasPaused ? null : now + ms;
  const asker = st.players.find(x => x.id === by);
  log(st, { kind: 'undo', pid: by, name: asker.name });
  emit(st, { kind: 'undone', text: `Last move undone. It’s ${st.players[st.cur].name}’s turn.` });
}

// anyone can freeze the clock, and anyone can start it again
export function setPaused(st, p, paused, now = Date.now()) {
  if (st.undoAsk) fail('Vote on the undo first.');
  if (!['play', 'answer', 'judge'].includes(st.phase)) fail('There’s no turn to pause right now.');
  if (!!paused === !!st.paused) return;
  if (paused) {
    st.paused = { ms: st.deadline ? Math.max(0, st.deadline - now) : null, by: p.id };
    st.deadline = null;
  } else {
    st.deadline = st.paused.ms == null ? null : now + st.paused.ms;
    st.paused = null;
  }
  emit(st, { kind: 'pause', pid: p.id, text: `${p.name} ${paused ? 'paused' : 'resumed'} the game.` });
}
function notPaused(st) { if (st.paused) fail('The game is paused.'); }

export function giveUp(st, p, now = Date.now()) {
  notPaused(st);
  if (!['play', 'answer', 'judge'].includes(st.phase) || st.players[st.cur].id !== p.id) fail('It’s not your turn.');
  // once a card is played, only the vote ends the turn
  if (st.phase !== 'play') fail('You already played a card. Wait for the others to vote.');
  const before = snapshot(st);
  penalty(st, p, 1, 'pass', `${p.name} passed.`, now);
  remember(st, before);
}

// host calls this regularly; applies time-outs
export function tick(st, now = Date.now()) {
  if (!st.deadline || now < st.deadline) return false;
  if (st.phase === 'opening') {
    st.openTries++;
    if (st.openTries >= 3) {
      st.cur = Math.floor(Math.random() * st.players.length); st.phase = 'play'; st.deadline = now + st.settings.turnSecs * 1000;
      emit(st, { kind: 'opening', text: `Nobody found one. ${st.players[st.cur].name} starts.` });
    } else {
      dealTable(st); st.deadline = now + OPENING_MS;
      emit(st, { kind: 'opening', text: 'Nobody got it in time. Three new cards are face up.' });
    }
    return true;
  }
  if (st.phase === 'play') {
    const p = st.players[st.cur];
    const before = snapshot(st);
    penalty(st, p, 1, 'timeout', `Time’s up for ${p.name}.`, now);
    remember(st, before);
    return true;
  }
  if (st.phase === 'answer') {
    // they played a card; the turn stays open until the others have voted
    const p = st.players[st.cur];
    st.phase = 'judge'; st.deadline = null;
    emit(st, { kind: 'judge', pid: p.id, text: `Time’s up for ${p.name}. Waiting for the votes.` });
    return true;
  }
  return false;
}

export function leave(st, p, now = Date.now()) {
  const i = idx(st, p); if (i < 0) return;
  st.discard.push(...p.hand); p.hand = [];
  st.players.splice(i, 1);
  if (!st.players.length) return;
  if (st.undoAsk) cancelUndo(st, 'Undo cancelled.', now);
  st.undo = [];
  if (st.hostId === p.id) { st.hostId = st.players[0].id; st.players[0].ready = true; }
  emit(st, { kind: 'left', text: `${p.name} left the game.` });
  if (st.phase === 'lobby' || st.phase === 'over' || st.phase === 'final') return;
  if (st.players.length < 2) { finish(st, st.players[0].id); emit(st, { kind: 'win', pid: st.players[0].id, text: `${st.players[0].name} wins: everyone else left.` }); return; }
  if (st.phase === 'opening') { if (st.cur >= st.players.length) st.cur = 0; return; }
  if (i === st.cur) {
    // whoever is next in the current direction now sits at index i (clockwise) or i - 1 (anticlockwise)
    st.cur = dirOf(st) === 1 ? (i - 1 + st.players.length) % st.players.length : i % st.players.length;
    nextTurn(st, now);
  }
  else {
    if (i < st.cur) st.cur--;
    // one voter fewer: the votes already in may now be enough
    if (st.votes) delete st.votes[p.id];
    if ((st.phase === 'answer' || st.phase === 'judge') && !st.paused) countVotes(st, now);
  }
  // a new turn started while paused: its clock stays frozen too
  if (st.paused && st.deadline) { st.paused.ms = st.deadline - now; st.deadline = null; }
}

export function rematch(st, p) {
  if (st.phase !== 'over' && st.phase !== 'final') fail('The game isn’t over yet.');
  if (p.id !== st.hostId) fail('Only the host can start a new game.');
  st.phase = 'lobby'; st.table = null; st.deck = []; st.discard = []; st.used = []; st.deadline = null; st.winnerId = null; st.power = null; st.result = null; st.votes = {}; st.paused = null; st.undo = []; st.undoAsk = null;
  for (const x of st.players) { x.hand = []; x.ready = x.id === st.hostId; }
  emit(st, { kind: 'lobby', text: 'Back in the lobby for a rematch.' });
}
// next game of the session: same seats, points carry over, starts straight away when it can
export function nextGame(st, p, now = Date.now()) {
  if (st.phase !== 'over') fail('The game isn’t over yet.');
  rematch(st, p);
  for (const x of st.players) x.ready = true;
  if (st.players.length >= 2 && st.players.every(x => x.seat != null)) start(st, p, now);
}
// no more games: show the final leaderboard to everyone
export function endSession(st, p) {
  if (p.id !== st.hostId) fail('Only the host can end the session.');
  if (st.phase !== 'over' && !(st.phase === 'lobby' && st.gamesPlayed)) fail('Finish the game first.');
  st.phase = 'final'; st.deadline = null;
  const top = leaderboard(st).filter(r => r.rank === 1);
  emit(st, { kind: 'final', text: `Session over! Champion: ${top.map(r => r.name).join(' & ')}.` });
}
// start again from zero points
export function newSession(st, p) {
  if (st.phase !== 'final') fail('End the session first.');
  rematch(st, p);
  st.scores = {}; st.gamesPlayed = 0;
}

// what one player is allowed to see
export function viewFor(st, pid, now = Date.now()) {
  const me = st.players.find(p => p.id === pid);
  return {
    code: st.code, phase: st.phase, hostId: st.hostId, settings: st.settings, you: pid,
    players: st.players.map((p, i) => ({ id: p.id, name: p.name, count: p.hand.length, ready: p.ready, online: p.online, kit: p.kit, streak: st.stats?.[p.id]?.streak || 0, seat: p.seat ?? (st.phase === 'lobby' ? null : i) })),
    cur: st.players[st.cur] ? st.players[st.cur].id : null,
    table: st.table, power: st.power || null, icp: st.icp || null, deckCount: st.deck.length, usedCount: st.used.length,
    history: st.history.slice(0, 40), event: st.event, winnerId: st.winnerId,
    canUndo: !!st.undo?.length, undoAsk: st.undoAsk ? { ...st.undoAsk, need: undoNeeded(st) } : null,
    dir: dirOf(st), extraUsed: !!st.extraUsed,
    votes: st.votes || {}, paused: st.paused ? { by: st.paused.by } : null,
    remainingMs: st.paused ? st.paused.ms : st.deadline ? Math.max(0, st.deadline - now) : null,
    totalMs: st.phase === 'opening' ? OPENING_MS : st.settings.turnSecs * 1000 + (st.extraUsed ? EXTRA_MS : 0),
    hand: me ? me.hand : [],
    awards: st.awards || [], result: st.result || null, board: leaderboard(st), gamesPlayed: st.gamesPlayed || 0,
  };
}
