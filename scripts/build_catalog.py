#!/usr/bin/env python3
"""Build data/catalog.json from a local dump of littium.com (Shopify JSON)."""
import json, re, html, unicodedata
from pathlib import Path
from collections import defaultdict, Counter

SRC_PRODUCTS = Path("/tmp/littium-data/products-all.json")
SRC_COLLECTIONS = Path("/tmp/littium-data/collections-all.json")
SRC_MEMBERSHIP = Path("/tmp/littium-data/collection-handles.json")
OUT = Path("/workspace/littium-elegante/data/catalog.json")

HIDE_TITLES = {"prueba", "fedex urgente", "pago"}

MENU_ORDER = [
    "anillos-de-compromiso-arma-tu-anillo",
    "argollas-el-y-ella",
    "argollas-clasicas",
    "argollas-de-tungsteno",
    "argollas-de-titanio",
    "churumbelas-de-diamante",
    "arras",
]

DISPLAY_TITLE = {
    "anillos-de-compromiso-arma-tu-anillo": "Anillos de compromiso",
    "argollas-el-y-ella": "Argollas Él y Ella",
    "argollas-clasicas": "Argollas clásicas",
    "argollas-de-tungsteno": "Argollas de tungsteno",
    "argollas-de-titanio": "Argollas de titanio",
    "churumbelas-de-diamante": "Churumbelas de diamante",
    "arras": "Arras",
}

DISPLAY_DESC = {
    "anillos-de-compromiso-arma-tu-anillo": "Anillos de compromiso fabricados artesanalmente. Elige el metal y el tamaño del diamante calidad G VS2 certificado.",
    "argollas-el-y-ella": "Pares de argollas de matrimonio. Elige el metal, la piedra y el grabado.",
    "argollas-clasicas": "Argollas lisas en oro 14k, oro 18k o platino 950.",
    "argollas-de-tungsteno": "Argollas de tungsteno, un metal resistente e hipoalergénico.",
    "argollas-de-titanio": "Argollas de titanio, ligeras y resistentes.",
    "churumbelas-de-diamante": "Churumbelas de diamante en distintos kilatajes.",
    "arras": "Estuche de madera con 13 monedas para la ceremonia, más charola y pastillero.",
}

CARD_IMAGE = {
    "anillos-de-compromiso-arma-tu-anillo": "the-setting-white",
    "argollas-el-y-ella": "argollas-de-matrimonio-en-oro-blanco-n365",
    "argollas-clasicas": "argolla-lisa-media-cana-4mm",
    "argollas-de-tungsteno": "1197tr-8mm",
    "argollas-de-titanio": "592ti-7mm",
    "churumbelas-de-diamante": "lunette",
    "arras": "arras-madera-caoba",
}

HERO_HANDLE = "the-setting-white"
FEATURED = [
    "the-setting-white", "love-white", "twist-white", "the-classic-white",
    "queen-white", "crown-white", "bezel-white", "lunette",
]

EMAIL_RE = re.compile(r"ventas@(?:argollas|littium)\.com", re.I)
MM_RE = re.compile(r"(\d+(?:[.,]\d+)?)\s*mm", re.I)
WIDTH_PAIR_RE = re.compile(
    r"(\d+(?:[.,]\d+)?)\s*mm\s*(?:la de\s+)?[eèé]l[,.]?\s*y\s*(\d+(?:[.,]\d+)?)\s*mm",
    re.I,
)
WIDTH_BOTH_RE = re.compile(r"(\d+(?:[.,]\d+)?)\s*mm\s+ambas", re.I)
CODE_TITLE_RE = re.compile(
    r"^(?:ARGOLLA\s+DE\s+(?:TUNGSTENO|TITANIO|COBALTO)\s+)?[A-Z]{0,8}\s*\d{1,5}[A-Z]{0,6}(?:\s*[-–]\s*\d+(?:[.,]\d+)?\s*MM)?(?:\s*[-–]\s*[A-Z]{0,8}\d{0,5}[A-Z]{0,6})?$",
    re.I,
)
STRICT_CODE_RE = re.compile(r"^[A-Z]{0,8}\d{1,5}[A-Z]{0,6}(?:[-\s]\s*\d+(?:[.,]\d+)?\s*MM)?$", re.I)
SMALL = {"de", "del", "y", "la", "el", "en", "con", "o", "u", "a", "al", "para", "por", "e"}


