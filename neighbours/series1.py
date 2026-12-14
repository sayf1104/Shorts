#!/usr/bin/env python3
"""THE NEIGHBOURS, reeks 1 (ep02-ep21): script.json + captions.md uit een compacte opzet per aflevering.

Vaste opbouw (zelfde ritme als ep01, herkenbaar als serie):
  1 verteller: Doug heeft X (open lus A: wat gaat Gary doen?)      2 Doug schept op
  3 verteller: "Gary took that personally." (vaste zin)          4 Gary -> voorwerp niveau 1
  5 Doug droog                                                   6 verteller -> niveau 2
  7 Gary "kijk dan!" -> niveau 3 (lus A dicht)                   8 verteller: "But Doug just smiled..." (vaste zin, open lus B)
  9 Doug: de aanwijzing                                          10 verteller: twist (lus B dicht)
  11 Gary: laatste zin
  python3 neighbours/series1.py   -> schrijft neighbours/episodes/epNN/{script.json,captions.md}
"""
import json
from pathlib import Path

HERE = Path(__file__).resolve().parent

EPS = [
 dict(n=2, title="BBQ Battle", headline="BBQ WAR", prop="grill", music="sunny",
      l=["Doug had the neatest little *barbecue* on the street.", "Two burgers. Perfectly *grilled*.",
         "Two burgers? Hold my *tongs*.", "Hm. *Cute*.", "So Gary bought the biggest grill in *town*.", "Smell THAT, *Doug*!",
         "Gary... my sprinklers come on at *six*.", "It was six *o'clock*.", "...Anyone want a *soggy* burger?"],
      twist=dict(kind="soak", dur=2.4, dt=0.1, sounds=[[0, "water"], [0.15, "splash"]]), final_cam="gary",
      yt="My neighbour tried to out-grill me 🍔", hook=["Doug: two perfect burgers. Gary: the BIGGEST grill in town 🔥", "But Doug knows something about six o'clock..."],
      q="Team Gary or Team Doug?", tt="he really tried to out-grill me 🍔", pin="Would you have warned Gary? 👇", tags=["bbq", "grill"]),
 dict(n=3, title="Snowman Showdown", headline="SNOWMAN WAR", prop="snowman", music="xmas", snow=True, d_shade=True,
      l=["Doug built a tidy little *snowman*.", "Classic. Timeless. *Frosty*.",
         "Hold my *cocoa*.", "Hm. *Adorable*.", "So Gary used all the snow on the *block*.", "Top THAT, *Doug*!",
         "Gary... why did I build mine in the *shade*?", "Then the sun came *out*.", "...It's a snow *puddle*."],
      twist=dict(kind="melt", dur=2.8, dt=0.1, sounds=[[0.1, "hiss"], [1.6, "squish"]]), final_cam="medium",
      yt="My neighbour tried to build a bigger snowman ⛄", hook=["Doug: one tidy snowman. Gary: ALL the snow on the block ⛄", "But why did Doug build his in the shade...?"],
      q="Who wins this one?", tt="he really tried to beat my snowman ⛄", pin="Doug's tree was there the whole time 🌲👀", tags=["snowman", "winter"]),
 dict(n=4, title="Christmas Tree", headline="TALLEST TREE WINS", prop="xmastree", music="xmas", snow=True,
      l=["Doug had a small, perfect Christmas *tree*.", "Less is *more*, Gary.",
         "Hold my *candy cane*.", "Hm. *Festive*.", "So Gary bought the tallest tree in the *forest*.", "Look UP, *Doug*!",
         "Gary... did you put it in a *stand*?", "He did *not*.", "...I'm *fine*."],
      twist=dict(kind="collapse", dur=2.0, dt=0.25, sounds=[[0, "whoosh"], [0.72, "crash"]]), final_cam="low",
      yt="My neighbour tried to get a taller Christmas tree 🎄", hook=["Doug: a small, perfect tree. Gary: the tallest tree in the forest 🎄", "Doug only has one question..."],
      q="Has this ever happened to you?", tt="he really tried to beat my christmas tree 🎄", pin="Doug asked ONE question 😂 Did you see it coming? 👇", tags=["christmastree", "christmas"]),
 dict(n=5, title="Inflatable Santa", headline="BIGGEST SANTA WINS", prop="santa", music="xmas", snow=True,
      l=["Doug had a cute little inflatable *Santa*.", "Jolly. Modest. *Tasteful*.",
         "Modest is for *quitters*.", "Hm. *Bouncy*.", "So Gary pumped his Santa even *bigger*.", "Ho ho HO, *Doug*!",
         "Gary... what did you fill it *with*?", "Gary had filled it with *helium*.", "Doug! Get the *ladder*!"],
      twist=dict(kind="flyaway", dur=3.0, dt=0.15, sounds=[[0, "whoosh"], [0.2, "hiss"]]), final_cam="wide", final_emo="scared",
      yt="My neighbour tried to beat my inflatable Santa 🎅", hook=["Doug: a cute little Santa. Gary: a GIANT Santa 🎅", "But what exactly did Gary fill it with...?"],
      q="Would you get the ladder? 😂", tt="he really tried to beat my inflatable santa 🎅", pin="Gary is still up there 🎈 Should Doug help? 👇", tags=["santa", "christmas"]),
 dict(n=6, title="Fireworks Night", headline="BIGGEST FIREWORK WINS", prop="rocket", music="night", night=True,
      l=["Doug lit one sensible little *firework*.", "Safety first. Always *safety*.",
         "Safety is *boring*.", "Hm. *Brave*.", "So Gary bought the biggest rocket in *town*.", "Happy New Year, *Doug*!",
         "Gary... look at your *shirt*.", "It was caught on the *rocket*.", "Happy New *Year*!"],
      say11="Happy New Yeeeeear!",
      twist=dict(kind="launch", dur=3.0, dt=0.3, sounds=[[0, "rocket"], [1.5, "boom"]]), final_cam="wide", final_emo="scared",
      yt="My neighbour tried to beat my New Year firework 🎆", hook=["Doug: one sensible firework. Gary: the BIGGEST rocket in town 🎆", "But Doug spots a tiny problem..."],
      q="Happy New Year from Gary 😂 Where did he land?", tt="he really tried to beat my firework 🎆", pin="Safety first. Always safety 🧯 Team Doug? 👇", tags=["fireworks", "newyear"]),
 dict(n=7, title="Pool Party", headline="BIGGEST POOL WINS", prop="pool", music="sunny",
      l=["Doug set up a neat little *pool*.", "Refreshing. And very *tidy*.",
         "Tidy? Hold my *floaties*.", "Hm. *Splashy*.", "So Gary bought a bigger pool. Then a *bigger* one.", "Dive in THAT, *Doug*!",
         "Gary... how much does all that water *weigh*?", "Too *much*.", "...Pool *party*?"],
      twist=dict(kind="pop", dur=2.4, dt=0.15, sounds=[[0, "crash"], [0.05, "splash"], [0.3, "water"]]), final_cam="medium",
      yt="My neighbour tried to get a bigger pool 🏊", hook=["Doug: a neat little pool. Gary: the BIGGEST pool he could find 🏊", "Then Doug asks about the water..."],
      q="Who's cleaning this up? 👇", tt="he really tried to beat my pool 🏊", pin="The fence held 😂 Doug stayed dry. Team Doug? 👇", tags=["pool", "summer"]),
 dict(n=8, title="Dog Show", headline="BIGGEST DOG WINS", prop="dog", music="sunny",
      l=["Doug had a small, perfectly trained *dog*.", "Sit. Stay. *Good* boy.",
         "Oh yeah? *Watch* this.", "Hm. *Fluffy*.", "So Gary adopted the biggest dog at the *shelter*.", "Who's a big boy? *Biggest* boy!",
         "Gary... has he met the *mailman*?", "The mailman just turned the *corner*.", "Heel! *HEEL*!"],
      twist=dict(kind="runaway", dur=2.2, dt=0.25, sounds=[[0, "bark"], [0.3, "whoosh"]]), final_cam="wide", final_emo="scared",
      yt="My neighbour tried to get a bigger dog 🐕", hook=["Doug: a small, perfectly trained dog. Gary: the BIGGEST dog at the shelter 🐕", "Then Doug mentions the mailman..."],
      q="Big dog or small dog? 👇", tt="he really tried to get a bigger dog than me 🐕", pin="Gary got his steps in today 😂 Small dog or big dog? 👇", tags=["dog", "dogs"]),
 dict(n=9, title="New Car", headline="BIGGEST CAR WINS", prop="truck", music="sunny",
      l=["Doug bought a sensible little *car*.", "Great mileage. Very *responsible*.",
         "Responsible? Hold my *keys*.", "Hm. *Shiny*.", "So Gary bought a monster *truck*.", "Vroom vroom, *Doug*!",
         "Gary... your lawn used to be a *pond*.", "And it still *was*.", "...Does it *float*?"],
      twist=dict(kind="sink", dur=2.6, dt=0.1, sounds=[[0, "rumble"], [0.6, "splash"]]), final_cam="gary",
      yt="My neighbour tried to get a bigger car 🚙", hook=["Doug: a sensible little car. Gary: a MONSTER TRUCK 🚙", "But Doug knows something about Gary's lawn..."],
      q="Should Gary have checked first? 👇", tt="he really tried to beat my new car 🚙", pin="Does it float? 😂 Answer wrong only 👇", tags=["car", "monstertruck"]),
 dict(n=10, title="Leaf Pile", headline="BIGGEST LEAF PILE WINS", prop="leafpile", music="sunny",
      l=["Doug raked one neat little pile of *leaves*.", "Every leaf. In its *place*.",
         "Hold my *rake*.", "Hm. *Crunchy*.", "So Gary raked up every leaf on the *street*.", "Jump in THAT, *Doug*!",
         "Gary... check the *wind*.", "The wind *changed*.", "...I meant to do *that*."],
      twist=dict(kind="bury", dur=1.6, dt=0.1, color="#D9732B", leaves=True, sounds=[[0, "whoosh"], [0.4, "rumble"]]), final_cam="gary",
      yt="My neighbour tried to make a bigger leaf pile 🍂", hook=["Doug: one neat leaf pile. Gary: every leaf on the street 🍂", "Then Doug says: check the wind..."],
      q="Would you jump in it? 👇", tt="he really tried to beat my leaf pile 🍂", pin="He meant to do that. Obviously 😂👇", tags=["autumn", "fall"]),
 dict(n=11, title="Speaker War", headline="LOUDEST SPEAKER WINS", prop="speaker", music="sunny",
      l=["Doug played soft music on a tiny *speaker*.", "Classical. On *low*.",
         "Low? Hold my *remote*.", "Hm. *Loud*.", "So Gary bought a much bigger *speaker*.", "Hear THIS, *Doug*!",
         "Gary... what *volume* is that on?", "Maximum. Gary pressed *play*.", "...Where's my *moustache*?"],
      twist=dict(kind="blast", dur=2.2, dt=0.05, sounds=[[0, "blast"], [0.05, "boom"], [0.4, "whoosh"]]), final_cam="gary",
      yt="My neighbour tried to get louder speakers 🔊", hook=["Doug: soft music on a tiny speaker. Gary: the BIGGEST speaker ever 🔊", "Then Doug asks one question about the volume..."],
      q="Where did the moustache land? 👀", tt="he really tried to out-loud me 🔊", pin="Check Doug's lawn at the end 👀 Who saw where it landed? 👇", tags=["speaker", "music"]),
 dict(n=12, title="Mailbox", headline="BIGGEST MAILBOX WINS", prop="mailbox", music="sunny",
      l=["Doug had a classy little *mailbox*.", "Hand painted. Very *proper*.",
         "Proper? Hold my *stamps*.", "Hm. *Red*.", "So Gary built a much bigger *mailbox*.", "Mail THAT, *Doug*!",
         "Gary... the town has a size *limit*.", "And Gary got *mail*.", "...It's a *fine*."],
      twist=dict(kind="crush", dur=1.8, dt=0.2, sounds=[[0, "whoosh"], [0.55, "thud"]]), final_cam="low",
      yt="My neighbour tried to get a bigger mailbox 📬", hook=["Doug: a classy little mailbox. Gary: the BIGGEST mailbox on the street 📬", "But Doug knows the town rules..."],
      q="How big was the fine? 👇", tt="he really tried to beat my mailbox 📬", pin="You've got mail, Gary 😂📬👇", tags=["mailbox", "hoa"]),
 dict(n=13, title="Sunflower", headline="TALLEST SUNFLOWER WINS", prop="sunflower", music="sunny",
      l=["Doug grew one perfect little *sunflower*.", "Patience. Sunlight. *Love*.",
         "Hold my *fertilizer*.", "Hm. *Sunny*.", "So Gary used a whole truck of *fertilizer*.", "Biggest flower EVER, *Doug*!",
         "Gary... do you know what birds *eat*?", "Sunflower *seeds*.", "...Those were *my* seeds."],
      twist=dict(kind="birds", mode="eat", dur=3.0, dt=0.1, sounds=[[0, "chirps"], [1.2, "chirps"]]), final_cam="wide",
      yt="My neighbour tried to grow a bigger sunflower 🌻", hook=["Doug: one perfect sunflower. Gary: a WHOLE TRUCK of fertilizer 🌻", "Then Doug asks about the birds..."],
      q="Did you know birds love sunflower seeds? 👇", tt="he really tried to beat my sunflower 🌻", pin="The birds said thank you Gary 🐦😂👇", tags=["sunflower", "garden"]),
 dict(n=14, title="Hot Tub", headline="BIGGEST HOT TUB WINS", prop="hottub", music="sunny",
      l=["Doug had a cozy little hot *tub*.", "Nice and warm. *Perfect*.",
         "Hold my *towel*.", "Hm. *Steamy*.", "So Gary got a hot tub the size of a *pool*.", "Hotter than YOURS, *Doug*!",
         "Gary... what *temperature* is that?", "Gary had set it to *boil*.", "...Pass the *butter*?"],
      twist=dict(kind="lobster", dur=2.0, dt=0.1, sounds=[[0, "hiss"], [0.1, "boing"]]), final_cam="gary",
      yt="My neighbour tried to get a bigger hot tub ♨️", hook=["Doug: a cozy little hot tub. Gary: one the size of a POOL ♨️", "Then Doug asks about the temperature..."],
      q="What temperature would YOU set it to? 👇", tt="he really tried to beat my hot tub ♨️", pin="Gary is fine. Probably. 🦞👇", tags=["hottub", "spa"]),
 dict(n=15, title="Giant Pumpkin", headline="BIGGEST PUMPKIN WINS", prop="pumpkin", music="sunny",
      l=["Doug grew a neat little prize *pumpkin*.", "First prize. Again. *Naturally*.",
         "Hold my *shovel*.", "Hm. *Orange*.", "So Gary grew the biggest pumpkin in *history*.", "First prize is MINE, *Doug*!",
         "Gary... your garden is on a *hill*.", "And pumpkins *roll*.", "...Second *prize*?"],
      twist=dict(kind="roll", dur=1.8, dt=0.1, sounds=[[0, "rumble"], [0.65, "squish"]]), final_cam="low",
      yt="My neighbour tried to grow a bigger pumpkin 🎃", hook=["Doug: a neat little prize pumpkin. Gary: the biggest pumpkin in HISTORY 🎃", "But Doug knows something about Gary's garden..."],
      q="Does Gary still win first prize? 👇", tt="he really tried to beat my pumpkin 🎃", pin="Second prize is still a prize 😂👇", tags=["pumpkin", "halloween"]),
 dict(n=16, title="Bouncy Castle", headline="BIGGEST BOUNCY CASTLE", prop="castle", music="sunny",
      l=["Doug rented a little bouncy *castle*.", "For my nephew's *birthday*.",
         "Hold my *balloons*.", "Hm. *Inflated*.", "So Gary rented the biggest castle they *had*.", "I'm the KING, *Doug*!",
         "Gary... you're standing on the air *hose*.", "He *was*.", "...Still *bouncier*."],
      twist=dict(kind="deflate", dur=2.4, dt=0.3, sounds=[[0, "hiss"], [1.1, "thud"]]), final_cam="medium",
      yt="My neighbour tried to get a bigger bouncy castle 🏰", hook=["Doug: a little bouncy castle. Gary: the BIGGEST castle they had 🏰", "Then Doug looks at Gary's feet..."],
      q="Bouncy castle: kids only or adults too? 👇", tt="he really tried to beat my bouncy castle 🏰", pin="Still bouncier 😂 Agree? 👇", tags=["bouncycastle", "party"]),
 dict(n=17, title="Fountain", headline="BIGGEST FOUNTAIN WINS", prop="fountain", music="sunny",
      l=["Doug had an elegant little garden *fountain*.", "Very calming. Very *zen*.",
         "Hold my *hose*.", "Hm. *Wet*.", "So Gary connected his to the fire *hydrant*.", "Calm THIS, *Doug*!",
         "Gary... where's the *off* switch?", "There *wasn't* one.", "...Little *help*?"],
      twist=dict(kind="geyser", dur=2.6, dt=0.1, sounds=[[0, "splash"], [0.1, "water"]]), final_cam="wide", final_emo="scared",
      yt="My neighbour tried to build a bigger fountain ⛲", hook=["Doug: an elegant little fountain. Gary: hooked his up to the FIRE HYDRANT ⛲", "Then Doug asks about the off switch..."],
      q="How long was Gary up there? 👇", tt="he really tried to beat my fountain ⛲", pin="Very calming. Very zen 😂 Team Doug? 👇", tags=["fountain", "garden"]),
 dict(n=18, title="Snow Fort", headline="BIGGEST SNOW FORT WINS", prop="snowfort", music="xmas", snow=True,
      l=["Doug built a cozy little snow *fort*.", "Small. Cozy. *Warm*.",
         "Hold my *mittens*.", "Hm. *Chilly*.", "So Gary built a snow *castle*.", "Conquer THAT, *Doug*!",
         "Gary... look at your *roof*.", "It was full of *snow*.", "...I *surrender*."],
      twist=dict(kind="bury", dur=1.6, dt=0.15, color="#F4FAFF", sounds=[[0, "rumble"], [0.3, "whoosh"]]), final_cam="gary",
      yt="My neighbour tried to build a bigger snow fort ❄️", hook=["Doug: a cozy little snow fort. Gary: a whole snow CASTLE ❄️", "Then Doug points at Gary's roof..."],
      q="Who wins the snowball fight now? 👇", tt="he really tried to beat my snow fort ❄️", pin="Look at Gary's roof from the start 👀👇", tags=["snow", "winter"]),
 dict(n=19, title="Statue", headline="BIGGEST STATUE WINS", prop="statue", music="sunny",
      l=["Doug had a classy little *birdbath*.", "For the birds. *Generous*, really.",
         "Hold my *chisel*.", "Hm. *Artsy*.", "So Gary built a giant statue of *himself*.", "Bow down, *Doug*!",
         "Gary... where do you think the birds *sit*?", "Right on Gary's *head*.", "...It's still a good *likeness*."],
      twist=dict(kind="birds", mode="splat", dur=3.0, dt=0.1, sounds=[[0, "chirps"], [0.8, "squish"], [1.3, "squish"]]), final_cam="wide",
      yt="My neighbour built a giant statue of himself 🗿", hook=["Doug: a classy little birdbath. Gary: a GIANT statue of himself 🗿", "Then Doug asks about the birds..."],
      q="Is it a good likeness? 👇", tt="he really built a statue of himself 🗿", pin="Doug fed the birds. The birds visited Gary 🐦😂👇", tags=["statue", "birds"]),
 dict(n=20, title="Greenest Lawn", headline="GREENEST LAWN WINS", prop="paint", d_prop=None, music="sunny",
      l=["Doug had the greenest lawn on the *street*.", "Mowed in perfect *stripes*.",
         "Hold my *paint*.", "Hm. *Bright*.", "So Gary painted his whole *lawn*.", "And my HOUSE, *Doug*!",
         "Gary... is that paint *waterproof*?", "Then it started to *rain*.", "...At least I'm *green*."],
      twist=dict(kind="rain", dur=3.0, dt=0.1, sounds=[[0, "rain"], [1.2, "rain"]]), final_cam="gary",
      yt="My neighbour painted his lawn to beat mine 🟩", hook=["Doug: the greenest lawn on the street. Gary: green PAINT 🟩", "Then Doug asks one question..."],
      q="Is painting your lawn cheating? 👇", tt="he really painted his lawn to beat mine 🟩", pin="Gary is the greenest now. Technically he won 😂👇", tags=["lawn", "garden"]),
 dict(n=21, title="Garden Gnomes", headline="MOST GNOMES WINS", prop="gnomes", music="sunny",
      l=["Doug had one tasteful garden *gnome*.", "His name is *Gerald*.",
         "Hold my *wheelbarrow*.", "Hm. *Small*.", "So Gary bought a gnome *army*.", "Salute, *Doug*!",
         "Gary... you put them too *close*.", "One gnome *wobbled*.", "...Gnome *more*."],
      twist=dict(kind="domino", dur=2.6, dt=0.2, sounds=[[0, "clacks"], [2.0, "thud"]]), final_cam="wide",
      yt="My neighbour bought a gnome army 🧙", hook=["Doug: one tasteful gnome named Gerald. Gary: a gnome ARMY 🧙", "Then Doug says they're too close..."],
      q="Gnome more? Or gnome way? 👇", tt="he really bought a whole gnome army 🧙", pin="Gerald survived 🫡👇", tags=["gnomes", "garden"]),
]


