// Football Knowledge — shared game engine (pure logic, no DOM, no network).
// The host's browser runs these functions; everyone else only sees the views it sends.

/* ====================== CARD DECK (configurable) ====================== */
// Exactly three categories. Add cards by adding keys to a category below.
export const CATS = {
  in:  { label: 'Played In' },
  pos: { label: 'Position' },
  nat: { label: 'Nationality' },
};
export const COUNTRIES = { EN:'England', ES:'Spain', IT:'Italy', DE:'Germany', FR:'France', PT:'Portugal', NL:'Netherlands', TR:'Turkey', SA:'Saudi Arabia', US:'USA' };
export const POSITIONS = {
  GK:'Goalkeeper', CB:'Centre-back', RB:'Right-back', LB:'Left-back', DM:'Defensive midfielder', CM:'Central midfielder',
  AM:'Attacking midfielder', RW:'Right winger', LW:'Left winger', ST:'Striker',
  K:'Captain', W:'World Cup Winner', E:'Euro Winner', A:'Copa América Winner', L:'League Title Winner', C:'Cup Winner',
};
export const SPECIAL_POS = { K:'Captained a club or their national team', W:'In a World Cup-winning squad', E:'In a European Championship-winning squad', A:'In a Copa América-winning squad', L:'Won a top-flight national league title', C:'Won a main national cup (FA Cup, Copa del Rey, Coppa Italia, DFB-Pokal…)' };
export const isSpecial = k => Object.prototype.hasOwnProperty.call(SPECIAL_POS, k);
export const NATS = {
  BRA:'Brazilian', ARG:'Argentinian', FRA:'French', ENG:'English', ESP:'Spanish', GER:'German', POR:'Portuguese', NED:'Dutch',
  ITA:'Italian', BEL:'Belgian', URU:'Uruguayan', CRO:'Croatian', EGY:'Egyptian', MAR:'Moroccan',
  WAL:'Welsh', SRB:'Serbian', SWE:'Swedish', ARM:'Armenian', KOR:'South Korean', JPN:'Japanese', MEX:'Mexican', COL:'Colombian',
  BUL:'Bulgarian', CIV:'Ivorian', NOR:'Norwegian', ALG:'Algerian', BIH:'Bosnian', TOG:'Togolese', SEN:'Senegalese', SCO:'Scottish',
  CZE:'Czech', GAB:'Gabonese', GHA:'Ghanaian', UKR:'Ukrainian', USA:'American', CAN:'Canadian', AUT:'Austrian', POL:'Polish',
  SVN:'Slovenian', TUR:'Turkish', DEN:'Danish', CHI:'Chilean', LBR:'Liberian', GEO:'Georgian', CRC:'Costa Rican', NGA:'Nigerian',
  SVK:'Slovak', MLI:'Malian', SUI:'Swiss', CMR:'Cameroonian',
};
// [category, key, copies]
export const DECK = [
  ...['EN','ES','IT','DE','FR'].map(k => ['in', k, 3]),
  ...['PT','NL','TR','SA','US'].map(k => ['in', k, 2]),
  ...['GK','CB','RB','LB','DM','CM','AM','RW','LW','ST'].map(k => ['pos', k, 2]),
  ...['K','W','E','A','L','C'].map(k => ['pos', k, 2]),
  ...['BRA','ARG','FRA','ENG','ESP','GER','POR','NED','ITA'].map(k => ['nat', k, 3]),
  ...['BEL','URU','CRO','EGY','MAR'].map(k => ['nat', k, 2]),
];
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
  return c === 'in' ? COUNTRIES[k] : c === 'pos' ? POSITIONS[k] : NATS[k];
}
export function fits(id, p) {
  const c = cardCat(id), k = cardKey(id);
  if (c === 'in') return p.countries.has(k);
  if (c === 'nat') return p.nat === k;
  if (isSpecial(k)) return p.hon.has(k);
  return p.pos.has(k);
}
export function whyNot(id, p) {
  const c = cardCat(id), k = cardKey(id);
  if (c === 'in') return `never played in ${COUNTRIES[k]}`;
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

export function buildDeck() {
  const d = [];
  for (const [c, k, n] of DECK) for (let i = 1; i <= n; i++) d.push(`${c}.${k}.${i}`);
  return shuffle(d);
}

export function newGame(code, hostName) {
  const st = { code, hostId: null, settings: { turnSecs: 45 }, phase: 'lobby', players: [], cur: 0, deck: [], discard: [],
    table: null, used: [], history: [], deadline: null, winnerId: null, event: null, seq: 0, openTries: 0, startedAt: null };
  const host = addPlayer(st, hostName);
  st.hostId = host.id; host.ready = true;
  return { st, player: host };
}
function addPlayer(st, name) {
  let nm = cleanName(name), n = 2;
  while (st.players.some(p => p.name.toLowerCase() === nm.toLowerCase())) nm = cleanName(name).slice(0, 13) + ' ' + n++;
  const p = { id: rid(8), token: rid(24), name: nm, hand: [], ready: false, online: true };
  st.players.push(p);
  return p;
}
export function join(st, name) {
  if (st.phase !== 'lobby') fail('This game has already started. Ask the host to start a new round.');
  if (st.players.length >= 8) fail('This room is full (8 players).');
  return addPlayer(st, name);
}
export const byToken = (st, token) => st.players.find(p => p.token === token);
const idx = (st, p) => st.players.findIndex(x => x.id === p.id);
function emit(st, ev) { st.seq++; st.event = { seq: st.seq, ...ev }; }
function log(st, entry) { st.history.unshift({ at: Date.now(), ...entry }); if (st.history.length > 80) st.history.length = 80; }

export function setReady(st, p, ready) { if (st.phase !== 'lobby') fail('The game has started.'); p.ready = !!ready; }
export function setSettings(st, p, s) {
  if (p.id !== st.hostId) fail('Only the host can change settings.');
  if (st.phase !== 'lobby') fail('Settings are locked once the game starts.');
  const t = +s.turnSecs; if ([20, 30, 45, 60, 90].includes(t)) st.settings.turnSecs = t;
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
  st.deck = buildDeck(); st.discard = []; st.used = []; st.history = []; st.table = null; st.winnerId = null; st.openTries = 0;
  for (const x of st.players) { x.hand = []; draw(st, x, HAND_SIZE); }
  dealTable(st);
  st.phase = 'opening'; st.deadline = now + OPENING_MS; st.startedAt = now;
  emit(st, { kind: 'opening', text: 'Cards are face up! First to name a footballer who fits all three starts.' });
}

function nextTurn(st, now, fromIndex = st.cur) {
  st.cur = (fromIndex + 1) % st.players.length;
  st.phase = 'play'; st.deadline = now + st.settings.turnSecs * 1000;
}
function penalty(st, p, n, kind, text, now, extra = {}) {
  const got = draw(st, p, n);
  log(st, { kind, pid: p.id, name: p.name, draw: got, table: { ...st.table }, ...extra });
  if (got < n) {
    // every card is already in someone's hand: the game can't go on, fewest cards wins
    const best = st.players.reduce((a, b) => (b.hand.length < a.hand.length ? b : a));
    st.phase = 'over'; st.winnerId = best.id; st.deadline = null;
    emit(st, { kind: 'win', pid: best.id, text: `The draw pile is empty. ${best.name} wins with the fewest cards (${best.hand.length}).` });
    return;
  }
  emit(st, { kind, pid: p.id, text: `${text} ${p.name} draws ${got} card${got === 1 ? '' : 's'}.`, bad: true });
  nextTurn(st, now, idx(st, p));
}

export function play(st, p, cardId, now = Date.now()) {
  if (st.phase !== 'play') fail(st.phase === 'answer' ? 'You already played a card. Now name a footballer.' : 'You can’t play a card right now.');
  if (st.players[st.cur].id !== p.id) fail('It’s not your turn.');
  const i = p.hand.indexOf(cardId); if (i < 0) fail('That card isn’t in your hand.');
  const c = cardCat(cardId);
  st.discard.push(st.table[c]); st.table[c] = cardId; p.hand.splice(i, 1);
  st.phase = 'answer';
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
    st.phase = 'over'; st.winnerId = p.id; st.deadline = null;
    emit(st, { kind: 'win', pid: p.id, text: `${p.name} named ${f.name} with their last card and wins!`, footballer: f.name });
    return { changed: true, kind: 'good', msg: `${f.name}! That was your last card. You win!` };
  }
  emit(st, { kind: 'correct', pid: p.id, text: `${p.name}: ${f.name} ✓`, footballer: f.name });
  nextTurn(st, now, idx(st, p));
  return { changed: true, kind: 'good', msg: `${f.name} is correct${r.fuzzy ? ` (we read your answer as ${f.name})` : ''}.` };
}

