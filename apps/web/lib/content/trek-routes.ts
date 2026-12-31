// Approximate trek route data — major waypoints + line geometry
// Sourced from OpenStreetMap trek relations + standard trekking guides

export interface Waypoint {
  name: string;
  lng: number;
  lat: number;
  elevation: number;
  day?: number;
  note?: string;
}

export interface TrekRoute {
  slug: string;
  name: string;
  waypoints: Waypoint[];
  // Approximate trekking line (subset of waypoints often suffices for visual)
}

export const TREK_ROUTES: Record<string, TrekRoute> = {
  "everest-base-camp": {
    slug: "everest-base-camp",
    name: "Everest Base Camp Trek",
    waypoints: [
      { name: "Lukla", lng: 86.7311, lat: 27.6869, elevation: 2860, day: 1, note: "Flight from Kathmandu" },
      { name: "Phakding", lng: 86.7124, lat: 27.7434, elevation: 2610, day: 1 },
      { name: "Namche Bazaar", lng: 86.7142, lat: 27.8050, elevation: 3440, day: 2, note: "Acclimatization day" },
      { name: "Tengboche", lng: 86.7641, lat: 27.8366, elevation: 3860, day: 4, note: "Famous monastery" },
      { name: "Dingboche", lng: 86.8311, lat: 27.8919, elevation: 4410, day: 5, note: "Second acclimatization" },
      { name: "Lobuche", lng: 86.8089, lat: 27.9445, elevation: 4910, day: 7 },
      { name: "Gorak Shep", lng: 86.8281, lat: 27.9819, elevation: 5164, day: 8 },
      { name: "Everest Base Camp", lng: 86.8528, lat: 28.0026, elevation: 5364, day: 8, note: "The destination" },
      { name: "Kala Patthar", lng: 86.8221, lat: 27.9846, elevation: 5545, day: 9, note: "Best Everest viewpoint" },
    ],
  },
  "annapurna-circuit": {
    slug: "annapurna-circuit",
    name: "Annapurna Circuit",
    waypoints: [
      { name: "Besisahar", lng: 84.3789, lat: 28.2331, elevation: 760, day: 1, note: "Trailhead" },
      { name: "Chame", lng: 84.2419, lat: 28.5475, elevation: 2710, day: 3 },
      { name: "Pisang", lng: 84.1567, lat: 28.6325, elevation: 3200, day: 4 },
      { name: "Manang", lng: 84.0167, lat: 28.6700, elevation: 3540, day: 5, note: "Acclimatization village" },
      { name: "Thorong Phedi", lng: 83.9333, lat: 28.7833, elevation: 4540, day: 8 },
      { name: "Thorong La Pass", lng: 83.9389, lat: 28.7889, elevation: 5416, day: 9, note: "High point of circuit" },
      { name: "Muktinath", lng: 83.8667, lat: 28.8167, elevation: 3800, day: 9, note: "Sacred Hindu/Buddhist site" },
      { name: "Jomsom", lng: 83.7233, lat: 28.7833, elevation: 2720, day: 11 },
      { name: "Tatopani", lng: 83.6500, lat: 28.5000, elevation: 1189, day: 13, note: "Hot springs" },
      { name: "Ghorepani / Poon Hill", lng: 83.6979, lat: 28.4017, elevation: 2860, day: 14, note: "Sunrise viewpoint" },
    ],
  },
  "manaslu-circuit": {
    slug: "manaslu-circuit",
    name: "Manaslu Circuit",
    waypoints: [
      { name: "Soti Khola", lng: 84.8167, lat: 28.1167, elevation: 730, day: 1, note: "Trailhead" },
      { name: "Machha Khola", lng: 84.8333, lat: 28.2667, elevation: 900, day: 2 },
      { name: "Jagat", lng: 84.8000, lat: 28.3833, elevation: 1410, day: 3, note: "Restricted area entry" },
      { name: "Deng", lng: 84.7333, lat: 28.4500, elevation: 1860, day: 4 },
      { name: "Namrung", lng: 84.7167, lat: 28.5333, elevation: 2630, day: 5 },
      { name: "Samagaon", lng: 84.6333, lat: 28.6500, elevation: 3530, day: 7, note: "Acclimatization day" },
      { name: "Samdo", lng: 84.6667, lat: 28.6667, elevation: 3860, day: 9 },
      { name: "Larkya La Pass", lng: 84.6000, lat: 28.6667, elevation: 5160, day: 11, note: "Highest point" },
      { name: "Bimthang", lng: 84.5167, lat: 28.5833, elevation: 3720, day: 11 },
      { name: "Dharapani", lng: 84.3667, lat: 28.5167, elevation: 1860, day: 13, note: "Joins Annapurna Circuit" },
    ],
  },
  "langtang-valley": {
    slug: "langtang-valley",
    name: "Langtang Valley Trek",
    waypoints: [
      { name: "Syabrubesi", lng: 85.3500, lat: 28.1500, elevation: 1460, day: 1, note: "Trailhead" },
      { name: "Lama Hotel", lng: 85.4500, lat: 28.1667, elevation: 2470, day: 2 },
      { name: "Langtang Village", lng: 85.5167, lat: 28.2167, elevation: 3430, day: 3, note: "Rebuilt after 2015 quake" },
      { name: "Kyanjin Gompa", lng: 85.5667, lat: 28.2167, elevation: 3870, day: 4, note: "Sacred monastery" },
      { name: "Tserko Ri", lng: 85.5667, lat: 28.2333, elevation: 4984, day: 5, note: "Day-hike viewpoint" },
    ],
  },
  "mardi-himal": {
    slug: "mardi-himal",
    name: "Mardi Himal Trek",
    waypoints: [
      { name: "Kande", lng: 83.8500, lat: 28.3000, elevation: 1770, day: 1, note: "Trailhead, 1hr from Pokhara" },
      { name: "Forest Camp", lng: 83.9000, lat: 28.3500, elevation: 2600, day: 1 },
      { name: "Low Camp", lng: 83.9333, lat: 28.4000, elevation: 3150, day: 2 },
      { name: "High Camp", lng: 83.9500, lat: 28.4500, elevation: 3580, day: 3 },
      { name: "Mardi Himal Base Camp", lng: 83.9667, lat: 28.4833, elevation: 4500, day: 4, note: "Stunning Annapurna South close-up" },
    ],
  },
  "gokyo-lakes": {
    slug: "gokyo-lakes",
    name: "Gokyo Lakes Trek",
    waypoints: [
      { name: "Lukla", lng: 86.7311, lat: 27.6869, elevation: 2860, day: 1, note: "Flight from Kathmandu" },
      { name: "Phakding", lng: 86.7124, lat: 27.7434, elevation: 2610, day: 1 },
      { name: "Namche Bazaar", lng: 86.7142, lat: 27.8050, elevation: 3440, day: 2 },
      { name: "Dole", lng: 86.6831, lat: 27.8800, elevation: 4040, day: 4 },
      { name: "Machhermo", lng: 86.6981, lat: 27.9119, elevation: 4470, day: 5 },
      { name: "Gokyo", lng: 86.6925, lat: 27.9536, elevation: 4790, day: 6, note: "Lakeside village" },
      { name: "Gokyo Ri", lng: 86.6919, lat: 27.9608, elevation: 5357, day: 7, note: "Best Everest panorama" },
    ],
  },
  "three-passes": {
    slug: "three-passes",
    name: "Three Passes Trek",
    waypoints: [
      { name: "Lukla", lng: 86.7311, lat: 27.6869, elevation: 2860, day: 1 },
      { name: "Namche Bazaar", lng: 86.7142, lat: 27.8050, elevation: 3440, day: 2 },
      { name: "Chukhung", lng: 86.8847, lat: 27.9047, elevation: 4730, day: 6 },
      { name: "Kongma La Pass", lng: 86.8503, lat: 27.9244, elevation: 5535, day: 7, note: "Pass 1 of 3" },
      { name: "Lobuche", lng: 86.8089, lat: 27.9445, elevation: 4910, day: 7 },
      { name: "Everest Base Camp", lng: 86.8528, lat: 28.0026, elevation: 5364, day: 8 },
      { name: "Cho La Pass", lng: 86.7842, lat: 27.9436, elevation: 5420, day: 10, note: "Pass 2 of 3" },
      { name: "Gokyo", lng: 86.6925, lat: 27.9536, elevation: 4790, day: 11 },
      { name: "Renjo La Pass", lng: 86.6258, lat: 27.9628, elevation: 5360, day: 13, note: "Pass 3 of 3" },
      { name: "Thame", lng: 86.6231, lat: 27.8281, elevation: 3800, day: 13 },
    ],
  },
  "ghorepani-poon-hill": {
    slug: "ghorepani-poon-hill",
    name: "Ghorepani Poon Hill Trek",
    waypoints: [
      { name: "Nayapul", lng: 83.6906, lat: 28.3253, elevation: 1070, day: 1, note: "Trailhead from Pokhara" },
      { name: "Tikhedhunga", lng: 83.6989, lat: 28.3603, elevation: 1480, day: 1 },
      { name: "Ulleri", lng: 83.6917, lat: 28.3819, elevation: 2020, day: 2, note: "Famous 3,200 stone steps" },
      { name: "Ghorepani", lng: 83.6979, lat: 28.4017, elevation: 2860, day: 2 },
      { name: "Poon Hill", lng: 83.6917, lat: 28.4081, elevation: 3210, day: 3, note: "Sunrise viewpoint" },
      { name: "Tadapani", lng: 83.7297, lat: 28.4072, elevation: 2630, day: 3 },
      { name: "Ghandruk", lng: 83.8067, lat: 28.3781, elevation: 1940, day: 4, note: "Gurung village" },
    ],
  },
  "upper-mustang": {
    slug: "upper-mustang",
    name: "Upper Mustang Trek",
    waypoints: [
      { name: "Jomsom", lng: 83.7233, lat: 28.7833, elevation: 2720, day: 1, note: "Flight from Pokhara" },
      { name: "Kagbeni", lng: 83.7833, lat: 28.8333, elevation: 2810, day: 2, note: "Restricted area gateway" },
      { name: "Chele", lng: 83.8167, lat: 28.9000, elevation: 3050, day: 3 },
      { name: "Syangboche", lng: 83.8333, lat: 28.9667, elevation: 3800, day: 4 },
      { name: "Ghami", lng: 83.8500, lat: 29.0000, elevation: 3520, day: 5 },
      { name: "Charang", lng: 83.8833, lat: 29.0333, elevation: 3560, day: 6 },
      { name: "Lo Manthang", lng: 83.9667, lat: 29.1833, elevation: 3840, day: 7, note: "Walled capital of former Lo kingdom" },
    ],
  },
  "kanchenjunga-base-camp": {
    slug: "kanchenjunga-base-camp",
    name: "Kanchenjunga Base Camp Trek",
    waypoints: [
      { name: "Taplejung", lng: 87.6717, lat: 27.3500, elevation: 1820, day: 1, note: "Eastern trailhead" },
      { name: "Mitlung", lng: 87.7167, lat: 27.4000, elevation: 921, day: 2 },
      { name: "Chiruwa", lng: 87.8000, lat: 27.4833, elevation: 1190, day: 3 },
      { name: "Sekathum", lng: 87.8500, lat: 27.5500, elevation: 1576, day: 4 },
      { name: "Ghunsa", lng: 87.9333, lat: 27.6667, elevation: 3475, day: 7, note: "Sherpa village" },
      { name: "Khambachen", lng: 87.9667, lat: 27.7167, elevation: 4145, day: 9 },
      { name: "Pang Pema", lng: 88.0500, lat: 27.7167, elevation: 5140, day: 11, note: "North Base Camp" },
    ],
  },
  "helambu": {
    slug: "helambu",
    name: "Helambu Trek",
    waypoints: [
      { name: "Sundarijal", lng: 85.4167, lat: 27.7500, elevation: 1380, day: 1, note: "Trailhead from Kathmandu" },
      { name: "Chisapani", lng: 85.4333, lat: 27.8000, elevation: 2215, day: 1 },
      { name: "Kutumsang", lng: 85.5167, lat: 27.8833, elevation: 2470, day: 2 },
      { name: "Tharepati", lng: 85.5333, lat: 27.9333, elevation: 3640, day: 3 },
      { name: "Tarkeghyang", lng: 85.5500, lat: 27.9333, elevation: 2740, day: 4, note: "Old Sherpa village" },
      { name: "Sermathang", lng: 85.6333, lat: 27.8833, elevation: 2590, day: 5 },
      { name: "Melamchi Pul Bazaar", lng: 85.6167, lat: 27.8167, elevation: 870, day: 6 },
    ],
  },
  "pikey-peak": {
    slug: "pikey-peak",
    name: "Pikey Peak Trek",
    waypoints: [
      { name: "Dhap", lng: 86.4833, lat: 27.5833, elevation: 2850, day: 1, note: "Drive from Kathmandu" },
      { name: "Jhapre", lng: 86.5167, lat: 27.6000, elevation: 2820, day: 2 },
      { name: "Pikey Base Camp", lng: 86.5333, lat: 27.6333, elevation: 3640, day: 3 },
      { name: "Pikey Peak Summit", lng: 86.5500, lat: 27.6500, elevation: 4065, day: 4, note: "Best Everest sunrise per Edmund Hillary" },
      { name: "Junbesi", lng: 86.5667, lat: 27.5833, elevation: 2680, day: 5, note: "Old Sherpa village" },
    ],
  },
  "annapurna-base-camp": {
    slug: "annapurna-base-camp",
    name: "Annapurna Base Camp Trek",
    waypoints: [
      { name: "Nayapul", lng: 83.6906, lat: 28.3253, elevation: 1070, day: 1, note: "Trailhead from Pokhara" },
      { name: "Ghandruk", lng: 83.8067, lat: 28.3781, elevation: 1940, day: 1, note: "Traditional Gurung village" },
      { name: "Chhomrong", lng: 83.8183, lat: 28.4185, elevation: 2170, day: 2, note: "Gateway to Annapurna Sanctuary" },
      { name: "Dovan", lng: 83.8699, lat: 28.4699, elevation: 2505, day: 3, note: "Modi Khola gorge forest camp" },
      { name: "Machhapuchhre Base Camp", lng: 83.8981, lat: 28.5268, elevation: 3700, day: 4, note: "Beneath sacred Fishtail peak" },
      { name: "Annapurna Base Camp", lng: 83.8778, lat: 28.5307, elevation: 4130, day: 5, note: "Glacial basin beneath Annapurna I" },
    ],
  },
  "khopra-ridge": {
    slug: "khopra-ridge",
    name: "Khopra Ridge Trek",
    waypoints: [
      { name: "Nayapul", lng: 83.6906, lat: 28.3253, elevation: 1070, day: 1, note: "Trailhead from Pokhara" },
      { name: "Tikhedhunga", lng: 83.6989, lat: 28.3603, elevation: 1480, day: 1 },
      { name: "Ghorepani", lng: 83.6979, lat: 28.4017, elevation: 2860, day: 2 },
      { name: "Chitre", lng: 83.6955, lat: 28.4226, elevation: 2310, day: 3 },
      { name: "Swanta", lng: 83.6910, lat: 28.4352, elevation: 2200, day: 3, note: "Quiet Magar village" },
      { name: "Khopra Danda", lng: 83.7094, lat: 28.4702, elevation: 3660, day: 4, note: "Community lodge ridge facing Dhaulagiri" },
    ],
  },
  "mohare-danda": {
    slug: "mohare-danda",
    name: "Mohare Danda Trek",
    waypoints: [
      { name: "Beni", lng: 83.5666, lat: 28.3445, elevation: 800, day: 1, note: "Myagdi district hub" },
      { name: "Galeshwar", lng: 83.5681, lat: 28.3745, elevation: 920, day: 1, note: "Trailhead by Kali Gandaki" },
      { name: "Nangi Ridge Trail", lng: 83.6693, lat: 28.3494, elevation: 2300, day: 2, note: "Community eco-lodge trail" },
      { name: "Mohare Danda", lng: 83.6794, lat: 28.3714, elevation: 3313, day: 3, note: "Community ridge viewpoint" },
      { name: "Ghorepani", lng: 83.6979, lat: 28.4017, elevation: 2860, day: 4, note: "Connects to Poon Hill trail" },
      { name: "Tikhedhunga", lng: 83.6989, lat: 28.3603, elevation: 1480, day: 5 },
    ],
  },
  "tsum-valley": {
    slug: "tsum-valley",
    name: "Tsum Valley Trek",
    waypoints: [
      { name: "Soti Khola", lng: 84.8167, lat: 28.1167, elevation: 730, day: 1, note: "Trailhead" },
      { name: "Machha Khola", lng: 84.8333, lat: 28.2667, elevation: 900, day: 2 },
      { name: "Jagat", lng: 84.8000, lat: 28.3833, elevation: 1410, day: 3, note: "Restricted area checkpoint" },
      { name: "Lokpa", lng: 84.9087, lat: 28.3835, elevation: 2030, day: 4, note: "Entry to Tsum Valley" },
      { name: "Chumling", lng: 84.9624, lat: 28.4796, elevation: 2386, day: 5, note: "Lower Tsum village" },
      { name: "Nile", lng: 85.1055, lat: 28.5437, elevation: 3330, day: 7, note: "Last village of Upper Tsum" },
      { name: "Mu Gompa", lng: 85.1096, lat: 28.5860, elevation: 3700, day: 8, note: "Ancient Tibetan monastery near Tibet border" },
    ],
  },
  "tamang-heritage-trail": {
    slug: "tamang-heritage-trail",
    name: "Tamang Heritage Trail",
    waypoints: [
      { name: "Syabrubesi", lng: 85.3500, lat: 28.1500, elevation: 1460, day: 1, note: "Trailhead from Kathmandu" },
      { name: "Gatlang", lng: 85.2684, lat: 28.1628, elevation: 2280, day: 2, note: "Traditional stone-and-wood Tamang village" },
      { name: "Tatopani", lng: 85.2988, lat: 28.2201, elevation: 2607, day: 3, note: "Natural hot springs" },
      { name: "Nagthali", lng: 85.3158, lat: 28.2079, elevation: 3165, day: 4, note: "High pasture viewpoint over Langtang & Ganesh Himal" },
      { name: "Thuman", lng: 85.3382, lat: 28.2103, elevation: 2250, day: 4, note: "Hilltop Tamang village" },
      { name: "Briddim", lng: 85.3670, lat: 28.1995, elevation: 2229, day: 5, note: "Tibetan-influenced homestay village" },
      { name: "Syabrubesi", lng: 85.3500, lat: 28.1500, elevation: 1460, day: 6, note: "Loop return" },
    ],
  },
  "ruby-valley": {
    slug: "ruby-valley",
    name: "Ruby Valley Trek",
    waypoints: [
      { name: "Syabrubesi", lng: 85.3500, lat: 28.1500, elevation: 1460, day: 1, note: "Trailhead" },
      { name: "Gatlang", lng: 85.2684, lat: 28.1628, elevation: 2280, day: 2, note: "Tamang village" },
      { name: "Somdang", lng: 85.1995, lat: 28.1900, elevation: 3271, day: 3, note: "High settlement beneath Ganesh Himal" },
      { name: "Pangsang Pass", lng: 85.1721, lat: 28.1627, elevation: 3842, day: 4, note: "Pass with Ganesh & Manaslu panoramas" },
      { name: "Sertung", lng: 85.0880, lat: 28.1799, elevation: 1870, day: 6, note: "Ruby Valley Tamang village" },
      { name: "Borang", lng: 85.0548, lat: 28.1591, elevation: 1840, day: 7, note: "Trail end in Dhading" },
    ],
  },
  "naar-phu-valley": {
    slug: "naar-phu-valley",
    name: "Naar Phu Valley Trek",
    waypoints: [
      { name: "Koto", lng: 84.2593, lat: 28.5522, elevation: 2580, day: 1, note: "Restricted area checkpoint off Annapurna Circuit" },
      { name: "Meta", lng: 84.2373, lat: 28.6554, elevation: 3560, day: 2, note: "Tibetan-style seasonal settlement" },
      { name: "Phu Gaon", lng: 84.2381, lat: 28.7348, elevation: 4080, day: 4, note: "Ancient cliffside village & Tashi Lhakhang Gompa" },
      { name: "Nar Gaon", lng: 84.1986, lat: 28.6811, elevation: 4110, day: 7, note: "High terraced Himalayan village" },
      { name: "Kang La Pass", lng: 84.1241, lat: 28.6884, elevation: 5306, day: 9, note: "High pass overlooking Annapurna massif" },
      { name: "Ngawal", lng: 84.1028, lat: 28.6483, elevation: 3660, day: 9, note: "Rejoins upper Annapurna trail" },
      { name: "Manang", lng: 84.0167, lat: 28.6700, elevation: 3540, day: 10, note: "Trek finish" },
    ],
  },
  "upper-dolpo": {
    slug: "upper-dolpo",
    name: "Upper Dolpo Trek",
    waypoints: [
      { name: "Juphal", lng: 82.8185, lat: 28.9854, elevation: 2499, day: 1, note: "Mountain airstrip from Nepalgunj" },
      { name: "Dunai", lng: 82.8942, lat: 28.9543, elevation: 2100, day: 1, note: "Dolpa district headquarters" },
      { name: "Ringmo", lng: 82.9365, lat: 29.1703, elevation: 3640, day: 5, note: "Bon village on Phoksundo's shore" },
      { name: "Phoksundo Lake", lng: 82.9508, lat: 29.1959, elevation: 3612, day: 5, note: "Nepal's deepest alpine turquoise lake" },
      { name: "Shey Gompa", lng: 82.9655, lat: 29.3524, elevation: 4340, day: 9, note: "Crystal Monastery beneath Crystal Mountain" },
      { name: "Saldang", lng: 83.0723, lat: 29.4246, elevation: 3930, day: 11, note: "Largest village of Inner Dolpo" },
      { name: "Dho Tarap", lng: 83.1867, lat: 29.1285, elevation: 4180, day: 16, note: "High-altitude Tibetan-culture valley" },
      { name: "Dunai", lng: 82.8942, lat: 28.9543, elevation: 2100, day: 20, note: "Circuit return" },
    ],
  },
  "khaptad-circuit": {
    slug: "khaptad-circuit",
    name: "Khaptad Circuit",
    waypoints: [
      { name: "Silgadhi", lng: 80.9833, lat: 29.2671, elevation: 1330, day: 1, note: "Doti trailhead town" },
      { name: "Jhigrana", lng: 81.0453, lat: 29.3410, elevation: 2270, day: 2, note: "Park entrance gate" },
      { name: "Khaptad Plateau", lng: 81.0961, lat: 29.3612, elevation: 2910, day: 3, note: "Rolling highland meadows (patans)" },
      { name: "Khaptad Baba Ashram", lng: 81.1372, lat: 29.3862, elevation: 3110, day: 4, note: "Sacred hermitage & Triveni temple area" },
      { name: "Khaptad Lek / Daha", lng: 81.1660, lat: 29.3876, elevation: 3300, day: 5, note: "High ridge & sacred pond" },
    ],
  },
  "api-himal-base-camp": {
    slug: "api-himal-base-camp",
    name: "Api Himal Base Camp",
    waypoints: [
      { name: "Darchula (Khalanga)", lng: 80.5452, lat: 29.8455, elevation: 900, day: 1, note: "Far-west gateway on Mahakali River" },
      { name: "Latinath", lng: 80.7640, lat: 29.7370, elevation: 1030, day: 2, note: "Chamelia valley roadhead" },
      { name: "Ghusa", lng: 80.8706, lat: 29.8297, elevation: 2190, day: 4, note: "Last major village before Api Nampa wilderness" },
      { name: "Api Himal Base Camp", lng: 80.9476, lat: 29.9572, elevation: 3900, day: 6, note: "Glacial basin beneath 7,132m Api Himal" },
    ],
  },
  "gosaikunda": {
    slug: "gosaikunda",
    name: "Gosaikunda Lake Trek",
    waypoints: [
      { name: "Dhunche", lng: 85.2961, lat: 28.1128, elevation: 2030, day: 1, note: "Rasuwa trailhead" },
      { name: "Chandanbari (Sing Gompa)", lng: 85.3402, lat: 28.1109, elevation: 3300, day: 2, note: "Monastery & yak cheese factory" },
      { name: "Laurebina", lng: 85.3798, lat: 28.0924, elevation: 3930, day: 3, note: "Ridge viewpoint over Langtang & Ganesh Himal" },
      { name: "Gosaikunda Lake", lng: 85.4135, lat: 28.0826, elevation: 4380, day: 3, note: "Sacred alpine pilgrimage lake" },
      { name: "Laurebina Pass", lng: 85.4293, lat: 28.0733, elevation: 4646, day: 4, note: "High pass linking to Helambu" },
    ],
  },
  "makalu-base-camp": {
    slug: "makalu-base-camp",
    name: "Makalu Base Camp Trek",
    waypoints: [
      { name: "Tumlingtar", lng: 87.1941, lat: 27.3152, elevation: 401, day: 1, note: "Mountain airstrip gateway" },
      { name: "Num", lng: 87.2845, lat: 27.5570, elevation: 1560, day: 2, note: "Arun valley ridge trailhead" },
      { name: "Seduwa", lng: 87.2696, lat: 27.5877, elevation: 1500, day: 3, note: "Makalu Barun park checkpoint" },
      { name: "Tashigaon", lng: 87.2324, lat: 27.6265, elevation: 2100, day: 4, note: "Last permanent Sherpa village" },
      { name: "Shipton La", lng: 87.2041, lat: 27.6833, elevation: 4210, day: 6, note: "High pass into Barun valley" },
      { name: "Yangle Kharka", lng: 87.1675, lat: 27.7582, elevation: 3634, day: 8, note: "Upper Barun valley meadow" },
      { name: "Langmale Kharka", lng: 87.1265, lat: 27.7973, elevation: 4436, day: 9, note: "High yak pasture" },
      { name: "Makalu Base Camp", lng: 87.0761, lat: 27.8353, elevation: 4870, day: 10, note: "Beneath the south face of 8,485m Makalu" },
    ],
  },
  "rolwaling-tsho-rolpa": {
    slug: "rolwaling-tsho-rolpa",
    name: "Rolwaling & Tsho Rolpa Trek",
    waypoints: [
      { name: "Singati Bajar", lng: 86.1662, lat: 27.7370, elevation: 960, day: 1, note: "Dolakha roadhead" },
      { name: "Gonggar", lng: 86.2178, lat: 27.8459, elevation: 1430, day: 1, note: "Tama Koshi valley trailhead" },
      { name: "Simigaon", lng: 86.2306, lat: 27.8719, elevation: 2080, day: 2, note: "Hilltop Sherpa village above Rolwaling gorge" },
      { name: "Beding", lng: 86.3755, lat: 27.9028, elevation: 3720, day: 4, note: "Main Rolwaling Sherpa village & monastery" },
      { name: "Na Gaon", lng: 86.4295, lat: 27.8824, elevation: 4180, day: 5, note: "High seasonal settlement below Gauri Shankar" },
      { name: "Tsho Rolpa Lake", lng: 86.4764, lat: 27.8602, elevation: 4580, day: 6, note: "One of Nepal's largest glacial lakes" },
    ],
  },
  "tilicho-lake": {
    slug: "tilicho-lake",
    name: "Tilicho Lake Trek",
    waypoints: [
      { name: "Chame", lng: 84.2419, lat: 28.5475, elevation: 2710, day: 1, note: "Manang district headquarters" },
      { name: "Pisang", lng: 84.1567, lat: 28.6325, elevation: 3200, day: 2 },
      { name: "Manang", lng: 84.0167, lat: 28.6700, elevation: 3540, day: 3, note: "Acclimatization hub" },
      { name: "Khangsar", lng: 83.9734, lat: 28.6697, elevation: 3734, day: 4, note: "Last village before Tilicho trail" },
      { name: "Shree Kharka", lng: 83.9532, lat: 28.6804, elevation: 4070, day: 4, note: "Lodge stop before landslide section" },
      { name: "Tilicho Base Camp", lng: 83.9073, lat: 28.6800, elevation: 4150, day: 5, note: "Base camp beneath Tilicho Peak" },
      { name: "Tilicho Lake", lng: 83.8527, lat: 28.6911, elevation: 4919, day: 6, note: "One of the world's highest glacial lakes" },
    ],
  },
};

