const art=[
<g key="0">
<g transform="rotate(12 73 62)">
<path d="M70 75v21m-23 4q23-8 46 0v7H47Z" fill="#fa8746"/><path d="M42 47v7a29 29 0 0 0 58 0v-7" fill="none" strokeWidth="5"/>
<rect x="52" y="11" width="38" height="61" rx="19" fill="#ff8550"/><path d="M62 24q3-6 10-6" fill="none" stroke="#ffc894" strokeWidth="4"/>
<path d="M53 35h10m-10 9h10m-10 9h10m26-18H79m10 9H79m10 9H79" fill="none" strokeWidth="3"/>
</g><path d="M37 23 26 13m8 24-15-2m85-8 10-10m-6 22 13-2" stroke="#ed6726" strokeWidth="4"/><Star x={115} y={72} />
</g>,
<g key="1"><g transform="rotate(-8 66 48)">
<path d="M38 18h49q17 0 17 16v21q0 14-16 15H61L38 85l2-16Q20 68 20 52V35q0-17 18-17Z" fill="#69d7b4"/><path d="M30 36q0-9 12-9h24" fill="none" stroke="#b1f9dc" strokeWidth="4"/>
<path d="M39 44h1m17 0h1m17 0h1" strokeWidth="7"/></g>
<g transform="rotate(8 91 78)"><path d="M73 51h33q15 0 15 14v13q0 12-11 14l4 13-20-12H73q-15 0-15-13V64q0-13 15-13Z" fill="#fffef9"/>
<path d="M78 73q11 14 23 0" fill="none"/></g><Star x={116} y={28}/></g>,
<g key="2"><g transform="rotate(-11 68 65)">
<path d="M23 46 62 17q8-6 16 0l39 29v52H23Z" fill="#669ffc"/>
<rect x="36" y="22" width="67" height="64" rx="5" fill="#fffefa"/>
<path d="M50 36h37M50 47h24" fill="none" stroke="#6197e9" strokeWidth="4"/>
<path d="M23 46 70 75l47-29v45q0 8-8 8H31q-8 0-8-8Z" fill="#8bc3ff"/>
<path d="m25 95 38-27q7-5 14 0l38 27q-2 4-7 4H31q-4 0-6-4Z" fill="#a7d6ff"/></g>
<path d="m110 19 5-10m4 18 10-4" stroke="#649af4" strokeWidth="4"/><Star x={19} y={37}/></g>,
<g key="3"><g transform="rotate(-11 71 58)">
<rect x="38" y="10" width="58" height="96" rx="11" fill="#b394f3"/><rect x="44" y="17" width="46" height="82" rx="7" fill="#fdfaff" strokeWidth="2.6"/>
<path d="M60 23h14m-11 69h9" strokeWidth="3.7"/>
<path d="M56 44q5-5 7 0l3 7q1 2-4 5 2 7 10 10 3-6 6-4l7 5q3 3-3 8c-10 5-34-21-26-31Z" fill="#af8bee" strokeWidth="2.6"/>
</g><path d="M100 26q9 2 10 12m-6-22q15 4 17 20" fill="none" stroke="#936bd9" strokeWidth="4"/><Star x={25} y={70}/></g>,
<g key="4"><ellipse cx="69" cy="94" rx="52" ry="12" fill="#fff9f3"/>
<path d="M99 49q30-7 23 13-3 13-29 14m5-17q18-7 13 2-4 5-16 6" fill="#ffadad"/>
<path d="M26 43q3 50 39 50t39-50" fill="#ff9b9f"/><ellipse cx="65" cy="43" rx="39" ry="12" fill="#ffece7"/><ellipse cx="65" cy="46" rx="30" ry="7" strokeWidth="2.4" fill="#ae642f"/>
<path d="M42 61q1 8 7 13M52 24q-7-6 0-13M66 24q-7-8 0-17" stroke="#fff7e8" strokeWidth="4" fill="none"/>
<path d="M52 22q-7-6 0-13M66 22q-7-8 0-17" fill="none" stroke="#c77371" strokeWidth="3"/>
<path d="M95 15C86 3 74 20 98 30c18-18 1-26-3-15Z" fill="#ff636c" strokeWidth="2.8"/></g>,
<g key="5"><g transform="rotate(10 71 63)"><path d="M56 40V15q0-4 5-4h21q5 0 5 4v25" fill="none"/><rect x="53" y="7" width="37" height="10" rx="5" fill="#f99835"/><rect x="38" y="95" width="12" height="14" rx="6" fill="#524338"/><rect x="92" y="95" width="12" height="14" rx="6" fill="#524338"/>
<rect x="29" y="33" width="84" height="67" rx="14" fill="#ffc34c"/>
<path d="M40 48q0-7 7-7h30" stroke="#fff1b2" strokeWidth="5" fill="none"/>
<path d="M49 34v66m44-66v66" fill="none" strokeWidth="8" stroke="#da843a"/><path d="M45 34v66m8-66v66m36-66v66m8-66v66" fill="none" strokeWidth="2.5"/>
<rect x="61" y="49" width="32" height="21" rx="4" transform="rotate(-25 75 55)" fill="#e2f4ff" strokeWidth="2.6"/><path d="m69 63 14-7" stroke="#5e9eea" strokeWidth="4"/><circle cx="49" cy="79" r="11" strokeWidth="2.6" fill="#f9906d"/><path d="M45 79q4 5 8 0" fill="none" strokeWidth="2"/></g><Star x={26} y={22}/><path d="m112 28 4-10m4 19 10-3" stroke="#e8992a" strokeWidth="4"/></g>
]
function Star({x,y}:{x:number,y:number}){return <path transform={'translate('+x+' '+y+')'} d="M0-10Q2-2 9 0 2 2 0 10-2 2-9 0-2-2 0-10Z" strokeWidth="2.5" fill="#ffcc50"/>}
export function Drawing({i}:{i:number}){return <svg aria-hidden="true" viewBox="0 0 140 120" stroke="#332824" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" className="drawing"><ellipse fill="currentColor" opacity=".18" stroke="none" cx="71" cy="104" rx="46" ry="6"/>{art[i]}</svg>}
