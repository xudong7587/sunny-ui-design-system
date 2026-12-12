import { useId } from "react";

// Original limited-palette prints. Geometry is stable when the list is filtered or edited.
const palettes = [
  ["#f6cc94","#ff8757","#e35d3e","#72465b","#2c2649","#fff4cb"],
  ["#b8e9e2","#269db8","#127792","#005773","#082e4f","#fff7dd"],
  ["#f6ebce","#ec8d49","#cf493a","#335e52","#1b3633","#fffbe4"],
  ["#ffd1b7","#f69790","#ba6077","#624777","#242f55","#fce7ac"],
  ["#e7e8cd","#a4c6bb","#649194","#325f67","#173940","#fffedb"],
  ["#f4ddab","#b7c888","#5c976d","#216755","#143e3a","#fffce7"],
  ["#ffb391","#fe726b","#b34864","#63365d","#30254d","#fffacd"],
  ["#e6d9f5","#b897df","#eb7168","#433469","#251e46","#ffefd8"],
  ["#c9d9f7","#93ade3","#587cd4","#344f90","#1b315e","#fff2dd"],
  ["#f6edad","#d1a44d","#c96147","#523650","#2d2539","#fffbe3"],
  ["#eedceb","#e2a6b2","#a6799a","#635478","#312b4b","#fff6d7"],
  ["#d9e7df","#87bacf","#4e87b5","#184872","#142b4d","#fbeecb"]
];
const sequence = [0,1,2,3,1,0,3,2,0,3,0,1];
export function Print({ id, title, hue }: { id:number; title:string; hue:number }) {
  const uid = useId();
  const [sky,mid,coral,ink,deep,cream] = palettes[id%palettes.length];
  const kind = sequence[id%sequence.length];
  const flip = id%3===1 && id>3;
  return <svg className="studio-art" viewBox="0 0 480 300" role="img" aria-label={title+"封面"}
    style={{filter:hue ? "hue-rotate("+hue+"deg)" : undefined}}>
    <defs>
      <linearGradient id={uid+"sky"} x2="0" y2="1"><stop stopColor={sky}/><stop offset="1" stopColor={mid}/></linearGradient>
      <pattern id={uid+"hatch"} width="3" height="4" patternUnits="userSpaceOnUse">
        <path d="M0 0h3" stroke={cream} strokeWidth=".65" opacity=".32"/>
      </pattern>
    </defs>
    <rect width="480" height="300" fill={"url(#"+uid+"sky)"}/>
    <g transform={flip?"translate(480 0) scale(-1 1)":undefined}>
    {kind===0 && <>
      <circle cx="318" cy="88" r="60" fill={cream}/>
      <path d="M0 121 83 62l94 71 70-41 58 42 100-62 75 39v189H0" fill={mid}/>
      <path d="M0 145 97 96l65 44 68-28 54 31 50-6 146-48v211H0" fill={coral}/>
      <path d="M0 113 93 151 208 186 310 182 480 109v191H0" fill={ink}/>
      <path d="M222 184h88l-38 7 69 10-146 17 192 31-85 51H111l215-44-170-38 151-17-60-9z" fill={sky}/>
      <path d="M0 164l104 38 37 39 79 19-66 40H0M480 151l-54 39-56 63-69 47h179" fill={deep}/>
      {Array.from({length:34},(_,i)=>{
        const edge=(i*47)%155, x=i%2 ? 480-edge : edge, y=edge*.73+179+(i%5)*11;
        return <path key={i} fill={deep} transform={'translate('+x+' '+y+') scale('+(i%4*.27+.34)+')'} d="M0-72 -10-38 -5-40 -16-18 -9-20 -21 5h42L9-20 16-18 5-40 10-38Z"/>;
      })}
    </>}
    {kind===1 && <>
      <circle cx="148" cy="79" r="38" fill={cream}/>
      <path fill={cream} d="M269 72h173l-34-7-41-1-15-6-19 6zM6 103h184l-111-7z"/>
      <path fill={ink} d="M265 147q70-37 130-29t91-45v153H230"/>
      <path fill={deep} d="M331 121l10-60h19l7 60zm4-64 15-13 15 13v5h-30z"/>
      <path fill={cream} d="M337 120l8-56h11l4 56z"/><path stroke={coral} strokeWidth="7" d="M341 81h18m-21 16h22"/>
      <path fill={coral} d="M0 145h480v155H0"/>
      <path fill={mid} d="M0 170q80-10 154 10t180-8 146-17v145H0"/>
      <path fill={ink} d="M0 198q82 41 199 6t281 7v89H0"/>
      <path fill={deep} d="M0 218Q72 291 264 239T480 249V300H0"/>
      <path fill={cream} d="M134 193h-38l38-62zm5-45v45h21zM0 175q66-14 169 5-102-12-169-5m150 73q121-47 251-44-106 5-251 44"/>
      <path fill={deep} d="M91 195h75l-15 10h-44z"/>
    </>}
    {kind===2 && <>
      <rect x="0" y="0" width="480" height="300" fill={sky}/>
      <path d="M270 300V129a116 116 0 0 1 232 0v171" fill={mid}/>
      <circle cx="379" cy="99" r="54" fill={cream}/>
      <path fill={deep} d="M0 243l144-59 336 52v64H0"/>
      <ellipse cx="177" cy="231" rx="79" ry="21" fill={ink}/>
      <path d="M165 109h35q-17 24 12 47c51 40 13 94-29 94s-79-50-29-94q30-23 11-47" fill={coral}/>
      <g stroke={ink} strokeWidth="4" fill={ink}><path d="M184 117Q135 70 130 27M186 116q9-54 68-96" fill="none"/>
      <path d="M152 83Q89 16 55 53q15 28 97 30M201 73q20-66 53-63-4 44-53 63M184 100q20-43 86-34-3 23-86 34"/></g>
      <circle cx="292" cy="217" r="32" fill={mid}/><circle cx="351" cy="231" r="23" fill={coral}/>
      <path d="M241 231h145q-16 52-73 52t-72-52" fill={cream}/>
    </>}
    {kind===3 && <>
      <circle cx="272" cy="110" r="80" fill={cream}/>
      {[0,1,2].map(j=><g key={j} fill={[coral,ink,deep][j]}>
        {Array.from({length:17},(_,i)=>{
          const h=(i*31+j*23+id*9)%99+104-40*j,x=i*31-15+j*6;
          return <g key={i} transform={'translate('+x+' '+(300-h)+')'}><rect width="37" height={h}/>
            <rect x="9" width="12" y="-6" height="9"/>
            {i%3===1 && <path stroke={cream} strokeDasharray="2 7" strokeWidth="4" d="M4 12h21M4 20h21M4 28h21"/>}</g>;
        })}
      </g>)}
      <path stroke={deep} strokeWidth="6" d="M86 66v231m-52-206h107m-82-12h60"/>
      <path d="M-6 54Q108 166 492 93M-6 75Q151 167 503 122" fill="none" strokeWidth="2.2" stroke={deep}/>
    </>}
    {kind!==2 && <path d="M204 56q7-1 10 5 6-11 13-10m-43 25q4-1 8 4 4-8 9-7m-26-34q5 0 8 5 4-9 11-9" fill="none" stroke={deep} strokeWidth="2.6"/>}
    </g>
    <rect width="480" height="300" fill={"url(#"+uid+"hatch)"} opacity=".44"/>
  </svg>;
}
