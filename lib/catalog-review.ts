// Public display corrections only. Scope by audited slug and match imported values.
type Review = {
  outside1?: boolean
  firstBatch?: boolean
  closeBracket?: boolean
  belt?: boolean
  tenPack?: boolean
  separator?: boolean
  generic?: boolean
  invalidMeta?: boolean
  hideVehicle?: string
  translateName?: string
  title?: [string, string]
  fit?: [string, string]
  vehicle?: [string, string, string]
  dedaDescription?: boolean
  direction?: boolean
  carton?: string
  footer?: string
}
const reviewed = new Map<string, Review>([
  ["apv3721-皮带张紧轮", { outside1: true }],
  ["apv3730-皮带张紧轮", { outside1: true }],
  ["apv3732-皮带张紧轮", { outside1: true }],
  ["apv3739-皮带张紧轮", { outside1: true }],
  ["apv3768-皮带张紧轮", { outside1: true }],
  ["apv3798-皮带张紧轮", { outside1: true }],
  ["apv3996-皮带张紧轮", { outside1: true }],
  ["apv4002-皮带张紧轮", { outside1: true }],
  ["apv4004-皮带张紧轮", { outside1: true }],
  ["dd-tl-001", { outside1: true }],
  ["dd-tl-005", { outside1: true }],
  ["dd-tl-007", { outside1: true }],
  ["dd-tl-008", { outside1: true }],
  ["dd-tl-010", { outside1: true }],
  ["dd-tl-011", { outside1: true }],
  ["dd-tl-014", { outside1: true }],
  ["dd-tl-018", { outside1: true }],
  ["dd-tl-021", { outside1: true }],
  ["dd-tl-032", { outside1: true }],
  ["dd-tl-033", { outside1: true }],
  ["dd-tl-034", { outside1: true }],
  ["dd-tl-035", { outside1: true }],
  ["dd-tl-036", { outside1: true }],
  ["dd-tl-037", { outside1: true }],
  ["dd-tl-038", { outside1: true }],
  ["dd-tl-039", { outside1: true }],
  ["dd-tl-040", { outside1: true }],
  ["dd-tl-041", { outside1: true }],
  ["dd-tl-042", { outside1: true }],
  ["dd-tl-043", { outside1: true }],
  ["dd-tl-048", { outside1: true }],
  ["dd-tl-049", { outside1: true }],
  ["dd-tl-050", { outside1: true }],
  ["dd-tl-051", { outside1: true }],
  ["dd-tl-052", { outside1: true }],
  ["dd-tl-053", { outside1: true }],
  ["dd-tl-065", { outside1: true }],
  ["dd-tl-086", { outside1: true }],
  ["dd-tl-092", { outside1: true }],
  ["dd-tl-097", { outside1: true }],
  ["dd-tl-102", { outside1: true }],
  ["dd-tl-107", { outside1: true }],
  ["dd-tl-154", { outside1: true }],
  ["deda-inv-1002394139", { outside1: true, belt: true }],
  ["deda-inv-10pk1690", { outside1: true, belt: true }],
  ["deda-inv-3396396", { outside1: true, belt: true }],
  ["deda-inv-612600020283", { outside1: true, belt: true }],
  ["deda-inv-612630060836", { outside1: true }],
  ["deda-inv-612630061250", { outside1: true, belt: true }],
  ["dg-5pk1092s", { outside1: true }],
  ["dd-oil-001", { firstBatch: true }],
  ["dd-oil-003", { firstBatch: true }],
  ["dd-oil-012", { firstBatch: true }],
  ["dd-oil-013", { firstBatch: true }],
  ["dd-oil-008", { firstBatch: true }],
  ["dd-oil-002", { firstBatch: true }],
  ["dd-oil-006", { firstBatch: true }],
  ["dd-oil-019", { firstBatch: true }],
  ["dd-oil-005", { firstBatch: true }],
  ["dd-oil-017", { firstBatch: true }],
  ["dd-oil-018", { firstBatch: true }],
  ["dd-oil-011", { firstBatch: true }],
  ["dd-oil-014", {firstBatch: true, "title": ["Diesel Engine Oil Cl-4 15W-40", "Diesel Engine Oil CI-4 15W-40"]}],
  ["dd-oil-015", {firstBatch: true, "title": ["Diesel Engine Oil Cl-4 20W-50", "Diesel Engine Oil CI-4 20W-50"]}],
  ["dd-oil-016", { firstBatch: true }],
  ["dd-oil-020", { firstBatch: true }],
  ["dd-oil-009", { firstBatch: true }],
  ["dg-dp2009n", { firstBatch: true }],
  ["dg-dp1732n", { firstBatch: true }],
  ["apv3937-皮带张紧轮", { firstBatch: true }],
  ["dg-dp1992n", { firstBatch: true }],
  ["dg-dp647", { firstBatch: true }],
  ["dg-dp644", { firstBatch: true }],
  ["dg-dp2106", { firstBatch: true }],
  ["dg-dp2766", { firstBatch: true }],
  ["dg-dp2767", { firstBatch: true }],
  ["dg-dp2768", { firstBatch: true }],
  ["dg-dp2769", { firstBatch: true }],
  ["dg-dp2770", { firstBatch: true }],
  ["dg-dp2771", { firstBatch: true }],
  ["dg-dp2101", { firstBatch: true }],
  ["dg-dp2100", { firstBatch: true }],
  ["dg-dp2103", { firstBatch: true }],
  ["dg-dp2098", { firstBatch: true }],
  ["dg-dp2099", { firstBatch: true }],
  ["dg-dp2102", { firstBatch: true }],
  ["dg-dp2772", { firstBatch: true }],
  ["dg-dasp2025", { firstBatch: true }],
  ["dg-dasp2026", { firstBatch: true }],
  ["dg-dasp2024", { firstBatch: true }],
  ["dg-dasp2017", { firstBatch: true }],
  ["dg-dasp2018", { firstBatch: true }],
  ["dg-dasp2019", { firstBatch: true }],
  ["dg-dasp2020", {}],
  ["dg-dasp2006", {}],
  ["dg-dasp2034", {}],
  ["dg-dasp2035", {}],
  ["dg-dasp2031", {}],
  ["dg-dasp2033", {}],
  ["dg-dasp2027", {}],
  ["dg-dasp2032", {}],
  ["dg-dasp2028", {}],
  ["dg-dasp2001", {}],
  ["dg-dasp2003", {}],
  ["dg-dasp2004", {}],
  ["dg-dasp2005", {}],
  ["dg-dasp2029", {}],
  ["dg-dasp2030", {}],
  ["dg-dasp2021", {}],
  ["dg-dasp2022", {}],
  ["dg-dasp2011", {}],
  ["dg-dasp2012", {}],
  ["dg-dasp2015", {}],
  ["dg-dasp2016", {}],
  ["dg-dasp2007", {}],
  ["dg-dasp2008", {}],
  ["dg-dasp2009", {}],
  ["dg-dasp2010", {}],
  ["dg-dp2757", {}],
  ["apv3884-皮带张紧轮", {}],
  ["dg-dasp2023", {}],
  ["apv3949-皮带张紧轮", {}],
  ["apv3950-皮带张紧轮", {}],
  ["apv3785-皮带张紧轮", {}],
  ["apv3735-皮带张紧轮", {}],
  ["apv3647-皮带张紧轮", {}],
  ["apv3917-皮带张紧轮", {}],
  ["dg-8pk2319hd", {}],
  ["dg-8pk2267hd", {}],
  ["dg-8pk2086hd", {}],
  ["dg-8pk1965hd", {}],
  ["dg-8pk1970hd", {}],
  ["dg-8pk1733hd", {}],
  ["dg-8pk1714hd", {}],
  ["dg-7pk1900s", {}],
  ["dg-8pk2590hd", {}],
  ["dg-8pk2609hd", {}],
  ["dg-9pk2338hd", {}],
  ["dg-8pk2405hd", {}],
  ["dg-8pk2410hd", {}],
  ["dg-8pk2348hd", {}],
  ["dg-8pk2354hd", {}],
  ["dg-8pk2375hd", {}],

  ["rl-35160180160", {}],
  ["zp-3007208", {}],
  ["zp-29587-20", {}],
  ["zp-3007208-2", {}],
  ["dd-5001085c0302", {"dedaDescription": true}],
  ["rl-35160010020", {}],
  ["deda-inv-vg1560080012", {}],
  ["rl-16042610010", {"title": ["Ruili Clutch Master Cylinder 16042610010", "Ruili Aluminum Clutch Master Cylinder with Reservoir 16042610010"], "direction": true}],
  ["rl-16042520800", {"title": ["Ruili Clutch Master Cylinder 16042520800", "Ruili Aluminum Clutch Master Cylinder without Reservoir 16042520800"], "direction": true}],
  ["deda-inv-1002225323", {"belt": true}],
  ["deda-inv-1000105887", {"belt": true}],
  ["deda-inv-612630060745", {"belt": true}],
  ["deda-inv-612630061046", {"belt": true}],
  ["deda-inv-1001044853", {"belt": true}],
  ["deda-inv-1004367360", {"belt": true}],
  ["deda-inv-612630060138", {"title": ["Oil-Gas Separator", "Oil-Gas Separator Filter Element"], "separator": true}],

  ["intercooler-assembly-dz9x259531004", {"generic": true}],
  ["radiator-assembly-dz97259532205", {"generic": true}],
  ["radiator-assembly-dz9x259532004", {"generic": true}],
  ["radiator-assembly-dz97259532200", {"generic": true}],
  ["radiator-assembly-dz97259532202", {"generic": true}],
  ["radiator-assembly-dz97259532000", {"generic": true}],
  ["radiator-assembly-dz97259532020", {"generic": true}],
  ["radiator-assembly-dz97259532042", {"generic": true}],
  ["intercooler-assembly-dz96259531074", {"generic": true}],
  ["intercooler-assembly-dz96259531071", {"generic": true}],
  ["radiator-assembly-dz97259532009", {"generic": true}],
  ["radiator-assembly-dz97259532001", {"generic": true}],
  ["radiator-assembly-dz97259532003", {"generic": true}],
  ["radiator-assembly-dz97259532041", {"generic": true, "closeBracket": true}],
  ["radiator-assembly-sz953000832", {"generic": true}],
  ["chai-ji-you-zhongqi-t-7man-61-0w-40-08-05-01-1gas", {"title": ["【Agent Purchase】柴机油", "SINOTRUK 10W-40 Engine Oil (Sourced on Request)"]}],
  ["dd-nb-001", {}],
  ["deda-inv-612700060025", {"belt": true}],
  ["deda-inv-610800060301", {"belt": true}],
  ["deda-inv-1002854291", {"belt": true}],
  ["rl-16042410400", {"footer": "9", "title": ["Ruili Clutch Master Cylinder 16042410400", "Ruili Aluminum Clutch Master Cylinder with Reservoir 16042410400"]}],
  ["deda-inv-1003310775", {"belt": true}],
  ["dd-2921fc010a", {"dedaDescription": true}],
  ["dd-5001150c0302", {"dedaDescription": true}],
  ["deda-inv-vg1246060082", {"belt": true}],
  ["deda-inv-612640060176", {"belt": true}],
  ["zp-28584-21", {}],
  ["zp-28985-20", {}],
  ["zp-28584-21-2", {}],
  ["zp-28985-20-2", {}],
  ["dd-2921cb010a", {"dedaDescription": true}],
  ["dd-dz1640440015", {"dedaDescription": true}],
  ["dd-m5q5001250a", {"dedaDescription": true}],
  ["dd-wg1642430282", {"dedaDescription": true}],
  ["dd-wg1642440028", {"dedaDescription": true}],
  ["dd-1122929200005", {"dedaDescription": true}],
  ["zp-3007209-33209", {}],
  ["deda-inv-1001044852", {"belt": true}],
  ["dd-wg1629440091", {"dedaDescription": true}],
  ["zp-3007211-33211", {}],
  ["dd-5001160c4300", {"dedaDescription": true}],
  ["dd-h4502b01016a0", {"dedaDescription": true}],
  ["deda-inv-612600020251", {"belt": true}],
  ["deda-inv-vg1038060024", {"belt": true}],
  ["dd-az1642430091", {"dedaDescription": true}],
  ["dd-az1642440021", {"dedaDescription": true}],
  ["dd-dz15221443020", {"dedaDescription": true}],
  ["dd-1b24950200131", {"dedaDescription": true}],
  ["dd-1b24950200132", {"dedaDescription": true}],
  ["dd-5001020a01", {"dedaDescription": true}],

  ["rl-35130010060p01", {"title": ["Ruili Air Dryer 35130010060P01", "Ruili Air Dryer Cartridge 35130010060P01"], "direction": true}],
  ["rl-16080030210", {"invalidMeta": true, "hideVehicle": "16x17x12", "title": ["Ruili Clutch Booster 16080030210", "Ruili Clutch Booster Φ90 16080030210"]}],
  ["rl-35150150310", {"footer": "40", "title": ["Ruili Four-circuit Valve 35150150310", "Ruili Four-Circuit Protection Valve 35150150310"]}],
  ["rl-35260140050", {"title": ["Ruili Hand Valve 35260140050", "Ruili Hand Brake Valve 35260140050"]}],
  ["rl-35260040310", {"title": ["Ruili Hand Valve 35260040310", "Ruili Trailer Hand Brake Valve 35260040310"]}],
  ["rl-35180190020", {"footer": "104", "title": ["Ruili Relay Valve 35180190020", "Ruili 4-Port Relay Valve 35180190020"]}],
  ["rl-35180190730", {"title": ["Ruili Relay Valve 35180190730", "Ruili Relay Valve with Push-In Fittings 35180190730"]}],
  ["rl-35193301060", {"title": ["Ruili Brake Chamber 35193301060", "Ruili T24 Front Brake Chamber 35193301060"]}],
  ["rl-35260051240", {"title": ["Ruili Hand Valve 35260051240", "Ruili Hand Brake Valve 35260051240"]}],
  ["rl-35150080390", {"invalidMeta": true, "title": ["Ruili Four-circuit Valve 35150080390", "Ruili Four-Circuit Protection Valve 35150080390"]}],
  ["rl-35180191390", {}],
  ["rl-35150080030", {"invalidMeta": true, "footer": "39", "title": ["Ruili Four-circuit Valve 35150080030", "Ruili Four-Circuit Protection Valve with Push-In Fittings 35150080030"]}],
  ["rl-35150080060", {"title": ["Ruili Four-circuit Valve 35150080060", "Ruili Four-Circuit Protection Valve 35150080060"]}],
  ["rl-35150150010", {"title": ["Ruili Four-circuit Valve 35150150010", "Ruili Four-Circuit Protection Valve 35150150010"]}],
  ["rl-35193300050", {"footer": "49", "title": ["Ruili Brake Chamber 35193300050", "Ruili T24 Front Brake Chamber 35193300050"]}],
  ["rl-35260020090", {"title": ["Ruili Hand Valve 35260020090", "Ruili 2-Port Hand Brake Valve 35260020090"]}],
  ["rl-35260051580", {"title": ["Ruili Hand Valve 35260051580", "Ruili Hand Brake Valve 35260051580"]}],
  ["rl-35193301170", {"title": ["Ruili Brake Chamber 35193301170", "Ruili T24 Front Brake Chamber, Left 35193301170"], "direction": true}],
  ["rl-35193301180", {"title": ["Ruili Brake Chamber 35193301180", "Ruili T24 Front Brake Chamber, Right 35193301180"], "direction": true}],
  ["rl-35160030010", {}],
  ["dd-1b24950201011", {"dedaDescription": true}],
  ["rl-35150060010", {"invalidMeta": true, "title": ["Ruili Four-circuit Valve 35150060010", "Ruili Four-Circuit Protection Valve 35150060010"]}],
  ["rl-35260030010", {"title": ["Ruili Hand Valve 35260030010", "Ruili Hand Brake Valve 35260030010"]}],
  ["rl-35180190030", {"title": ["Ruili Relay Valve 35180190030", "Ruili 4-Port Relay Valve 35180190030"]}],
  ["zp-32218-b50", {}],
  ["dd-2921010t38h0", {"dedaDescription": true}],
  ["rl-35260042220", {"title": ["Ruili Hand Valve 35260042220", "Ruili 2-Port Hand Brake Valve, Small Ports 35260042220"]}],
  ["dd-5001085c1102", {"dedaDescription": true}],
  ["rl-35260041870", {"title": ["Ruili Hand Valve 35260041870", "Ruili Hand Brake Valve 35260041870"]}],
  ["zp-12649-10", {}],
  ["dd-dz91319680001", {"dedaDescription": true}],
  ["dd-wg9114680004", {"dedaDescription": true}],
  ["dd-wg9725680014", {"dedaDescription": true}],
  ["dd-1122929200006", {"dedaDescription": true}],
  ["dd-2905501160", {"dedaDescription": true}],
  ["dd-5001150c1100", {"dedaDescription": true}],
  ["rl-35180010010", {"title": ["Ruili Relay Valve 35180010010", "Ruili 4-Port Relay Valve 35180010010"]}],
  ["rl-35180011150", {"footer": "106", "title": ["Ruili Relay Valve 35180011150", "Ruili 4-Port Relay Valve 35180011150"]}],
  ["dd-290501071a", {"dedaDescription": true}],
  ["dd-dz13241440150", {"dedaDescription": true}],
  ["dd-wg9100680001", {"dedaDescription": true}],
  ["dd-wg1642430283", {"dedaDescription": true}],
  ["dd-wg1642440088", {"dedaDescription": true}],
  ["dd-wg1642430385", {"dedaDescription": true}],
  ["wcyc-1001786151", {"title": ["多楔带", "Poly V Belt"], "translateName": "Poly V Belt"}],
  ["wcyc-1003188180", {"title": ["多楔带", "Poly V Belt"], "translateName": "Poly V Belt"}],
  ["wcyc-1000428205", {"title": ["机油滤清器滤芯", "Oil Filter Element"], "translateName": "Oil Filter Element", "tenPack": true}],
  ["wcyc-1010894164", {"title": ["多楔带", "Poly V Belt"], "translateName": "Poly V Belt"}],
  ["wcyc-612630060138", {"title": ["Oil-Gas Separator", "Oil-Gas Separator Filter Element"], "separator": true}],
  ["intercooler-assembly-dz97149531091", {"generic": true}],

  ["dd-5001020b85c01b", {"dedaDescription": true}],
  ["dd-5001025e18", {"dedaDescription": true}],
  ["dd-5001155c4300", {"dedaDescription": true}],
  ["dd-5001315e18", {"dedaDescription": true}],
  ["dd-5001320ca01c00b", {"dedaDescription": true}],
  ["dd-5001850025a", {"dedaDescription": true}],
  ["dd-81417226051", {"dedaDescription": true}],
  ["dd-dz14251430020", {"dedaDescription": true}],
  ["dd-dz15221440400", {"dedaDescription": true}],
  ["rl-16042430010", {"carton": "一箱20只", "hideVehicle": "27x13x8cm", "title": ["Ruili Clutch Master Cylinder 16042430010", "Ruili Plastic Clutch Master Cylinder 16042430010"]}],
  ["rl-16080010030", {"carton": "一箱6只", "hideVehicle": "28x16x10", "title": ["Ruili Clutch Booster 16080010030", "Ruili Clutch Booster Φ70 16080010030"]}],
  ["wcyc-1000753213", {"translateName": "Poly V Belt", "title": ["多楔带", "Poly V Belt"]}],
  ["rl-16042520710", {"carton": "一箱20只", "hideVehicle": "20x19x10cm", "title": ["Ruili Clutch Master Cylinder 16042520710", "Ruili Clutch Master Cylinder with Reservoir and Wiring 16042520710"]}],
  ["wcyc-1000424916", {"translateName": "Primary Fuel Filter Element", "title": ["燃油粗滤芯", "Primary Fuel Filter Element"]}],
  ["rl-35260040010", {"carton": "一箱10只", "title": ["Ruili Hand Valve 35260040010", "Ruili Small Hand Brake Valve 35260040010"]}],
  ["rl-35110480440", {"title": ["Ruili Air Dryer 35110480440", "Ruili Air Dryer with Four-Circuit Valve 35110480440"]}],
  ["rl-35110035440", {"title": ["Ruili Air Dryer 35110035440", "Ruili Air Dryer with Silencer 35110035440"]}],
  ["radiator-assembly-dz97259532005", {"generic": true}],
  ["radiator-assembly-dz97259532004", {"generic": true}],
  ["radiator-assembly-dz95259532212", {"generic": true}],
  ["radiator-assembly-dz95259532217", {"generic": true}],
  ["radiator-assembly-dz95259532231", {"generic": true}],
  ["radiator-assembly-dz96259532033", {"generic": true}],
  ["radiator-assembly-dz96259532035", {"generic": true}],
  ["radiator-assembly-dz96259532042", {"generic": true}],
  ["intercooler-assembly-sz953000833", {"generic": true}],
  ["radiator-assembly-dz95259532213", {"generic": true}],
  ["radiator-assembly-dz96259532032", {"generic": true}],
  ["intercooler-assembly-dz96259531033", {"generic": true}],
  ["intercooler-assembly-dz96259531030", {"generic": true}],
  ["intercooler-assembly-dz95259531501", {"generic": true}],
  ["rl-16080930100", {}],
  ["rl-16080900070", {"footer": "27", "invalidMeta": true}],
  ["rl-35110035610p01", {}],
  ["rl-16081020010", {"title": ["Ruili Clutch Booster 16081020010", "Ruili Clutch Booster Φ102 16081020010"]}],
  ["rl-16080420170", {"title": ["Ruili Clutch Booster 16080420170", "Ruili Clutch Booster Φ102 16080420170"]}],
  ["rl-16080800450", {"title": ["Ruili Clutch Booster 16080800450", "Ruili Clutch Booster Φ102, Large Mounting Holes 16080800450"], "invalidMeta": true}],
  ["rl-35260040530", {"title": ["Ruili Hand Valve 35260040530", "Ruili Hand Brake Valve 35260040530"]}],
  ["rl-35260041300", {"title": ["Ruili Hand Valve 35260041300", "Ruili Hand Brake Valve 35260041300"]}],
  ["rl-35260042950", {"title": ["Ruili Hand Valve 35260042950", "Ruili Hand Brake Valve 35260042950"]}],
  ["rl-35180020010", {"title": ["Ruili Relay Valve 35180020010", "Ruili 5-Port Relay Valve 35180020010"]}],
  ["rl-35180070150", {"title": ["Ruili Relay Valve 35180070150", "Ruili Relay Valve with Brake Light Switch, 3 Ports and 1 Plug 35180070150"]}],
  ["zp-3007115-33015", {}],
  ["rl-35150080010", {"title": ["Ruili Four-circuit Valve 35150080010", "Ruili Four-Circuit Protection Valve 35150080010"]}],
  ["dd-81417226052", {"dedaDescription": true}],
  ["dd-dz14251440020", {"dedaDescription": true}],
  ["dd-dz15221440300", {"dedaDescription": true}],
  ["rl-35190900400", {"title": ["Ruili Brake Chamber 35190900400", "Ruili T30 Front Brake Chamber 35190900400"]}],
  ["rl-35190101890", {"title": ["Ruili Brake Chamber 35190101890", "Ruili T24 Front Brake Chamber 35190101890"]}],
  ["rl-35260050420", {"title": ["Ruili Hand Valve 35260050420", "Ruili Hand Brake Valve with Downward Exhaust Pipe 35260050420"]}],

  ["dg-8pk1682hd", {}],
  ["dg-8pk1694hd", {}],
  ["dg-8pk1700hd", {}],
  ["dg-8pk1715hd", {}],
  ["dg-8pk1680hd", {}],
  ["dg-8pk1650hd", {"fit": ["徐工挖机", "XCMG excavators"]}],
  ["dg-8pk1653hd", {}],
  ["dg-8pk1665hd", {}],
  ["dg-8pk1920hd", {"fit": ["重汽国五", "SINOTRUK (China V)"]}],
  ["dg-7pk1853s", {}],
  ["dg-8pk1610hd", {}],
  ["dg-8pk1620hd", {"fit": ["玉柴4110发动机风扇皮带 国六 不挂压缩机", "Fan belt for Yuchai 4110 engine (China VI), without compressor drive"]}],
  ["dg-8pk1605hd", {"fit": ["东风康明斯发动机皮带", "Dongfeng Cummins engine belt"]}],
  ["dg-8pk1560hd", {}],
  ["dg-8pk1587hd", {}],
  ["dg-8pk1535hd", {"fit": ["康明斯240马力 6BT", "Cummins 6BT, 240 hp"]}],
  ["dg-8pk1537hd", {"fit": ["康明斯240马力 6BTAA", "Cummins 6BTAA, 240 hp"]}],
  ["dg-8pk1540hd", {"fit": ["康明斯风扇皮带", "Cummins fan belt"]}],
  ["dg-8pk1519hd", {}],
  ["dg-8pk1525hd", {}],
  ["dg-8pk1453hd", {"fit": ["潍柴", "Weichai"]}],
  ["dg-8pk1422hd", {"fit": ["锡柴", "Xichai"]}],
  ["dg-8pk1424hd", {"fit": ["潍柴", "Weichai"]}],
  ["dg-8pk1364hd", {"fit": ["玉柴", "Yuchai"]}],
  ["dg-8pk1282hd", {}],
  ["dg-8pk1260hd", {"fit": ["潍柴", "Weichai"]}],
  ["dg-8pk1115hd", {"fit": ["玉柴YC6K", "Yuchai YC6K"]}],
  ["dg-8pk870hd", {"fit": ["玉柴", "Yuchai"]}],
  ["dg-8pk760hd", {"fit": ["潍柴", "Weichai"]}],
  ["dg-8pk1479hd", {}],
  ["dg-8pk1490hd", {}],
  ["dg-8pk1460hd", {"fit": ["康明斯180马力发动机带", "Cummins 180 hp engine belt"]}],
  ["dg-8pk1440hd", {}],
  ["dg-8pk1417hd", {"fit": ["一汽解放 CA6DM3 12.5L", "FAW Jiefang CA6DM3 12.5 L"]}],
  ["dg-8pk1418hd", {"fit": ["康明斯160马力", "Cummins, 160 hp"]}],
  ["dg-8pk1425hd", {"fit": ["康明斯210马力发动机带", "Cummins 210 hp engine belt"]}],
  ["dg-8pk1435hd", {}],
  ["dg-8pk1410hd", {}],
  ["dg-7pk1576s", {}],
  ["dg-8pk1375hd", {}],
  ["dg-8pk1384hd", {"fit": ["东风商用", "Dongfeng Commercial Vehicles"]}],
  ["dg-8pk1390hd", {}],
  ["dg-8pk1340hd", {"fit": ["YC80 玉柴风扇皮带", "YC80 Yuchai fan belt"]}],
  ["dg-8pk1310hd", {}],
  ["dg-8pk1290hd", {}],
  ["dg-8pk1257hd", {}],
  ["dg-8pk1275hd", {}],
  ["dg-8pk1464hd", {}],
  ["dg-7pk1338s", {"fit": ["依维柯", "IVECO"]}],
  ["dg-8pk1175hd", {}],
  ["dg-8pk1180hd", {}],
  ["dg-8pk1200hd", {}],
  ["dg-8pk1143hd", {}],
  ["dg-8pk1160hd", {}],
  ["dg-8pk995hd", {}],
  ["dg-8pk893hd", {}],
  ["dg-6pk1130hd", {}],
  ["dg-8pk800hd", {}],
  ["dg-8pk807hd", {}],
  ["dg-5pk1190hd", {}],
  ["dg-8pk795hd", {}],
  ["dg-5pk1071hd", {}],
  ["dg-4pk829s", {}],
  ["rl-35260050410", {"title": ["Ruili Hand Valve 35260050410", "Ruili Hand Brake Valve, 3-Port 35260050410"], "carton": "一箱10只"}],
  ["wcyc-1002759970", {"title": ["自动张紧轮", "Weichai Automatic Belt Tensioner 1002759970"]}],
  ["rl-16080540130", {"vehicle": ["16x11.5x1", "欧曼5系", "欧曼5系"], "title": ["Ruili Clutch Booster 16080540130", "Ruili Clutch Booster, Φ100 16080540130"], "carton": "一箱6只"}],
  ["rl-35220040070", {"title": ["Ruili Trailer Valve 35220040070", "Ruili Trailer Valve with Restrictor, 6 Push-in Ports 35220040070"], "carton": "一箱10只"}],
  ["rl-16080801150", {"vehicle": ["39x14x12 cm", "德龙F3000", "德龙F3000"], "title": ["Ruili Clutch Booster 16080801150", "Ruili Clutch Booster, Φ102 16080801150"], "carton": "一箱6只"}],
  ["rl-35140130090", {"footer": "33", "title": ["Ruili Brake Valve 35140130090", "Ruili Brake Valve with Fittings 35140130090"], "carton": "一箱10只"}],
  ["rl-35260051210", {"title": ["Ruili Hand Valve 35260051210", "Ruili Hand Brake Valve, Side Exhaust 35260051210"], "carton": "一箱10只"}],
  ["rl-16080800010", {"vehicle": ["35x13x12cm", "德龙F2000", "德龙F2000"], "title": ["Ruili Clutch Booster 16080800010", "Ruili Clutch Booster, Φ102 16080800010"], "carton": "一箱6只"}],
  ["rl-16080800440", {"vehicle": ["39×14x12 cm", "豪沃（A7）（T1106可借用）", "豪沃 A7"], "title": ["Ruili Clutch Booster 16080800440", "Ruili Clutch Booster, Φ102 16080800440"], "carton": "一箱6只"}],
  ["deda-inv-610800060397", {}],
  ["rl-16080500500", {"vehicle": ["37x17x13cm", "德龙X3000", "德龙X3000"], "footer": "24", "carton": "一箱6只"}],
  ["rl-35110480280", {"title": ["Ruili Air Dryer 35110480280", "Ruili Air Dryer with Four-Circuit Valve and Sensor 35110480280"]}],
  ["rl-35110190270", {"title": ["Ruili Air Dryer 35110190270", "Ruili Electronically Controlled Air Dryer 35110190270"]}],
  ["rl-35110480080", {"title": ["Ruili Air Dryer 35110480080", "Ruili Air Dryer with Four-Circuit Valve and Pressure Limiting Valve 35110480080"]}],
  ["zp-210f52mf", {}],
  ["rl-35110072500", {"title": ["Ruili Air Dryer 35110072500", "Ruili Air Dryer with Four-Circuit Valve 35110072500"]}],
  ["rl-35110340380", {"title": ["Ruili Air Dryer 35110340380", "Ruili Air Dryer with Four-Circuit Valve 35110340380"]}],
  ["rl-35110480070", {"title": ["Ruili Air Dryer 35110480070", "Ruili Air Dryer with Four-Circuit Valve 35110480070"]}],
  ["zp-135f51mf", {}],
  ["zp-135f51mf-w120", {}],
  ["zp-120f41mf", {}],
  ["rl-35230010960", {}],
  ["zp-105f41mf", {}],
  ["rl-35220100050", {}],
  ["rl-35110084530", {"title": ["Ruili Air Dryer 35110084530", "Ruili Air Dryer with Four-Circuit Valve 35110084530"]}],
  ["rl-35309020400", {"title": ["Ruili Spring Brake Chamber 35309020400", "Ruili T24/24 Spring Brake Chamber, Long Push Rod 35309020400"]}],
  ["rl-35309020410", {"title": ["Ruili Spring Brake Chamber 35309020410", "Ruili T24/24 Spring Brake Chamber, Short Push Rod 35309020410"]}],
  ["rl-35260041590", {"title": ["Ruili Hand Valve 35260041590", "Ruili Hand Brake Valve 35260041590"]}],
  ["rl-35220040040", {"title": ["Ruili Trailer Valve 35220040040", "Ruili Trailer Valve with Restrictor, Small Port 35220040040"]}],
  ["rl-35140230150", {"title": ["Ruili Brake Valve 35140230150", "Ruili Brake Valve with Wiring 35140230150"]}],
  ["rl-35140044120", {"title": ["Ruili Brake Valve 35140044120", "Ruili Brake Valve, 8 Ports 35140044120"]}],
  ["rl-35140046010", {"title": ["Ruili Brake Valve 35140046010", "Ruili Brake Valve, 4 Ports and 4 Symmetrical Plugs 35140046010"]}],
  ["rl-35110040170", {}],
  ["rl-35110070610", {"title": ["Ruili Air Dryer 35110070610", "Ruili Air Dryer with Four-Circuit Valve 35110070610"]}],
  ["rl-35110073640p01", {"title": ["Ruili Air Dryer 35110073640P01", "Ruili Air Dryer with Four-Circuit Valve, M16 Push-in Fitting by Heater 35110073640P01"]}],
  ["rl-35220020030", {"title": ["Ruili Trailer Valve 35220020030", "Ruili Trailer Valve with Restrictor 35220020030"]}],
  ["rl-35130010060", {}],
  ["rl-35220040100c", {"footer": "110", "title": ["Ruili Trailer Valve 35220040100C", "Ruili Trailer Valve with Restrictor 35220040100C"]}],
  ["rl-35110040190", {}],
  ["rl-35110160320", {"footer": "45", "title": ["Ruili Air Dryer 35110160320", "Ruili Air Dryer Assembly 35110160320"]}],
  ["rl-35140046050", {"title": ["Ruili Brake Valve 35140046050", "Ruili 10-Port Brake Valve 35140046050"]}],
  ["rl-35140050020c", {}],
  ["rl-35140044090", {}],
  ["rl-35140190010", {"footer": "34", "title": ["Ruili Brake Valve 35140190010", "Ruili 5-Port Brake Valve 35140190010"]}],
  ["rl-35300101250", {"title": ["Ruili Spring Brake Chamber 35300101250", "Ruili T30/24 Spring Brake Chamber, Left 35300101250"], "direction": true}],
  ["rl-35300101260", {"title": ["Ruili Spring Brake Chamber 35300101260", "Ruili T30/24 Spring Brake Chamber, Right 35300101260"], "direction": true}],
  ["rl-35140046900", {}],
  ["rl-35110030060", {}],
  ["rl-35110030180", {"footer": "42"}],
  ["rl-35140043670", {"footer": "38", "title": ["Ruili Brake Valve 35140043670", "Ruili Single-Chamber Brake Valve 35140043670"]}],
  ["rl-35140050710", {"title": ["Ruili Brake Valve 35140050710", "Ruili 4-Port Brake Valve 35140050710"]}],
  ["rl-35140230010", {"title": ["Ruili Brake Valve 35140230010", "Ruili Brake Valve with Wiring 35140230010"]}],
  ["rl-35110040010", {}],
  ["rl-35110083680", {}],
  ["rl-35140010090", {"footer": "35", "title": ["Ruili Brake Valve 35140010090", "Ruili 8-Port Brake Valve 35140010090"]}],
  ["rl-35300101120", {"title": ["Ruili Spring Brake Chamber 35300101120", "Ruili T30/24 Spring Brake Chamber 35300101120"]}],
  ["rl-35190300170", {"title": ["Ruili Brake Chamber 35190300170", "Ruili T20 Front Brake Chamber, Left 35190300170"], "direction": true}],
  ["rl-35190300180", {"title": ["Ruili Brake Chamber 35190300180", "Ruili T20 Front Brake Chamber, Right 35190300180"], "direction": true}],
  ["rl-35140020000", {"title": ["Ruili Brake Valve 35140020000", "Ruili 8-Port Brake Valve 35140020000"]}],
  ["rl-35140050510", {"footer": "32", "title": ["Ruili Brake Valve 35140050510", "Ruili 6-Port Brake Valve 35140050510"]}],
  ["rl-35140047770", {"title": ["Ruili Brake Valve 35140047770", "Ruili 4-Port Brake Valve 35140047770"]}],
  ["rl-35140044500", {"footer": "31", "title": ["Ruili Brake Valve 35140044500", "Ruili 6-Port Brake Valve 35140044500"]}],
  ["rl-35180060010", {"title": ["Ruili Relay Valve 35180060010", "Ruili Differential Relay Valve 35180060010"]}],
  ["rl-35220040230", {"title": ["Ruili Trailer Valve 35220040230", "Ruili 6-Port Trailer Valve with Restrictor 35220040230"]}],
  ["rl-35260060060", {"title": ["Ruili Hand Valve 35260060060", "Ruili Hand Brake Valve 35260060060"]}],
  ["rl-35270050040", {"title": ["Ruili Relay Valve 35270050040", "Ruili 8-Port Aluminum Trailer Relay Valve 35270050040"]}],
  ["rl-35290030510", {"title": ["Ruili Condenser 35290030510", "Ruili Differential Pressure Condenser 35290030510"]}],
  ["zp-32314x3a", {}],
  ["rl-35140047860", {"title": ["Ruili Brake Valve 35140047860", "Ruili 4-Port Brake Valve 35140047860"]}],
  ["rl-35140040200", {"title": ["Ruili Brake Valve 35140040200", "Ruili 4-Port Brake Valve 35140040200"]}],
  ["rl-35150110010", {}],
  ["zp-32313x1", {}],
  ["rl-35180110010", {"title": ["Ruili Relay Valve 35180110010", "Ruili 6-Port Differential Relay Valve, Left 35180110010"]}],
  ["rl-35180191730", {}],
  ["rl-35140046320", {"title": ["Ruili Brake Valve 35140046320", "Ruili 6-Port Brake Valve 35140046320"]}],
  ["rl-35140230260", {"title": ["Ruili Brake Valve 35140230260", "Ruili 4-Port Brake Valve 35140230260"]}],
  ["rl-35180070040", {"footer": "103", "title": ["Ruili Relay Valve 35180070040", "Ruili Relay Valve, 3 Ports and 1 Plug 35180070040"]}],
  ["rl-35230010050", {}],
  ["rl-35230010180", {"footer": "109"}],
  ["rl-35270020010", {"title": ["Ruili Relay Valve 35270020010", "Ruili 9-Port Emergency Relay Valve 35270020010"]}],
  ["zp-30313-ya6", {}],
  ["rl-35140041370", {"title": ["Ruili Brake Valve 35140041370", "Ruili 4-Port Brake Valve 35140041370"]}],
  ["rl-35140230160", {"title": ["Ruili Brake Valve 35140230160", "Ruili 4-Port Brake Valve 35140230160"]}],
  ["rl-35190301100", {"title": ["Ruili Brake Chamber 35190301100", "Ruili T20 Front Brake Chamber 35190301100"]}],
  ["rl-35260050440", {"title": ["Ruili Hand Valve 35260050440", "Ruili Hand Brake Valve, 3 Push-in Ports 35260050440"]}],
  ["dd-5001500525", {}],
  ["rl-35140130080", {"title": ["Ruili Brake Valve 35140130080", "Ruili 4-Port Brake Valve 35140130080"]}],
  ["rl-35190301970", {"title": ["Ruili Brake Chamber 35190301970", "Ruili T20 Front Disc Brake Chamber, Left 35190301970"], "direction": true}],
  ["rl-35190301980", {"title": ["Ruili Brake Chamber 35190301980", "Ruili T20 Front Disc Brake Chamber, Right 35190301980"], "direction": true}],
  ["rl-35260040550", {"title": ["Ruili Hand Valve 35260040550", "Ruili Trailer Hand Brake Valve 35260040550"]}],
  ["rl-35260050350", {}],
  ["dd-h4502b01015a0", {"dedaDescription": true}],
  ["rl-35260020130", {}],
  ["rl-35190302380", {"title": ["Ruili Brake Chamber 35190302380", "Ruili T20 Front Brake Chamber, Left 35190302380"], "direction": true}],
  ["rl-35260090040", {}],
  ["rl-35180090130", {"title": ["Ruili Relay Valve 35180090130", "Ruili 5-Port Relay Valve 35180090130"]}],
  ["rl-35190100520", {"title": ["Ruili Brake Chamber 35190100520", "Ruili T24 Front Brake Chamber, Right 35190100520"], "direction": true}],
  ["rl-35260051740", {}],
  ["dd-5001175c4320", {"dedaDescription": true}],
  ["rl-35130170280", {}],
  ["rl-35140130040", {"title": ["Ruili Brake Valve 35140130040", "Ruili 4-Port Brake Valve 35140130040"]}],
  ["dd-wg1664430120", {"dedaDescription": true}],
  ["dd-wg1664440068", {"dedaDescription": true}],
  ["dd-wg16644402011", {"dedaDescription": true}],
  ["zp-32311x2a1", {}],
  ["lufeng-22001031", {}],
  ["lufeng-22001032", {}],
  ["rl-35190906200", {"title": ["Ruili Brake Chamber 35190906200", "Ruili T30 Front Brake Chamber 35190906200"]}],
  ["rl-35140041290", {"title": ["Ruili Brake Valve 35140041290", "Ruili 10-Port Brake Valve 35140041290"]}],
  ["rl-35140040130", {"title": ["Ruili Brake Valve 35140040130", "Ruili 8-Port Brake Valve 35140040130"]}],
  ["dd-5001025a1063c00c", {"dedaDescription": true}],
  ["rl-35190900220", {"footer": "48", "title": ["Ruili Brake Chamber 35190900220", "Ruili T30 Front Brake Chamber 35190900220"]}],
  ["rl-35190903570", {"title": ["Ruili Brake Chamber 35190903570", "Ruili T30 Front Brake Chamber 35190903570"]}],
  ["rl-35160900010", {}],
  ["rl-35191200070", {"title": ["Ruili Brake Chamber 35191200070", "Ruili T27 Front Brake Chamber, Right 35191200070"], "direction": true}],
  ["rl-35180010080", {"title": ["Ruili Relay Valve 35180010080", "Ruili 5-Port Relay Valve 35180010080"]}],
  ["rl-35190901050", {"title": ["Ruili Brake Chamber 35190901050", "Ruili T30 Front Brake Chamber 35190901050"]}],
  ["rl-35260010010", {"footer": "99"}],
  ["dd-5001315a1063c00", {"dedaDescription": true}],
  ["dd-az1642430086", {"dedaDescription": true}],
  ["dd-h4502a01030a0", {"dedaDescription": true}],
  ["rl-35260010190", {}],
  ["rl-35260051530", {"title": ["Ruili Hand Valve 35260051530", "Ruili Hand Brake Valve with Wiring 35260051530"]}],
  ["rl-35270010040", {"title": ["Ruili Relay Valve 35270010040", "Ruili Emergency Relay Valve, 5 Ports and 3 Plugs 35270010040"]}],
  ["rl-35190900990", {"title": ["Ruili Brake Chamber 35190900990", "Ruili T30 Front Brake Chamber 35190900990"]}],
  ["rl-35260043710", {"footer": "101"}],
  ["rl-35140040420", {"title": ["Ruili Brake Valve 35140040420", "Ruili 10-Port Brake Valve 35140040420"]}],
  ["rl-35140041390", {"title": ["Ruili Brake Valve 35140041390", "Ruili 6-Port Brake Valve 35140041390"]}],
  ["rl-35180440010", {"title": ["Ruili Relay Valve 35180440010", "Ruili 8-Port Relay Valve 35180440010"]}],
  ["dd-5001290b242", {"dedaDescription": true}],
  ["dd-5001510125", {"dedaDescription": true}],
  ["dd-5004510125", {"dedaDescription": true}],
  ["rl-35193304990", {"title": ["Ruili Brake Chamber 35193304990", "Ruili T24 Front Brake Chamber 35193304990"]}],
  ["rl-35150070490", {"title": ["Ruili Four-circuit Valve 35150070490", "Ruili Four-Circuit Protection Valve 35150070490"]}],
  ["rl-35260370020", {"title": ["Ruili Hand Valve 35260370020", "Ruili Parking Brake Hand Valve 35260370020"]}],
  ["rl-35180090040", {"title": ["Ruili Relay Valve 35180090040", "Ruili 6-Port Relay Valve 35180090040"]}],
  ["rl-35150080100", {"title": ["Ruili Four-circuit Valve 35150080100", "Ruili Four-Circuit Protection Valve 35150080100"]}],
])

