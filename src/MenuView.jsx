import { useState, useMemo, useEffect } from "react";

// ── CONSTANTS ─────────────────────────────────────────────────────────────────
const CATS = [["protein","Proteins"],["veg","Veggies"],["sauce","Sauces & aromatics"],["base","Rice & noodles"]];
const CUIS = ["Korean","Japanese","Vietnamese","Chinese"];
const CUI_EMOJI = { Korean:"🍲", Japanese:"🍣", Vietnamese:"🍜", Chinese:"🥡" };
const METHODS = ["Baked","Grilled","Stir-fried","Pan-fried","Boiled","Raw/Poached","Frozen"];
const MEALS = ["Breakfast","Lunch","Dinner"];
const DAYS = ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];
const key = n => String(n).trim().toLowerCase();
const dk = d => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;

// name,kcal,protein[,x = out of stock]. Calories are rough per-serving estimates: edit them in Pantry.
const mk = s => s.split("|").map(x => { const [n,k,p,o] = x.split(","); return { n, k:+k, p:+p, in:o!=="x" }; });
const seedPantry = () => ({
  protein: mk("Chicken breast,165,31|Chicken thigh (skinless),210,26|Pork loin,190,26|Beef (thin sliced),200,26|Salmon,280,30,x|Shrimp,120,24|Tofu (firm),120,13|Eggs (2),140,12|Pork ribs,330,30|Fish cake (odeng),210,15|Mentaiko,45,8|Bacon,90,6"),
  veg: mk("Bok choy,15,2|Napa cabbage,15,1|Kimchi,20,1|Scallion,10,0|Cucumber,15,1|Carrot,25,1|Shiitake,35,2|Bean sprouts,15,2|Daikon,20,1,x|Broccoli,55,4|Onion,45,1|Zucchini,30,2|Tomato,25,1|Shallot,10,0|Water spinach,40,3|Cilantro,3,0|Pickled ginger,10,0"),
  sauce: mk("Gochujang (1 tbsp),30,1|Soy sauce (1 tbsp),10,1|Miso (1 tbsp),25,2|Mirin (1 tbsp),35,0|Fish sauce (1 tbsp),10,1|Oyster sauce (1 tbsp),20,0|Sesame oil (1 tsp),40,0|Rice vinegar,5,0|Garlic,5,0|Ginger,5,0|Lime,10,0|Chili crisp (1 tsp),40,0|Hoisin (1 tbsp),35,1|Honey (1 tbsp),64,0|Sugar (1 tbsp),48,0|Cooking oil (1 tbsp),120,0|Black pepper,2,0|Dried anchovies,15,3|Dried kelp (kombu),5,0|Butter (1 tbsp),100,0|Nori,5,1"),
  base: mk("Jasmine rice (1 cup),205,4|Short-grain rice (1 cup),205,4|Rice noodles,190,2|Ramen noodles,190,6|Udon,200,6,x|Vermicelli,190,2|Shirataki noodles,10,0|Cauliflower rice,25,2|Thin spaghetti (75g dry),270,10"),
  v: 2,
});

