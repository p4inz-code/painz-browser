'use strict';
/* The demo websites in the prototype: Daily Planet (news), Open Wiki, Corner Shop, Northstar Bank and a demo onion
   library. They stand in for ordinary websites, so they look like ones people use every day. They are drawn here, with
   no images or requests from the internet. Everything on them is made up, and a note on each page says so. */

// A drawn "photograph": sky, light, layers of land or buildings, and one subject. No two look the same.
function art(kind, c1, c2, label) {
  const sky = `<defs><linearGradient id="g${kind}${c1.slice(1)}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient></defs><rect width="400" height="240" fill="url(#g${kind}${c1.slice(1)})"/>`;
  const scenes = {
    city: `<circle cx="300" cy="70" r="26" fill="#fff" opacity=".85"/><path d="M0 170h40v-60h30v60h20v-90h34v90h24v-50h30v50h30v-110h36v110h28v-70h30v70h22v-40h36v40H400v70H0z" fill="#1f2a3a" opacity=".92"/><path d="M0 200h400v40H0z" fill="#111a26"/><g fill="#ffd36b" opacity=".85"><rect x="100" y="110" width="6" height="8"/><rect x="112" y="124" width="6" height="8"/><rect x="236" y="84" width="6" height="8"/><rect x="248" y="104" width="6" height="8"/><rect x="330" y="132" width="6" height="8"/></g>`,
    hills: `<circle cx="90" cy="80" r="30" fill="#fff" opacity=".8"/><path d="M0 170 Q80 110 170 160 T400 140V240H0z" fill="#2f6f4e"/><path d="M0 200 Q120 150 230 195 T400 180V240H0z" fill="#245a3f"/>`,
    bike: `<rect y="170" width="400" height="70" fill="#2b2f36"/><g fill="none" stroke="#fff" stroke-width="5"><circle cx="140" cy="160" r="42"/><circle cx="280" cy="160" r="42"/><path d="M140 160l42-58h66l32 58M182 102l-20-22h-20M248 102l-8-20h22"/></g><path d="M0 170h400" stroke="#fff" stroke-width="3" stroke-dasharray="24 18" opacity=".6"/>`,
    lock: `<rect y="190" width="400" height="50" fill="#20242b"/><g fill="none" stroke="#e8e8ea" stroke-width="14"><path d="M150 130v-38a50 50 0 0 1 100 0v38"/></g><rect x="130" y="124" width="140" height="84" fill="#3a3f48"/><circle cx="200" cy="164" r="10" fill="#e8e8ea"/>`,
    light: `<rect y="190" width="400" height="50" fill="#20242b"/><rect x="150" y="110" width="100" height="56" fill="#3a3f48"/><circle cx="200" cy="138" r="22" fill="#fff6c9"/><path d="M250 138 L400 100V176z" fill="#fff6c9" opacity=".25"/>`,
    page: `<rect x="110" y="30" width="180" height="190" fill="#fff" opacity=".92"/><g fill="#c7ced9"><rect x="130" y="56" width="140" height="10"/><rect x="130" y="80" width="140" height="6"/><rect x="130" y="96" width="120" height="6"/><rect x="130" y="112" width="140" height="6"/><rect x="130" y="140" width="64" height="48"/></g>`,
  };
  return `<svg viewBox="0 0 400 240" preserveAspectRatio="xMidYMid slice" role="img" aria-label="${esc(label || '')}">${sky}${scenes[kind] || scenes.page}</svg>`;
}

