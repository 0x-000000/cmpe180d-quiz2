export const controlScenes = {
  jmp: {
    0: {
      title: "Trace a backward short jump",
      tracks: [
        { label: "Code addresses", style: "timeline", tone: "cyan", cells: [
          { id: "target", label: "Target", value: "0110h" },
          { id: "start", label: "Start / EB opcode", value: "0120h" },
          { id: "byteAddress", label: "Operand byte at", value: "0121h" },
          { id: "next", label: "Next IP", value: "?", tone: "lime" }
        ] },
        { label: "Displacement", style: "registers", tone: "lavender", cells: [
          { id: "distance", label: "Signed distance", value: "?" },
          { id: "encoded", label: "Encoded byte", value: "?" },
          { id: "result", label: "IP after JMP", value: "?", tone: "lime" }
        ] }
      ],
      frames: [
        { action: "Read the opcode", say: "Think of IP as a bookmark in the code. The CPU reads the JMP opcode at 0120h and its distance byte at 0121h.", active: ["start", "byteAddress"] },
        { action: "Mark the next IP", say: "Reading two bytes advances the bookmark to 0122h. The CPU applies the jump’s distance from that point.", values: { next: "0122h" }, active: ["next"] },
        { action: "Subtract from the target", say: "0110h − 0122h is −12h. The negative sign tells the CPU to move backward.", values: { distance: "−12h" }, active: ["target", "next", "distance"] },
        { action: "Encode the distance", say: "−12h fits in a signed byte. In 8-bit two’s complement, 100h − 12h gives EEh.", values: { encoded: "EEh" }, active: ["byteAddress", "encoded"] },
        { action: "Take the jump", say: "At execution, EB EE adds −12h to 0122h and puts 0110h into IP.", values: { result: "0110h" }, active: ["distance", "target", "result"], transfer: ["next", "target"] }
      ],
      predict: {
        at: 1,
        prompt: "What displacement takes IP to 0110h?",
        options: ["−10h", "−12h", "+12h"],
        correct: 1,
        why: "Measure backward from the following instruction at 0122h. 0110h − 0122h = −12h."
      }
    }
  },
  jcc: {
    0: {
      title: "One subtraction, two orderings",
      tracks: [
        { label: "Byte operands", style: "registers", tone: "cyan", cells: [
          { id: "al", label: "AL", value: "7Fh" },
          { id: "bl", label: "BL", value: "FFh" },
          { id: "sub", label: "Temporary result", value: "?", tone: "lavender" }
        ] },
        { label: "Flags from CMP", style: "registers", tone: "lavender", cells: [
          { id: "cf", label: "CF · borrow", value: "?" },
          { id: "zf", label: "ZF · zero", value: "?" },
          { id: "sf", label: "SF · sign bit", value: "?" },
          { id: "of", label: "OF · overflow", value: "?" }
        ] },
        { label: "Branch decisions", style: "registers", tone: "lime", cells: [
          { id: "unsigned", label: "Unsigned", value: "?" },
          { id: "signed", label: "Signed", value: "?" }
        ] }
      ],
      frames: [
        { action: "Load AL and BL", say: "The byte patterns stay 7Fh and FFh. The jump instruction will choose how to interpret them.", active: ["al", "bl"] },
        { action: "CMP AL, BL", say: "7Fh minus FFh gives 80h at byte width. Its sign bit is 1 and the result is nonzero. AL and BL keep their original values.", values: { sub: "80h", zf: "0", sf: "1" }, active: ["sub", "zf", "sf"] },
        { action: "Find borrow and overflow", say: "Unsigned 127 minus 255 needs a borrow. Signed 127 minus −1 gives 128, too large for a signed byte. Both CF and OF are set.", values: { cf: "1", of: "1" }, active: ["cf", "of"] },
        { action: "Test the branches", say: "JB sees CF=1. JG sees SF=OF and ZF=0. Both can be true when tested separately against the same flags.", values: { unsigned: "127 < 255 → JB", signed: "127 > −1 → JG" }, active: ["cf", "zf", "sf", "of", "unsigned", "signed"] }
      ],
      predict: {
        at: 2,
        prompt: "Which branches would be taken if tested separately?",
        options: ["JB and JL", "JB and JG", "JA and JG"],
        correct: 1,
        why: "CF=1 means unsigned below. SF and OF both equal 1, so the signed ordering is greater when ZF=0."
      }
    }
  },
  call: {
    0: {
      title: "Watch a near CALL write the stack",
      tracks: [
        { label: "16-bit state", style: "registers", tone: "cyan", cells: [
          { id: "cs", label: "CS", value: "3456h" },
          { id: "ip", label: "IP", value: "0100h" },
          { id: "sp", label: "SP", value: "8000h", tone: "lime" },
          { id: "target", label: "Call target", value: "0150h" },
          { id: "return", label: "Return IP", value: "?", tone: "lavender" }
        ] },
        { label: "Stack bytes in SS · lower address first", style: "stack", tone: "lavender", cells: [
          { id: "low", label: "SS:7FFEh" },
          { id: "high", label: "SS:7FFFh" }
        ] }
      ],
      frames: [
        { action: "Read CALL", say: "At 3456h:0100h the CPU encounters a three-byte near CALL to offset 0150h.", active: ["cs", "ip", "target"] },
        { action: "Find the return address", say: "The same procedure can be called from several places. CALL saves 0103h so RET knows which caller to return to.", values: { return: "0103h" }, active: ["ip", "return"] },
        { action: "Push one word", say: "SP moves down two. The lower byte 03h goes at the new top, and 01h goes one address higher.", values: { sp: "7FFEh", low: "03h", high: "01h" }, active: ["sp", "low", "high"], transfer: ["return", "low"] },
        { action: "Enter the procedure", say: "IP becomes 0150h. A near call stays in CS=3456h.", values: { ip: "0150h" }, active: ["target", "ip", "cs"] },
        { action: "RET pops the word", say: "RET rebuilds 0103h from 03h and 01h, then moves SP up two. Those bytes now sit outside the active stack.", values: { ip: "0103h", sp: "8000h" }, active: ["ip", "sp", "return"], transfer: ["low", "ip"] }
      ],
      predict: {
        at: 1,
        prompt: "Which two bytes appear at 7FFEh and 7FFFh in that order?",
        options: ["01h, 03h", "50h, 01h", "03h, 01h"],
        correct: 2,
        why: "The stack gets the return IP of 0103h. The low byte is stored at the lower address."
      }
    },
    1: {
      title: "Watch a far CALL save two words",
      tracks: [
        { label: "16-bit state", style: "registers", tone: "cyan", cells: [
          { id: "cs", label: "CS", value: "3456h" },
          { id: "ip", label: "IP", value: "0100h" },
          { id: "sp", label: "SP", value: "8000h", tone: "lime" },
          { id: "return", label: "Return IP", value: "?", tone: "lavender" }
        ] },
        { label: "Stack bytes in SS · lower address first", style: "stack", tone: "lavender", cells: [
          { id: "ipLow", label: "SS:7FFCh" },
          { id: "ipHigh", label: "SS:7FFDh" },
          { id: "csLow", label: "SS:7FFEh" },
          { id: "csHigh", label: "SS:7FFFh" }
        ] }
      ],
      frames: [
        { action: "Read far CALL", say: "The five-byte direct far call at 3456h:0100h targets 2222h:0630h.", active: ["cs", "ip"] },
        { action: "Find the return IP", say: "The next instruction starts at 0105h. The caller will need both 3456h and 0105h to resume.", values: { return: "0105h" }, active: ["cs", "return"] },
        { action: "Push caller’s CS", say: "The first word takes SP to 7FFEh. The old CS goes into memory as 56h, then 34h.", values: { sp: "7FFEh", csLow: "56h", csHigh: "34h" }, active: ["cs", "sp", "csLow", "csHigh"], transfer: ["cs", "csLow"] },
        { action: "Push return IP", say: "The second push puts 05h and 01h at the new top. SP now points to 7FFCh.", values: { sp: "7FFCh", ipLow: "05h", ipHigh: "01h" }, active: ["sp", "return", "ipLow", "ipHigh"], transfer: ["return", "ipLow"] },
        { action: "Load the far destination", say: "The CPU enters the procedure at new CS:IP 2222h:0630h. The stack still holds the caller’s address.", values: { cs: "2222h", ip: "0630h" }, active: ["cs", "ip"] },
        { action: "RETF pops IP, then CS", say: "The return pops 0105h first, then 3456h. After four bytes are consumed, SP is back at 8000h.", values: { ip: "0105h", cs: "3456h", sp: "8000h" }, active: ["ipLow", "ipHigh", "csLow", "csHigh", "sp"] }
      ],
      predict: {
        at: 2,
        prompt: "After the second push, what word will SP point at?",
        options: ["The old CS, 3456h", "The destination IP, 0630h", "The return IP, 0105h"],
        correct: 2,
        why: "The return IP is pushed after the old CS, so it ends up at the lower address where SP points."
      }
    }
  },
  loops: {
    1: {
      title: "Sum three bytes into a 16-bit AX",
      tracks: [
        { label: "Byte array at DS:SI", style: "timeline", tone: "cyan", cells: [
          { id: "first", label: "Offset +0", value: "F0h" },
          { id: "second", label: "Offset +1", value: "30h" },
          { id: "third", label: "Offset +2", value: "05h" }
        ] },
        { label: "Inside SumBytes", style: "registers", tone: "lavender", cells: [
          { id: "dx", label: "DX · expanded byte", value: "0000h" },
          { id: "ax", label: "AX · sum", value: "0000h", tone: "lime" },
          { id: "si", label: "SI · next offset", value: "+0" },
          { id: "cx", label: "CX · bytes left", value: "3" }
        ] }
      ],
      frames: [
        { action: "Initialize", say: "AX and DX start at zero. SI points to the first byte and CX says there are three bytes to read.", active: ["first", "si", "cx", "ax", "dx"] },
        { action: "Read F0h", say: "Load F0h into DL. DH is zero, so DX contributes 00F0h to AX. INC advances SI and LOOP decrements CX.", values: { dx: "00F0h", ax: "00F0h", si: "+1", cx: "2" }, active: ["first", "dx", "ax", "si", "cx"], transfer: ["first", "dx"] },
        { action: "Add 0030h", say: "00F0h + 0030h = 0120h. The carry from the low byte stays in AX because the addition is 16-bit.", values: { dx: "0030h", ax: "0120h", si: "+2", cx: "1" }, active: ["second", "dx", "ax", "si", "cx"], transfer: ["second", "dx"] },
        { action: "Add 0005h", say: "The final byte increases AX to 0125h before LOOP lowers CX to zero and falls through.", values: { dx: "0005h", ax: "0125h", si: "+3", cx: "0" }, active: ["third", "ax", "si", "cx"], transfer: ["third", "dx"] },
        { action: "Return AX", say: "USES restores the original SI, CX and DX. The caller receives 0125h in AX.", values: { dx: "restored", si: "+0", cx: "3" }, active: ["ax", "dx", "si", "cx"] }
      ],
      predict: {
        at: 1,
        prompt: "What will AX hold after adding the next byte, 30h?",
        options: ["0020h", "0120h", "0030h"],
        correct: 1,
        why: "The sum is stored in 16-bit AX. 00F0h + 0030h = 0120h, including the carry into its high byte."
      }
    }
  },
  search: {
    2: {
      title: "Find a match on the final byte",
      tracks: [
        { label: "Byte array · search for 4", style: "timeline", tone: "cyan", cells: [
          { id: "first", label: "Index 0", value: "7" },
          { id: "second", label: "Index 1", value: "9" },
          { id: "third", label: "Index 2", value: "4" }
        ] },
        { label: "Inside FindByte", style: "registers", tone: "lavender", cells: [
          { id: "al", label: "AL · key", value: "4" },
          { id: "dl", label: "DL · current byte", value: "—" },
          { id: "bx", label: "BX · index", value: "0", tone: "lime" },
          { id: "cx", label: "CX · count", value: "3" },
          { id: "zf", label: "ZF · zero", value: "—", tone: "lime" }
        ] }
      ],
      frames: [
        { action: "Start at index 0", say: "AL holds the key. CX counts down the bytes, while BX chooses which byte to load next.", active: ["al", "bx", "cx", "first"] },
        { action: "Read 7 · keep going", say: "BX advances to 1. CMP sees 7 differs from 4. LOOPNE decrements CX to 2 and branches.", values: { bx: "1", dl: "7", cx: "2", zf: "0" }, active: ["first", "dl", "zf", "cx"] },
        { action: "Read 9 · keep going", say: "9 differs from 4. CX drops to 1, so LOOPNE goes back for one more byte.", values: { bx: "2", dl: "9", cx: "1" }, active: ["second", "dl", "zf", "cx"] },
        { action: "Read 4 · CMP sets ZF", say: "BX advances to 3, then CMP compares 4 with 4. ZF becomes 1. LOOPNE has yet to decrement CX.", values: { bx: "3", dl: "4", zf: "1" }, active: ["third", "dl", "al", "zf"] },
        { action: "LOOPNE falls through", say: "CX drops to zero. ZF is still 1. The loop reached the end and found a match on the same iteration.", values: { cx: "0" }, active: ["cx", "zf"] },
        { action: "Confirm the match", say: ".IF checks the final byte against the key. It sees a match, even though CX reached zero.", active: ["al", "dl", "zf"] },
        { action: "Return index 2", say: "DEC BX backs up to index 2. The procedure restores the caller’s CX and DX. ZF now reflects the index adjustment.", values: { bx: "2", cx: "3", dl: "restored", zf: "0" }, active: ["bx", "third"] }
      ],
      predict: {
        at: 3,
        prompt: "The last byte matches. What will LOOPNE do next?",
        options: ["Leave CX at 1 and stop", "Decrement CX to 0 and stop with a match", "Decrement CX to 0 and report a miss"],
        correct: 1,
        why: "LOOPNE decrements first. CX=0 and ZF=1 can both be true, so the post-loop equality test reports success."
      }
    }
  }
};
