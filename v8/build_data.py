#!/usr/bin/env python3
"""Build unified v8/data/game_data.json from v7/data, Drive CSV exports, and curated v8 expansions."""
import csv
import json
import os
import re

ROOT = "/home/antigravity/tianxia-lizhi"
V7_DATA = os.path.join(ROOT, "v7", "data")
SCRATCH = "/home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/6976907b-06c3-4995-a13b-23b60e433162/scratch"
OUT_FILE = os.path.join(ROOT, "v8", "data", "game_data.json")

def load_json(name):
    with open(os.path.join(V7_DATA, name), encoding="utf-8") as f:
        return json.load(f)

def norm_art(path):
    if not path:
        return None
    if path.startswith("http") or path.startswith("../") or path.startswith("./"):
        return path
    return "../" + path.lstrip("/")

# 1. Load v7 core datasets
chars_raw = load_json("characters.json")["characters"]
art_map = load_json("art_map.json")
temp_art = load_json("temp_art.json")["map"]
attack_manifest = load_json("attack_manifest.json")["entries"]
kuni_raw = load_json("v7_kuni.json")
worldmap = load_json("v7_worldmap.json")
items_raw = load_json("items.json")["items"]
weapon_types_raw = load_json("v7_weapon_types.json")["weapon_types"]
weapon_skills_raw = load_json("v7_weapon_skills.json")["weapon_skills"]
siege_maps_raw = load_json("v7_siege_maps.json")["maps"]
siege_tactics_raw = load_json("v7_siege_tactics.json")
events_raw = load_json("events.json")["events"]
endings_raw = load_json("endings.json")["endings"]

# 2. Load Drive Sangokushi 30 Signature Arts (tk_arts.csv)
tk_arts_by_char = {}
tk_arts_list = []
tk_arts_path = os.path.join(SCRATCH, "tk_arts.csv")
if os.path.exists(tk_arts_path):
    with open(tk_arts_path, encoding="utf-8-sig") as f:
        for row in csv.DictReader(f):
            who = (row.get("典型人物") or "").strip()
            art = {
                "name": row.get("技能名", "").strip(),
                "system": row.get("系統", "武技").strip(),
                "elem": row.get("屬性", "火").strip(),
                "tier": int(row.get("階級") or 5),
                "power": float(row.get("威力") or 2.5),
                "spCost": int(row.get("耗技力") or 24),
                "target": row.get("目標", "單體").strip(),
                "lore": row.get("史實典故一句", "").strip(),
                "effect": row.get("效果說明一句", "").strip(),
                "quote": row.get("台詞場面一句", "").strip(),
                "owner": who,
            }
            tk_arts_list.append(art)
            if who:
                tk_arts_by_char[who] = art

# Classic Sangokushi 5-10 stat overrides for major generals
SK_STATS = {
    "呂布": (88, 100, 26, 13, 18, 42),
    "關羽": (96, 97, 76, 62, 70, 93),
    "張飛": (85, 98, 30, 22, 24, 48),
    "趙雲": (92, 96, 76, 65, 72, 90),
    "馬超": (88, 97, 44, 28, 32, 82),
    "黃忠": (86, 93, 60, 52, 55, 78),
    "諸葛亮": (98, 38, 100, 99, 98, 94),
    "龐統": (80, 34, 97, 86, 84, 65),
    "曹操": (99, 72, 94, 96, 92, 97),
    "司馬懿": (98, 63, 96, 93, 86, 88),
    "郭嘉": (82, 15, 98, 86, 88, 86),
    "賈詡": (85, 48, 97, 85, 80, 62),
    "許褚": (65, 96, 36, 20, 25, 58),
    "典韋": (60, 95, 35, 22, 28, 62),
    "張遼": (94, 92, 78, 58, 68, 86),
    "周瑜": (97, 71, 96, 86, 90, 95),
    "陸遜": (96, 69, 95, 88, 86, 88),
    "呂蒙": (92, 81, 89, 78, 76, 82),
    "甘寧": (86, 94, 72, 42, 52, 70),
    "太史慈": (84, 93, 68, 55, 62, 78),
    "孫策": (92, 92, 72, 70, 74, 92),
    "劉備": (82, 73, 74, 78, 92, 99),
    "孫權": (86, 67, 80, 89, 88, 95),
    "夏侯惇": (88, 90, 58, 66, 60, 78),
    "夏侯淵": (86, 91, 56, 48, 50, 70),
    "姜維": (92, 89, 90, 68, 65, 82),
    "鄧艾": (93, 87, 89, 82, 72, 74),
    "華佗": (40, 25, 84, 72, 78, 88),
    "張角": (86, 35, 88, 70, 80, 90),
    "貂蟬": (28, 22, 78, 72, 92, 100),
}

# 3. Normalize existing 300 characters
characters = []
for c in chars_raw:
    cid = c["id"]
    name = c["name"]
    world = c.get("world") or ("三國" if cid.startswith("sk_") else "戰國")
    portrait = norm_art(art_map.get(cid) or temp_art.get(cid))
    has_video = cid in attack_manifest
    video_url = None
    if has_video:
        raw_v = attack_manifest[cid].get("video") if isinstance(attack_manifest[cid], dict) else None
        if raw_v and raw_v.startswith("atkv/"):
            video_url = "../assets/art2/" + raw_v
        elif raw_v:
            video_url = norm_art(raw_v)
        else:
            video_url = f"../assets/art2/atkv/{cid}.mp4"
    # Check stat override for major Three Kingdoms figures
    if name in SK_STATS:
        ld, pw, iq, po, di, ch = SK_STATS[name]
    else:
        ld = int(c.get("統御", 60))
        pw = int(c.get("武力", 60))
        iq = int(c.get("智力", 60))
        po = int(c.get("政治", 55))
        di = int(c.get("外交", 55))
        ch = int(c.get("魅力", 60))
    sig = c.get("招牌技") or {}
    if isinstance(sig, dict) and not sig.get("name") and name in tk_arts_by_char:
        a = tk_arts_by_char[name]
        sig = {
            "name": a["name"],
            "rarity": "UR",
            "elem": a["elem"],
            "system": a["system"],
            "power": a["power"],
            "spCost": a["spCost"],
            "target": a["target"],
            "效果": a["effect"],
            "lore": a["lore"],
            "quote": a["quote"],
        }
    elif name in tk_arts_by_char and world == "三國":
        a = tk_arts_by_char[name]
        sig = {
            "name": a["name"],
            "rarity": "UR",
            "elem": a["elem"],
            "system": a["system"],
            "power": a["power"],
            "spCost": a["spCost"],
            "target": a["target"],
            "效果": a["effect"],
            "lore": a["lore"],
            "quote": a["quote"],
        }
    characters.append({
        "id": cid,
        "name": name,
        "world": world,
        "tag": c.get("tag", ""),
        "home": c.get("初始據點", "清洲城" if world == "戰國" else "洛陽城"),
        "stats": {"ld": ld, "pw": pw, "iq": iq, "po": po, "di": di, "ch": ch},
        "skills": c.get("技藝熟練", {}),
        "sig": sig if isinstance(sig, dict) and sig.get("name") else None,
        "portrait": portrait,
        "video": video_url,
        "clan": None,
        "role": None,
    })

