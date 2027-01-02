/* Every place here was checked on the page in "url" (or the City news page in "src") on the date in "checked".
   Rule: if an official page doesn't confirm it, it doesn't go in. Places waiting for confirmation are listed in README.md.
   open(d): d = { date, dow (0 = Sunday), stat (public holiday) } -> true only when an official page says it's open.
   opens(d): opening time as a number (11 = 11 a.m.); leave it out for 10 or earlier. price(d): [adult, child] when it depends on the day.
   tbc: shown when this year's dates aren't posted yet and we're going by last year's. */
window.PADAY = (function () {
  "use strict";
  var CHECKED = "2027-01-02";
  var notMon = function (d) { return d.dow !== 1 && !d.stat; };
  var always = function () { return true; };
  var wedSun = function (d) { return !d.stat && (d.dow >= 3 || d.dow === 0); };
  var eleven = function () { return 11; };
  var between = function (a, b) { return function (d) { return d.date >= a && d.date <= b; }; };
  // Toronto Public Library closures listed on the branch pages, besides public holidays
  var LIBSHUT = ["2027-03-28", "2027-03-29", "2027-05-23", "2027-08-01", "2027-09-05"];
  var libOpen = function (d) { return !d.stat && LIBSHUT.indexOf(d.date) < 0; };
  var libOpens = function (d) { return d.dow === 0 ? 12 : 9; };
  var libHours = function (d) { return d.dow === 0 ? ["noon to 5 p.m.", "12 h à 17 h"] : d.dow === 6 ? ["9 a.m. to 5 p.m.", "9 h à 17 h"] : ["9 a.m. to 8:30 p.m.", "9 h à 20 h 30"]; };
  var libNote = ["Books, comics and the KidsStop early reading space for little ones. Nothing to book.", "Des livres, des BD et l'espace d'éveil à la lecture KidsStop pour les plus petits. Aucune réservation."];
  var places = {
    rom: { name: "Royal Ontario Museum", lat: 43.6677, lon: -79.3948, addr: "100 Queen's Park", url: "https://rom.on.ca/visit/visitor-information", inside: true, min: 0, open: notMon,
      hours: ["10 a.m. to 5:30 p.m.", "10 h à 17 h 30"], adult: null, kid: null,
      note: ["Ticket price depends on the day, so book on the ROM site. Use the Queen's Park entrance: the Bloor Street one is closed for construction.", "Le prix varie selon le jour : réservez sur le site du ROM. Passez par l'entrée de Queen's Park ; celle de la rue Bloor est fermée pour travaux."] },
    osc: { name: "Ontario Science Centre at Harbourfront", fr: "Centre des sciences de l'Ontario (Harbourfront)", lat: 43.6389, lon: -79.3823, addr: "235 Queens Quay West", url: "https://www.ontariosciencecentre.ca/plan-your-visit/admission-plus-hours", inside: true, min: 0, max: 1, open: notMon,
      hours: ["10 a.m. to 5 p.m.", "10 h à 17 h"], adult: 15, kid: 15, free: 2,
      note: ["KidSpark is a hands-on play space for ages 10 and under. Book a time online.", "KidSpark est un espace de jeu pour les 10 ans et moins. Réservez une heure en ligne."] },
    zoo: { name: "Toronto Zoo", fr: "Zoo de Toronto", lat: 43.8177, lon: -79.1859, addr: "2000 Meadowvale Road", url: "https://www.torontozoo.com/plan", inside: false, min: 0, open: always,
      hours: function (d) { var w = d.stat || d.dow === 0 || d.dow === 6, x = d.date, c = x < "2027-03-13" ? 0 : x <= "2027-03-21" ? 1 : x < "2027-06-26" ? (w ? 1 : 0) : w ? 2 : 1;
        return [["9:30 a.m. to 4:30 p.m.", "9 h 30 à 16 h 30"], ["9:30 a.m. to 6 p.m.", "9 h 30 à 18 h"], ["9:30 a.m. to 7 p.m.", "9 h 30 à 19 h"]][c]; }, adult: null, kid: null,
      note: ["Price depends on the day; booking more than 3 days ahead costs less. Last entry is an hour before closing. There are indoor pavilions to warm up in.", "Le prix varie selon le jour ; réserver plus de 3 jours d'avance coûte moins cher. Dernière entrée une heure avant la fermeture. Des pavillons intérieurs permettent de se réchauffer."] },
    farm: { name: "Riverdale Farm", fr: "Ferme Riverdale", lat: 43.6670, lon: -79.3613, addr: "201 Winchester Street", url: "https://www.toronto.ca/explore-enjoy/parks-recreation/places-spaces/beaches-gardens-attractions/zoos-farms/riverdalefarm/", inside: false, min: 0, open: always,
      hours: ["9 a.m. to 5 p.m., last entry 4:45", "9 h à 17 h, dernière entrée à 16 h 45"], adult: 0, kid: 0,
      note: ["A real working farm in the city. In winter some lower trails and stairs are closed. Washrooms are in the Simpson House.", "Une vraie ferme en pleine ville. L'hiver, certains sentiers et escaliers du bas sont fermés. Toilettes dans la maison Simpson."] },
    allan: { name: "Allan Gardens Conservatory", fr: "Serres Allan Gardens", lat: 43.6617, lon: -79.3747, addr: "19 Horticultural Avenue", url: "https://www.toronto.ca/explore-enjoy/parks-recreation/places-spaces/allan-gardens-conservatory", inside: true, min: 0, open: always,
      hours: ["10 a.m. to 5 p.m., last entry 4:45", "10 h à 17 h, dernière entrée à 16 h 45"], adult: 0, kid: 0,
      note: ["Five warm greenhouses with palms and tropical plants. Indoor, accessible washrooms.", "Cinq serres chaudes, des palmiers et des plantes tropicales. Toilettes intérieures accessibles."] },
    cent: { name: "Centennial Park Conservatory", fr: "Serre du parc Centennial", lat: 43.6526, lon: -79.5858, addr: "151 Elmcrest Road", url: "https://www.toronto.ca/conservatories", inside: true, min: 0, open: always,
      hours: ["10 a.m. to 5 p.m., last entry 4:45", "10 h à 17 h, dernière entrée à 16 h 45"], adult: 0, kid: 0,
      note: ["A small, warm greenhouse in the west end.", "Une petite serre chaude dans l'ouest de la ville."] },
    climb: { name: "Jamie Bell Adventure Playground, High Park", fr: "Terrain de jeu Jamie Bell, High Park", lat: 43.6447, lon: -79.4607, addr: "High Park, by the Duck Pond", map: "Jamie Bell Adventure Playground, Toronto", url: "https://www.toronto.ca/highpark", inside: false, min: 0, open: always,
      hours: ["Outdoor playground; the City lists no set hours", "Terrain de jeu extérieur ; la Ville n'indique pas d'heures"], adult: 0, kid: 0,
      note: ["Castle tops, ropes, swings and slides. The High Park animals are closed for construction until spring 2027.", "Des tours de château, des cordes, des balançoires et des glissades. Les animaux de High Park sont fermés pour travaux jusqu'au printemps 2027."] },
    hhof: { name: "Hockey Hall of Fame", fr: "Temple de la renommée du hockey", lat: 43.6471, lon: -79.3772, addr: "30 Yonge Street, Brookfield Place", url: "https://www.hhof.com/visit/ticketsandhours.html", inside: true, min: 1, open: always,
      hours: function (d) { return d.date >= "2027-03-13" && d.date <= "2027-03-21" ? ["9 a.m. to 5 p.m.", "9 h à 17 h"] : ["10 a.m. to 5 p.m.", "10 h à 17 h"]; }, adult: 33.84, kid: 22.54, free: 3,
      note: ["See the Stanley Cup and play the shooting games. Most families stay about 2 hours.", "Voyez la Coupe Stanley et essayez les jeux de tir. Prévoyez environ 2 heures."] },
    ago: { name: "Art Gallery of Ontario", fr: "Musée des beaux-arts de l'Ontario", lat: 43.6536, lon: -79.3925, addr: "317 Dundas Street West", url: "https://ago.ca/visit", inside: true, min: 0, open: notMon,
      hours: function (d) { return d.dow === 3 || d.dow === 5 ? ["10:30 a.m. to 9 p.m.", "10 h 30 à 21 h"] : d.dow === 0 || d.dow === 6 ? ["10:30 a.m. to 5:30 p.m.", "10 h 30 à 17 h 30"] : ["10:30 a.m. to 5 p.m.", "10 h 30 à 17 h"]; }, adult: 30, kid: 0,
      note: ["Free for Ontarians under 25. Ask for the Hands-On Centre, where kids make things.", "Gratuit pour les Ontariens de moins de 25 ans. Demandez le Hands-On Centre, où les enfants bricolent."] },
    casa: { name: "Casa Loma", lat: 43.6780, lon: -79.4094, addr: "1 Austin Terrace", url: "https://casaloma.ca/plan-your-visit-2/", inside: true, min: 1, open: always,
      hours: ["9:30 a.m. to 5 p.m., last entry 4:30", "9 h 30 à 17 h, dernière entrée à 16 h 30"], adult: 45, kid: 30, free: 3,
      note: ["A castle with a tunnel and towers. Lots of stairs. Tickets are for a set date and time.", "Un château avec un tunnel et des tours. Beaucoup d'escaliers. Billets à date et heure fixes."] },
    aga: { name: "Aga Khan Museum", fr: "Musée Aga Khan", lat: 43.7253, lon: -79.3322, addr: "77 Wynford Drive", url: "https://www.agakhanmuseum.org/visit/tickets-hours", inside: true, min: 1, open: function (d) { return d.stat || d.dow !== 1; },
      hours: function (d) { return d.dow === 3 && !d.stat ? ["10 a.m. to 8 p.m.", "10 h à 20 h"] : ["10 a.m. to 5:30 p.m.", "10 h à 17 h 30"]; }, adult: 20, kid: 10, free: 5,
      note: ["A calm, bright museum. Ask about free youth tickets.", "Un musée calme et lumineux. Informez-vous des billets gratuits pour les jeunes."] },
    fort: { name: "Fort York", lat: 43.6373, lon: -79.4060, addr: "250 Fort York Boulevard", url: "https://www.toronto.ca/fortyork", inside: false, min: 1, open: wedSun, opens: eleven,
      hours: ["11 a.m. to 4 p.m.", "11 h à 16 h"], adult: 0, kid: 0,
      note: ["Real 1812 buildings to walk through. You go outside between them.", "De vrais bâtiments de 1812 à visiter. On passe dehors entre chacun."] },
    skate: { name: "Nathan Phillips Square rink", fr: "Patinoire Nathan Phillips Square", lat: 43.6525, lon: -79.3836, addr: "100 Queen Street West", url: "https://www.toronto.ca/skate", inside: false, min: 0, open: function (d) { return d.date < "2027-03-01"; },
      hours: ["Hours change; check the rink status that morning", "Heures variables ; vérifiez l'état de la patinoire le matin même"], adult: 0, kid: 0,
      note: ["Skating is free; skates can be rented there in winter. Bring helmets. Closes in bad weather.", "Le patinage est gratuit ; location de patins sur place l'hiver. Apportez des casques. Fermée par mauvais temps."] },
    bata: { name: "Bata Shoe Museum", fr: "Musée de la chaussure Bata", lat: 43.6673, lon: -79.4003, addr: "327 Bloor Street West", url: "https://batashoemuseum.ca/visit-us", inside: true, min: 0, open: always, opens: function (d) { return d.dow === 0 ? 12 : 10; },
      hours: function (d) { return d.dow === 0 ? ["noon to 5 p.m.", "12 h à 17 h"] : ["10 a.m. to 5 p.m.", "10 h à 17 h"]; }, price: function (d) { return d.dow === 0 ? [0, 0] : [16, 5]; }, free: 4,
      note: ["Shoes from all over the world. Free for everyone on Sundays. Other days, a $26 family pass covers one adult and up to four children.", "Des chaussures du monde entier. Gratuit pour tous le dimanche. Les autres jours, un laissez-passer familial à 26 $ couvre un adulte et jusqu'à quatre enfants."] },
    nycl: { name: "North York Central Library", fr: "Bibliothèque centrale de North York", lat: 43.7683, lon: -79.4133, addr: "5120 Yonge Street", url: "https://tpl.ca/locations/cl", inside: true, min: 0, open: libOpen, opens: libOpens, hours: libHours, adult: 0, kid: 0, note: libNote },
    scar: { name: "Scarborough Civic Centre Library", fr: "Bibliothèque du Scarborough Civic Centre", lat: 43.7725, lon: -79.2570, addr: "156 Borough Drive", url: "https://tpl.ca/locations/SC", inside: true, min: 0, open: libOpen, opens: libOpens, hours: libHours, adult: 0, kid: 0, note: libNote },
    albion: { name: "Albion Library", fr: "Bibliothèque Albion", lat: 43.7416, lon: -79.5846, addr: "1515 Albion Road", url: "https://tpl.ca/locations/AB", inside: true, min: 0, open: libOpen, opens: libOpens, hours: libHours, adult: 0, kid: 0, note: libNote },
    gibson: { name: "Gibson House Museum", fr: "Musée Gibson House", lat: 43.7692, lon: -79.4146, addr: "5172 Yonge Street", url: "https://www.toronto.ca/gibsonhouse", inside: true, min: 1, open: wedSun, opens: eleven,
      hours: ["11 a.m. to 4 p.m.", "11 h à 16 h"], adult: 0, kid: 0,
      note: ["A City history museum in an old house on Yonge Street. Some special events cost extra.", "Un musée d'histoire de la Ville dans une vieille maison de la rue Yonge. Certains événements sont payants."] },
    mack: { name: "Mackenzie House", fr: "Maison Mackenzie", lat: 43.6556, lon: -79.3782, addr: "82 Bond Street", url: "https://www.toronto.ca/mackenzie", inside: true, min: 1, open: wedSun, opens: eleven,
      hours: ["11 a.m. to 4 p.m.", "11 h à 16 h"], adult: 0, kid: 0,
      note: ["Home of Toronto's first mayor, with a print shop. The historic part of the house is being restored, so ask what's open.", "La maison du premier maire de Toronto, avec une imprimerie. La partie historique est en restauration : demandez ce qui est ouvert."] },
    spadina: { name: "Spadina Museum", fr: "Musée Spadina", lat: 43.6786, lon: -79.4084, addr: "285 Spadina Road", url: "https://www.toronto.ca/spadina", inside: true, min: 1, open: wedSun, opens: eleven,
      hours: ["11 a.m. to 4 p.m.", "11 h à 16 h"], adult: 0, kid: 0,
      note: ["A grand old house, seen by free guided tour. Afternoon tours start at 1:15, 2:15 and 3.", "Une grande maison d'époque, en visite guidée gratuite. L'après-midi, départs à 13 h 15, 14 h 15 et 15 h."] },
    brick: { name: "Children's Garden, Evergreen Brick Works", fr: "Jardin des enfants, Evergreen Brick Works", lat: 43.6846, lon: -79.3655, addr: "550 Bayview Avenue", url: "https://www.evergreen.ca/evergreen-brick-work/activities/the-childrens-garden/", inside: false, min: 0, open: function (d) { return d.stat || d.dow === 0 || d.dow === 6; },
      hours: ["8 a.m. to dusk on weekends and holidays", "8 h au crépuscule les fins de semaine et jours fériés"], adult: 0, kid: 0,
      note: ["Dirt, water and things to build with. Its page lists no entry fee. Parking is paid and limited; a shuttle runs from Broadview Station.", "De la terre, de l'eau et de quoi construire. Aucun prix d'entrée n'est indiqué. Stationnement payant et limité ; une navette part de la station Broadview."] },
    splash: { name: "High Park splash pad and pool", fr: "Jeux d'eau et piscine de High Park", lat: 43.6467, lon: -79.4645, addr: "300 Colborne Lodge Drive", url: "https://www.toronto.ca/explore-enjoy/parks-recreation/program-activities/swim-water-activities/drop-in-water-play/", inside: false, min: 0, open: between("2027-06-30", "2027-09-04"),
      hours: ["Splash pads 9 a.m. to 9 p.m.; pool hours vary, so check the City's swim map", "Jeux d'eau de 9 h à 21 h ; les heures de la piscine varient, voyez la carte de la Ville"], adult: 0, kid: 0,
      note: ["Free. Splash pads have no lifeguards. In the pool, an adult stays within arm's reach of children 5 and under.", "Gratuit. Aucun sauveteur aux jeux d'eau. À la piscine, un adulte reste à portée de bras des enfants de 5 ans et moins."],
      tbc: ["The City hasn't posted 2027 dates yet. In 2026, splash pads ran from May 16 to September 13.", "La Ville n'a pas encore publié les dates de 2027. En 2026, les jeux d'eau étaient ouverts du 16 mai au 13 septembre."] },
    beach: { name: "Woodbine Beach", fr: "Plage Woodbine", lat: 43.6630, lon: -79.3060, addr: "Lake Shore Boulevard East", map: "Woodbine Beach, Toronto", url: "https://www.toronto.ca/explore-enjoy/recreation/swimming/beaches/", inside: false, min: 0, open: between("2027-06-30", "2027-09-06"),
      hours: ["In 2026, lifeguards were on duty from 10:30 a.m., to 7 or 7:30 p.m.", "En 2026, les sauveteurs étaient en poste dès 10 h 30, jusqu'à 19 h ou 19 h 30"], adult: 0, kid: 0,
      note: ["Sand, water and a pool next door. Check the City's water quality report before you swim.", "Du sable, de l'eau et une piscine à côté. Vérifiez la qualité de l'eau sur le site de la Ville avant la baignade."],
      tbc: ["The City hasn't posted 2027 lifeguard dates yet. In 2026 they ran from June 6 to September 7.", "La Ville n'a pas encore publié les dates de surveillance de 2027. En 2026 : du 6 juin au 7 septembre."] },
    island: { name: "Centre Island, by ferry", fr: "Centre Island, en traversier", lat: 43.6405, lon: -79.3755, addr: "Jack Layton Ferry Terminal, Queens Quay at Bay Street", url: "https://www.toronto.ca/explore-enjoy/toronto-island-ferries/ferry-routes-schedules/", inside: false, min: 0, open: between("2027-06-30", "2027-09-06"),
      hours: ["Ferries run all day in summer; check the schedule", "Traversiers toute la journée l'été ; vérifiez l'horaire"], adult: 9.57, kid: 4.51, free: 1,
      note: ["The boat ride is half the fun. The price is the return ferry. Rides at Centreville cost extra, and its 2027 dates aren't posted yet.", "La traversée, c'est la moitié du plaisir. Le prix est celui du traversier aller-retour. Les manèges de Centreville coûtent plus cher ; dates de 2027 à venir."],
      tbc: ["The City says summer ferries run from mid-May to mid-September. The exact 2027 schedule isn't posted yet.", "Selon la Ville, l'horaire d'été va de la mi-mai à la mi-septembre. L'horaire exact de 2027 n'est pas encore publié."] }
  };
  // group: free = costs nothing or little, play = move and touch things, big = the big day out
  var plans = [
    { id: "farm", group: "free", stops: ["farm", "allan"], title: ["Farm animals, then a warm greenhouse", "Des animaux de la ferme, puis une serre bien chaude"] },
    { id: "climb", group: "free", stops: ["climb", "cent"], title: ["Climb a playground castle, then warm up in a greenhouse", "Grimper dans un château de jeu, puis une serre bien chaude"] },
    { id: "skate", group: "free", stops: ["skate", "allan"], title: ["Skate downtown, thaw out with the palm trees", "Patiner au centre-ville, se réchauffer sous les palmiers"] },
    { id: "warmfort", group: "free", stops: ["allan", "fort"], title: ["A warm greenhouse, then a real fort", "Une serre bien chaude, puis un vrai fort"] },
    { id: "uptown", group: "free", stops: ["nycl", "gibson"], title: ["Books, then an old house uptown", "Des livres, puis une vieille maison au nord de la ville"] },
    { id: "nwest", group: "free", stops: ["albion", "cent"], title: ["Library morning, greenhouse afternoon in the west", "La bibliothèque le matin, une serre l'après-midi dans l'ouest"] },
    { id: "press", group: "free", stops: ["allan", "mack"], title: ["Palm trees, then an old print shop", "Des palmiers, puis une vieille imprimerie"] },
    { id: "shoes", group: "free", stops: ["allan", "bata"], title: ["Palm trees, then very strange shoes", "Des palmiers, puis de bien drôles de chaussures"] },
    { id: "scar", group: "free", stops: ["scar"], title: ["A slow library morning in Scarborough", "Une matinée tranquille à la bibliothèque, à Scarborough"] },
    { id: "nylib", group: "free", stops: ["nycl"], title: ["A slow library morning uptown", "Une matinée tranquille à la bibliothèque, au nord de la ville"] },
    { id: "mud", group: "play", stops: ["brick", "farm"], title: ["Dig in the dirt, then see the animals", "Jouer dans la terre, puis voir les animaux"] },
    { id: "wet", group: "play", stops: ["climb", "splash"], title: ["Climb a playground castle, then get soaked", "Grimper dans un château de jeu, puis se faire arroser"] },
    { id: "beach", group: "free", stops: ["beach"], title: ["A beach day without leaving the city", "Une journée à la plage sans quitter la ville"] },
    { id: "island", group: "big", stops: ["island"], title: ["Take the boat to Centre Island", "Prendre le bateau pour Centre Island"] },
    { id: "dinoshoe", group: "big", stops: ["rom", "bata"], title: ["Dinosaurs, then very strange shoes", "Des dinosaures, puis de bien drôles de chaussures"] },
    { id: "castle2", group: "big", stops: ["casa", "spadina"], title: ["A castle, then the grand house next door", "Un château, puis la grande maison d'à côté"] },
    { id: "allan", group: "free", stops: ["allan"], title: ["A slow morning in the greenhouses", "Une matinée tranquille dans les serres"] },
    { id: "cent", group: "free", stops: ["cent"], title: ["A short, warm outing in the west end", "Une courte sortie au chaud dans l'ouest"] },
    { id: "make", group: "play", stops: ["ago", "skate"], title: ["Make some art, then skate it off", "Créer un peu, puis patiner"] },
    { id: "kids", group: "play", stops: ["osc"], title: ["Touch everything at the Science Centre", "Toucher à tout au Centre des sciences"] },
    { id: "art", group: "play", stops: ["ago", "allan"], title: ["Make some art, then see the jungle", "Créer un peu, puis voir la jungle"] },
    { id: "puck", group: "play", stops: ["hhof", "skate"], title: ["Shoot some pucks, then skate for real", "Lancer des rondelles, puis patiner pour vrai"] },
    { id: "cup", group: "play", stops: ["hhof", "allan"], title: ["The Stanley Cup, then palm trees", "La Coupe Stanley, puis des palmiers"] },
    { id: "cupfort", group: "play", stops: ["hhof", "fort"], title: ["Hockey games, then a real fort", "Des jeux de hockey, puis un vrai fort"] },
    { id: "dino", group: "big", stops: ["rom", "allan"], title: ["Dinosaurs, then a walk in the jungle", "Des dinosaures, puis un tour dans la jungle"] },
    { id: "zoo", group: "big", stops: ["zoo"], title: ["A whole day at the zoo", "Une journée complète au zoo"] },
    { id: "castle", group: "big", stops: ["casa"], title: ["A castle with a tunnel and towers", "Un château, un tunnel et des tours"] },
    { id: "aga", group: "big", stops: ["aga"], title: ["A calm museum with room to breathe", "Un musée calme où l'on respire"] },
    { id: "rom", group: "big", stops: ["rom"], title: ["Dinosaurs and the bat cave", "Des dinosaures et la grotte aux chauves-souris"] }
  ];
  // Elementary days off for both the TDSB and the TCDSB (their 2026-27 dates are the same). Classes end June 29, 2027.
  // March Break and summer are seasons below. Neither board has posted 2027-28 dates, so summer stops at Labour Day.
  var P = ["PA day", "Journée pédagogique"];
  var days = [
    { date: "2027-01-15", name: P }, { date: "2027-02-12", name: P }, { date: "2027-02-15", name: ["Family Day", "Jour de la Famille"] },
    { date: "2027-03-26", name: ["Good Friday", "Vendredi saint"] }, { date: "2027-03-29", name: ["Easter Monday", "Lundi de Pâques"] },
    { date: "2027-05-24", name: ["Victoria Day", "Fête de la Reine"] }, { date: "2027-06-04", name: P }, { date: "2027-06-30", name: P }
  ];
  // Public holidays. Places that don't say they open on these are treated as closed.
  var holidays = { "2027-02-15": ["Family Day", "Jour de la Famille"], "2027-03-26": ["Good Friday", "Vendredi saint"], "2027-05-24": ["Victoria Day", "Fête de la Reine"], "2027-07-01": ["Canada Day", "Fête du Canada"], "2027-08-02": ["Civic Holiday", "Congé civique"], "2027-09-06": ["Labour Day", "Fête du Travail"] };
  var march = { from: "2027-03-13", to: "2027-03-21" }, summer = { from: "2027-06-30", to: "2027-09-06" };
  var boards = [["TDSB", "https://www.tdsb.on.ca/keydates"], ["TCDSB", "https://www.tcdsb.org/page/school-year-calendar"]];
  return { CHECKED: CHECKED, places: places, plans: plans, days: days, holidays: holidays, march: march, summer: summer, boards: boards };
})();
