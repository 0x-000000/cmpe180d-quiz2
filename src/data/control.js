export const controlLessons = [
  {
    id: "jmp",
    title: "JMP changes where the CPU reads next",
    short: "Jumps",
    minutes: 8,
    source: "Mock Quiz 2 · Q8–10 · Quiz 2 Review",
    concept: "Jump backward from 0120h to 0110h. Find the distance the CPU stores in the instruction.",
    steps: [
      {
        label: "Measure from the next IP",
        visual: "JMP starts 0120h ── [ EB ?? ] ── next IP 0122h\nTarget 0110h       ←──── −12h ────┘\n0110h − 0122h = −12h → EEh\nMachine bytes = EB EE",
        note: "IP is the instruction pointer. After reading both bytes of this short jump, the CPU is at 0122h. The offset −12h fits in one signed byte. Encode it as 100h − 12h = EEh."
      },
      {
        label: "Tell the four forms apart",
        visual: "Legacy 16-bit code\nShort relative     EB + signed byte        2 bytes\nNear relative      E9 + signed word        3 bytes\nDirect far         EA + offset + segment   5 bytes\nNear indirect      JMP BX or JMP [memory]  length varies",
        note: "Short reaches −128 to +127 bytes from next IP. Near relative reaches −32,768 to +32,767. Both keep CS, the code segment. Far replaces CS and IP. JMP BX copies BX into IP."
      },
      {
        label: "Write address bytes in their stored order",
        visual: "JMP near at 1100h → target 10F0h\nnext IP = 1103h → displacement = −13h = FFEDh\nbytes = E9 ED FF\n\nJMP far to 2B00:1234 → bytes = EA 34 12 00 2B",
        note: "Write each word low byte first. For direct far JMP, write the offset word before the segment word."
      }
    ],
    question: {
      prompt: "A short JMP starts at 0200h. Which is the highest address it can reach?",
      options: ["027Fh", "0280h", "0281h", "0282h"],
      correct: 2,
      why: "Next IP = 0202h. The largest signed 8-bit offset is +127 = +7Fh. 0202h + 007Fh = 0281h."
    },
    drill: {
      prompt: "In 16-bit code, encode a short jump from 0300h back to 02ECh.",
      answer: "Next IP = 0302h. Displacement = 02ECh − 0302h = −16h, which fits in signed 8 bits and encodes as EAh. The two bytes are EB EA."
    },
    trap: "Subtract the next IP, which includes every byte of the jump instruction. Check the range before encoding."
  },
  {
    id: "jcc",
    title: "The same CMP can give two different orderings",
    short: "CMP and Jcc",
    minutes: 7,
    source: "Mock Quiz 2 · Q11 · Quiz 2 Review",
    concept: "Compare 7Fh with FFh. Interpret the bytes first as unsigned numbers and then as signed numbers.",
    steps: [
      {
        label: "Subtract the same bytes in both interpretations",
        visual: "AL=7Fh      BL=FFh\nCMP AL,BL   7Fh − FFh → 80h (8-bit result)\nCF=1        ZF=0        SF=1        OF=1",
        note: "CMP saves the flags and discards the difference. CF records the unsigned borrow, ZF tests for zero, SF copies the result’s top bit, and OF reports that the exact signed difference fell outside −128 through 127."
      },
      {
        label: "Pick the interpretation the question asks for",
        visual: "Unsigned     127 < 255 → JB taken\nSigned       127 >  −1 → JG taken\n                         SF=OF, ZF=0",
        note: "Unsigned FFh means 255, so the CPU needs a borrow. Signed FFh means −1, so the true difference is 128. It wraps to 80h, and OF accounts for the misleading sign bit."
      },
      {
        label: "Read the branch name as a flag check",
        visual: "Meaning      Branch for <    Branch for >\nUnsigned     JB   CF=1       JA   CF=0 and ZF=0\nSigned       JL   SF≠OF      JG   SF=OF and ZF=0\nEquality     JE   ZF=1       JNE  ZF=0",
        note: "Above and below are unsigned. Greater and less are signed. Add equality with JBE, JAE, JLE, or JGE."
      }
    ],
    question: {
      prompt: "After CMP AL, BL with AL=FFh and BL=01h, which branches are taken for unsigned and signed ordering, respectively?",
      options: ["JB and JL", "JA and JG", "JA and JL", "JB and JG"],
      correct: 2,
      why: "Unsigned 255 > 1, so JA. Signed −1 < 1, so JL. FEh is nonzero, needs no unsigned borrow, and has SF=1 and OF=0."
    },
    drill: {
      prompt: "What are the unsigned and signed orderings after CMP AL, BL with AL=81h and BL=7Eh? Which strict branch is taken in each?",
      answer: "Unsigned 129 > 126, so JA is taken. Signed −127 < 126, so JL is taken. The result wraps to 03h with SF=0 and OF=1, which satisfies JL."
    },
    trap: "Keep the operand order as written. CMP AL, BL uses AL − BL."
  },
  {
    id: "call",
    title: "CALL saves the return address on the stack",
    short: "CALL and RET",
    minutes: 9,
    source: "Mock Quiz 2 · Q12 · Quiz 2 Review",
    concept: "A near CALL saves a return IP. A far CALL also saves the old CS. The return address points to the instruction immediately after CALL.",
    steps: [
      {
        label: "Near CALL saves one word",
        visual: "16-bit code at 3456:0100, SP=8000h\nCALL near target 0150h\nnext IP = 0103h; rel16 = 004Dh; bytes = E8 4D 00\n\nSP after = 7FFEh\n[SS:7FFEh]  03h       [SS:7FFFh]  01h\n               return IP = 0103h",
        note: "SP is the stack pointer and SS is the stack segment. A 16-bit push subtracts two from SP and stores the word low byte first at the new SS:SP."
      },
      {
        label: "Far CALL saves two words",
        visual: "16-bit code at 3456:0100, SP=8000h\nCALL far target 2222:0630 → bytes 9A 30 06 22 22\nnext IP = 0105h; push old CS, then return IP\n\nAddress       7FFCh   7FFDh   7FFEh   7FFFh\nStored byte     05      01      56      34\n              └─ IP 0105h ─┘  └─ CS 3456h ─┘\nSP after → 7FFCh",
        note: "A direct far CALL with a 16-bit offset and 16-bit segment is five bytes. At final SP, the return IP is the first word."
      },
      {
        label: "Match the return instruction to the saved words",
        visual: "RET   (near)  pop IP            SP increases by 2\nRETF  (far)   pop IP → pop CS   SP increases by 4",
        note: "These increments assume ordinary returns without immediate extra stack cleanup. In the far example, RETF restores 3456:0105 and returns SP to 8000h."
      }
    ],
    question: {
      prompt: "In 16-bit code, a direct far CALL starts at 1234:0200 with SP=1000h. What ends up in the word at the new SP?",
      options: ["1234h at 0FFEh", "0200h at 0FFCh", "0205h at 0FFCh", "0203h at 0FFEh"],
      correct: 2,
      why: "Two 16-bit pushes leave SP=0FFCh. The return IP 0205h is on top because five bytes were consumed. The old CS is in the next word."
    },
    drill: {
      prompt: "A 16-bit near CALL at IP=0800h targets 07F0h. Give the three instruction bytes, return IP, and SP change.",
      answer: "Next IP = 0803h. Displacement = 07F0h − 0803h = −13h = FFEDh. Bytes are E8 ED FF. CALL saves 0803h and subtracts 2 from SP."
    },
    trap: "Keep the call’s destination and the saved return address separate on paper. On a far call, low-to-high stack memory holds return IP first, then old CS."
  },
  {
    id: "loops",
    title: "A MASM procedure can sum an array with LOOP",
    short: "LOOP and USES",
    minutes: 9,
    source: "Mock Quiz 2 · Q13 · x86 Programming Guide Part II",
    concept: "Track an accumulator, an address, and a count. In 16-bit code with default address size, LOOP decrements CX and branches if CX is still nonzero.",
    steps: [
      {
        label: "Give each register a job",
        visual: "Input    DS:SI = address of first BYTE\n         CX = element count\nScratch  DX = byte expanded to a 16-bit word\nOutput   AX = running sum, starting at 0",
        note: "USES tells MASM to save listed registers on entry and restore them before returning. Keep AX available for the result."
      },
      {
        label: "Trace only the registers that change",
        visual: "BYTE array: F0h, 30h, 05h\n             AX sum     SI offset    CX left\nBefore        0000h        +0           3\nRead F0h      00F0h        +1           2\nRead 30h      0120h        +2           1\nRead 05h      0125h        +3           0 → RET",
        note: "At return, MASM restores SI, CX, and DX from the stack. AX carries the 16-bit result back to the caller."
      },
      {
        label: "Write the loop, including the empty case",
        visual: "SumBytes PROC NEAR USES si cx dx\n    xor ax, ax\n    xor dx, dx\n    jcxz sumDone\nsumNext:\n    mov dl, [si]\n    add ax, dx\n    inc si\n    loop sumNext\nsumDone:\n    ret\nSumBytes ENDP",
        note: "JCXZ skips the first read when CX=0. Each MOV loads only DL, so DH stays zero. Adding DX keeps carries into the upper byte of AX."
      },
      {
        label: "Spot the loop shape before you code",
        visual: "for         init → test → body → update → back to test\nwhile              test → body → back to test\nrepeat      body → test → repeat until true",
        note: "A top test can skip the body. A bottom test runs the body once. The JCXZ guard gives the counted sum a safe zero-iteration path."
      }
    ],
    question: {
      prompt: "CX starts at 0000h. You execute LOOP once without an empty-array guard in 16-bit code. What happens?",
      options: ["CX stays zero and LOOP falls through", "CX becomes FFFFh and LOOP branches", "CX becomes 0001h and LOOP falls through"],
      correct: 1,
      why: "LOOP first decrements CX. Zero wraps to FFFFh, which is nonzero, so the branch is taken."
    },
    drill: {
      prompt: "In a 16-bit sum procedure, CX starts at 2 and the BYTE array is E0h, 40h. Give AX at return and explain why ADD AL, [SI] would lose part of the result.",
      answer: "AX returns 0120h. An 8-bit ADD stores only the low byte, 20h, in AL. Widen each byte to a zero-extended 16-bit value before adding it to AX."
    },
    trap: "With the body above LOOP, CX=0 still executes the first body unless you guard it. Include the input registers that must be preserved in USES."
  },
  {
    id: "search",
    title: "LOOPNE searches until a match or the end",
    short: "Array search",
    minutes: 9,
    source: "Mock Quiz 2 · Q14 · x86 Programming Guide Part II",
    concept: "LOOPNE repeats only if the count remains nonzero and ZF is clear. Set ZF with CMP so it tracks whether the current item matches the key.",
    steps: [
      {
        label: "Read the two ways the loop exits",
        visual: "compare item to key → decrement count\n                          ↓\nContinue if count ≠ 0 AND ZF = 0\nStop if count = 0 OR ZF = 1",
        note: "Both a match and running out of items can stop the loop. Check the match itself after the loop to distinguish them."
      },
      {
        label: "Use .IF to report match or miss",
        visual: "FindByte PROC NEAR USES cx dx\n    xor bx, bx\n    jcxz findMissing\nfindNext:\n    mov dl, [si+bx]\n    inc bx\n    cmp dl, al\n    loopne findNext\n    .IF dl == al\n        dec bx\n    .ELSE\n        mov bx, 0FFFFh\n    .ENDIF\n    ret\nfindMissing:\n    mov bx, 0FFFFh\n    ret\nFindByte ENDP",
        note: "16-bit MASM example. DS:SI points to the bytes, CX holds the count, AL holds the key, and DL receives each byte. BX returns the zero-based index or FFFFh for a miss."
      },
      {
        label: "Put the last-element case on paper",
        visual: "Search for 4 in [7, 9, 4]\nIndex    Item    CX after LOOPNE    ZF    Return\n  0       7             2            0    keep going\n  1       9             1            0    keep going\n  2       4             0            1    index 2\n\nIf the last item were 8 instead:\n  2       8             0            0    FFFFh",
        note: "CX is zero in both last-item outcomes. Checking the last comparison tells you which value to return."
      }
    ],
    question: {
      prompt: "The current byte matches the key and CX is 4 just before 16-bit LOOPNE. What happens?",
      options: ["CX stays 4 and execution falls through", "CX becomes 3 and execution falls through", "CX becomes 3 and branches again"],
      correct: 1,
      why: "LOOPNE always decrements the counter. The match set ZF=1, so execution falls through even though three items remain."
    },
    drill: {
      prompt: "Why can INC BX between CMP and LOOPNE break a search? Give one way to maintain a correct check.",
      answer: "INC replaces ZF with its own result. Move INC before CMP so LOOPNE sees the comparison’s ZF."
    },
    trap: "Place CMP next to LOOPNE to let the branch see the match flags. A final count of zero can mean a last-item match or a miss."
  }
];
