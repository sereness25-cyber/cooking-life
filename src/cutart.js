// ユーザーの「切ったあと」の絵の割り当て（ほかのファイルで食材や絵がそろったあと、いちばん最後に読む）
// 長ねぎの輪切り・小口切り、うに（ユーザーの絵）
CUT_SPR.negi = Object.assign({}, CUT_SPR.negi, { '輪切り': 'uv_negi_wa', '薄切り': 'uv_negi_wa' });
ING_SPR.uni = 'ut_uni';
// 野菜の切ったあと（ユーザーの絵：トマト・玉ねぎ・じゃがいも・キャベツ・きゅうり・レタス・ピーマン）
const _cutU = (id, m) => { CUT_SPR[id] = Object.assign({}, CUT_SPR[id] || {}, m); };
_cutU('tomato', { '千切り': 'uv_tm_sen', 'みじん切り': 'uv_tm_mince', '輪切り': 'uv_tm_wa', '細切り': 'uv_tm_hoso' });
_cutU('onion', { '輪切り': 'uv_onion_wa' });
_cutU('potato', { 'みじん切り': 'uv_potato_mince', '薄切り': 'uv_potato_usu', '輪切り': 'uv_potato_usu' });
_cutU('cabbage', { '薄切り': 'uv_cabbage_usu' });
_cutU('kyuri', { '千切り': 'uv_cuke_sen', 'みじん切り': 'uv_cuke_mince', '角切り': 'uv_cuke_mince', '細切り': 'uv_cuke_hoso' });
_cutU('lettuce', { '千切り': 'uv_lettuce_sen', 'みじん切り': 'uv_lettuce_mince', '薄切り': 'uv_lettuce_usu', '細切り': 'uv_lettuce_hoso' });
_cutU('piman', { '薄切り': 'uv_piman_usu' });
// 野菜2・魚介の切ったあと（ユーザーの絵）
{
  const V3 = k => 'uv3_' + k, SF = k => 'usf_' + k;
  const sen = '千切り', min = 'みじん切り', usu = '薄切り', wa = '輪切り', hoso = '細切り', bu = 'ぶつ切り', ka = '角切り', ok = '大きめの角切り', ki = '切り付け';
  const M = {
    hakusai: { [min]: V3('hakusai_mince'), [usu]: V3('hakusai_usu') },
    nasu: { [sen]: V3('nasu_sen'), [min]: V3('nasu_mince'), [hoso]: V3('nasu_hoso') },
    paprika: { [usu]: V3('papr_usu') }, paprika_y: { [usu]: V3('papy_usu') },
    zucchini: { [usu]: V3('zuc_usu'), [wa]: V3('zuc_usu'), [hoso]: V3('zuc_hoso') },
    broccoli: { [sen]: V3('bro_sen'), [min]: V3('bro_mince'), [usu]: V3('bro_usu'), [hoso]: V3('bro_hoso') },
    cauliflower: { [sen]: V3('cau_sen'), [min]: V3('cau_mince'), [usu]: V3('cau_usu'), [hoso]: V3('cau_hoso') },
    toumorokoshi: { [sen]: V3('corn_sen'), [min]: V3('corn_mince'), [usu]: V3('corn_usu'), [wa]: V3('corn_usu'), [hoso]: V3('corn_hoso') },
    spinach: { [min]: V3('spin_mince'), [usu]: V3('spin_usu'), [hoso]: V3('spin_hoso') },
    komatsuna: { [min]: V3('komatsu'), [usu]: V3('komatsu'), [hoso]: V3('komatsu') },
    kabocha: { [usu]: V3('kabo_usu'), [hoso]: V3('kabo_hoso') },
    fukinoto: { [usu]: V3('fuki_usu') },
    satsumaimo: { [sen]: V3('sat_sen'), [min]: V3('sat_mince'), [usu]: V3('sat_usu'), [wa]: V3('sat_usu'), [hoso]: V3('sat_hoso') },
    kabu: { [usu]: V3('kabu_usu') },
    avocado: { [usu]: V3('avo_usu'), [hoso]: V3('avo_hoso') },
    shrimp: { [bu]: SF('ebi_butsu'), [ka]: SF('ebi_kaku'), [ok]: SF('ebi_kaku'), [ki]: SF('ebi_kiri') },
    squid: { [bu]: SF('ika_butsu'), [ka]: SF('ika_butsu'), [ok]: SF('ika_butsu'), [ki]: SF('ika_kiri'), [usu]: SF('ika_wa'), [wa]: SF('ika_wa'), [hoso]: SF('ika_hoso') },
    salmon: { [bu]: SF('sake_butsu'), [ka]: SF('sake_kaku'), [ok]: SF('sake_butsu'), [ki]: SF('sake_kiri') },
    scallop: { [bu]: SF('hota_butsu'), [ka]: SF('hota_kaku'), [ok]: SF('hota_butsu'), [ki]: SF('hota_kiri') },
    tuna: { [bu]: SF('maguro_butsu'), [ka]: SF('maguro_kaku'), [ok]: SF('maguro_butsu'), [ki]: SF('maguro_kiri'), [hoso]: SF('maguro_hoso') },
    kani: { [bu]: SF('kani_butsu'), [ka]: SF('kani_kaku'), [ok]: SF('kani_butsu'), [ki]: SF('kani_kiri') },
    otoro: { [bu]: SF('otoro_butsu'), [ka]: SF('otoro_kaku'), [ok]: SF('otoro_butsu'), [ki]: SF('otoro_kiri') },
    chutoro: { [bu]: SF('chutoro_kaku'), [ka]: SF('chutoro_kaku'), [ok]: SF('chutoro_kaku'), [ki]: SF('chutoro_kiri') },
    octopus: { [bu]: SF('tako_butsu'), [ka]: SF('tako_ookaku'), [ok]: SF('tako_ookaku'), [ki]: SF('tako_kiri'), [hoso]: SF('tako_hoso') },
    mentaiko: { [bu]: SF('mentai_butsu'), [ka]: SF('mentai_kaku'), [ok]: SF('mentai_butsu'), [ki]: SF('mentai_kiri') },
    anago: { [bu]: SF('anago_butsu'), [ka]: SF('anago_kaku'), [ok]: SF('anago_butsu'), [ki]: SF('anago_kiri'), [hoso]: SF('anago_hoso') }
  };
  for (const [id, m] of Object.entries(M)) CUT_SPR[id] = Object.assign({}, CUT_SPR[id] || {}, m);
}
// 肉・加工品・チーズ・パン・豆腐・海藻・キノコ・香味野菜など、切ったあと（ユーザーの絵）
{
  const bu = 'ぶつ切り', ka = '角切り', ok = '大きめの角切り', usu = '薄切り', hoso = '細切り', sen = '千切り', wa = '輪切り', min = 'みじん切り', ki = '切り付け';
  const R4 = k => ({ [bu]: k + '1', [ok]: k + '1', [ka]: k + '2', [usu]: k + '3', [hoso]: k + '4' });
  const B4 = r => { const k = 'um2_b' + r + '_'; return { [bu]: k + '1', [ok]: k + '1', [ka]: k + '2', [usu]: k + '3', [hoso]: k + '4' }; };
  const G = {};
  const set = (ids, m) => { for (const id of ids) G[id] = Object.assign(G[id] || {}, m); };
  set(['pork', 'p_bara', 'p_tontoro'], R4('um1_pbara'));
  set(['p_loin', 'p_chuckloin', 'p_fillet', 'p_momo', 'p_ude', 'p_neck', 'p_spare'], R4('um1_ploin'));
  set(['chicken', 'c_momo', 'c_seseri', 'c_bonjiri', 'c_senaka'], R4('um1_cmomo'));
  set(['c_mune', 'c_sasami', 'c_yagen'], R4('um1_cmune'));
  set(['c_tebasaki', 'c_tebanaka', 'c_tebamoto', 'c_kawa'], R4('um1_cteba'));
  set(['bacon'], { [usu]: 'um1_bacon1', [hoso]: 'um1_bacon2', [sen]: 'um1_bacon2' });
  set(['ham'], { [usu]: 'um1_bacon3', [sen]: 'um1_bacon4', [hoso]: 'um1_bacon4' });
  set(['sausage'], { [bu]: 'um1_sausage1', [wa]: 'um1_sausage1', [ka]: 'um1_sausage2', [usu]: 'um1_sausage3' });
  set(['pepperoni'], { [usu]: 'um1_sausage4', [wa]: 'um1_sausage4' });
  set(['cheese'], { [bu]: 'um1_cheese1', [ka]: 'um1_cheese1', [ok]: 'um1_cheese1', [usu]: 'um1_cheese2', [hoso]: 'um1_cheese3' });
  set(['bread'], { [ok]: 'um1_r9_1', [bu]: 'um1_r9_1', [ka]: 'um1_r9_1', [usu]: 'um1_r9_2' });
  set(['baguette'], { [bu]: 'um1_r9_3', [usu]: 'um1_r9_3', [wa]: 'um1_r9_3' });
  set(['tofu'], { [ok]: 'um1_r9_4', [bu]: 'um1_r9_4', [ka]: 'um1_r9_4' });
  set(['aburaage'], { [bu]: 'um1_r9_5', [usu]: 'um1_r10_1' });
  set(['marron'], { [ka]: 'um1_r10_2', [bu]: 'um1_r10_2', [hoso]: 'um1_r10_3' });
  set(['nori'], { [usu]: 'um1_r10_4', [hoso]: 'um1_r10_5', [sen]: 'um1_r10_5' });
  set(['wakame'], { [usu]: 'um1_r10_6', [sen]: 'um1_r10_7' });
  set(['beef', 'b_sirloin', 'b_ribloin', 'b_ribcap'], B4(1));
  set(['b_shank', 'b_neck', 'b_momo', 'b_shintama', 'b_ude', 'b_suji', 'b_tail', 'b_rump'], B4(2));
  set(['wagyu', 'b_chuckloin', 'b_zabuton', 'b_misuji'], B4(3));
  set(['b_fillet', 'b_chateau'], B4(4));
  set(['b_tomosankaku', 'b_kainomi', 'b_ichibo'], B4(5));
  set(['b_tongue'], B4(6)); set(['b_harami', 'b_flank'], B4(7)); set(['b_bara', 'b_nakaochi'], B4(8));
  set(['b_senmai', 'b_mino', 'b_giara'], B4(9)); set(['b_horumon', 'w_beeffat', 'w_porkfat'], B4(10));
  const M3 = k => 'um3_' + k;
  set(['shiitake'], { [usu]: M3('shiitake_usu'), [ka]: M3('shiitake_kaku'), [bu]: M3('shiitake_kaku'), [ok]: M3('shiitake_kaku') });
  set(['shimeji'], { [bu]: M3('shimeji_butsu'), [ok]: M3('shimeji_butsu'), [usu]: M3('shimeji_2'), [hoso]: M3('shimeji_2') });
  set(['eringi'], { [usu]: M3('eringi_usu'), [ka]: M3('eringi_kaku'), [bu]: M3('eringi_butsu'), [ok]: M3('eringi_ookaku') });
  set(['enoki'], { [bu]: M3('enoki_1'), [ok]: M3('enoki_1'), [usu]: M3('enoki_2'), [hoso]: M3('enoki_2') });
  set(['maitake'], { [bu]: M3('maitake_butsu'), [ok]: M3('maitake_butsu'), [usu]: M3('maitake_hoso'), [hoso]: M3('maitake_hoso') });
  set(['mushroom'], { [usu]: M3('mush_usu'), [bu]: M3('mush_kaku'), [ka]: M3('mush_kaku'), [ok]: M3('mush_kaku') });
  set(['nameko'], { [bu]: M3('nameko_butsu'), [usu]: M3('nameko_2'), [hoso]: M3('nameko_2') });
  set(['garlic'], { [usu]: M3('garlic_usu'), [wa]: M3('garlic_usu'), [min]: M3('garlic_mince') });
  set(['ginger'], { [usu]: M3('ginger_usu'), [sen]: M3('ginger_sen'), [hoso]: M3('ginger_sen') });
  set(['unagi_mi'], { [bu]: M3('unagi_butsu'), [ka]: M3('unagi_kaku'), [ki]: M3('unagi_kiri') });
  set(['awabi'], { [ki]: M3('awabi_kiri'), [ka]: M3('awabi_kaku'), [bu]: M3('awabi_kaku'), [hoso]: M3('awabi_hoso') });
  set(['oyster'], { [bu]: M3('oyster_butsu'), [ka]: M3('oyster_2') });
  set(['tara_shirako', 's_shirako', 'fg_shirako'], { [bu]: M3('shirako'), [ka]: M3('shirako') });
  set(['fukahire'], { [bu]: M3('fukahire1'), [ki]: M3('fukahire1') });
  for (const [id, m] of Object.entries(G)) if (ING[id]) CUT_SPR[id] = Object.assign({}, CUT_SPR[id] || {}, m);
}
// 鶏・内臓・加工品・チーズ・果物・ハーブ・豆腐など、切ったあと（ユーザーの絵 4枚目）
{
  const bu = 'ぶつ切り', ka = '角切り', ok = '大きめの角切り', usu = '薄切り', hoso = '細切り', sen = '千切り', wa = '輪切り', min = 'みじん切り';
  const U = k => 'um4_' + k;
  const M = {
    c_sasami: { [bu]: U('sasami1'), [ok]: U('sasami1'), [ka]: U('sasami2'), [usu]: U('sasami3'), [hoso]: U('sasami4') },
    c_tebasaki: { [bu]: U('teba5'), [ok]: U('teba5') }, c_tebamoto: { [bu]: U('teba6'), [ok]: U('teba6') },
    c_liver: { [bu]: U('lv1'), [ka]: U('lv2') }, c_heart: { [bu]: U('ht1'), [ka]: U('ht2') }, c_sunagimo: { [bu]: U('sn1'), [ka]: U('sn2') },
    c_shiroliver: { [bu]: U('sl1'), [ka]: U('sl2') },
    ham: { [usu]: U('ham_usu'), [hoso]: U('ham_hoso'), [sen]: U('ham_hoso') },
    bacon: { [bu]: U('bacon_blk'), [ka]: U('bacon_kaku') },
    sausage: { [wa]: U('saus_wa'), [bu]: U('saus_wa'), [ka]: U('saus_kaku') },
    pepperoni: { [usu]: U('pep_usu'), [wa]: U('pep_usu'), [hoso]: U('pep_hoso'), [sen]: U('pep_hoso') },
    cheese: { [ka]: U('cheese_kaku'), [bu]: U('cheese_kaku'), [usu]: U('cheese_usu'), [hoso]: U('cheese_shred') },
    chocolate: { [bu]: U('choco_bu'), [ka]: U('choco_bu'), [hoso]: U('choco_kizami') },
    marron: { [bu]: U('marron_ball') },
    strawberry: { [usu]: U('ichigo_usu'), [ka]: U('ichigo_kaku'), [bu]: U('ichigo_kaku') },
    banana: { [usu]: U('banana_usu'), [wa]: U('banana_usu'), [bu]: U('banana_usu'), [ok]: U('banana_kaku'), [ka]: U('banana_kaku') },
    orange: { [bu]: U('orange_kushi'), [usu]: U('orange_kushi'), [ok]: U('orange_kaku'), [ka]: U('orange_kaku') },
    mango: { [usu]: U('mango_usu2'), [bu]: U('mango_usu2'), [ok]: U('mango_kaku'), [ka]: U('mango_kaku') },
    lemon: { [usu]: U('lemon_usu'), [wa]: U('lemon_usu'), [ok]: U('lemon_kaku'), [bu]: U('lemon_kaku') },
    lime: { [usu]: U('lime_usu'), [wa]: U('lime_usu'), [ok]: U('lime_kaku'), [bu]: U('lime_kaku') },
    basil: { [sen]: U('herb1'), [min]: U('herb1') }, parsley: { [min]: U('herb2'), [sen]: U('herb2') },
    mint: { [hoso]: U('herb3'), [sen]: U('herb3'), [min]: U('herb3') }, pakuchi: { [sen]: U('herb4'), [min]: U('herb4') },
    shiso: { [sen]: U('herb5') },
    tofu: { [ka]: U('tofu_kaku'), [usu]: U('tofu_usu'), [hoso]: U('tofu_usu') },
    aburaage: { [hoso]: U('age_hoso') }, nori: { [hoso]: U('nori_kizami'), [sen]: U('nori_kizami') }, wakame: { [sen]: U('wakame') },
    umeboshi: { [bu]: U('ume1'), [hoso]: U('ume2'), [usu]: U('ume1') }
  };
  for (const [id, m] of Object.entries(M)) if (ING[id]) CUT_SPR[id] = Object.assign({}, CUT_SPR[id] || {}, m);
}
// 魚介の部位・内臓など、切ったあと（ユーザーの絵 5枚目）
{
  const bu = 'ぶつ切り', ka = '角切り', ok = '大きめの角切り', usu = '薄切り', hoso = '細切り', wa = '輪切り', ki = '切り付け';
  const U = k => 'um5_' + k;
  const M = {
    n_sawara: { [bu]: U('r1_1'), [ka]: U('r1_1'), [ki]: U('r1_2') },
    t_chutoro: { [ka]: U('r1_3'), [bu]: U('r7_4') },
    tai_se: { [ki]: U('r1_4'), [ka]: U('r1_5'), [bu]: U('r1_5') }, tai_hara: { [ki]: U('r1_4'), [ka]: U('r1_5'), [bu]: U('r1_5') },
    n_hirame: { [ki]: U('r1_6') }, n_engawa: { [ki]: U('r1_7'), [hoso]: U('r1_7') },
    i_dou: { [usu]: U('r2_1'), [wa]: U('r2_1'), [ki]: U('r2_2'), [hoso]: U('r2_6'), [bu]: U('r2_3'), [ka]: U('r2_3') },
    i_engawa: { [usu]: U('r2_7'), [hoso]: U('r2_6'), [ki]: U('r2_7') },
    tako_ashi: { [usu]: U('r2_4'), [ki]: U('r2_4'), [bu]: U('r2_5') },
    k_leg: { [bu]: U('r3_1'), [ka]: U('r3_3'), [ki]: U('r3_6'), [hoso]: U('r3_2') }, k_tsume: { [bu]: U('r3_4') },
    k_kata: { [bu]: U('r3_5'), [ka]: U('r3_5') }, k_miso: { [bu]: U('r3_7') },
    h_kai: { [bu]: U('r4_1'), [ka]: U('r4_2') }, h_himo: { [bu]: U('r4_3') }, h_gonad: { [bu]: U('r4_4') },
    awabi: { [ki]: U('r4_5'), [ka]: U('r4_6') }, oyster: { [bu]: U('r4_7'), [ka]: U('r4_8') },
    unagi_mi: { [bu]: U('r5_1'), [ka]: U('r5_2'), [ki]: U('r5_3') }, unagi_kimo: { [bu]: U('r5_4') }, unagi_hone: { [bu]: U('r5_5') },
    mentaiko: { [bu]: U('r5_6'), [ka]: U('r5_7'), [hoso]: U('r5_8') },
    s_shirako: { [bu]: U('r6_3') }, fg_shirako: { [bu]: U('r6_3') }, tara_shirako: { [bu]: U('r6_3') },
    fukahire: { [bu]: U('r6_4'), [ki]: U('r6_5') }, tai_kabuto: { [bu]: U('r6_6') },
    t_akami: { [ki]: U('r7_1'), [ka]: U('r7_2'), [hoso]: U('r7_3'), [bu]: U('r7_6') }, t_otoro: { [ki]: U('r7_5') },
    t_nakaochi: { [bu]: U('r7_7'), [ka]: U('r7_7') },
    b_liver: { [bu]: U('r8_1'), [ka]: U('r8_2') }, b_heart: { [bu]: U('r8_3'), [ka]: U('r8_4') },
    b_mino: { [hoso]: U('r8_6') }, b_horumon: { [bu]: U('r8_7') }, w_porkfat: { [ka]: U('r8_8'), [ok]: U('r8_8') },
    p_liver: { [bu]: U('r9_1'), [ka]: U('r9_5') }, p_heart: { [bu]: U('r9_2'), [ka]: U('r9_4'), [hoso]: U('r9_3') },
    p_kobukuro: { [bu]: U('r9_6') }, p_gatsu: { [hoso]: U('r9_7') }, p_shiro: { [bu]: U('r9_8') }
  };
  for (const [id, m] of Object.entries(M)) if (ING[id]) CUT_SPR[id] = Object.assign({}, CUT_SPR[id] || {}, m);
}

