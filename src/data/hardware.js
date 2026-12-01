export const hardwareLessons = [
  {
    id: "pins",
    title: "Follow the address and data",
    short: "Bus & pins",
    minutes: 7,
    source: "Mock Q15, 18–19 · Brey pp. 302–306, 310–315",
    concept: "To read a byte, the CPU sends an address and memory sends data back. The same wires carry both, in turn.",
    steps: [
      {
        label: "Follow a memory read across the shared wires",
        visual: "                 T1: select a byte       Later: read that byte\nAD pins          CPU ──address──→ latch  CPU ←──data── memory\nALE              high, then falls        low\nAddress to RAM   follows the CPU         holds the saved address",
        note: "ALE lets a 74LS373 or 74LS573 latch follow the address while high. When ALE falls, the latch holds the address so the AD pins can switch to data. The upper address/status lines also need a latch."
      },
      {
        label: "Compare the wires on the two chips",
        visual: "Chip   Address bits   Data bits   Shared address/data pins\n8086       20            16             AD15–AD0\n8088       20             8              AD7–AD0",
        note: "Both can address 2²⁰ bytes. The 8086 uses BHE# to enable its upper data byte, D15–D8. The # marks an active-low signal."
      },
      {
        label: "Separate holding an address from driving a load",
        visual: "74LS373   hold address       ALE\n74LS244   one-way buffer     address / control\n74LS245   two-way buffer     data, direction set by DT/R",
        note: "Brey's fully buffered designs use 244 / 245 / 373 counts of 2 / 1 / 2 for the 8088 and 1 / 2 / 3 for the 8086. Buffers drive more loads and add propagation delay. The 8086 needs the extra data transceiver for its upper byte."
      },
      {
        label: "Match each signal to a job",
        visual: "ALE     capture address     BHE#   enable high data byte\nREADY   allow bus progress   TEST   checked by WAIT\nHOLD    request bus          HLDA   acknowledge HOLD\nDT/R    data direction       DEN#   enable data buffers",
        note: "When HOLD is granted in minimum mode, the CPU asserts HLDA and releases the buses. CLK supplies timing, VCC is +5 V, and both GND pins go to ground."
      }
    ],
    question: {
      prompt: "AD7–AD0 already carry data. How does memory still see the low address bits?",
      options: ["READY copies the address", "A latch saved them when ALE fell", "The 74LS245 stores the address"],
      correct: 1,
      why: "ALE controls the address latch. The saved address stays at the latch outputs while AD7–AD0 switch to data."
    },
    drill: {prompt: "From memory, sketch T1 and T2 onward on a shared AD wire. Label ALE and the latch output.", answer: "T1: AD = address and ALE is high. At ALE falling, the latch stores the address. After T1, the AD lines can carry data while latch outputs keep the address stable."},
    trap: "BHE# selects the upper data byte on the 8086. Both CPUs have 20 address bits."
  },
  {
    id: "clock",
    title: "Turn a crystal into a bus-cycle time",
    short: "Clock & bus cycle",
    minutes: 6,
    source: "Mock Q16 · Brey pp. 307–310, 315–316 · Figs. 9–9, 9–10",
    concept: "The crystal drives the 8284A. The CPU runs at one-third of that frequency. Each bus state lasts one CPU clock period.",
    steps: [
      {
        label: "Follow the clock tree",
        visual: "18 MHz crystal ──────────→ OSC    18 MHz\n       └────÷3────────────→ CLK     6 MHz\n                 └──÷2───→ PCLK    3 MHz",
        note: "CLK clocks the CPU. PCLK clocks peripherals. OSC tracks the crystal (or external frequency input if selected)."
      },
      {
        label: "Convert one clock period",
        visual: "T = 1 / CLK\nT in ns = 1,000 / CLK in MHz\n6 MHz → 1,000/6 ns ≈ 166.7 ns",
        note: "Carry the unrounded period through the calculation when possible."
      },
      {
        label: "Count the boxes",
        visual: "normal     [T1][T2]        [T3][T4]   4 clocks\n2 waits    [T1][T2][Tw][Tw][T3][T4]   6 clocks\n6 MHz →        666.7 ns or         1,000 ns",
        note: "One T state takes one CPU clock. The full cycle always includes T1 through T4, plus any waits."
      },
      {
        label: "Compare a read and a write after T1",
        visual: "       T2 command   Who drives data?   When is data taken?\nRead   RD# low      memory ──→ CPU     CPU samples at end of T3\nWrite  WR# low      CPU ──→ memory     memory takes it as WR# rises",
        note: "Both start with the CPU putting the address on the bus in T1. T4 closes the transfer and releases the command."
      }
    ],
    question: {
      prompt: "A 12 MHz crystal supplies the 8284A. How long does a full bus cycle with one wait state take?",
      options: ["250 ns", "1,000 ns", "1,250 ns"],
      correct: 2,
      why: "CLK = 12/3 = 4 MHz, so a T state is 250 ns. Five states × 250 ns = 1,250 ns."
    },
    drill: {prompt: "With a 30 MHz crystal, find CLK, PCLK, OSC, T, and the no-wait bus-cycle duration.", answer: "CLK = 10 MHz, PCLK = 5 MHz, OSC = 30 MHz, T = 100 ns, and 4T = 400 ns."},
    trap: "Use CLK for the period. The crystal and OSC run three times faster."
  },
  {
    id: "wait",
    title: "Give slow memory enough time",
    short: "Wait states",
    minutes: 7,
    source: "Mock Q17 · Brey pp. 316–322 · Figs. 9–14, 9–18",
    concept: "A full bus cycle takes four clocks before waits. Memory has a shorter window to see a stable address and deliver valid data.",
    steps: [
      {
        label: "Compare the full cycle with the read window",
        visual: "                [T1] [T2] [Tw if needed] [T3] [T4]\nFull cycle      |───────────────────────────────→|\nRead deadline   |──────────────────────────→|\n\nFull cycle  = (4 + waits)T\nRead window = (3 + waits)T − TCLAV − TDVCL",
        note: "TCLAV is how long memory waits for a valid address. TDVCL is how early the CPU needs data before it samples. Both reduce the time memory can use."
      },
      {
        label: "Compute the budget at 4 MHz",
        visual: "T = 1,000/4 = 250 ns\nTCLAV = 100 ns     TDVCL = 25 ns\n0 waits  →  3(250) − 100 − 25 = 625 ns\n1 wait   →  625 + 250 = 875 ns\n2 waits  →  875 + 250 = 1,125 ns",
        note: "Each wait contributes one more T. For 900 ns memory, 1 wait gives 875 ns, so 2 waits are needed. Pick the first budget that meets or exceeds the memory's access time."
      },
      {
        label: "Trace what READY does",
        visual: "READY high at sample  →  [T1][T2]    [T3][T4]\nREADY low at sample   →  [T1][T2][Tw][T3][T4]\n                         high during Tw lets T3 follow",
        note: "In Brey's sequence, READY is checked at the end of T2 and again during inserted wait states. Fig. 9–18 shows repeated waits generated by the circuit."
      }
    ],
    question: {
      prompt: "The no-wait budget is 400 ns and T is 150 ns. What is the smallest number of waits for 560 ns memory?",
      options: ["0", "1", "2"],
      correct: 2,
      why: "One wait gives 550 ns. Two waits give 700 ns, which meets the 560 ns access time."
    },
    drill: {prompt: "At 5 MHz, TCLAV = 105 ns and TDVCL = 25 ns. Find the no-wait window and the smallest number of waits for 850 ns memory.", answer: "T = 200 ns. Window = 3(200) − 105 − 25 = 470 ns. One wait gives 670 ns. Two give 870 ns, so use two."},
    trap: "For minimum waits, round the number of extra clocks up. Equality meets the budget."
  },
  {
    id: "mode",
    title: "Choose minimum or maximum mode",
    short: "Modes & interrupts",
    minutes: 6,
    source: "Mock Q18, 20 · Brey pp. 303–306, 323–325",
    concept: "The mode pin determines who generates bus control. Minimum mode is for a simpler single-processor system. Maximum mode supports an external coprocessor such as the 8087.",
    steps: [
      {
        label: "Draw the two signal paths",
        visual: "MN/MX# = 1   CPU ── RD#/WR#/ALE ─────────────→ bus\nMN/MX# = 0   CPU ── S2:S1:S0 ──→ 8288 ──────→ bus\n             CPU ── QS1:QS0 ────────────────→ 8087",
        note: "Connect MN/MX# to +5 V for minimum mode or ground for maximum mode. In maximum mode, the 8288 decodes status bits and generates bus commands. QS1 and QS0 expose instruction-queue status to the 8087."
      },
      {
        label: "Follow two interrupt routes",
        visual: "INTR → IF = 1? → CPU acknowledges using INTA#\nNMI  → directly accepted regardless of IF → vector 2",
        note: "INTR is a maskable interrupt request. INTA# is its acknowledge. NMI is the nonmaskable interrupt input, commonly used for urgent hardware events."
      },
      {
        label: "Know where reset lands",
        visual: "RESET → CS:IP = FFFF:0000 → physical FFFF0h\n      → IF = 0",
        note: "After reset, the first fetch is at FFFF0h, and maskable INTR is disabled. Minimum mode can generate its control signals directly and avoids the 8288."
      }
    ],
    question: {
      prompt: "Which setup supports an 8087 coprocessor?",
      options: ["MN/MX# high, use HOLD and HLDA", "MN/MX# low, with the 8288 generating bus commands", "MN/MX# high, with PCLK driving the data bus"],
      correct: 1,
      why: "Ground selects maximum mode. The 8288 turns the CPU's status outputs into command signals."
    },
    drill: {prompt: "IF is clear just after reset. Which input can still request its interrupt, and what vector does it use?", answer: "NMI is taken regardless of IF and uses vector 2. INTR is masked while IF = 0."},
    trap: "MN/MX# low selects maximum mode. Remember that the # applies to MX."
  }
];
