#!/usr/bin/env python3
"""Enrich v8/data/game_data.json with:
1. Troop Terrain Aptitudes (S/A/B/C for plain/forest/hill/river/sea/siege/yokai)
2. Troop Active Tactical Skills (Attack / Defense / Movement)
3. Expanded Taiko 5DX POIs (Towns, Ports, Ninja Villages, 7 Kouki Clan Strongholds, 8 Demon Castles)
4. Expanded Market Goods (10 authentic Taiko trade commodities)
"""
import json
import os

DATA_PATH = "/home/antigravity/tianxia-lizhi/v8/data/game_data.json"

with open(DATA_PATH, encoding="utf-8") as f:
    D = json.load(f)

def apt_for(t):
    cat = t["cat"]
    dom = t["domain"]
    tid = t["id"]
    # Defaults
    a = {"plain": "A", "forest": "B", "hill": "B", "river": "B", "sea": "C", "siege": "B", "yokai": "B"}
    if dom == "sea":
        a = {"plain": "C", "forest": "C", "hill": "C", "river": "A", "sea": "S", "siege": "B", "yokai": "B"}
        if tid in ("ship_tekkosen", "ship_turtle"):
            a["siege"] = "A"; a["yokai"] = "A"
        if tid == "kk_tide":
            a["plain"] = "B"; a["yokai"] = "S"; a["river"] = "S"
    elif cat in ("騎兵", "精銳騎"):
        a = {"plain": "S", "forest": "C", "hill": "B", "river": "C", "sea": "C", "siege": "C", "yokai": "B"}
        if tid in ("tk_xiliang", "akazonae", "tk_hcav"):
            a["hill"] = "A"
        if tid == "tk_baima" or cat == "弓騎":
            a["plain"] = "S"; a["hill"] = "A"; a["forest"] = "B"
    elif cat == "槍兵":
        a = {"plain": "S", "forest": "A", "hill": "A", "river": "A", "sea": "C", "siege": "B", "yokai": "B"}
    elif cat == "弓兵":
        a = {"plain": "A", "forest": "A", "hill": "S", "river": "B", "sea": "C", "siege": "A", "yokai": "B"}
    elif cat == "火器":
        a = {"plain": "S", "forest": "B", "hill": "A", "river": "B", "sea": "C", "siege": "A", "yokai": "A"}
    elif cat == "奇襲":
        a = {"plain": "A", "forest": "S", "hill": "S", "river": "A", "sea": "B", "siege": "A", "yokai": "A"}
    elif cat == "攻城":
        a = {"plain": "B", "forest": "C", "hill": "C", "river": "C", "sea": "C", "siege": "S", "yokai": "A"}
        if tid == "kk_breaker":
            a["plain"] = "A"; a["yokai"] = "S"
    elif cat == "術師":
        a = {"plain": "A", "forest": "A", "hill": "S", "river": "A", "sea": "B", "siege": "A", "yokai": "S"}
    elif cat == "退魔":
        a = {"plain": "S", "forest": "A", "hill": "A", "river": "A", "sea": "B", "siege": "A", "yokai": "S"}
    elif cat == "輔助":
        a = {"plain": "A", "forest": "A", "hill": "A", "river": "A", "sea": "B", "siege": "A", "yokai": "S"}
    elif tid == "tk_rattan":
        a = {"plain": "A", "forest": "S", "hill": "A", "river": "S", "sea": "B", "siege": "B", "yokai": "B"}
    elif tid == "tk_elephant":
        a = {"plain": "S", "forest": "S", "hill": "A", "river": "B", "sea": "C", "siege": "S", "yokai": "A"}
    elif tid in ("monk", "tk_xianzhen", "tk_shield"):
        a = {"plain": "A", "forest": "A", "hill": "A", "river": "B", "sea": "C", "siege": "A", "yokai": "A" if tid == "monk" else "B"}
    elif tid == "ronin":
        a = {"plain": "S", "forest": "A", "hill": "A", "river": "B", "sea": "B", "siege": "A", "yokai": "A"}
    return a