const CSS = `
.mg-tabs{display:flex;gap:6px;background:var(--bg);border-radius:12px;padding:4px;margin-bottom:18px;border:1px solid var(--border)}
.mg-tabs button{flex:1;padding:9px;border-radius:9px;font-size:13px;font-weight:600;color:var(--muted);background:transparent}
.mg-tabs button.on{background:white;color:var(--green);box-shadow:var(--shadow)}
.mg-box{background:white;border:1px solid var(--border);border-radius:16px;padding:16px;margin-bottom:14px}
.mg-box h3{font-size:16px;color:var(--green);margin-bottom:2px}
.mg-hint{font-size:12px;color:var(--muted);margin-bottom:8px}
.mg-chips{display:flex;flex-wrap:wrap;gap:7px;margin:10px 0}
.mg-chip{display:inline-flex;align-items:center;border:1.5px solid var(--green);background:var(--green);color:white;border-radius:100px;font-size:12px;font-weight:500;overflow:hidden}
.mg-chip.off{background:transparent;color:var(--muted);border:1.5px dashed var(--muted)}
.mg-chip.off .mg-main{text-decoration:line-through}
.mg-chip button{background:none;color:inherit;font-size:12px}
.mg-main{padding:6px 6px 6px 12px;display:flex;gap:6px;align-items:baseline;font-weight:500}
.mg-main small{font-size:10px;opacity:.7}
.mg-chip .mg-ico{padding:6px 7px;opacity:.65}
.mg-chip .mg-ico:hover{opacity:1}
.mg-pick{display:inline-flex;gap:6px;align-items:baseline;padding:6px 12px;border-radius:100px;border:1.5px solid var(--border);background:white;font-size:12px;font-weight:500;color:var(--text)}
.mg-pick small{font-size:10px;color:var(--muted)}
.mg-pick.sel{background:var(--green);border-color:var(--green);color:white}
.mg-pick.sel small{color:rgba(255,255,255,.75)}
.mg-pick.out::after{content:"out";font-size:9px;opacity:.6}
.mg-cu{padding:7px 14px;border-radius:100px;border:1.5px solid var(--border);background:white;font-size:12px;font-weight:600;color:var(--muted)}
.mg-cu.sel{background:var(--terra-light);border-color:var(--terra);color:var(--terra)}
.mg-row{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
.mg-row .form-input{padding:8px 10px;font-size:13px}
.mg-num{width:76px}
.mg-day{display:flex;justify-content:space-between;align-items:baseline;margin:14px 0 6px;font-weight:700;color:var(--green)}
.mg-day span{font-size:11px;font-weight:500;color:var(--muted)}
.mg-slot{display:flex;gap:10px;align-items:center;padding:10px;border:1px solid var(--border);border-radius:12px;margin-bottom:6px;background:white}
.mg-slot .em{font-size:24px;width:40px;height:40px;background:var(--green-light);border-radius:10px;display:flex;align-items:center;justify-content:center;flex-shrink:0}
.mg-slot .nm{font-size:13px;font-weight:700}
.mg-slot .mt{font-size:11px;color:var(--muted)}
.mg-slot .ac{margin-left:auto;display:flex;gap:5px}
.mg-slot .ac button{padding:6px 10px;border-radius:8px;font-size:11px;font-weight:600;border:1.5px solid var(--border);background:white;color:var(--muted)}
.mg-slot .ac button:disabled{opacity:.4}
.mg-sel{display:flex;gap:8px;align-items:center;margin-bottom:6px;font-size:13px}
.mg-sel span{flex:2}
.mg-tot{display:flex;gap:10px;flex-wrap:wrap}
.mg-tot .form-group{flex:1;min-width:80px}
.mg-chk{display:flex;align-items:center;gap:6px;font-size:13px;cursor:pointer}
.mg-chk input{accent-color:var(--green);width:16px;height:16px}
.mg-warn{font-size:12px;color:var(--terra);margin-top:8px}
`;

