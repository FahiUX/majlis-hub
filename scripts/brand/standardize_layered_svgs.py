#!/usr/bin/env python3
"""
Standardize all 12 WEEV master SVGs into clean semantic vector layers
(Base Colours, Shadows, Highlights, Line Art, W-Mark Silhouette, e-Cut Accent, Wordmark, Tagline)
inside a work folder (`preview/logos/layered-work/`), then prove 100% pixel-identical
rendering against `preview/logos/final/svg/` using rsvg-convert + Pillow.

Never modifies `preview/logos/final/`.
"""

import os
import glob
import subprocess
import tempfile
import xml.etree.ElementTree as ET
from PIL import Image, ImageChops

SRC_DIR = "preview/logos/final/svg"
OUT_DIR = "preview/logos/layered-work"

# Color classification for Tempa mascot paths
SHADOW_COLORS = {
    "#9D5F23", "#D3AB7E", "#F9D9AC", "#AD734F",
    "#CE8B1A", "#85436E", "#BFADBD", "#6E4420",
}
HIGHLIGHT_COLORS = {
    "#FDDD88", "#CDD1DF", "#FFFDF7", "#FFFFFF",
}
LINE_ART_COLORS = {
    "#2E1741", "#2F1842",
}


def strip_ns(tag: str) -> str:
    return tag.split("}")[-1] if "}" in tag else tag


def classify_tempa_path(fill: str) -> str:
    f = (fill or "").strip().upper()
    if f in LINE_ART_COLORS:
        return "line-art"
    if f in SHADOW_COLORS:
        return "shadows"
    if f in HIGHLIGHT_COLORS:
        return "highlights"
    return "base-colours"


def collect_tempa_paths(el: ET.Element) -> list[ET.Element]:
    """Flatten nested generic Illustrator <g> wrappers while preserving path order."""
    out = []
    for child in list(el):
        tag = strip_ns(child.tag)
        if tag == "path":
            out.append(child)
        elif tag == "g":
            out.extend(collect_tempa_paths(child))
    return out


def layer_tempa_group(tempa_g: ET.Element) -> ET.Element:
    """
    Restructure a flat <g id="tempa"> or Illustrator <g id="Layer_1"> into semantic layers
    while preserving 100% exact painter's z-order for overlapping fills/shadows/highlights.
    Consecutive paths sharing the same semantic role are grouped into clean
    `tempa-base-colours`, `tempa-shadows`, `tempa-highlights`, and `tempa-line-art` groups.
    """
    new_g = ET.Element("g", {"id": "tempa"})
    if "transform" in tempa_g.attrib:
        new_g.attrib["transform"] = tempa_g.attrib["transform"]

    cur_role = None
    cur_group = None
    counts = {"base-colours": 0, "shadows": 0, "highlights": 0, "line-art": 0}

    for path_el in collect_tempa_paths(tempa_g):
        role = classify_tempa_path(path_el.attrib.get("fill", ""))
        if role != cur_role:
            counts[role] += 1
            gid = f"tempa-{role}" if counts[role] == 1 else f"tempa-{role}-{counts[role]}"
            cur_group = ET.Element("g", {"id": gid, "data-layer": role})
            new_g.append(cur_group)
            cur_role = role
        cur_group.append(path_el)

    return new_g


def layer_w_mark_group(wm_g: ET.Element) -> ET.Element:
    new_g = ET.Element("g", {"id": wm_g.attrib.get("id", "w-mark")})
    if "transform" in wm_g.attrib:
        new_g.attrib["transform"] = wm_g.attrib["transform"]

    sil_g = ET.Element("g", {"id": "w-mark-silhouette"})
    acc_g = ET.Element("g", {"id": "w-mark-e-cut-accent"})

    for child in list(wm_g):
        fill = (child.attrib.get("fill") or "").strip().upper()
        if fill in {"#DB619B", "#F5B7D4"}:
            acc_g.append(child)
        else:
            sil_g.append(child)

    if len(sil_g) > 0:
        new_g.append(sil_g)
    if len(acc_g) > 0:
        new_g.append(acc_g)
    return new_g


def restructure_svg(src_path: str, out_path: str) -> None:
    ET.register_namespace("", "http://www.w3.org/2000/svg")
    tree = ET.parse(src_path)
    root = tree.getroot()

    new_root = ET.Element("svg", root.attrib)
    defs_el = ET.Element("defs")

    # Collect any clipPaths anywhere in root into <defs>
    for el in list(root):
        tag = strip_ns(el.tag)
        gid = el.attrib.get("id", "")
        if tag == "defs":
            for dchild in list(el):
                defs_el.append(dchild)
        elif tag == "g":
            # Pull clipPaths out of <g id="eev"> into <defs>
            cleaned_g = ET.Element("g", el.attrib)
            for child in list(el):
                if strip_ns(child.tag) == "clipPath":
                    defs_el.append(child)
                else:
                    cleaned_g.append(child)

            if gid in {"tempa", "Layer_1"} or len(collect_tempa_paths(cleaned_g)) > 20:
                new_root.append(layer_tempa_group(cleaned_g))
            elif gid == "w-mark":
                new_root.append(layer_w_mark_group(cleaned_g))
            else:
                new_root.append(cleaned_g)
        else:
            new_root.append(el)

    if len(defs_el) > 0:
        new_root.insert(0, defs_el)

    # Pretty indent for human readability
    ET.indent(new_root, space="  ")
    ET.ElementTree(new_root).write(out_path, encoding="utf-8", xml_declaration=False)


def prove_pixel_identical(orig_svg: str, new_svg: str, tmpdir: str) -> tuple[bool, int, int]:
    p1 = os.path.join(tmpdir, "orig.png")
    p2 = os.path.join(tmpdir, "new.png")
    subprocess.run(["rsvg-convert", "-w", "1024", orig_svg, "-o", p1], check=True)
    subprocess.run(["rsvg-convert", "-w", "1024", new_svg, "-o", p2], check=True)

    im1 = Image.open(p1).convert("RGBA")
    im2 = Image.open(p2).convert("RGBA")
    if im1.size != im2.size:
        return False, -1, -1

    diff = ImageChops.difference(im1, im2)
    bbox = diff.getbbox()
    if bbox is None:
        return True, 0, 0

    # Count non-zero diff pixels
    px = diff.getdata()
    nonzero = sum(1 for r, g, b, a in px if r or g or b or a)
    max_channel = max(max(c) for c in px)
    return False, nonzero, max_channel


def main():
    os.makedirs(OUT_DIR, exist_ok=True)
    svgs = sorted(glob.glob(os.path.join(SRC_DIR, "*.svg")))
    print(f"Standardizing {len(svgs)} master SVGs into {OUT_DIR}/...\n")

    all_ok = True
    with tempfile.TemporaryDirectory() as tmpdir:
        for src in svgs:
            name = os.path.basename(src)
            dst = os.path.join(OUT_DIR, name)
            restructure_svg(src, dst)
            ok, nonzero, max_ch = prove_pixel_identical(src, dst, tmpdir)
            status = "PIXEL-IDENTICAL (0 diff)" if ok else f"DIFF ({nonzero} px, max={max_ch})"
            if not ok:
                all_ok = False
            print(f"  {name:34s} -> {status}")

    print("\nSummary:", "12/12 SVGs 100% PIXEL-IDENTICAL!" if all_ok else "Some SVGs had pixel differences — inspect z-order!")


if __name__ == "__main__":
    main()