def script_for(e):
    l = e["l"]
    tw = e["twist"]
    shake = {"collapse": 16, "crush": 18, "blast": 14, "roll": 12, "pop": 10, "sink": 6, "launch": 10, "deflate": 8}.get(tw["kind"], 0)
    tev = {"type": "twist", "kind": tw["kind"], "dur": tw["dur"], "at": "kw0", "dt": tw.get("dt", 0.1)}
    for k in ("mode", "color", "leaves"):
        if k in tw: tev[k] = tw[k]
    if shake: tev["shake"] = shake
    sounds = [{"type": "fx", "at": "kw0", "dt": tw.get("dt", 0.1) + d, "sound": s} for d, s in tw["sounds"]]
    start = {"layout": "props", "night": bool(e.get("night")), "snow": bool(e.get("snow")), "d_shade": bool(e.get("d_shade")),
             "g_prop": e["prop"], "g_level": 0, "d_prop": e.get("d_prop", e["prop"]), "d_level": 1,
             "emo": {"gary": "angry", "doug": "smug"}}
    final = {"who": "gary", "emo": e.get("final_emo", "sad"), "text": l[8], "cam": e.get("final_cam", "gary"), "react": {"doug": "smug"}}
    if e.get("say11"): final["say"] = e["say11"]
    lines = [
        {"who": "narrator", "text": l[0], "react": {"doug": "smug", "gary": "angry"}},
        {"who": "doug", "emo": "smug", "text": l[1], "cam": "doug"},
        {"who": "narrator", "text": "Gary took that *personally*.", "cam": "gary", "react": {"gary": "angry"}},
        {"who": "gary", "emo": "angry", "text": l[2], "cam": "gary", "pause": 0.55,
         "do": [{"type": "cam", "shot": "wide", "at": "end", "dt": 0.2},
                {"type": "set", "key": "g_level", "value": 1, "at": "end", "dt": 0.25, "sound": "grow", "shake": 5}]},
        {"who": "narrator", "text": l[4], "react": {"gary": "proud"}, "pause": 0.55,
         "do": [{"type": "set", "key": "g_level", "value": 2, "at": "end", "dt": 0.2, "sound": "grow", "shake": 8}]},
        {"who": "gary", "emo": "proud", "text": l[5], "react": {"doug": "smug"}, "pause": 0.45,
         "do": [{"type": "set", "key": "g_level", "value": 3, "at": "kw0", "sound": "grow", "shake": 12}]},
        {"who": "narrator", "text": "But Doug knew something Gary *didn't*.", "cam": "doug", "react": {"doug": "smug", "gary": "proud"}},
        {"who": "doug", "emo": "smug", "text": l[6], "cam": "doug", "pause": 0.3,
         "do": [{"type": "emo", "who": "gary", "emo": "shocked", "at": "end", "dt": 0.1}]},
        {"who": "narrator", "text": l[7], "cam": e.get("twist_cam", "wide"), "react": {"gary": "shocked"},
         "pause": round(tw["dur"] * 0.75 + 0.4, 2), "do": [tev] + sounds + [{"type": "emo", "who": "gary", "emo": "scared", "at": "kw0", "dt": tw.get("dt", 0.1) + 0.2}]},
        final,
        # loop: deze zin loopt naadloos over in de cold open (Gary die alweer overdrijft)
        {"who": "narrator", "text": "Gary took that *personally*.", "cam": e.get("final_cam", "gary"), "react": {"gary": "angry", "doug": "smug"}, "pause": 0},
    ]
    return {"id": f"ep{e['n']:02d}", "title": e["title"], "headline": e["headline"], "music": e["music"],
            "lead_in": 0.3, "pause": 0.25, "tail": 0.35, "speed": 1.07, "cover_line": 6, "cover_dt": 0.25,
            "cold_open": {"line": 6, "force": {"g_level": 3}}, "start_state": start, "lines": lines}