// ── PANTRY ────────────────────────────────────────────────────────────────────
function PantryTab({ pantry, setPantry, toast }) {
  const [edit, setEdit] = useState(null);
  const [add, setAdd] = useState({});
  const [reset, setReset] = useState(false);
  const upd = (c, n, fn) => setPantry(p => ({ ...p, [c]: p[c].map(x => x.n === n ? fn(x) : x) }));
  function addItem(c) {
    const a = add[c] || {};
    const n = (a.n || "").trim();
    if (!n) return;
    if (pantry[c].some(x => key(x.n) === key(n))) { toast("Already in your pantry"); return; }
    setPantry(p => ({ ...p, [c]: [...p[c], { n, k:+a.k || 0, p:+a.p || 0, in:true }] }));
    setAdd(s => ({ ...s, [c]: {} }));
  }
  return (
    <div>
      <p className="mg-hint">Tap an item to mark it in or out of stock. ✎ edits its calories and protein per serving, which add up when you build a recipe.</p>
      {CATS.map(([c, t]) => (
        <div className="mg-box" key={c}>
          <h3>{t}</h3>
          <div className="mg-chips">
            {pantry[c].map(x => (
              <span key={x.n} className={`mg-chip ${x.in ? "" : "off"}`}>
                <button className="mg-main" onClick={() => upd(c, x.n, i => ({ ...i, in: !i.in }))}>{x.n}<small>{x.k} kcal</small></button>
                <button className="mg-ico" aria-label={`Edit ${x.n}`} onClick={() => setEdit({ c, n:x.n, k:x.k, p:x.p })}>✎</button>
                <button className="mg-ico" aria-label={`Remove ${x.n}`} onClick={() => setPantry(p => ({ ...p, [c]: p[c].filter(i => i.n !== x.n) }))}>✕</button>
              </span>
            ))}
          </div>
          {edit && edit.c === c && (
            <div className="mg-row" style={{ marginBottom: 10 }}>
              <b style={{ fontSize: 13 }}>{edit.n}</b>
              <input className="form-input mg-num" type="number" value={edit.k} onChange={e => setEdit({ ...edit, k:e.target.value })} aria-label="Calories"/>
              <span style={{ fontSize: 12 }}>kcal</span>
              <input className="form-input mg-num" type="number" value={edit.p} onChange={e => setEdit({ ...edit, p:e.target.value })} aria-label="Protein"/>
              <span style={{ fontSize: 12 }}>g protein</span>
              <button className="btn-primary" onClick={() => { upd(c, edit.n, i => ({ ...i, k:+edit.k || 0, p:+edit.p || 0 })); setEdit(null); }}>Save</button>
              <button className="btn-secondary" onClick={() => setEdit(null)}>Cancel</button>
            </div>
          )}
          <div className="mg-row">
            <input className="form-input" style={{ flex:1, minWidth:120 }} placeholder={`Add to ${t.toLowerCase()}`} value={(add[c] || {}).n || ""}
              onChange={e => setAdd(s => ({ ...s, [c]: { ...s[c], n:e.target.value } }))} onKeyDown={e => e.key === "Enter" && addItem(c)}/>
            <input className="form-input mg-num" type="number" placeholder="kcal" value={(add[c] || {}).k || ""} onChange={e => setAdd(s => ({ ...s, [c]: { ...s[c], k:e.target.value } }))}/>
            <input className="form-input mg-num" type="number" placeholder="protein g" value={(add[c] || {}).p || ""} onChange={e => setAdd(s => ({ ...s, [c]: { ...s[c], p:e.target.value } }))}/>
            <button className="btn-primary" onClick={() => addItem(c)}>Add</button>
          </div>
        </div>
      ))}
      <button className="btn-secondary" onClick={() => { if (reset) { setPantry(seedPantry()); setReset(false); } else setReset(true); }}>
        {reset ? "Tap again to reset pantry" : "Reset to starter pantry"}
      </button>
    </div>
  );
}

// ── BUILD A RECIPE ────────────────────────────────────────────────────────────
const blank = () => ({ name:"", cuisine:"Korean", method:"Stir-fried", prep:"", steps:"", sel:{ protein:[], veg:[], sauce:[], base:[] }, qty:{}, cal:null, pro:null, carbs:"", fat:"" });