# 4. Add 20 Kouki Ichizoku 1+2 (降鬼一族 & 燈守七家 & 妖魔 Boss) characters
KOUKI_CLANS = [
    {"id": "hidou", "name": "緋燈家", "region": "青竹之森（本家）", "castle": "緋燈本館", "lord": "燈婆", "job": "退魔劍士", "crest": "../assets/art2/crest/crest_hidou.webp", "color": "#d94e34", "dip": "友好（本家）", "elem": "火", "art": "緋焰連星斬", "kuniIdx": 0},
    {"id": "shiodou", "name": "潮燈家", "region": "珊瑚潮窟", "castle": "滄瀾燈砦", "lord": "汐見蒼嵐", "job": "潮巫", "crest": "../assets/art2/crest/crest_shiodou.webp", "color": "#2b7de0", "dip": "友好", "elem": "水", "art": "萬頃碎潮槍", "kuniIdx": 6},
    {"id": "sakuraho", "name": "櫻穗家", "region": "落櫻靈原", "castle": "飛櫻千閣", "lord": "櫻守彌生", "job": "祭祀巫女", "crest": "../assets/art2/crest/crest_sakuraho.webp", "color": "#d96b96", "dip": "友好", "elem": "風", "art": "千櫻祈燈舞", "kuniIdx": 8},
    {"id": "genfu", "name": "玄符家", "region": "古根參道", "castle": "墨玄道院", "lord": "墨染道玄", "job": "陰陽符師", "crest": "../assets/art2/crest/crest_genfu.webp", "color": "#6f4ea8", "dip": "中立", "elem": "土", "art": "九星萬象符陣", "kuniIdx": 11},
    {"id": "endan", "name": "焰鍛家", "region": "赤焰谷", "castle": "熔鐵鍛城", "lord": "鍛冶烈山", "job": "靈具匠", "crest": "../assets/art2/crest/crest_endan.webp", "color": "#c9581a", "dip": "中立", "elem": "火", "art": "轟天裂甲錘", "kuniIdx": 12},
    {"id": "shimokage", "name": "霜影家", "region": "霜月原", "castle": "寒月忍砦", "lord": "雪見無月", "job": "影巫", "crest": "../assets/art2/crest/crest_shimokage.webp", "color": "#4f8fa8", "dip": "緊張", "elem": "水", "art": "凍月瞬影連殺", "kuniIdx": 13},
    {"id": "tsukisuzu", "name": "月鈴家", "region": "蝕月神殿外廊", "castle": "殘月古社", "lord": "望月紫苑", "job": "靈藥師", "crest": "../assets/art2/crest/crest_tsukisuzu.webp", "color": "#7b438f", "dip": "緊張", "elem": "風", "art": "殘月百草還魂香", "kuniIdx": 9},
]