def skills_for(t):
    cat = t["cat"]
    dom = t["domain"]
    tid = t["id"]
    if dom == "sea":
        atk_s = {"name": "火船齊燒" if tid in ("ship_kobaya","ship_mengchong") else "艦砲轟擊", "sp": 18, "mult": 1.55, "fire": True, "desc": "順風引燃敵艦，威力×1.55"}
        def_s = {"name": "鐵甲防炎" if tid in ("ship_tekkosen","ship_turtle") else "船陣結舷", "sp": 14, "dmgCut": 0.45, "morale": 12, "desc": "減傷 45% 並穩住士氣 +12"}
        mov_s = {"name": "順風滿帆", "sp": 12, "movAdd": 2, "desc": "本回合移動力 +2，繞襲敵艦"}
        if tid == "kk_tide":
            atk_s = {"name": "破魔海潮", "sp": 18, "mult": 1.65, "fire": False, "desc": "水神巨浪破妖，對妖魔加成"}
    elif cat in ("騎兵", "精銳騎", "弓騎"):
        atk_s = {"name": "赤備突貫" if tid == "akazonae" else "虎豹衝鋒" if tid == "tk_hcav" else "騎兵突擊", "sp": 18, "mult": 1.6, "moraleDrop": 20, "desc": "猛烈衝鋒×1.6，削敵士氣-20"}
        def_s = {"name": "馬鎧護衛", "sp": 14, "dmgCut": 0.35, "morale": 10, "desc": "鐵騎收陣減傷 35%＋士氣+10"}
        mov_s = {"name": "疾風馳驅", "sp": 12, "movAdd": 2, "desc": "本回合移動力 +2（平原如飛）"}
    elif cat == "槍兵":
        atk_s = {"name": "槍衾連刺", "sp": 16, "mult": 1.5, "moraleDrop": 14, "desc": "長槍集刺×1.5，克制騎兵×1.8"}
        def_s = {"name": "長槍拒馬", "sp": 12, "dmgCut": 0.45, "morale": 12, "desc": "結槍陣減傷 45% 防突擊"}
        mov_s = {"name": "穩步壓陣", "sp": 10, "movAdd": 1, "desc": "移動力 +1 並回復士氣 +6"}
    elif cat in ("弓兵", "火器"):
        atk_s = {"name": "三段齊射" if "gun" in tid else "元戎連弩" if tid == "tk_crossbow" else "火箭齊鳴", "sp": 18, "mult": 1.6, "fire": cat == "弓兵" or tid == "horoku", "desc": "遠距爆發齊射×1.6"}
        def_s = {"name": "竹束盾陣", "sp": 12, "dmgCut": 0.4, "morale": 10, "desc": "展開遮箭盾減傷 40%"}
        mov_s = {"name": "游擊後撤", "sp": 12, "movAdd": 2, "desc": "本回合移動力 +2 拉開射距"}
    elif cat == "奇襲":
        atk_s = {"name": "影刃背刺", "sp": 16, "mult": 1.65, "moraleDrop": 18, "desc": "奇襲要害×1.65，大幅降士氣"}
        def_s = {"name": "煙幕遁身", "sp": 12, "dmgCut": 0.5, "morale": 8, "desc": "煙霧隱身本回合減傷 50%"}
        mov_s = {"name": "疾影瞬步", "sp": 10, "movAdd": 3, "desc": "本回合移動力 +3 無視地形"}
    elif cat == "攻城":
        atk_s = {"name": "破城轟擊", "sp": 18, "mult": 1.75, "siegeBonus": 1.5, "desc": "重擊敵軍或對城壁耐久×2.5"}
        def_s = {"name": "鐵盾掩體", "sp": 12, "dmgCut": 0.45, "morale": 10, "desc": "裝甲減傷 45% 抗箭櫓"}
        mov_s = {"name": "架橋推車", "sp": 12, "movAdd": 2, "desc": "本回合移動力 +2 逼近城門"}
    elif cat in ("術師", "退魔", "輔助"):
        atk_s = {"name": "破邪雷符" if dom != "sea" else "碎潮咒", "sp": 18, "mult": 1.7, "fire": tid == "kk_exorcist", "desc": "法術退魔×1.7（無視盾甲）"}
        def_s = {"name": "退魔結界", "sp": 14, "dmgCut": 0.45, "morale": 18, "desc": "靈符結界減傷 45%＋士氣+18"}
        mov_s = {"name": "神風符步", "sp": 10, "movAdd": 2, "desc": "本回合移動力 +2 靈活支援"}
    else:
        atk_s = {"name": "奮勇強襲", "sp": 16, "mult": 1.5, "moraleDrop": 14, "desc": "白刃猛攻×1.5，敵士氣-14"}
        def_s = {"name": "鐵壁固守", "sp": 12, "dmgCut": 0.45, "morale": 12, "desc": "固守減傷 45% 並穩士氣"}
        mov_s = {"name": "急行軍", "sp": 10, "movAdd": 2, "desc": "本回合移動力 +2"}
    return {"atk": atk_s, "def": def_s, "mov": mov_s}

for t in D["troops"]:
    t["apt"] = apt_for(t)
    t["skills"] = skills_for(t)