def fold(s):
    return "".join(c for c in unicodedata.normalize("NFD", s) if unicodedata.category(c) != "Mn")


def title_case(s, english=False):
    s = re.sub(r"\s+", " ", s).strip()
    words = s.split(" ")
    out = []
    for i, w in enumerate(words):
        low = w.lower()
        if i > 0 and low in SMALL and not english:
            out.append(low)
        elif low in {"gia", "mm", "ct"}:
            out.append(low if low == "mm" else w.upper())
        elif low in {"vs2", "gvs2"}:
            out.append("VS2")
        else:
            parts = w.split("-")
            out.append("-".join(p[:1].upper() + p[1:].lower() if p else p for p in parts))
    text = " ".join(out)
    text = re.sub(r"(\d+)\s*mm\b", lambda m: f"{m.group(1)} mm", text, flags=re.I)
    text = re.sub(r"(\d+(?:[.,]\d+)?)\s*ct\b", lambda m: f"{m.group(1)} ct", text, flags=re.I)
    text = text.replace("Curumbela", "Churumbela")
    return text


def plain_text(body_html):
    b = body_html or ""
    b = re.sub(r"</(p|li|h[1-6])>|<br\s*/?>", "\n", b, flags=re.I)
    b = re.sub(r"<[^>]+>", " ", b)
    b = html.unescape(b).replace("\xa0", " ")
    b = EMAIL_RE.sub("Ventas@littium.com", b)
    b = b.replace("èl", "él").replace("Èl", "Él")
    b = b.replace("informaciòn", "información").replace("informaciÃ³n", "información")
    b = b.replace("safiro", "zafiro").replace("Safiro", "Zafiro")
    b = b.replace("tamano", "tamaño")
    b = re.sub(r"[ \t]+", " ", b)
    paras = []
    for line in b.split("\n"):
        line = line.strip(" \t-–*")
        if not line:
            continue
        letters = [c for c in line if c.isalpha()]
        if letters and sum(c.isupper() for c in letters) > 0.7 * len(letters):
            line = line.lower()
            line = re.sub(r"(^|[.!?]\s+)([a-záéíóúñü])", lambda m: m.group(1) + m.group(2).upper(), line)
            line = line.replace("littium", "Littium").replace("vs2", "VS2")
        paras.append(line)
    return paras


def is_code_title(t):
    t = re.sub(r"\s+", " ", t).strip()
    if CODE_TITLE_RE.match(t) or STRICT_CODE_RE.match(t):
        return True
    compact = re.sub(r"[\s./]", "", t)
    if re.fullmatch(r"(?:ARGOLLADE(?:TUNGSTENO|TITANIO|COBALTO))?([A-Z]*\d{2,5}[A-Z]*){1,2}(?:-?\d+(?:[.,]\d+)?MM)?", compact, re.I):
        return True
    return False


def first_mm(s):
    m = MM_RE.search(s or "")
    return m.group(1).replace(",", ".") if m else None


def metal_from_text(*chunks):
    text = " ".join(c for c in chunks if c)
    f = fold(text).lower()
    if re.search(r"oro\s*rosa|oro\s*rosado", f):
        return "oro rosa"
    if re.search(r"oro\s*amarillo", f):
        return "oro amarillo"
    if re.search(r"oro\s*blanco", f):
        return "oro blanco"
    if re.search(r"\bplatino\b|\bplatinum\b", f):
        return "platino"
    if re.search(r"\btitanio\b", f):
        return "titanio"
    if re.search(r"\bcobalto\b", f):
        return "cobalto"
    if re.search(r"\btungsteno\b", f):
        return "tungsteno"
    if re.search(r"\bplata\b", f):
        return "plata"
    if re.search(r"\boro\b", f):
        return "oro"
    return None


