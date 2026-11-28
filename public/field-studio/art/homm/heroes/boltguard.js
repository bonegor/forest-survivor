export default {
  "name": "Sluicekeeper’s Jack",
  "palette": {
    "O": "#211e29",
    "b": "#303441",
    "c": "#4c5b6b",
    "m": "#79919c",
    "h": "#b4d1ce",
    "p": "#472b3b",
    "r": "#803d4c",
    "v": "#b45257",
    "e": "#d77869",
    "l": "#503639",
    "a": "#885646",
    "u": "#bc805b",
    "s": "#95604e",
    "f": "#cf906a",
    "t": "#f4c394",
    "g": "#d0a77c",
    "j": "#f5d6a2",
    "k": "#a66d42",
    "n": "#d89d61",
    "d": "#634330",
    "q": "#948571"
  },
  "head": {
    "at": [
      -9,
      -30
    ],
    "rows": [
      ".......OOOO",
      ".....ObmhhcO",
      "....ObmhhmmcO",
      "...ObcmmmmccbO",
      "..ObbcccmmmmhhOO",
      ".ObcmmbbsftOtO",
      "ObmccObsffttttO",
      "OObbO..OssflO",
      "......ObhhmfsO",
      "......ObcmmcO",
      ".......ObbbO"
    ]
  },
  "torso": {
    "at": [
      -6,
      -22
    ],
    "rows": [
      "...OObbbOO",
      "..OrbmmcccbO",
      ".OrvvvcmmccrO",
      "OrrvvvvrccrvO",
      "OrvvevvvrcrrO",
      "OprvvvvvrarrO",
      ".OprvvrruaapO",
      ".OrrrrraauapO",
      ".OpaauuaaabbO",
      "..ObbccmmbbO",
      ".OprvvrbrrpO",
      ".OrrvvrbrrrO",
      "OprrvvObprrO",
      "OprvrO..OprO",
      ".OOO.....OO"
    ]
  },
  "front": {
    "at": [
      -12,
      -15
    ],
    "rows": [
      ".....OaaO",
      ".....ObbO",
      ".ObmmmmccO",
      "OmknnnkacO",
      "OckkkkkacO",
      "OckkkkddcO",
      "ObdddddcbO",
      "OObbbbOOOO"
    ]
  },
  "arm": {
    "axis": 2,
    "elbow": 5,
    "wrist": 10,
    "rows": [
      ".ObbO",
      "OmmmcO",
      "OmcccO",
      ".OprrO",
      ".OrvvO",
      "ObcccbO",
      "OcccbbO",
      ".ObOObO",
      ".ObOOmcO",
      "..OcmhmO",
      "..ObccbO",
      "..OsggsO",
      "..OgjjgO",
      "...OggO"
    ]
  },
  "offArm": {
    "axis": 2,
    "elbow": 4,
    "wrist": 8,
    "rows": [
      ".ObbO",
      ".OcmcO",
      ".OccbO",
      ".OrrO",
      ".OprO",
      ".OlaO",
      ".OaacO",
      ".ObbcO",
      ".OsgsO",
      ".OgggsO",
      "..OgggO",
      "...OssO"
    ]
  },
  "leg": {
    "axis": 2,
    "knee": 5,
    "ankle": 9,
    "rows": [
      ".OppO",
      "OrvvrO",
      "OrrrvO",
      ".OrrrO",
      ".ObccO",
      ".OmhmcO",
      ".OcmmO",
      ".OcccO",
      ".OauaO",
      ".OalcO",
      ".OlaaaO",
      ".OaauuuO",
      "..ObbbbO"
    ]
  },
  "farLeg": {
    "axis": 2,
    "knee": 5,
    "ankle": 9,
    "rows": [
      ".OppO",
      ".OprrO",
      ".OprrO",
      ".OpprO",
      ".ObbbO",
      ".OccmO",
      ".ObccO",
      ".ObccO",
      ".OlaaO",
      ".OllbO",
      ".OllaaO",
      ".OlaaaaO",
      "..ObbbbO"
    ]
  },
  "weapon": {
    "grip": [
      7,
      9
    ],
    "support": [
      13,
      7
    ],
    "restAngle": 8,
    "restSquash": 0.97,
    "rows": [
      "...............bb",
      "..............q.cm",
      "............qq...mm",
      "OOO........q......mm",
      "bcmhhhhhhhhmmmmmmccmb",
      "OaacbbbbbbbbbbbbbbcbO",
      "OlalbbbbbbbbbbbbbbcmO",
      "ObllO.ObO.q..b.....cmO",
      ".ObO..bcO.q........mcO",
      "......ObO..q......mcb",
      ".....ckO...q.....mcb",
      ".....bb.....q...mcb",
      "............q..mcb",
      ".............qccb",
      ".............bcb"
    ]
  },
  "motion": {
    "action": "crossbow",
    "mainShoulder": [
      -3,
      -20
    ],
    "offShoulder": [
      2,
      -20
    ],
    "mainHand": [
      3,
      -13
    ],
    "offHand": [
      9,
      -15
    ],
    "nearHip": [
      -3,
      -10
    ],
    "farHip": [
      1,
      -10
    ],
    "nearFoot": -7,
    "farFoot": 5,
    "elbowSide": 1,
    "offElbowSide": 1,
    "stride": 4,
    "lift": 2.2,
    "bob": 0.8,
    "sway": 0.55,
    "breath": 0.45,
    "attackKeys": [
      {
        "t": 0,
        "main": [
          -1,
          0
        ],
        "off": [
          -1,
          1
        ],
        "angle": 6,
        "lean": -3,
        "dip": 1
      },
      {
        "t": 0.36,
        "main": [
          1,
          -2
        ],
        "off": [
          1,
          -2
        ],
        "angle": -2,
        "lean": 6,
        "dip": 1.5
      },
      {
        "t": 0.5,
        "main": [
          1,
          -2
        ],
        "off": [
          1,
          -2
        ],
        "angle": -3,
        "lean": 7,
        "dip": 2
      },
      {
        "t": 0.64,
        "main": [
          -1,
          -1
        ],
        "off": [
          -1,
          -1
        ],
        "angle": -4,
        "lean": 1,
        "dip": 1.5
      },
      {
        "t": 1,
        "main": [
          0,
          0
        ],
        "off": [
          0,
          0
        ],
        "angle": 0,
        "lean": 0,
        "dip": 0
      }
    ],
    "drop": [
      12,
      0
    ],
    "dropTime": 0.39,
    "fallSide": -1,
    "wisp": "original",
    "attackForms": {
      "windup": "latched"
    }
  },
  "forms": {
    "latched": {
      "weapon": {
        "grip": [
          7,
          9
        ],
        "support": [
          13,
          7
        ],
        "restAngle": 8,
        "restSquash": 0.97,
        "rows": [
          ".............bb",
          "...........qq.cm",
          "....rv...qq.....mm...b",
          "OOO..vvaaaaaaaaaaammccm",
          "bcmhhhhhhhhmmmmmmccmb",
          "OaacbbbbbbbbbbbbbbcbO",
          "OlalbbbbbbbbbbbbbbcmO",
          "ObllO.ObOq...b.....cmO",
          ".ObO..bcq.........mcO",
          "......ObOq.......mcb",
          ".....ckO.q......mcb",
          ".....bb...q....mcb",
          "..........q...mcb",
          "...........q.ccb",
          "............bcb"
        ]
      }
    }
  }
};