# Expanded Taiko 5DX World Map POIs (Towns, Ports, Ninja Villages, 7 Kouki Clan Bases, 8 Demon Castles)
D["pois"] = [
    # Major Towns (市集商業大町)
    {"id": "town_sakai", "name": "堺之町", "kind": "town", "land": "jp", "x": 1018, "y": 1058, "kuniId": 10, "spec": "南蠻鐵砲・自由商業都市"},
    {"id": "town_kyoto", "name": "京之町", "kind": "town", "land": "jp", "x": 1068, "y": 970, "kuniId": 8, "spec": "京都御所・茶屋・生絲"},
    {"id": "town_tsushima", "name": "津島町", "kind": "town", "land": "jp", "x": 1164, "y": 1008, "kuniId": 0, "spec": "尾張商港・熱鬧市集"},
    {"id": "town_hakata", "name": "博多町", "kind": "town", "land": "jp", "x": 438, "y": 1078, "kuniId": 7, "spec": "遣明貿易港・九州商都"},
    {"id": "town_atami", "name": "小田原町", "kind": "town", "land": "jp", "x": 1458, "y": 1020, "kuniId": 14, "spec": "關東第一城下市場"},
    {"id": "town_kanazawa", "name": "金澤町", "kind": "town", "land": "jp", "x": 1242, "y": 828, "kuniId": 11, "spec": "北陸工藝・加賀金箔"},
    # Ninja Villages (忍里)
    {"id": "ninja_iga", "name": "伊賀之里", "kind": "ninja", "land": "jp", "x": 1118, "y": 1022, "kuniId": 3, "spec": "伊賀上忍・可雇忍眾私兵"},
    {"id": "ninja_koga", "name": "甲賀之里", "kind": "ninja", "land": "jp", "x": 1138, "y": 976, "kuniId": 11, "spec": "甲賀藥師與暗殺密技"},
    # Naval Pirate Fortresses (水軍砦/港)
    {"id": "port_kuki", "name": "九鬼水軍砦", "kind": "port", "land": "jp", "x": 1165, "y": 1078, "kuniId": 3, "spec": "鐵甲船建造・東海制海"},
    {"id": "port_murakami", "name": "能島村上砦", "kind": "port", "land": "jp", "x": 792, "y": 1032, "kuniId": 6, "spec": "瀨戶內海最強海賊水軍"},
    {"id": "port_saika", "name": "雜賀眾砦", "kind": "port", "land": "jp", "x": 968, "y": 1142, "kuniId": 4, "spec": "紀伊鐵砲傭兵團"},
    # 7 Kouki Clan Strongholds (降鬼七家守護據點)
    {"id": "kk_base_hidou", "name": "緋燈本館", "kind": "clan", "clan": "hidou", "land": "jp", "x": 1222, "y": 958, "kuniId": 0, "spec": "緋燈家・退魔劍士本營"},
    {"id": "kk_base_shiodou", "name": "滄瀾燈砦", "kind": "clan", "clan": "shiodou", "land": "jp", "x": 890, "y": 1135, "kuniId": 6, "spec": "潮燈家・珊瑚潮窟水軍"},
    {"id": "kk_base_sakuraho", "name": "飛櫻千閣", "kind": "clan", "clan": "sakuraho", "land": "jp", "x": 1046, "y": 932, "kuniId": 8, "spec": "櫻穗家・百花淨化結界"},
    {"id": "kk_base_genfu", "name": "墨玄道院", "kind": "clan", "clan": "genfu", "land": "jp", "x": 1152, "y": 918, "kuniId": 11, "spec": "玄符家・九字封印符術"},
    {"id": "kk_base_endan", "name": "熔鐵鍛城", "kind": "clan", "clan": "endan", "land": "jp", "x": 1358, "y": 958, "kuniId": 12, "spec": "焰鍛家・特注神兵與大筒"},
    {"id": "kk_base_shimokage", "name": "寒月忍砦", "kind": "clan", "clan": "shimokage", "land": "jp", "x": 1320, "y": 822, "kuniId": 13, "spec": "霜影家・暗殺情報網"},
    {"id": "kk_base_tsukisuzu", "name": "殘月古社", "kind": "clan", "clan": "tsukisuzu", "land": "jp", "x": 1020, "y": 1085, "kuniId": 9, "spec": "月鈴家・靈藥還魂奧義"},
    # 8 Kouki Demon Castles & Mazes (降鬼一族妖魔城堡・迷宮)
    {"id": "fox_castle", "name": "狐火城", "kind": "demon", "boss": "yk_kyubi", "land": "jp", "x": 1265, "y": 878, "lv": 1, "reward": 650, "spec": "九尾妖狐王盤踞・ drops 靈珠/狐火符"},
    {"id": "oni_fort", "name": "鬼哭砦", "kind": "demon", "boss": "yk_shuten", "land": "jp", "x": 1098, "y": 904, "lv": 2, "reward": 950, "spec": "赤炎酒吞王據點・掉落破魔鬼角"},
    {"id": "eclipse_keep", "name": "蝕月天守", "kind": "demon", "boss": "yk_eclipse", "land": "jp", "x": 1495, "y": 838, "lv": 3, "reward": 1500, "spec": "蝕月大妖主城・終焉決戰地"},
    {"id": "shuten_gate", "name": "大江山鬼門", "kind": "demon", "boss": "yk_shuten_doji", "land": "jp", "x": 968, "y": 948, "lv": 3, "reward": 1800, "spec": "朱點童子詛咒源頭"},
    {"id": "torii_maze", "name": "鳥居千萬宮", "kind": "demon", "boss": "yk_kyubi", "land": "jp", "x": 850, "y": 965, "lv": 2, "reward": 1100, "spec": "降鬼名迷宮・千本紅鳥居妖陣"},
    {"id": "onsen_realm", "name": "七色溫泉妖界", "kind": "demon", "boss": "yk_bone", "land": "jp", "x": 665, "y": 1110, "lv": 1, "reward": 780, "spec": "降鬼百鬼祭溫泉迷宮"},
    {"id": "volcano_lair", "name": "赤焰熔岩鬼窟", "kind": "demon", "boss": "yk_shuten", "land": "jp", "x": 455, "y": 1315, "lv": 2, "reward": 1050, "spec": "薩摩火山深處炎鬼堡壘"},
    {"id": "ice_palace", "name": "霜月幽冥冰宮", "kind": "demon", "boss": "yk_eclipse", "land": "jp", "x": 1418, "y": 698, "lv": 3, "reward": 1600, "spec": "極北冰原蝕月眷屬魔城"},
    # China Demon & Major Market Towns
    {"id": "cn_town_luoyang", "name": "洛陽大市", "kind": "town", "land": "cn", "x": 1245, "y": 612, "kuniId": 23, "spec": "中原帝都・萬商雲集"},
    {"id": "cn_town_jianye", "name": "建業商港", "kind": "town", "land": "cn", "x": 1602, "y": 865, "kuniId": 59, "spec": "江東茶絲名港・樓船船廠"},
    {"id": "cn_town_chengdu", "name": "成都錦市", "kind": "town", "land": "cn", "x": 745, "y": 895, "kuniId": 16, "spec": "天府之國・蜀錦茶馬"},
    {"id": "cn_demon_huangjin", "name": "黃巾鬼道壇", "kind": "demon", "boss": "sk_019", "land": "cn", "x": 1378, "y": 512, "lv": 2, "reward": 980, "spec": "妖術雷法魔壇"},
    {"id": "cn_demon_wuling", "name": "南蠻萬毒寨", "kind": "demon", "boss": "yk_shuten", "land": "cn", "x": 960, "y": 1150, "lv": 2, "reward": 1150, "spec": "藤甲與南蠻象兵巢穴"},
]