def finish_from_body(body):
    f = fold(body).lower()
    bits = []
    if "media cana" in f or "media caña" in f:
        bits.append("media caña")
    if "bordes redondeados" in f:
        bits.append("bordes redondeados")
    if "bordes rectos" in f:
        bits.append("bordes rectos")
    if "carretilla" in f:
        bits.append("líneas de carretilla")
    if "plana lisa" in f:
        bits.append("plana lisa")
    elif "todo liso" in f:
        bits.append("lisas")
    out = []
    for b in bits:
        if b not in out:
            out.append(b)
    return out[:2]


def pair_widths(body):
    m = WIDTH_PAIR_RE.search(body)
    if m:
        a, b = m.group(1).replace(",", "."), m.group(2).replace(",", ".")
        if a == b:
            return f"{a} mm"
        return f"él {a} mm · ella {b} mm"
    m = WIDTH_BOTH_RE.search(body)
    if m:
        return f"{m.group(1).replace(',', '.')} mm"
    return None


def clean_option_name(name):
    if "Diamante Calidad" in name or "GVS2" in name:
        return "Diamante (ct), G VS2 certificado"
    return name


def clean_title_and_sub(p, cols):
    raw = (p.get("title") or "").strip()
    typ = (p.get("product_type") or "").strip()
    tags = p.get("tags") or []
    if isinstance(tags, str):
        tags = [t.strip() for t in tags.split(",")]
    body_paras = plain_text(p.get("body_html"))
    body = " ".join(body_paras)
    tag_str = " ".join(tags)
    typ_l = typ.lower()
    title_l = raw.lower()
    opt_str = " ".join(o["name"] + " " + " ".join(o["values"]) for o in (p.get("options") or []))

    if typ_l in {"argolla de tungsteno", "argolla de titanio", "argolla de cobalto"} or (
        typ_l == "anillos" and "titanio" in title_l
    ):
        if "tungsteno" in typ_l:
            mat = "tungsteno"
        elif "cobalto" in typ_l:
            mat = "cobalto"
        else:
            mat = "titanio"
        mm = first_mm(raw) or first_mm(body)
        title = f"Argolla de {mat}"
        if mm:
            title += f" {mm} mm"
        return title, ""

    if typ_l == "argollas lisas" or "argollas-clasicas" in cols:
        t = raw
        t = re.sub(r"(?i)argolla\s+lisa", "Argolla lisa", t)
        t = re.sub(r"(?i)media\s+ca[nñ]a", "media caña", t)
        t = re.sub(r"(\d+)\s*mm", lambda m: f"{m.group(1)} mm", t, flags=re.I)
        t = title_case(t)
        sub = "Oro 14k · Oro 18k · Platino 950" if ("Platinum 950" in opt_str or "Oro 14k" in opt_str) else ""
        return t, sub

    if typ_l == "argollas el y ella" or "argollas-el-y-ella" in cols:
        metal = metal_from_text(body) or metal_from_text(tag_str)
        widths = pair_widths(body)
        finishes = finish_from_body(body)
        fb = fold(body).lower()
        mixed = None
        if "carburo de tungsteno" in fb and "oro" in fb:
            if re.search(r"carburo de tungsteno la de [eel]|la de [eel] es de carburo|argolla de [eel].*carburo|oro .*la de ella.*carburo", fb):
                mixed = "ella en oro, él en carburo de tungsteno"
            else:
                mixed = "oro y carburo de tungsteno"

        if is_code_title(raw) or STRICT_CODE_RE.match(raw.replace(" ", "")):
            if mixed:
                title = f"Argollas Él y Ella, {mixed}"
            elif metal:
                title = f"Argollas Él y Ella en {metal}"
            else:
                title = "Argollas Él y Ella"
            if finishes:
                title = title + ", " + finishes[0]
        else:
            name = title_case(raw.replace("&", " y "), english=True)
            title = f"Argollas Él y Ella {name}"
        sub_parts = []
        if widths:
            sub_parts.append(widths)
        if re.search(r"diamante negro", fb):
            sub_parts.append("diamante negro")
        return title, " · ".join(sub_parts)

    if typ_l == "arma tu anillo" or "anillos-de-compromiso-arma-tu-anillo" in cols:
        return title_case(raw, english=True), "Anillo de compromiso · Diamante G VS2 certificado"

    if typ_l == "churumbelas" or "churumbelas-de-diamante" in cols:
        t = raw.replace("Curumbela", "Churumbela")
        t = re.sub(r"(?i)(\d+)\s*ct", r"\1 ct", t)
        t = title_case(t)
        sub = "Oro con diamante" if re.search(r"oro", body, re.I) else "Churumbela de diamante"
        return t, sub

    if typ_l == "arras" or "arras" in cols:
        return title_case(raw), "Estuche de madera · 13 monedas"

    if typ_l == "anillos":
        t = raw
        t = t.replace("hombre corrte", "hombre corte")
        t = title_case(t, english=True)
        if not re.search(r"(?i)anillo", t):
            t = "Anillo " + t
        metal = metal_from_text(body, tag_str, typ)
        stone = None
        blob = fold(" ".join([body, tag_str, raw])).lower()
        for s in ["esmeralda", "zafiro", "diamante", "zirconia"]:
            if s in blob:
                stone = s
                break
        parts = []
        if metal:
            parts.append(metal)
        if stone:
            parts.append(stone)
        return t, " · ".join(parts)

    if typ_l == "tarjeta de regalo":
        return "Tarjeta de regalo", ""

    if is_code_title(raw):
        base = typ or "Pieza"
        mm = first_mm(raw)
        title = title_case(base)
        if mm:
            title = f"{title} {mm} mm"
        return title, ""
    return title_case(raw), typ


