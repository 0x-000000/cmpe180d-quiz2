import { busFrames } from "../CpuArtwork.js";

export const experiments = [
  {
    id: "bus",
    name: "Memory read",
    title: "How does the CPU read a byte?",
    intro:
      "RAM holds a byte at an address. Watch the same eight wires carry the address out and the byte back.",
    setting: "Memory response",
    variants: ["Ready", "Needs a wait"],
    lesson: "pins",
    question: 19,
    practice: 18,
    check: "When the wires switch to data, what keeps the address steady?",
    choices: ["The address latch", "The READY pin"],
    answer: 0,
    feedback: [
      "Yes. The latch keeps 34h on the address inputs while RAM sends the byte.",
      "READY tells the CPU whether to wait. Look for the chip that kept 34h after ALE fell.",
    ],
  },
  {
    id: "digits",
    name: "ASCII addition",
    title: "How do two characters become a sum?",
    intro:
      "The CPU adds character codes as ordinary numbers. Follow the two halves of AX to see how the result becomes printable.",
    setting: "Digits to add",
    variants: ["8 + 6", "9 + 9", "2 + 3"],
    lesson: "unpacked",
    question: 2,
    practice: 2,
    check: "Immediately after AAA, which byte holds the tens digit?",
    choices: ["AL, the low byte", "AH, the high byte"],
    answer: 1,
    feedback: [
      "AL keeps the ones digit. Look at the upper half of AX for the tens.",
      "Yes. AH holds tens and AL holds ones. OR then turns each digit into a character.",
    ],
  },
  {
    id: "jump",
    name: "Short jump",
    title: "Where does a short jump start?",
    intro:
      "The instruction stores a distance. Move the instruction pointer to see exactly where the CPU starts counting.",
    setting: "Destination",
    variants: ["Forward", "Backward", "Out of reach"],
    lesson: "jmp",
    question: 9,
    practice: 9,
    check: "Which address do you subtract from the target?",
    choices: ["Where the opcode lives", "The IP after both bytes"],
    answer: 1,
    feedback: [
      "The CPU has already read the opcode and its operand. Move past both bytes first.",
      "Yes. For these two-byte instructions, use target minus (starting IP + 2).",
    ],
  },
];
export const experimentById = new Map(
  experiments.map((item) => [item.id, item]),
);
export const hex = (value, digits = 2) =>
  value.toString(16).toUpperCase().padStart(digits, "0");

function memorySteps(variant) {
  return busFrames("read", variant).map((frame) => {
    const { id } = frame;
    const script = {
      T1: [
        "Send the address",
        "The CPU sends 34h on its eight shared pins. ALE = 1 opens the latch, a small circuit that can remember those bits.",
        "Save the address",
      ],
      T2: [
        "Hold the address",
        "ALE falls to 0. The latch keeps 34h, freeing the pins for data. RD# = 0 asks RAM to send the byte.",
        variant ? "Check READY" : "Read the byte",
      ],
      Tw1: [
        "Wait one clock",
        "READY was low at the end of T2. The CPU keeps RD# low for one more clock. READY is high at this sample, so T3 comes next.",
        "Read the byte",
      ],
      T3: [
        "Read the byte",
        "RAM drives A7h back on the same wires. The CPU samples it at the end of T3.",
        "Release the wires",
      ],
      T4: [
        "Release the wires",
        "RD# goes high. RAM lets go of the bus and the CPU keeps A7h. The wires are free for the next transfer.",
      ],
    }[id];
    return {
      tag: id,
      name: script[0],
      note: script[1],
      action: script[2],
      frame,
    };
  });
}