KOUKI_CHARS = [
    # 8 main young heroes with Drive-downloaded portraits!
    ("kk_akane", "朱音", "緋燈家/退魔劍士", "緋燈本館", "hidou", "退魔劍士", (84, 90, 74, 62, 72, 88), "./assets/k_akane.webp", None, "緋焰連星斬", "火", "武技", 2.9, 22, "前排", "緋燈家秘傳連星火刃，對妖魔追加 45% 破魔傷害。", "「此燈不滅，百鬼莫敢越雷池！」"),
    ("kk_soma", "蒼真", "潮燈家/潮巫", "滄瀾燈砦", "shiodou", "潮巫", (86, 88, 78, 60, 70, 84), "./assets/k_soma.webp", None, "萬頃碎潮槍", "水", "武技", 2.8, 22, "前排", "長槍捲起東海濤浪貫穿敵陣前後列，附帶降防。", "「踏浪破潮，水神燈影隨吾鋒芒！」"),
    ("kk_aoi", "小葵", "櫻穗家/祭祀巫女", "飛櫻千閣", "sakuraho", "祭祀巫女", (72, 54, 90, 80, 92, 96), "./assets/k_aoi.webp", None, "千櫻祈燈舞", "風", "輔助", 2.6, 20, "我方全體", "淨化我方異常狀態並回復大量氣血與士氣。", "「願落櫻之光，守護眾生安寧。」"),
    ("kk_gen", "玄", "玄符家/陰陽符師", "墨玄道院", "genfu", "陰陽符師", (82, 52, 96, 86, 78, 76), "./assets/k_gen.webp", None, "九星萬象符陣", "土", "計略", 3.0, 26, "全體", "九字真言封鎖敵陣，全體法術重擊並高機率定身。", "「臨兵鬥者皆陣列在前——封！」"),
    ("kk_gou", "豪", "焰鍛家/靈具匠", "熔鐵鍛城", "endan", "靈具匠", (80, 95, 58, 70, 56, 72), "./assets/k_gou.webp", None, "轟天裂甲錘", "火", "武技", 3.1, 24, "單體", "百斤破魔巨鎚碎裂鐵甲與城門，附帶暈眩效果。", "「鐵與火都在吼叫，吃我這鎚！」"),
    ("kk_enmaru", "焰丸", "焰鍛家/大筒士", "熔鐵鍛城", "endan", "大筒士", (78, 86, 72, 62, 64, 74), "./assets/k_enmaru.webp", None, "連發轟炎砲", "火", "遠射", 2.9, 25, "全體", "焰鍛特注連裝大筒散射全體，對城壁與群敵倍增。", "「火藥裝填完畢，全彈齊射！」"),
    ("kk_kiba", "鐵牙", "霜影家/影巫", "寒月忍砦", "shimokage", "影巫", (79, 92, 82, 52, 50, 68), "./assets/k_kiba.webp", None, "凍月瞬影連殺", "水", "武技", 3.0, 24, "單體", "霜影瞬步繞背連斬，無視防禦並狙擊後列大將。", "「在你看清月影之前，勝負已定。」"),
    ("kk_iroha", "彩羽", "月鈴家/靈藥師", "殘月古社", "tsukisuzu", "靈藥師", (70, 58, 88, 78, 88, 92), "./assets/k_iroha.webp", None, "殘月百草還魂香", "風", "輔助", 2.7, 22, "我方全體", "解除蝕月毒咒、大幅回血並喚醒昏厥隊友。", "「月雖殘缺，藥香仍能喚回魂魄。」"),
    # 7 Clan Heads
    ("kk_tomoba", "燈婆", "緋燈家/家主/先祖守燈", "緋燈本館", "hidou", "退魔劍士", (88, 60, 94, 88, 84, 90), "../assets/art2/p/tomoba.webp", None, "祖燈萬焰破邪", "火", "計略", 2.9, 26, "全體", "喚起歷代守燈先祖火種，對妖魔系敵軍造成 1.6 倍傷害。", "「孩子們，別忘了古燈裡的先祖之光。」"),
    ("kk_soren", "汐見蒼嵐", "潮燈家/家主", "滄瀾燈砦", "shiodou", "潮巫", (91, 87, 79, 76, 80, 88), "../assets/art2/p/unit_umibozu.webp" if os.path.exists(ROOT+"/assets/art2/p/unit_umibozu.webp") else "../assets/art2/keeper/keeper_port_jp.webp", None, "怒海鎮潮破", "水", "武技", 2.9, 24, "全體", "東海潮湧壓制敵全體並提升我方水戰機動。", "「再大的黑潮，也衝不垮老夫的槍陣！」"),
    ("kk_yayoi", "櫻守彌生", "櫻穗家/家主", "飛櫻千閣", "sakuraho", "祭祀巫女", (83, 62, 91, 89, 94, 97), "../assets/art2/p/kagetsuki.webp", None, "百花結界・封櫻", "風", "輔助", 2.6, 22, "我方全體", "展開百花結界，全隊防禦與抗魔大幅提升 3 回合。", "「花瓣落處，皆為淨土。」"),
    ("kk_dogen", "墨染道玄", "玄符家/家主", "墨玄道院", "genfu", "陰陽符師", (88, 56, 98, 90, 74, 80), "../assets/art2/keeper/keeper_shrine_jp.webp", None, "太極破魔星軌", "土", "計略", 3.1, 28, "全體", "以古根星象封鎖敵軍計略並降攻防。", "「萬法歸宗，妖邪退散。」"),
    ("kk_retsuzan", "鍛冶烈山", "焰鍛家/家主", "熔鐵鍛城", "endan", "靈具匠", (86, 94, 68, 82, 66, 78), "../assets/art2/keeper/keeper_smithy_jp.webp", None, "火山熔鋼連擊", "火", "武技", 3.0, 25, "前排", "熔鋼重斬震碎護甲，對城防器械加成。", "「想拿神兵，先接老夫一鎚再說！」"),
    ("kk_mugetsu", "雪見無月", "霜影家/家主", "寒月忍砦", "shimokage", "影巫", (90, 91, 89, 72, 60, 82), "../assets/art2/p/tomoshibi_f.webp", None, "冰原暗刃・無痕", "水", "武技", 3.0, 24, "單體", "極寒暗影連刺，必中並附高機率爆擊。", "「黑夜就是霜影的主場。」"),
    ("kk_shion", "望月紫苑", "月鈴家/家主", "殘月古社", "tsukisuzu", "靈藥師", (85, 76, 89, 82, 79, 91), "../assets/art2/keeper/keeper_clinic_jp.webp", None, "紫月鈴音鎮魂", "風", "計略", 2.8, 24, "全體", "淨化敵方增益並同時治療我方傷勢。", "「就算左臂化作妖紋，我也絕不後退！」"),
    # 5 Great Demon Bosses (Oreshika 1+2 + v7 yokai)
    ("yk_shuten", "赤炎酒吞王", "妖魔/大江山鬼王", "鬼哭砦", None, "鬼王", (92, 97, 74, 40, 35, 86), "../assets/art2/p/bandit_jp.webp", "../assets/art2/atkv/yokai_oni_boss.mp4", "紅蓮鬼哭砸", "火", "武技", 3.2, 26, "全體", "大江山炎鬼之王怒槌大地，掀起灼燒炎浪。", "「凡人，連同你們的燈火一起燒成灰吧！」"),
    ("yk_kyubi", "九尾妖狐王", "妖魔/千年狐皇", "狐火城", None, "妖狐", (94, 78, 97, 65, 92, 99), "../assets/art2/p/diaochan.webp", "../assets/art2/atkv/yokai_fox_boss.mp4", "九尾魅惑妖炎", "火", "計略", 3.1, 26, "全體", "幻惑敵軍心智並施放妖狐紫炎。", "「呵呵，這點微光也想照破千年夜色？」"),
    ("yk_eclipse", "蝕月大妖", "妖魔/降鬼宿敵", "蝕月天守", None, "蝕月魔王", (99, 95, 98, 70, 50, 95), "../assets/art2/p/boss_eclipse.webp", None, "永夜蝕月吞世", "水", "計略", 3.4, 30, "全體", "黑月吞蝕戰場，全體重創並削弱士氣。", "「熄滅吧，凡俗最後一盞燈！」"),
    ("yk_shuten_doji", "朱點童子", "降鬼宿敵/詛咒元凶", "大江山鬼門", None, "咒王", (95, 92, 96, 60, 75, 90), "../assets/art2/p/boss_eclipse.webp", None, "短命血咒・紅月", "土", "計略", 3.2, 28, "全體", "古老降鬼血咒，令敵軍陷入衰老與灼燒。", "「兩年的燭火，燒盡你們整個家族！」"),
    ("yk_bone", "大江山骸將", "妖魔/黃泉先鋒", "鬼哭砦", None, "骸將", (86, 89, 68, 30, 25, 60), "../assets/art2/unit/u_yellowturban.webp", None, "黃泉斷骨槍", "土", "武技", 2.7, 20, "前排", "亡骸長槍穿刺前列並吸取少量生命。", "「還我頭顱……還我燈火……」"),
]

for cid, name, tag, home, clan, role, st, port, vid, sname, selem, ssys, spow, ssp, stgt, seff, squote in KOUKI_CHARS:
    ld, pw, iq, po, di, ch = st
    characters.append({
        "id": cid,
        "name": name,
        "world": "降鬼",
        "tag": tag,
        "home": home,
        "stats": {"ld": ld, "pw": pw, "iq": iq, "po": po, "di": di, "ch": ch},
        "skills": {
            "劍術": 75 if "劍" in role else 45,
            "槍術": 78 if "槍" in sname or "潮" in role else 40,
            "弓術": 55,
            "馬術": 45,
            "砲術": 82 if "大筒" in role else 35,
            "兵法": int((ld + iq) * 0.48),
            "算術": int(po * 0.8),
            "交涉": int(di * 0.85),
            "禮法": int(ch * 0.8),
            "醫術": 88 if "藥" in role or "巫女" in role else 35,
            "茶道": 55,
            "鍛冶": 90 if "靈具" in role else 30,
        },
        "sig": {
            "name": sname,
            "rarity": "SSR" if cid.startswith("yk_") else "UR",
            "elem": selem,
            "system": ssys,
            "power": spow,
            "spCost": ssp,
            "target": stgt,
            "效果": seff,
            "lore": f"降鬼一族・{tag} 專屬奧義。",
            "quote": squote,
        },
        "portrait": port,
        "video": vid,
        "clan": clan,
        "role": role,
    })

