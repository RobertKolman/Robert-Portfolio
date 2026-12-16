import React, {useEffect, useRef, useState} from 'react';
import {createRoot} from 'react-dom/client';
import {initialLanguage, saveLanguage} from './language.js';
import {spinFrame} from './spin.js';
import './style.css';

const LINKEDIN = 'https://www.linkedin.com/in/robert-kolman-448a0338/';
const EMAIL = 'KolmanRobert@seznam.cz';
const ICONS = {
  code: <><path d="m8 7-5 5 5 5m8-10 5 5-5 5m-3-13-2 16"/></>,
  layers: <><path d="m12 3 10 5-10 5L2 8l10-5Zm-10 9 10 5 10-5M2 16l10 5 10-5"/></>,
  spark: <><path d="m12 3 2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5L12 3Z"/></>,
  mail: <><rect x="3" y="5" width="18" height="14" rx="3"/><path d="m4 7 8 6 8-6"/></>,
  check: <path d="m5 12 4 4L19 6"/>,
  copy: <><rect x="8" y="8" width="12" height="12" rx="3"/><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3"/></>,
  menu: <path d="M4 8h16M4 16h16"/>,
  close: <path d="m6 6 12 12M6 18 18 6"/>,
  linkedin: <><path d="M5 10v10M5 5v.1M10 20V10m0 4c0-6 9-6 9 0v6"/></>,
};
function Icon({name, ...props}) {return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" width="22" height="22" aria-hidden="true" {...props}>{ICONS[name] || ICONS.spark}</svg>}
function App() {
  const [language, setLanguage] = useState(initialLanguage);
  const [siteTheme, setSiteTheme] = useState({mode:'dark',accent:'#c7ff75'});
  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = siteTheme.mode;
    root.style.setProperty('--accent', siteTheme.accent);
    const ink = {'#c7ff75':'#42651c','#b9a2ff':'#6740a8','#ffad82':'#95451e'};
    root.style.setProperty('--accent-ink', siteTheme.mode==='light' ? ink[siteTheme.accent] : siteTheme.accent);
    document.querySelector('meta[name="theme-color"]').content = siteTheme.mode==='light' ? '#f4f5ef' : '#10110e';
  }, [siteTheme]);
  const [menu, setMenu] = useState(false);
  const [active, setActive] = useState('home');
  const [progress, setProgress] = useState(0);
  const [toast, setToast] = useState('');
  const toastTimer = useRef();
  const t = (cs, en) => language === 'cs' ? cs : en;
  function chooseLanguage(value) {setLanguage(value); saveLanguage(value);}
  function notify(message) {clearTimeout(toastTimer.current); setToast(message); toastTimer.current = setTimeout(()=>setToast(''), 3500);}
  useEffect(() => {
    document.documentElement.lang = language;
    document.title = t('Robert Kolman — Kód, který má charakter', 'Robert Kolman — Code with character');
    document.querySelector('meta[name="description"]').content = t('Robert Kolman — front-end vývojář a technický lead. Vývoj webových aplikací od roku 2003. Pojďme probrat váš projekt.', 'Robert Kolman — front-end developer and technical lead. Building web experiences since 2003. Let’s talk about your project.');
  }, [language]);
  useEffect(() => {
    const scroll = () => setProgress(window.scrollY / Math.max(1, document.documentElement.scrollHeight - window.innerHeight));
    window.addEventListener('scroll', scroll, {passive:true}); scroll();
    const observer = new IntersectionObserver(entries => {for (const entry of entries) if(entry.isIntersecting) setActive(entry.target.id);}, {rootMargin:'-10% 0px -65% 0px'});
    document.querySelectorAll('main > section[id]').forEach(section=>observer.observe(section));
    return () => {window.removeEventListener('scroll', scroll); observer.disconnect(); clearTimeout(toastTimer.current);};
  }, []);
  useEffect(()=>{const onKey = event=>{if(event.key==='Escape')setMenu(false);};window.addEventListener('keydown',onKey);return()=>window.removeEventListener('keydown',onKey);},[]);
  const navigate = () => setMenu(false);
  async function copyEmail() {try {await navigator.clipboard.writeText(EMAIL); notify(t('E-mail zkopírován.', 'Email copied.'));} catch {notify(t('E-mail: '+EMAIL, 'Email: '+EMAIL));}}
  return <>
    <a className="skip-link" href="#main">{t('Přeskočit na obsah', 'Skip to content')}</a>
    <div className="scroll-progress" style={{transform:`scaleX(${progress})`}} aria-hidden="true"/>
    <header className="site-header">
      <a className="wordmark" href="#home" onClick={navigate} aria-label="Robert Kolman">Kolman<span>_</span>Robert</a>
      <nav className={`desktop-nav ${menu?'is-open':''}`} id="main-navigation" aria-label={t('Hlavní navigace','Main navigation')}>
        {[["expertise",t('Co dělám','Expertise')],["playground",'Playground'],["about",t('O mně','About')],["experience",t('Zkušenosti','Experience')]].map(([id,label])=><a key={id} href={'#'+id} className={active===id?'active':''} onClick={navigate}>{label}</a>)}
      </nav>
      <div className="header-tools">
        <div className="language-switch" role="group" aria-label={t('Jazyk','Language')}>
          {[['cs','🇨🇿','Čeština'],['en','🇬🇧','English']].map(([value,flag,label])=><button type="button" key={value} lang={value} aria-label={label} title={label} aria-pressed={language===value} onClick={()=>chooseLanguage(value)}>{flag}</button>)}
        </div>
        <a className="button button-small header-cta" href="#contact" onClick={navigate}>{t('Probrat projekt','Let’s talk')}</a>
        <button className="menu-toggle" aria-label={t(menu?'Zavřít menu':'Otevřít menu',menu?'Close menu':'Open menu')} aria-expanded={menu} aria-controls="main-navigation" onClick={()=>setMenu(!menu)}><Icon name={menu?'close':'menu'}/></button>
      </div>
    </header>
    <main id="main">
      <section id="home" className="hero">
        <div className="hero-grid">
          <div className="hero-copy">
            <p className="section-kicker">ROBERT KOLMAN <span>/</span> DEVELOPER & TECH LEAD</p>
            <h1 className="hero-title">{t('Kód, který','Code with')}<br/><span>{t('má charakter.','character.')}</span></h1>
            <p className="hero-description">{t('Proměňuji složité zadání v rozhraní, které dává smysl. S citem pro detail. A zkušenostmi od roku 2003.','Turning complex ideas into interfaces that make sense. With an eye for detail. And experience going back to 2003.')}</p>
            <div className="hero-actions"><a className="button button-primary" href="#contact">{t('Pojďme něco vytvořit','Let’s build something')} <Icon name="spark"/></a><a className="button button-secondary" href="#playground">{t('Vyzkoušet naživo','Explore the playground')}</a></div>
            <div className="identity-row"><span className="identity-monogram">KR</span><div><strong>Front-end developer & lead</strong><span>{t('Moravskoslezský kraj, Česko','Moravia-Silesia, Czechia')}</span></div><a href={LINKEDIN} target="_blank" rel="noopener noreferrer" aria-label={t('Profil na LinkedIn (nová karta)','LinkedIn profile (new tab)')}><Icon name="linkedin"/></a></div>
          </div>
          <OrbitalScene t={t}/>
        </div>
        <div className="hero-meta"><span>{t('DOBRÝ KÓD JE TEPRVE ZAČÁTEK.','GOOD CODE IS JUST THE BEGINNING.')}</span><a href="#expertise">{t('Víc pod povrchem','More beneath the surface')} <span aria-hidden="true">＋</span></a><span>SCROLL TO DISCOVER</span></div>
      </section>
      <div className="tech-strip" aria-label={t('Technologie z mé praxe','Technologies from my experience')}><span>JavaScript</span><span className="strip-star" aria-hidden="true">✳</span><span>Angular</span><span className="strip-star" aria-hidden="true">✳</span><span>React</span><span className="strip-star" aria-hidden="true">✳</span><span>TypeScript</span><span className="strip-star" aria-hidden="true">✳</span><span>HTML & CSS</span><span className="strip-star" aria-hidden="true">✳</span><span>C# & Java</span></div>
      <section id="expertise" className="section expertise">
        <p className="section-kicker">{t('OD NÁPADU K ROZHRANÍ','FROM IDEA TO INTERFACE')}</p>
        <div className="section-heading"><h2 className="section-title">{t('Technologie je nástroj.','Technology is a tool.')}<br/><span>{t('Zážitek je cíl.','Experience is the goal.')}</span></h2><p className="section-intro">{t('Front-end, technické vedení a nadhled nad celkem. Tři perspektivy, které se potkávají v každém projektu.','Front-end development, technical leadership, and a view of the bigger picture. Three perspectives that meet in every project.')}</p></div>
        <div className="capability-grid">
          {[
            ['code',t('Rozhraní, která fungují','Interfaces that work'),t('Webové aplikace s promyšlenou strukturou a pozorností k tomu, jak je lidé skutečně používají.','Web applications with considered structure and attention to how people actually use them.'),['JavaScript','HTML','CSS']],
            ['layers',t('Zkušenosti pro váš tým','Experience for your team'),t('Zkušenosti z vedení front-end vývoje, práce na podnikových aplikacích i dlouhodobého rozvoje produktu.','Experience leading front-end development, building enterprise applications, and evolving products over time.'),['Front-end lead',t('Spolupráce','Collaboration')]],
            ['spark',t('Přesah za front-end','Beyond the front end'),t('Od rozhraní přes programování na serveru po analytické nástroje. Kontext, který pomáhá dělat lepší rozhodnutí.','From interfaces and server-side development to analytics tools. Context that helps inform better decisions.'),['C#','Java','Tableau']],
          ].map(([icon,title,description,tags])=><article className="capability-card" key={icon}><div className="capability-icon"><Icon name={icon}/></div><h3>{title}</h3><p>{description}</p><div className="chip-list">{tags.map(tag=><span key={tag}>{tag}</span>)}</div></article>)}
        </div>
      </section>
      <section id="playground" className="section workbench">
        <p className="section-kicker">PLAYGROUND <span>/</span> {t('SAHNĚTE SI NA TO','GIVE IT A TRY')}</p>
        <Playground t={t} onApply={(theme)=>{setSiteTheme(theme);notify(t('Vzhled byl aplikován na celý web.','Appearance applied to the whole website.'));}}/>
      </section>
      <section id="about" className="section about-section">
        <p className="section-kicker">{t('ČLOVĚK ZA KÓDEM','THE PERSON BEHIND THE CODE')}</p>
        <div className="about-grid"><div className="about-lead"><h2 className="section-title">{t('Ahoj, jsem Robert.','Hi, I’m Robert.')}<br/><span>{t('Pořád mě to baví.','Still curious.')}</span></h2><div className="about-signature" aria-hidden="true">Robert<span>.</span></div></div><div className="about-details"><p className="large-copy">{t('Moje cesta začala v roce 2003. Od prvních webů a správy sítí až po vedení front-end vývoje.','My journey started in 2003. From early websites and network administration to leading front-end development.')}</p><p>{t('V Engage3 působím ve vedoucích front-end rolích od roku 2015. Zkušenosti jsem předtím sbíral v Ezilly, NAM system a NetDirect. Na vývoji mě zajímá spojení technického přemýšlení a rozhraní, se kterým se dobře pracuje.','I have held front-end leadership roles at Engage3 since 2015, following experience at Ezilly, NAM system, and NetDirect. I’m interested in the meeting point between technical thinking and interfaces that feel good to use.')}</p><div className="fact-grid"><div className="fact"><span>{t('Vzdělání','Education')}</span><strong>Ing. · {t('Informatika','Informatics')}</strong><small>VŠB–TU Ostrava, 2007–2012</small></div><div className="fact"><span>{t('Jazyky','Languages')}</span><strong>{t('Čeština & angličtina','Czech & English')}</strong><small>{t('Rodilá čeština · pracovní angličtina','Native Czech · professional English')}</small></div></div><a className="inline-link" href={LINKEDIN} target="_blank" rel="noopener noreferrer"><Icon name="linkedin"/>{t('Celý příběh na LinkedIn','The full story on LinkedIn')}</a></div></div>
      </section>
      <section id="experience" className="section experience-section">
        <div className="section-heading"><div><p className="section-kicker">{t('PROFESNÍ CESTA','PROFESSIONAL JOURNEY')}</p><h2 className="section-title">{t('Zkušenosti,','Experience,')}<br/><span>{t('na kterých stavím.','built over time.')}</span></h2></div><p className="section-intro">{t('Od roku 2003. Různé týmy, různé technologie. Každá etapa přidala novou perspektivu.','Since 2003. Different teams, different technologies. Every chapter brought a new perspective.')}</p></div>
        <div className="career-list">
          {[
            ['2015 — '+t('dosud','present'),'Engage3','Lead Senior Front End Developer',t('Lead Front End Developer od dubna 2015. Lead Senior Front End Developer od června 2019.','Lead Front End Developer since April 2015. Lead Senior Front End Developer since June 2019.'),'Front-end · Technical leadership'],
            ['2015 — 2018','Ezilly BV','Front-End Web Developer',t('Vývoj webových rozhraní v AngularJS a Knockoutu. Leden 2015 až červenec 2018, Ostrava.','Web interface development with AngularJS and Knockout. January 2015 to July 2018, Ostrava.'),'AngularJS · Knockout'],
            ['2014','NAM system, a.s.','Web Developer',t('Vývoj nového webového portálu OniSystem.','Development of the new OniSystem web portal.'),'JSP · HTML · jQuery'],
            ['2008 — 2013','NetDirect s.r.o.',t('Programátor & supervisor','Developer & supervisor'),t('Vývoj v C#, HTML a jQuery. Prosinec 2008 až prosinec 2013.','Development with C#, HTML, and jQuery. December 2008 to December 2013.'),'C# · HTML · jQuery'],
            ['2003 — 2008',t('Městská policie Ostrava','Ostrava Municipal Police'),'Web Developer',t('Programátor a správce sítě. Září 2003 až listopad 2008.','Developer and network administrator. September 2003 to November 2008.'),t('Vývoj webů · Správa sítí','Web development · Network administration')],
          ].map(([date,company,role,description,tags],i)=><details className="career-item" key={company} open={i===0?true:undefined}><summary className="career-summary"><span className="career-date">{date}</span><strong>{company}</strong><span className="career-role">{role}</span><span className="career-plus" aria-hidden="true">+</span></summary><div className="career-detail"><p>{description}</p><span>{tags}</span></div></details>)}
        </div>
      </section>
      <section id="contact" className="section contact-section">
        <div className="contact-grid"><div className="contact-copy"><p className="section-kicker">{t('VÁŠ DALŠÍ PROJEKT','YOUR NEXT PROJECT')}</p><h2 className="section-title">{t('Dobrý nápad','A good idea')}<br/>{t('si zaslouží','deserves')}<br/><span>{t('dobrý kód.','good code.')}</span></h2><p>{t('Máte v hlavě projekt, potřebujete posílit tým nebo chcete probrat technické řešení? Napište mi pár řádků.','Have a project in mind, need an extra pair of hands, or want to discuss a technical challenge? Tell me a little about it.')}</p><div className="contact-email"><a href={'mailto:'+EMAIL}>{EMAIL}</a><button type="button" onClick={copyEmail} aria-label={t('Zkopírovat e-mail','Copy email')}><Icon name="copy"/></button></div><a className="contact-social inline-link" href={LINKEDIN} target="_blank" rel="noopener noreferrer"><Icon name="linkedin"/>LinkedIn</a></div><ContactForm t={t}/></div>
      </section>
    </main>
    <footer className="site-footer"><div className="footer-top"><a href="#home" className="footer-wordmark" aria-label={t('Zpět nahoru','Back to top')}>kolman<span>robert.</span></a><a className="back-top" href="#home">{t('Zpět na začátek','Back to top')} <span aria-hidden="true">＋</span></a></div><div className="footer-bottom"><span>© {new Date().getFullYear()} Robert Kolman</span><span>{t('S citem pro detail. Vytvořeno v Reactu.','Considered details. Built with React.')}</span><span>{t('Česko / Pro celý web','Czechia / For the web')}</span></div></footer>
    <div className={`toast ${toast?'visible':''}`} role="status">{toast}</div>
  </>;
}

