// Binding indices follow the pinned portable WGSL, including gaps.
export const radix=[
  {
    "name": "radix_compactBlockCounts",
    "key": "fixed0",
    "slots": [
      [
        0,
        "frame"
      ],
      [
        1,
        "rawKeys"
      ],
      [
        2,
        "radix_compactBlockOffsets"
      ]
    ],
    "dispatch": "blocks"
  },
  {
    "name": "radix_compactScan",
    "key": "fixed1",
    "slots": [
      [
        0,
        "frame"
      ],
      [
        1,
        "radix_compactBlockOffsets"
      ],
      [
        2,
        "radix_compactCount"
      ]
    ],
    "dispatch": [
      1,
      1,
      1
    ]
  },
  {
    "name": "radix_compactScatter",
    "key": "fixed2",
    "slots": [
      [
        0,
        "frame"
      ],
      [
        1,
        "rawKeys"
      ],
      [
        2,
        "radix_compactBlockOffsets"
      ],
      [
        3,
        "keys"
      ],
      [
        4,
        "values"
      ]
    ],
    "dispatch": "blocks"
  },
  {
    "name": "radix_sortIndirectArgs",
    "key": "fixed3",
    "slots": [
      [
        0,
        "radix_sortIndirectArgs"
      ],
      [
        1,
        "admitted"
      ]
    ],
    "dispatch": [
      1,
      1,
      1
    ]
  },
  {
    "name": "radix_sortHistogram_0",
    "key": "fixed4",
    "slots": [
      [
        0,
        "admitted"
      ],
      [
        2,
        "keys"
      ],
      [
        3,
        "radix_sortBlockHistograms"
      ]
    ],
    "dispatch": "indirect"
  },
  {
    "name": "radix_sortScanBlocks",
    "key": "fixed5",
    "slots": [
      [
        0,
        "radix_sortIndirectArgs"
      ],
      [
        2,
        "radix_sortBlockHistograms"
      ],
      [
        3,
        "radix_sortDigitTotals"
      ]
    ],
    "dispatch": [
      256,
      1,
      1
    ]
  },
  {
    "name": "radix_sortScatter_0",
    "key": "fixed6",
    "slots": [
      [
        0,
        "admitted"
      ],
      [
        2,
        "radix_sortDigitTotals"
      ],
      [
        3,
        "keys"
      ],
      [
        4,
        "radix_sortBlockHistograms"
      ],
      [
        5,
        "radix_sortKeysB"
      ],
      [
        6,
        "radix_sortValuesB"
      ],
      [
        7,
        "values"
      ]
    ],
    "dispatch": "indirect"
  },
  {
    "name": "radix_sortHistogram_8",
    "key": "fixed7",
    "slots": [
      [
        0,
        "admitted"
      ],
      [
        2,
        "radix_sortKeysB"
      ],
      [
        3,
        "radix_sortBlockHistograms"
      ]
    ],
    "dispatch": "indirect"
  },
  {
    "name": "radix_sortScanBlocks",
    "key": "fixed8",
    "slots": [
      [
        0,
        "radix_sortIndirectArgs"
      ],
      [
        2,
        "radix_sortBlockHistograms"
      ],
      [
        3,
        "radix_sortDigitTotals"
      ]
    ],
    "dispatch": [
      256,
      1,
      1
    ]
  },
  {
    "name": "radix_sortScatter_8",
    "key": "fixed9",
    "slots": [
      [
        0,
        "admitted"
      ],
      [
        2,
        "radix_sortDigitTotals"
      ],
      [
        3,
        "radix_sortKeysB"
      ],
      [
        4,
        "radix_sortBlockHistograms"
      ],
      [
        5,
        "keys"
      ],
      [
        6,
        "values"
      ],
      [
        7,
        "radix_sortValuesB"
      ]
    ],
    "dispatch": "indirect"
  },
  {
    "name": "radix_sortHistogram_16",
    "key": "fixed10",
    "slots": [
      [
        0,
        "admitted"
      ],
      [
        2,
        "keys"
      ],
      [
        3,
        "radix_sortBlockHistograms"
      ]
    ],
    "dispatch": "indirect"
  },
  {
    "name": "radix_sortScanBlocks",
    "key": "fixed11",
    "slots": [
      [
        0,
        "radix_sortIndirectArgs"
      ],
      [
        2,
        "radix_sortBlockHistograms"
      ],
      [
        3,
        "radix_sortDigitTotals"
      ]
    ],
    "dispatch": [
      256,
      1,
      1
    ]
  },
  {
    "name": "radix_sortScatter_16",
    "key": "fixed12",
    "slots": [
      [
        0,
        "admitted"
      ],
      [
        2,
        "radix_sortDigitTotals"
      ],
      [
        3,
        "keys"
      ],
      [
        4,
        "radix_sortBlockHistograms"
      ],
      [
        5,
        "radix_sortKeysB"
      ],
      [
        6,
        "radix_sortValuesB"
      ],
      [
        7,
        "values"
      ]
    ],
    "dispatch": "indirect"
  },
  {
    "name": "radix_sortHistogram_24",
    "key": "fixed13",
    "slots": [
      [
        0,
        "admitted"
      ],
      [
        2,
        "radix_sortKeysB"
      ],
      [
        3,
        "radix_sortBlockHistograms"
      ]
    ],
    "dispatch": "indirect"
  },
  {
    "name": "radix_sortScanBlocks",
    "key": "fixed14",
    "slots": [
      [
        0,
        "radix_sortIndirectArgs"
      ],
      [
        2,
        "radix_sortBlockHistograms"
      ],
      [
        3,
        "radix_sortDigitTotals"
      ]
    ],
    "dispatch": [
      256,
      1,
      1
    ]
  },
  {
    "name": "radix_sortScatter_24",
    "key": "fixed15",
    "slots": [
      [
        0,
        "admitted"
      ],
      [
        2,
        "radix_sortDigitTotals"
      ],
      [
        3,
        "radix_sortKeysB"
      ],
      [
        4,
        "radix_sortBlockHistograms"
      ],
      [
        5,
        "keys"
      ],
      [
        6,
        "values"
      ],
      [
        7,
        "radix_sortValuesB"
      ]
    ],
    "dispatch": "indirect"
  }
];