# 5. Calibrated Chinese map coordinates matching generated worldmap_cn.webp (2048x1536)
CN_COORDS = {
    "襄平": (1755, 235), "北平": (1475, 295), "南皮": (1480, 415), "鄴": (1325, 480),
    "晉陽": (1210, 430), "武威": (685, 455), "天水": (855, 620), "北海": (1625, 510),
    "濮陽": (1420, 560), "洛陽": (1210, 625), "長安": (1000, 650), "許昌": (1345, 705),
    "下邳": (1555, 705), "漢中": (925, 755), "宛": (1215, 765), "壽春": (1490, 815),
    "襄陽": (1205, 865), "建業": (1575, 875), "成都": (770, 910), "永安": (1045, 935),
    "江州": (920, 995), "江陵": (1200, 960), "柴桑": (1435, 975), "吳": (1665, 955),
    "長沙": (1305, 1075), "番禺": (1315, 1275),
}

kuni_list = []
for k in kuni_raw["kuni"]:
    kk = dict(k)
    if kk.get("land") == "cn" and kk["n"] in CN_COORDS:
        kk["x"], kk["y"] = CN_COORDS[kk["n"]]
    # Assign Kouki clan tag for JP regions
    for cl in KOUKI_CLANS:
        if kk.get("land") != "cn" and kk["i"] == cl["kuniIdx"]:
            kk["koukiClan"] = cl["id"]
    kk["agri"] = 50 + (kk["i"] * 7) % 35
    kk["comm"] = 45 + (kk["i"] * 11) % 40
    kk["order"] = 60 + (kk["i"] * 5) % 30
    kk["troops"] = 3000 + (kk["i"] * 450) % 4500
    kuni_list.append(kk)