def main():
    products = json.loads(SRC_PRODUCTS.read_text())["products"]
    collections_raw = json.loads(SRC_COLLECTIONS.read_text())["collections"]
    membership = json.loads(SRC_MEMBERSHIP.read_text())

    prod_cols = defaultdict(list)
    for ch, handles in membership.items():
        for h in handles:
            if ch not in prod_cols[h]:
                prod_cols[h].append(ch)

    hidden = 0
    no_image = 0
    out_products = []
    by_handle = {}

    for p in products:
        title_raw = (p.get("title") or "").strip()
        if title_raw.lower() in HIDE_TITLES:
            hidden += 1
            continue
        images = [im["src"] for im in (p.get("images") or []) if im.get("src")]
        if not images:
            no_image += 1
            continue
        cols = [c for c in prod_cols.get(p["handle"], []) if c != "joyeria"]
        title, sub = clean_title_and_sub(p, cols)
        prices = [float(v["price"]) for v in p.get("variants") or [] if v.get("price") is not None]
        if not prices:
            continue
        options = []
        for o in p.get("options") or []:
            if o.get("name") == "Title" and o.get("values") == ["Default Title"]:
                continue
            options.append({"name": clean_option_name(o["name"]), "values": o["values"]})
        variants = []
        for v in p.get("variants") or []:
            variants.append({
                "o1": v.get("option1"),
                "o2": v.get("option2"),
                "o3": v.get("option3"),
                "price": float(v["price"]),
                "available": bool(v.get("available")),
            })
        item = {
            "handle": p["handle"],
            "title": title,
            "subtitle": sub,
            "type": p.get("product_type") or "",
            "collections": cols,
            "priceMin": min(prices),
            "priceMax": max(prices),
            "images": images[:8],
            "description": plain_text(p.get("body_html"))[:8],
            "options": options,
            "variants": variants,
        }
        out_products.append(item)
        by_handle[p["handle"]] = item

    col_rank = {}
    for ch, handles in membership.items():
        for i, h in enumerate(handles):
            col_rank[(ch, h)] = i

    def sort_key(item):
        if item["handle"] in FEATURED:
            return (0, FEATURED.index(item["handle"]))
        ranks = [col_rank.get((c, item["handle"]), 10**6) for c in item["collections"]]
        return (1, min(ranks) if ranks else 10**6, item["title"])

    out_products.sort(key=sort_key)

    counts = defaultdict(int)
    for item in out_products:
        for c in item["collections"]:
            counts[c] += 1

    official = {c["handle"]: c for c in collections_raw}
    out_cols = []
    for handle in MENU_ORDER:
        n = counts.get(handle, 0)
        if n <= 0:
            continue
        img_handle = CARD_IMAGE.get(handle)
        img = None
        if img_handle and img_handle in by_handle:
            img = by_handle[img_handle]["images"][0]
        else:
            first = next((p for p in out_products if handle in p["collections"] and p["images"]), None)
            img = first["images"][0] if first else None
        official_title = official.get(handle, {}).get("title") or DISPLAY_TITLE[handle]
        out_cols.append({
            "handle": handle,
            "title": DISPLAY_TITLE.get(handle, official_title),
            "officialTitle": official_title,
            "description": DISPLAY_DESC.get(handle, ""),
            "count": n,
            "image": img,
        })

    featured = [h for h in FEATURED if h in by_handle]
    hero = HERO_HANDLE if HERO_HANDLE in by_handle else (featured[0] if featured else out_products[0]["handle"])

    catalog = {
        "shop": {
            "name": "Littium Joyería",
            "email": "Ventas@littium.com",
            "url": "https://littium.com",
            "city": "Ciudad de México",
            "description": "En Joyería Littium son fabricantes directos en argollas de matrimonio y hermosos anillos de compromiso, todo elaborado artesanalmente.",
            "hours": "Lunes a viernes, 10:30 a 19:00 h",
        },
        "links": {
            "designer": "https://josekb-arch.github.io/disenador-anillos/",
            "ai": "https://josekb-arch.github.io/ai-anillos/",
        },
        "hero": hero,
        "featured": featured,
        "collections": out_cols,
        "products": out_products,
        "notes": {
            "excluded": ["Prueba", "FedEx urgente", "Pago"],
            "elYEllaReportedOnStore": 110,
            "elYEllaReturnedByApi": counts.get("argollas-el-y-ella", 0),
            "unpublishedInMenu": "73 argollas de cobalto y varios anillos de hombre no pertenecen a ninguna colección con productos en la tienda; tienen ficha pero no aparecen en el menú. La colección Joyería solo contenía el producto Prueba y se omitió.",
        },
    }

    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(catalog, ensure_ascii=False, separators=(",", ":")))
    print("products", len(out_products), "collections", [(c["handle"], c["count"]) for c in out_cols])
    print("hidden", hidden, "no_image", no_image, "json_bytes", OUT.stat().st_size)
    for col in out_cols:
        samples = [p for p in out_products if col["handle"] in p["collections"]][:3]
        print(f"\n== {col['title']} ({col['count']}) ==")
        for p in samples:
            print(f"  {p['handle']:40s} {p['title']} | {p['subtitle']}")
    orphans = [p for p in out_products if not p["collections"]]
    print("\norphans", len(orphans), Counter(p["type"] for p in orphans))
    print("n650", by_handle.get("n650"))
    for col in out_cols:
        titles = [p["title"] + " · " + p["subtitle"] for p in out_products if col["handle"] in p["collections"]]
        c = Counter(titles)
        dups = [(t, n) for t, n in c.items() if n > 1]
        if dups:
            print(f"DUPS in {col['handle']}: {len(dups)} groups, max {max(n for t,n in dups)} e.g. {dups[:4]}")


if __name__ == "__main__":
    main()