export function giveUp(st, p, now = Date.now()) {
  if (!['play', 'answer'].includes(st.phase) || st.players[st.cur].id !== p.id) fail('It’s not your turn.');
  penalty(st, p, 1, 'pass', `${p.name} couldn’t find a footballer.`, now);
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
  if (st.phase === 'play' || st.phase === 'answer') {
    const p = st.players[st.cur];
    penalty(st, p, 1, 'timeout', `Time’s up for ${p.name}.`, now);
    return true;
  }
  return false;
}

export function leave(st, p, now = Date.now()) {
  const i = idx(st, p); if (i < 0) return;
  st.discard.push(...p.hand); p.hand = [];
  st.players.splice(i, 1);
  if (!st.players.length) return;
  if (st.hostId === p.id) { st.hostId = st.players[0].id; st.players[0].ready = true; }
  emit(st, { kind: 'left', text: `${p.name} left the game.` });
  if (st.phase === 'lobby' || st.phase === 'over') return;
  if (st.players.length < 2) { st.phase = 'over'; st.winnerId = st.players[0].id; st.deadline = null; emit(st, { kind: 'win', pid: st.players[0].id, text: `${st.players[0].name} wins: everyone else left.` }); return; }
  if (st.phase === 'opening') { if (st.cur >= st.players.length) st.cur = 0; return; }
  if (i < st.cur) st.cur--;
  else if (i === st.cur) { st.cur = (i - 1 + st.players.length) % st.players.length; nextTurn(st, now); }
}

