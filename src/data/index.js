import {decimalLessons} from './decimal.js';
import {controlLessons} from './control.js';
import {hardwareLessons} from './hardware.js';
import {mockDecimal} from './mock-decimal.js';
import {mockControl} from './mock-control.js';
import {mockHardware} from './mock-hardware.js';
import {decimalScenes} from './scenes-decimal.js';
import {controlScenes} from './scenes-control.js';
import {hardwareScenes} from './scenes-hardware.js';
import {studyCourse as course} from './study.js';

export {course};
export const groups = [
  {title: 'BCD / ASCII', tone: 'lime', lessons: decimalLessons, mock: mockDecimal},
  {title: 'Program control', tone: 'lavender', lessons: controlLessons, mock: mockControl},
  {title: '8086 / 8088', tone: 'cyan', lessons: hardwareLessons, mock: mockHardware},
];
export const lessons = groups.flatMap(({title, tone, lessons}) =>
  lessons.map(lesson => ({...lesson, group: title, tone})));
export const lessonById = new Map(lessons.map(lesson => [lesson.id, lesson]));
export const worked = groups.flatMap(({title, mock}) =>
  mock.worked.map(question => ({...question, group: title})));
export const fresh = groups.flatMap(({title, mock}) =>
  mock.fresh.map(question => ({...question, group: title})));
export const scenes = {...decimalScenes, ...controlScenes, ...hardwareScenes};
