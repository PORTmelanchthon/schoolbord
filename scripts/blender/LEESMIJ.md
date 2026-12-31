# Doorsnede aarde in Blender
Maakt de beelden in `public/animaties/doorsnede/`. Nodig: Python 3.13 met `pip install bpy pillow scipy`.
Werkmap in de scripts is `/tmp/b/lagen/` (eerst aanmaken).

    python doorsnede.py lagen 0 '[["mantel-k",-1000,0,3640,1500,0.8],["hotspot-k",300,200,1700,1300,1.6],["subductie-p",330,250,520,420,2.0],["rug-p",820,300,380,260,2.0]]'
    python doorsnede.py wolken 40 '[["wolk",0,0,1640,260,1.4]]'
    python doorsnede.py rook 40 '[["rook",0,0,8,2,128]]'
    python doorsnede.py basis 26 '[["platen",0,0,1640,1025,2.0],["subductie",310,90,680,430,3.6],["rug",720,150,570,360,3.6],["hotspot",1020,120,620,390,3.6],["kern",-1000,0,3640,1500,1.1]]'
    python retouche.py && python naar-webp.py

Een taak is `[naam, x, y, breedte, hoogte, schaal]` in dezelfde beeldpunten als `doorsnede.html`. De camera staat ook in die html (functie `P`): wijzig ze samen.