# 6. Massive 36-Troop Library (戰國/太閣/烈風傳/革新 + 三國志5~10 + 水軍艦隊 + 降鬼一族)
TROOPS = [
    # --- 戰國／太閣／烈風傳／革新 陸軍 ---
    {"id": "ashigaru", "name": "足輕隊", "cat": "步兵", "world": "戰國", "domain": "land", "atk": 46, "def": 48, "mov": 3, "rng": 1, "fireRes": 0.9, "antiWall": 1.0, "antiYokai": 1.0, "cost": 120, "art": "../assets/art2/troop/troop_spear.webp", "note": "均衡基礎部隊，內政與築城皆可"},
    {"id": "spear", "name": "長槍隊", "cat": "槍兵", "world": "戰國", "domain": "land", "atk": 56, "def": 56, "mov": 3, "rng": 1, "fireRes": 0.95, "antiWall": 0.95, "antiYokai": 1.0, "cost": 180, "art": "../assets/art2/troop/troop_spear.webp", "note": "克制騎馬隊（+35%），擅長槍衾"},
    {"id": "cavalry", "name": "騎馬隊", "cat": "騎兵", "world": "戰國", "domain": "land", "atk": 68, "def": 48, "mov": 5, "rng": 1, "fireRes": 0.95, "antiWall": 0.75, "antiYokai": 1.0, "cost": 260, "art": "../assets/art2/troop/troop_horse.webp", "note": "高速突擊克制弓與鐵砲（+30%）"},
    {"id": "akazonae", "name": "武田赤備", "cat": "精銳騎", "world": "戰國", "domain": "land", "atk": 84, "def": 64, "mov": 5, "rng": 1, "fireRes": 1.0, "antiWall": 0.85, "antiYokai": 1.1, "cost": 420, "art": "../assets/art2/troop/troop_horse.webp", "note": "烈風傳/革新最強衝鋒騎兵，士氣震撼"},
    {"id": "bow", "name": "弓足輕", "cat": "弓兵", "world": "戰國", "domain": "land", "atk": 54, "def": 38, "mov": 3, "rng": 3, "fireRes": 0.85, "antiWall": 0.8, "antiYokai": 1.0, "cost": 190, "art": "../assets/art2/troop/troop_bow.webp", "note": "遠距齊射，可發動火箭引燃敵陣"},
    {"id": "gun", "name": "鐵砲隊", "cat": "火器", "world": "戰國", "domain": "land", "atk": 76, "def": 36, "mov": 3, "rng": 3, "fireRes": 0.9, "antiWall": 1.1, "antiYokai": 1.15, "cost": 320, "art": "../assets/art2/troop/troop_gun.webp", "note": "破甲極強克重甲／藤甲，雨天降威"},
    {"id": "kiba_gun", "name": "騎鐵隊", "cat": "精銳騎", "world": "戰國", "domain": "land", "atk": 82, "def": 46, "mov": 5, "rng": 2, "fireRes": 0.95, "antiWall": 0.95, "antiYokai": 1.15, "cost": 440, "art": "../assets/art2/troop/troop_gun.webp", "note": "太閣5DX/革新絕活：機動力＋火槍齊射"},
    {"id": "ronin", "name": "浪人隊", "cat": "步兵", "world": "戰國", "domain": "land", "atk": 62, "def": 44, "mov": 4, "rng": 1, "fireRes": 0.95, "antiWall": 1.0, "antiYokai": 1.1, "cost": 200, "art": "../assets/art2/troop/troop_ronin.webp", "note": "高白刃攻擊、背擊加成高"},
    {"id": "ninja", "name": "忍眾", "cat": "奇襲", "world": "戰國", "domain": "land", "atk": 60, "def": 40, "mov": 5, "rng": 2, "fireRes": 1.0, "antiWall": 1.25, "antiYokai": 1.1, "cost": 280, "art": "../assets/art2/troop/troop_ninja.webp", "note": "林地隱身伏擊、潛入破壞城門極佳"},
    {"id": "monk", "name": "僧兵隊", "cat": "步兵", "world": "戰國", "domain": "land", "atk": 64, "def": 60, "mov": 3, "rng": 1, "fireRes": 1.05, "antiWall": 1.0, "antiYokai": 1.35, "cost": 270, "art": "../assets/art2/troop/troop_monk.webp", "note": "高士氣抗混亂，對妖魔增傷"},
    {"id": "cannon", "name": "大筒隊", "cat": "攻城", "world": "戰國", "domain": "land", "atk": 88, "def": 32, "mov": 2, "rng": 4, "fireRes": 0.85, "antiWall": 2.1, "antiYokai": 1.2, "cost": 460, "art": "../assets/art2/troop/troop_cannon.webp", "note": "革新國崩砲：遠程轟城與範圍爆破"},
    {"id": "horoku", "name": "焙烙隊", "cat": "火器", "world": "戰國", "domain": "land", "atk": 72, "def": 38, "mov": 3, "rng": 2, "fireRes": 1.15, "antiWall": 1.5, "antiYokai": 1.2, "cost": 300, "art": "../assets/art2/troop/troop_cannon.webp", "note": "火球延燒敵船、藤甲與城門"},
    # --- 三國志 5~10 陸軍 ---
    {"id": "tk_shield", "name": "刀盾兵", "cat": "步兵", "world": "三國", "domain": "land", "atk": 50, "def": 68, "mov": 3, "rng": 1, "fireRes": 1.05, "antiWall": 1.0, "antiYokai": 1.0, "cost": 180, "art": "./assets/troop_tk_shield.webp", "note": "三國堅盾前排，大幅減免弓弩傷害"},
    {"id": "tk_spear", "name": "長槍兵", "cat": "槍兵", "world": "三國", "domain": "land", "atk": 58, "def": 58, "mov": 3, "rng": 1, "fireRes": 0.95, "antiWall": 1.0, "antiYokai": 1.0, "cost": 190, "art": "./assets/troop_tk_spear.webp", "note": "三國常規精銳槍陣，克制所有騎兵"},
    {"id": "tk_daji", "name": "大戟士", "cat": "槍兵", "world": "三國", "domain": "land", "atk": 74, "def": 66, "mov": 3, "rng": 1, "fireRes": 1.0, "antiWall": 1.1, "antiYokai": 1.05, "cost": 350, "art": "./assets/troop_tk_spear.webp", "note": "袁紹河北精銳，長戟破甲兼防騎"},
    {"id": "tk_lcav", "name": "輕騎兵", "cat": "騎兵", "world": "三國", "domain": "land", "atk": 66, "def": 46, "mov": 5, "rng": 1, "fireRes": 0.95, "antiWall": 0.75, "antiYokai": 1.0, "cost": 240, "art": "./assets/troop_tk_lcav.webp", "note": "靈活迂迴奇襲與截斷糧道"},
    {"id": "tk_hcav", "name": "虎豹騎", "cat": "精銳騎", "world": "三國", "domain": "land", "atk": 88, "def": 72, "mov": 5, "rng": 1, "fireRes": 1.05, "antiWall": 0.9, "antiYokai": 1.1, "cost": 450, "art": "./assets/troop_tk_hcav.webp", "note": "曹操精銳重甲騎，衝鋒破陣無雙"},
    {"id": "tk_xiliang", "name": "西涼鐵騎", "cat": "精銳騎", "world": "三國", "domain": "land", "atk": 86, "def": 62, "mov": 6, "rng": 1, "fireRes": 0.95, "antiWall": 0.85, "antiYokai": 1.05, "cost": 430, "art": "./assets/troop_tk_lcav.webp", "note": "全遊戲最快機動，山地突擊不減速"},
    {"id": "tk_baima", "name": "白馬義從", "cat": "弓騎", "world": "三國", "domain": "land", "atk": 72, "def": 44, "mov": 5, "rng": 3, "fireRes": 0.9, "antiWall": 0.8, "antiYokai": 1.05, "cost": 360, "art": "./assets/troop_tk_lcav.webp", "note": "公孫瓚／趙雲神騎，騎射兼備"},
    {"id": "tk_crossbow", "name": "連弩兵", "cat": "弓兵", "world": "三國", "domain": "land", "atk": 74, "def": 42, "mov": 3, "rng": 3, "fireRes": 0.9, "antiWall": 0.85, "antiYokai": 1.05, "cost": 330, "art": "./assets/troop_tk_crossbow.webp", "note": "諸葛元戎連弩：二連齊射高輸出"},
    {"id": "tk_rattan", "name": "藤甲兵", "cat": "步兵", "world": "三國", "domain": "land", "atk": 66, "def": 86, "mov": 3, "rng": 1, "fireRes": 0.35, "antiWall": 1.0, "antiYokai": 1.1, "cost": 320, "art": "./assets/troop_tk_rattan.webp", "note": "物理刀箭防禦極強，但極怕火計！"},
    {"id": "tk_xianzhen", "name": "陷陣營", "cat": "精銳步", "world": "三國", "domain": "land", "atk": 78, "def": 74, "mov": 3, "rng": 1, "fireRes": 1.05, "antiWall": 1.35, "antiYokai": 1.1, "cost": 390, "art": "./assets/troop_tk_shield.webp", "note": "高順死士營，每戰必先、攻城士氣不降"},
    {"id": "tk_elephant", "name": "南蠻象兵", "cat": "特殊", "world": "三國", "domain": "land", "atk": 90, "def": 76, "mov": 3, "rng": 1, "fireRes": 0.5, "antiWall": 1.75, "antiYokai": 1.2, "cost": 460, "art": "./assets/troop_tk_rattan.webp", "note": "踏碎城門與陣形，唯懼火攻驚象"},
    {"id": "tk_sorcerer", "name": "妖術師", "cat": "術師", "world": "三國", "domain": "land", "atk": 78, "def": 34, "mov": 3, "rng": 3, "fireRes": 1.1, "antiWall": 1.0, "antiYokai": 1.45, "cost": 380, "art": "./assets/troop_tk_sorcerer.webp", "note": "呼風喚雨落雷咒，無視重甲與盾牌"},
    {"id": "tk_ram", "name": "衝車", "cat": "攻城", "world": "三國", "domain": "land", "atk": 70, "def": 78, "mov": 2, "rng": 1, "fireRes": 0.65, "antiWall": 2.6, "antiYokai": 1.0, "cost": 340, "art": "./assets/troop_tk_shield.webp", "note": "專撞城門與城壁的裝甲攻城車"},
    {"id": "tk_catapult", "name": "霹靂車", "cat": "攻城", "world": "三國", "domain": "land", "atk": 84, "def": 30, "mov": 2, "rng": 4, "fireRes": 0.75, "antiWall": 2.3, "antiYokai": 1.1, "cost": 420, "art": "../assets/art2/troop/troop_cannon.webp", "note": "曹操發石車，超遠程重擊城牆與箭櫓"},
    # --- 水軍艦隊（烈風傳 × 三國志9~10 海戰） ---
    {"id": "ship_kobaya", "name": "小早", "cat": "艦船", "world": "戰國", "domain": "sea", "atk": 50, "def": 38, "mov": 6, "rng": 2, "fireRes": 0.75, "antiWall": 0.8, "antiYokai": 1.0, "cost": 160, "art": "../assets/art2/unit/u_pirate.webp", "note": "高速偵察火船，順風突襲奇襲一流"},
    {"id": "ship_seki", "name": "關船", "cat": "艦船", "world": "戰國", "domain": "sea", "atk": 66, "def": 56, "mov": 5, "rng": 3, "fireRes": 0.9, "antiWall": 1.0, "antiYokai": 1.0, "cost": 260, "art": "../assets/art2/unit/u_marine.webp", "note": "水軍主力戰艦，兼顧速度與齊射"},
    {"id": "ship_atake", "name": "安宅船", "cat": "艦船", "world": "戰國", "domain": "sea", "atk": 82, "def": 74, "mov": 4, "rng": 3, "fireRes": 0.95, "antiWall": 1.4, "antiYokai": 1.1, "cost": 400, "art": "../assets/art2/unit/u_marine.webp", "note": "海上巨城旗艦，可載鐵砲／大筒齊射"},
    {"id": "ship_tekkosen", "name": "鐵甲船", "cat": "艦船", "world": "戰國", "domain": "sea", "atk": 90, "def": 92, "mov": 3, "rng": 4, "fireRes": 1.75, "antiWall": 1.8, "antiYokai": 1.25, "cost": 540, "art": "../assets/art2/troop/troop_cannon.webp", "note": "織田九鬼最強巨艦，極高耐火抗砲"},
    {"id": "ship_mengchong", "name": "艨艟", "cat": "艦船", "world": "三國", "domain": "sea", "atk": 62, "def": 52, "mov": 5, "rng": 2, "fireRes": 0.85, "antiWall": 0.9, "antiYokai": 1.0, "cost": 220, "art": "../assets/art2/unit/u_pirate.webp", "note": "長江突擊包牛皮快船，擅長接舷戰"},
    {"id": "ship_louchuan", "name": "樓船", "cat": "艦船", "world": "三國", "domain": "sea", "atk": 84, "def": 72, "mov": 3, "rng": 4, "fireRes": 0.8, "antiWall": 1.5, "antiYokai": 1.05, "cost": 420, "art": "../assets/art2/unit/u_marine.webp", "note": "三層高樓弩炮巨艦，居高遠射敵艦"},
    {"id": "ship_turtle", "name": "龜甲船", "cat": "艦船", "world": "三國", "domain": "sea", "atk": 86, "def": 88, "mov": 4, "rng": 3, "fireRes": 1.65, "antiWall": 1.5, "antiYokai": 1.2, "cost": 480, "art": "../assets/art2/troop/troop_cannon.webp", "note": "鐵釘覆頂防火撞角船，破陣海戰之王"},
    # --- 降鬼一族 1+2 專屬退魔部隊 ---
    {"id": "kk_exorcist", "name": "退魔劍隊", "cat": "退魔", "world": "降鬼", "domain": "land", "atk": 76, "def": 64, "mov": 4, "rng": 1, "fireRes": 1.15, "antiWall": 1.05, "antiYokai": 1.65, "cost": 360, "art": "./assets/k_akane.webp", "note": "緋燈家劍士，對妖魔與鬼門敵軍重創"},
    {"id": "kk_tide", "name": "潮巫術隊", "cat": "退魔", "world": "降鬼", "domain": "sea", "atk": 74, "def": 58, "mov": 5, "rng": 3, "fireRes": 1.35, "antiWall": 1.1, "antiYokai": 1.55, "cost": 350, "art": "./assets/k_soma.webp", "note": "潮燈家兩棲水陸皆強，操浪破妖"},
    {"id": "kk_miko", "name": "櫻巫祝隊", "cat": "輔助", "world": "降鬼", "domain": "land", "atk": 56, "def": 58, "mov": 4, "rng": 3, "fireRes": 1.2, "antiWall": 0.9, "antiYokai": 1.6, "cost": 340, "art": "./assets/k_aoi.webp", "note": "櫻穗家神樂淨化，每回合回復周圍士氣與兵力"},
    {"id": "kk_onmyo", "name": "陰陽符隊", "cat": "術師", "world": "降鬼", "domain": "land", "atk": 80, "def": 42, "mov": 3, "rng": 4, "fireRes": 1.2, "antiWall": 1.15, "antiYokai": 1.75, "cost": 390, "art": "./assets/k_gen.webp", "note": "玄符家合體詠唱符陣，無視物理防禦"},
    {"id": "kk_breaker", "name": "焰鍛巨鎚", "cat": "攻城", "world": "降鬼", "domain": "land", "atk": 92, "def": 66, "mov": 3, "rng": 1, "fireRes": 1.35, "antiWall": 2.4, "antiYokai": 1.5, "cost": 440, "art": "./assets/k_gou.webp", "note": "焰鍛家破魔重鎚／壞屋流派，碎牆斬鬼"},
    {"id": "kk_shadow", "name": "霜影暗忍", "cat": "奇襲", "world": "降鬼", "domain": "land", "atk": 80, "def": 46, "mov": 6, "rng": 2, "fireRes": 1.1, "antiWall": 1.35, "antiYokai": 1.45, "cost": 390, "art": "./assets/k_kiba.webp", "note": "霜影家極速暗殺，必定先制與背擊加成"},
    {"id": "kk_healer", "name": "月鈴藥師", "cat": "輔助", "world": "降鬼", "domain": "land", "atk": 54, "def": 60, "mov": 4, "rng": 2, "fireRes": 1.15, "antiWall": 0.9, "antiYokai": 1.4, "cost": 320, "art": "./assets/k_iroha.webp", "note": "月鈴家百草靈藥，解毒續命並提升隊伍健康度"},
]

