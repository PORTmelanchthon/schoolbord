import {SUBJECTS} from '../subjects';
export function SubjectBackground({id}:{id:string}) {
 const subject=SUBJECTS.find(s=>s.id===id);if(!subject)return null;
 if('image' in subject)return <img src={subject.image} alt="" width={1920} height={1088} loading="lazy" className="h-full w-full object-cover"/>;
 return <svg viewBox="0 0 1600 900" className="h-full w-full sb-subject-background" role="img" aria-label={`Achtergrond ${subject.naam}`}>
 <rect width="1600" height="900" fill="var(--sb-paper)"/>
 <path d="M60 140H1540M60 775H1540" stroke="var(--border)" strokeWidth="2"/>
 <text x="70" y="78" fontSize="44" fontWeight="700" fill="var(--primary)">{subject.titel}</text><text x="70" y="113" fontSize="20" fill="var(--muted-foreground)">{subject.sub}</text>
 {subject.regels.map((line,i)=><g key={line}><text x="70" y={200+i*52} fontSize="21" fill="var(--primary)">{line}</text><path d={`M70 ${212+i*52}H375`} stroke="var(--border)"/></g>)}
 {subject.symbolen.map((line,i)=><text key={line} x="1530" y={230+i*95} textAnchor="end" fontSize="30" fill={i%2?'var(--accent)':'var(--primary)'}>{line}</text>)}
 {subject.groep==='Exact'?<g transform="translate(1380 610)" fill="none" stroke="var(--primary)" strokeWidth="3"><ellipse rx="90" ry="35"/><ellipse rx="90" ry="35" transform="rotate(60)"/><ellipse rx="90" ry="35" transform="rotate(120)"/><circle r="10" fill="var(--accent)"/></g>:<g transform="translate(1250 610)" fill="none" stroke="var(--primary)" strokeWidth="3"><path d="M0 0Q70 -20 140 0V90Q70 70 0 90ZM140 0Q210 -20 280 0V90Q210 70 140 90Z"/><path d="M140 0V90"/><path d="M20 20H115M20 40H115M165 20H260M165 40H260" stroke="var(--border)"/></g>}
 <text x="70" y="840" fontSize="22" fill="var(--muted-foreground)">{subject.sub}</text>
 </svg>
}