function siteHTML(s, host) {
  const demo = '<p class="demo">A demo page made for the Painz prototype. Everything on it is made up, and nothing you type is stored or sent.</p>';
  const links = (list, cls) => list.map(x => `<a class="${cls || ''}" href="#">${x}</a>`).join('');
  const foot = cols => `<footer class="sfoot">${cols.map(c => `<div><b>${c[0]}</b>${c.slice(1).map(x => `<a href="#">${x}</a>`).join('')}</div>`).join('')}</footer>`;
  const site = (cls, inner) => `<div class="site ${cls}" style="--sc:${s.color}">${inner}</div>`;

  if (s.kind === 'news') {
    const top = [['hills', 'Weather', 'Wettest week in a decade ends, but rivers stay high', '#7aa5c9', '#dfe8f0'], ['city', 'Business', 'Corner shops report a record spring as footfall returns', '#c98a4b', '#f3d9b5'], ['bike', 'Sport', 'Club cyclists plan the first night ride along the new lanes', '#4b6a8a', '#cfd9e5'], ['hills', 'Science', 'Researchers map how pollen travels across the valley', '#6ca37a', '#e0efdc'], ['city', 'Culture', 'A river-front market reopens after three years of repairs', '#9a6aa8', '#ecd8f0'], ['page', 'Opinion', 'Why a slower street is a faster city', '#8a8f99', '#e6e8ec']];
    return site('news', `<div class="strip"><span>Friday 22 May</span><span>Light rain, 14 degrees</span><span class="sp"></span><a href="#">Sign in</a><a class="subbtn" href="#">Subscribe</a></div>
      <header class="mast"><h1>The Daily Planet</h1><nav aria-label="Sections">${links(['World', 'Politics', 'City', 'Business', 'Science', 'Sport', 'Culture', 'Opinion', 'Weather'])}</nav></header>
      <div class="cols">
        <article class="lead"><div class="ph">${art('bike', '#5b86b0', '#d9e3ee', 'A line of cyclists on a new protected lane')}</div><small class="tag">City desk</small><h2>Council approves 40 km of protected bike lanes</h2><p class="dek">The vote passed 7 to 2 after a long hearing. Supporters said the plan would cut traffic injuries. Critics worried about parking on the main streets.</p><p class="by">By Maya Okafor and Jon Reyes &middot; 8 min read</p></article>
        <aside class="most"><h3>Most read</h3><ol>${['The quiet repair that fixed the number 9 bus', 'Fifteen bakeries, ranked by someone who has eaten at all of them', 'What the new lanes mean for your commute', 'Library to stay open late through summer', 'A beginner\'s guide to the rain forecast'].map(x => `<li><a href="#">${x}</a></li>`).join('')}</ol></aside>
      </div>
      <section class="grid3">${top.map(t => `<article><div class="ph sm">${art(t[0], t[3], t[4], '')}</div><small class="tag">${t[1]}</small><h4><a href="#">${t[2]}</a></h4><p class="by">4 min read</p></article>`).join('')}</section>
      ${foot([['News', 'World', 'Politics', 'City', 'Business'], ['More', 'Science', 'Sport', 'Culture', 'Opinion'], ['The Planet', 'About us', 'Contact', 'Careers', 'Advertise'], ['Legal', 'Terms', 'Privacy', 'Cookies']])}
      ${demo}
      <div class="cookie" role="dialog" aria-label="Cookies"><span>We use cookies and similar tools to measure our audience and show ads. <a href="#">Manage choices</a></span><button class="btn" data-action="dismiss">Accept all</button></div>`);
  }

  if (s.kind === 'wiki') {
    return site('wiki', `<div class="wtop"><b class="wlogo">Open Wiki</b><span class="wsearch">Search Open Wiki</span><span class="sp"></span><a href="#">Create account</a><a href="#">Log in</a></div>
      <div class="wbody">
        <nav class="wside" aria-label="Wiki">${['Main page', 'Contents', 'Current events', 'Random article', 'About Open Wiki', 'Donate'].map(x => `<a href="#">${x}</a>`).join('')}<hr><b>Tools</b>${['What links here', 'Related changes', 'Printable version', 'Cite this page'].map(x => `<a href="#">${x}</a>`).join('')}</nav>
        <article class="wart"><h1>Bicycle</h1><p class="from">From Open Wiki, the free encyclopedia</p><p class="hat"><i>"Bike" redirects here. For other uses, see <a href="#">Bike (disambiguation)</a>.</i></p>
          <aside class="infobox"><b>Bicycle</b><div class="ph">${art('bike', '#8fb3d9', '#eef3f8', 'A bicycle on a road')}</div><dl><dt>Type</dt><dd>Human-powered vehicle</dd><dt>Wheels</dt><dd>Two</dd><dt>Early form</dt><dd>Draisine, 1817</dd><dt>Common form</dt><dd>Safety bicycle, 1880s</dd><dt>Drive</dt><dd>Pedals and chain</dd></dl></aside>
          <p>A <b>bicycle</b>, also called a <b>bike</b> or <b>cycle</b>, is a human-powered, pedal-driven, single-track vehicle with two wheels attached to a frame, one behind the other. A person who rides a bicycle is called a cyclist.</p>
          <p>The first practical two-wheeled machines appeared in the early 19th century. The chain-driven <a href="#">safety bicycle</a> of the 1880s gave the design that is still recognisable today. More than a billion bicycles have been made, and they are widely used for transport, recreation and sport.</p>
          <div class="toc"><b>Contents</b><ol><li><a href="#">History</a></li><li><a href="#">Design</a><ol><li><a href="#">Frame</a></li><li><a href="#">Drivetrain</a></li><li><a href="#">Brakes</a></li></ol></li><li><a href="#">Types</a></li><li><a href="#">Safety</a></li><li><a href="#">See also</a></li></ol></div>
          <h2>History</h2><p>In 1817 Karl von Drais built a steerable two-wheeled machine that riders pushed along with their feet. Pedals were added to the front wheel in the 1860s. Chains and equal-sized wheels followed, which made bicycles safer and easier to learn.</p>
          <h2>Design</h2><p>Most bicycles have a diamond-shaped frame, a chain drive to the rear wheel, and rim or disc brakes. Gears let the rider keep a steady pace on hills and flat ground. Lights and reflectors are required on public roads in many places.</p>
          <h2>Safety</h2><p>Helmets, lights and a good lock are the usual advice. Protected lanes, which separate bicycles from motor traffic, are associated with fewer injuries on busy streets.</p>
          <h2>See also</h2><ul><li><a href="#">Cargo bike</a></li><li><a href="#">Electric bicycle</a></li><li><a href="#">Bicycle lane</a></li></ul>
        </article>
      </div>${demo}`);
  }

  if (s.kind === 'shop') {
    const items = [['lock', 'Heavy U-lock', 39, 4.7, 312], ['light', 'Rear light, USB', 14, 4.5, 988], ['light', 'Front light, 800 lumens', 18, 4.6, 540], ['lock', 'Folding lock, 90 cm', 54, 4.4, 127], ['bike', 'Bell, brass', 6, 4.8, 1204], ['page', 'Mudguard set', 22, 4.3, 210], ['lock', 'Cable lock, 1.8 m', 12, 4.1, 405], ['light', 'Light set, front and rear', 26, 4.6, 733]];
    return site('shop', `<div class="promo">Free delivery on orders over $50. Returns for 30 days.</div>
      <header class="shead"><b class="slogo">Corner Shop</b><span class="ssearch">Search for locks, lights, bells and more</span><span class="sp"></span><a href="#">Account</a><a href="#" class="cart">Cart <i>2</i></a></header>
      <nav class="scats" aria-label="Categories">${['All', 'Bikes', 'Locks and lights', 'Helmets', 'Clothing', 'Tools', 'Sale'].map((x, i) => `<a href="#" class="${i === 2 ? 'on' : ''}">${x}</a>`).join('')}</nav>
      <div class="swrap"><aside class="filters"><h3>Filter</h3><b>Price</b>${['Under $15', '$15 to $30', '$30 and over'].map(x => `<label><i></i>${x}</label>`).join('')}<b>Brand</b>${['Northgate', 'Brightway', 'Kettle & Co'].map(x => `<label><i></i>${x}</label>`).join('')}<b>Rating</b>${['4 stars and up', '3 stars and up'].map(x => `<label><i></i>${x}</label>`).join('')}</aside>
        <section><p class="crumbs"><a href="#">Home</a> / <a href="#">Cycling</a> / Locks and lights</p><div class="rh"><h1>Locks and lights</h1><span>${items.length} products</span></div>
          <div class="pgrid">${items.map(p => `<article class="prod"><div class="ph sm">${art(p[0], '#aab6c6', '#eef1f5', p[1])}</div><h4><a href="#">${p[1]}</a></h4><p class="rate"><span class="stars" style="--r:${p[3] / 5 * 100}%"></span> ${p[3]} <small>(${p[4]})</small></p><p class="price">$${p[2]}</p><button class="addbtn">Add to cart</button></article>`).join('')}</div></section></div>
      ${foot([['Shop', 'Bikes', 'Locks and lights', 'Helmets', 'Sale'], ['Help', 'Delivery', 'Returns', 'Contact'], ['Corner Shop', 'About', 'Stores', 'Careers']])}${demo}
      <div class="cookie" role="dialog" aria-label="Cookies"><span>We use cookies to remember your basket and to show you offers. <a href="#">Settings</a></span><button class="btn" data-action="dismiss">OK</button></div>`);
  }

  if (s.kind === 'bank') {
    return site('bank', `<header class="bhead"><b class="blogo">Northstar</b><nav aria-label="Bank">${links(['Personal', 'Business', 'Savings', 'Cards', 'Help'])}</nav><span class="sp"></span><a href="#">Find a branch</a></header>
      <div class="bmain"><section class="bpitch"><h1>Banking that fits your day</h1><p>Check your balance, pay a bill or move money in a few taps. Your money is protected up to the limit set by the deposit guarantee scheme.</p><ul><li>No fee for everyday payments</li><li>Instant alerts for every card payment</li><li>Open an account online in ten minutes</li></ul></section>
        <section class="blogin edge"><h2>Sign in to Northstar</h2><p class="muted">Use the number from your welcome letter.</p><label>Customer number<br><input aria-label="Customer number" autocomplete="off"></label><label>Password<br><input type="password" aria-label="Password" autocomplete="off"></label><button class="addbtn big">Sign in</button><p class="tip">Northstar will never ask for your full password by phone or email. <a href="#">How to spot a scam</a></p></section></div>
      ${foot([['Banking', 'Current accounts', 'Savings', 'Cards', 'Loans'], ['Help', 'Contact us', 'Security centre', 'Accessibility'], ['Legal', 'Terms', 'Privacy', 'Complaints']])}${demo}`);
  }

  return site('dark onionsite', `<div class="onion"><h1>Demo Library</h1><p>An onion service. You reached it without any exit node, and this site cannot see your IP address.</p><p>Collection: ${nav('https://wiki.example/', 'public domain books')} (links back to the normal web).</p></div>${demo}`);
}