function BuildTab({ pantry, stock, onSaveRecipe, toast }) {
  const [d, setD] = useState(blank);
  const chosen = CATS.flatMap(([c]) => d.sel[c].map(n => ({ c, n, it: pantry[c].find(x => x.n === n) })));
  const totK = chosen.reduce((s, x) => s + (x.it?.k || 0), 0);
  const totP = chosen.reduce((s, x) => s + (x.it?.p || 0), 0);
  const toggle = (c, n) => setD(s => ({ ...s, sel: { ...s.sel, [c]: s.sel[c].includes(n) ? s.sel[c].filter(x => x !== n) : [...s.sel[c], n] } }));
  function save() {
    if (!d.name.trim()) { toast("Give the recipe a name"); return; }
    if (!chosen.length) { toast("Tap at least one ingredient"); return; }
    const em = CUI_EMOJI[d.cuisine];
    onSaveRecipe({
      id: Date.now(), emoji: em, image: { type:"emoji", emoji:em, photoUrl:null }, name: d.name.trim(),
      calories: +(d.cal ?? totK) || 0, protein: +(d.pro ?? totP) || 0, carbs: +d.carbs || 0, fat: +d.fat || 0,
      cookMethod: d.method, origin: d.cuisine, type: "Savory", prepTime: +d.prep || 0,
      ingredientCount: chosen.length, ingredients: chosen.map(x => ({ n:x.n, q:d.qty[x.n] || "" })),
      steps: d.steps.split("\n").filter(Boolean), tags: [d.cuisine],
    });
    toast("✅ Recipe saved");
    setD(blank());
  }
  return (
    <div>
      <div className="mg-box">
        <h3>Recipe name</h3>
        <input className="form-input" style={{ width:"100%" }} placeholder="e.g. Gochujang chicken bowl" value={d.name} onChange={e => setD({ ...d, name:e.target.value })}/>
        <div className="mg-chips">{CUIS.map(c => <button key={c} className={`mg-cu ${d.cuisine === c ? "sel" : ""}`} onClick={() => setD({ ...d, cuisine:c })}>{CUI_EMOJI[c]} {c}</button>)}</div>
      </div>
      {CATS.map(([c, t]) => (
        <div className="mg-box" key={c}>
          <h3>{t}</h3>
          <div className="mg-chips">
            {pantry[c].map(x => (
              <button key={x.n} className={`mg-pick ${d.sel[c].includes(x.n) ? "sel" : ""} ${x.in ? "" : "out"}`} onClick={() => toggle(c, x.n)}>{x.n}<small>{x.k}</small></button>
            ))}
            {!pantry[c].length && <span className="mg-hint">Nothing here yet. Add some in Pantry.</span>}
          </div>
        </div>
      ))}
      {chosen.length > 0 && (
        <div className="mg-box">
          <h3>Quantities (optional)</h3>
          <p className="mg-hint">These show up on your shopping list.</p>
          {chosen.map(x => (
            <div className="mg-sel" key={x.n}>
              <span>{x.n}</span>
              <input className="form-input" style={{ flex:1, padding:"7px 10px", fontSize:13 }} placeholder="e.g. 200g" value={d.qty[x.n] || ""} onChange={e => setD({ ...d, qty:{ ...d.qty, [x.n]:e.target.value } })}/>
            </div>
          ))}
        </div>
      )}
      <div className="mg-box">
        <h3>Nutrition</h3>
        <p className="mg-hint">Calories and protein start as the total of your ingredients. Overwrite them if you know better.</p>
        <div className="mg-tot">
          <div className="form-group"><label className="form-label">Calories</label><input className="form-input" type="number" value={d.cal ?? totK} onChange={e => setD({ ...d, cal:e.target.value })}/></div>
          <div className="form-group"><label className="form-label">Protein g</label><input className="form-input" type="number" value={d.pro ?? totP} onChange={e => setD({ ...d, pro:e.target.value })}/></div>
          <div className="form-group"><label className="form-label">Carbs g</label><input className="form-input" type="number" value={d.carbs} onChange={e => setD({ ...d, carbs:e.target.value })}/></div>
          <div className="form-group"><label className="form-label">Fat g</label><input className="form-input" type="number" value={d.fat} onChange={e => setD({ ...d, fat:e.target.value })}/></div>
        </div>
        <div className="mg-tot" style={{ marginTop:10 }}>
          <div className="form-group"><label className="form-label">Method</label><select className="form-input form-select" value={d.method} onChange={e => setD({ ...d, method:e.target.value })}>{METHODS.map(m => <option key={m}>{m}</option>)}</select></div>
          <div className="form-group"><label className="form-label">Prep (min)</label><input className="form-input" type="number" value={d.prep} onChange={e => setD({ ...d, prep:e.target.value })}/></div>
        </div>
        <div className="form-group" style={{ marginTop:10 }}><label className="form-label">Steps (one per line)</label><textarea className="form-input form-textarea" value={d.steps} onChange={e => setD({ ...d, steps:e.target.value })}/></div>
        <button className="btn-submit" style={{ width:"100%" }} onClick={save}>Save recipe 🥢</button>
        <p className="mg-hint" style={{ marginTop:8 }}>Saved recipes appear in Discover and My Recipes, where you can add a photo or edit the details.</p>
      </div>
    </div>
  );
}