// まだ絵がなかった丸ごとの食材（ユーザーの絵）
Object.assign(ING_SPR, { avocado: 'um6_avocado', moyashi: 'um6_moyashi', ikura: 'um6_ikura', tunacan: 'um6_tunacan' });

// ブリの切り付け（ユーザーの絵）
for (const id of ['n_buri', 'n_buri_hara']) if (ING[id]) CUT_SPR[id] = Object.assign({}, CUT_SPR[id] || {}, { '切り付け': 'um6_buri_kiri' });

// 鯛カマのぶつ切り（ユーザーの絵）
if (ING.tai_kama) CUT_SPR.tai_kama = Object.assign({}, CUT_SPR.tai_kama || {}, { 'ぶつ切り': 'um6_taikama_butsu', '角切り': 'um6_taikama_butsu' });

// ブリ・鯛・カツオの切ったあと（ユーザーの絵）
{
  const M = {
    n_buri: { 'ぶつ切り': 'um7_buri_butsu', '角切り': 'um7_buri_kaku' }, n_buri_hara: { 'ぶつ切り': 'um7_buri_butsu', '角切り': 'um7_buri_kaku' },
    tai_se: { '角切り': 'um7_tai_kaku', '切り付け': 'um7_tai_kiri' }, tai_hara: { '角切り': 'um7_tai_kaku', '切り付け': 'um7_tai_kiri' },
    n_katsuo: { 'ぶつ切り': 'um7_katsuo_butsu', '角切り': 'um7_katsuo_kaku', '切り付け': 'um7_katsuo_kiri', '細切り': 'um7_katsuo_hoso' }
  };
  for (const [id, m] of Object.entries(M)) if (ING[id]) CUT_SPR[id] = Object.assign({}, CUT_SPR[id] || {}, m);
}

