"""Genera iconos y fichas. Uso: python3 tools/assets.py <carpeta con game-icons/icons>"""
import re, sys, os
GI = sys.argv[1]; OUT = os.path.join(os.path.dirname(__file__), "..", "assets")
ICONOS = {"caza":"delapouite/jet-fighter","piloto":"delapouite/plane-pilot","escuadron":"lorc/winged-emblem","blindaje":"lorc/checked-shield","fuel":"delapouite/fuel-tank","bengalas":"lorc/eclipse-flare","chaff":"lorc/cluster-bomb",
"radar":"lorc/radar-sweep","fijar":"delapouite/crosshair","buscar":"lorc/spyglass","datalink":"delapouite/share","eyectar":"lorc/parachute","radio":"delapouite/walkie-talkie","guerra-electronica":"lorc/aerial-signal","canon":"lorc/bullets","bomba":"delapouite/falling-bomb","cohetes":"lorc/missile-swarm",
"misil-corto":"lorc/rocket","misil-tierra":"lorc/incoming-rocket","misil-largo":"lorc/rocket-flight","movido":"delapouite/plain-arrow","actuado":"lorc/targeting","perdida":"delapouite/airplane-arrival","barrena":"lorc/tornado","dano":"lorc/cracked-shield",
"motor":"delapouite/rocket-thruster","control":"delapouite/gear-stick","armas":"delapouite/missile-launcher","compresores":"lorc/spiral-arrow","contramedidas":"lorc/eclipse-flare","sensores":"lorc/radar-dish","vectorial":"delapouite/rocket-thruster","auxiliares":"lorc/gears","supercrucero":"delapouite/speedometer","furtivo":"delapouite/stealth-bomber","multirol":"lorc/cycle",
"instalacion":"delapouite/control-tower","creditos":"delapouite/credits-currency","base":"delapouite/military-fort",
"duelista":"lorc/crossed-swords","canonero":"lorc/bullets","bailarin":"lorc/wingfoot","acrobata":"darkzaitzev/acrobatic","francotirador":"delapouite/crosshair","superviviente":"lorc/life-support","as":"delapouite/star-medal","veterano":"delapouite/medallist","probado":"delapouite/ribbon-medal","cazador":"lorc/eagle-emblem"}
FICHAS = {"aaa":"delapouite/missile-launcher","sam":"lorc/missile-pod","vehiculo":"delapouite/jeep","tanque":"lorc/battle-tank","helicoptero":"delapouite/helicopter","transporte":"delapouite/helicopter","lancha":"delapouite/speed-boat","fragata":"cathelineau/cruiser","destructor":"cathelineau/battleship","bunker":"quoting/bunker","radar":"lorc/radar-dish","instalacion":"delapouite/control-tower","globo":"lorc/parachute","zona":"delapouite/tower-flag"}
faltan=[]
def trazo(n):
    p=f"{GI}/{n}.svg"
    if not os.path.exists(p): faltan.append(n); return ""
    s=open(p).read(); P=re.findall(r'<path[^>]*\bd="([^"]+)"',s); P=[d for d in P if not re.match(r'^M0 0h512v512H0z',d)]
    return " ".join(P)
