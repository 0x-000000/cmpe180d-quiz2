export const hardwareScenes = {
  pins: {
    0: {
      title: "One set of wires, two jobs",
      tracks: [
        { label: "8088 read of byte address 00034h", style: "timeline", tone: "lime", cells: [
          { id: "t1", label: "T1", value: "Address" },
          { id: "t2", label: "T2", value: "Request" },
          { id: "t3", label: "T3", value: "Sample" },
          { id: "t4", label: "T4", value: "Finish" }
        ] },
        { label: "What you would see on the pins", style: "registers", tone: "cyan", cells: [
          { id: "ad", label: "AD7–AD0", value: "Idle" },
          { id: "ale", label: "ALE", value: "Low" },
          { id: "saved", label: "Latch → RAM", value: "Previous byte" },
          { id: "rd", label: "RD#", value: "High" },
          { id: "cpu", label: "CPU gets", value: "—", tone: "lavender" }
        ] }
      ],
      frames: [
        { action: "Start a bus cycle", say: "The CPU wants one byte from address 00034h. AD7–AD0 are eight shared wires. First they say where to look, then they carry what came back.", active: ["ad"] },
        { action: "Put the address on AD", say: "In T1, the CPU drives 34h on AD7–AD0. ALE goes high and the address latch passes 34h through to memory.", values: { ad: "34h (address)", ale: "High", saved: "34h (tracking)" }, active: ["t1", "ad", "ale", "saved"], transfer: ["ad", "saved"] },
        { action: "Hold the address", say: "ALE falls. The latch keeps 34h on its own outputs so the CPU can release the shared pins.", values: { ale: "Low ↓", saved: "34h (held)" }, active: ["ale", "saved"] },
        { action: "Request the read", say: "The CPU asserts RD# low in T2. Memory sees the address from the latch and starts driving the requested byte.", values: { ad: "Memory drives", rd: "Low", ale: "Low" }, active: ["t2", "rd", "ad", "saved"] },
        { action: "Sample the returned byte", say: "At the end of T3 the CPU samples A7h from the shared pins. Memory still sees the address 34h separately at the latch output.", values: { ad: "A7h (data)", cpu: "A7h" }, active: ["t3", "ad", "cpu", "saved"], transfer: ["ad", "cpu"] },
        { action: "End the transfer", say: "RD# returns high, the memory releases the shared pins, and the CPU keeps its byte.", values: { ad: "Released", rd: "High" }, active: ["t4", "rd", "cpu"] }
      ],
      predict: { at: 2, prompt: "Once memory puts A7h on AD7–AD0, what low address bits does it still see?", options: ["34h at the latch output", "A7h on the AD pins", "00h because ALE is low"], correct: 0, why: "The falling edge of ALE leaves 34h held in the latch. The AD pins can change jobs independently." }
    }
  },
  clock: {
    0: {
      title: "Follow the two clock dividers",
      tracks: [
        { label: "8284A clock tree", style: "flow", tone: "cyan", cells: [
          { id: "crystal", label: "Crystal", value: "18 MHz" },
          { id: "divide3", label: "First divider", value: "÷3" },
          { id: "clk", label: "CLK → CPU", value: "?", tone: "lime" },
          { id: "divide2", label: "Second divider", value: "÷2" },
          { id: "pclk", label: "PCLK → peripherals", value: "?", tone: "lavender" }
        ] },
        { label: "Undivided path", style: "flow", tone: "lavender", cells: [
          { id: "osc", label: "OSC", value: "?" }
        ] }
      ],
      frames: [
        { action: "Feed the crystal clock in", say: "The crystal runs at 18 MHz. Follow the paths to see which clock each device actually gets.", active: ["crystal"] },
        { action: "Copy the input frequency to OSC", say: "OSC takes the undivided input, so it remains at 18 MHz.", values: { osc: "18 MHz" }, active: ["crystal", "osc"] },
        { action: "Divide by three for CLK", say: "The first divider turns 18 MHz into 6 MHz. The CPU gets one clock period for every three crystal periods.", values: { clk: "6 MHz" }, active: ["divide3", "clk"] },
        { action: "Divide CLK by two for PCLK", say: "The second divider takes the 6 MHz output, giving peripherals a 3 MHz clock.", values: { pclk: "3 MHz" }, active: ["clk", "divide2", "pclk"] }
      ],
      predict: { at: 2, prompt: "What frequency comes out of PCLK?", options: ["9 MHz", "6 MHz", "3 MHz"], correct: 2, why: "PCLK divides CLK by two. The crystal has already been divided by three, so PCLK = 18 MHz ÷ 6 = 3 MHz." }
    },
    2: {
      title: "Four clocks, then two extra",
      tracks: [
        { label: "No waits", style: "timeline", tone: "cyan", cells: [
          { id: "n1", label: "T1" }, { id: "n2", label: "T2" },
          { id: "n3", label: "T3" }, { id: "n4", label: "T4" }
        ] },
        { label: "Two waits", style: "timeline", tone: "lavender", cells: [
          { id: "w1", label: "T1" }, { id: "w2", label: "T2" },
          { id: "extra1", label: "Tw 1", tone: "lime" }, { id: "extra2", label: "Tw 2", tone: "lime" },
          { id: "w3", label: "T3" }, { id: "w4", label: "T4" }
        ] },
        { label: "Duration at 6 MHz", style: "registers", tone: "lime", cells: [
          { id: "period", label: "One T", value: "1,000/6 ns" },
          { id: "d0", label: "No waits", value: "—" },
          { id: "d2", label: "Two waits", value: "—" }
        ] }
      ],
      frames: [
        { action: "Find the width of one box", say: "A T state is one beat of the CPU clock. At 6 million beats a second, each box takes 1,000/6 ns.", active: ["period"] },
        { action: "Count the normal cycle", say: "A normal bus cycle has four states. Multiply the period by four to get about 666.7 ns.", values: { d0: "≈ 666.7 ns" }, active: ["n1", "n2", "n3", "n4", "d0"] },
        { action: "Insert waits after T2", say: "Each Tw takes one extra period. The CPU stays before T3 until the device is ready.", active: ["w2", "extra1", "extra2", "w3"] },
        { action: "Finish T3 and T4", say: "Now count six states. Using the unrounded period, 6 × 1,000/6 is exactly 1,000 ns.", values: { d2: "1,000 ns" }, active: ["w3", "w4", "d2"] }
      ]
    },
    3: {
      title: "Who drives the bus?",
      tracks: [
        { label: "Bus stages", style: "timeline", tone: "lime", cells: [
          { id: "s1", label: "T1", value: "Address" },
          { id: "s2", label: "T2", value: "Strobe" },
          { id: "s3", label: "T3", value: "Transfer" },
          { id: "s4", label: "T4", value: "Release" }
        ] },
        { label: "Read cycle", style: "flow", tone: "cyan", cells: [
          { id: "rd", label: "RD#", value: "High" },
          { id: "read", label: "Data path", value: "—" },
          { id: "readAt", label: "Receiver", value: "CPU" }
        ] },
        { label: "Write cycle", style: "flow", tone: "lavender", cells: [
          { id: "wr", label: "WR#", value: "High" },
          { id: "write", label: "Data path", value: "—" },
          { id: "writeAt", label: "Receiver", value: "Memory" }
        ] }
      ],
      frames: [
        { action: "Start with an address", say: "Both transfers start the same way. In T1 the CPU puts the address on the pins and the latch holds it.", active: ["s1"] },
        { action: "Assert the command in T2", say: "To read, the CPU drives RD# low and memory provides data when ready. To write, the CPU drives WR# low and puts its data on the bus.", values: { rd: "Low ↓", wr: "Low ↓", read: "Memory → CPU", write: "CPU → Memory" }, active: ["s2", "rd", "wr", "read", "write"] },
        { action: "Sample data on the read", say: "At the end of T3 the CPU samples the read data. On a write, it is still holding the outgoing data steady.", values: { readAt: "Samples at end of T3", writeAt: "Waiting for WR# to rise" }, active: ["s3", "readAt", "write"] },
        { action: "Complete the write and release the bus", say: "In this timing example memory takes the written byte as WR# rises. The command signals then stay high until another transfer.", values: { rd: "High ↑", wr: "High ↑", writeAt: "Stores at WR# rising", read: "Released", write: "Released" }, active: ["s4", "rd", "wr", "writeAt"] }
      ],
      predict: { at: 0, prompt: "RD# is low in a read cycle. Which device puts the requested byte on the data lines?", options: ["The CPU", "The selected memory", "The address latch"], correct: 1, why: "The CPU sends the address and issues RD#. The selected memory supplies the read data." }
    }
  },
  wait: {
    1: {
      title: "Try 0, 1, then 2 waits",
      tracks: [
        { label: "4 MHz bus · each box is 250 ns", style: "timeline", tone: "cyan", cells: [
          { id: "b1", label: "T1" }, { id: "b2", label: "T2" },
          { id: "tw1", label: "Tw 1", value: "Skipped", tone: "lime" }, { id: "tw2", label: "Tw 2", value: "Skipped", tone: "lime" },
          { id: "b3", label: "T3" }, { id: "b4", label: "T4" }
        ] },
        { label: "Check both times", style: "registers", tone: "lavender", cells: [
          { id: "budget", label: "Memory budget", value: "—" },
          { id: "needed", label: "Device needs", value: "900 ns" },
          { id: "full", label: "Full transfer", value: "—" }
        ] }
      ],
      frames: [
        { action: "Locate the sampling deadline", say: "The CPU samples near the end of T3. The memory loses 100 ns waiting for a valid address and 25 ns so its data is ready in time.", active: ["b1", "b3", "needed"] },
        { action: "Try no waits", say: "By the end of T3 there are 750 ns. Subtract the two margins to get 625 ns for memory. This falls short of the 900 ns it needs.", values: { budget: "625 ns · short", full: "1,000 ns" }, active: ["b3", "budget", "needed"] },
        { action: "Insert one 250 ns wait", say: "The CPU can’t sample data that hasn’t arrived. This wait delays the sample by one beat, giving memory 875 ns. It still needs 25 ns more.", values: { tw1: "Added", budget: "875 ns · short", full: "1,250 ns" }, active: ["tw1", "budget", "needed"] },
        { action: "Insert one more wait", say: "The memory now has 1,125 ns. This is the first setting that meets its 900 ns access time.", values: { tw2: "Added", budget: "1,125 ns · fits", full: "1,500 ns" }, active: ["tw2", "budget", "needed"] },
        { action: "Finish after T4", say: "The full transfer takes six clocks, or 1,500 ns. Only 1,125 ns of that is available for memory to produce read data.", active: ["b3", "b4", "budget", "full"] }
      ],
      predict: { at: 2, prompt: "What read budget would a second 250 ns wait give the memory?", options: ["875 ns", "1,125 ns", "1,500 ns"], correct: 1, why: "Add 250 ns to the current 875 ns memory budget. The full transfer also includes T4 and the two timing margins." }
    },
    2: {
      title: "Watch READY hold the CPU at the boundary",
      tracks: [
        { label: "One-wait read", style: "timeline", tone: "cyan", cells: [
          { id: "s1", label: "T1" }, { id: "s2", label: "T2" },
          { id: "tw", label: "Tw", value: "Optional", tone: "lime" },
          { id: "s3", label: "T3" }, { id: "s4", label: "T4" }
        ] },
        { label: "READY at the sampling points", style: "registers", tone: "lavender", cells: [
          { id: "ready", label: "READY", value: "—" },
          { id: "decision", label: "Next state", value: "T1" }
        ] }
      ],
      frames: [
        { action: "Put the address on the bus", say: "T1 starts the access. The memory gets the address before it can return data.", values: { decision: "T2" }, active: ["s1"] },
        { action: "Sample READY at the end of T2", say: "READY is low, so the CPU inserts a wait state before T3.", values: { ready: "0 · low", tw: "Inserted", decision: "Tw" }, active: ["s2", "ready", "tw"], transfer: ["s2", "tw"] },
        { action: "Check again in the wait", say: "READY has become high. This Tw still takes a full period, then T3 can proceed.", values: { ready: "1 · high", decision: "T3" }, active: ["tw", "ready", "decision"] },
        { action: "Transfer data and finish", say: "The CPU reaches T3, samples the read data and then ends the transaction in T4.", values: { decision: "Idle" }, active: ["s3", "s4"], transfer: ["tw", "s3"] }
      ],
      predict: { at: 1, prompt: "What would happen if READY still read low in Tw?", options: ["T3 would begin anyway", "The CPU would insert another Tw", "The CPU would restart at T1"], correct: 1, why: "As long as READY samples low in a Tw, the bus gets another wait state before T3." }
    }
  },
  mode: {
    0: {
      title: "How the mode pin changes the signal path",
      tracks: [
        { label: "Mode select", style: "registers", tone: "lime", cells: [
          { id: "pin", label: "MN/MX#", value: "1 · +5 V" },
          { id: "mode", label: "Mode", value: "Minimum" }
        ] },
        { label: "Bus commands", style: "flow", tone: "cyan", cells: [
          { id: "cpu", label: "8086 sends", value: "—" },
          { id: "decode", label: "8288 decoder", value: "Omitted" },
          { id: "bus", label: "Bus receives", value: "—" }
        ] },
        { label: "8087 connection", style: "flow", tone: "lavender", cells: [
          { id: "queue", label: "8086 queue pins", value: "—" },
          { id: "coproc", label: "8087 receives", value: "—" }
        ] }
      ],
      frames: [
        { action: "Start with the pin high", say: "With MN/MX# tied to +5 V, the CPU uses minimum mode. This is the mode for simpler systems.", active: ["pin", "mode"] },
        { action: "Send the controls from the CPU", say: "The CPU supplies the read, write, and latch controls directly. This design can leave out the 8288.", values: { cpu: "RD# · WR# · ALE", bus: "Commands from 8086" }, active: ["cpu", "bus"], transfer: ["cpu", "bus"] },
        { action: "Compare a board with the mode pin low", say: "Tying the pin to ground selects maximum mode. The CPU now presents status bits for a bus controller to decode.", values: { pin: "0 · ground", mode: "Maximum", cpu: "S2:S1:S0", decode: "Receives status", bus: "?" }, active: ["pin", "mode", "cpu", "decode"] },
        { action: "Generate the commands in the 8288", say: "The 8288 translates the CPU’s status bits into the bus commands needed by memory and I/O.", values: { decode: "Status → commands", bus: "Controller commands" }, active: ["decode", "bus"] },
        { action: "Show the 8087 what the queue is doing", say: "QS1 and QS0 go to the 8087. Those pins report instruction-queue activity rather than asking memory to read or write.", values: { queue: "QS1:QS0", coproc: "Queue status" }, active: ["queue", "coproc"], transfer: ["queue", "coproc"] }
      ],
      predict: { at: 2, prompt: "In maximum mode, who turns S2:S1:S0 into bus commands?", options: ["The 8087 coprocessor", "The 8288 bus controller", "The 8284A clock generator"], correct: 1, why: "The 8288 decodes bus status. The 8087 receives queue status on QS1 and QS0." }
    },
    1: {
      title: "One interrupt goes around IF",
      tracks: [
        { label: "CPU gate", style: "registers", tone: "lime", cells: [
          { id: "if", label: "Interrupt flag IF", value: "0 · cleared" }
        ] },
        { label: "Maskable route", style: "flow", tone: "cyan", cells: [
          { id: "intr", label: "INTR", value: "No request" },
          { id: "gate", label: "Check IF", value: "—" },
          { id: "inta", label: "INTA#", value: "High · idle" }
        ] },
        { label: "Nonmaskable route", style: "flow", tone: "lavender", cells: [
          { id: "nmi", label: "NMI", value: "No request" },
          { id: "vector", label: "Handler", value: "—" }
        ] }
      ],
      frames: [
        { action: "Start with IF cleared", say: "The interrupt flag controls whether the CPU accepts a maskable INTR request.", active: ["if"] },
        { action: "Raise INTR", say: "The CPU sees that IF is zero. It does not acknowledge this maskable request.", values: { intr: "High · request", gate: "Blocked" }, active: ["intr", "gate", "if"] },
        { action: "Send an NMI edge", say: "NMI is independent of IF. When the CPU services it, it uses interrupt vector 2.", values: { nmi: "Rising edge", vector: "Vector 2" }, active: ["nmi", "vector"] },
        { action: "Compare a later request with IF set", say: "With IF set, the CPU can accept INTR at an instruction boundary and acknowledge using INTA#.", values: { if: "1 · set", gate: "Accepted", inta: "Low pulses", nmi: "Idle", vector: "—" }, active: ["if", "intr", "gate", "inta"] }
      ],
      predict: { at: 1, prompt: "What happens if an NMI edge arrives while IF is still clear?", options: ["The CPU can service NMI", "It is blocked until IF is set"], correct: 0, why: "Only INTR depends on IF. NMI can be accepted independently and uses vector 2." }
    }
  }
};