export function rematch(st, p) {
  if (st.phase !== 'over') fail('The game isn’t over yet.');
  if (p.id !== st.hostId) fail('Only the host can start a new game.');
  st.phase = 'lobby'; st.table = null; st.deck = []; st.discard = []; st.used = []; st.deadline = null; st.winnerId = null;
  for (const x of st.players) { x.hand = []; x.ready = x.id === st.hostId; }
  emit(st, { kind: 'lobby', text: 'Back in the lobby for a rematch.' });
}

// what one player is allowed to see
export function viewFor(st, pid, now = Date.now()) {
  const me = st.players.find(p => p.id === pid);
  return {
    code: st.code, phase: st.phase, hostId: st.hostId, settings: st.settings, you: pid,
    players: st.players.map(p => ({ id: p.id, name: p.name, count: p.hand.length, ready: p.ready, online: p.online })),
    cur: st.players[st.cur] ? st.players[st.cur].id : null,
    table: st.table, deckCount: st.deck.length, usedCount: st.used.length,
    history: st.history.slice(0, 40), event: st.event, winnerId: st.winnerId,
    remainingMs: st.deadline ? Math.max(0, st.deadline - now) : null,
    totalMs: st.phase === 'opening' ? OPENING_MS : st.settings.turnSecs * 1000,
    hand: me ? me.hand : [],
  };
}