// 大トロのぶつ切り・角切り（ユーザーの絵）
for (const id of ['otoro', 't_otoro']) if (ING[id]) CUT_SPR[id] = Object.assign({}, CUT_SPR[id] || {}, { 'ぶつ切り': 'um8_otoro_butsu', '角切り': 'um8_otoro_kaku' });

// 鯛のかぶとの切り付け・角切り、ホッケ（ユーザーの絵）
{
  const M = {
    tai_kabuto: { '切り付け': 'um9_taikama_kiri', '角切り': 'um9_taikama_kaku' },
    n_hokke: { '切り付け': 'um9_suzuki_kiri', '角切り': 'um9_suzuki_kaku', 'ぶつ切り': 'um9_suzuki_butsu' }
  };
  for (const [id, m] of Object.entries(M)) if (ING[id]) CUT_SPR[id] = Object.assign({}, CUT_SPR[id] || {}, m);
}

// ヒラメのえんがわ・さくのぶつ切り・角切り（ユーザーの絵）
{
  const M = {
    n_engawa: { 'ぶつ切り': 'um10_engawa_butsu', '角切り': 'um10_engawa_kaku' },
    n_hirame: { 'ぶつ切り': 'um10_hirame_butsu', '角切り': 'um10_hirame_kaku' }
  };
  for (const [id, m] of Object.entries(M)) if (ING[id]) CUT_SPR[id] = Object.assign({}, CUT_SPR[id] || {}, m);
}

// スズキ・イワシのぶつ切り・角切り・切り付け（ユーザーの絵）
{
  const M = {
    n_suzuki: { 'ぶつ切り': 'um11_suzuki_butsu', '角切り': 'um11_suzuki_kaku', '切り付け': 'um11_suzuki_kiri' },
    n_iwashi: { 'ぶつ切り': 'um11_iwashi_butsu', '角切り': 'um11_iwashi_kaku', '切り付け': 'um11_iwashi_kiri' }
  };
  for (const [id, m] of Object.entries(M)) if (ING[id]) CUT_SPR[id] = Object.assign({}, CUT_SPR[id] || {}, m);
}

// タラ・カレイ（ユーザーの絵）
{
  const M = {
    n_tara: { 'ぶつ切り': 'um12_tara_butsu', '角切り': 'um12_tara_kaku', '切り付け': 'um12_tara_kiri' },
    n_karei: { '角切り': 'um12_karei_kaku' }
  };
  for (const [id, m] of Object.entries(M)) if (ING[id]) CUT_SPR[id] = Object.assign({}, CUT_SPR[id] || {}, m);
}