const TREK_ROUTE_ALIASES: Record<string, string> = {
  "nar-phu-valley": "naar-phu-valley",
  "annapurna-sanctuary": "annapurna-base-camp",
  "khopra-danda": "khopra-ridge",
  "khaptad-national-park": "khaptad-circuit",
  "api-himal": "api-himal-base-camp",
  "everest-three-passes": "three-passes",
  "gosaikunda-lake": "gosaikunda",
  "gosainkunda": "gosaikunda",
  "tsho-rolpa": "rolwaling-tsho-rolpa",
  "rolwaling": "rolwaling-tsho-rolpa",
  "rolwaling-valley": "rolwaling-tsho-rolpa",
  "tilicho": "tilicho-lake",
};

export function getTrekRoute(slug: string): TrekRoute | null {
  if (TREK_ROUTES[slug]) return TREK_ROUTES[slug];
  const alias = TREK_ROUTE_ALIASES[slug];
  if (alias && TREK_ROUTES[alias]) return TREK_ROUTES[alias];
  const stripped = slug.replace(/-trek$/, "");
  if (stripped !== slug) {
    if (TREK_ROUTES[stripped]) return TREK_ROUTES[stripped];
    const strippedAlias = TREK_ROUTE_ALIASES[stripped];
    if (strippedAlias && TREK_ROUTES[strippedAlias]) return TREK_ROUTES[strippedAlias];
  }
  return null;
}