# YouTube-titels: derde persoon (zoals de verteller), max ~50 tekens zodat ze niet worden afgekapt, twist niet verklappen
YT_TITLE = {
    2: "He Bought The Biggest Grill In Town To Win 🔥", 3: "He Used ALL The Snow To Beat His Neighbour ⛄",
    4: "He Bought The Tallest Tree In The Forest 🎄", 5: "His Inflatable Santa Got WAY Too Big 🎅",
    6: "He Bought The Biggest Firework In Town 🎆", 7: "He Bought A Bigger Pool. Then A BIGGER One 🏊",
    8: "He Adopted The Biggest Dog At The Shelter 🐕", 9: "He Bought A Monster Truck To Beat His Neighbour 🚙",
    10: "He Raked Every Leaf On The Street 🍂", 11: "He Bought The Loudest Speaker Ever 🔊",
    12: "He Built A GIANT Mailbox To Beat His Neighbour 📬", 13: "He Used A Truck Of Fertilizer On One Sunflower 🌻",
    14: "He Got A Hot Tub The Size Of A Pool ♨️", 15: "He Grew The Biggest Pumpkin In History 🎃",
    16: "He Rented The Biggest Bouncy Castle 🏰", 17: "He Hooked His Fountain Up To A Fire Hydrant ⛲",
    18: "He Built A Snow CASTLE To Beat His Neighbour ❄️", 19: "He Built A Giant Statue Of Himself 🗿",
    20: "He Painted His Lawn To Beat His Neighbour 🟩", 21: "He Bought An Entire Gnome Army 🧙",
}
YT_TAGS = "the neighbours, gary and doug, neighbour war, neighbor, cartoon, animation, animated comedy, funny, comedy, storytime"

