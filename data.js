// Einstellungen und Wohnungsdaten. Diese Datei pflegt Claude.

// Web-App-Adresse des Google-Skripts (endet auf /exec). Leer = Testmodus, alles bleibt im eigenen Browser.
window.API_URL = 'https://script.google.com/macros/s/AKfycbyONEHnYytimwgyC7BRdT9D5Z10dCZoG_CcBDXOX_29Kywe5z_TQasWNwkL1XUmwbI/exec';

// Wer mitreist. Beim ersten Öffnen wählt jeder seinen Namen.
window.NAMES = ['Puccini', 'Christopher', 'Bartosch'];

// Gäste dürfen alles ansehen und chatten, aber nicht abstimmen, keine Kosten ändern und nichts vorschlagen.
window.GUESTS = ['Gast'];

(() => {
  const BK = s => 'https://www.booking.com/hotel/gr/' + s + '.de.html?checkin=2027-05-03&checkout=2027-05-10&group_adults=3&no_rooms=1&group_children=0';
  const AB = id => 'https://www.airbnb.de/rooms/' + id + '?adults=3&check_in=2027-05-03&check_out=2027-05-10';
  // Bewertung je Kriterium: 2 = erfüllt, 1 = teilweise/unklar, 0 = nicht erfüllt
  window.FAVS = [
    {id: 'egnatia', name: 'Penthouse an der Egnatia', src: 'Airbnb', area: 'Egnatia-Straße, 8. Etage mit Aufzug', url: AB('1627855548042760305'), score: '89 % mit 5 Sternen (19)', km: 0.33, walk: '4–5 Min.', total: 1110,
      imgs: [['egn-b', 'Riesige Dachterrasse mit Esstisch, Sonnensegel und Außendusche'], ['egn-a', 'Wohnzimmer mit Zugang zur Terrasse']],
      dist: [2, 'ca. 330 m, kurz über die Egnatia'], terr: [2, 'riesige private Dachterrasse mit Liegen, Esstisch und Außendusche'], view: [2, 'freier Blick über die Stadt bis zur Altstadt'], rooms: [2, 'jeder ein eigenes Zimmer: 3 Schlafzimmer mit Queensize-Bett, dazu 2 Schlafsofas; nur 1 Bad'],
      verdict: 'Erfüllt alles: 3 Zimmer, riesige Terrasse, 5 Minuten bis Ladadika, und mit 370 € pro Person günstig. Die Egnatia ist eine laute Hauptstraße, und es gibt nur ein Bad.', top: true},
    {id: 'koromila', name: 'Houseloft Koromila Sea View', area: 'Proxenou Koromila 32, Zentrum', url: BK('koromila-sea-view-apartment'), score: '8,7 (152)', km: 0.9, walk: '12–15 Min.', total: 1996,
      imgs: [['koro-2', 'Langer Balkon mit Tisch für vier'], ['koro-1', 'Zweiter Balkon mit Hängesessel und Pflanzen']],
      dist: [1, 'ca. 900 m, gut zu Fuß'], terr: [2, 'zwei Balkone, einer lang mit Tisch für vier, von Gästen gelobt'], view: [1, 'Meer nur seitlich am Straßenende, sonst Stadt'], rooms: [2, 'jeder ein eigenes Zimmer: 3 Schlafzimmer mit Doppelbett, 105 m², 1 Bad'],
      verdict: 'Jeder hat ein eigenes Zimmer, dazu ein ordentlicher Balkon. Dafür teurer und 15 Minuten von Ladadika entfernt.', top: true},
    {id: 'central', name: 'Central Suites Agias Sofias 43', area: 'Agias Sofias 43, Zentrum', url: BK('central-suites-thessaloniki-agias-sofias-43'), score: '10 (8)', km: 0.8, walk: '10–12 Min.', total: 1162,
      imgs: [['cent-1', 'Lange Terrasse mit Kunstrasen und Loungemöbeln'], ['cent-2', 'Die Terrasse am Abend'], ['cent-3', 'Blick über die Stadt']],
      dist: [1, 'ca. 800 m'], terr: [2, 'lange Terrasse mit Loungemöbeln und Hängesessel, laut Gast „noch besser als die Wohnung“'], view: [1, 'Blick über Straße und Stadt, kein Meer'], rooms: [1, '2 Schlafzimmer mit Doppelbett, der Dritte schläft auf dem Schlafsofa; 67 m², 2 Bäder'],
      verdict: 'Günstig, mit großer Terrasse und 2 Bädern. Einer schläft im Wohnzimmer, und es gibt erst 8 Bewertungen.', top: true},
    {id: 'heart', name: 'Heart of Thessaloniki 3BR', area: 'Zentrum, Nähe Egnatia', url: BK('heart-of-thessaloniki-3br-3kingbeds-balcony'), score: '9,2 (22)', km: 1.1, walk: '14–16 Min.', total: 882,
      imgs: [['heart-2', 'Langer Balkon zur baumbestandenen Straße'], ['heart-1', 'Balkon mit Bistrotisch']],
      dist: [1, 'ca. 1,1 km'], terr: [1, 'langer, eher schmaler Balkon mit Bistrotisch für zwei'], view: [1, 'Straße mit Bäumen, Stadt'], rooms: [2, 'jeder ein eigenes Zimmer: 3 Schlafzimmer mit Doppelbett + Schlafsofa, 90 m², 1 Bad'],
      verdict: 'Die günstigste Wohnung mit 3 Zimmern (294 € pro Person). Der Balkon reicht für einen Kaffee, nicht für einen Abend zu dritt.'},
    {id: 'nero', name: 'Nero Luxury Flat by Zennova', area: 'Fasianou 2, mitten in Ladadika', url: BK('nero-luxury-flat-by-zennova'), score: '9,8 (28)', km: 0.15, walk: '2 Min.', total: 2055,
      imgs: [['nero-2', 'Große Terrasse mit Esstisch und Meerblick'], ['nero-1', 'Umlaufende Terrasse zum Hafen'], ['nero-3', 'Meerblick']],
      dist: [2, 'ca. 150 m, mitten in Ladadika'], terr: [2, 'große umlaufende Terrasse mit Esstisch, die beste von allen'], view: [2, 'freier Meerblick über den Hafen'], rooms: [1, 'eigene Betten, aber zwei teilen sich ein Zimmer (2 Einzelbetten); kein Schlafsofa, 99 m², 1 Bad'],
      verdict: 'Beste Lage, Terrasse und Aussicht. Aber am teuersten, und zwei von euch teilen sich ein Zimmer.'},
    {id: 'pent2br', name: 'Luxury Penthouse 2BR', area: 'Nähe Hagia Sophia, Zentrum', url: BK('luxury-penthouse-2-rooms'), score: '8,6 (9)', km: 1.0, walk: '13–15 Min.', total: 1648,
      imgs: [['pent-1', 'Große Dachterrasse mit Esstisch'], ['pent-2', 'Dachterrasse mit Glasgeländer'], ['pent-3', 'Blick Richtung Berge']],
      dist: [1, 'ca. 1 km'], terr: [2, 'sehr große Dachterrasse mit Esstisch und Sitzbank'], view: [1, 'über die Dächer, Richtung Berge'], rooms: [1, 'Doppelbett + Einzelbett, der Dritte schläft auf dem Schlafsofa; 72 m², 2 Bäder'],
      verdict: 'Die Terrasse ist laut Fotos eine der größten. Einer schläft im Wohnzimmer, und es gibt kaum Bewertungen.'},
    {id: 'aiora', name: 'Aiora – Ag. Sofias', src: 'Airbnb', area: 'Agias Sofias, 6. Etage mit Aufzug', url: AB('1480250830505627070'), score: '4,74 (39)', km: 0.9, walk: '12 Min.', total: 975,
      imgs: [['aio-a', 'Große Terrasse mit Esstisch und Lounge'], ['aio-d', 'Lounge-Ecke auf der Terrasse']],
      dist: [1, 'ca. 900 m'], terr: [2, 'große private Terrasse mit Esstisch und Lounge-Sofa'], view: [1, 'Blick über die Stadt'], rooms: [0, 'nur 2 Betten (Queensize + Doppelbett) und ein normales Sofa, kein Schlafsofa'],
      verdict: 'Tolle Terrasse, aber für 3 Männer zu wenig Betten: Einer müsste auf dem Sofa schlafen.'},
    {id: 'maison54', name: 'Maison 54', src: 'Airbnb', area: 'Zentrum, Nähe Aristoteles-Platz', url: AB('1705144554711024588'), score: 'neu (3)', km: 1.1, walk: '14–16 Min.', total: 1023,
      imgs: [['mai-c', 'Balkon mit Markise und Tisch für sechs']],
      dist: [1, 'ca. 1,1 km'], terr: [2, 'Balkon mit Markise und Esstisch für sechs'], view: [1, 'Straße und Stadt'], rooms: [1, 'eigene Betten, aber zwei teilen sich ein Zimmer (2 Einzelbetten); 2 Bäder'],
      verdict: 'Guter Balkon und 2 Bäder, aber zwei von euch teilen sich ein Zimmer, und es gibt kaum Bewertungen.'},
    {id: 'eva', name: "Eva's Luxurious Penthouse", area: 'Mitropoleos 6, Rand von Ladadika', url: BK('evas-luxurious-penthouse-in-ladadika'), score: '9,6 (39)', km: 0.15, walk: '2 Min.', total: 1125,
      imgs: [['eva-1', 'Schmaler Balkon mit zwei Barhockern'], ['eva-3', 'Blick über die Stadt bis zu den Bergen']],
      dist: [2, 'ca. 150 m, praktisch in Ladadika'], terr: [0, 'laut Fotos nur ein schmaler Balkon mit zwei Barhockern'], view: [2, 'Stadt, Berge, seitlich Meer'], rooms: [1, '2 Schlafzimmer mit Doppelbett, der Dritte schläft auf dem Schlafsofa; 70 m², 1 Bad'],
      verdict: 'Top-Lage und am günstigsten, aber der Balkon ist für drei zu klein.'},
    {id: 'vassos', name: 'Uncle Vassos Residenz', src: 'Airbnb', area: 'Nähe Hagia Sophia', url: AB('43090499'), score: '4,94 (154)', km: 1.0, walk: '13–15 Min.', total: 1053,
      imgs: [['vas-e', 'Die Hagia Sophia in der Nachbarschaft']],
      dist: [1, 'ca. 1 km'], terr: [0, 'nur ein gemeinsam genutzter Innenhof oder Balkon, nichts Eigenes'], view: [1, 'Richtung Hagia Sophia, laut Inserat'], rooms: [1, 'eigene Betten, aber zwei teilen sich ein Zimmer (2 Einzelbetten); 1 Bad'],
      verdict: 'Hervorragend bewertet, aber ohne eigenen Balkon. Passt nicht zu euren Ansprüchen.'},
    {id: 'airwt', name: 'AiR White Tower Apartment', area: 'Mitropoleos 127, 5. Stock mit Aufzug', url: BK('air-white-tower-apartment'), score: '8,8 (41)', km: 1.4, walk: '18–20 Min.', total: 1432,
      imgs: [['air-1', 'Kleiner Balkon mit Bistrotisch']],
      dist: [0, 'ca. 1,4 km, am weitesten weg'], terr: [0, 'laut Foto kleiner Balkon mit Bistrotisch für zwei'], view: [1, 'Stadt und Innenhof'], rooms: [2, 'jeder ein eigenes Zimmer: 3 Schlafzimmer, 110 m², 2 Bäder'],
      verdict: 'Jeder hat ein eigenes Zimmer, aber der Balkon ist klein und Ladadika weit weg. Eine Bewertung kritisiert die Betten.'}
  ];
})();