// カレイ・メカジキ・真ダラの白子（ユーザーの絵）
{
  const M = {
    n_karei: { '切り付け': 'um13_karei_kiri', 'ぶつ切り': 'um13_karei_butsu' },
    n_mekajiki: { 'ぶつ切り': 'um13_kajiki_butsu', '角切り': 'um13_kajiki_kaku', '切り付け': 'um13_kajiki_kiri' },
    tara_shirako: { '切り付け': 'um13_shirako_kiri', '細切り': 'um13_shirako_hoso' }
  };
  for (const [id, m] of Object.entries(M)) if (ING[id]) CUT_SPR[id] = Object.assign({}, CUT_SPR[id] || {}, m);
}

// 馬肉（刺身用）（ユーザーの絵）
if (ING.g_horse) CUT_SPR.g_horse = Object.assign({}, CUT_SPR.g_horse || {}, { 'ぶつ切り': 'um14_horse_butsu', '大きめの角切り': 'um14_horse_butsu', '角切り': 'um14_horse_kaku', '薄切り': 'um14_horse_usu', '切り付け': 'um14_horse_usu', '細切り': 'um14_horse_hoso' });
// um15_：鹿モモ（ぶつ切り・角切り・薄切り・細切り）
{ const M = { g_deer_momo: { 'ぶつ切り': 'um15_deer_butsu', '大きめの角切り': 'um15_deer_butsu', '角切り': 'um15_deer_kaku', '薄切り': 'um15_deer_usu', '切り付け': 'um15_deer_usu', '細切り': 'um15_deer_hoso' } };
  for (const [id, m] of Object.entries(M)) if (ING[id]) CUT_SPR[id] = Object.assign({}, CUT_SPR[id] || {}, m); }
// um16_：鹿ロース（ぶつ切り・角切り・薄切り・細切り）
{ const M = { g_deer_loin: { 'ぶつ切り': 'um16_dl_butsu', '大きめの角切り': 'um16_dl_butsu', '角切り': 'um16_dl_kaku', '薄切り': 'um16_dl_usu', '切り付け': 'um16_dl_usu', '細切り': 'um16_dl_hoso' } };
  for (const [id, m] of Object.entries(M)) if (ING[id]) CUT_SPR[id] = Object.assign({}, CUT_SPR[id] || {}, m); }
// um17_：猪モモ（ぶつ切り・角切り・薄切り・細切り）
{ const M = { g_boar_momo: { 'ぶつ切り': 'um17_bm_butsu', '大きめの角切り': 'um17_bm_butsu', '角切り': 'um17_bm_kaku', '薄切り': 'um17_bm_usu', '切り付け': 'um17_bm_usu', '細切り': 'um17_bm_hoso' } };
  for (const [id, m] of Object.entries(M)) if (ING[id]) CUT_SPR[id] = Object.assign({}, CUT_SPR[id] || {}, m); }
// um18_：猪バラ（ぶつ切り・薄切り）
{ const M = { g_boar_bara: { 'ぶつ切り': 'um18_bb_butsu', '大きめの角切り': 'um18_bb_butsu', '薄切り': 'um18_bb_usu', '切り付け': 'um18_bb_usu' } };
  for (const [id, m] of Object.entries(M)) if (ING[id]) CUT_SPR[id] = Object.assign({}, CUT_SPR[id] || {}, m); }
// um19_：カンガルー肉（ぶつ切り・角切り・薄切り・細切り）
{ const M = { g_kangaroo: { 'ぶつ切り': 'um19_kg_butsu', '大きめの角切り': 'um19_kg_butsu', '角切り': 'um19_kg_kaku', '薄切り': 'um19_kg_usu', '切り付け': 'um19_kg_usu', '細切り': 'um19_kg_hoso' } };
  for (const [id, m] of Object.entries(M)) if (ING[id]) CUT_SPR[id] = Object.assign({}, CUT_SPR[id] || {}, m); }
// um20_：ダチョウ肉（ぶつ切り・角切り・薄切り・細切り）
{ const M = { g_ostrich: { 'ぶつ切り': 'um20_os_butsu', '大きめの角切り': 'um20_os_butsu', '角切り': 'um20_os_kaku', '薄切り': 'um20_os_usu', '切り付け': 'um20_os_usu', '細切り': 'um20_os_hoso' } };
  for (const [id, m] of Object.entries(M)) if (ING[id]) CUT_SPR[id] = Object.assign({}, CUT_SPR[id] || {}, m); }
// um21_：ワニ肉（ぶつ切り・角切り・薄切り）
{ const M = { g_croc: { 'ぶつ切り': 'um21_croc_butsu', '大きめの角切り': 'um21_croc_butsu', '角切り': 'um21_croc_butsu', '薄切り': 'um21_croc_usu', '切り付け': 'um21_croc_usu' } };
  for (const [id, m] of Object.entries(M)) if (ING[id]) CUT_SPR[id] = Object.assign({}, CUT_SPR[id] || {}, m); }
// um22_：ラム肩ロース（ぶつ切り・角切り・薄切り）
{ const M = { g_lamb: { 'ぶつ切り': 'um22_lamb_butsu', '大きめの角切り': 'um22_lamb_butsu', '角切り': 'um22_lamb_butsu', '薄切り': 'um22_lamb_usu', '切り付け': 'um22_lamb_usu' } };
  for (const [id, m] of Object.entries(M)) if (ING[id]) CUT_SPR[id] = Object.assign({}, CUT_SPR[id] || {}, m); }
// um23_：鴨ロース（ぶつ切り・角切り・薄切り）
{ const M = { g_duck: { 'ぶつ切り': 'um23_duck_butsu', '大きめの角切り': 'um23_duck_butsu', '角切り': 'um23_duck_butsu', '薄切り': 'um23_duck_usu', '切り付け': 'um23_duck_usu' } };
  for (const [id, m] of Object.entries(M)) if (ING[id]) CUT_SPR[id] = Object.assign({}, CUT_SPR[id] || {}, m); }
// um24_：ラムラック（骨付きロース。ぶつ切りは骨付き、薄切り・細切りは骨なし）
// um25_：ラムもも（ぶつ切り・角切り・薄切り・細切り）
{ const M = {
    g_lamb_rack: { 'ぶつ切り': 'um24_lrack_butsu', '大きめの角切り': 'um24_lrack_butsu', '角切り': 'um24_lrack_butsu', '薄切り': 'um24_lrack_usu', '切り付け': 'um24_lrack_usu', '細切り': 'um24_lrack_hoso' },
    g_lamb_leg: { 'ぶつ切り': 'um25_lleg_butsu', '大きめの角切り': 'um25_lleg_butsu', '角切り': 'um25_lleg_kaku', '薄切り': 'um25_lleg_usu', '切り付け': 'um25_lleg_usu', '細切り': 'um25_lleg_hoso' } };
  for (const [id, m] of Object.entries(M)) if (ING[id]) CUT_SPR[id] = Object.assign({}, CUT_SPR[id] || {}, m); }
// um26_：猪ロース（ぶつ切り・角切り・薄切り）
{ const M = { g_boar_loin: { 'ぶつ切り': 'um26_boar_butsu', '大きめの角切り': 'um26_boar_butsu', '角切り': 'um26_boar_butsu', '薄切り': 'um26_boar_usu', '切り付け': 'um26_boar_usu' } };
  for (const [id, m] of Object.entries(M)) if (ING[id]) CUT_SPR[id] = Object.assign({}, CUT_SPR[id] || {}, m); }
// um27_：鴨もも（ぶつ切り・角切り・薄切り・細切り）
{ const M = { g_duck_momo: { 'ぶつ切り': 'um27_dmomo_butsu', '大きめの角切り': 'um27_dmomo_butsu', '角切り': 'um27_dmomo_butsu', '薄切り': 'um27_dmomo_usu', '切り付け': 'um27_dmomo_usu', '細切り': 'um27_dmomo_hoso' } };
  for (const [id, m] of Object.entries(M)) if (ING[id]) CUT_SPR[id] = Object.assign({}, CUT_SPR[id] || {}, m); }
// um28_：ヤギ肉（ぶつ切り・角切り・薄切り・細切り）
{ const M = { g_goat: { 'ぶつ切り': 'um28_goat_butsu', '大きめの角切り': 'um28_goat_butsu', '角切り': 'um28_goat_kaku', '薄切り': 'um28_goat_usu', '切り付け': 'um28_goat_usu', '細切り': 'um28_goat_hoso' } };
  for (const [id, m] of Object.entries(M)) if (ING[id]) CUT_SPR[id] = Object.assign({}, CUT_SPR[id] || {}, m); }