function digitSteps(variant) {
  const [a, b] = [
    [8, 6],
    [9, 9],
    [2, 3],
  ][variant];
  const total = a + b;
  const raw = 0x60 + total;
  const af = Number(total >= 16);
  const carry = Number(total >= 10);
  const ones = total % 10;
  const low = hex(raw & 15, 1);
  const why = af
    ? "The low four bits wrapped at 16, so AF is set."
    : carry
      ? `The low four bits hold ${low}h, which is greater than the largest decimal digit, 9.`
      : `The low four bits already hold ${ones}, a valid decimal digit. AF is clear.`;
  const make = (tag, name, note, action, ah, al, flags, equation) => ({
    tag,
    name,
    note,
    action,
    ah,
    al,
    flags,
    equation,
    a,
    b,
  });
  return [
    make(
      "Load",
      "Load the first character",
      `‘${a}’ is stored as ${hex(0x30 + a)}h in ASCII. Put that byte in AL and start AH at zero.`,
      "Add the codes",
      0,
      0x30 + a,
      null,
      `AL ← ‘${a}’`,
    ),
    make(
      "ADD",
      "Add the character codes",
      `${hex(0x30 + a)}h + ${hex(0x30 + b)}h gives ${hex(raw)}h. ${af ? "The low four bits overflowed, so AF becomes 1." : "The low four bits fit, so AF is 0."}`,
      "Adjust the digits",
      0,
      raw,
      { af, cf: 0 },
      `ADD AL, ‘${b}’`,
    ),
    make(
      "AAA",
      "Separate tens and ones",
      `${why} ${carry ? "AAA adds 6, keeps the low four bits in AL, and records one ten in AH." : "AAA keeps the low four bits and leaves AH at zero."}`,
      "Make it printable",
      carry,
      ones,
      { af: carry, cf: carry },
      "AAA",
    ),
    make(
      "OR",
      "Make both digits printable",
      `OR puts 3 in the high nibble of each byte. AH now encodes ‘${carry}’ and AL encodes ‘${ones}’. Read them together as “${carry}${ones}”.`,
      null,
      0x30 + carry,
      0x30 + ones,
      null,
      "OR AX, 3030h",
    ),
  ];
}

function jumpSteps(variant) {
  const origin = variant === 1 ? 0x0230 : 0x0100;
  const target = [0x0120, 0x01f0, 0x0182][variant];
  const next = origin + 2;
  const distance = target - next;
  const fits = distance >= -128 && distance <= 127;
  const op = variant === 1 ? "JNZ" : "JMP";
  const opcode = variant === 1 ? "75" : "EB";
  const encoded = fits ? hex(distance & 255) : null;
  const signed = distance < 0 ? `−${-distance}` : `+${distance}`;
  const make = (tag, name, note, action) => ({
    tag,
    name,
    note,
    action,
    origin,
    target,
    next,
    distance,
    fits,
    op,
    opcode,
    encoded,
    signed,
  });
  return [
    make(
      "Opcode",
      "Find the instruction",
      `At ${hex(origin, 4)}h, ${op} SHORT uses two bytes. One identifies the instruction and one holds a signed distance.${variant === 1 ? " Assume ZF = 0 so JNZ is taken." : ""}`,
      "Read both bytes",
    ),
    make(
      "Next IP",
      "Move IP past both bytes",
      `After reading the opcode and operand, IP is ${hex(next, 4)}h. This is the zero point for the jump.`,
      "Measure the distance",
    ),
    make(
      "Distance",
      "Count from the next IP",
      `${hex(target, 4)}h minus ${hex(next, 4)}h gives ${signed} bytes. A short jump can move back 128 bytes or forward 127.`,
      "Check the encoding",
    ),
    make(
      "rel8",
      fits ? "Encode the signed byte" : "Check the range",
      fits
        ? `${signed} fits. ${distance < 0 ? `For a negative distance, 256 − ${-distance} = ${256 + distance}, which is ${encoded}h.` : `Write decimal ${distance} as ${encoded}h.`} The machine bytes are ${opcode} ${encoded}.`
        : "+128 is one byte beyond the forward limit. This target needs a longer jump encoding.",
    ),
  ];
}

export function experimentSteps(id, variant) {
  if (id === "digits") return digitSteps(variant);
  if (id === "jump") return jumpSteps(variant);
  return memorySteps(variant);
}

const workedLessons = [
  "muldiv",
  "unpacked",
  "packed",
  "packed",
  "muldiv",
  "unpacked",
  "unpacked",
  "jmp",
  "jmp",
  "jmp",
  "jcc",
  "call",
  "loops",
  "search",
  "pins",
  "clock",
  "wait",
  "pins",
  "pins",
  "mode",
];
const practiceLessons = [...workedLessons];
practiceLessons[18] = "mode";
export function mockLinks(position, original) {
  const paired = position === 17 ? 19 : position === 18 ? 18 : position + 1;
  return {
    lesson: (original ? workedLessons : practiceLessons)[position],
    paired,
  };
}
