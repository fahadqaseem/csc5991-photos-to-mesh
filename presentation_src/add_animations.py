"""Add fade slide transitions and on-click fade animations to a pptxgenjs deck.

Shape naming convention (pptxgenjs objectName):
  a{N}_anything      -> fades in on click N
  a{N}x{M}_anything  -> fades in on click N, fades out on click M
Everything else is static.
"""
import re, sys, zipfile, shutil, os, tempfile

NAME_RE = re.compile(r'<p:cNvPr id="(\d+)" name="([^"]*)"')
ANIM_RE = re.compile(r'^a(\d+)(?:x(\d+))?_')


class Ids:
    def __init__(self):
        self.n = 2

    def next(self):
        self.n += 1
        return self.n


def set_vis(ids, spid, val, delay=0):
    return (f'<p:set><p:cBhvr><p:cTn id="{ids.next()}" dur="1" fill="hold"><p:stCondLst><p:cond delay="{delay}"/></p:stCondLst></p:cTn>'
            f'<p:tgtEl><p:spTgt spid="{spid}"/></p:tgtEl><p:attrNameLst><p:attrName>style.visibility</p:attrName></p:attrNameLst></p:cBhvr>'
            f'<p:to><p:strVal val="{val}"/></p:to></p:set>')


def effect(ids, spid, kind, node):
    cid = ids.next()
    if kind == 'in':
        body = set_vis(ids, spid, 'visible') + (
            f'<p:animEffect transition="in" filter="fade"><p:cBhvr><p:cTn id="{ids.next()}" dur="450"/>'
            f'<p:tgtEl><p:spTgt spid="{spid}"/></p:tgtEl></p:cBhvr></p:animEffect>')
        head = f'<p:cTn id="{cid}" presetID="10" presetClass="entr" presetSubtype="0" fill="hold" grpId="0" nodeType="{node}">'
    else:
        body = (f'<p:animEffect transition="out" filter="fade"><p:cBhvr><p:cTn id="{ids.next()}" dur="300"/>'
                f'<p:tgtEl><p:spTgt spid="{spid}"/></p:tgtEl></p:cBhvr></p:animEffect>') + set_vis(ids, spid, 'hidden', 299)
        head = f'<p:cTn id="{cid}" presetID="10" presetClass="exit" presetSubtype="0" fill="hold" grpId="1" nodeType="{node}">'
    return f'<p:par>{head}<p:stCondLst><p:cond delay="0"/></p:stCondLst><p:childTnLst>{body}</p:childTnLst></p:cTn></p:par>'


def build_timing(clicks):
    ids = Ids()
    groups = []
    for k in sorted(clicks):
        outer, inner = ids.next(), ids.next()
        effs = []
        for j, (spid, kind) in enumerate(clicks[k]):
            effs.append(effect(ids, spid, kind, 'clickEffect' if j == 0 else 'withEffect'))
        groups.append(f'<p:par><p:cTn id="{outer}" fill="hold"><p:stCondLst><p:cond delay="indefinite"/></p:stCondLst><p:childTnLst>'
                      f'<p:par><p:cTn id="{inner}" fill="hold"><p:stCondLst><p:cond delay="0"/></p:stCondLst><p:childTnLst>'
                      + ''.join(effs) + '</p:childTnLst></p:cTn></p:par></p:childTnLst></p:cTn></p:par>')
    return ('<p:timing><p:tnLst><p:par><p:cTn id="1" dur="indefinite" restart="never" nodeType="tmRoot"><p:childTnLst>'
            '<p:seq concurrent="1" nextAc="seek"><p:cTn id="2" dur="indefinite" nodeType="mainSeq"><p:childTnLst>'
            + ''.join(groups) +
            '</p:childTnLst></p:cTn><p:prevCondLst><p:cond evt="onPrev" delay="0"><p:tgtEl><p:sldTgt/></p:tgtEl></p:cond></p:prevCondLst>'
            '<p:nextCondLst><p:cond evt="onNext" delay="0"><p:tgtEl><p:sldTgt/></p:tgtEl></p:cond></p:nextCondLst></p:seq>'
            '</p:childTnLst></p:cTn></p:par></p:tnLst></p:timing>')


