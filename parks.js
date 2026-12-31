// The 65 U.S. national parks and the Illinois state parks, with the towns people stay in and the airports they fly to.
// Checked December 31, 2026 against nps.gov. Newest: Chiricahua (October 2026) and Ocmulgee Mounds (December 2026).
// Illinois: the state parks in the Department of Natural Resources' 2024 land report that have a page on dnr.illinois.gov, under the names used there.
// One park per line: name | other names people type | states or territory | towns, nearest or most used first | airports | note.
// "+" in place of a name means "<first name> National Park" (or "State Park" in the Illinois list). Towns and airports are suggestions only; nothing is added until tapped.
(function(root){
const ST={AK:'Alaska',AR:'Arkansas',AS:'American Samoa',AZ:'Arizona',CA:'California',CO:'Colorado',FL:'Florida',GA:'Georgia',HI:'Hawaii',ID:'Idaho',IL:'Illinois',IN:'Indiana',KY:'Kentucky',ME:'Maine',MI:'Michigan',MN:'Minnesota',MO:'Missouri',MT:'Montana',NC:'North Carolina',ND:'North Dakota',NM:'New Mexico',NV:'Nevada',OH:'Ohio',OR:'Oregon',SC:'South Carolina',SD:'South Dakota',TN:'Tennessee',TX:'Texas',UT:'Utah',VA:'Virginia',VI:'U.S. Virgin Islands',WA:'Washington',WV:'West Virginia',WY:'Wyoming'};
const LIST=`
+|Acadia|ME|Bar Harbor, Southwest Harbor, Ellsworth|BHB BGR
National Park of American Samoa|American Samoa|AS|Pago Pago|PPG
+|Arches|UT|Moab|CNY GJT SLC
+|Badlands|SD|Interior, Wall, Rapid City|RAP
+|Big Bend|TX|Terlingua, Marathon, Alpine|MAF ELP
+|Biscayne|FL|Homestead, Florida City|MIA FLL
+|Black Canyon of the Gunnison;Black Canyon|CO|Montrose, Gunnison|MTJ GUC GJT
+|Bryce Canyon;Bryce|UT|Bryce Canyon City, Tropic, Panguitch|CDC SGU LAS
+|Canyonlands|UT|Moab, Monticello|CNY GJT SLC
+|Capitol Reef|UT|Torrey, Hanksville|CNY GJT SLC
+|Carlsbad Caverns|NM|Whites City, Carlsbad|CNM ELP
+|Channel Islands|CA|Ventura, Oxnard|SBA BUR LAX|Most visitors take a boat from Ventura or Oxnard.
+|Chiricahua|AZ|Willcox, Douglas|TUS PHX
+|Congaree|SC|Hopkins, Columbia|CAE CLT
+|Crater Lake|OR|Prospect, Chiloquin, Klamath Falls|MFR RDM EUG
+|Cuyahoga Valley|OH|Peninsula, Akron, Cleveland|CAK CLE
+|Death Valley|CA NV|Beatty NV, Pahrump NV, Lone Pine CA|LAS
+|Denali;Mount McKinley|AK|Healy, Talkeetna|FAI ANC
+|Dry Tortugas|FL|Key West|EYW MIA|Reached only by boat or seaplane, usually from Key West.
+|Everglades|FL|Homestead, Florida City, Everglades City|MIA FLL RSW
+|Gates of the Arctic|AK|Bettles, Coldfoot, Fairbanks|BTT FAI|No roads lead into the park. Most visitors fly in by small plane.
+|Gateway Arch;St. Louis Arch|MO|St. Louis|STL
+|Glacier|MT|West Glacier, Whitefish, Kalispell, St. Mary, East Glacier Park|FCA GTF MSO
+|Glacier Bay|AK|Gustavus|GST JNU|No road from the rest of Alaska. Arrive by plane, ferry or cruise ship.
+|Grand Canyon|AZ|Tusayan, Williams, Flagstaff, Kanab UT|GCN FLG PHX LAS
+|Grand Teton;Tetons|WY|Jackson, Teton Village|JAC IDA
+|Great Basin|NV|Baker, Ely|CDC SLC LAS
+|Great Sand Dunes|CO|Alamosa|ALS COS DEN
+|Great Smoky Mountains;Smoky Mountains;Smokies|TN NC|Gatlinburg TN, Pigeon Forge TN, Townsend TN, Cherokee NC, Bryson City NC|TYS AVL
+|Guadalupe Mountains|TX|Whites City NM, Carlsbad NM, Van Horn TX|CNM ELP
+|Haleakala|HI|Kula, Kahului, Hana|OGG
+|Hawaii Volcanoes|HI|Volcano, Hilo|ITO KOA
+|Hot Springs|AR|Hot Springs|HOT LIT
+|Indiana Dunes|IN|Porter, Chesterton, Michigan City|SBN MDW ORD
+|Isle Royale|MI|Copper Harbor MI, Houghton MI, Grand Portage MN|CMX DLH|An island in Lake Superior, reached only by boat or seaplane. Closed in winter.
+|Joshua Tree|CA|Joshua Tree, Twentynine Palms, Yucca Valley|PSP ONT LAX
+|Katmai|AK|King Salmon|AKN ANC|No roads lead to the park. Arrive by small plane or boat.
+|Kenai Fjords|AK|Seward|ANC
+|Kings Canyon|CA|Three Rivers, Fresno, Visalia|FAT
+|Kobuk Valley|AK|Kotzebue|OTZ ANC|No roads lead to the park. Arrive by small plane.
+|Lake Clark|AK|Port Alsworth|ANC|No roads lead to the park. Arrive by small plane or boat.
+|Lassen Volcanic;Mount Lassen|CA|Mineral, Chester, Redding|RDD SMF RNO
+|Mammoth Cave|KY|Cave City, Park City, Bowling Green|SDF BNA
+|Mesa Verde|CO|Mancos, Cortez, Durango|CEZ DRO
+|Mount Rainier;Rainier|WA|Ashford, Packwood, Enumclaw|SEA
+|New River Gorge|WV|Fayetteville, Beckley, Hinton|BKW LWB CRW
+|North Cascades|WA|Marblemount, Concrete, Winthrop|BLI SEA
+|Ocmulgee Mounds|GA|Macon|MCN ATL
+|Olympic|WA|Port Angeles, Forks, Sequim|SEA
+|Petrified Forest|AZ|Holbrook, Winslow|SOW FLG PHX
+|Pinnacles|CA|Soledad, Hollister, King City|MRY SJC
+|Redwood;Redwoods|CA|Crescent City, Klamath, Orick|CEC ACV
+|Rocky Mountain|CO|Estes Park, Grand Lake|DEN
+|Saguaro|AZ|Tucson|TUS PHX
+|Sequoia|CA|Three Rivers, Visalia|FAT
+|Shenandoah|VA|Luray, Front Royal, Waynesboro|SHD CHO IAD
+|Theodore Roosevelt|ND|Medora, Watford City|DIK XWA BIS
+|Virgin Islands|VI|Cruz Bay|STT|On the island of St. John, which has no airport. Fly to St. Thomas, then take a ferry.
+|Voyageurs|MN|International Falls, Kabetogama, Crane Lake|INL DLH
+|White Sands|NM|Alamogordo, Las Cruces|ELP
+|Wind Cave|SD|Hot Springs, Custer|RAP
+|Wrangell-St. Elias|AK|Copper Center, Glennallen, McCarthy|ANC
+|Yellowstone|WY MT ID|West Yellowstone MT, Gardiner MT, Cody WY, Jackson WY|WYS BZN COD JAC
+|Yosemite|CA|El Portal, Mariposa, Groveland, Oakhurst, Lee Vining|FAT MCE SFO
+|Zion|UT|Springdale, Kanab, Hurricane, St. George|SGU LAS`;
const ILLINOIS=`
+|Adeline Jay Geo-Karis Illinois Beach;Illinois Beach|IL|Zion, Waukegan|ORD MKE
+|Apple River Canyon|IL|Apple River, Galena|DBQ RFD
+|Argyle Lake|IL|Colchester, Macomb|PIA MLI
+|Beall Woods|IL|Mount Carmel|EVV
+|Beaver Dam|IL|Plainview, Carlinville|STL SPI
+|Buffalo Rock|IL|Ottawa|BMI PIA MDW
+|Castle Rock|IL|Oregon, Dixon|RFD ORD
+|Cave-in-Rock|IL|Cave-in-Rock, Harrisburg|PAH EVV
+|Chain O' Lakes;Chain O'Lakes|IL|Spring Grove, Fox Lake|ORD MKE
+|Channahon|IL|Channahon, Joliet|MDW ORD
+|Delabar|IL|Oquawka, Monmouth|MLI PIA
+|Dixon Springs|IL|Golconda, Vienna|PAH
+|Eagle Creek|IL|Findlay, Shelbyville|CMI SPI
+|Edward R. Madigan|IL|Lincoln|SPI BMI PIA
+|Ferne Clyffe|IL|Goreville, Marion|MWA PAH
+|Fort Defiance|IL|Cairo|PAH CGI
+|Fort Massac|IL|Metropolis|PAH
+|Fox Ridge|IL|Charleston|CMI
+|Frank Holten|IL|East St. Louis, Fairview Heights|STL BLV
+|Gebhard Woods|IL|Morris|MDW ORD
+|Giant City|IL|Makanda, Carbondale|MWA PAH
Hennepin Canal State Trail|Hennepin Canal;Hennepin Canal Parkway|IL|Sheffield, Princeton|MLI PIA
+|Horseshoe Lake|IL|Granite City, Collinsville|STL BLV
+|Illini|IL|Marseilles, Ottawa|MDW BMI
Illinois and Michigan Canal State Trail|Illinois and Michigan Canal;I&M Canal|IL|Morris, Ottawa|MDW ORD
+|James "Pate" Philip;James Pate Philip;Pate Philip|IL|Bartlett, Elgin|ORD MDW
+|Jubilee College|IL|Brimfield, Peoria|PIA
+|Kankakee River|IL|Bourbonnais, Kankakee|MDW ORD
Lake Le-Aqua-Na State Recreation Area|Lake Le-Aqua-Na|IL|Lena, Freeport|RFD DBQ
+|Lake Murphysboro|IL|Murphysboro, Carbondale|MWA
+|Lincoln Trail|IL|Marshall|CMI IND
+|Lincoln Trail Homestead|IL|Decatur|SPI BMI
+|Lowden|IL|Oregon|RFD ORD
+|Matthiessen|IL|North Utica, Ottawa|PIA BMI MDW
+|Mississippi Palisades|IL|Savanna|DBQ MLI
+|Moraine Hills|IL|McHenry, Crystal Lake|ORD MDW
+|Moraine View|IL|Le Roy, Bloomington|BMI
+|Morrison-Rockwood|IL|Morrison, Sterling|MLI RFD
+|Nauvoo|IL|Nauvoo|MLI PIA
+|Pere Marquette|IL|Grafton, Alton|STL
+|Prophetstown|IL|Prophetstown, Sterling|MLI
Pyramid State Recreation Area|Pyramid|IL|Pinckneyville|MWA STL
Ramsey Lake State Recreation Area|Ramsey Lake|IL|Ramsey, Vandalia|SPI STL
+|Red Hills|IL|Sumner, Olney|EVV
+|Rock Cut|IL|Loves Park, Rockford|RFD ORD
+|Rock Island Trail|IL|Wyoming, Peoria|PIA
Sam Parr State Fish and Wildlife Area|Sam Parr|IL|Newton, Effingham|CMI EVV
+|Sangchris Lake|IL|Rochester, Springfield|SPI
Shabbona Lake State Recreation Area|Shabbona Lake|IL|Shabbona, DeKalb|RFD ORD
+|Siloam Springs|IL|Clayton, Quincy|UIN SPI
+|Silver Springs|IL|Yorkville|ORD MDW
Spitler Woods State Natural Area|Spitler Woods|IL|Mount Zion, Decatur|SPI CMI
+|Starved Rock|IL|North Utica, Ottawa, Peru|PIA BMI MDW
Stephen A. Forbes State Recreation Area|Stephen A. Forbes|IL|Kinmundy, Salem|STL BLV
+|Walnut Point|IL|Oakland, Charleston|CMI
Weinberg-King State Fish and Wildlife Area|Weinberg-King|IL|Augusta, Macomb|UIN PIA
+|Weldon Springs|IL|Clinton|BMI CMI
+|White Pines Forest;White Pines|IL|Mount Morris, Oregon, Dixon|RFD ORD
+|William G. Stratton|IL|Morris|MDW ORD
+|Wolf Creek|IL|Windsor, Shelbyville|CMI SPI`;
const read=(list,kind)=>list.trim().split('\n').map(l=>{const [n,also,st,towns,apt,note]=l.split('|'),short=also.split(';'),sts=st.split(' '),full=n==='+'?short[0]+' '+kind+' Park':n;
 return{n:full,short:full.endsWith(kind+' Park')||kind==='National'?short:[...short,short[0]+' State Park'],state:kind==='State',kind:kind==='National'?'National park':/ Trail$/.test(full)?'State trail':/ Park$/.test(full)?'State park':/Recreation/.test(full)?'State recreation area':/Wildlife/.test(full)?'State wildlife area':'State natural area',
  states:sts.map(s=>ST[s]),towns:towns.split(', ').map(x=>{const m=x.match(/^(.*) ([A-Z]{2})$/);return{n:m?m[1]:x,a:ST[m?m[2]:sts[0]]}}),apt:apt.split(' '),note:note||''}});
const PARKS=[...read(LIST,'National'),...read(ILLINOIS,'State')];
root.PARKS=PARKS;if(typeof module!=='undefined')module.exports=PARKS;
})(typeof window!=='undefined'?window:globalThis);