export function reviewedTitle(slug: string, value: string) {
  const pair = reviewed.get(slug)?.title
  return pair && value === pair[0] ? pair[1] : value
}

export function quantityText(slug: string, moq: number) {
  return reviewed.has(slug) && Number(moq) === 1
    ? 'The minimum order quantity is 1 piece.'
    : `MOQ is ${moq} pcs.`
}

export function displayFields<T extends object>(slug: string, row: T, locale = ''): T {
  const rule = reviewed.get(slug)
  if (!rule) return row
  const out: Record<string, unknown> = { ...row } as Record<string, unknown>
  const en = locale === 'en'
  const { vehicle, fit, title } = rule
  if (vehicle && typeof out.vehicle_model === 'string' &&
      out.vehicle_model.trim().replace(/\s+/g, ' ') === vehicle[0] && out.truck_model === vehicle[1]) {
    out.vehicle_model = vehicle[2]
  }
  if (en && slug === 'rl-35110035610p01' && out.packaging === '一箱四只') out.packaging = '4 pcs/carton'
  if (rule.hideVehicle && out.vehicle_model === rule.hideVehicle) out.vehicle_model = null
  if (en && (rule.tenPack || slug === 'wcyc-1000424916') && out.packaging === '10 个/盒') out.packaging = '10 pcs/box'
  if (rule.carton && out.engine_model === rule.carton) out.engine_model = null
  if (en && fit && out.truck_model === fit[0]) out.truck_model = fit[1]
  if (en && out.packaging === '1 个/盒') out.packaging = '1 pc/box'
  if (en && out.packaging === '一箱两只') out.packaging = '2 pcs/carton'
  for (const field of ['name_zh', 'name_ru', 'truck_model', 'description_en', 'description_zh']) {
    const value = out[field]
    if (typeof value !== 'string') continue
    if (slug === 'rl-16080800440') {
      out[field] = value.replaceAll('豪沃（A7）（T1106可借用）',
        field === 'description_en' || (field === 'truck_model' && en) ? 'HOWO A7' : '豪沃 A7')
    }
    if (slug === 'deda-inv-610800060397') out[field] = value.replaceAll('自动涨紧轮', '自动张紧轮')
    if (slug === 'rl-35260043710' && field === 'name_zh' && value === '瑞立重汽王牌带线 35260043710') {
      out[field] = '瑞立重汽王牌带线手阀 35260043710'
    }
    if (rule.closeBracket && (field === 'name_zh' || field === 'description_zh')) {
      out[field] = value.replace(/散热器总成（945芯高(?=。|$)/, '散热器总成（945芯高）')
    }
    if (rule.belt && (field === 'name_zh' || field === 'description_zh')) {
      out[field] = value.replace(/多[挈锲]带/g, '多楔带')
    }
    // The two SHACMAN labels show CI-4 (capital I), not Cl-4.
    if ((slug === 'dd-oil-014' || slug === 'dd-oil-015') &&
        (field === 'name_zh' || field === 'description_en' || field === 'description_zh')) {
      out[field] = value.replace(/Cl-4(?= (?:15W-40|20W-50))/, 'CI-4')
    }
    if (slug === 'dd-oil-019' && field === 'description_en') {
      out[field] = value.replace('Diesel Engine Oil CK-4十万公里换油 10W-40 by 陕汽.',
        'Shaanxi Auto CK-4 10W-40 Diesel Engine Oil.')
    }
    if (field !== 'description_en') continue
    if (rule.separator) out[field] = value.replace('Oil-Gas Separator.', 'Oil-Gas Separator Filter Element.')
    if (rule.translateName && title) out[field] = value.replace(', ' + title[0] + ', ', ', ' + rule.translateName + ', ')
    if (rule.dedaDescription) out[field] = value.replace('Cab Shock Absorber by 德达, OE ', 'Cab Shock Absorber by DEDA, OE ')
    if (slug === 'wcyc-1002759970') out[field] = value.replace('自动张紧轮', 'Automatic Belt Tensioner')
    if (rule.direction && title && value.toLowerCase().startsWith(title[0].toLowerCase())) {
      out[field] = title[1] + value.slice(title[0].length)
    }
  }
  return { ...row, ...out }
}

