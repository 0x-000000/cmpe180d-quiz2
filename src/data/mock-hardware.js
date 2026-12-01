export const mockHardware = {
  worked: [
    {
      n: 15,
      title: "8086 vs. 8088",
      prompt: "Which listed difference between the 8086 and 8088 is correct?\n\nA. The 8086 has 20 address bits and the 8088 has 16.\nB. The 8086 has a 16-bit data bus and the 8088 has an 8-bit data bus.\nC. Only the 8086 supports maximum mode.\nD. The 8088 needs a 3.3 V supply.",
      steps: [
        {
          label: "Compare the external buses",
          visual: "                Address bus     Data bus\n8086              20 bits        16 bits\n8088              20 bits         8 bits",
          note: "The address tells the system where to look. The data bus width tells you how many bits can travel together in one transfer."
        },
        {
          label: "Select B",
          visual: "A ✗  Both have 20 address bits.\nB ✓  External data width is 16 vs. 8 bits.\nC ✗  Both support maximum mode.\nD ✗  Both use a nominal +5 V supply.",
          note: "Both can address 2²⁰ bytes. The narrower 8088 bus does not reduce that address space."
        }
      ]
    },
    {
      n: 16,
      title: "Clock generator and bus cycles",
      prompt: "A. For an 8284A with a 15 MHz crystal, find CLK, PCLK, OSC and the duration of one T state.\nB. Find the duration of one bus cycle with zero wait states and with two wait states.\nC. Repeat A and the zero-wait calculation for a 24 MHz crystal.",
      steps: [
        {
          label: "A · Divide the crystal frequency",
          visual: "15 MHz ────────────→ OSC  = 15 MHz\n       └─ ÷3 ──────→ CLK  =  5 MHz\n              └─ ÷2 → PCLK =  2.5 MHz\nT = 1,000 ns / 5 = 200 ns",
          note: "Calculate the processor's period from CLK. The crystal and the OSC output have the same frequency."
        },
        {
          label: "B · Count the T states",
          visual: "0 waits:  T1 → T2 →           T3 → T4 = 4T =   800 ns\n2 waits:  T1 → T2 → Tw → Tw → T3 → T4 = 6T = 1,200 ns",
          note: "Each inserted wait contributes one more 200 ns clock period."
        },
        {
          label: "C · Repeat at 24 MHz",
          visual: "OSC = 24 MHz        CLK = 24/3 = 8 MHz\nPCLK = 8/2 = 4 MHz  T   = 1,000/8 = 125 ns\nZero-wait cycle = 4 × 125 ns = 500 ns",
          note: "Multiply by four only when the question asks for a full zero-wait bus cycle."
        }
      ]
    },
    {
      n: 17,
      title: "Memory timing and READY",
      prompt: "An 8088 runs at 5 MHz, with TCLAV = 110 ns and TDVCL = 30 ns.\n\nA. Derive the maximum memory access time with no waits.\nB. For memory rated at 250 ns, 450 ns, 600 ns and 750 ns, give the minimum number of wait states for each.",
      steps: [
        {
          label: "A · Work from the read deadline",
          visual: "T = 1,000/5 = 200 ns\nstart T1                                      end T3\n   |-- 110 ns --|====== memory ======|-- 30 ns --|\n   |<------------------ 3T ------------------->|\nBudget = 3(200) − 110 − 30 = 460 ns",
          note: "TCLAV is the delay before the address becomes valid. TDVCL is how early the CPU needs the read data before sampling."
        },
        {
          label: "B · Add 200 ns per wait",
          visual: "Minimum waits       0       1       2\nAccess-time budget  460 ns  660 ns  860 ns",
          note: "READY low at the end of T2 inserts a wait. Use the first budget that is at least the memory's access time."
        },
        {
          label: "B · Check each device",
          visual: "250 ns ≤ 460 ns          → 0 waits\n450 ns ≤ 460 ns          → 0 waits\n460 ns < 600 ns ≤ 660 ns → 1 wait\n660 ns < 750 ns ≤ 860 ns → 2 waits",
          note: "An exact fit meets the timing requirement in this calculation."
        }
      ]
    },
    {
      n: 18,
      title: "Match pins to their functions",
      prompt: "Match each pin to one use.\n\n1. ALE   2. READY   3. TEST   4. NMI\n5. MN/MX#   6. BHE#   7. DT/R   8. HOLD\n\nA. Checked by WAIT.\nB. Selects minimum or maximum mode.\nC. Requests DMA access to the bus.\nD. Indicates that the AD lines carry an address.\nE. Enables D15–D8 on the 8086.\nF. Signals a vector 2 interrupt regardless of IF.\nG. Inserts wait states when low.\nH. Sets the direction of external data buffers.",
      steps: [
        {
          label: "Match the signals that manage the bus",
          visual: "1 ALE    → D   AD pins carry the address for the latch.\n2 READY  → G   Low at the sample inserts a wait.\n6 BHE#   → E   Low enables the upper data byte.\n7 DT/R   → H   Selects transmit or receive.\n8 HOLD   → C   Requests the bus for DMA.",
          note: "The CPU responds to a granted HOLD with HLDA and releases control of the buses."
        },
        {
          label: "Match the remaining control pins",
          visual: "3 TEST   → A   WAIT checks it.\n4 NMI    → F   Vector 2, independent of IF.\n5 MN/MX# → B   High = minimum, low = maximum.",
          note: "The # in these pin names indicates active low. BHE# and maximum-mode selection are asserted at logic 0."
        }
      ]
    },
    {
      n: 19,
      title: "Demultiplexing and buffering",
      prompt: "A. Why do shared address/data pins need to be demultiplexed? Which signal and chips do that?\nB. List the latches and buffers for Brey's fully buffered 8088 and 8086 designs. Why are the counts different?\nC. When do you need buffering, and what is the timing cost?",
      steps: [
        {
          label: "A · Keep the address after T1",
          visual: "CPU AD pins:   [ address in T1 ] → [ data later ]\nALE:           [     high      ] ↘ [ low        ]\n74LS373 out:   [    address    ] → [ held address ]",
          note: "Memory must keep seeing a valid address when the CPU reuses those pins for data. ALE lets the transparent latch follow the address in T1. When ALE falls, the latch holds it."
        },
        {
          label: "B · Read the chip counts by job",
          visual: "                          8088   8086\n74LS373 address latch       2      3\n74LS244 one-way buffer      2      1\n74LS245 two-way data        1      2",
          note: "The 8086 multiplexes eight additional address/data lines, so it adds a latch and a transceiver. Those address bits are now driven by the latch, so they no longer need the 8088 design's separate 74LS244."
        },
        {
          label: "C · Check fan-out and delay",
          visual: "More loads than the CPU can drive → add buffers\nMore stages in the signal path   → propagation delay",
          note: "Brey recommends buffering beyond 10 loads per output and gives lower limits for some logic families. Compare the load with the relevant fan-out rating. The added delay eats into the timing budget."
        }
      ]
    },
    {
      n: 20,
      title: "8087 coprocessor and reset",
      prompt: "An 8086 design includes an 8087 coprocessor. Choose the mode and say how to select it. Name two maximum-mode pins the design uses. Give one reason minimum mode is cheaper. On power-on reset, where does execution begin and what happens to IF?",
      steps: [
        {
          label: "Select maximum mode and find its pins",
          visual: "MN/MX# → ground (logic 0) → maximum mode\n8086 QS1 and QS0 ─────────→ 8087 queue status\n8086 S2:S1:S0 ────────────→ 8288 bus controller",
          note: "QS1 and QS0 are two valid pin examples. They tell the 8087 about the CPU's instruction queue."
        },
        {
          label: "Identify the extra hardware",
          visual: "Minimum mode:  CPU → bus control\nMaximum mode:  CPU → 8288 → bus control",
          note: "In minimum mode the CPU provides the control signals directly, so a design can omit the 8288."
        },
        {
          label: "Convert the reset address",
          visual: "CS:IP = FFFF:0000\nPhysical = FFFFh × 10h + 0000h = FFFF0h\nIF = 0 → maskable INTR is disabled",
          note: "The first instruction fetch is from physical address FFFF0h."
        }
      ]
    }
  ],
  fresh: [
    {
      title: "Identify the processor from a bus capture",
      prompt: "A logic analyzer shows the processor using multiplexed pins AD15–AD8 and a BHE# output.\n\nA. Is this an 8086 or 8088? How many address bits does it have?\nB. What appears on AD15–AD8 while ALE is high? What can those same pins carry later?\nC. Which two logical levels of BHE# enable and disable the upper byte?",
      steps: [
        {
          label: "A · Use the upper data byte as the clue",
          visual: "AD15–AD8 + BHE# → 8086\nAddress bus: 20 bits. External data bus: 16 bits.",
          note: "The 8088 has the same 20-bit address width and only eight multiplexed address/data lines."
        },
        {
          label: "B–C · Trace the two roles of the pins",
          visual: "ALE high in T1       AD15–AD8 = A15–A8\nData phase later    AD15–AD8 = D15–D8 when used\nBHE# = 0            upper byte enabled\nBHE# = 1            upper byte not enabled",
          note: "An address latch holds A15–A8 after the pins switch to their data role."
        }
      ]
    },
    {
      title: "Work backward from a PCLK measurement",
      prompt: "On an 8284A system, PCLK measures 3 MHz and a complete transaction measures 1.00 μs. Find CLK, the crystal frequency, OSC, the duration of one T state, and the number of waits in the transaction.",
      steps: [
        {
          label: "Recover the source clocks",
          visual: "PCLK = 3 MHz → ×2 → CLK = 6 MHz\nCLK  = 6 MHz → ×3 → crystal = OSC = 18 MHz\nT = 1,000/6 ns = 500/3 ns",
          note: "The measured clock is the peripheral clock, so reverse the two divider stages."
        },
        {
          label: "Subtract the four normal states",
          visual: "1.00 μs = 1,000 ns\n1,000 ÷ (500/3) = 6 total states\n6 − 4 = 2 wait states",
          note: "Keep the exact period until dividing. Rounding it first can make the number of states look slightly off."
        }
      ]
    },
    {
      title: "Choose waits on a timing boundary",
      prompt: "A 5 MHz 8086 has TCLAV = 100 ns and TDVCL = 25 ns. Find the minimum wait states for each memory speed: 475 ns, 675 ns, and 676 ns. What is the full bus-cycle duration for the slowest memory at that wait setting?",
      steps: [
        {
          label: "Find the zero-wait memory budget",
          visual: "T = 1,000/5 = 200 ns\n3T − 100 − 25 = 475 ns",
          note: "The memory read window ends at the sampling deadline near the end of T3."
        },
        {
          label: "Test equality and one nanosecond over",
          visual: "0 waits → 475 ns  → 475 ns memory needs 0\n1 wait  → 675 ns  → 675 ns memory needs 1\n2 waits → 875 ns  → 676 ns memory needs 2",
          note: "A memory access time can equal the available budget. Even a one-nanosecond overrun requires another wait in this example."
        },
        {
          label: "Find the full transaction duration",
          visual: "T1 → T2 → Tw → Tw → T3 → T4\n(4 + 2) × 200 ns = 1,200 ns",
          note: "The full cycle includes T4. The memory budget counts only up to the read deadline and subtracts setup and address delays."
        }
      ]
    },
    {
      title: "Read the strobe and find the lost address",
      prompt: "A minimum-mode 8088 probes a memory chip. On one cycle RD# goes low in T2. On a later cycle WR# goes low in T2.\n\nA. Who drives the data bus in each transfer?\nB. During T1 you see the right address on AD7–AD0, but the memory's address changes when those pins start carrying data. Which part of the circuit should hold the address, and which signal controls it?",
      steps: [
        {
          label: "A · Follow the direction in each transfer",
          visual: "RD# low:   memory ──data──▶ CPU\nWR# low:   CPU ─────data──▶ memory",
          note: "The CPU asserts the command in both cases. During a read the selected memory drives the data. During a write the CPU supplies it."
        },
        {
          label: "B · Follow the latch through T1",
          visual: "AD7–AD0 in T1 → 74LS373 → stable address at memory\n                  ↑\n             ALE falls",
          note: "Check the address latch and the ALE path. The latch should retain the T1 address across the data phase."
        }
      ]
    },
    {
      title: "Predict what READY and two interrupt pins do",
      prompt: "An 8086 has IF cleared. A device holds INTR high and a separate device sends an NMI edge. Which interrupt input can be recognized, and what vector does it use? On an unrelated memory cycle READY samples low at the end of T2, low in the first wait state, and high in the next wait state. Write the resulting state sequence.",
      steps: [
        {
          label: "Compare the interrupt inputs",
          visual: "IF = 0 + INTR high → maskable request disabled\nIF = 0 + NMI edge  → NMI can be accepted, vector 2",
          note: "NMI is independent of IF. INTR is subject to IF."
        },
        {
          label: "Insert two waits before T3",
          visual: "T1 → T2(low) → Tw(low) → Tw(high) → T3 → T4",
          note: "READY low at the end of T2 starts the first wait. The next low sample keeps the cycle waiting. The high sample allows T3 to follow."
        }
      ]
    },
    {
      title: "Diagnose a coprocessor board",
      prompt: "An 8086 board with an 8087 has its mode pin tied high. The design expects the 8288 to create bus strobes and the 8087 to receive the queue status. What pin-level change selects the correct mode? Which signals feed the 8288 and which feed the 8087? Why could a simpler board without the coprocessor use fewer chips?",
      steps: [
        {
          label: "Select the mode that exports status",
          visual: "MN/MX# high → minimum mode\nMN/MX# low  → maximum mode\nMove the mode pin from +5 V to ground.",
          note: "The coprocessor design needs the maximum-mode signal assignments."
        },
        {
          label: "Route the two kinds of status",
          visual: "S2:S1:S0  → 8288 → bus command strobes\nQS1:QS0   → 8087 → instruction queue status",
          note: "A standalone CPU in minimum mode can supply the bus control signals itself, allowing the 8288 to be omitted."
        }
      ]
    }
  ]
};