# 7. Formations (三國志5 × 烈風傳 8 種陣形)
FORMATIONS = [
    {"id": "gyorin", "name": "魚鱗", "atk": 1.15, "def": 1.0, "rngBonus": 0, "mov": 0, "morale": 1.0, "tacRes": 1.0, "desc": "突破突擊強化，適合騎兵／赤備"},
    {"id": "kakuyoku", "name": "鶴翼", "atk": 1.08, "def": 1.12, "rngBonus": 0, "mov": 0, "morale": 1.05, "tacRes": 1.05, "desc": "左右包圍夾擊，均衡主力陣形"},
    {"id": "houshi", "name": "鋒矢", "atk": 1.25, "def": 0.85, "rngBonus": 0, "mov": 1, "morale": 1.1, "tacRes": 0.9, "desc": "尖銳突貫、機動 +1，專克防禦陣"},
    {"id": "houen", "name": "方圓", "atk": 0.88, "def": 1.35, "rngBonus": 0, "mov": -1, "morale": 1.15, "tacRes": 1.15, "desc": "鐵壁防禦 +35%，守城與擋箭神陣"},
    {"id": "gankou", "name": "雁行", "atk": 1.0, "def": 0.92, "rngBonus": 1, "mov": 0, "morale": 1.0, "tacRes": 1.0, "desc": "弓弩／鐵砲射程 +1，遠程火力全開"},
    {"id": "chouda", "name": "長蛇", "atk": 0.96, "def": 0.95, "rngBonus": 0, "mov": 2, "morale": 1.0, "tacRes": 1.0, "desc": "行軍機動 +2，山地／長江急襲必備"},
    {"id": "hakke", "name": "八卦", "atk": 1.02, "def": 1.12, "rngBonus": 0, "mov": 0, "morale": 1.2, "tacRes": 1.35, "desc": "諸葛亮秘陣，計略抗性 +35% 並穩士氣"},
    {"id": "kouyaku", "name": "衡軛", "atk": 1.06, "def": 1.06, "rngBonus": 0, "mov": 0, "morale": 1.05, "tacRes": 1.1, "desc": "水陸兩棲全能陣，穩定不露破綻"},
]