def fix_duplicate_ids(xml):
    """Make every cNvPr id unique on the slide; never renumber media pictures."""
    found = NAME_RE.findall(xml)
    counts = {}
    for i, _ in found:
        counts[i] = counts.get(i, 0) + 1
    if all(c == 1 for c in counts.values()):
        return xml, 0
    used = set(int(i) for i, _ in found)
    nxt = max(used) + 1
    matches = list(NAME_RE.finditer(xml))
    is_media = [xml.startswith('><a:hlinkClick r:id="" action="ppaction://media"/>', m.end()) for m in matches]
    seen = set(m.group(1) for m, med in zip(matches, is_media) if med)  # media pictures keep their ids
    out = []
    pos = 0
    changed = 0
    for m, med in zip(matches, is_media):
        i = m.group(1)
        out.append(xml[pos:m.start()])
        if med:
            out.append(m.group(0))
        elif i in seen:
            out.append(f'<p:cNvPr id="{nxt}" name="{m.group(2)}"'); nxt += 1; changed += 1
        else:
            out.append(m.group(0)); seen.add(i)
        pos = m.end()
    out.append(xml[pos:])
    return ''.join(out), changed


def process(src, dst):
    tmp = tempfile.mkdtemp()
    with zipfile.ZipFile(src) as z:
        z.extractall(tmp)
        names = z.namelist()
    sd = os.path.join(tmp, 'ppt', 'slides')
    report = []
    for fn in sorted(os.listdir(sd), key=lambda f: int(re.findall(r'\d+', f)[0]) if f.endswith('.xml') else 0):
        if not fn.endswith('.xml'):
            continue
        p = os.path.join(sd, fn)
        xml = open(p, encoding='utf-8').read()
        xml, nfix = fix_duplicate_ids(xml)
        clicks = {}
        for spid, name in NAME_RE.findall(xml):
            m = ANIM_RE.match(name)
            if not m:
                continue
            a = int(m.group(1)); clicks.setdefault(a, []).append((spid, 'in'))
            if m.group(2):
                clicks.setdefault(int(m.group(2)), []).append((spid, 'out'))
        # renumber clicks to 1..K in order
        trans = '<p:transition spd="med"><p:fade/></p:transition>'
        timing = build_timing(clicks) if clicks else ''
        xml = re.sub(r'<p:transition.*?</p:transition>|<p:transition[^>]*/>', '', xml, flags=re.S)
        xml = re.sub(r'<p:timing>.*?</p:timing>', '', xml, flags=re.S)
        if '</p:clrMapOvr>' in xml:
            xml = xml.replace('</p:clrMapOvr>', '</p:clrMapOvr>' + trans + timing, 1)
        else:
            xml = xml.replace('</p:cSld>', '</p:cSld>' + trans + timing, 1)
        open(p, 'w', encoding='utf-8').write(xml)
        report.append((fn, len(clicks), sum(len(v) for v in clicks.values()), nfix))
    if os.path.exists(dst):
        os.remove(dst)
    with zipfile.ZipFile(dst, 'w', zipfile.ZIP_DEFLATED) as z:
        for n in names:  # keep original order ([Content_Types].xml first)
            fp = os.path.join(tmp, n)
            if os.path.isdir(fp):
                continue
            z.write(fp, n)
    shutil.rmtree(tmp)
    return report


if __name__ == '__main__':
    rep = process(sys.argv[1], sys.argv[2])
    for fn, nclicks, neff, nfix in rep:
        print(f'{fn}: clicks={nclicks} effects={neff} id_fixes={nfix}')
