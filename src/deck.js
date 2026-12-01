import { lessonById } from "./data/index.js";

const lesson = (id, description) => ({
  id: "lesson/" + id,
  name: lessonById.get(id).short,
  description,
});
export const chapters = [
  { id: "intro", name: "Introduction", description: "8086 and 8088 systems" },
  {
    id: "lab/bus",
    name: "Memory read",
    description: "Trace a byte from RAM to the CPU.",
  },
  {
    id: "cpu",
    name: "CPU pins",
    description: "Probe the wiring and logic levels.",
  },
  lesson("pins", "Latch the address before the pins carry data."),
  lesson("clock", "Follow the crystal through the clock dividers."),
  lesson("wait", "Give slow memory another clock."),
  lesson("mode", "Trace bus commands and interrupts."),
  {
    id: "lab/digits",
    name: "ASCII addition",
    description: "Add two characters and watch AX change.",
  },
  lesson("unpacked", "Separate tens and ones after ADD or SUB."),
  lesson("packed", "Adjust both decimal digits in a byte."),
  lesson("muldiv", "Split a product or combine a dividend."),
  {
    id: "lab/jump",
    name: "Short jump",
    description: "Measure a jump from the next instruction.",
  },
  lesson("jmp", "Encode an instruction and its destination."),
  lesson("jcc", "Compare the same bytes as signed or unsigned."),
  lesson("call", "Push and recover the return address."),
  lesson("loops", "Accumulate bytes with a counted loop."),
  lesson("search", "Find a match or reach the end of the array."),
  {
    id: "worked",
    name: "Canvas mock",
    description: "Work through the 20 posted questions.",
  },
  {
    id: "fresh",
    name: "Practice questions",
    description: "Try 20 new problems from the review scope.",
  },
  {
    id: "sources",
    name: "Canvas sources",
    description: "Open the review slides, mock, or textbook.",
  },
];

export function chapterFor(route) {
  if (route.view === "learn") return "lesson/" + route.lesson.id;
  if (route.view === "lab") return "lab/" + route.item.id;
  return route.view;
}
