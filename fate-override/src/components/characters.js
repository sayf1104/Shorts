// Cast registry. Generic stylised figures for illustrative reenactment: NOT likenesses of real people.
// Keep these stable across episodes: a character's look is part of the channel identity.
export const CHARACTERS = {
  // #1 Pittsburgh 1995 (no disguise; casual winter clothes)
  wheeler:   { seed: 11, skin: 0x7a4a2e, shirt: 0xd8d2c4, jacket: 0x3d5a3a, pants: 0x2b3340, hair: "buzz", hairColor: 0x161110, build: 1.12, eye: 0x2a1a10 },
  johnson:   { seed: 12, skin: 0x5e3a24, shirt: 0x8a2f2f, jacket: 0x262a33, pants: 0x30343c, hair: "buzz", hairColor: 0x111, build: 1.0, hat: "beanie", hatColor: 0x2b2b2b },
  // #5 Fairfield 2010
  fair_a:    { seed: 21, skin: 0xb98463, shirt: 0x6a6f78, jacket: 0x4a5160, hood: true, pants: 0x2d3a52, hair: "short", hairColor: 0x1d1510, build: 1.05 },
  fair_b:    { seed: 22, skin: 0xd9a988, shirt: 0x8c3b2e, jacket: 0x7a2a22, hood: true, pants: 0x3a3f48, hair: "short", hairColor: 0x3a2716, build: 0.9, height: 0.95, hat: "cap", hatColor: 0x1e2a44 },
  // #4 Chicago 2008 (winter)
  infante:   { seed: 31, skin: 0xe2b393, shirt: 0xb9c2c9, jacket: 0x4b3b2e, pants: 0x2e3238, hair: "short", hairColor: 0x4a3423, build: 1.0, hat: "beanie", hatColor: 0x2f3b4d, stubble: true },
  // #3 Norwalk 2010 (age 51)
  tolliver:  { seed: 41, skin: 0x6e4430, shirt: 0xc9b98f, jacket: 0x5d6b4a, pants: 0x3a3a3a, hair: "grey", hairColor: 0x9a958e, build: 1.05, stubble: true, mustache: true },
  driver:    { seed: 42, skin: 0xc68e6a, shirt: 0x2f5d8a, pants: 0x2a2a2a, hair: "short", hairColor: 0x222, hat: "cabbie", hatColor: 0x1f2f45, build: 1.1 },
  pedestrian:{ seed: 43, skin: 0xf0c7a6, shirt: 0xd08a2a, jacket: 0x9a5c2a, pants: 0x2d3340, hair: "bun", hairColor: 0x7a4a24, female: true, build: 0.9 },
  // #2 London 2011 (as described: white, unshaven, stocky, late 20s-30s, sunglasses + flat cap)
  london:    { seed: 51, skin: 0xe8b996, shirt: 0x9aa3ad, jacket: 0x2c2f36, pants: 0x23262c, hair: "short", hairColor: 0x3b2a1c, build: 1.18, hat: "flatcap", hatColor: 0x5b4c3d, glasses: "shades", stubble: true },
  cashier:   { seed: 52, skin: 0xd6a07c, shirt: 0xe9eef3, jacket: 0x1f3b5c, tie: 0x7a1f2b, pants: 0x1c2330, hair: "short", hairColor: 0x2a1b12, build: 0.98, lanyard: true },
  // bank staff / police / investigators
  teller:    { seed: 61, skin: 0xe9b998, shirt: 0xf2f2f2, jacket: 0x2e4a6b, pants: 0x232a35, hair: "long", hairColor: 0x5a3820, female: true, build: 0.88, skirt: false, lanyard: true },
  teller2:   { seed: 62, skin: 0x8d5a3b, shirt: 0xf2efe8, jacket: 0x49506a, pants: 0x262b36, hair: "bun", hairColor: 0x1a1210, female: true, build: 0.9, lanyard: true },
  officer:   { seed: 71, skin: 0xc99a76, shirt: 0x1d2b45, pants: 0x161d2e, hair: "short", hairColor: 0x222, hat: "police", build: 1.1, badge: true },
  detective: { seed: 72, skin: 0xd8a585, shirt: 0xe8e4da, jacket: 0x6b5a45, tie: 0x2b3a55, pants: 0x3a352f, hair: "short", hairColor: 0x2e2620, build: 1.05, mustache: true },
  professor: { seed: 73, skin: 0xefc6a8, shirt: 0xd9dde3, jacket: 0x5a4f6b, pants: 0x3a3a40, hair: "grey", hairColor: 0xb9b4ac, build: 1.0, glasses: "round" },
  viewer:    { seed: 81, skin: 0xb07a55, shirt: 0x6f8f5a, pants: 0x34404f, hair: "short", hairColor: 0x161110, build: 1.0, sleeves: "short" },
};