# 8. 9-Branch Tech Tree (信長之野望·革新 技術開發)
TECH_TREE = [
    {"id": "ashigaru", "name": "足輕技術", "maxLv": 3, "cost": 600, "desc": "步兵／槍兵／刀盾攻防每級 +8%"},
    {"id": "cavalry", "name": "騎馬技術", "maxLv": 3, "cost": 700, "desc": "騎兵系突擊傷害每級 +10%，Lv2 解鎖赤備／虎豹騎強化"},
    {"id": "gun", "name": "鐵砲技術", "maxLv": 3, "cost": 750, "desc": "鐵砲／連弩傷害每級 +10%，雨天減傷減半"},
    {"id": "navy", "name": "水軍技術", "maxLv": 3, "cost": 700, "desc": "所有艦船機動 +1(Lv2) 與防火/砲擊 +12%"},
    {"id": "siege", "name": "兵器技術", "maxLv": 3, "cost": 800, "desc": "大筒／衝車／霹靂車對城壁傷害每級 +18%"},
    {"id": "economy", "name": "內政技術", "maxLv": 3, "cost": 550, "desc": "每月領地年貢與商業利潤每級 +15%"},
    {"id": "fort", "name": "築城技術", "maxLv": 3, "cost": 650, "desc": "守城耐久／箭櫓火力每級 +15%"},
    {"id": "tactics", "name": "計略技術", "maxLv": 3, "cost": 650, "desc": "合戰火計／水計／混亂成功率與威力每級 +12%"},
    {"id": "kouki", "name": "降鬼符術", "maxLv": 3, "cost": 700, "desc": "退魔增傷 +15%／合體詠唱倍率與靈點獲得 +20%"},
]

# 9. Trade goods (太閣2 低買高賣行情)
TRADE_GOODS = [
    {"id": "silk", "name": "生絲織錦", "base": 120, "origin": "京都/成都"},
    {"id": "tea", "name": "名茶茶葉", "base": 95, "origin": "宇治/建業"},
    {"id": "iron", "name": "玉鋼鐵砂", "base": 140, "origin": "堺/漢中"},
    {"id": "spice", "name": "南蠻香料", "base": 210, "origin": "薩摩/番禺"},
    {"id": "sake", "name": "地酒清釀", "base": 65, "origin": "尾張/洛陽"},
    {"id": "talisman", "name": "靈草符紙", "base": 160, "origin": "大和/江陵"},
]

# 10. Guardian Gods for Oreshika Intermarriage (交神守護神)
GUARDIAN_GODS = [
    {"id": "g_amaterasu", "name": "日輪火神・熾焰", "elem": "火", "cost": 500, "genes": [92, 86, 88, 78]},
    {"id": "g_tsukuyomi", "name": "銀月水神・清潮", "elem": "水", "cost": 500, "genes": [82, 92, 80, 90]},
    {"id": "g_susanoo", "name": "嵐風武神・疾影", "elem": "風", "cost": 600, "genes": [90, 94, 86, 76]},
    {"id": "g_inuyama", "name": "地脈岩神・玄峰", "elem": "土", "cost": 550, "genes": [86, 80, 94, 84]},
    {"id": "g_sakura", "name": "千櫻花姬・彌榮", "elem": "風", "cost": 800, "genes": [88, 86, 82, 98]},
    {"id": "g_dragon", "name": "黃河龍君・滄瀾", "elem": "水", "cost": 900, "genes": [94, 90, 92, 92]},
    {"id": "g_phoenix", "name": "朱雀炎君・涅槃", "elem": "火", "cost": 1200, "genes": [98, 95, 92, 94]},
    {"id": "g_qilin", "name": "白玉麒麟・聖明", "elem": "土", "cost": 1400, "genes": [96, 94, 96, 98]},
]

# 11. Ranks (太閣2/5DX 身分階級)
RANKS = [
    {"id": 0, "name": "足輕組頭", "merit": 0, "maxUnits": 2, "salary": 80},
    {"id": 1, "name": "足輕大將", "merit": 150, "maxUnits": 3, "salary": 150},
    {"id": 2, "name": "侍大將", "merit": 350, "maxUnits": 4, "salary": 260},
    {"id": 3, "name": "部將", "merit": 650, "maxUnits": 5, "salary": 420},
    {"id": 4, "name": "家老", "merit": 1000, "maxUnits": 5, "salary": 650},
    {"id": 5, "name": "城主", "merit": 1500, "maxUnits": 6, "salary": 1000},
    {"id": 6, "name": "國主", "merit": 2200, "maxUnits": 6, "salary": 1600},
    {"id": 7, "name": "天下人", "merit": 3500, "maxUnits": 6, "salary": 2800},
]

