const paths={
    chat:'M21 11a9 8 0 0 1-9 8 10 10 0 0 1-4-.8L3 20l1.3-5A9 8 0 1 1 21 11Z M8 11h.1m3.9 0h.1m3.9 0h.1',
    moment:'M12 21a9 9 0 1 0 0-18 9 9 0 1 0 0 18 M8 4l8 9m4-5L8 11m0 9 4-10m4 10-5-6m-8-1 6 2',
    forum:'M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2 M7 8h10M7 12h10M7 16h5',
    world:'M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0 M4 11C-6 21 9 16 14 14S27 5 19 7',
    settings:'M4 7h4m4 0h8M4 17h9m4 0h3 M12 7a2 2 0 1 1-4 0 2 2 0 1 1 4 0 M17 17a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
    plus:'M5 12h14M12 5v14',close:'M5 5l14 14M5 19 19 5',back:'M14 5l-7 7 7 7',
    heart:'M12 21 4 13C-3 5 8 0 12 7 16 0 27 5 20 13Z',send:'M3 11 21 3l-7 18-3-8-8-2Zm8 2L21 3',
    play:'M6 4v16l13-8Z',phone:'M7 2h10q2 0 2 2v16q0 2-2 2H7q-2 0-2-2V4q0-2 2-2M11 18h2',
    arrow:'M5 12h14m-6-6 6 6-6 6'
};
export const icon=(i,n=21)=>`<svg aria-hidden="true" width="${n}" height="${n}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[i]}"/></svg>`;
const times=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
export function dusk(){
    return `<svg class="dusk" aria-hidden="true" viewBox="0 0 400 190" preserveAspectRatio="xMidYMax slice">
    <defs>
      <linearGradient id="sky" x2="0" y2="1"><stop stop-color="#30316d"/><stop offset=".39" stop-color="#836faf"/><stop offset=".68" stop-color="#fb9695"/><stop offset=".86" stop-color="#ffd2a1"/></linearGradient>
      <linearGradient id="sea" x2="0" y2="1"><stop stop-color="#b17296"/><stop offset="1" stop-color="#323562"/></linearGradient>
      <radialGradient id="halo"><stop stop-color="#fff6ad" stop-opacity=".7"/><stop offset="1" stop-color="#ff925a" stop-opacity="0"/></radialGradient>
    </defs>
    <path fill="url(#sky)" d="M0 0h400v190H0z"/>
    ${times(36,i=>`<circle cx="${i*131%400}" cy="${i*i*41%88}" r="${i%3*.3+.3}" fill="#fff" opacity=".68"/>`)}
    <circle cx="305" cy="108" r="90" fill="url(#halo)"/><circle cx="305" cy="108" r="23" fill="#fff5c6"/>
    <g fill="#ffccc4" opacity=".54"><path d="M130 94l67-6 20 1 34-3-56 7zM247 114l86-3 49 1-67 3zM286 74l57-5 37 2-34 2Z"/></g>
    <path d="M0 116l62 6 50-8 35 12 50-13 60 22 30-6 21 5 63-17 29-2v62H0" fill="#896595"/>
    <path fill="url(#sea)" d="M0 142h400v50H0z"/>
    ${times(45,i=>`<path stroke="#ffc395" opacity=".57" d="M${271+i*23%62} ${143+i*7%43}h${3+i%13}"/>`)}
    ${times(50,i=>`<path fill="${i%2?'#555185':'#675786'}" d="M${i*9} 143v-${3+(i*43%32)*Math.min(1,Math.abs(i-34)/11)}h9V143z"/>`)}
    <g fill="#282848"><path d="M0 158h400v6H0zm55 4h11v28H55zm165 0h11v28h-11zm152 0h10v28h-10z"/>
    <path d="M34 92h3v68h-3zm-10 9h32v2H24zm348-22h3v82h-3zm-26 8h39v2h-39Z"/>
    <path d="M-10 98Q180 126 425 82M-10 103Q180 136 425 88" stroke="#342947" fill="none"/></g>
    ${times(3,i=>`<g transform="translate(${85+i*78} 139)"><rect width="76" height="18" rx="3" fill="#37325e"/><path stroke="#ea877b" d="M0 13h76"/>${times(8,j=>`<rect x="${4+j*9}" y="3" width="6" height="7" rx="1" fill="${j%3?'#ffe4a3':'#e7968d'}"/>`)}</g>`)}
    <path d="M0 148l7-12 8 4 12-15 11 16 14-6 11 24 17 5 45 16 74 10H0zm400-25-10 9-7 14-7-2-12 15-18 6-23 17-52 8h129" fill="#242444"/>
    <path d="M227 71q5-1 7 3 1-5 6-6m-27 11q4 0 6 3 1-4 4-5" stroke="#44335e" fill="none"/>
    </svg>`;
}
export function avatar(name){
    const seed=[...name].reduce((a,ch)=>a+ch.codePointAt(0),0);
    const idx=({'林晚晴':0,'陈曦':1,'苏雨桐':2,'周宇':3,'我':4})[name]??seed%5;
    const [bg,fg]=[['#fbd6d3','#743f5c'],['#ffdca6','#a7522b'],['#d1d9ff','#454992'],['#bde3e0','#305761'],['#ddd2fd','#62498a']][idx];
    return `<svg class="avatar" viewBox="0 0 48 48" aria-hidden="true"><rect width="48" height="48" rx="17" fill="${bg}"/>
    <g transform="rotate(${idx*5-10} 24 24)" fill="${fg}">
    ${idx===2?'<ellipse cx="17" cy="17" rx="5" ry="14"/><ellipse cx="31" cy="17" rx="5" ry="14"/>':idx%2?'<circle cx="13" cy="17" r="7"/><circle cx="35" cy="17" r="7"/>':'<path d="M8 28 10 9l14 10L38 9l2 19Z"/>'}
    <ellipse cx="24" cy="28" rx="17" ry="13"/><ellipse cx="24" cy="32" rx="8" ry="6" fill="#ffefd9"/>
    <path d="M16 25v2m16-2v2" stroke="white" stroke-width="2.8" stroke-linecap="round"/>
    <path d="M21 30h6l-3 3Z"/><path d="M24 32v3" stroke="${fg}"/></g></svg>`;
}