// um29_：豚足（大きめの角切り・ぶつ切り［骨つき］・薄切り・細切り）
{ const M = { p_tonsoku: { 'ぶつ切り': 'um29_tons_butsu', '大きめの角切り': 'um29_tons_kaku', '角切り': 'um29_tons_kaku', '薄切り': 'um29_tons_usu', '切り付け': 'um29_tons_usu', '細切り': 'um29_tons_hoso' } };
  for (const [id, m] of Object.entries(M)) if (ING[id]) CUT_SPR[id] = Object.assign({}, CUT_SPR[id] || {}, m); }
// um30_：豚レバーの細切り・豚ガツのぶつ切りと角切り
{ const M = { p_liver: { '細切り': 'um30_liver_hoso' },
    p_gatsu: { 'ぶつ切り': 'um30_gatsu_butsu', '大きめの角切り': 'um30_gatsu_kaku', '角切り': 'um30_gatsu_kaku' } };
  for (const [id, m] of Object.entries(M)) if (ING[id]) CUT_SPR[id] = Object.assign({}, CUT_SPR[id] || {}, m); }
// um31_：豚コブクロ・豚シロの角切りと細切り
{ const M = { p_kobukuro: { '角切り': 'um31_kob_kaku', '大きめの角切り': 'um31_kob_kaku', '細切り': 'um31_kob_hoso' },
    p_shiro: { '角切り': 'um31_shiro_kaku', '大きめの角切り': 'um31_shiro_kaku', '細切り': 'um31_shiro_hoso' } };
  for (const [id, m] of Object.entries(M)) if (ING[id]) CUT_SPR[id] = Object.assign({}, CUT_SPR[id] || {}, m); }
// um32_：鶏レバー・砂肝・鶏ハツの細切り
{ const M = { c_liver: { '細切り': 'um32_cliver_hoso' }, c_sunagimo: { '細切り': 'um32_suna_hoso' }, c_heart: { '細切り': 'um32_cheart_hoso' } };
  for (const [id, m] of Object.entries(M)) if (ING[id]) CUT_SPR[id] = Object.assign({}, CUT_SPR[id] || {}, m); }
// um33_：鶏ミックス（内臓）のぶつ切り・角切り・細切り
{ const M = { c_mix: { 'ぶつ切り': 'um33_cmix_butsu', '角切り': 'um33_cmix_kaku', '大きめの角切り': 'um33_cmix_kaku', '細切り': 'um33_cmix_hoso' } };
  for (const [id, m] of Object.entries(M)) if (ING[id]) CUT_SPR[id] = Object.assign({}, CUT_SPR[id] || {}, m); }
// um34_：魚のアラのぶつ切り・角切り・切り付け
{ const M = { ara: { 'ぶつ切り': 'um34_ara_butsu', '角切り': 'um34_ara_kaku', '大きめの角切り': 'um34_ara_kaku', '薄切り': 'um34_ara_kiri', '切り付け': 'um34_ara_kiri' } };
  for (const [id, m] of Object.entries(M)) if (ING[id]) CUT_SPR[id] = Object.assign({}, CUT_SPR[id] || {}, m); }
// um35_：金目鯛（切り身）のぶつ切り・角切り・切り付け
{ const M = { kinmedai: { 'ぶつ切り': 'um35_kin_butsu', '角切り': 'um35_kin_kaku', '大きめの角切り': 'um35_kin_kaku', '薄切り': 'um35_kin_kiri', '切り付け': 'um35_kin_kiri' } };
  for (const [id, m] of Object.entries(M)) if (ING[id]) CUT_SPR[id] = Object.assign({}, CUT_SPR[id] || {}, m); }
// um36_：牡蠣の切り付け・いちごとライムの細切り
{ const M = { oyster: { '薄切り': 'um36_kaki_kiri', '切り付け': 'um36_kaki_kiri' }, strawberry: { '細切り': 'um36_ichigo_hoso' }, lime: { '細切り': 'um36_lime_hoso' } };
  for (const [id, m] of Object.entries(M)) if (ING[id]) CUT_SPR[id] = Object.assign({}, CUT_SPR[id] || {}, m); }
// um37_：中トロの切り付け・大トロのぶつ切りと角切り（前の絵から差しかえ。蛇腹も大トロの絵で切れるように）
{ const K = { '薄切り': 'um37_chu_kiri', '切り付け': 'um37_chu_kiri' }, O = { 'ぶつ切り': 'um37_oto_butsu', '角切り': 'um37_oto_kaku', '大きめの角切り': 'um37_oto_kaku' };
  const M = { chutoro: K, t_chutoro: K, otoro: O, t_otoro: O, t_jabara: O };
  for (const [id, m] of Object.entries(M)) if (ING[id]) CUT_SPR[id] = Object.assign({}, CUT_SPR[id] || {}, m); }
// um38_：マグロ中落ちの切り付け・細切り
{ const M = { t_nakaochi: { '薄切り': 'um38_naka_kiri', '切り付け': 'um38_naka_kiri', '細切り': 'um38_naka_hoso' } };
  for (const [id, m] of Object.entries(M)) if (ING[id]) CUT_SPR[id] = Object.assign({}, CUT_SPR[id] || {}, m); }
// um39_：マグロのカマのぶつ切り・角切り・切り付け
{ const M = { t_kama: { 'ぶつ切り': 'um39_kama_butsu', '角切り': 'um39_kama_kaku', '大きめの角切り': 'um39_kama_kaku', '薄切り': 'um39_kama_kiri', '切り付け': 'um39_kama_kiri' } };
  for (const [id, m] of Object.entries(M)) if (ING[id]) CUT_SPR[id] = Object.assign({}, CUT_SPR[id] || {}, m); }
// um40_：マグロ血合いのぶつ切り・角切り・切り付け・細切り
{ const M = { t_chiai: { 'ぶつ切り': 'um40_chiai_butsu', '角切り': 'um40_chiai_kaku', '大きめの角切り': 'um40_chiai_kaku', '薄切り': 'um40_chiai_kiri', '切り付け': 'um40_chiai_kiri', '細切り': 'um40_chiai_hoso' } };
  for (const [id, m] of Object.entries(M)) if (ING[id]) CUT_SPR[id] = Object.assign({}, CUT_SPR[id] || {}, m); }
// um41_：大トロ（蛇腹）のぶつ切り・角切り・切り付け（um37 の大トロの絵から差しかえ）
// um42_：マッシュルームの細切り・ふぐの身のぶつ切り・角切り・切り付け
{ const M = { t_jabara: { 'ぶつ切り': 'um41_jab_butsu', '角切り': 'um41_jab_kaku', '大きめの角切り': 'um41_jab_kaku', '薄切り': 'um41_jab_kiri', '切り付け': 'um41_jab_kiri' },
    mushroom: { '細切り': 'um42_mush_hoso' },
    fg_mi: { 'ぶつ切り': 'um42_fugu_butsu', '角切り': 'um42_fugu_kaku', '大きめの角切り': 'um42_fugu_kaku', '薄切り': 'um42_fugu_kiri', '切り付け': 'um42_fugu_kiri' } };
  for (const [id, m] of Object.entries(M)) if (ING[id]) CUT_SPR[id] = Object.assign({}, CUT_SPR[id] || {}, m); }
// um43_：ふぐのアラ・ふぐ皮・ふぐひれのぶつ切り・角切り・切り付け、ふぐ白子の切り付け・細切り
{ const B = p => ({ 'ぶつ切り': `um43_${p}_butsu`, '角切り': `um43_${p}_kaku`, '大きめの角切り': `um43_${p}_kaku`, '薄切り': `um43_${p}_kiri`, '切り付け': `um43_${p}_kiri` });
  const M = { fg_ara: B('fara'), fg_skin: B('fskin'), fg_hire: B('hire'), fg_shirako: { '薄切り': 'um43_shira_kiri', '切り付け': 'um43_shira_kiri', '細切り': 'um43_shira_hoso' } };
  for (const [id, m] of Object.entries(M)) if (ING[id]) CUT_SPR[id] = Object.assign({}, CUT_SPR[id] || {}, m); }
