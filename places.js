/* Every place here was checked on the page in "url" (or the City news page in "src") on the date in "checked".
   Rule: if an official page doesn't confirm it, it doesn't go in. Places waiting for confirmation are listed in README.md.
   open(d): d = { date, dow (0 = Sunday), stat (statutory holiday), kind } -> true only when an official page says it's open. */
window.PADAY = (function () {
  "use strict";
  var CHECKED = "2026-12-26";
  var notMon = function (d) { return d.dow !== 1 && !d.stat; };
  var always = function () { return true; };
  var places = {
    rom: { name: "Royal Ontario Museum", lat: 43.6677, lon: -79.3948, addr: "100 Queen's Park", url: "https://rom.on.ca/visit/visitor-information", inside: true, min: 0, open: notMon,
      hours: ["10 a.m. to 5:30 p.m.", "10 h à 17 h 30"], adult: null, kid: null,
      note: ["Ticket price depends on the day, so book on the ROM site. Use the Queen's Park entrance: the Bloor Street one is closed for construction.", "Le prix varie selon le jour : réservez sur le site du ROM. Passez par l'entrée de Queen's Park ; celle de la rue Bloor est fermée pour travaux."] },
    osc: { name: "Ontario Science Centre at Harbourfront", fr: "Centre des sciences de l'Ontario (Harbourfront)", lat: 43.6389, lon: -79.3823, addr: "235 Queens Quay West", url: "https://www.ontariosciencecentre.ca/plan-your-visit/admission-plus-hours", inside: true, min: 0, max: 1, open: notMon,
      hours: ["10 a.m. to 5 p.m.", "10 h à 17 h"], adult: 15, kid: 15, free: 2,
      note: ["KidSpark is a hands-on play space for ages 10 and under. Book a time online.", "KidSpark est un espace de jeu pour les 10 ans et moins. Réservez une heure en ligne."] },
    zoo: { name: "Toronto Zoo", fr: "Zoo de Toronto", lat: 43.8177, lon: -79.1859, addr: "2000 Meadowvale Road", url: "https://www.torontozoo.com/plan", inside: false, min: 0, open: always,
      hours: ["Opens 9:30 a.m.; closes between 4:30 and 6 p.m., depending on the season", "Ouvre à 9 h 30 ; ferme entre 16 h 30 et 18 h selon la saison"], adult: null, kid: null,
      note: ["Price depends on the day; booking early costs less. There are indoor pavilions to warm up in.", "Le prix varie selon le jour ; réserver tôt coûte moins cher. Des pavillons intérieurs permettent de se réchauffer."] },
    farm: { name: "Riverdale Farm", fr: "Ferme Riverdale", lat: 43.6670, lon: -79.3613, addr: "201 Winchester Street", url: "https://www.toronto.ca/explore-enjoy/parks-recreation/places-spaces/beaches-gardens-attractions/zoos-farms/riverdalefarm/", inside: false, min: 0, open: always,
      hours: ["9 a.m. to 5 p.m.", "9 h à 17 h"], adult: 0, kid: 0,
      note: ["A real working farm in the city. In winter some lower trails and stairs are closed. Washrooms are in the Simpson House.", "Une vraie ferme en pleine ville. L'hiver, certains sentiers et escaliers du bas sont fermés. Toilettes dans la maison Simpson."] },
    allan: { name: "Allan Gardens Conservatory", fr: "Serres Allan Gardens", lat: 43.6617, lon: -79.3747, addr: "19 Horticultural Avenue", url: "https://www.toronto.ca/explore-enjoy/parks-recreation/places-spaces/allan-gardens-conservatory", inside: true, min: 0, open: always,
      hours: ["10 a.m. to 5 p.m., last entry 4:45", "10 h à 17 h, dernière entrée à 16 h 45"], adult: 0, kid: 0,
      note: ["Five warm greenhouses with palms and tropical plants. Indoor, accessible washrooms.", "Cinq serres chaudes, des palmiers et des plantes tropicales. Toilettes intérieures accessibles."] },
    cent: { name: "Centennial Park Conservatory", fr: "Serre du parc Centennial", lat: 43.6526, lon: -79.5858, addr: "151 Elmcrest Road", url: "https://www.toronto.ca/conservatories", inside: true, min: 0, open: always,
      hours: ["10 a.m. to 5 p.m.", "10 h à 17 h"], adult: 0, kid: 0,
      note: ["A small, warm greenhouse in the west end.", "Une petite serre chaude dans l'ouest de la ville."] },
    high: { name: "High Park Animal Display", fr: "Enclos d'animaux de High Park", lat: 43.6436, lon: -79.4625, addr: "High Park", map: "High Park Zoo, Toronto", url: "https://www.toronto.ca/news/join-in-the-fun-free-activities-for-all-ages-across-toronto-this-family-day/", inside: false, min: 0, open: always,
      hours: ["Every day from 9 a.m.; to 5 p.m. in winter, later in spring", "Tous les jours dès 9 h ; jusqu'à 17 h l'hiver, plus tard au printemps"], adult: 0, kid: 0,
      note: ["Bison, llamas and highland cattle, seen from the path. The park is closed to cars on weekends and public holidays.", "Bisons, lamas et bovins des Highlands, visibles du sentier. Le parc est fermé aux voitures les fins de semaine et jours fériés."] },
    hhof: { name: "Hockey Hall of Fame", fr: "Temple de la renommée du hockey", lat: 43.6471, lon: -79.3772, addr: "30 Yonge Street, Brookfield Place", url: "https://www.hhof.com/visit/ticketsandhours.html", inside: true, min: 1, open: always,
      hours: ["10 a.m. to 5 p.m.", "10 h à 17 h"], adult: 33.84, kid: 22.54, free: 3,
      note: ["See the Stanley Cup and play the shooting games. Most families stay about 2 hours.", "Voyez la Coupe Stanley et essayez les jeux de tir. Prévoyez environ 2 heures."] },
    ago: { name: "Art Gallery of Ontario", fr: "Musée des beaux-arts de l'Ontario", lat: 43.6536, lon: -79.3925, addr: "317 Dundas Street West", url: "https://ago.ca/visit", inside: true, min: 0, open: notMon,
      hours: function (d) { return d.dow === 3 || d.dow === 5 ? ["10:30 a.m. to 9 p.m.", "10 h 30 à 21 h"] : ["10:30 a.m. to 5 p.m.", "10 h 30 à 17 h"]; }, adult: 30, kid: 0,
      note: ["Free for Ontarians under 25. Ask for the Hands-On Centre, where kids make things.", "Gratuit pour les Ontariens de moins de 25 ans. Demandez le Hands-On Centre, où les enfants bricolent."] },
    casa: { name: "Casa Loma", lat: 43.6780, lon: -79.4094, addr: "1 Austin Terrace", url: "https://casaloma.ca/plan-your-visit-2/", inside: true, min: 1, open: always,
      hours: ["9:30 a.m. to 5 p.m., last entry 4:30", "9 h 30 à 17 h, dernière entrée à 16 h 30"], adult: 45, kid: 30, free: 3,
      note: ["A castle with a tunnel and towers. Lots of stairs. Tickets are for a set date and time.", "Un château avec un tunnel et des tours. Beaucoup d'escaliers. Billets à date et heure fixes."] },
    aga: { name: "Aga Khan Museum", fr: "Musée Aga Khan", lat: 43.7253, lon: -79.3322, addr: "77 Wynford Drive", url: "https://www.agakhanmuseum.org/visit/tickets-hours", inside: true, min: 1, open: function (d) { return d.stat || d.dow !== 1; },
      hours: ["10 a.m. to 5:30 p.m.", "10 h à 17 h 30"], adult: 20, kid: 10, free: 5,
      note: ["A calm, bright museum. Ask about free youth tickets.", "Un musée calme et lumineux. Informez-vous des billets gratuits pour les jeunes."] },
    fort: { name: "Fort York", lat: 43.6373, lon: -79.4060, addr: "250 Fort York Boulevard", url: "https://www.toronto.ca/fortyork", inside: false, min: 1, open: function (d) { return !d.stat && (d.dow >= 3 || d.dow === 0); },
      hours: ["11 a.m. to 4 p.m.", "11 h à 16 h"], adult: 0, kid: 0,
      note: ["Real 1812 buildings to walk through. You go outside between them.", "De vrais bâtiments de 1812 à visiter. On passe dehors entre chacun."] },
    skate: { name: "Nathan Phillips Square rink", fr: "Patinoire Nathan Phillips Square", lat: 43.6525, lon: -79.3836, addr: "100 Queen Street West", url: "https://www.toronto.ca/skate", inside: false, min: 0, open: function (d) { return d.date < "2027-03-01"; },
      hours: ["Hours change; check the rink status that morning", "Heures variables ; vérifiez l'état de la patinoire le matin même"], adult: 0, kid: 0,
      note: ["Skating is free; skates can be rented there in winter. Bring helmets. Closes in bad weather.", "Le patinage est gratuit ; location de patins sur place l'hiver. Apportez des casques. Fermée par mauvais temps."] }
  };
  // group: free = costs nothing or little, play = move and touch things, big = the big day out
  var plans = [
    { id: "farm", group: "free", stops: ["farm", "allan"], title: ["Farm animals, then a warm greenhouse", "Des animaux de la ferme, puis une serre bien chaude"] },
    { id: "west", group: "free", stops: ["high", "cent"], title: ["Bison and a greenhouse in the west end", "Des bisons et une serre dans l'ouest"] },
    { id: "skate", group: "free", stops: ["skate", "allan"], title: ["Skate downtown, thaw out with the palm trees", "Patiner au centre-ville, se réchauffer sous les palmiers"] },
    { id: "fort", group: "free", stops: ["high", "fort"], title: ["Animals in the park, then a real fort", "Des animaux au parc, puis un vrai fort"] },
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
  // Elementary days off for both the TDSB and the TCDSB (their 2026-27 dates are the same).
  var P = ["PA day", "Journée pédagogique"], M = ["March Break", "Relâche de mars"];
  var days = [
    { date: "2027-01-15", name: P }, { date: "2027-02-12", name: P }, { date: "2027-02-15", name: ["Family Day", "Jour de la Famille"], stat: true },
    { date: "2027-03-15", name: M }, { date: "2027-03-16", name: M }, { date: "2027-03-17", name: M }, { date: "2027-03-18", name: M }, { date: "2027-03-19", name: M },
    { date: "2027-03-26", name: ["Good Friday", "Vendredi saint"], stat: true }, { date: "2027-03-29", name: ["Easter Monday", "Lundi de Pâques"] },
    { date: "2027-05-24", name: ["Victoria Day", "Fête de la Reine"], stat: true }, { date: "2027-06-04", name: P }, { date: "2027-06-30", name: P }
  ];
  var boards = [["TDSB", "https://www.tdsb.on.ca/keydates"], ["TCDSB", "https://www.tcdsb.org/page/school-year-calendar"]];
  return { CHECKED: CHECKED, places: places, plans: plans, days: days, boards: boards };
})();
