'use strict';
// Seven hand-drawn glyphs. All coordinates are in the same 128-unit square as
// the in-game skill tiles. No font, external image or runtime canvas pass.
const glyphs={
 flash:{
  name:'闪现',colors:['#b66508','#f3ad19','#ffdb48'],
  field:`<path fill="url(#color)" d="M0 128 49 0H122L74 128Z"/>
   <path fill="#fff4a5" opacity=".48" d="M4 128 90 0H63L0 113ZM60 128 120 15 84 128Z"/>
   <path fill="#361500" opacity=".46" d="M0 64 73 55 112 0 53 52 0 49ZM30 128 53 74 41 81Z"/>
   <path fill="#fba614" d="M0 96 34 23 0 74ZM128 17 88 103 128 47Z"/>`,
  ink:`<path d="M69 7 29 68 57 65 34 123 101 46 70 50 99 7Z"/>
   <path d="M64 15C29 28 10 53 19 73L6 83 16 81C12 65 14 28 64 15ZM64 107C91 95 113 74 110 51L119 43 114 65 121 59C112 87 94 103 64 107Z"/>
   <path d="M27 36 29 14 32 30 45 32 32 36 29 47ZM95 87 98 76 100 87 114 89 101 91 98 108 95 91 84 89Z"/>
   <path d="M3 89 43 73 25 89ZM77 39 124 22 106 37Z"/>`},
 ignite:{
  name:'引燃',colors:['#951321','#ee3228','#ff7140'],
  field:`<path fill="url(#color)" d="M0 128V72L24 86 10 8 53 53 77 0 96 57 128 15 119 92 128 80V128Z"/>
   <path fill="#ff9844" opacity=".6" d="M0 109 57 127 31 42 84 88 113 34 96 128H0ZM123 88 112 128H128Z"/>
   <path fill="#300d19" opacity=".63" d="M0 37 38 93 34 66 71 128 18 128ZM76 128 123 37 108 95 128 65 116 128Z"/>`,
  ink:`<path d="M53 4C69 12 84 27 81 49L78 59Q96 47 92 29C114 51 108 69 100 81L110 73Q103 103 76 114C90 89 62 88 69 61C56 67 49 80 54 91L45 86Q42 104 60 121C21 109 12 75 28 48Q28 70 39 70C36 50 68 39 53 4Z"/>
   <path d="M45 16Q50 32 32 46L35 32 31 34ZM113 39 119 20 120 34 116 44ZM10 92 6 73 16 88 18 100ZM84 16 81 7 91 14 89 22Z"/>`},
 heal:{
  name:'治疗',colors:['#047665','#0cc482','#7cee8c'],
  field:`<path fill="url(#color)" d="M64 0 119 32V97L64 128 9 97V32Z"/>
   <path fill="#e3ffb1" opacity=".36" d="M64 0 89 15 89 95 64 128ZM9 32 28 21 28 104 9 80Z"/>
   <path fill="#064a4b" opacity=".56" d="M0 89 64 128 128 89 128 118 66 128H22ZM64 103 104 79 104 30 64 8 115 31 115 87Z"/>
   <path fill="#4fe9a0" d="M0 17 38 0H50L0 27ZM128 110 93 128H78L128 101Z"/>`,
  ink:`<path d="M51 25H77V46H98V72H77V94H51V72H30V46H51Z"/>
   <path d="M11 56C18 80 47 74 62 105L51 94Q37 85 26 83L45 94Q53 98 58 112C30 109 10 88 11 56ZM117 56C110 80 81 74 66 105L77 94Q91 85 102 83L83 94Q75 98 70 112C98 109 118 88 117 56Z"/>
   <path d="M21 23 25 7 29 23 43 27 29 31 25 46 21 31 7 27ZM95 23 98 13 101 23 111 26 101 29 98 39 95 29 85 26ZM64 105 71 113 64 122 57 113Z"/>`},
 ghost:{
  name:'疾跑',colors:['#006594','#08b9da','#75edee'],
  field:`<path fill="url(#color)" d="M0 30 128 11 105 48 128 43 82 109 0 119Z"/>
   <path fill="#124066" d="M0 41 112 28 25 52 0 54ZM0 91 113 61 0 109ZM128 73 31 128 88 118Z"/>
   <path fill="#baffe9" opacity=".52" d="M0 74 103 47 0 83ZM7 115 88 82 48 112ZM72 13 128 0V6Z"/>`,
  ink:`<path d="M4 91 58 53Q68 45 73 42L124 14 111 38 74 48 104 46 87 63 65 66 80 69 67 80 53 79 58 85 48 92 34 91 19 102 25 91Z"/>
   <path d="M10 62 35 60 68 32 2 49 33 49ZM0 78 24 73 41 60 18 67Z"/>
   <path d="M35 111Q77 91 104 58L104 74 117 59Q96 95 35 111ZM79 107 99 97 108 88 104 101Z"/>
   <path d="M23 19 28 28 43 29 27 33 21 43 20 34 6 33 20 29Z"/>`},
 barrier:{
  name:'屏障',colors:['#1b3386','#3165de','#5ebdff'],
  field:`<path fill="url(#color)" d="M7 0H121V81L64 128 7 81Z"/>
   <path fill="#78d9ff" opacity=".62" d="M7 0H64V128L7 81Z"/>
   <path fill="#102054" opacity=".55" d="M0 11 64 42 128 11V22L64 53 0 22ZM0 68 63 105 128 68V81L64 125 0 81Z"/>
   <path fill="#051537" opacity=".52" d="M64 11 108 31 102 81 64 112Z"/>`,
  ink:`<path fill-rule="evenodd" d="M64 7 112 27 108 67 99 88 64 120 29 88 20 67 16 27ZM64 21 29 36 33 66 40 81 64 104 88 81 95 66 99 36Z"/>
   <path d="M64 30 39 41 43 65 48 76 64 92Z"/>
   <path d="M64 30 89 41 86 60 82 48 64 39Z"/>
   <path d="M94 65 99 42 103 65 122 70 103 74 99 95 94 75 75 70ZM15 27 18 14 21 27 34 30 21 33 18 47 15 33 2 30Z"/>`},
 exhaust:{
  name:'虚弱',colors:['#562686','#9554ce','#db87ff'],
  field:`<path fill="url(#color)" d="M0 0H128V62L64 128 0 62Z"/>
   <path fill="#351351" opacity=".72" d="M0 15 64 48 128 15V38L64 80 0 38ZM0 68 64 102 128 68 64 124Z"/>
   <path fill="#f19cff" opacity=".52" d="M8 0H19L26 55ZM42 0H63L66 60ZM103 0H120L99 72Z"/>`,
  ink:`<path fill-rule="evenodd" d="M8 29 34 34Q62 15 94 34L120 29 105 47Q64 92 23 47ZM32 43Q61 77 96 43 63 21 32 43Z"/>
   <path d="M64 27 76 42 64 61 52 42Z"/>
   <path d="M21 62 64 82 107 62 100 79 64 98 28 79ZM37 92 64 105 91 92 64 120Z"/>
   <path d="M23 8 34 12 36 28 25 24ZM105 8 94 12 92 28 103 24ZM5 47 15 57 19 79 9 67ZM123 47 113 57 109 79 119 67Z"/>`},
 smite:{
  name:'惩戒',colors:['#a23809','#ee6819','#ffb434'],
  field:`<path fill="url(#color)" d="M11 0H118L97 52 128 37V107L64 125 0 107V37L31 52Z"/>
   <path fill="#461606" opacity=".8" d="M0 2 64 92 128 2 93 69 128 54 71 103 57 103 0 54 35 69Z"/>
   <path fill="#ffc842" d="M54 0H73L65 64ZM0 102 56 88 64 100 128 101V110L83 108 111 128 49 103 0 115Z"/>`,
  ink:`<path d="M54 0H74L72 32 80 29 64 84 48 29 56 32Z"/>
   <path d="M5 6 35 22 48 62 31 43 41 68Q20 56 17 34ZM123 6 93 22 80 62 97 43 87 68Q108 56 111 34Z"/>
   <path d="M0 94 43 83 18 59 58 80 64 88 72 79 108 61 87 84 128 93 83 96 108 112 72 101 64 125 56 101 21 112 45 95Z"/>
   <path d="M3 54 13 65 15 76 5 70ZM125 54 115 65 113 76 123 70ZM26 120 42 110 37 121Z"/>`}
};
function render({name,colors:[low,mid,hi],field,ink}){
  return `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 128 128">
<title>${name}</title>
<defs>
<linearGradient id="base" x2="0" y2="1"><stop stop-color="#1c1a1d"/><stop offset=".74" stop-color="#3c393b"/><stop offset="1" stop-color="#615e60"/></linearGradient>
<linearGradient id="color" x2=".15" y2="1"><stop stop-color="${low}"/><stop offset=".58" stop-color="${mid}"/><stop offset="1" stop-color="${hi}"/></linearGradient>
<filter id="lift" x="-25%" y="-25%" width="150%" height="150%" color-interpolation-filters="sRGB"><feGaussianBlur stdDeviation="2.2"/></filter>
<g id="glyph">${ink}</g>
</defs>
<path fill="url(#base)" d="M0 0H128V128H0Z"/>
${field}
<use href="#glyph" opacity=".65" transform="translate(0 3)" filter="url(#lift)"/>
<use href="#glyph" fill="#fff"/>
</svg>`;
}
module.exports={glyphs,render};