function SpinCelebration() {
  return <div className="spin-celebration" aria-hidden="true">
    <div className="win-burst">
      {Array.from({length: 48}, (_, i) => <i key={i} style={{
        rotate: (i * 7.5 + 3.75) + 'deg',
        '--radius': (43 + (i * 7) % 10) + 'cqi',
        animationDelay: ((i * 137) % 560) + 'ms'
      }}/>)}
    </div>
    <svg className="win-trophy" viewBox="0 0 96 52" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M33 5h30v8c0 12-6 19-15 19S33 25 33 13Z" fill="currentColor" fillOpacity=".14"/>
      <path d="M33 9h-8q0 14 11 15M63 9h8q0 14-11 15M48 32v8m-9 5h18l-3-5H42Z"/>
      <path d="m48 10 2 5 5 2-5 2-2 5-2-5-5-2 5-2Z" fill="currentColor" stroke="none"/>
      {[1,-1].map(side => <g key={side} transform={side === 1 ? undefined : 'translate(96 0) scale(-1 1)'} strokeWidth="1.6">
        <path d="M33 45Q10 38 11 15M12 25 5 18m10 15-10-5m18 12-12-2m4-6 3-10m4 17 2-9m7 14-1-8"/>
      </g>)}
    </svg>
    <div className="win-points">100<span>/</span>100</div>
  </div>;
}

