export const decimalLessons = [
  {
    id: "unpacked",
    title: "Add two ASCII digits with AAA",
    short: "AAA / AAS",
    minutes: 7,
    source: "Mock Quiz 2 · Q2, Q6 · Brey pp. 173–175",
    concept: "The CPU adds the codes for ‘7’ and ‘8’ like any other numbers. Watch AAA turn that raw sum into the two digits of 15.",
    steps: [
      {
        label: "Put the first digit in AL",
        visual: "AX = 0037h\n     ┌──────┬──────┐\n     │  AH  │  AL  │\n     │  00  │  37  │  ← ASCII ‘7’\n     └──────┴──────┘\n\nASCII ‘7’ = 37h    ASCII ‘8’ = 38h",
        note: "AX holds two bytes. AH is the high byte, and AL is the low byte. A trailing h means hexadecimal. One hex digit is four bits, or a nibble. An ASCII digit has 3 in the high nibble and its numeric value in the low nibble."
      },
      {
        label: "Run ADD, then AAA",
        visual: "Start         AH:AL = 00:37\nADD AL, 38h   AH:AL = 00:6F   AF=0  CF=0\n                            0Fh + 06h = 15h\nAAA           AH:AL = 01:05   AF=1  CF=1\n                      ↑  ↑\n                    tens ones",
        note: "AAA adds 6, keeps the low nibble, and increments AH. Here F + 6 = 15h, so keeping 5 drops 16 decimal and the net change is 6 − 16 = −10. AAA adjusts if the low nibble exceeds 9 or AF reports a carry out of that nibble."
      },
      {
        label: "Make the two digits printable",
        visual: "After AAA     AX = 0105h   numeric digits 1 and 5\nOR AX, 3030h  AX = 3135h   ASCII characters ‘1’ and ‘5’",
        note: "OR sets the high nibble of each byte to 3. Record the decimal carry immediately after AAA. OR clears CF."
      },
      {
        label: "For subtraction, use AAS after SUB",
        visual: "Start         AH:AL = 01:32   one ten, then ASCII ‘2’\nSUB AL, 37h   AH:AL = 01:FB   AF=1  CF=1\nAAS           AH:AL = 00:05   AF=1  CF=1\n\n                         12 − 7 = 5",
        note: "The ones digit 2 needs to borrow from the tens. AAS sees AF = 1 or a low nibble above 9, subtracts 6, decrements AH, and keeps the corrected low digit."
      }
    ],
    trap: "AAA and AAS produce numeric digits. For output as text, set the high nibble of each valid digit to 3, as in OR AX, 3030h.",
    question: {
      prompt: "AH starts at 00h. ADD puts the sum of ASCII ‘4’ and ‘9’ in AL. What is AX right after AAA?",
      options: ["006Dh", "0103h", "3133h"],
      correct: 1,
      why: "34h + 39h = 6Dh. D exceeds 9, so AAA moves one ten into AH and keeps 03h in AL."
    },
    drill: {
      prompt: "AH = 01h and AL = ASCII ‘3’. Subtract ASCII ‘8’ from AL, then run AAS. Give raw AL, final AX, AF and CF.",
      answer: "SUB gives AL = FBh and AF = 1. AAS gives AX = 0005h and AF = CF = 1. The digits encode 13 − 8 = 5."
    }
  },
  {
    id: "packed",
    title: "Add or subtract two packed decimal digits",
    short: "DAA / DAS",
    minutes: 8,
    source: "Mock Quiz 2 · Q3–4 · Brey pp. 172–173",
    concept: "Add packed 69 and 58. You want 27 in AL and a carry of 1 for the extra hundred.",
    steps: [
      {
        label: "Read both nibbles as digits",
        visual: "One byte         high nibble   low nibble\nASCII ‘7’ 37h         3             7\nPacked  37 37h        3             7\n                      ↑             ↑\nPacked meaning      tens           ones",
        note: "In packed BCD, both nibbles are numeric digits. This lets one byte hold 00 through 99. DAA fixes packed addition and DAS fixes packed subtraction."
      },
      {
        label: "Give DAA the raw sum and both flags",
        visual: "ADD         69h + 58h = C1h   AF=1  CF=0\nDAA ones    C1h + 06h = C7h   AF=1 from 9 + 8\nDAA high    C7h + 60h = 127h  original C1h > 99h\n\nResult      AL = 27h   CF=1  →  127 decimal",
        note: "Check the ones against the low nibble and incoming AF. Check the hundreds against the original AL and incoming CF. Before DAA, CF describes a carry out of the whole hex byte. After DAA it describes the extra decimal hundred."
      },
      {
        label: "Run the same checks after SUB",
        visual: "SUB         42h − 17h = 2Bh   AF=1  CF=0\nDAS ones    2Bh − 06h = 25h   ones borrow\nDAS high    skip              original 2Bh ≤ 99h, CF=0\n\nResult      AL = 25h   CF=0  →  25 decimal",
        note: "The ones check triggers when the low nibble exceeds 9 or incoming AF = 1. The high check triggers when original AL > 99h or incoming CF = 1. DAA adds the corrections. DAS subtracts them."
      },
      {
        label: "Treat CF as the hundreds borrow after DAS",
        visual: "SUB         28h − 43h = E5h   AF=0  CF=1\nDAS ones    skip\nDAS high    E5h − 60h = 85h\n\nResult      AL = 85h   CF=1  →  85 − 100 = −15",
        note: "The result in AL wraps within two packed digits. CF tells you whether to subtract 100 from that value."
      }
    ],
    trap: "Write down AL, AF and CF straight after ADD or SUB. Run the adjust instruction while those flags still hold.",
    question: {
      prompt: "Packed 29h + 18h gives AL = 41h, AF = 1 and CF = 0. What decimal digit pair does DAA leave in AL?",
      options: ["41h", "47h", "A7h"],
      correct: 1,
      why: "AF = 1 triggers the +06h ones correction, even though the low nibble is 1. The original 41h and CF = 0 skip the +60h correction."
    },
    drill: {
      prompt: "Trace packed 52h − 38h through DAS. Give raw AL, the correction, final AL, and CF.",
      answer: "SUB gives AL = 1Ah, AF = 1, CF = 0. DAS subtracts 06h to produce 14h. The original AL and CF skip the high correction, so CF stays 0."
    }
  },
  {
    id: "muldiv",
    title: "Put AAM after MUL and AAD before DIV",
    short: "AAM / AAD",
    minutes: 6,
    source: "Mock Quiz 2 · Q1, Q5 · Brey pp. 173–175",
    concept: "Multiply 7 × 8 and split 56 into two digits. Then combine the digits 4 and 7 so the CPU can divide 47 by 6.",
    steps: [
      {
        label: "Split the product into tens and ones",
        visual: "AL = 07h, BL = 08h\nMUL BL      AX = 0038h = 56 decimal\nAAM         56 = 10 × 5 + 6\n            AH = 05h (tens)   AL = 06h (ones)\n            AX = 0506h",
        note: "MUL treats its input as an ordinary number. The product of two decimal digits fits in AL, and AAM divides that byte by 10. It puts the quotient in AH and the remainder in AL."
      },
      {
        label: "Combine the digits, then divide",
        visual: "Start       AH = 04h (tens)   AL = 07h (ones)\nAAD         10 × 4 + 7 = 47 → AX = 002Fh\nDIV BL      BL = 06h → 47 = 6 × 7 + 5\n            AL = 07h (quotient)   AH = 05h (remainder)",
        note: "AAD puts the combined number in AL and clears AH. DIV with a byte operand takes the whole AX as the dividend."
      }
    ],
    trap: "AAM puts the tens in AH. Byte DIV puts the quotient in AL.",
    question: {
      prompt: "AX holds the unpacked digits 6 and 3, written 0603h. What is AX immediately after AAD?",
      options: ["0063h", "0306h", "003Fh"],
      correct: 2,
      why: "AAD combines 6 × 10 + 3 into 63 decimal, or 3Fh, and clears AH."
    },
    drill: {
      prompt: "Starting with AX = 0705h, divide the unpacked decimal number 75 by 8. Give AX after AAD, then AL and AH after DIV.",
      answer: "AAD → AX = 004Bh (75 decimal). DIV by 8 → AL = 09h, AH = 03h because 75 = 8 × 9 + 3."
    }
  }
];
