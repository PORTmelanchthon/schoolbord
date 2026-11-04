export interface Stroom {naam:string; warm:boolean; punten:[number,number][]; richting:string; invloed:string;}
export const STROMEN:Stroom[] = [
 {naam:'Golfstroom',warm:true,punten:[[-85,23],[-80,26],[-75,35],[-60,40],[-45,45]],richting:'Noordoostwaarts',invloed:'Voert warm water vanaf de Golf van Mexico naar de Noord-Atlantische Oceaan.'},
 {naam:'Noord-Atlantische stroom',warm:true,punten:[[-45,45],[-30,50],[-15,54],[-5,58],[8,64],[20,72]],richting:'Noordoostwaarts',invloed:'Maakt West-Europa milder dan Labrador op dezelfde breedtegraad.'},
 {naam:'Noord-Equatoriale stroom',warm:true,punten:[[-25,14],[-50,14],[-75,15]],richting:'Westwaarts',invloed:'Verplaatst tropisch water richting de Caraïben.'},
 {naam:'Zuid-Equatoriale stroom',warm:true,punten:[[0,-5],[-20,-6],[-35,-8]],richting:'Westwaarts',invloed:'Verplaatst warm water naar Brazilië.'},
 {naam:'Braziliëstroom',warm:true,punten:[[-35,-8],[-40,-20],[-47,-30],[-52,-38]],richting:'Zuidwaarts',invloed:'Verwarmt de oostkust van Zuid-Amerika.'},
 {naam:'Kuroshio',warm:true,punten:[[125,20],[130,28],[140,35],[150,38]],richting:'Noordoostwaarts',invloed:'Warm water langs Japan.'},
 {naam:'Noord-Pacifische stroom',warm:true,punten:[[160,40],[180,44],[-170,45],[-140,48]],richting:'Oostwaarts',invloed:'Voert warmte over de noordelijke Grote Oceaan.'},
 {naam:'Oost-Australische stroom',warm:true,punten:[[153,-20],[153,-30],[155,-37]],richting:'Zuidwaarts',invloed:'Verwarmt de Australische oostkust.'},
 {naam:'Agulhasstroom',warm:true,punten:[[40,-25],[33,-32],[25,-36],[20,-40]],richting:'Zuidwestwaarts',invloed:'Warm water langs zuidelijk Afrika.'},
 {naam:'Humboldtstroom',warm:false,punten:[[-75,-45],[-73,-35],[-72,-25],[-77,-15],[-82,-5],[-90,-2]],richting:'Noordwaarts',invloed:'Koud opwellend water; draagt bij aan de droogte van de Atacama.'},
 {naam:'Benguelastroom',warm:false,punten:[[17,-35],[12,-25],[8,-14],[0,-5]],richting:'Noordwaarts',invloed:'Koud opwellend water; draagt bij aan de droogte van de Namib.'},
 {naam:'Canarische stroom',warm:false,punten:[[-12,43],[-17,30],[-20,20],[-25,12]],richting:'Zuidwestwaarts',invloed:'Koelt de kust van Noordwest-Afrika.'},
 {naam:'Labradorstroom',warm:false,punten:[[-65,66],[-60,56],[-52,47],[-60,41]],richting:'Zuidwaarts',invloed:'IJsbergen en mist bij Newfoundland.'},
 {naam:'Westwinddrift',warm:false,punten:Array.from({length:37},(_,i)=>[-180+i*10,-55] as [number,number]),richting:'Oostwaarts rond Antarctica',invloed:'Houdt Antarctica thermisch geïsoleerd.'},
 {naam:'Californiastroom',warm:false,punten:[[-130,48],[-125,38],[-118,30],[-112,20]],richting:'Zuidwaarts',invloed:'Koelt de westkust van Noord-Amerika.'},
 {naam:'Oyashio',warm:false,punten:[[160,55],[150,48],[143,40]],richting:'Zuidwestwaarts',invloed:'Voert koud water naar Japan; voedselrijke visgronden.'}
];