function OrbitalScene({t}) {
  const scene = useRef(null);
  const opacityReadout = useRef(null);
  const angleReadout = useRef(null);
  const animation = useRef(null);
  const lastFrame = useRef(spinFrame(0));
  const [playing, setPlaying] = useState(false);
  const [result, setResult] = useState(null);
  const [best, setBest] = useState(0);

  useEffect(() => () => cancelAnimationFrame(animation.current), []);

  function draw(turns) {
    const frame = spinFrame(turns);
    lastFrame.current = frame;
    scene.current.style.setProperty('--angle', frame.angle + 'deg');
    scene.current.style.setProperty('--word-opacity', frame.opacity);
    angleReadout.current.textContent = frame.angleError + '°';
    opacityReadout.current.textContent = frame.opacityPercent + '%';
  }

  function toggleGame() {
    if (animation.current !== null) {
      cancelAnimationFrame(animation.current);
      animation.current = null;
      // Score exactly the frame the visitor saw, even on a slower device.
      const stopped = lastFrame.current;
      setPlaying(false);
      setResult(stopped);
      setBest(previous => Math.max(previous, stopped.score));
      return;
    }
    resetTilt();
    setResult(null);
    setPlaying(true);
    draw(0);
    const duration = matchMedia('(prefers-reduced-motion: reduce)').matches ? 5000 : 2800;
    // Align the target with a display frame at common refresh rates.
    let start;
    function animate(now) {
      start ??= now;
      draw((now - start) / duration);
      animation.current = requestAnimationFrame(animate);
    }
    animation.current = requestAnimationFrame(animate);
  }

  function move(event) {
    if (playing || result || event.pointerType === 'touch' || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const rect = event.currentTarget.getBoundingClientRect();
    event.currentTarget.style.setProperty('--tilt-x', ((event.clientY - rect.top) / rect.height - .5) * -10 + 'deg');
    event.currentTarget.style.setProperty('--tilt-y', ((event.clientX - rect.left) / rect.width - .5) * 10 + 'deg');
  }
  function resetTilt() {
    scene.current?.style.setProperty('--tilt-x', '0deg');
    scene.current?.style.setProperty('--tilt-y', '0deg');
  }

  const prompt = t('Tref 0° při plné viditelnosti textu.', 'Aim for 0° and full opacity.');
  const perfect = result?.score === 100;
  const verdict = perfect ? t('Dokonalá trefa!', 'Perfect timing!') :
    result?.early ? t('Příliš brzy', 'Too soon') :
    result?.hit ? t('Trefa!', 'Spot on!') :
    result?.score >= 85 ? t('Těsně vedle!', 'So close!') : t('Vedle', 'Missed');
  return <div className="spin-game" data-phase={playing ? 'playing' : result ? 'stopped' : 'idle'} data-hit={result?.hit}>
    <div ref={scene} className="orbital-scene" onPointerMove={move} onPointerLeave={resetTilt} aria-hidden="true">
      <span className="coordinate coordinate-top">49° N / 18° E</span>
      <div className="orbital-assembly">
        <div className="orbit orbit-a"/><div className="orbit orbit-b"/><div className="orbit orbit-c"/>
        <div className="orbital-glow"/>
        <div className="spin-track"><span className="spin-target"/><span className="spin-hand"/></div>
        <div className="orbital-core"><span>Kolman_Robert</span></div>
        {perfect && <SpinCelebration/>}
      </div>
      <span className="orbit-label orbit-label-top">
        <span className="spin-idle">&lt;/&gt; idea.begin()</span>
        <span className="spin-stat">{t('Úhel', 'Angle')} <b ref={angleReadout}>0°</b></span>
      </span>
      <span className="orbit-label orbit-label-bottom">
        <span className="spin-idle"><Icon name="check"/> detail matters</span>
        <span className="spin-stat">{t('Viditelnost', 'Opacity')} <b ref={opacityReadout}>100%</b></span>
      </span>
    </div>
    <div className="spin-controls">
      <button className="orbit-play" type="button" onClick={toggleGame} aria-describedby="spin-hint">
        <span className={playing ? 'spin-stop' : 'spin-symbol'} aria-hidden="true">{!playing && '✳'}</span>
        {playing ? t('Zastavit', 'Stop') : result ? t('Zkusit znovu', 'Try again') : t('Trochu si pohrát', 'Give it a spin')}
      </button>
      <div className="spin-feedback" id="spin-hint" role="status" aria-atomic="true">
        {result ? <>
          <strong>{verdict} · {result.score}/100</strong>
          <span>{t('Rekord', 'Best')} {best}/100{result.early && t(' · Počkej aspoň půl otáčky.', ' · Wait at least half a turn.')}</span>
          <span className="sr-only">{t('Odchylka', 'Angle error')} {result.angleError}°, {t('viditelnost textu', 'text opacity')} {result.opacityPercent}%</span>
        </> : <>
          <strong>{playing ? t('Zastav na 0° a 100 %.', 'Stop at 0° and 100%.') : prompt}</strong>
          <span>{playing ? t('Obojí se sejde každou druhou otáčku.', 'Both align every second turn.') : t('Druhým stiskem zastavíš text.', 'Press again to stop the text.')}</span>
        </>}
      </div>
    </div>
  </div>;
}

function Playground({t,onApply}) {
  const [mode,setMode]=useState('dark');
  const [accent,setAccent]=useState('#c7ff75');
  const [period,setPeriod]=useState('week');
  const [tasks,setTasks]=useState([true,false,false]);
  const bars=period==='week'?[38,62,47,83,56,95,71]:[52,34,73,58,87,68,96];
  return <div className="playground-grid"><div className="playground-copy"><h2 className="section-title">{t('Méně slov.','Less talking.')}<br/><span>{t('Více klikání.','More clicking.')}</span></h2><p>{t('Design není obrázek. Je to to, co se stane, když se ho dotknete. Změňte atmosféru, přepněte data nebo odškrtněte úkol.','Design isn’t a picture. It’s what happens when you interact with it. Change the mood, switch the data, or check off a task.')}</p><div className="demo-controls"><div><span className="control-label">{t('Atmosféra','Appearance')}</span><div className="segmented" role="group" aria-label={t('Barevný režim ukázky','Demo color mode')}>{[['dark',t('Tmavá','Dark')],['light',t('Světlá','Light')]].map(([value,label])=><button key={value} type="button" className={mode===value?'selected':''} aria-pressed={mode===value} onClick={()=>setMode(value)}>{label}</button>)}</div></div><div><span className="control-label">{t('Váš akcent','Your accent')}</span><div className="color-options" role="group" aria-label={t('Barva ukázky','Demo accent color')}>{[['#c7ff75',t('Limetková','Lime')],['#b9a2ff',t('Fialová','Purple')],['#ffad82',t('Broskvová','Peach')]].map(([value,label])=><button type="button" key={value} className={`color-swatch ${accent===value?'selected':''}`} style={{background:value}} aria-label={label} title={label} aria-pressed={accent===value} onClick={()=>setAccent(value)}>{accent===value&&<Icon name="check"/>}</button>)}</div></div></div><button type="button" className="button button-primary apply-theme" onClick={()=>onApply({mode,accent})}><Icon name="spark"/>{t('Aplikovat na tento web','Apply to this website')}</button><p className="demo-caption"><span aria-hidden="true">◈</span> {t('Vlastní interaktivní ukázka. Fiktivní data.','An original interactive demo. Illustrative data.')}<br/>React · CSS · JavaScript</p></div>
    <div className="demo-window" data-mode={mode} style={{'--demo-accent':accent}}><div className="demo-window-chrome"><span className="window-dots" aria-hidden="true"><i/><i/><i/></span><span>studio / overview</span><Icon name="layers" width="16" height="16"/></div><div className="demo-interface"><div className="demo-topbar"><strong><span className="demo-logo">✳</span> orbit<span className="demo-logo-dot">.</span></strong><span>{t('Váš pracovní prostor','Your workspace')}</span><span className="demo-avatar">KR</span></div><div className="demo-content"><div className="demo-greeting"><div><span>{t('VŠECHNO NA SVÉM MÍSTĚ','A LITTLE SPACE TO CREATE')}</span><h3>{t('Dobrý den, Roberte','Hello, Robert')}<span>.</span></h3></div><span className="demo-live">{t('Živá ukázka','Live demo')}</span></div><div className="demo-stats"><div className="demo-stat"><span>{t('Aktivní projekty','Active projects')}</span><strong>04<small>{t('V pohybu','In motion')}</small></strong></div><div className="demo-stat"><span>{t('Hotové úkoly','Tasks completed')}</span><strong>{24+tasks.filter(Boolean).length}<small>+{tasks.filter(Boolean).length} {t('dnes','today')}</small></strong></div></div><div className="demo-chart"><div className="chart-heading"><strong>{t('Tvůrčí flow','Creative flow')}</strong><div className="chart-period" role="group" aria-label={t('Období ukázkového grafu','Demo chart period')}><button type="button" aria-pressed={period==='week'} onClick={()=>setPeriod('week')}>{t('Týden','Week')}</button><button type="button" aria-pressed={period==='month'} onClick={()=>setPeriod('month')}>{t('Měsíc','Month')}</button></div></div><div className="chart-bars" role="img" aria-label={t(`Ukázková aktivita za ${period==='week'?'týden':'měsíc'}: ${bars.join(', ')} procent.`,`Illustrative ${period} activity: ${bars.join(', ')} percent.`)}>{bars.map((height,i)=><div className="bar-column" key={i}><div className="bar-track"><div className="bar" style={{height:height+'%',opacity:.38+i*.09}}><span>{height}%</span></div></div><span>{period==='week'?(t(['Po','Út','St','Čt','Pá','So','Ne'],['M','T','W','T','F','S','S']))[i]:String(i*4+1).padStart(2,'0')}</span></div>)}</div></div><div className="demo-project"><div><strong>{t('Z nápadu do reality','From idea to reality')}</strong><span>{tasks.filter(Boolean).length}/3</span></div><div className="demo-progress"><span style={{width:tasks.filter(Boolean).length/3*100+'%'}}/></div>{[t('Vymyslet něco dobrého','Think of something good'),t('Dát tomu správný tvar','Give it the right shape'),t('Vyladit poslední detail','Polish the final detail')].map((task,i)=><label className={`demo-task ${tasks[i]?'complete':''}`} key={i}><input type="checkbox" checked={tasks[i]} onChange={()=>setTasks(tasks.map((v,index)=>index===i?!v:v))}/><span className="task-check" aria-hidden="true">{tasks[i]&&<Icon name="check" width="14" height="14"/>}</span><span>{task}</span></label>)}</div></div></div></div>
  </div>;
}

function ContactForm({t}) {
  const [service,setService]=useState('web');
  const [status,setStatus]=useState('idle');
  const [error,setError]=useState('');
  const [reference,setReference]=useState('');
  async function submit(event) {
    event.preventDefault(); if(status==='sending')return;
    const data=new FormData(event.currentTarget);
    setStatus('sending');setError('');
    const controller=new AbortController();const timeout=setTimeout(()=>controller.abort(),15000);
    try {
      const response=await fetch('/api/inquiries',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name:data.get('name'),email:data.get('email'),service,budget:data.get('budget'),message:data.get('message'),website:data.get('website'),consent:data.get('consent')==='on'}),signal:controller.signal});
      const result=await response.json();
      if(!response.ok||!result.ok)throw new Error(response.status===429?'rate_limit':'unavailable');
      setReference(result.id||'');setStatus('success');
    } catch (e) {setStatus('error');setError(e.message==='rate_limit'?'rate_limit':'unavailable');} finally {clearTimeout(timeout);}
  }
  if(status==='success') return <div className="contact-form form-success" role="status"><div className="success-icon"><Icon name="check" width="36" height="36"/></div><p className="section-kicker">{t('PRVNÍ KROK JE HOTOVÝ','THE FIRST STEP IS DONE')}</p><h3>{t('Díky za váš nápad.','Thanks for your idea.')}</h3><p>{t('E-mailová služba přijala vaši poptávku k odeslání. Děkuji za zprávu.','The email service accepted your inquiry for sending. Thank you for your message.')}</p>{reference&&<p className="form-note">{t('Reference','Reference')}: {reference.slice(0,8)}</p>}<button type="button" className="button button-secondary" onClick={()=>{setStatus('idle');setService('web');}}>{t('Napsat další zprávu','Write another message')}</button></div>;
  return <form className="contact-form" onSubmit={submit}>
    <h3>{t('Co společně vymyslíme?','What shall we create?')}</h3>
    <fieldset className="service-fieldset"><legend>{t('S čím vám můžu pomoct?','What can I help with?')}</legend><div className="service-options">{[['web',t('Web & rozhraní','Web & interfaces')],['application',t('Aplikace','Applications')],['consulting',t('Konzultace','Consulting')]].map(([value,label])=><label key={value} className={`service-option ${service===value?'selected':''}`}><input type="radio" name="service" value={value} checked={service===value} onChange={()=>setService(value)}/>{label}</label>)}</div></fieldset>
    <div className="field-row"><label className="field"><span>{t('Vaše jméno','Your name')} <span aria-hidden="true">*</span></span><input className="input" name="name" autoComplete="name" placeholder={t('Jan Novák','Alex Smith')} minLength="2" maxLength="100" required/></label><label className="field"><span>E-mail <span aria-hidden="true">*</span></span><input className="input" type="email" name="email" autoComplete="email" placeholder={t('jan@firma.cz','alex@company.com')} maxLength="254" required/></label></div>
    <label className="field"><span>{t('Představa o rozpočtu','Budget in mind')}</span><select className="select" name="budget" defaultValue="discuss"><option value="discuss">{t('Pojďme to společně probrat','Let’s figure it out together')}</option><option value="under-50">{t('Do 50 000 Kč','Up to CZK 50,000')}</option><option value="50-150">{t('50 000 – 150 000 Kč','CZK 50,000–150,000')}</option><option value="150-plus">{t('Nad 150 000 Kč','Over CZK 150,000')}</option></select></label>
    <label className="field"><span>{t('Pár slov o vašem nápadu','A few words about your idea')} <span aria-hidden="true">*</span></span><textarea className="textarea" name="message" rows="4" minLength="10" maxLength="5000" required placeholder={t('Co chcete vytvořit? Pro koho? A co by to mělo umět?','What would you like to build? Who is it for? What should it do?')}/></label>
    <div className="honeypot" aria-hidden="true"><label>Website<input name="website" tabIndex="-1" autoComplete="off"/></label></div>
    <label className="checkbox-label"><input type="checkbox" name="consent" required/><span>{t('Souhlasím s odesláním jména, e-mailu a zprávy Robertu Kolmanovi pro vyřízení poptávky.','I agree to sending my name, email, and message to Robert Kolman to respond to this inquiry.')}</span></label>
    <button type="submit" disabled={status==='sending'} className="button button-primary form-submit">{status==='sending'?t('Odesílám…','Sending…'):t('Odeslat poptávku','Send inquiry')}<Icon name="mail"/></button>
    <p className="form-note">{t('Povinná pole jsou označena *. Zpráva přijde přímo do mé e-mailové schránky.','Required fields are marked *. Your message goes directly to my email inbox.')}</p>
    {status==='error'&&<div className="form-message" role="alert">{error==='rate_limit'?t('Příliš mnoho poptávek. Zkuste to prosím později, nebo napište e-mail.','Too many inquiries. Please try again later or send an email.'):t('Zprávu se nepodařilo odeslat. Váš text zůstal ve formuláři. Zkuste to znovu, nebo napište přímo e-mail.','Your message could not be sent. Your text is still in the form. Please try again or email me directly.')} <a href={'mailto:'+EMAIL}>{EMAIL}</a></div>}
  </form>;
}
createRoot(document.getElementById('root')).render(<App/>);