# Expanded Taiko 5DX Market Trade Goods (10 commodities)
D["tradeGoods"] = [
    {"id": "rice", "name": "白米兵糧", "base": 45, "origin": "尾張/荊州"},
    {"id": "fish", "name": "海產乾貨", "base": 55, "origin": "博多/建業"},
    {"id": "sake", "name": "地酒清釀", "base": 68, "origin": "灘/洛陽"},
    {"id": "cloth", "name": "木棉染布", "base": 82, "origin": "三河/下邳"},
    {"id": "tea", "name": "名茶茶葉", "base": 98, "origin": "宇治/建業"},
    {"id": "silk", "name": "生絲織錦", "base": 128, "origin": "京都/成都"},
    {"id": "iron", "name": "玉鋼鐵砂", "base": 145, "origin": "堺/漢中"},
    {"id": "herb", "name": "靈草藥材", "base": 158, "origin": "大和/江陵"},
    {"id": "talisman", "name": "退魔符紙", "base": 175, "origin": "墨玄/泰山"},
    {"id": "spice", "name": "南蠻香料", "base": 225, "origin": "薩摩/番禺"},
]

with open(DATA_PATH, "w", encoding="utf-8") as f:
    json.dump(D, f, ensure_ascii=False, separators=(",", ":"))

print("Enriched:", DATA_PATH, os.path.getsize(DATA_PATH)//1024, "KB")
print("Troops enriched:", len(D["troops"]), "| POIs:", len(D["pois"]), "| Goods:", len(D["tradeGoods"]))
print("Sample troop:", json.dumps(D["troops"][3], ensure_ascii=False))
