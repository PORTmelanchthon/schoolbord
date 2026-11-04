import languages from '@/assets/talen-atlas.jpg';
import science from '@/assets/science-atlas.jpg';
export const SUBJECTS = [
 {id:'vak-talen',naam:'Talen · illustraties',groep:'Talen',image:languages},
 {id:'vak-duits',naam:'Duits',groep:'Talen',titel:'Deutsch',sub:'Sprache · Kultur · Literatur',regels:['der · die · das','ich · du · er / sie / es','wir · ihr · sie / Sie','ä · ö · ü · ß'],symbolen:['Guten Morgen','Willkommen','Auf Wiedersehen']},
 {id:'vak-nederlands',naam:'Nederlands',groep:'Talen',titel:'Nederlands',sub:'Taal · tekst · literatuur',regels:['onderwerp · persoonsvorm','zelfstandig naamwoord','bijvoeglijk naamwoord','inleiding · kern · slot'],symbolen:['lezen','schrijven','spreken']},
 {id:'vak-grieks',naam:'Grieks',groep:'Talen',titel:'Ἑλληνικά',sub:'Taal · mythologie · cultuur',regels:['Α α · Β β · Γ γ · Δ δ','Ε ε · Ζ ζ · Η η · Θ θ','Ι ι · Κ κ · Λ λ · Μ μ','Ν ν · Ξ ξ · Ο ο · Π π','Ρ ρ · Σ σ ς · Τ τ · Υ υ','Φ φ · Χ χ · Ψ ψ · Ω ω'],symbolen:['λόγος','κόσμος','φιλοσοφία']},
 {id:'vak-latijn',naam:'Latijn',groep:'Talen',titel:'Lingua Latina',sub:'Taal · geschiedenis · cultuur',regels:['nominativus · onderwerp','genitivus · bezit','dativus · meewerkend voorwerp','accusativus · lijdend voorwerp','ablativus · omstandigheid'],symbolen:['carpe diem','ars longa','salve']},
 {id:'vak-frans',naam:'Frans',groep:'Talen',titel:'Français',sub:'Langue · culture · littérature',regels:['le · la · les','je · tu · il / elle / on','nous · vous · ils / elles','é · è · ê · ë · ç'],symbolen:['Bonjour','Bienvenue','À bientôt']},
 {id:'vak-science',naam:'Exact · illustraties',groep:'Exact',image:science},
 {id:'vak-natuurkunde',naam:'Natuurkunde',groep:'Exact',titel:'Natuurkunde',sub:'Kracht · energie · elektriciteit',regels:['F = m · a','U = I · R','P = U · I','v = s / t','ρ = m / V'],symbolen:['N · newton','J · joule','W · watt']},
 {id:'vak-scheikunde',naam:'Scheikunde',groep:'Exact',titel:'Scheikunde',sub:'Stoffen · reacties · moleculen',regels:['H₂O · water','CO₂ · koolstofdioxide','O₂ · zuurstof','NaCl · natriumchloride','2 H₂ + O₂ → 2 H₂O'],symbolen:['atoom','molecuul','reactie']},
] as const;