// um44_：牛レバー・牛ハツの薄切り・細切り
{ const M = { b_liver: { '薄切り': 'um44_blv_usu', '切り付け': 'um44_blv_usu', '細切り': 'um44_blv_hoso' },
    b_heart: { '薄切り': 'um44_bht_usu', '切り付け': 'um44_bht_usu', '細切り': 'um44_bht_hoso' } };
  for (const [id, m] of Object.entries(M)) if (ING[id]) CUT_SPR[id] = Object.assign({}, CUT_SPR[id] || {}, m); }
// um45_：鮭ハラス・鮭カマのぶつ切り・切り付け（角切りはぶつ切り、薄切りは切り付けの絵）
{ const B = p => ({ 'ぶつ切り': `um45_${p}_butsu`, '角切り': `um45_${p}_butsu`, '大きめの角切り': `um45_${p}_butsu`, '薄切り': `um45_${p}_kiri`, '切り付け': `um45_${p}_kiri` });
  const M = { s_harasu: B('shr'), s_kama: B('skm') };
  for (const [id, m] of Object.entries(M)) if (ING[id]) CUT_SPR[id] = Object.assign({}, CUT_SPR[id] || {}, m); }
// um46_：鮭の背身・鮭の頭（氷頭）のぶつ切り・切り付け（角切りはぶつ切り、薄切りは切り付けの絵）
{ const B = p => ({ 'ぶつ切り': `um46_${p}_butsu`, '角切り': `um46_${p}_butsu`, '大きめの角切り': `um46_${p}_butsu`, '薄切り': `um46_${p}_kiri`, '切り付け': `um46_${p}_kiri` });
  const M = { s_mi: B('smi'), s_head: B('shd') };
  for (const [id, m] of Object.entries(M)) if (ING[id]) CUT_SPR[id] = Object.assign({}, CUT_SPR[id] || {}, m); }
// um47_：鴨ロースを新しい絵に（ぶつ切り・角切り・薄切り・細切り）、鮭の白子の切り付け
{ const M = { g_duck: { 'ぶつ切り': 'um47_duck_butsu', '大きめの角切り': 'um47_duck_butsu', '角切り': 'um47_duck_kaku', '薄切り': 'um47_duck_usu', '切り付け': 'um47_duck_usu', '細切り': 'um47_duck_hoso' },
    s_shirako: { '薄切り': 'um47_sshira_kiri', '切り付け': 'um47_sshira_kiri' } };
  for (const [id, m] of Object.entries(M)) if (ING[id]) CUT_SPR[id] = Object.assign({}, CUT_SPR[id] || {}, m); }
// um48_：ゲソ（薄切り・細切り・切り付け）、イカワタ（薄切り・切り付け）
{ const M = { i_geso: { '薄切り': 'um48_geso_usu', '細切り': 'um48_geso_hoso', '切り付け': 'um48_geso_kiri' },
    i_wata: { '薄切り': 'um48_wata_usu', '切り付け': 'um48_wata_kiri' } };
  for (const [id, m] of Object.entries(M)) if (ING[id]) CUT_SPR[id] = Object.assign({}, CUT_SPR[id] || {}, m); }
// um49_：カニ爪（角切り・切り付け）、カニ肩肉（切り付け）、ホタテ貝柱（切り付け）、わかめ（薄切り）
{ const M = { k_tsume: { '角切り': 'um49_tsume_kaku', '大きめの角切り': 'um49_tsume_kaku', '薄切り': 'um49_tsume_kiri', '切り付け': 'um49_tsume_kiri' },
    k_kata: { '薄切り': 'um49_kata_kiri', '切り付け': 'um49_kata_kiri' },
    h_kai: { '薄切り': 'um49_hkai_kiri', '切り付け': 'um49_hkai_kiri' },
    wakame: { '薄切り': 'um49_wakame_usu', '千切り': 'um49_wakame_usu' } };
  for (const [id, m] of Object.entries(M)) if (ING[id]) CUT_SPR[id] = Object.assign({}, CUT_SPR[id] || {}, m); }
// um50_：タコの頭（薄切り・切り付け）、うなぎの肝・骨と頭（切り付け）、栗の甘露煮（薄切り）
{ const M = { tako_atama: { '薄切り': 'um50_tatama_usu', '切り付け': 'um50_tatama_kiri' },
    unagi_kimo: { '薄切り': 'um50_ukimo_kiri', '切り付け': 'um50_ukimo_kiri' },
    unagi_hone: { '薄切り': 'um50_uhone_kiri', '切り付け': 'um50_uhone_kiri' },
    marron: { '薄切り': 'um50_marron_usu' } };
  for (const [id, m] of Object.entries(M)) if (ING[id]) CUT_SPR[id] = Object.assign({}, CUT_SPR[id] || {}, m); }
// um51_：ホタテのヒモ・生殖巣（角切り・切り付け）
{ const M = { h_himo: { '角切り': 'um51_himo_kaku', '大きめの角切り': 'um51_himo_kaku', '薄切り': 'um51_himo_kiri', '切り付け': 'um51_himo_kiri' },
    h_gonad: { '角切り': 'um51_gonad_kaku', '大きめの角切り': 'um51_gonad_kaku', '薄切り': 'um51_gonad_kiri', '切り付け': 'um51_gonad_kiri' } };
  for (const [id, m] of Object.entries(M)) if (ING[id]) CUT_SPR[id] = Object.assign({}, CUT_SPR[id] || {}, m); }
// um52_：牛ロース（リブロース・サーロイン）の大きめの角切り・ぶつ切り・薄切り・細切り
{ const m = { '大きめの角切り': 'um52_loin_kaku', '角切り': 'um52_loin_kaku', 'ぶつ切り': 'um52_loin_butsu', '薄切り': 'um52_loin_usu', '細切り': 'um52_loin_hoso' };
  for (const id of ['b_ribloin', 'b_sirloin']) if (ING[id]) CUT_SPR[id] = Object.assign({}, CUT_SPR[id] || {}, m); }
// um53_：牛肩ブロック（牛ウデ）の大きめの角切り・ぶつ切り・薄切り・細切り
{ const m = { '大きめの角切り': 'um53_kata_kaku', '角切り': 'um53_kata_kaku', 'ぶつ切り': 'um53_kata_butsu', '薄切り': 'um53_kata_usu', '細切り': 'um53_kata_hoso' };
  if (ING.b_ude) CUT_SPR.b_ude = Object.assign({}, CUT_SPR.b_ude || {}, m); }
// um54_：牛モモブロックの大きめの角切り・ぶつ切り・薄切り・細切り
{ const m = { '大きめの角切り': 'um54_momo_kaku', '角切り': 'um54_momo_kaku', 'ぶつ切り': 'um54_momo_butsu', '薄切り': 'um54_momo_usu', '細切り': 'um54_momo_hoso' };
  if (ING.b_momo) CUT_SPR.b_momo = Object.assign({}, CUT_SPR.b_momo || {}, m); }
// um55_：牛バラブロックの大きめの角切り・ぶつ切り・薄切り・細切り
{ const m = { '大きめの角切り': 'um55_bara_kaku', '角切り': 'um55_bara_kaku', 'ぶつ切り': 'um55_bara_butsu', '薄切り': 'um55_bara_usu', '細切り': 'um55_bara_hoso' };
  if (ING.b_bara) CUT_SPR.b_bara = Object.assign({}, CUT_SPR.b_bara || {}, m); }
// um56_：豚半丸（ミニ枝肉）から切り出したモモ・ウデ・ネックの大きめの角切り・ぶつ切り・薄切り・細切り
{ const m = { '大きめの角切り': 'um56_phalf_kaku', '角切り': 'um56_phalf_kaku', 'ぶつ切り': 'um56_phalf_butsu', '薄切り': 'um56_phalf_usu', '細切り': 'um56_phalf_hoso' };
  for (const id of ['p_momo', 'p_ude', 'p_neck']) if (ING[id]) CUT_SPR[id] = Object.assign({}, CUT_SPR[id] || {}, m); }
// um57_：丸鶏（内臓付き）をそのまま切ったもの。むね・もも・皮・レバー・砂肝がまざる
{ const m = { '大きめの角切り': 'um57_chk_kaku', '角切り': 'um57_chk_kaku', 'ぶつ切り': 'um57_chk_butsu', '薄切り': 'um57_chk_usu', '細切り': 'um57_chk_hoso' };
  for (const id of ['chicken_full']) if (ING[id]) CUT_SPR[id] = Object.assign({}, CUT_SPR[id] || {}, m); }
