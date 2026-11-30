(function(){
  const $ = id => document.getElementById(id);
  const parse = s => { const seen=new Set(); s.split(/[,;\s]+/).map(x=>x.trim()).filter(Boolean).forEach(x=>seen.add(x)); return [...seen]; };
  const sortFn = (a,b) => { const na=Number(a), nb=Number(b); return (!isNaN(na)&&!isNaN(nb)) ? na-nb : a.localeCompare(b,'pt-BR'); };
  const fmt = arr => arr.length ? '{ ' + [...arr].sort(sortFn).join(', ') + ' }' : '∅';

  const OPS = [
    {id:'uniao',   n:'A ∪ B',   t:'União',                 f:(A,B)=>[...new Set([...A,...B])]},
    {id:'inter',   n:'A ∩ B',   t:'Interseção',            f:(A,B)=>A.filter(x=>B.includes(x))},
    {id:'amb',     n:'A − B',   t:'Diferença A − B',       f:(A,B)=>A.filter(x=>!B.includes(x))},
    {id:'bma',     n:'B − A',   t:'Diferença B − A',       f:(A,B)=>B.filter(x=>!A.includes(x))},
    {id:'sim',     n:'A Δ B',   t:'Diferença simétrica',   f:(A,B)=>[...A.filter(x=>!B.includes(x)),...B.filter(x=>!A.includes(x))]},
    {id:'ca',      n:'Aᶜ',      t:'Complemento de A em U', f:(A,B,U)=>U.filter(x=>!A.includes(x))},
    {id:'cb',      n:'Bᶜ',      t:'Complemento de B em U', f:(A,B,U)=>U.filter(x=>!B.includes(x))},
    {id:'cart',    n:'A × B',   t:'Produto cartesiano',    f:(A,B)=>{const r=[];A.forEach(a=>B.forEach(b=>r.push('('+a+', '+b+')')));return r;}, raw:true},
    {id:'pa',      n:'P(A)',    t:'Conjunto das partes de A', f:(A)=>{ if(A.length>6) return null; const r=[]; for(let m=0;m<(1<<A.length);m++){ r.push('{'+A.filter((_,i)=>m>>i&1).join(', ')+'}'); } return r.map(x=>x==='{}'?'∅':x); }, raw:true}
  ];
  let current = 'uniao';

  const ops = $('ops');
  OPS.forEach(o => {
    const b = document.createElement('button');
    b.type='button'; b.textContent=o.n; b.title=o.t; b.dataset.id=o.id; b.setAttribute('aria-pressed', o.id===current);
    b.addEventListener('click', () => { current=o.id; render(); });
    ops.appendChild(b);
  });

  function venn(id, hasU){
    const NS='http://www.w3.org/2000/svg';
    const cA='<circle cx="160" cy="130" r="80"', cB='<circle cx="240" cy="130" r="80"';
    const hi='fill="var(--hi)" fill-opacity=".75"', bg='class="venn-bg"';
    let body='';
    const inter = (fill)=>`<clipPath id="cpA"><circle cx="160" cy="130" r="80"/></clipPath><circle cx="240" cy="130" r="80" clip-path="url(#cpA)" ${fill}/>`;
    switch(id){
      case 'uniao': body=`${cA} ${hi}/>${cB} ${hi}/>`; break;
      case 'inter': body=inter(hi); break;
      case 'amb': body=`${cA} ${hi}/>${cB} ${bg}/>`; break;
      case 'bma': body=`${cB} ${hi}/>${cA} ${bg}/>`; break;
      case 'sim': body=`${cA} ${hi}/>${cB} ${hi}/>${inter(bg)}`; break;
      case 'ca': body=`<rect x="6" y="6" width="388" height="248" rx="10" ${hi}/>${cA} ${bg}/>`; break;
      case 'cb': body=`<rect x="6" y="6" width="388" height="248" rx="10" ${hi}/>${cB} ${bg}/>`; break;
      case 'cart': case 'pa': body=''; break;
    }
    return `<rect class="venn-frame" x="6" y="6" width="388" height="248" rx="10"/>${body}
      <circle class="circ" cx="160" cy="130" r="80" stroke="var(--a)"/><circle class="circ" cx="240" cy="130" r="80" stroke="var(--b)"/>
      <text class="lab" x="108" y="136" fill="var(--a)">A</text><text class="lab" x="280" y="136" fill="var(--b)">B</text>
      <text x="16" y="30" font-family="system-ui,sans-serif" font-size="15" font-weight="700" fill="var(--mute)">U</text>`;
  }

  function render(){
    const A=parse($('inA').value), B=parse($('inB').value);
    const uRaw=parse($('inU').value);
    const U = uRaw.length ? [...new Set([...uRaw,...A,...B])] : [...new Set([...A,...B])];
    const extra = uRaw.length ? U.filter(x=>!uRaw.includes(x)) : [];
    $('uHint').textContent = extra.length ? 'Elementos de A e B fora de U foram incluídos em U: ' + extra.join(', ') : '';

    ops.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed', b.dataset.id===current));
    const op = OPS.find(o=>o.id===current);
    let r = op.f(A,B,U);
    $('resName').textContent = op.t + '  ·  ' + op.n;
    if(r===null){
      $('resSet').innerHTML = '<span class="err">A tem mais de 6 elementos: o conjunto das partes teria mais de 64 itens.</span>';
      $('resN').textContent='';
    } else {
      const shown = op.raw ? (r.length ? '{ ' + r.slice(0,200).join(', ') + (r.length>200?', …':'') + ' }' : '∅') : fmt(r);
      $('resSet').textContent = shown;
      $('resN').textContent = 'Cardinalidade: ' + r.length;
    }
    $('venn').innerHTML = venn(current);

    const subAB = A.every(x=>B.includes(x)), subBA = B.every(x=>A.includes(x));
    const disj = !A.some(x=>B.includes(x));
    const props=[[subAB,'A ⊆ B'],[subBA,'B ⊆ A'],[subAB&&subBA,'A = B'],[disj,'A e B disjuntos']];
    $('props').innerHTML = props.map(([ok,t])=>`<span class="${ok?'':'no'}">${t}: ${ok?'sim':'não'}</span>`).join('') + `<span>|A| = ${A.length}</span><span>|B| = ${B.length}</span>`;

    $('tbody').innerHTML = OPS.map(o=>{
      const v=o.f(A,B,U);
      const s = v===null ? '—' : (o.raw ? (v.length ? '{ '+v.slice(0,40).join(', ')+(v.length>40?', …':'')+' }' : '∅') : fmt(v));
      return `<tr><td>${o.n}<br><span class="hint">${o.t}</span></td><td class="s">${s}</td><td>${v===null?'—':v.length}</td></tr>`;
    }).join('');
  }

  ['inA','inB','inU'].forEach(id=>$(id).addEventListener('input', render));
  render();
})();