# postvolgorde (winter vóór kerst, vuurwerk op oudejaarsavond); het deelnummer in de captions volgt deze volgorde
POST_ORDER = [1, 5, 4, 3, 18, 11, 17, 20, 14, 8, 12, 15, 19, 16, 2, 13, 6, 7, 9, 10, 21]
PART = {ep: i + 1 for i, ep in enumerate(POST_ORDER)}


def captions_for(e):
    n, tags = PART[e["n"]], e["tags"]
    h1, h2 = e["hook"]
    return f"""# Captions ep{e['n']:02d}: {e['title']} (deel {n})

## YouTube Shorts
Titel:
```
{YT_TITLE[e['n']]}
```
Beschrijving:
```
{h1}
{h2}

{e['q']}

The Neighbours, part {n}. Watch them all in the playlist "The Neighbours".

#TheNeighbours #{tags[0]} #animation
```

## Instagram Reels
```
{h1}
{h2}

{e['q']}
The Neighbours, part {n}. Follow for part {n + 1} 🏡
#{tags[0]} #{tags[1]} #neighbours #animation #cartoon #funny #storytime #plottwist #comedy
```

## TikTok
```
{e['tt']} pt. {n} #{tags[0]} #neighbours #animation #fyp
```
Vastgepinde reactie:
```
{e['pin']}
```

## YouTube tags
```
{YT_TAGS}, {tags[0]}, {tags[1]}
```
"""


if __name__ == "__main__":
    for e in EPS:
        d = HERE / "episodes" / f"ep{e['n']:02d}"
        d.mkdir(parents=True, exist_ok=True)
        (d / "script.json").write_text(json.dumps(script_for(e), ensure_ascii=False, indent=1))
        (d / "captions.md").write_text(captions_for(e))
        print(d.name, e["title"])