const labels = new Map(Object.entries({
  零件名称: 'Part name', 包装: 'Packaging', 安装规格: 'Installation specifications', 原分类: 'Original category', 高: 'Height', 后轮轴承: 'Rear wheel bearing', '适用车型 内径': 'Vehicle fitment / inner diameter', 规格: 'Specification', 采购方式: 'Procurement method', 应用: 'Application', 适用机型: 'Engine application', 件类: 'Part type', 品牌: 'Brand', 型号: 'Model', 适用: 'Application', 图号: 'Drawing number',
  适用车型: 'Vehicle application', 产地: 'Origin', 参数: 'Parameters', 尺寸: 'Dimensions',
  系列: 'Series', 重量: 'Weight', 主机号: 'Original equipment reference', 原厂副厂: 'Part origin',
  瑞立老图号: 'Previous Ruili reference', 单位: 'Unit', 备注: 'Notes', 配件分级: 'Part grade',
  编号: 'Reference', 高容版: 'High-capacity version', '安时(AH)': 'Capacity (Ah)',
  '卡表(CCA)': 'CCA', 电池型号: 'Battery model', '电池毛重(KG)': 'Gross weight (kg)',
  最大尺寸长X宽X高MM: 'Maximum dimensions L × W × H (mm)', 内径: 'Inner diameter',
  外径: 'Outer diameter', 高度: 'Height', 前轮轴承: 'Front wheel bearing', 位置: 'Position',
}))