// ── GENERATE ──────────────────────────────────────────────────────────────────
function PlanTab({ recipes, stock, setWeeklyPlan, toast, goPlanner }) {
  const [o, setO] = useState({ days:5, meals:["Dinner"], cuisines:[...CUIS], other:false, stock:true, maxCal:600 });
  const [slots, setSlots] = useState([]);
  const missing = r => (r.ingredients || []).filter(i => i.n && !stock.has(key(i.n)));
  const pool = useMemo(() => recipes.filter(r =>
    (o.cuisines.includes(r.origin) || (o.other && !CUIS.includes(r.origin))) &&
    (r.calories || 0) <= o.maxCal && (r.ingredients || []).length && (!o.stock || !missing(r).length)
  ), [recipes, stock, o]);
  const flip = (k, v) => setO(s => ({ ...s, [k]: s[k].includes(v) ? s[k].filter(x => x !== v) : [...s[k], v] }));

  function pick(avoid, prev) {
    let p = pool.filter(r => !avoid.includes(r.id));
    if (!p.length) p = pool;
    if (!p.length) return null;
    const q = p.filter(r => !prev || r.origin !== prev.origin);
    const f = q.length ? q : p;
    return f[Math.random() * f.length | 0];
  }
  function generate() {
    const meals = MEALS.filter(m => o.meals.includes(m));
    if (!meals.length) { toast("Pick at least one meal"); return; }
    const out = [];
    for (let i = 0; i < o.days * meals.length; i++) {
      const old = slots[i], meal = meals[i % meals.length];
      if (old && old.locked && old.meal === meal) { out.push(old); continue; }
      const avoid = [...out.map(s => s.recipe.id), ...slots.slice(i + 1).filter(s => s.locked).map(s => s.recipe.id)];
      const r = pick(avoid, out.length ? out[out.length - 1].recipe : null);
      if (!r) { setSlots([]); toast("No recipes match these settings"); return; }
      out.push({ recipe:r, meal, day:Math.floor(i / meals.length), locked:false });
    }
    setSlots(out);
  }
  function swap(i) {
    const r = pick(slots.map(s => s.recipe.id), i ? slots[i - 1].recipe : null);
    if (r) setSlots(s => s.map((x, j) => j === i ? { ...x, recipe:r } : x));
  }
  function send() {
    const base = new Date(); base.setHours(0, 0, 0, 0);
    setWeeklyPlan(p => {
      const q = { ...p };
      slots.forEach(s => { const d = new Date(base); d.setDate(base.getDate() + s.day); q[dk(d)] = { ...(q[dk(d)] || {}), [s.meal]: s.recipe }; });
      return q;
    });
    toast("✅ Added to your planner");
    goPlanner();
  }
  const byDay = {};
  slots.forEach((s, i) => { (byDay[s.day] = byDay[s.day] || []).push({ ...s, i }); });
  return (
    <div>
      <div className="mg-box">
        <div className="mg-row" style={{ marginBottom:10 }}>
          <label className="mg-chk">Days
            <select className="form-input form-select" style={{ padding:"6px 10px" }} value={o.days} onChange={e => setO({ ...o, days:+e.target.value })}>{[1,2,3,4,5,6,7].map(n => <option key={n}>{n}</option>)}</select>
          </label>
          <label className="mg-chk">Max kcal per meal
            <input className="form-input mg-num" type="number" value={o.maxCal} onChange={e => setO({ ...o, maxCal:+e.target.value || 0 })}/>
          </label>
        </div>
        <div className="form-label">Meals</div>
        <div className="mg-chips">{MEALS.map(m => <button key={m} className={`mg-cu ${o.meals.includes(m) ? "sel" : ""}`} onClick={() => flip("meals", m)}>{m}</button>)}</div>
        <div className="form-label">Cuisines</div>
        <div className="mg-chips">
          {CUIS.map(c => <button key={c} className={`mg-cu ${o.cuisines.includes(c) ? "sel" : ""}`} onClick={() => flip("cuisines", c)}>{CUI_EMOJI[c]} {c}</button>)}
          <button className={`mg-cu ${o.other ? "sel" : ""}`} onClick={() => setO({ ...o, other:!o.other })}>Everything else</button>
        </div>
        <label className="mg-chk"><input type="checkbox" checked={o.stock} onChange={e => setO({ ...o, stock:e.target.checked })}/> Only recipes I can make from what’s in stock</label>
        <p className="mg-hint" style={{ marginTop:8 }}>{pool.length} recipe{pool.length === 1 ? "" : "s"} match</p>
        <button className="btn-submit" style={{ width:"100%", marginTop:4 }} onClick={generate}>🎲 Generate menu</button>
        {!pool.length && <p className="mg-warn">Nothing matches. Raise the calorie limit, add cuisines, turn off the stock filter, or build more recipes.</p>}
      </div>
      {slots.length > 0 && (
        <div>
          {Object.entries(byDay).map(([day, items]) => {
            const dt = new Date(); dt.setDate(dt.getDate() + +day);
            const kcal = items.reduce((s, x) => s + (x.recipe.calories || 0), 0);
            return (
              <div key={day}>
                <div className="mg-day">{DAYS[dt.getDay()]} {dt.getDate()}<span>{kcal} kcal</span></div>
                {items.map(s => (
                  <div className="mg-slot" key={s.i}>
                    <div className="em">{s.recipe.image?.emoji || s.recipe.emoji || "🍽️"}</div>
                    <div>
                      <div className="nm">{s.recipe.name}</div>
                      <div className="mt">{s.meal} · {s.recipe.origin} · {s.recipe.calories} kcal · {s.recipe.protein}g protein{missing(s.recipe).length ? ` · need ${missing(s.recipe).length} item${missing(s.recipe).length > 1 ? "s" : ""}` : ""}</div>
                    </div>
                    <div className="ac">
                      <button onClick={() => setSlots(a => a.map((x, j) => j === s.i ? { ...x, locked:!x.locked } : x))}>{s.locked ? "Locked" : "Lock"}</button>
                      <button disabled={s.locked} onClick={() => swap(s.i)}>Swap</button>
                    </div>
                  </div>
                ))}
              </div>
            );
          })}
          <button className="btn-submit" style={{ width:"100%" }} onClick={send}>📅 Add to my planner</button>
          <p className="mg-hint" style={{ marginTop:8 }}>This fills the matching meal slots starting today. Your Shop tab then builds the grocery list from them.</p>
        </div>
      )}
    </div>
  );
}

