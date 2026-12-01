const canvasModule = (item) => "https://sjsu.instructure.com/courses/1631742/modules/items/" + item;
const mockQuiz = canvasModule(18335100);
const quizReview = canvasModule(18335110);
const textbook = canvasModule(18181078);

export const studyCourse = {
  mock: mockQuiz,
  review: quizReview,
  resources: [
    {title: "Quiz 2 review slides", detail: "Scope: Chapters 6 and 9 plus the six BCD/ASCII adjust instructions. Slide 2 lists the hardware figures. Slide 3 lists the assembly topics.", href: quizReview},
    {title: "Original Canvas mock · 20 questions", detail: "The worked mock uses the question order, code, and numbers from this file.", href: mockQuiz},
    {title: "Brey textbook · 8th edition", detail: "Printed pp. 172–175 cover BCD/ASCII. Pages 192–212 cover jumps, loops, and procedures. Pages 302–325 cover 8086/8088 hardware. The Canvas PDF page is 19 higher than the printed number.", href: textbook},
    {title: "Chapter 9 figures", detail: "PDF pp. 334 (write bus), 335 (read bus), 339 (READY), 341 (wait-state generation).", href: textbook},
    {title: "BCD/ASCII numerical problems", detail: "AAA, AAS, AAM, AAD, DAA, and DAS.", href: canvasModule(18181090)},
    {title: "x86 MASM guide, Part II", detail: "CMP, signed and unsigned jumps, loops, and arrays.", href: canvasModule(18252156)}
  ]
};
