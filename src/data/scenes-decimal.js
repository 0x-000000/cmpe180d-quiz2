export const decimalScenes = {
  unpacked: {
    0: {
      title: "Build AX from two bytes",
      tracks: [
        { label: "ASCII byte for ‘7’", style: "registers", tone: "lavender", cells: [
          { id: "hi", label: "High nibble", value: "—" },
          { id: "lo", label: "Low nibble", value: "—" }
        ] },
        { label: "CPU register", style: "registers", tone: "cyan", cells: [
          { id: "ah", label: "AH", value: "—" },
          { id: "al", label: "AL", value: "—" },
          { id: "ax", label: "AX", value: "—", tone: "lime" }
        ] }
      ],
      frames: [
        { action: "Read 37h", say: "ASCII is a lookup table for characters. The character ‘7’ is stored as the number 37h. The h means we’re writing it in hex.", values: { hi: "3", lo: "7" }, active: ["hi", "lo"] },
        { action: "Show the bits", say: "Each hex digit is four bits. The right four bits contain the numeric digit 7.", values: { hi: "0011", lo: "0111" }, active: ["lo"] },
        { action: "Load AX", say: "AH holds the left byte and AL holds the right byte. Together they read 0037h.", values: { ah: "00h", al: "37h", ax: "0037h" }, active: ["al", "ax"], transfer: ["lo", "al"] }
      ]
    },
    1: {
      title: "Watch ‘7’ + ‘8’ move through AX",
      tracks: [
        { label: "AX bytes", style: "registers", tone: "cyan", cells: [
          { id: "ah", label: "AH", value: "00h" },
          { id: "al", label: "AL", value: "37h" }
        ] },
        { label: "CPU flags", style: "registers", tone: "lavender", cells: [
          { id: "af", label: "AF", value: "—" },
          { id: "cf", label: "CF", value: "—" }
        ] },
        { label: "Ones correction", style: "flow", tone: "lime", cells: [
          { id: "low", label: "Low nibble", value: "—" },
          { id: "plus", label: "Add 6", value: "—" },
          { id: "keep", label: "Keep low 4 bits", value: "—" }
        ] }
      ],
      frames: [
        { action: "Start with 0037h", say: "AL holds ASCII ‘7’. AH starts at zero so it can count a decimal carry.", active: ["ah", "al"] },
        { action: "ADD AL, 38h", say: "37h + 38h = 6Fh. The low sum 7 + 8 fits in four bits, so AF, the flag for a carry out of those bits, is 0.", values: { al: "6Fh", af: "0", cf: "0", low: "F" }, active: ["al", "af", "low"] },
        { action: "AAA checks F", say: "F is 15 decimal. It fits in hex but exceeds the largest decimal digit, 9.", active: ["low"] },
        { action: "Add 6, then keep 5", say: "0Fh + 06h = 15h. Keeping the right hex digit drops 16 decimal. The net change is 6 − 16 = −10.", values: { plus: "15h", keep: "5" }, active: ["plus", "keep"] },
        { action: "Write 01:05", say: "AAA puts the carry in AH, the ones digit in AL, and sets AF and CF.", values: { ah: "01h", al: "05h", af: "1", cf: "1" }, active: ["ah", "al", "af", "cf"], transfer: ["keep", "al"] }
      ],
      predict: {
        at: 1,
        prompt: "AF is 0. Will AAA still apply the correction?",
        options: ["Yes, because F exceeds 9", "No, because CF is 0", "No, because AF is 0"],
        correct: 0,
        why: "AAA checks the low nibble and AF. Either F > 9 or AF = 1 is enough."
      }
    },
    3: {
      title: "Borrow one ten with AAS",
      tracks: [
        { label: "AX bytes", style: "registers", tone: "cyan", cells: [
          { id: "ah", label: "AH", value: "01h" },
          { id: "al", label: "AL", value: "32h" }
        ] },
        { label: "CPU flags", style: "registers", tone: "lavender", cells: [
          { id: "af", label: "AF", value: "—" },
          { id: "cf", label: "CF", value: "—" }
        ] },
        { label: "Decimal columns", style: "registers", tone: "lime", cells: [
          { id: "ten", label: "Tens", value: "1" },
          { id: "one", label: "Ones", value: "2 − 7" }
        ] }
      ],
      frames: [
        { action: "Start with one ten and two ones", say: "AH holds one ten. AL holds the ASCII code 32h for ‘2’.", active: ["ah", "al"] },
        { action: "SUB AL, 37h", say: "The low digit 2 needs a borrow to subtract 7. SUB records that borrow in AF.", values: { al: "FBh", af: "1", cf: "1" }, active: ["al", "af"] },
        { action: "AAS takes one ten", say: "That ten is spent in the ones column. AAS also subtracts 6 from FBh and keeps its low nibble.", values: { ten: "1 − 1", one: "12 − 7" }, active: ["ten", "one"] },
        { action: "Write 00:05", say: "AH falls from 1 to 0. AL holds 5. AF and CF are set because AAS used the borrow.", values: { ah: "00h", al: "05h", ten: "0", one: "5" }, active: ["ah", "al", "one"] }
      ],
      predict: {
        at: 1,
        prompt: "AH starts with one ten. What will AH hold once AAS uses it?",
        options: ["01h", "FFh", "00h"],
        correct: 2,
        why: "AAS decrements AH on a borrow. Here 01h − 1 = 00h."
      }
    }
  },
  packed: {
    1: {
      title: "Correct packed 69 + 58 with DAA",
      tracks: [
        { label: "Input to DAA", style: "registers", tone: "lavender", cells: [
          { id: "raw", label: "Original AL", value: "—" },
          { id: "af", label: "Incoming AF", value: "—" },
          { id: "cf", label: "Incoming CF", value: "—" }
        ] },
        { label: "Scratch calculation", style: "flow", tone: "cyan", cells: [
          { id: "start", label: "ADD", value: "69h + 58h" },
          { id: "ones", label: "After +06h", value: "—" },
          { id: "high", label: "After +60h", value: "—" }
        ] },
        { label: "Result after DAA", style: "registers", tone: "lime", cells: [
          { id: "carry", label: "Hundreds in CF", value: "—" },
          { id: "result", label: "Packed AL", value: "—" }
        ] }
      ],
      frames: [
        { action: "Load packed inputs", say: "The first nibble is the tens digit. The second is the ones digit.", active: ["start"] },
        { action: "ADD → C1h", say: "9 + 8 pushes past the nibble’s 16-value boundary. AF is set even though the new low digit is 1.", values: { raw: "C1h", af: "1", cf: "0", start: "C1h" }, active: ["raw", "af", "start"] },
        { action: "Correct the ones", say: "Incoming AF is 1, so DAA adds 06h. C1h becomes C7h.", values: { ones: "C7h" }, active: ["af", "ones"] },
        { action: "Correct the hundreds", say: "The original C1h exceeds 99h, so add 60h to C7h. The scratch result is 127h.", values: { high: "127h" }, active: ["raw", "ones", "high"] },
        { action: "Read 1 | 2 | 7", say: "AL can hold only 27h. DAA sets CF for the extra hundred, so the decimal result is 127.", values: { carry: "1", result: "27h" }, active: ["carry", "result"] }
      ],
      predict: {
        at: 1,
        prompt: "The low nibble of C1h is 1. What tells DAA to add 06h anyway?",
        options: ["The CF from ADD", "The AF from ADD", "The tens digit of 58h"],
        correct: 1,
        why: "AF caught the low-nibble carry. CF tracks a carry across the full byte."
      }
    },
    3: {
      title: "Use CF to read packed 28 − 43",
      tracks: [
        { label: "Input to DAS", style: "registers", tone: "lavender", cells: [
          { id: "raw", label: "Original AL", value: "—" },
          { id: "af", label: "Incoming AF", value: "—" },
          { id: "cf", label: "Incoming CF", value: "—" }
        ] },
        { label: "DAS and the decimal result", style: "flow", tone: "lime", cells: [
          { id: "low", label: "Ones check", value: "—" },
          { id: "high", label: "High check", value: "—" },
          { id: "res", label: "Read with CF", value: "—" }
        ] }
      ],
      frames: [
        { action: "Compare 28h and 43h", say: "The ones column can subtract 8 − 3. The whole packed byte needs a borrow.", active: ["af", "cf"] },
        { action: "SUB → E5h", say: "The byte wraps to E5h. AF is clear and CF is set.", values: { raw: "E5h", af: "0", cf: "1" }, active: ["raw", "af", "cf"] },
        { action: "Check the ones", say: "The low nibble is 5 and AF is clear. DAS skips the 06h correction.", values: { low: "Skip −06h" }, active: ["af", "low"] },
        { action: "Check the original AL and CF", say: "CF is 1, so DAS subtracts 60h from E5h. AL becomes 85h and CF stays set.", values: { high: "85h" }, active: ["cf", "high"] },
        { action: "Read 85 − 100", say: "Combine packed 85 with the borrow of one hundred. The result is −15.", values: { res: "−15" }, active: ["high", "res"] }
      ],
      predict: {
        at: 2,
        prompt: "After skipping the ones correction, what must DAS do next?",
        options: ["Stop and return E5h", "Subtract 60h because the original CF is 1", "Subtract 06h because CF is 1"],
        correct: 1,
        why: "The high correction uses the original AL and CF. CF = 1 triggers −60h."
      }
    }
  },
  muldiv: {
    0: {
      title: "Split 56 into 5 tens and 6 ones",
      tracks: [
        { label: "CPU registers", style: "registers", tone: "cyan", cells: [
          { id: "ah", label: "AH", value: "—" },
          { id: "al", label: "AL", value: "07h" },
          { id: "bl", label: "BL", value: "08h" },
          { id: "ax", label: "AX", value: "—" }
        ] },
        { label: "AAM’s division by ten", style: "flow", tone: "lime", cells: [
          { id: "product", label: "Product in decimal", value: "—" },
          { id: "q", label: "Quotient → AH", value: "—" },
          { id: "r", label: "Remainder → AL", value: "—" }
        ] }
      ],
      frames: [
        { action: "Load 7 and 8", say: "AL holds 7 and BL holds 8. Each input is already a numeric digit.", active: ["al", "bl"] },
        { action: "MUL BL", say: "MUL puts ordinary numeric 56 in AX. In hex, that is 0038h.", values: { ah: "00h", al: "38h", ax: "0038h", product: "56" }, active: ["ax", "product"] },
        { action: "Divide by 10 inside AAM", say: "56 = 10 × 5 + 6. Splitting by ten gets the two decimal digits.", values: { q: "5", r: "6" }, active: ["product", "q", "r"] },
        { action: "Store AH = 5 and AL = 6", say: "AAM saves the tens in AH and the ones in AL. AX now holds two separate digits.", values: { ah: "05h", al: "06h", ax: "0506h" }, active: ["ah", "al", "ax"] }
      ],
      predict: {
        at: 1,
        prompt: "Which digit will AAM put in AH?",
        options: ["6, from the remainder", "3, the first hex digit of 38h", "5, from the quotient"],
        correct: 2,
        why: "AAM divides decimal 56 by 10. The quotient 5 goes in AH."
      }
    },
    1: {
      title: "Combine 4 and 7, then divide 47 by 6",
      tracks: [
        { label: "CPU registers", style: "registers", tone: "cyan", cells: [
          { id: "ah", label: "AH", value: "04h" },
          { id: "al", label: "AL", value: "07h" },
          { id: "ax", label: "AX", value: "0407h" },
          { id: "bl", label: "BL", value: "06h" }
        ] },
        { label: "Decimal arithmetic", style: "flow", tone: "lime", cells: [
          { id: "aad", label: "AAD builds", value: "—" },
          { id: "q", label: "Quotient → AL", value: "—" },
          { id: "r", label: "Remainder → AH", value: "—" }
        ] }
      ],
      frames: [
        { action: "Start with unpacked 47", say: "AH contains the tens digit 4. AL contains the ones digit 7.", active: ["ah", "al"] },
        { action: "AAD builds 47", say: "AAD computes 10 × 4 + 7 and clears AH. AX is now 002Fh, the numeric value 47.", values: { ah: "00h", al: "2Fh", ax: "002Fh", aad: "47" }, active: ["ah", "al", "ax", "aad"] },
        { action: "DIV BL", say: "DIV reads AX and divides by BL. Six fits in 47 seven times, with five left over.", values: { q: "7", r: "5" }, active: ["bl", "q", "r"] },
        { action: "Write the quotient and remainder", say: "Byte DIV puts the quotient 7 in AL and the remainder 5 in AH.", values: { ah: "05h", al: "07h", ax: "0507h" }, active: ["ah", "al", "ax"] }
      ],
      predict: {
        at: 1,
        prompt: "This is DIV by a byte. Where will the remainder go?",
        options: ["AL", "AH", "BL"],
        correct: 1,
        why: "For DIV r/m8, AL receives the quotient and AH receives the remainder."
      }
    }
  }
};
