export const mockControl = {
  worked: [
    {
      n: 8,
      title: "Short jump length and reach",
      prompt: "Which describes a short jump? (a) 2 bytes, about ±128 bytes from the next instruction. (b) 3 bytes, about ±32 KiB. (c) 5 bytes, any segment. (d) 2 bytes, about ±32 KiB. Give the exact bounds for the correct choice.",
      steps: [
        {
          label: "Split the instruction into its two bytes",
          visual: "JMP SHORT:  [ EB ] [ rel8 ]\n             opcode   offset\nLength = 1 + 1 = 2 bytes",
          note: "rel8 is a signed one-byte displacement."
        },
        {
          label: "Put zero at the next instruction",
          visual: "   −128 … −1     0     +1 … +127\n                 ↑\n           current IP + 2",
          note: "Choice (a). The range is next IP − 128 through next IP + 127, inclusive."
        }
      ]
    },
    {
      n: 9,
      title: "Calculate forward and backward displacements",
      prompt: "(a) A two-byte JMP SHORT is at 0100h and targets 0120h. Find its displacement byte. (b) A two-byte JNZ is at 0230h and targets 01F0h. Give the signed decimal displacement, its hex encoding, and whether it fits.",
      steps: [
        {
          label: "(a) Find the next IP and subtract",
          visual: "Next IP = 0100h + 2 = 0102h\n0120h − 0102h = +1Eh\nDisplacement byte = 1Eh  |  complete encoding EB 1E",
          note: "A forward target gives a positive displacement."
        },
        {
          label: "(b) Use the same subtraction for JNZ",
          visual: "Next IP = 0230h + 2 = 0232h\n01F0h − 0232h = −42h = −66 decimal",
          note: "−66 is inside the signed 8-bit range of −128 through +127."
        },
        {
          label: "(b) Convert the negative result to a byte",
          visual: "100h − 42h = BEh\nDisplacement byte = BEh  |  complete encoding 75 BE",
          note: "Read BEh as −66 when the instruction expects a signed rel8."
        }
      ]
    },
    {
      n: 10,
      title: "Identify JMP forms and aliases",
      prompt: "In 16-bit real-mode code, give (a) the length and signed reach of direct near JMP, (b) what bytes 4 and 5 of direct far JMP store, (c) what 16-bit register LOOP decrements and when it jumps, (d) the aliases for JE and LOOPNE, and (e) the type and effect of JMP AX.",
      steps: [
        {
          label: "(a–b) Read the JMP fields",
          visual: "Byte number     1      2       3       4       5\nNear JMP        E9     dispL   dispH\nFar JMP         EA     IPL     IPH     CSL     CSH",
          note: "Near is three bytes. Its signed rel16 spans −32,768 through +32,767 relative to next IP. Far bytes 4 and 5 contain the destination segment to load into CS, low byte first."
        },
        {
          label: "(c–d) Write the loop test and aliases",
          visual: "LOOP       CX ← CX − 1; jump if CX ≠ 0\nJE         JZ      (ZF = 1)\nLOOPNE     LOOPNZ  (new CX ≠ 0 and ZF = 0)",
          note: "Plain LOOP only tests its decremented counter. LOOPNE also tests the existing ZF."
        },
        {
          label: "(e) Read AX as the target",
          visual: "JMP AX → IP ← AX; CS unchanged\nNear register-indirect JMP",
          note: "The register supplies the target offset directly."
        }
      ]
    },
    {
      n: 11,
      title: "Predict five branches after CMP",
      prompt: "After MOV AL,80h, MOV BL,7Fh, and CMP AL,BL, decide independently whether JA, JG, JB, JL, and JNE would jump. Explain the signed and unsigned interpretations.",
      steps: [
        {
          label: "Subtract at byte width",
          visual: "80h − 7Fh = 01h\nCF=0  (no unsigned borrow)\nZF=0  (result is nonzero)\nSF=0  (top bit is 0)",
          note: "CMP keeps the flags and leaves AL and BL as they were."
        },
        {
          label: "Check signed overflow separately",
          visual: "Unsigned: 128 > 127\nSigned:   −128 < 127\nTrue signed result −255 is outside −128…127 → OF=1",
          note: "The byte result wraps to 01h. Signed jumps use SF together with OF."
        },
        {
          label: "Check each branch against those flags",
          visual: "JA   yes    CF=0 and ZF=0\nJG   no     requires SF=OF and ZF=0\nJB   no     requires CF=1\nJL   yes    SF≠OF\nJNE  yes    ZF=0",
          note: "JA and JB describe unsigned ordering. JG and JL describe signed ordering. JNE checks equality at the bit level."
        }
      ]
    },
    {
      n: 12,
      title: "Trace near CALL and RET through memory",
      prompt: "A three-byte near CALL SUB1 starts at IP=2000h. SUB1 is at 2100h and SP starts at 0100h. Find the relative displacement, the pushed bytes and locations, and SP. Find IP and SP after RET. Explain what changes for a far call.",
      steps: [
        {
          label: "Find the address CALL must save",
          visual: "Return IP = 2000h + 3 = 2003h\nDisplacement = 2100h − 2003h = 00FDh\nMachine bytes: E8 FD 00",
          note: "The target is 2100h. The return address points past the call instruction."
        },
        {
          label: "Put the saved word on the stack",
          visual: "SP = 0100h − 2 = 00FEh\nSS:00FEh → 03h   (low byte)\nSS:00FFh → 20h   (high byte)\nAfter CALL: IP=2100h and SP=00FEh",
          note: "A near call pushes one word. The lower address contains the lower byte of 2003h."
        },
        {
          label: "Let RET consume the saved word",
          visual: "RET reads 03 20 → IP=2003h\nSP=00FEh + 2 = 0100h",
          note: "This return leaves CS unchanged."
        },
        {
          label: "For a direct far CALL, save CS as well",
          visual: "5-byte direct far CALL at 2000h → return IP=2005h\nPush old CS, then 2005h → SP=00FCh\n00FC:05  00FD:20  00FE:old CS low  00FF:old CS high\nRETF pops IP, then CS → IP=2005h and SP=0100h",
          note: "The direct far operand supplies destination offset and segment. The saved CS is the caller’s segment."
        }
      ]
    },
    {
      n: 13,
      title: "Write SUMB with a zero-count guard",
      prompt: "Write a near MASM 6 procedure SUMB. Sum CX unsigned bytes at DS:SI into 16-bit AX with LOOP, return zero when CX=0, and preserve CX and SI with USES. Show the call for DATA1 DB 0FFh,80h,05h,10h,01h and give AX afterward.",
      steps: [
        {
          label: "Assign one register per job",
          visual: "AX = sum    SI = next byte address    CX = bytes left\nBX = unsigned current byte (BH stays 0)",
          note: "An unsigned FFh represents 255. Zero-extend each input byte before adding it to the 16-bit accumulator."
        },
        {
          label: "Write the procedure",
          visual: "SUMB PROC NEAR USES si cx bx\n    xor ax, ax\n    jcxz SumDone\n    xor bx, bx\nSumNext:\n    mov bl, [si]\n    add ax, bx\n    inc si\n    loop SumNext\nSumDone:\n    ret\nSUMB ENDP",
          note: "JCXZ skips the first memory read when the count is zero. USES restores SI, CX, and the BX scratch register. AX holds the output."
        },
        {
          label: "Set up DS:SI and trace AX",
          visual: "DATA1 DB 0FFh,80h,05h,10h,01h\n; DS already points at the data segment\nmov si, OFFSET DATA1\nmov cx, LENGTHOF DATA1\ncall SUMB\n\nInput  FF    80    05    10    01\nAX    00FF  017F  0184  0194  0195",
          note: "AX returns 0195h, or 405 decimal. Each addition uses the low 16 bits of the sum."
        }
      ]
    },
    {
      n: 14,
      title: "Write FINDCR and distinguish its two exits",
      prompt: "Write a near FINDCR with LOOPNE to find the first carriage return byte 0Dh in the 100-byte BUF. Use .IF/.ELSE/.ENDIF after the loop to return the zero-based index in BX, or FFFFh for a miss. Give both exit conditions and the result for a buffer beginning 'HELLO',0Dh.",
      steps: [
        {
          label: "Make the comparison control LOOPNE",
          visual: "read byte → advance SI → CMP AL,0Dh → LOOPNE\nLOOPNE subtracts 1 from CX without changing ZF\nExit if ZF=1 (match) or CX=0 (all 100 consumed)",
          note: "These conditions can happen on the same iteration. A comparison after the loop distinguishes the last-byte match from a miss."
        },
        {
          label: "Write the procedure in 16-bit MASM",
          visual: "FINDCR PROC NEAR USES ax cx si\n    mov si, OFFSET BUF\n    mov cx, 100\nCrNext:\n    mov al, [si]\n    inc si\n    cmp al, 0Dh\n    loopne CrNext\n    .IF al == 0Dh\n        mov bx, 99\n        sub bx, cx\n    .ELSE\n        mov bx, 0FFFFh\n    .ENDIF\n    ret\nFINDCR ENDP",
          note: "After k reads, CX=100−k. The successful index is k−1=99−CX. The procedure assumes DS addresses BUF and leaves BX as the output."
        },
        {
          label: "Trace the carriage return after HELLO",
          visual: "BUF DB 'HELLO',0Dh,94 DUP (?)\n\nIndex          0    1    2    3    4    5\nByte           H    E    L    L    O   0Dh\nCX after      99   98   97   96   95   94\nZF             0    0    0    0    0    1\nBX = 99 − 94 = 5 (0005h)",
          note: "At the match, LOOPNE falls through because ZF=1 even though CX still holds 94."
        }
      ]
    }
  ],
  fresh: [
    {
      title: "Pick the kind of jump",
      prompt: "In 16-bit code, classify JMP SHORT again, JMP NEAR PTR later, JMP FAR PTR nextSegment, and JMP BX. Give the instruction length and say whether CS changes.",
      steps: [
        {
          label: "Count the bytes for each encoding",
          visual: "SHORT target  EB + rel8           2 bytes\nNEAR target   E9 + rel16          3 bytes\nFAR target    EA + off16 + seg16  5 bytes\nJMP BX        FF E3               2 bytes",
          note: "A label can be encoded as a relative displacement. JMP BX gets the new IP directly from BX."
        },
        {
          label: "Look for a new segment",
          visual: "CS unchanged   SHORT, NEAR, JMP BX\nCS loaded      FAR",
          note: "The direct far operand supplies both IP and CS. The CPU loads the supplied CS even if its value happens to equal the old one."
        }
      ]
    },
    {
      title: "Check the short-jump edge",
      prompt: "A short JMP starts at IP=0600h. Find both endpoints of its reach. Can it reach 0581h? If it can reach 0582h, give the instruction bytes.",
      steps: [
        {
          label: "Take the displacement from the next IP",
          visual: "0600h + 2 = 0602h\n0602h − 0080h = 0582h\n0602h + 007Fh = 0681h",
          note: "A signed byte covers −128 through +127. This gives the inclusive address range 0582h through 0681h."
        },
        {
          label: "Check each backward target",
          visual: "0581h − 0602h = −81h  → outside the range\n0582h − 0602h = −80h  → byte 80h\nJMP SHORT 0582h      → EB 80",
          note: "80h is the 8-bit two’s-complement encoding for −128."
        }
      ]
    },
    {
      title: "Read a negative displacement",
      prompt: "In 16-bit code, CS:IP is 4000h:2250h and the bytes are E9 A9 FF. Find the new CS:IP. Then find it if the instruction were JMP BX with BX=10B0h.",
      steps: [
        {
          label: "Decode the E9 operand",
          visual: "E9 A9 FF → near relative JMP, length 3\nA9 FF → FFA9h → −0057h",
          note: "Read the low byte first. FFA9h stands for a negative 16-bit number because its highest bit is 1."
        },
        {
          label: "Add for relative, copy for register indirect",
          visual: "next IP = 2253h\n2253h − 0057h = 21FCh → 4000h:21FCh\nJMP BX copies 10B0h   → 4000h:10B0h",
          note: "JMP BX uses the register as a destination offset within the current code segment."
        }
      ]
    },
    {
      title: "Trace CMP under both number systems",
      prompt: "AL=B0h and BL=50h. After CMP AL,BL, find CF, ZF, SF, and OF. Which of JA or JB runs for an unsigned comparison? Which of JG or JL runs for a signed comparison?",
      steps: [
        {
          label: "Find the flags from the subtraction",
          visual: "B0h − 50h = 60h\nUnsigned 176 − 80 = 96           CF=0, ZF=0, SF=0\nSigned   −80 − 80 = −160         OF=1 (below −128)",
          note: "The stored-width result has a clear sign bit. Signed overflow explains why the mathematical signed result had the opposite sign."
        },
        {
          label: "Read the branch conditions",
          visual: "Unsigned 176 > 80 → JA  (CF=0 and ZF=0)\nSigned   −80 < 80 → JL  (SF≠OF)",
          note: "Use CF for unsigned ordering and compare SF to OF for signed ordering."
        }
      ]
    },
    {
      title: "Lay out a far-call stack",
      prompt: "A direct intersegment CALL at CS:IP=52A0h:0880h targets 91F0h:1234h in 16-bit real mode. Start with SP=2100h. Write the instruction bytes, then the stack bytes from its new top through 20FFh. Give CS:IP and SP after RETF.",
      steps: [
        {
          label: "Write the five-byte call",
          visual: "9A | 34 12 | F0 91\nop    offset   segment\nReturn IP = 0880h + 5 = 0885h",
          note: "The target offset and segment are each stored low byte first."
        },
        {
          label: "Push the old CS, then the next IP",
          visual: "Address   20FCh  20FDh  20FEh  20FFh\nByte         85     08     A0     52\n            └── IP ──┘    └── CS ──┘\nSP = 20FCh",
          note: "Each 16-bit push moves SP down by two. The final top word is the return IP."
        },
        {
          label: "Undo the pushes in reverse order",
          visual: "RETF → pop IP 0885h → pop CS 52A0h\nCS:IP = 52A0h:0885h    SP = 2100h",
          note: "This example has no arguments to remove on return."
        }
      ]
    },
    {
      title: "Write a counted factorial procedure",
      prompt: "Write a 16-bit MASM procedure that takes unsigned n in CX (0–8), returns n! in AX, preserves CX, and uses LOOP. What happens for n=4? For n=0?",
      steps: [
        {
          label: "Start with the identity for multiplication",
          visual: "4! = 1 × 4 × 3 × 2 × 1\n0! = 1\nCX = next factor    AX = product so far",
          note: "Initialize AX to 1. Guard zero before entering a loop whose decrement is at the bottom."
        },
        {
          label: "Write the loop and save the input register",
          visual: "Factorial PROC NEAR USES cx dx\n    mov ax, 1\n    jcxz FactDone\nFactNext:\n    mul cx\n    loop FactNext\nFactDone:\n    ret\nFactorial ENDP",
          note: "MUL CX writes the unsigned product to DX:AX. Through 8!, each product is at most 40,320, so AX holds the full result. LOOP decrements CX and USES restores CX and DX on return."
        },
        {
          label: "Trace the two cases",
          visual: "n=4: AX 1 → 4 → 12 → 24 → 24; return 24\nn=0: JCXZ goes to FactDone; return 1",
          note: "Leave AX out of USES so the caller receives the result."
        }
      ]
    },
    {
      title: "Search safely and detect a last-byte match",
      prompt: "Write a 16-bit MASM PROC that searches the CX-byte array at DS:SI for the byte in AL using LOOPNE and .IF/.ELSE. Return the first zero-based index in DI or FFFFh. Preserve CX and SI. Trace a search for 05h in [19h, 2Ah, 05h].",
      steps: [
        {
          label: "Assign count, index, key, and scratch",
          visual: "CX = remaining count    DI = index\nSI = next byte offset   AL = key\nBL = current byte",
          note: "Guard zero elements before loading a byte. After each load advance SI and DI, then compare immediately before LOOPNE."
        },
        {
          label: "Use the final comparison to choose the result",
          visual: "FindByte PROC NEAR USES bx cx si\n    xor di, di\n    jcxz EmptyArray\nScanByte:\n    mov bl, [si]\n    inc si\n    inc di\n    cmp bl, al\n    loopne ScanByte\n    .IF bl == al\n        dec di\n    .ELSE\n        mov di, 0FFFFh\n    .ENDIF\n    ret\nEmptyArray:\n    mov di, 0FFFFh\n    ret\nFindByte ENDP",
          note: "USES restores BX, CX, and SI. A match returns the current index by undoing the advance of DI."
        },
        {
          label: "Follow both facts when the loop ends",
          visual: "Read byte   ZF   CX after LOOPNE    Action\n19h         0          2           continue\n2Ah         0          1           continue\n05h         1          0           return DI=2",
          note: "On the final iteration CX is zero and the item matches. Checking equality after LOOPNE handles that case."
        }
      ]
    }
  ]
};