// Only exact display values from the first audited non-pool batch.
const outsideLabels = new Map<string, string>([
  ["origin", "Origin"],
  ["特征", "Features"],
  ["规格", "Specification"],
  ["quality_type", "Quality type"],
  ["商品编号", "Item code"],
  ["图库包装", "Packaging"],
  ["图库尺寸", "Dimensions"],
  ["图库实称重量kg", "Measured weight (kg)"],
  ["图号", "Drawing number"],
  ["件类", "Part type"],
  ["品牌", "Brand"],
  ["适用车型", "Vehicle application"],
  ["包装", "Packaging"],
  ["图库交叉号", "Cross-reference"],
  ["产地", "Origin"],
  ["单位", "Unit"],
  ["编号", "Reference"],
  ["原分类", "Original category"],
  ["车型/机型", "Vehicle / engine model"],
  ["备注", "Notes"],
  ["单个重量", "Unit weight"],
  ["商品编码", "Item code"],
])
const outsidePackaging = new Map<string, string>([
  ["一箱5只", "5 pcs/carton"],
  ["每盒三只", "3 pcs/box"],
  ["一箱3只", "3 pcs/carton"],
  ["每箱3只", "3 pcs/carton"],
  ["一盒1只", "1 pc/box"],
  ["一箱1只", "1 pc/carton"],
  ["一箱1套", "1 kit/carton"],
  ["一盒1套", "1 kit/box"],
])

