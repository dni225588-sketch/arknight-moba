'use strict';
// Decorative vectors are authored once at build time, outside the game loop.
const svg=(view,body)=>'url("data:image/svg+xml;base64,'+Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" viewBox="'+view+'" fill="none">'+body+'</svg>').toString('base64')+'")';
const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
const spoke='<path d="M0-21Q-24-47-12-77L0-103 12-77Q24-47 0-21Z M0-37V-93M-12-77L0-64 12-77"/><path fill="#ffeea5" fill-opacity=".7" d="M0-97L3-87 0-81-3-87Z"/>';
const rose=svg('-134 -134 268 268','<g stroke="#fbd89c" stroke-width=".75">'+
  [16,19,72,106,110,120].map(r=>'<circle r="'+r+'"/>').join('')+
  '<circle r="116" stroke-width="3" stroke-dasharray=".6,3.196"/>'+
  repeat(12,i=>'<g transform="rotate('+30*i+')">'+spoke+'<path fill="#f2d4a5" d="M0-132L3-120 0-112-3-120Z"/></g>')+'</g>');
const truss=svg('0 0 460 82','<g stroke="#ebcb96" stroke-width=".75">'+
  '<path d="M15 0V82M445 0V82M119 0V82M341 0V82M230 0V82M0 76H460M0 79H460"/>'+
  repeat(4,i=>'<g transform="translate('+(15+107.5*i)+' 0)"><path d="M0 76V45Q0 12 54-14Q108 12 108 45V76 M6 76V47Q6 17 54-6Q102 17 102 47V76 M12 76Q12 35 33 27Q54 35 54 76Q54 35 75 27Q96 35 96 76"/><path d="M54 2L68 19 54 36 40 19Z M54 10L61 19 54 28 47 19Z"/></g>')+'</g>');
const divider=svg('0 0 180 18','<g stroke="#f5d799" stroke-width=".9"><path d="M0 9H76L83 4 90 9 97 4 104 9H180M76 9L83 14 90 9 97 14 104 9"/><path d="M90 1L93 9 90 17 87 9Z" fill="#fee2ad"/></g>');
const glyphs=[
 'M12 2 17 7 12 12 7 7ZM2 12 7 7 12 12 7 17ZM12 12 17 7 22 12 17 17ZM12 12 17 17 12 22 7 17Z',
 'M12 2 16 8 13 16H11L8 8ZM5 14 12 17 19 14M12 17V22M10 21H14',
 'M12 2V7M12 17V22M2 12H7M17 12H22M12 5A7 7 0 1 0 12 19 7 7 0 1 0 12 5M12 10 14 12 12 14 10 12Z',
 'M12 1 15 9 22 12 15 15 12 23 9 15 2 12 9 9ZM5 3 7 5M19 21 17 19M19 3 17 5M5 21 7 19',
 'M3 5Q8 6 12 10 16 6 21 5L19 12 12 19 5 12ZM12 8V16M8 12H16',
 'M12 2 22 12 12 22 2 12ZM6 12 12 9 18 12 12 15ZM12 2V9M12 15V22',
 'M12 2 21 6 19 15 12 22 5 15 3 6ZM12 6V17M7 8 12 11 17 8'
].map(p=>svg('0 0 24 24','<path stroke="white" stroke-width="1.75" stroke-linejoin="round" stroke-linecap="round" d="'+p+'"/>'));
module.exports='html.ui221{--rose221:'+rose+';--truss221:'+truss+';--divider221:'+divider+'}'+glyphs.map((g,i)=>'#uRole221-'+i+'{--sigil221:'+g+'}').join('');