// ── MAIN ──────────────────────────────────────────────────────────────────────
export default function MenuView({ recipes, onSaveRecipe, weeklyPlan, setWeeklyPlan, toast, goPlanner }) {
  const [tab, setTab] = useState("plan");
  const [pantry, setPantry] = useState(() => {
    try {
      const s = JSON.parse(localStorage.getItem("pantry") || "null");
      if (!s || !s.protein) return seedPantry();
      if ((s.v || 1) < 2) { // one-time: add any new starter items without touching your edits
        const seed = seedPantry();
        CATS.forEach(([c]) => seed[c].forEach(x => { if (!s[c].some(i => key(i.n) === key(x.n))) s[c].push(x); }));
        s.v = 2;
      }
      return s;
    } catch { return seedPantry(); }
  });
  useEffect(() => { try { localStorage.setItem("pantry", JSON.stringify(pantry)); } catch {} }, [pantry]);
  const stock = useMemo(() => new Set(CATS.flatMap(([c]) => pantry[c].filter(x => x.in).map(x => key(x.n)))), [pantry]);
  return (
    <div>
      <style>{CSS}</style>
      <div className="page-header"><h1>Menu 🍱</h1><p>Korean, Japanese, Vietnamese and Chinese meals from what you have</p></div>
      <div className="mg-tabs">
        {[["plan","Generate"],["build","Build recipe"],["pantry","Pantry"]].map(([k, t]) => <button key={k} className={tab === k ? "on" : ""} onClick={() => setTab(k)}>{t}</button>)}
      </div>
      {tab === "plan" && <PlanTab recipes={recipes} stock={stock} setWeeklyPlan={setWeeklyPlan} toast={toast} goPlanner={goPlanner}/>}
      {tab === "build" && <BuildTab pantry={pantry} stock={stock} onSaveRecipe={onSaveRecipe} toast={toast}/>}
      {tab === "pantry" && <PantryTab pantry={pantry} setPantry={setPantry} toast={toast}/>}
    </div>
  );
}
