export const mockDecimal = {
  worked: [
    {
      n: 1,
      title: "Which adjustment runs first?",
      prompt: "Choose the instruction that prepares the operands before the arithmetic it supports.\nA. AAA\nB. AAM\nC. AAD\nD. DAS",
      steps: [
        {
          label: "Put each instruction beside its operation",
          visual: "ADD → AAA       MUL → AAM\nSUB → DAS       AAD → DIV",
          note: "C. AAD comes first. It combines AH and AL from two unpacked decimal digits into one ordinary number in AX for DIV."
        }
      ]
    },
    {
      n: 2,
      title: "Trace an ASCII sum through AAA",
      prompt: "Start with AX = 0038h. Execute ADD AL, '6', then AAA, then OR AX, 3030h. Find AL and AF after ADD, AX and CF after AAA, and the two ASCII characters after OR.",
      steps: [
        {
          label: "ADD the character codes",
          visual: "AL = 38h ('8')\n       + 36h ('6')\n       = 6Eh\nLow nibble: 8 + 6 = 14, so AF = 0",
          note: "AF tracks a carry out of four bits. The low sum E fits in four bits."
        },
        {
          label: "Carry into AH",
          visual: "AL: 6Eh + 06h → 74h → keep 04h\nAH: 00h + 01h → 01h\nAX = 0104h     CF = 1",
          note: "AAA sees low nibble E > 9, so it sets AF and CF and moves one decimal ten into AH."
        },
        {
          label: "Convert the digits to characters",
          visual: "AX           01 04\nOR 3030h     30 30\n             ─────\nResult       31 34  →  '1' '4'",
          note: "AX = 3134h. Reading AH followed by AL gives the ASCII string ‘14’."
        }
      ]
    },
    {
      n: 3,
      title: "Add 58 and 67 in packed BCD",
      prompt: "Put 58h in AL, add 67h, and run DAA. Give AL, AF and CF after ADD. Show the DAA corrections, final AL and CF, and the decimal total.",
      steps: [
        {
          label: "Track the flags from ADD",
          visual: "58h + 67h = BFh\n8 + 7 = Fh     → AF = 0\nBFh < 100h     → CF = 0",
          note: "Both original flags are clear. The low digit F still exceeds the decimal limit of 9."
        },
        {
          label: "Fix the ones and the hundreds",
          visual: "BFh + 06h = C5h     low F > 9\nC5h + 60h = 125h    original AL = BFh > 99h\nFinal AL = 25h      final CF = 1",
          note: "CF means an extra decimal hundred after DAA. Read 1 | 2 | 5 as 125 decimal."
        }
      ]
    },
    {
      n: 4,
      title: "Subtract 17 from 41 in packed BCD",
      prompt: "Put 41h in AL, subtract 17h, and run DAS. Find AL and AF after SUB, the correction, and final AL and CF.",
      steps: [
        {
          label: "Subtract the hex byte values",
          visual: "41h − 17h = 2Ah\n1 < 7     → AF = 1\n41h > 17h → CF = 0",
          note: "SUB needs a borrow into the low nibble. The full byte can cover the subtraction."
        },
        {
          label: "Subtract the ones correction",
          visual: "2Ah − 06h = 24h\nOriginal AL 2Ah ≤ 99h and original CF = 0\nFinal AL = 24h, CF = 0",
          note: "The original AL and CF leave the high correction off. The result is 24 decimal."
        }
      ]
    },
    {
      n: 5,
      title: "Split a product and combine a dividend",
      prompt: "(a) AL = 8 and BL = 6. Run MUL BL, then AAM. Show the division AAM performs and find AX.\n(b) AX = 0409h holds the unpacked digits 4 and 9. Run AAD, set BL to 7, and execute DIV BL. Find AX immediately after AAD, then the quotient and remainder.",
      steps: [
        {
          label: "(a) Split the binary product by ten",
          visual: "MUL BL     8 × 6 = 48 decimal → AX = 0030h\nAAM        48 = 10 × 4 + 8\n           AH = 04h   AL = 08h   AX = 0408h",
          note: "AAM stores the tens in AH and the ones in AL."
        },
        {
          label: "(b) Combine the digits before DIV",
          visual: "AAD        10 × 4 + 9 = 49 → AX = 0031h\nDIV BL     49 = 7 × 7 + 0\n           AL = 07h quotient   AH = 00h remainder",
          note: "DIV with an 8-bit divisor uses all of AX as its dividend and gives the quotient in AL."
        }
      ]
    },
    {
      n: 6,
      title: "Trace a subtraction that needs a borrow",
      prompt: "Start with AX = 0033h. Execute SUB AL, '7' and then AAS. Give AL and AF after SUB and AX and CF after AAS. Explain the corrected low digit and the change to AH.",
      steps: [
        {
          label: "Record the result of SUB",
          visual: "33h − 37h = FCh (low 8 bits)\n3 < 7 → AF = 1",
          note: "The byte subtraction also gives CF = 1. The ones digit needs a borrow."
        },
        {
          label: "Adjust the low digit and record the borrow",
          visual: "AL: FCh − 06h → F6h → keep 06h\nAH: 00h − 01h → FFh (wrap)\nAX = FF06h     CF = 1",
          note: "Borrow one ten to compute 13 − 7 = 6 for the ones column. AH records the borrow from the tens column, even though it started at zero."
        }
      ]
    },
    {
      n: 7,
      title: "Check the five adjustment rules",
      prompt: "Mark each claim true or false. Fix the false ones.\n(a) Unpacked BCD fits two digits in one byte.\n(b) DAA and DAS adjust AL, with no adjustment to AH.\n(c) Base-10 AAM divides AL by 10, placing the quotient in AH and remainder in AL.\n(d) AAA is the adjust instruction after adding two packed bytes.\n(e) When AAA applies its +6 correction, it sets CF to 1.",
      steps: [
        {
          label: "Check the storage format first",
          visual: "(a) False   Unpacked: one digit per byte\n            Packed: two digits per byte\n(b) True    DAA/DAS adjust AL and update flags",
          note: "AH is a separate register byte. Packed BCD keeps both digits inside AL."
        },
        {
          label: "Match the instruction to its output",
          visual: "(c) True    AAM: AH = quotient, AL = remainder\n(d) False   For packed addition: ADD → DAA\n(e) True    With the AAA correction: AF = CF = 1",
          note: "AAA adjusts the individual decimal digit after ADD. The carry is recorded in AH and CF."
        }
      ]
    }
  ],
  fresh: [
    {
      title: "Place each instruction in its pair",
      prompt: "For each row, insert AAA, DAS, AAM or AAD in the blank. Use each once.\n(a) Unpacked addition: ADD → ___\n(b) Packed subtraction: SUB → ___\n(c) Unpacked multiplication: MUL → ___\n(d) Unpacked division: ___ → DIV",
      steps: [
        {
          label: "Follow where the representation changes",
          visual: "(a) ADD → AAA             (c) MUL → AAM\n(b) SUB → DAS             (d) AAD → DIV",
          note: "AAM splits a product into digits. AAD combines two digits before division. ASCII or unpacked addition uses AAA, while packed subtraction uses DAS."
        }
      ]
    },
    {
      title: "Add two ASCII nines",
      prompt: "AH starts at 00h and AL holds the ASCII character ‘9’. Run ADD AL, '9', then AAA, then OR AX, 3030h. Give raw AL and AF, adjusted AX and CF, and the ASCII result.",
      steps: [
        {
          label: "Recognize a wrapped nibble",
          visual: "39h + 39h = 72h\n9 + 9 = 12h → AF = 1",
          note: "The low nibble is 2 after ADD because 18 decimal crossed the 16-value hex boundary."
        },
        {
          label: "Use AF to trigger AAA",
          visual: "72h + 06h → 78h → AL = 08h\nAH = 01h  → AX = 0108h, CF = 1\nAX OR 3030h → 3138h → '18'",
          note: "The incoming AF tells AAA to correct even though the visible low nibble is 2."
        }
      ]
    },
    {
      title: "Follow the carry out of packed addition",
      prompt: "Add packed 97h and 85h, then run DAA. Find raw AL, AF and CF, both correction decisions, and the final decimal result.",
      steps: [
        {
          label: "Keep the carry that does not fit in AL",
          visual: "97h + 85h = 11Ch\nAL = 1Ch   AF = 0   CF = 1",
          note: "7 + 5 fits in four bits but gives the hex digit C. The full byte sum exceeds FFh."
        },
        {
          label: "Act on the saved flags",
          visual: "1Ch + 06h = 22h     low C > 9\n22h + 60h = 82h     incoming CF = 1\nFinal AL = 82h, CF = 1 → 182 decimal",
          note: "The high correction runs because the original CF is set, even though the original AL is below 99h."
        }
      ]
    },
    {
      title: "Read a negative packed result",
      prompt: "Subtract packed 52h from 38h and run DAS. Report AL, AF and CF before DAS, show the corrections, and read the signed decimal result.",
      steps: [
        {
          label: "Check the nibble and the full byte",
          visual: "38h − 52h = −1Ah → AL = E6h\n8 ≥ 2 → AF = 0\n38h < 52h → CF = 1",
          note: "The hexadecimal subtraction needs a borrow across the whole byte."
        },
        {
          label: "Apply the high correction",
          visual: "Ones correction: skip\nHigh correction: E6h − 60h = 86h\nFinal AL = 86h, CF = 1 → 86 − 100 = −14",
          note: "Packed 86 represents the wrapped two-digit portion. CF records that a hundred was borrowed."
        }
      ]
    },
    {
      title: "Convert around multiplication and division",
      prompt: "(a) AL = 7 and BL = 9. Run MUL BL and then AAM. Find AX after each instruction.\n(b) AX = 0508h holds unpacked 58. Run AAD, then divide by BL = 9. Find AX after AAD and after DIV.",
      steps: [
        {
          label: "(a) Split 63 into two positions",
          visual: "MUL BL    7 × 9 = 63 → AX = 003Fh\nAAM       63 = 10 × 6 + 3 → AX = 0603h",
          note: "Place the tens digit 6 in AH and the ones digit 3 in AL."
        },
        {
          label: "(b) Combine first, then divide by 9",
          visual: "AAD       10 × 5 + 8 = 58 → AX = 003Ah\nDIV BL    58 = 9 × 6 + 4 → AX = 0406h",
          note: "For DIV by a byte, the low byte is the quotient 6 and the high byte is the remainder 4."
        }
      ]
    },
    {
      title: "Borrow from the existing tens digit",
      prompt: "Start with AH = 02h and AL = ASCII ‘1’. Run SUB AL, '9', then AAS. Give raw AL and AF, final AX and CF, and the decimal result.",
      steps: [
        {
          label: "Save the borrow into bit four",
          visual: "31h − 39h = F8h (low 8 bits)\n1 < 9 → AF = 1",
          note: "The low digit 8 looks valid after the subtraction. AF records that the subtraction borrowed."
        },
        {
          label: "Subtract the correction and the ten",
          visual: "AL: F8h − 06h → F2h → 02h\nAH: 02h − 01h → 01h\nAX = 0102h, CF = 1 → 21 − 9 = 12",
          note: "AAS reports a borrow from the ones column. The existing tens digit pays for it."
        }
      ]
    },
    {
      title: "Which claims survive a trace?",
      prompt: "Mark each true or false and explain.\n(a) Packed 18h encodes eighteen decimal.\n(b) After AAM splits a product of 8, AH contains 8.\n(c) AAD converts unpacked 49 to 31h in AL.\n(d) AAA can apply the correction when AL’s low nibble is 2.\n(e) A carry after DAA always means ADD already set CF.",
      steps: [
        {
          label: "Trace the values through their formats",
          visual: "(a) True    Packed [1 | 8] → 18 decimal\n(b) False   8 = 10 × 0 + 8 → AH = 0, AL = 8\n(c) True    49 decimal = 31h",
          note: "AAM and AAD convert between digits in two bytes and one ordinary numeric value."
        },
        {
          label: "Compare the flags before and after adjustment",
          visual: "(d) True    A low nibble of 2 still adjusts if AF = 1\n(e) False   Packed 58h + 67h → BFh, incoming CF = 0\n            DAA → 25h, CF = 1",
          note: "A hardware carry out of the hex byte and a decimal hundreds carry flag arise at different stages."
        }
      ]
    }
  ]
};
