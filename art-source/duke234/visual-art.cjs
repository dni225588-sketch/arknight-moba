'use strict';
// Original art for the Red Court. All slots share the same 240 × 240 coordinate system.
// Each layer is drawn in place. The rig translates it to its authored joint at load time.
const defs = `<defs>
<linearGradient id="wine" x2=".8" y2=".7"><stop stop-color="#ff6954"/><stop offset=".22" stop-color="#d21a44"/><stop offset=".6" stop-color="#80092e"/><stop offset="1" stop-color="#230f24"/></linearGradient>
<linearGradient id="ice" x2=".3" y2="1"><stop stop-color="#ffffe9"/><stop offset=".4" stop-color="#f8e6d4"/><stop offset="1" stop-color="#986775"/></linearGradient>
<linearGradient id="metal" x2=".25" y2="1"><stop stop-color="#856054"/><stop offset=".19" stop-color="#ffedaf"/><stop offset=".36" stop-color="#c48a58"/><stop offset=".58" stop-color="#ffe4a1"/><stop offset="1" stop-color="#814536"/></linearGradient>
<linearGradient id="cloak" x2=".45" y2="1"><stop stop-color="#614155"/><stop offset=".5" stop-color="#251528"/><stop offset="1" stop-color="#0c101d"/></linearGradient>
<radialGradient id="ruby" cx=".36" cy=".32" r=".7"><stop stop-color="white"/><stop offset=".13" stop-color="#fff3bc"/><stop offset=".28" stop-color="#ff735f"/><stop offset=".6" stop-color="#ed1038"/><stop offset="1" stop-color="#480d2c"/></radialGradient>
<radialGradient id="aura"><stop stop-color="#ffa780" stop-opacity=".9"/><stop offset=".41" stop-color="#ff264b" stop-opacity=".7"/><stop offset="1" stop-color="#ff003d" stop-opacity="0"/></radialGradient>
</defs>`;
function svg(w,h,view,content){return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="${view}" stroke-linejoin="round" stroke-linecap="round">${defs}${content}</svg>`;}
function layer(d,fill='cloak',stroke='#100c1b',width=2){
 const paint=fill==='none'||fill.startsWith('#')?fill:'url(#'+fill+')';
 return `<path d="${d}" fill="${paint}" stroke="${stroke}" stroke-width="${width}"/>`;
}
const trim=(d,c='#efc172',w=1.7)=>layer(d,'none',c,w);
const point=(x,y,r,c='url(#ruby)')=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
const ring=(x,y,r,c='#ffd49c',w=1.5)=>`<circle cx="${x}" cy="${y}" r="${r}" stroke="${c}" stroke-width="${w}" fill="none"/>`;
const group=(s,t)=>`<g transform="${t}">${s}</g>`;
const mirror=s=>s+group(s,'translate(240 0) scale(-1 1)');
function sigil(x,y,r,count){
 let marks='';
 for(let i=0;i<count;i++) marks+=group(i%3===0?layer('M0 -110L5 -99L0 -82L-5 -99Z','metal','#2e1024',1)+layer('M0 -105 L2 -98L0 -92 L-2 -98Z','wine','none',0):trim('M0 -100v5','#f8ce85',1.4),'rotate('+360*i/count+')');
 return group(ring(0,0,99)+ring(0,0,86,'#bd7d57',1)+marks,`translate(${x} ${y}) scale(${r/100})`);
}
const cape=layer('M93 117Q55 117 28 85L43 122L22 109Q31 143 61 153Q33 176 5 160Q17 184 53 186L30 197L55 196L25 213Q80 211 105 181Q130 209 191 213L177 190Q205 195 229 175Q187 184 157 124Z','wine')
 +layer('M79 120Q57 125 39 108L65 147Q64 159 26 174Q62 179 91 158L77 179Q62 195 48 200Q110 185 116 150Q141 184 177 196Q151 157 151 124Z')
 +trim('M26 174Q62 179 91 158M47 200Q90 189 110 158M144 170Q163 209 189 209M29 90Q45 116 79 118')
 +trim('M29 195Q65 185 71 168M49 126L57 133','#ff7180',2.5);
const boot=layer('M101 172L126 175L115 211L121 221L118 227L86 227L84 221L96 214Z')
 +layer('M93 207L116 202L116 211L94 216Z','metal','#260f20',1.2)
 +trim('M87 223L116 222','#c78863');
const torso=layer('M85 109L147 103L165 133L149 156L165 209L134 197L122 218L104 198L71 212L92 163L75 137Z')
 +layer('M106 120L136 120L142 184L122 210L99 184Z','wine')
 +layer('M91 123L121 149L146 122L139 171L121 181L98 168Z')
 +trim('M82 141L97 174L77 206L102 188L120 211L143 184L161 203M96 139L119 156L141 137M104 152L121 164L135 155')
 +layer('M119 146L112 135L123 126L132 135Z','ruby','#ffdf93',2)
 +layer('M139 161L94 158L97 167L136 171Z','metal')
 +layer('M122 159L130 166L122 176L114 166Z','ruby','#48182c')
 +layer('M122 178L127 187L121 203L116 187Z','metal')
 +trim('M88 132L90 151Q84 181 62 174M149 135Q151 165 181 163','#e3ab77',1.3);
const arm=layer('M98 122L80 115L61 130L50 155L63 149L48 180L60 175L54 193L83 179L92 155Z')
 +layer('M96 122L61 115L74 129L61 136L86 146Z','metal')
 +layer('M73 130L80 124L88 134L79 139Z','ruby','#4b1628',1.4)
 +trim('M69 149L59 165L77 158L65 177M65 181L80 174','#cf835b',2);
const hand=layer('M145 124L160 127L169 144L189 134L204 138L180 161L161 170L149 161L146 151Z')
 +layer('M160 127L174 121L163 136L156 144L144 133L142 123Z','metal')
 +layer('M179 139L178 131L187 136L200 135L208 127L213 126L210 135L222 127L218 138L205 147L185 150Z','ice')
 +layer('M174 135L188 150L181 160L168 139Z','metal')
 +trim('M189 140L203 143L212 136','#9d4666',1.5);
const focus=point(201,109,35,'url(#aura)')+ring(201,110,19,'#ff7e65')+layer('M201 80Q206 94 213 106Q223 126 201 128Q179 125 190 105Z','ruby','#5c0826',1.5)
 +trim('M201 86Q190 110 194 114M197 119L202 121','#fff4c9',2)
 +trim('M179 108L168 106M198 79L200 67M222 108L233 101','#ffc069',2);
const helm=sigil(117,77,57,36)
 +layer('M88 35L85 13L109 38L126 6L142 34L165 13L162 53L145 72L89 80Z','metal')
 +layer('M92 41L91 25L110 45L127 17L141 43L158 27L155 48L116 67Z','wine')
 +layer('M77 105Q52 93 64 66L54 76Q58 42 93 41Q139 19 163 55L178 50L167 68L165 96L176 124L152 115L155 133L128 117L88 138L97 116L57 134Z')
 +layer('M77 89Q48 82 36 50Q40 98 69 107L54 111L96 122L103 100Z','wine')
 +trim('M40 62L56 85L86 102M70 92L49 66','#ffae76')
 +layer('M100 60Q132 38 158 61L164 76L159 105L133 126L96 106L84 78Z','ice')
 +layer('M116 90L99 83L98 104L120 114L131 122L125 98Z','#c19b9d','none')
 +layer('M91 66Q123 80 134 88L164 67L163 90L133 110L99 96Z','#251221')
 +layer('M100 80L127 90L123 97L112 94Z','ruby','#f44245',1.1)
 +layer('M141 90L160 79L153 92L142 96Z','ruby','#ff664e',1.2)
 +trim('M111 86L122 91M143 92L151 87','#fff6cc',2)
 +layer('M133 88L120 66L130 50L142 65Z','metal','#542642',1.5)
 +layer('M132 75L127 64L131 56L136 64Z','ruby','#672831',1)
 +layer('M133 88L138 103L133 126L128 103Z','metal','#591e2b',1.5)
 +layer('M64 60Q85 33 127 39Q101 53 95 86L87 81Q85 101 98 118Q71 102 79 69L57 73Z')
 +layer('M70 57Q92 39 116 43L89 54L98 57L78 61L77 85L73 75Z','#663d51','none')
 +trim('M80 68L77 85L89 111M83 81L89 70L94 80L115 47M147 49L160 64L171 56','#ebbd77',1.5)
 +layer('M63 74L79 67L88 87L80 107L64 102L57 86Z','metal')
 +layer('M70 74L81 86L74 100L63 89Z','ruby')
 +trim('M74 105L71 121M75 108L84 124','#f9d899',2)
 +point(71,122,3);
const amber=point(120,128,98,'url(#aura)')+layer('M120 33L173 85L165 164L120 203L71 162L61 97Z','wine','#351428',6)
 +layer('M120 34L143 96L110 142L70 96Z','ruby','#ffaf87',3)
 +layer('M120 203L111 144L143 96L165 164Z','wine','#eb555a',2.5)
 +trim('M118 55L83 98L100 128M149 94L159 85L126 47','#ffe3af',6)
 +mirror(layer('M122 222L66 196L40 147L33 104L68 149L97 184L122 198Z','metal','#3c1730',5))
 +point(120,201,13);
const claws=layer('M108 121Q63 55 13 63L56 92L26 89L55 127L84 123L42 155L101 146L107 184L74 205L124 198L132 145Z','wine','#211427',5)
 +trim('M95 160L85 130L53 121M79 98L53 88','#ffbe72',5);
const touch=layer('M160 134L164 193L195 215L158 226L140 210L120 163L94 194L109 218L59 220L86 147L71 101L95 61L87 31L117 54L164 39L189 66L208 63L178 115Z','cloak','#120c1e',5)
 +layer('M119 60L157 44L190 72L175 101L144 124L108 98Z','ice','#321226',4)
 +layer('M129 72L190 69L164 94L146 95Z','wine','#4f122c',3)
 +trim('M152 84L174 78M81 166L112 136L140 151L153 181','#f5c178',6)
 +point(154,82,9)+layer('M78 95L112 60L135 105L114 147L85 126Z','metal','#120c1e',5)+point(106,106,18);
const talon=layer('M118 121Q152 144 178 114L220 81L202 127L211 149L184 168L229 154L192 193L160 191L117 166Z','wine','#280f21',5)
 +layer('M178 127L222 107L193 139L217 120L198 162L161 171L140 151Z','ice','#301426',4)
 +trim('M127 147L154 168L169 179','#fdab63',5);
const giftBack=mirror(layer('M120 110Q43 105 32 42Q9 102 54 130L30 142L79 156L57 188L106 167Z','wine','#280b25',5)
 +trim('M35 71Q51 116 108 115M45 135L71 142','#ffa07c',5));
const gift=sigil(120,82,64,24)+layer('M87 68L120 28L160 59L170 135L146 169L158 218L124 194L112 226L87 180L71 146Z','cloak','#130d1b',5)
 +layer('M87 93L124 36L154 70L123 126Z','metal','#210c21',4)
 +layer('M101 93L128 59L145 73L125 109Z','wine','#4c112c',3)
 +point(126,84,11)+trim('M87 135L121 158L153 128M123 165L114 194','#e5b468',5);
const heir=layer('M20 187L60 151L32 129L75 124L87 43L112 66L144 35L153 87L207 116L190 159L156 172L179 210L145 210L107 180L83 209L45 213L74 175Z','wine','#2b0a20',5)
 +layer('M98 113L124 85L161 98L201 118L190 144L158 130L164 166L139 150L123 204Z','cloak','#241625',4)
 +trim('M116 100L107 70M137 95L143 68M155 141L177 154L186 142','#fdd5a0',6)
 +point(146,115,17)+point(69,152,19);
const parts=[cape,group(boot,'translate(46 0)'),boot,torso,arm,helm,hand,focus,amber,claws,touch,talon,giftBack,gift,heir];
const atlas=svg(1024,1024,'0 0 1024 1024',parts.map((p,i)=>group(p,`translate(${8+256*(i%4)} ${8+256*Math.floor(i/4)})`)).join(''));
const model=svg(480,480,'0 0 240 240',parts.slice(0,8).join(''));
const backdrop='<rect x="-120" y="-120" width="480" height="620" fill="#190f22"/>'+point(120,107,210,'url(#aura)')+sigil(120,120,153,36)+sigil(120,120,129,72)+trim('M12 390L14 0M205 420L207 0M39 425L215 -20','#ad4950',.9);
const avatar=svg(320,320,'45 5 151 151',backdrop+cape+torso+arm+helm);
const portrait=svg(720,960,'0 0 240 320',backdrop
 +mirror(layer('M15 0L38 124L19 152L24 185L0 225L0 44Z','wine','#61172e',1))
 +group(cape,'translate(-68 -42) scale(1.53 1.69)')+group(boot+group(boot,'translate(46 0)')+torso+arm,'translate(-5 -94) scale(1.04 1.76)')
 +group(helm,'translate(38 31) scale(.69)')+group(hand,'translate(-27 -11) scale(1.13)')
 +group(focus,'translate(-91 -45) scale(1.43)')+trim('M0 269L180 319M5 320L235 211M2 298L79 252M221 310L240 283','#bf5347',1)
 +point(20,245,5)+point(201,234,3)+point(50,76,2)+point(189,41,2));
module.exports={model,avatar,portrait,atlas};