// um58_：本マグロ腹かみブロックの大きめの角切り・ぶつ切り・薄切り・細切り
//  ブロックをそのまま切ったときは全部この絵。大トロ・中トロ・蛇腹は、前からある絵はそのままにして、絵がない（汎用の絵の）切り方にだけ使う
{ const m = { '大きめの角切り': 'um58_tbel_kaku', '角切り': 'um58_tbel_kaku', 'ぶつ切り': 'um58_tbel_butsu', '薄切り': 'um58_tbel_usu', '細切り': 'um58_tbel_hoso' };
  if (ING.tuna_belly) CUT_SPR.tuna_belly = Object.assign({}, CUT_SPR.tuna_belly || {}, m);
  for (const id of ['t_otoro', 't_jabara', 't_chutoro', 'otoro', 'chutoro']) if (ING[id]) { const c = CUT_SPR[id] = CUT_SPR[id] || {}; for (const k in m) if (!c[k] || c[k].startsWith('uc_')) c[k] = m[k]; } }
// um59_：鮭一尾から切り出した身の大きめの角切り・ぶつ切り・薄切り・細切り
//  一尾をそのまま切ったときは全部この絵。身（s_mi）は角切りがぶつ切りの絵だったので角切りもこの絵に。ほかは汎用の絵の切り方にだけ使う
{ const m = { '大きめの角切り': 'um59_sake_kaku', '角切り': 'um59_sake_kaku', 'ぶつ切り': 'um59_sake_butsu', '薄切り': 'um59_sake_usu', '細切り': 'um59_sake_hoso' };
  if (ING.salmon_whole) CUT_SPR.salmon_whole = Object.assign({}, CUT_SPR.salmon_whole || {}, m);
  if (ING.s_mi) Object.assign(CUT_SPR.s_mi = CUT_SPR.s_mi || {}, { '大きめの角切り': m['大きめの角切り'], '角切り': m['角切り'] });
  for (const id of ['salmon', 's_mi', 's_harasu', 's_kama']) if (ING[id]) { const c = CUT_SPR[id] = CUT_SPR[id] || {}; for (const k in m) if (!c[k] || c[k].startsWith('uc_')) c[k] = m[k]; } }
// um60_：とらふぐ一尾から切り出した身の大きめの角切り・ぶつ切り・薄切り・細切り
//  一尾をそのまま切ったときは全部この絵。ふぐの身は前からある絵はそのままにして、汎用の絵の切り方（細切り）にだけ使う
{ const m = { '大きめの角切り': 'um60_fugu_kaku', '角切り': 'um60_fugu_kaku', 'ぶつ切り': 'um60_fugu_butsu', '薄切り': 'um60_fugu_usu', '細切り': 'um60_fugu_hoso' };
  if (ING.fugu_whole) CUT_SPR.fugu_whole = Object.assign({}, CUT_SPR.fugu_whole || {}, m);
  for (const id of ['fg_mi']) if (ING[id]) { const c = CUT_SPR[id] = CUT_SPR[id] || {}; for (const k in m) if (!c[k] || c[k].startsWith('uc_')) c[k] = m[k]; } }
// um61_：ズワイガニ一杯（ボイル）からほぐした身の大きめの角切り・ぶつ切り・薄切り・細切り
//  一杯をそのまま切ったときは全部この絵。脚・爪・肩・カニの身は前からある絵はそのままにして、絵がない（汎用の絵の）切り方にだけ使う
{ const m = { '大きめの角切り': 'um61_kani_kaku', '角切り': 'um61_kani_kaku', 'ぶつ切り': 'um61_kani_butsu', '薄切り': 'um61_kani_usu', '細切り': 'um61_kani_hoso' };
  if (ING.crab_whole) CUT_SPR.crab_whole = Object.assign({}, CUT_SPR.crab_whole || {}, m);
  for (const id of ['k_leg', 'k_tsume', 'k_kata', 'kani']) if (ING[id]) { const c = CUT_SPR[id] = CUT_SPR[id] || {}; for (const k in m) if (!c[k] || c[k].startsWith('uc_')) c[k] = m[k]; } }
// um62_：スルメイカ一杯から切り出した大きめの角切り・ぶつ切り・薄切り・細切り
//  一杯をそのまま切ったときは全部この絵。胴とイカは角切りがぶつ切りの絵だったので角切りもこの絵に。ほかは絵がない（汎用の絵の）切り方にだけ使う
{ const m = { '大きめの角切り': 'um62_ika_kaku', '角切り': 'um62_ika_kaku', 'ぶつ切り': 'um62_ika_butsu', '薄切り': 'um62_ika_usu', '細切り': 'um62_ika_hoso' };
  if (ING.squid_whole) CUT_SPR.squid_whole = Object.assign({}, CUT_SPR.squid_whole || {}, m);
  for (const id of ['i_dou', 'squid']) if (ING[id]) Object.assign(CUT_SPR[id] = CUT_SPR[id] || {}, { '大きめの角切り': m['大きめの角切り'], '角切り': m['角切り'] });
  for (const id of ['i_dou', 'i_engawa', 'i_geso', 'squid']) if (ING[id]) { const c = CUT_SPR[id] = CUT_SPR[id] || {}; for (const k in m) if (!c[k] || c[k].startsWith('uc_')) c[k] = m[k]; } }
// um63_：殻付きホタテから外した身（貝柱・ヒモ・生殖巣）の大きめの角切り・ぶつ切り・薄切り・細切り
//  殻付きのままそのまま切ったときは全部この絵。貝柱とホタテは、絵がない（汎用の絵の）切り方にだけ使う。ホタテの大きめの角切りはぶつ切りの絵だったので替える
{ const m = { '大きめの角切り': 'um63_hota_kaku', '角切り': 'um63_hota_kaku', 'ぶつ切り': 'um63_hota_butsu', '薄切り': 'um63_hota_usu', '細切り': 'um63_hota_hoso' };
  if (ING.scallop_shell) CUT_SPR.scallop_shell = Object.assign({}, CUT_SPR.scallop_shell || {}, m);
  if (ING.scallop) CUT_SPR.scallop = Object.assign(CUT_SPR.scallop || {}, { '大きめの角切り': m['大きめの角切り'] });
  for (const id of ['h_kai', 'scallop']) if (ING[id]) { const c = CUT_SPR[id] = CUT_SPR[id] || {}; for (const k in m) if (!c[k] || c[k].startsWith('uc_')) c[k] = m[k]; } }
// um64_：ラム半丸から切り出した大きめの角切り・ぶつ切り・薄切り・細切り
//  半丸をそのまま切ったときは全部この絵。ラム肉は角切りがぶつ切りの絵だったので角切りもこの絵に、細切りも。ラムラック・ラムもも肉は前の絵のまま
{ const m = { '大きめの角切り': 'um64_lamb_kaku', '角切り': 'um64_lamb_kaku', 'ぶつ切り': 'um64_lamb_butsu', '薄切り': 'um64_lamb_usu', '細切り': 'um64_lamb_hoso' };
  if (ING.lamb_half) CUT_SPR.lamb_half = Object.assign({}, CUT_SPR.lamb_half || {}, m);
  if (ING.g_lamb) Object.assign(CUT_SPR.g_lamb = CUT_SPR.g_lamb || {}, { '大きめの角切り': m['大きめの角切り'], '角切り': m['角切り'] });
  for (const id of ['g_lamb']) if (ING[id]) { const c = CUT_SPR[id] = CUT_SPR[id] || {}; for (const k in m) if (!c[k] || c[k].startsWith('uc_')) c[k] = m[k]; } }
// um65_：エゾ鹿半丸から切り出した大きめの角切り・ぶつ切り・薄切り・細切り
//  半丸をそのまま切ったときと、絵がなかった鹿バラはこの絵。鹿ロース・鹿モモは前の絵のまま
{ const m = { '大きめの角切り': 'um65_deer_kaku', '角切り': 'um65_deer_kaku', 'ぶつ切り': 'um65_deer_butsu', '薄切り': 'um65_deer_usu', '細切り': 'um65_deer_hoso' };
  if (ING.deer_half) CUT_SPR.deer_half = Object.assign({}, CUT_SPR.deer_half || {}, m);
  for (const id of ['g_deer_bara']) if (ING[id]) { const c = CUT_SPR[id] = CUT_SPR[id] || {}; for (const k in m) if (!c[k] || c[k].startsWith('uc_')) c[k] = m[k]; } }
