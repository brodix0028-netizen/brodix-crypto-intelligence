(() => {
  const API = (window.BRODIX_CONFIG?.API_BASE || "").replace(/\/$/, "");
  const $ = (id) => document.getElementById(id);
  const fmt = (n, digits=2) => Number.isFinite(Number(n)) ? new Intl.NumberFormat("en-US",{style:"currency",currency:"USD",maximumFractionDigits:digits}).format(Number(n)) : "—";
  const compact = (n) => Number.isFinite(Number(n)) ? "$"+new Intl.NumberFormat("en-US",{notation:"compact",maximumFractionDigits:2}).format(Number(n)) : "—";
  const pct = (n) => Number.isFinite(Number(n)) ? `${Number(n)>=0?"+":""}${Number(n).toFixed(2)}%` : "—";
  const safeRead = (key, fallback) => { try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; } };
  let markets = [], globalData = null;
  let watchlist = safeRead("brodix-watchlist", ["bitcoin","ethereum"]);
  let holdings = safeRead("brodix-holdings", []);
  const save = () => { localStorage.setItem("brodix-watchlist",JSON.stringify(watchlist)); localStorage.setItem("brodix-holdings",JSON.stringify(holdings)); };

  function setConnection(text, ok=false){ $("connection-label").textContent=text; document.querySelector(".status-dot").style.background=ok?"var(--green)":"var(--red)"; }
  async function api(path){
    if(!API || API.includes("YOUR-WORKER")) throw new Error("Add your Cloudflare Worker URL in config.js first.");
    const res = await fetch(`${API}${path}`);
    if(!res.ok){ let detail=""; try{detail=(await res.json()).error||"";}catch{} throw new Error(detail || `API request failed (${res.status})`); }
    return res.json();
  }
  async function load(){
    setConnection("Updating market data…");
    $("market-body").innerHTML='<tr><td colspan="5" class="empty">Loading market data…</td></tr>';
    try {
      const [coins, global] = await Promise.all([api("/api/markets"),api("/api/global")]);
      markets=coins; globalData=global.data; render();
      setConnection("Market data connected",true);
      $("market-count").textContent=markets.length;
      $("global-cap").textContent=compact(globalData.total_market_cap?.usd);
      $("global-volume").textContent=compact(globalData.total_volume?.usd);
      $("btc-dominance").textContent=Number.isFinite(globalData.market_cap_percentage?.btc)?globalData.market_cap_percentage.btc.toFixed(1)+"%":"—";
      const change=globalData.market_cap_change_percentage_24h_usd;
      $("global-cap-change").textContent=`24h ${pct(change)}`;
      $("global-cap-change").className=change>=0?"positive":"negative";
      $("year").textContent=new Date().getFullYear();
    } catch(err) {
      setConnection("Market data unavailable");
      $("market-body").innerHTML=`<tr><td colspan="5" class="empty">${escapeHtml(err.message)}<br><br>Check your Worker URL, API secret and Worker deployment.</td></tr>`;
    }
  }
  function escapeHtml(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
  function render(){
    const q=$("search-input").value.trim().toLowerCase();
    const shown=markets.filter(c=>c.name.toLowerCase().includes(q)||c.symbol.toLowerCase().includes(q));
    $("market-body").innerHTML=shown.map(c=>{
      const change=c.price_change_percentage_24h;
      const watched=watchlist.includes(c.id);
      return `<tr><td><div class="asset"><img src="${escapeHtml(c.image)}" alt="" loading="lazy"><span><span class="asset-name">${escapeHtml(c.name)}</span><span class="asset-symbol">${escapeHtml(c.symbol)}</span></span></div></td><td>${fmt(c.current_price, c.current_price<1?6:2)}</td><td class="${change>=0?'positive':'negative'}">${pct(change)}</td><td>${compact(c.market_cap)}</td><td><button class="watch-button ${watched?'active':''}" data-watch="${escapeHtml(c.id)}" aria-label="${watched?'Remove from':'Add to'} watchlist">${watched?'★':'☆'}</button></td></tr>`;
    }).join("") || '<tr><td colspan="5" class="empty">No matching assets found.</td></tr>';
    $("holding-coin").innerHTML=markets.map(c=>`<option value="${escapeHtml(c.id)}">${escapeHtml(c.name)} (${escapeHtml(c.symbol.toUpperCase())})</option>`).join("");
    renderWatchlist(); renderHoldings();
  }
  function renderWatchlist(){
    const items=watchlist.map(id=>markets.find(c=>c.id===id)).filter(Boolean);
    $("watchlist").innerHTML=items.length?items.map(c=>`<div class="watch-row"><span><strong>${escapeHtml(c.name)}</strong><br><span class="muted">${c.symbol.toUpperCase()}</span></span><span class="${c.price_change_percentage_24h>=0?'positive':'negative'}">${pct(c.price_change_percentage_24h)}</span></div>`).join(""):'<p class="muted">Add assets from the market table.</p>';
  }
  function renderHoldings(){
    const total=holdings.reduce((sum,h)=>{const c=markets.find(x=>x.id===h.id);return sum+(c?c.current_price*h.amount:0)},0);
    $("portfolio-total").textContent=fmt(total);
    $("holdings-list").innerHTML=holdings.length?holdings.map((h,i)=>{const c=markets.find(x=>x.id===h.id);return `<div class="holding-row"><span><strong>${escapeHtml(c?.name||h.id)}</strong><br><span class="muted">${h.amount} units · ${fmt(c?c.current_price*h.amount:0)}</span></span><button data-remove="${i}" aria-label="Remove holding">Remove</button></div>`}).join(""):'<p class="muted">No holdings added yet.</p>';
  }
  $("market-body").addEventListener("click",e=>{const b=e.target.closest("[data-watch]");if(!b)return;const id=b.dataset.watch;watchlist=watchlist.includes(id)?watchlist.filter(x=>x!==id):[...watchlist,id];save();render();});
  $("holdings-list").addEventListener("click",e=>{const b=e.target.closest("[data-remove]");if(!b)return;holdings.splice(Number(b.dataset.remove),1);save();renderHoldings();});
  $("holding-form").addEventListener("submit",e=>{e.preventDefault();const id=$("holding-coin").value,amount=Number($("holding-amount").value);if(!id||!Number.isFinite(amount)||amount<=0)return;const found=holdings.find(h=>h.id===id);if(found)found.amount+=amount;else holdings.push({id,amount});$("holding-amount").value="";save();renderHoldings();});
  $("search-input").addEventListener("input",render);
  $("refresh-btn").addEventListener("click",load);
  function assistantAnswer(question){
    const q=question.toLowerCase();
    if(!markets.length)return "Market data has not loaded yet. Check the API connection and try again.";
    if(q.includes("term")||q.includes("dominance")||q.includes("capitalization")||q.includes("explain")){
      return "Market capitalization is the estimated total value of a cryptocurrency's circulating supply (price multiplied by circulating supply). BTC dominance is Bitcoin's share of the total crypto market capitalization. A 24-hour change compares the current value with the value 24 hours earlier. These metrics describe the market; they do not predict what happens next.";
    }
    const movers=[...markets].filter(c=>Number.isFinite(c.price_change_percentage_24h)).sort((a,b)=>b.price_change_percentage_24h-a.price_change_percentage_24h);
    if(q.includes("up")||q.includes("down")||q.includes("gain")||q.includes("los")){
      const up=movers.slice(0,3).map(c=>`${c.name} ${pct(c.price_change_percentage_24h)}`).join(", ");
      const down=movers.slice(-3).reverse().map(c=>`${c.name} ${pct(c.price_change_percentage_24h)}`).join(", ");
      return `Largest positive 24h changes in this displayed list: ${up||"not available"}.\\nLargest negative 24h changes: ${down||"not available"}. These are past changes, not forecasts.`;
    }
    const btc=markets.find(c=>c.id==="bitcoin"),eth=markets.find(c=>c.id==="ethereum");
    const cap=globalData?.total_market_cap?.usd;
    return `Market snapshot: ${markets.length} assets are loaded. ${btc?`Bitcoin is ${fmt(btc.current_price)} (${pct(btc.price_change_percentage_24h)} over 24h). `:""}${eth?`Ethereum is ${fmt(eth.current_price)} (${pct(eth.price_change_percentage_24h)} over 24h). `:""}${cap?`Reported global market capitalization is ${compact(cap)}. `:""}This is descriptive market information only. I cannot predict prices or recommend buying or selling.`;
  }
  function ask(question){$("assistant-answer").textContent=assistantAnswer(question);}
  $("assistant-form").addEventListener("submit",e=>{e.preventDefault();const q=$("assistant-input").value.trim();if(q){ask(q);$("assistant-input").value="";}});
  document.querySelectorAll("[data-question]").forEach(b=>b.addEventListener("click",()=>ask(b.dataset.question)));
  $("year").textContent=new Date().getFullYear();
  load();
  setInterval(load,60000);
})();