export function displaySpecs(slug: string, locale: string, rows: string[][], engine: unknown) {
  const rule = reviewed.get(slug)
  if (!rule) return rows
  const result: string[][] = []
  const en = locale === 'en'
  for (const [key, raw] of rows) {
    if (slug === 'dd-tl-154' && key === '图库slug' && raw === 'WH-d4e76c7faa5a364a1cb28bb9') continue
    if (slug === 'dd-tl-107' && key === '商品编码原文' && raw === 'C2340可代替C2061') continue
    if (slug === 'dd-tl-086' && key === '商品编码原文' && raw === 'C812同XL1066Y(P4)') continue
    let value = rule.belt ? raw.replace(/多[挈锲]带/g, '多楔带') : raw
    if (slug === 'rl-35260051580' && key === '参数') value = raw.replace('（VOSS））', '（VOSS）')
    if (rule.closeBracket && key === '件类' && raw === '散热器总成（945芯高') value = raw + '）'
    if (rule.generic && key === '图片' && raw === '共用通用图 Bill批上站') {
      result.push(en ? ['Image', 'For illustration only'] : locale === 'ru' ? ['Фото', 'Для иллюстрации'] : ['图片', '通用示意图'])
      continue
    }
    if (slug === 'dd-5001315e18' && key === '产地' && raw === 'n南京正大') value = '南京正大'
    if (slug === 'rl-35260040010' && key === '主机号' && raw === '3517010-C0100,1315035300005,') value = raw.slice(0, -1)
    if ((rule.carton || rule.invalidMeta) && (
      (key === '原厂副厂' && /^false$/i.test(raw)) ||
      (key === '尺寸' && raw === '原厂') ||
      (key === '重量' && /^z?浙江瑞立kg$/.test(raw)) ||
      (key === '产地' && raw === '待核实') ||
      (key === '发动机' && raw === rule.carton)
    )) continue
    if (slug === 'deda-inv-610800060397' && key === '原分类' && raw === 'WP7发动机') continue
    if (slug === 'rl-35193304990' && key === '瑞立老图号' && raw === '无卡箍') {
      result.push(en ? ['Construction', 'Without clamp'] : locale === 'ru' ? ['Конструкция', 'Без хомута'] : ['结构说明', raw])
      continue
    }
    if (rule.footer && key === '参数') {
      value = raw.replace(`第 ${rule.footer} 页，共 280 页`, '').trim()
      if (!value) continue
    }
    if (slug === 'rl-35290030510' && key === '主机号' && raw === '3506500G16L0L，WG9000360569，') value = raw.slice(0, -1)
    if (en && (slug === 'dg-dasp2020' || slug === 'dg-dasp2006') && key === '件类' && value === '驾驶室减震器') value = 'Cab Shock Absorber'
    if (en && key === '件类' && value === '多楔带') value = 'Poly V Belt'
    if (en && key === '单位' && value === '个') value = 'pc'
    if ((slug === 'dd-oil-014' || slug === 'dd-oil-015') && key === '规格') {
      value = value.replace(/^Cl-4(?= (?:15W-40|20W-50)$)/, 'CI-4')
    }
    if (en && slug === 'dd-oil-019' && key === '规格' && value === 'CK-4十万公里换油 10W-40') {
      value = 'CK-4 10W-40 (listed oil change interval: 100,000 km)'
    }
    if (en && rule.firstBatch && slug.startsWith('dg-dp') && key === '件类' && value === '水泵') value = 'Water Pump'
    if (en && rule.firstBatch && slug.startsWith('dg-dasp') && key === '件类' && value === '驾驶室减震器') value = 'Cab Shock Absorber'
    if (en && slug === 'dg-dp2769' && key === '技术参数') {
      result.push(['Technical specifications', value])
      continue
    }
    if (rule.outside1 && en) {
      if (key === '图库包装') value = outsidePackaging.get(raw) ?? raw
      if (key === '单位' && raw === '根') value = 'pc'
      if (key === '原分类' && raw === '皮带') value = 'Belt'
      if (key === '原分类' && raw === '发动机附件') value = 'Engine accessories'
      if (key === 'origin' && raw === '浙江') value = 'Zhejiang'
      if (key === 'quality_type' && raw === '原厂') value = 'Original'
      result.push([outsideLabels.get(key) ?? key, value])
      continue
    }
    result.push([en ? labels.get(key) ?? key : key, value])
  }
  if (rule.carton && engine === rule.carton) {
    result.push(en ? ['Outer carton', rule.carton.slice(2, -1) + ' pcs/carton'] : ['外箱装量', rule.carton])
  }
  return result
}