// um66_：猪半丸から切り出した大きめの角切り・ぶつ切り・薄切り・細切り
//  半丸をそのまま切ったときは全部この絵。猪ロース・猪バラは角切りがぶつ切りの絵だったので角切りもこの絵に、汎用の絵の切り方も。猪モモは前の絵のまま
{ const m = { '大きめの角切り': 'um66_boar_kaku', '角切り': 'um66_boar_kaku', 'ぶつ切り': 'um66_boar_butsu', '薄切り': 'um66_boar_usu', '細切り': 'um66_boar_hoso' };
  if (ING.boar_half) CUT_SPR.boar_half = Object.assign({}, CUT_SPR.boar_half || {}, m);
  for (const id of ['g_boar_loin', 'g_boar_bara']) if (ING[id]) Object.assign(CUT_SPR[id] = CUT_SPR[id] || {}, { '大きめの角切り': m['大きめの角切り'], '角切り': m['角切り'] });
  for (const id of ['g_boar_loin', 'g_boar_bara']) if (ING[id]) { const c = CUT_SPR[id] = CUT_SPR[id] || {}; for (const k in m) if (!c[k] || c[k].startsWith('uc_')) c[k] = m[k]; } }
// um67_：合鴨一羽から切り出した大きめの角切り・ぶつ切り・薄切り・細切り
//  一羽をそのまま切ったときは全部この絵。鴨肉・鴨モモは大きめの角切り（鴨モモは角切りも）がぶつ切りの絵だったのでこの絵に。ほかは前の絵のまま
{ const m = { '大きめの角切り': 'um67_duck_kaku', '角切り': 'um67_duck_kaku', 'ぶつ切り': 'um67_duck_butsu', '薄切り': 'um67_duck_usu', '細切り': 'um67_duck_hoso' };
  if (ING.duck_whole) CUT_SPR.duck_whole = Object.assign({}, CUT_SPR.duck_whole || {}, m);
  if (ING.g_duck) Object.assign(CUT_SPR.g_duck = CUT_SPR.g_duck || {}, { '大きめの角切り': m['大きめの角切り'] });
  if (ING.g_duck_momo) Object.assign(CUT_SPR.g_duck_momo = CUT_SPR.g_duck_momo || {}, { '大きめの角切り': m['大きめの角切り'], '角切り': m['角切り'] }); }
// um68_：マダコ一杯（生）から切り出した大きめの角切り・ぶつ切り・薄切り・細切り
//  一杯をそのまま切ったときは全部この絵。タコの頭・足・タコは、絵がない（汎用の絵の）切り方にだけ使う
{ const m = { '大きめの角切り': 'um68_tako_kaku', '角切り': 'um68_tako_kaku', 'ぶつ切り': 'um68_tako_butsu', '薄切り': 'um68_tako_usu', '細切り': 'um68_tako_hoso' };
  if (ING.tako_whole) CUT_SPR.tako_whole = Object.assign({}, CUT_SPR.tako_whole || {}, m);
  for (const id of ['tako_atama', 'tako_ashi', 'octopus']) if (ING[id]) { const c = CUT_SPR[id] = CUT_SPR[id] || {}; for (const k in m) if (!c[k] || c[k].startsWith('uc_')) c[k] = m[k]; } }
// um69_／um71_：真ダラ一尾から切り出した大きめの角切り・ぶつ切り・薄切り・細切り
//  一尾をそのまま切ったときはこの絵。タラの身は、絵がない（汎用の絵の）切り方にだけ使う
{ const m = { '大きめの角切り': 'um69_tara_kaku', '角切り': 'um69_tara_kaku', 'ぶつ切り': 'um71_tara_butsu', '薄切り': 'um69_tara_usu', '細切り': 'um69_tara_hoso' };
  if (ING.tara_whole) CUT_SPR.tara_whole = Object.assign({}, CUT_SPR.tara_whole || {}, m);
  for (const id of ['n_tara']) if (ING[id]) { const c = CUT_SPR[id] = CUT_SPR[id] || {}; for (const k in m) if (!c[k] || c[k].startsWith('uc_')) c[k] = m[k]; } }
// um70_：うなぎ（活・一尾）から切り出した大きめの角切り・ぶつ切り・薄切り・細切り
//  一尾をそのまま切ったときは全部この絵。うなぎの身は、絵がない（汎用の絵の）切り方にだけ使う
{ const m = { '大きめの角切り': 'um70_unagi_kaku', '角切り': 'um70_unagi_kaku', 'ぶつ切り': 'um70_unagi_butsu', '薄切り': 'um70_unagi_usu', '細切り': 'um70_unagi_hoso' };
  if (ING.unagi_whole) CUT_SPR.unagi_whole = Object.assign({}, CUT_SPR.unagi_whole || {}, m);
  for (const id of ['unagi_mi']) if (ING[id]) { const c = CUT_SPR[id] = CUT_SPR[id] || {}; for (const k in m) if (!c[k] || c[k].startsWith('uc_')) c[k] = m[k]; } }
// um72_：養殖ブリ一尾から切り出した大きめの角切り・ぶつ切り・薄切り・細切り
//  一尾をそのまま切ったときは全部この絵。ブリの身・カマ・ハラは、絵がない（汎用の絵の）切り方にだけ使う
{ const m = { '大きめの角切り': 'um72_buri_kaku', '角切り': 'um72_buri_kaku', 'ぶつ切り': 'um72_buri_butsu', '薄切り': 'um72_buri_usu', '細切り': 'um72_buri_hoso' };
  if (ING.buri_whole) CUT_SPR.buri_whole = Object.assign({}, CUT_SPR.buri_whole || {}, m);
  for (const id of ['n_buri', 'n_buri_kama', 'n_buri_hara']) if (ING[id]) { const c = CUT_SPR[id] = CUT_SPR[id] || {}; for (const k in m) if (!c[k] || c[k].startsWith('uc_')) c[k] = m[k]; } }
// um73_：マダイ一尾から切り出した大きめの角切り・ぶつ切り・薄切り・細切り
//  一尾をそのまま切ったときは全部この絵。背・腹・カマは、絵がない（汎用の絵の）切り方にだけ使う（カマの角切りはぶつ切りの絵だったので角切りの絵に）
{ const m = { '大きめの角切り': 'um73_tai_kaku', '角切り': 'um73_tai_kaku', 'ぶつ切り': 'um73_tai_butsu', '薄切り': 'um73_tai_usu', '細切り': 'um73_tai_hoso' };
  if (ING.tai_whole) CUT_SPR.tai_whole = Object.assign({}, CUT_SPR.tai_whole || {}, m);
  for (const id of ['tai_se', 'tai_hara', 'tai_kama']) if (ING[id]) { const c = CUT_SPR[id] = CUT_SPR[id] || {}; for (const k in m) if (!c[k] || c[k].startsWith('uc_')) c[k] = m[k]; }
  if (CUT_SPR.tai_kama) { CUT_SPR.tai_kama['角切り'] = 'um73_tai_kaku'; CUT_SPR.tai_kama['大きめの角切り'] = 'um73_tai_kaku'; } }
// um74_：ヒラメ一尾から切り出した大きめの角切り・ぶつ切り・薄切り・細切り
//  一尾をそのまま切ったときは全部この絵。ヒラメの身は、絵がない（汎用の絵の）切り方にだけ使う
{ const m = { '大きめの角切り': 'um74_hira_kaku', '角切り': 'um74_hira_kaku', 'ぶつ切り': 'um74_hira_butsu', '薄切り': 'um74_hira_usu', '細切り': 'um74_hira_hoso' };
  if (ING.hirame_whole) CUT_SPR.hirame_whole = Object.assign({}, CUT_SPR.hirame_whole || {}, m);
  for (const id of ['n_hirame']) if (ING[id]) { const c = CUT_SPR[id] = CUT_SPR[id] || {}; for (const k in m) if (!c[k] || c[k].startsWith('uc_')) c[k] = m[k]; } }
// 豚足は「半分」「3等分」「角切り」のどれも「大きめの角切り」になるので、大きく切ったもの（半分・3等分）は骨つきのぶつ切りの絵にする
{ const _psTons = pieceSprite;
  pieceSprite = function (p) {
    const r = _psTons.apply(this, arguments);
    if (r && r.key === 'um29_tons_kaku' && p && p.dims && Math.min(...p.dims) >= 45) return Object.assign({}, r, { key: 'um29_tons_butsu' });
    return r;
  }; }