# 12. Council Missions (太閣2 評定間主命)
MISSIONS = [
    {"id": "m_agri", "name": "檢地開墾", "type": "內政", "days": 10, "rewardMerit": 55, "rewardGold": 180, "desc": "前往領地督導農務，提升農業與民忠"},
    {"id": "m_comm", "name": "樂市商業", "type": "商業", "days": 10, "rewardMerit": 60, "rewardGold": 280, "desc": "整治城下町商路，提升商業與金錢"},
    {"id": "m_gun", "name": "鐵砲採買", "type": "軍備", "days": 12, "rewardMerit": 70, "rewardGold": 150, "costGold": 120, "desc": "向堺港或商隊採買鐵砲與兵器，提升軍力"},
    {"id": "m_food", "name": "兵糧籌運", "type": "補給", "days": 8, "rewardMerit": 50, "rewardGold": 140, "desc": "押運軍糧入城，補充大量兵糧"},
    {"id": "m_dip", "name": "同盟說得", "type": "外交", "days": 14, "rewardMerit": 85, "rewardGold": 220, "desc": "拜訪鄰國名將，提升外交好感與名望"},
    {"id": "m_yokai", "name": "妖魔討伐", "type": "退魔", "days": 10, "rewardMerit": 95, "rewardGold": 300, "desc": "掃蕩領內遊蕩妖魔，賺取降鬼靈點"},
    {"id": "m_field", "name": "野戰迎擊", "type": "合戰", "days": 15, "rewardMerit": 140, "rewardGold": 420, "desc": "率軍於平原河川擊破敵方野戰部隊"},
    {"id": "m_sea", "name": "水軍掃海", "type": "海戰", "days": 15, "rewardMerit": 150, "rewardGold": 460, "desc": "率艦隊於海峽或長江擊潰敵水軍"},
]

# 13. Combined Siege / Field / Sea tactics (24 total)
BASE_TACTICS = siege_tactics_raw.get("tactics", [])
EXTRA_TACTICS = [
    {"id": "tac_sandan", "name": "三段齊射", "kind": "atk", "power": 1.65, "sp": 22, "range": 3, "elem": "火", "desc": "鐵砲隊連續三段射擊，重創重甲與敵士氣"},
    {"id": "tac_akazonae_charge", "name": "赤備衝鋒", "kind": "atk", "power": 1.7, "sp": 24, "range": 2, "elem": "風", "desc": "騎兵全速突貫，額外大幅削減敵軍士氣"},
    {"id": "tac_chibi_fire", "name": "赤壁業火船", "kind": "fire", "power": 1.85, "sp": 28, "range": 3, "elem": "火", "desc": "順風火攻威力 ×1.5，燃燒周圍木船與藤甲"},
    {"id": "tac_eight_arr", "name": "臥龍八陣", "kind": "buff", "power": 1.35, "sp": 26, "range": 2, "elem": "土", "desc": "友軍防禦／計略抗性激增並回復士氣"},
    {"id": "tac_vortex", "name": "水計漩渦", "kind": "water", "power": 1.6, "sp": 24, "range": 3, "elem": "水", "desc": "於河川／海域掀起激流，混亂敵船與減速"},
    {"id": "tac_thunder", "name": "妖術落雷", "kind": "atk", "power": 1.75, "sp": 28, "range": 4, "elem": "風", "desc": "召喚天雷轟擊無視防禦與城壁"},
    {"id": "tac_chorus", "name": "合體退魔陣", "kind": "yokai", "power": 2.0, "sp": 30, "range": 4, "elem": "火", "desc": "降鬼共鳴大術：全體淨化並對妖魔 ×2.0 傷害"},
    {"id": "tac_purify", "name": "千櫻祈燈", "kind": "heal", "power": 1.4, "sp": 20, "range": 2, "elem": "風", "desc": "回復友軍兵力與士氣，解除混亂與灼燒"},
]
tactics = []
for t in BASE_TACTICS:
    tactics.append({
        "id": t.get("id", t.get("name")),
        "name": t.get("name"),
        "kind": t.get("type", t.get("category", "tactic")),
        "power": 1.35,
        "sp": 18,
        "range": 3,
        "elem": "火" if "火" in t.get("name", "") else ("水" if "水" in t.get("name", "") or "堤" in t.get("name", "") else "土"),
        "desc": t.get("effect", t.get("description", "戰場計略")),
    })
tactics.extend(EXTRA_TACTICS)

# 14. Clean weapon types (fix missing 'name' key using '名稱')
weapons = []
for w in weapon_types_raw:
    weapons.append({
        "id": w["id"],
        "name": w.get("名稱", w["id"]),
        "world": w.get("世界", "戰國"),
        "skill": w.get("對應技藝", "劍術"),
        "range": w.get("普攻", {}).get("射程", 1),
        "shape": w.get("普攻", {}).get("範圍形狀", "單體"),
        "mult": w.get("普攻", {}).get("傷害係數", 1.0),
        "movMod": w.get("移動修正", 0),
        "vsHuman": w.get("對人對妖加成", {}).get("對人", 1.0),
        "vsYokai": w.get("對人對妖加成", {}).get("對妖", 1.0),
    })

out = {
    "version": "v8.0",
    "meta": {
        "title": "天下立志傳 v8 — 太閣×烈風×革新×三國×降鬼",
        "counts": {
            "characters": len(characters),
            "troops": len(TROOPS),
            "formations": len(FORMATIONS),
            "techs": len(TECH_TREE),
            "kuni": len(kuni_list),
            "weapons": len(weapons),
            "weaponSkills": len(weapon_skills_raw),
            "tkArts": len(tk_arts_list),
            "koukiClans": len(KOUKI_CLANS),
            "tactics": len(tactics),
            "siegeMaps": len(siege_maps_raw),
        },
    },
    "worldmap": worldmap,
    "kuni": kuni_list,
    "roads": kuni_raw["roads"],
    "factions": kuni_raw["fac"],
    "regionsJp": kuni_raw["regions"],
    "regionsCn": kuni_raw["regionsCn"],
    "koukiClans": KOUKI_CLANS,
    "guardianGods": GUARDIAN_GODS,
    "characters": characters,
    "troops": TROOPS,
    "formations": FORMATIONS,
    "techs": TECH_TREE,
    "tradeGoods": TRADE_GOODS,
    "ranks": RANKS,
    "missions": MISSIONS,
    "items": items_raw,
    "weapons": weapons,
    "weaponSkills": weapon_skills_raw,
    "tkArts": tk_arts_list,
    "siegeMaps": siege_maps_raw,
    "tactics": tactics,
    "events": events_raw,
    "endings": endings_raw,
}

os.makedirs(os.path.dirname(OUT_FILE), exist_ok=True)
with open(OUT_FILE, "w", encoding="utf-8") as f:
    json.dump(out, f, ensure_ascii=False, separators=(",", ":"))

print("Built:", OUT_FILE, os.path.getsize(OUT_FILE) // 1024, "KB")
print("Counts:", out["meta"]["counts"])