os.makedirs(f"{OUT}/iconos",exist_ok=True); os.makedirs(f"{OUT}/fichas",exist_ok=True)
for k,n in ICONOS.items(): open(f"{OUT}/iconos/{k}.svg","w").write(f'<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512"><path fill="#fff" d="{trazo(n)}"/></svg>')
BANDO={"azul":("#3158c4","#0c1538"),"roja":("#a51f1f","#2c0707"),"gris":("#6d777c","#1f2427")}
def base(b,w,h,dentro):
    a,z=BANDO[b]; m=14
    muescas="".join(f'<rect x="{x}" y="{y}" width="{ww}" height="{hh}"/>' for x,y,ww,hh in [(w/2-14,0,28,m+1),(w/2-14,h-m-1,28,m+1),(0,h/2-14,m+1,28),(w-m-1,h/2-14,m+1,28)])
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop stop-color="{a}"/><stop offset="1" stop-color="{z}"/></linearGradient></defs><rect x="2" y="2" width="{w-4}" height="{h-4}" rx="5" fill="#fff" stroke="#0b0d0f" stroke-width="4"/><g fill="{z}">{muescas}</g><rect x="{m}" y="{m}" width="{w-2*m}" height="{h-2*m}" fill="url(#g)"/>{dentro}</svg>'
# Siluetas cenitales propias, morro hacia arriba (mitad derecha; se refleja). Coordenadas: x desde el eje, y de morro a cola
SIL={"c":[(0,18),(4,34),(7,58),(11,66),(13,92),(52,132),(52,142),(14,134),(13,150),(30,166),(30,173),(10,170),(7,178),(0,178)],
"b":[(0,16),(4,32),(7,56),(12,78),(20,92),(54,122),(54,132),(16,136),(13,150),(32,166),(31,174),(8,172),(6,180),(0,180)],
"a":[(0,16),(5,34),(9,56),(18,64),(20,88),(62,128),(62,140),(22,138),(22,150),(40,164),(40,174),(18,172),(16,180),(6,180),(5,164),(0,164)],
"s":[(0,18),(8,44),(20,64),(24,84),(66,126),(62,138),(34,144),(46,160),(42,172),(22,166),(16,176),(7,172),(0,176)]}
UAV=[(0,40),(9,62),(74,136),(68,146),(20,130),(12,152),(0,148)]
B52=[(0,22),(9,36),(11,78),(88,118),(88,130),(11,110),(9,160),(32,174),(32,182),(0,180)]
HER=[(0,24),(11,34),(13,72),(90,78),(90,92),(13,98),(9,156),(36,164),(36,176),(0,178)]
B2=[(0,40),(92,118),(76,132),(54,112),(30,136),(12,120),(0,136)]
def sil(P,cx=100):
    d="M"+" L".join(f"{cx+x},{y}" for x,y in P)+" L"+" L".join(f"{cx-x},{y}" for x,y in reversed(P))+"Z"
    return f'<path d="{d}" fill="#fff" stroke="#0b0d0f" stroke-width="2" stroke-linejoin="round"/>'
for b in BANDO:
    for k,P in SIL.items(): open(f"{OUT}/fichas/caza-{k}-{b}.svg","w").write(base(b,200,200,sil(P)+f'<text x="172" y="180" text-anchor="end" font-family="Arial Narrow,Arial,sans-serif" font-weight="700" font-size="28" fill="#fff">{k.upper()}</text>'))
    for k,P in {"uav":UAV,"bombardero":B52,"hercules":HER,"b2":B2}.items(): open(f"{OUT}/fichas/{k}-{b}.svg","w").write(base(b,200,200,sil([(x*.82,y) for x,y in P])))
    for k,n in FICHAS.items():
        w=400 if k=="destructor" else 200; s=.27; open(f"{OUT}/fichas/{k}-{b}.svg","w").write(base(b,w,200,f'<path transform="translate({w/2-256*s},{100-256*s}) scale({s})" fill="#fff" d="{trazo(n)}"/>'))
for b,c in {"azul":"#3158c4","rojo":"#a51f1f"}.items():
    open(f"{OUT}/fichas/misil-{b}.svg","w").write(base("azul" if b=="azul" else "roja",200,200,'<path d="M100 24 L110 52 L110 74 L128 92 L128 100 L110 96 L110 146 L126 164 L126 172 L108 166 L108 178 L92 178 L92 166 L74 172 L74 164 L90 146 L90 96 L72 100 L72 92 L90 74 L90 52Z" fill="#fff" stroke="#0b0d0f" stroke-width="2"/>'))
print("faltan:",faltan)
