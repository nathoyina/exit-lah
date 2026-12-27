const stations=[
 {name:"Bayfront",lta:"CCL/CC34-DT16",codes:["DT16","CC34"],color:"#1260ae",info:"https://landtransportguru.net/bayfront-station/",source:"https://www.marinabaysands.com/company-information/directions-to-marina-bay-sands.html",ref:"Marina Bay Sands",link:"https://www.gardensbythebay.com.sg/en/plan-your-visit/getting-here.html",
 note:"Exit E has a reported temporary closure. Use D for Sands Expo. Exit A has no lift. Some older signs and guides use CE1 for CC34.",
 centre:"B",exits:{A:"Bayfront Avenue",B:"Gardens by the Bay",C:"The Shoppes",D:"Sands Expo"},
 places:[
 ["Gardens by the Bay","B","Follow the underground linkway, then cross Dragonfly Bridge or Meadow Bridge into the gardens.","supertree grove flower dome cloud forest garden bay south"],
 ["The Shoppes","C","Follow the indoor signs for The Shoppes at Marina Bay Sands. Exit D also connects to the mall.","mbs shopping mall"],
 ["Marina Bay Sands Hotel","C","Follow the hotel signs inside Marina Bay Sands. Exit D is another option.","mbs"],
 ["ArtScience Museum","D","Continue through The Shoppes towards the waterfront and look for the lotus-shaped museum. Exit C also works.","art science lotus"],
 ["Sands Expo & Convention Centre","D","Follow the Sands Expo signs. Exit E has a reported temporary closure.","mbs exhibition exit e"],
 ["Bayfront Avenue","A","Take the stairs to street level at Bayfront Avenue. This exit has no lift.","bayfront link"],
 ["SkyPark Observation Deck","C","Follow signs towards the Marina Bay Sands Hotel and SkyPark. Exit D also works.","mbs sky park"],
 ["Sands Theatre","C","Continue inside The Shoppes and follow the theatre signs. Exit D also connects.","theater musical"],
 ["Event Plaza","D","Walk through the mall towards the waterfront and Event Plaza.","spectra fountain promenade"]
 ]},
 {name:"Bugis",lta:"EWL/EW12-DT14",codes:["EW12","DT14"],color:"#008460",info:"https://landtransportguru.net/bugis-station/",
 note:"A, B and C serve the East West Line side. For D to G look for the Downtown Line side. Exits A and C have no lift.",
 centre:"C",exits:{A:"Bugis Street",B:"Raffles Hospital",C:"Bugis Junction",D:"Tan Quee Lan St",E:"DUO Galleria",F:"DUO Tower",G:"Guoco Midtown"},
 places:[
 ["Bugis Junction","C","Take the escalator to the mall link at B1. The link normally opens 6 am to midnight.","mall shopping"],
 ["Bugis Street","A","Come out on Victoria Street and follow signs to Bugis Street. Exit A has no lift.","market"],
 ["Raffles Hospital","B","Use the Victoria Street exit and look for the hospital signs."],
 ["Sultan Mosque","B","Continue towards Kampong Gelam and follow signs to Masjid Sultan.","haji lane kampong glam arab street masjid"],
 ["National Library","C","Continue towards Victoria Street and the library building. Exit C has no lift.","nlb"],
 ["Tan Quee Lan Street","D","Continue to street level at Tan Quee Lan Street.","beach road"],
 ["DUO Galleria","E","Use the underground link to DUO at B1.","andaz"],
 ["DUO Tower","F","Use the underground link to DUO at B2."],
 ["Guoco Midtown","G","Follow the basement link towards Guoco Midtown.","midtown ii"],
 ["Bugis+","C","Follow the signs to Bugis Junction and the connection to Bugis+.","bugis plus"]
 ]},
 {name:"Chinatown",lta:"NEL/NE4-DT19",codes:["NE4","DT19"],color:"#803b98",info:"https://landtransportguru.net/chinatown-station/",
 note:"Look for the North East Line concourse for Pagoda Street and the Downtown Line concourse for the Chinatown Point link. C and F have street lifts.",
 centre:"A",exits:{A:"Pagoda Street",C:"People’s Park Complex",D:"People’s Park Centre",E:"Chinatown Point",F:"Hong Lim Complex",G:"Chinatown Point B1",H:"ICON Link"},
 places:[
 ["Pagoda Street","A","Continue up to the pedestrian street at the heart of Chinatown.","heritage centre chinatown visitor centre"],
 ["Chinatown Complex","A","Continue from Pagoda Street towards Smith Street. Exit F is a street lift option.","hawker market food centre"],
 ["Buddha Tooth Relic Temple","A","Follow signs towards South Bridge Road and the temple. Exit F is a street lift option.","museum"],
 ["Sri Mariamman Temple","A","Follow Pagoda Street to South Bridge Road. Exit F is a street lift option."],
 ["People’s Park Complex","C","Take the lift or escalator towards People’s Park Complex.","peoples park complex"],
 ["People’s Park Centre","D","Follow the street signs for People’s Park Centre.","peoples park centre state courts"],
 ["Chinatown Point","G","Take the B1 mall link, normally open 10 am to 10 pm. Use Exit E for street access.","shopping mall"],
 ["Chinatown Point (street)","E","Continue to street level and look for Chinatown Point."],
 ["Hong Lim Complex","F","Follow signs towards Hong Lim Complex. A street lift is available.","hawker food centre hong lim park"],
 ["ICON Link","H","Continue through the underground connection to ICON Link at Club Street.","clubstreet"]
 ]}
];
let station=stations[2],dest=station.places[0],exitPos={},people=[],props=[],art={},route=[],walk=false,arrived=false;
