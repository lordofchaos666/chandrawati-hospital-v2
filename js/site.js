// Chandrawati Hospital website script (moved out of index.html so the
// Content-Security-Policy can forbid inline script).

// Official address of the website. When set, visits to any other copy (the
// workers.dev / former github.io copies) are sent to it, keeping the page path.
var SITE_ORIGIN = 'https://chandrawati-hospital.pages.dev';   // official address (Cloudflare Pages)
if (SITE_ORIGIN && location.origin !== SITE_ORIGIN && /github\.io$|workers\.dev$/.test(location.hostname)) {
    location.replace(SITE_ORIGIN + '/' + location.hash);
}

// Anti-clickjacking: GitHub Pages cannot send X-Frame-Options /
// frame-ancestors, so refuse to run inside another site's frame.
if (window.top !== window.self) {
    try { window.top.location = window.self.location.href; }
    catch (e) { document.documentElement.style.display = 'none'; }
}
        // --- MOBILE MENU ---
        function toggleMenu(e) {
            e.stopPropagation();
            document.getElementById('navLinks').classList.toggle('active');
        }
        function closeMenu() {
            document.getElementById('navLinks').classList.remove('active');
        }
        document.addEventListener('click', function(e) {
            const nav = document.getElementById('navLinks');
            if (nav && nav.classList.contains('active') && !nav.contains(e.target)) {
                nav.classList.remove('active');
            }
        });

        // --- SCROLL PROGRESS ---
        let ticking = false;
        window.addEventListener('scroll', () => {
            if (!ticking) {
                window.requestAnimationFrame(() => {
                    const el = document.getElementById('scrollProgress');
                    const h = document.documentElement.scrollHeight - document.documentElement.clientHeight;
                    el.style.width = (window.scrollY / h) * 100 + '%';
                    const nav = document.getElementById('mainNav');
                    nav.classList.toggle('scrolled', window.scrollY > 50);
                    ticking = false;
                });
                ticking = true;
            }
        });

        // --- TRACKER TABS ---
        function openTab(evt, tabName, containerId) {
            const container = document.getElementById(containerId);
            const panel = container.closest('.tracker-panel') || container.parentElement.nextElementSibling;
            
            // Hide all tracker-content in the same tracker-panel
            const allContents = document.querySelectorAll('#' + containerId + ' ~ .tracker-panel .tracker-content, #' + containerId + ' ~ * .tracker-content');
            
            // Find the parent tracker-panel
            let trackerPanel = container.parentElement;
            while (trackerPanel && !trackerPanel.classList.contains('tracker-panel')) {
                trackerPanel = trackerPanel.parentElement;
            }
            if (trackerPanel) {
                trackerPanel.querySelectorAll('.tracker-content').forEach(c => { c.style.display = 'none'; c.classList.remove('active'); });
            }
            container.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
            
            const target = document.getElementById(tabName);
            if (target) { target.style.display = 'block'; target.classList.add('active'); }
            evt.currentTarget.classList.add('active');
        }

        // --- BLOGS ---
        const blogsData = [
            {
                id: 1,
                tag: "Paediatrics",
                title: "How to Manage Newborn Jaundice",
                excerpt: "Neonatal jaundice is common and largely benign, but elevated bilirubin requires timely intervention. Learn when to escalate and the role of LED Phototherapy.",
                color: "teal",
                content: `<p>Neonatal jaundice (neonatal hyperbilirubinemia) is the most common condition requiring medical attention in newborns, occurring in approximately 60% of term and 80% of preterm infants.</p><h3>Pathophysiology</h3><p>Elevated unconjugated bilirubin results from accelerated red blood cell breakdown, immature hepatic conjugation capacity, and increased enterohepatic circulation. While physiological jaundice is self-limiting, pathological jaundice requires prompt evaluation.</p><h3>When to Seek Phototherapy</h3><p>Bilirubin levels are assessed using the Bhutani nomogram (hour-specific). If jaundice spreads beyond the chest and abdomen (Kramer Zone III and beyond), the infant is lethargic, feeding poorly, or has high-pitched cry — immediate medical assessment is mandatory. Do not rely on sunlight exposure as a primary treatment modality. Our hospital provides advanced Double Surface LED Phototherapy, which maximizes bilirubin isomerisation efficiently and safely.</p>`
            },
            {
                id: 2,
                tag: "Obstetrics",
                title: "Painless Delivery: Evidence vs Myth",
                excerpt: "Epidural analgesia provides effective intrapartum pain relief without harm to mother or foetus. We review the evidence behind common concerns.",
                color: "gold",
                content: `<p>Fear of labour pain is a primary driver of elective Caesarean section requests. Epidural analgesia offers safe, effective pain management during labour. Here is a clinical perspective on common concerns.</p><h3>Myth: Epidurals cause permanent back pain.</h3><p><strong>Evidence:</strong> Randomised controlled trials consistently show no causal link between epidural analgesia and chronic back pain. Postpartum backache is attributed to musculoskeletal strain during pregnancy and delivery positioning, not epidural placement.</p><h3>Myth: Medication reaches and harms the baby.</h3><p><strong>Evidence:</strong> Epidural agents act within the epidural space — systemic absorption is minimal. Placental transfer is negligible. No adverse neonatal outcomes attributable to epidural analgesia have been demonstrated at standard dosages.</p><p>Speak with Dr. Anupama Prasad to discuss a personalised intrapartum care plan.</p>`
            },
            {
                id: 3,
                tag: "Nutrition",
                title: "Iron-Rich Foods for Toddlers",
                excerpt: "Iron deficiency is the most prevalent micronutrient deficiency in Indian children. Evidence-based dietary strategies using everyday foods.",
                color: "navy",
                content: `<p>Iron deficiency anaemia (IDA) affects over 50% of Indian children under 5 years, with significant consequences for cognitive development, immune function, and physical growth.</p><h3>Dietary Sources — Ranked by Bioavailability</h3><ul><li><strong>Haem Iron (higher absorption):</strong> Chicken, fish, lean red meats. Absorption rate: 15–35%.</li><li><strong>Non-Haem Iron:</strong> Spinach, dark leafy greens, lentils (dal), jaggery, dates, rajma. Absorption rate: 2–20%.</li></ul><h3>Enhancers and Inhibitors</h3><p>Pair iron-rich foods with Vitamin C (lemon juice, amla, guava) to increase non-haem iron absorption by 2–3 fold. Avoid consuming tea, milk, or calcium-rich foods within 1 hour of an iron-rich meal — these inhibit absorption.</p><p>If dietary modification is insufficient, consult for iron supplementation per IAP dosing guidelines.</p>`
            },
            {
                id: 4,
                tag: "Immunisation",
                title: "Vaccines: Answers to Common Parent Questions",
                excerpt: "Wondering whether vaccines are safe, why the schedule starts so early, or how they actually protect your child? Clear, evidence-based answers to the questions parents ask us most.",
                color: "teal",
                content: `<p>At Chandrawati Hospital, the questions we hear most often in our immunisation clinic are not about <em>which</em> vaccine — they are about <em>why</em>. Parents want to understand what they are agreeing to, and they should. Below are clear, evidence-based answers to the questions we are asked most.</p><h3>How do vaccines actually work?</h3><p>A vaccine introduces the immune system to a harmless piece, or a weakened form, of a germ — never enough to cause the disease itself. The body responds by building antibodies and long-lived "memory" cells. If the child later meets the real germ, the immune system recognises it at once and clears it before a serious illness can develop. In effect, a vaccine lets a child gain protection without paying the price of the disease.</p><h3>Are vaccines safe?</h3><p>Vaccines are among the most thoroughly studied medical products in use today. Before approval, every vaccine passes through years of laboratory testing and clinical trials involving thousands of volunteers. After approval, safety is monitored continuously through national surveillance systems. Serious reactions are rare — far rarer than the complications of the diseases the vaccines prevent.</p><h3>Why does my baby need so many vaccines, so early?</h3><p>The schedule is designed around <em>risk</em>, not convenience. Newborns and young infants are the most vulnerable to diseases such as whooping cough, pneumococcal infection and rotavirus. Vaccines are timed to build protection <em>before</em> a child is likely to be exposed. A baby's immune system already handles thousands of new microbes every day from the moment of birth; the few antigens contained in vaccines are a very small additional load, well within what an infant can manage.</p><h3>What side effects should I expect?</h3><p>Most reactions are mild and short-lived: tenderness or slight swelling at the injection site, mild fussiness, or a low-grade fever for a day or two. These are normal signs that the immune system is responding. Apply a cool cloth to the injection site, offer extra feeds and fluids, and use paracetamol only if advised by your doctor. Serious allergic reactions are extremely rare — and are the reason we ask families to wait a short while in the clinic after vaccination.</p><h3>What is "community immunity" and why does it matter?</h3><p>When most people in a community are vaccinated, a germ has very few places left to spread, so outbreaks fizzle out. This protects those who cannot be vaccinated themselves — newborns too young for certain vaccines, children undergoing cancer treatment, and people with weakened immune systems. By vaccinating your child, you also help protect the most fragile members of your community.</p><h3>Isn't natural infection better than a vaccine?</h3><p>Natural infection can produce immunity, but the cost can be severe. Measles can cause pneumonia and brain inflammation; Hib and pneumococcus can cause meningitis; chickenpox can lead to serious skin and bloodstream infections. A vaccine offers comparable protection without gambling on a dangerous illness.</p><h3>Do vaccines cause autism?</h3><p>No. The single study that once suggested a link was found to be flawed and was formally retracted, and its author lost his licence to practise medicine. Since then, very large studies across many countries — involving millions of children — have found no association between vaccines and autism. The evidence on this question is clear and settled.</p><h3>What happens if we miss a dose?</h3><p>Missing a dose does not mean starting over. Catch-up schedules exist for every vaccine. The sooner a missed dose is given, the sooner protection is restored — so contact us and we will plan a catch-up without restarting the series.</p><p>If you have a concern that is not answered here, please bring it to your next visit. A few minutes of conversation with your paediatrician is always worthwhile — no question is too small.</p>`
            },
            {
                id: 5,
                tag: "Immunisation",
                title: "The Childhood Vaccine Schedule, Explained",
                excerpt: "Why vaccines are given at specific ages, what each one prevents, and how a catch-up plan works if your child has fallen behind.",
                color: "gold",
                content: `<p>India's childhood immunisation schedule — followed at Chandrawati Hospital in line with Indian Academy of Paediatrics (IAP) recommendations — can look like a long list of unfamiliar names. Understanding the logic behind it makes it far easier to stay on track.</p><h3>Why timing is built into the schedule</h3><p>Each vaccine is given at the age when two things are true at once: the child is old enough to respond well to it, and the child is entering the window when the disease poses the greatest threat. Some vaccines need more than one dose because the immune response strengthens with each one — the first dose "primes" the immune system, and later doses "boost" it to long-lasting protection.</p><h3>What the schedule protects against</h3><p>Completing the schedule shields a child from a range of serious vaccine-preventable diseases, including:</p><ul><li><strong>Tuberculosis</strong> — the BCG vaccine, given at birth.</li><li><strong>Hepatitis B</strong> — a liver infection that can become lifelong.</li><li><strong>Polio</strong> — a cause of permanent paralysis.</li><li><strong>Diphtheria, tetanus and whooping cough</strong> — covered by the DTP-containing vaccines.</li><li><strong>Hib and pneumococcal disease</strong> — leading causes of meningitis and pneumonia in young children.</li><li><strong>Rotavirus</strong> — a major cause of severe infant diarrhoea and dehydration.</li><li><strong>Measles, mumps and rubella</strong> — covered by the MMR vaccine.</li><li><strong>Typhoid, hepatitis A and chickenpox</strong> — added at older ages.</li></ul><h3>Falling behind — and catching up</h3><p>Life happens. Illness, travel, or simply a missed appointment can interrupt the schedule. A delay is not a failure, and it is not a reason to start the series again. Bring your child's vaccination record to us and we will design a catch-up plan that closes the gaps in the safest, fastest order.</p><h3>Keeping good records</h3><p>Keep the immunisation card safe and bring it to every visit — it is needed for school admission and for travel. If you are unsure where your child stands, our immunisation clinic can review the record and tell you exactly what is due. Routine vaccines under the Universal Immunisation Programme are available free of cost at government facilities; our clinic also offers the complete IAP schedule, including optional vaccines.</p><p>The Immunisation Clinic at Chandrawati Hospital runs on Monday, Wednesday and Friday mornings. Walk in with your child's card, or call ahead to reserve a slot.</p>`
            }
        ];

        function loadBlogs() {
            const container = document.getElementById('blog-container');
            const bars = ['blog-top-bar-teal','blog-top-bar-gold','blog-top-bar-navy'];
            container.innerHTML = '';
            blogsData.forEach((blog, i) => {
                const card = document.createElement('div');
                card.className = 'blog-card-pro';
                card.onclick = () => openBlogModal(blog.id);
                card.innerHTML = `
                    <div class="blog-top-bar ${bars[i % bars.length]}"></div>
                    <div class="blog-body">
                        <div class="blog-tag-pro">${blog.tag}</div>
                        <div class="blog-title-pro">${blog.title}</div>
                        <div class="blog-excerpt-pro">${blog.excerpt}</div>
                        <div class="blog-footer">
                            <span class="blog-read-pro">Read Article <i class="fas fa-arrow-right"></i></span>
                            <span class="blog-date-pro">Chandrawati Hospital</span>
                        </div>
                    </div>`;
                container.appendChild(card);
            });
        }
        window.addEventListener('load', loadBlogs);

        function openBlogModal(blogId) {
            const blog = blogsData.find(b => b.id === blogId);
            if (blog) {
                document.getElementById('blog-modal-title').innerText = blog.title;
                document.getElementById('blog-modal-tag-display').innerText = blog.tag;
                document.getElementById('blog-modal-content').innerHTML = blog.content;
                openModal('modal-blog');
            }
        }

        // --- BOOKING ---
        // The ONLY server this page talks to: the booking-edge Cloudflare Worker
        // (booking-edge/worker.js). It validates and rate-limits the request,
        // books it in the OPD HIS with a server-held secret, and sends the
        // confirmation email itself from a fixed template. The page never sees
        // an API key and cannot send arbitrary emails.
        const BOOKING_EDGE_URL = 'https://chandrawati-email.drritikchandra.workers.dev/book';
        // Cloudflare Turnstile human check (public site key). Leave empty unless the
        // Worker has TURNSTILE_SECRET set: set both or neither, or bookings fail.
        const TURNSTILE_SITE_KEY = '0x4AAAAAAGf_jSTwC799IteK';
        // RFC 4122 v4 UUID — uses crypto.randomUUID when available (always on
        // HTTPS) with a Math.random fallback for older browsers. Same shape
        // either way so the backend's z.string().uuid() accepts both.
        function uuidv4() {
            if (window.crypto && typeof crypto.randomUUID === 'function') {
                return crypto.randomUUID();
            }
            return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
                var r = Math.random() * 16 | 0;
                var v = c === 'x' ? r : (r & 0x3 | 0x8);
                return v.toString(16);
            });
        }

        function recordBooking(toEmail, toName, dept, date, phone, age) {
            // The HIS backend is the single source of truth: it assigns the
            // token number and time slot. The caller AWAITS this — on success
            // it resolves to the server booking record ({ token_number, slot,
            // ... }); on failure it throws. No token is generated in the browser.
            //
            // IDEMPOTENCY: a stable UUID is generated once and sent on every
            // retry of this attempt. If the first POST timed out client-side
            // but actually committed on the server, the retry returns the
            // *original* booking — no duplicate row, same token to the patient.
            //
            // 20s timeout + one retry covers a Northflank cold-start 503.
            var idemKey = uuidv4();
            var body = {
                department: dept,
                patientName: toName,
                patientPhone: phone,
                patientEmail: toEmail || null,
                patientAge: age ? String(age) : null,
                appointmentDate: date
            };
            function fail(message, userMessage, isFinal) {
                var e = new Error(message);
                if (userMessage) e.userMessage = userMessage;
                e.isFinal = !!isFinal;   // final = don't retry (4xx / rejected)
                return e;
            }
            function humanCheckFailed() {
                var e = fail('human check failed', 'Your appointment is NOT booked yet, because the security check was not completed. Please try again, or call or WhatsApp us.', true);
                e.offerCall = true;
                return e;
            }
            function attempt(triesLeft) {
                if (!TURNSTILE_SITE_KEY) return send(triesLeft);
                // A human-check token works once, so every try needs a new one.
                return humanCheck.take().then(function (token) {
                    body.turnstileToken = token;
                    return send(triesLeft);
                }, function () {
                    throw humanCheckFailed();
                });
            }
            function send(triesLeft) {
                var ctrl = new AbortController();
                var timer = setTimeout(function () { ctrl.abort(); }, 20000);
                return fetch(BOOKING_EDGE_URL, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Idempotency-Key': idemKey
                    },
                    body: JSON.stringify(body),
                    signal: ctrl.signal
                }).then(function (res) {
                    clearTimeout(timer);
                    // 5xx (incl. cold-start) — retryable.
                    if (res.status >= 500) {
                        throw fail('server error ' + res.status, null, false);
                    }
                    return res.json().catch(function () { return {}; }).then(function (body) {
                        if (res.ok && body && body.success && body.data) {
                            return body.data;            // { token_number, slot, ... }
                        }
                        var code = body && body.error && body.error.code;
                        if (code === 'HUMAN_CHECK_FAILED') throw humanCheckFailed();
                        var userMsg;
                        if (['DEPARTMENT_FULL', 'DUPLICATE_BOOKING', 'VALIDATION_ERROR', 'BOOKING_BUSY',
                             'BOOKING_RATE_LIMIT'].indexOf(code) !== -1) {
                            userMsg = body.error.message;
                        } else if (res.status === 429) {
                            userMsg = 'Too many booking attempts. Please wait a few minutes and try again.';
                        }
                        throw fail('booking rejected (' + res.status + ')', userMsg, true);
                    });
                }, function (netErr) {
                    clearTimeout(timer);
                    // Network drop or 20s timeout — retryable.
                    throw fail(netErr && netErr.name === 'AbortError' ? 'timeout' : 'network error', null, false);
                }).catch(function (err) {
                    if (err.isFinal || triesLeft <= 0) throw err;
                    return new Promise(function (r) { setTimeout(r, 2500); })
                        .then(function () { return attempt(triesLeft - 1); });
                });
            }
            return attempt(1);
        }

        // Turnstile human check, shown above the booking button when a site key is set.
        var humanCheck = (function () {
            var token = '', widget = null, waiting = [];
            if (TURNSTILE_SITE_KEY) {
                var btn = document.getElementById('dash-book-btn');
                var box = document.createElement('div');
                box.id = 'turnstile-box';
                box.style.margin = '10px 0';
                btn.parentNode.insertBefore(box, btn);
                var ts = document.createElement('script');
                ts.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
                ts.async = true;
                ts.onload = function () {
                    widget = window.turnstile.render(box, {
                        sitekey: TURNSTILE_SITE_KEY,
                        callback: function (t) {
                            token = t;
                            var next = waiting.shift();
                            if (next) next();
                        },
                        'expired-callback': function () { token = ''; }
                    });
                };
                document.head.appendChild(ts);
            }
            // Hands out the token once and asks for the next one; waits up to 30 s.
            function take() {
                return new Promise(function (resolve, reject) {
                    function give() {
                        clearTimeout(timer);
                        var t = token;
                        token = '';
                        window.turnstile.reset(widget);
                        resolve(t);
                    }
                    var timer = setTimeout(function () {
                        waiting.splice(waiting.indexOf(give), 1);
                        reject(new Error('no token'));
                    }, 30000);
                    if (token) give(); else waiting.push(give);
                });
            }
            return { take: take };
        })();
        // --- MODAL LOGIC ---
        function openModal(id) {
            document.getElementById(id).style.display = 'flex';
            document.body.style.overflow = 'hidden';
        }
        function closeModal(e) {
            if (e && (e.target.classList.contains('modal-overlay') || e.target.closest('.close-btn'))) {
                document.querySelectorAll('.modal-overlay').forEach(m => m.style.display = 'none');
            }
            syncBodyScroll();
        }
        // Unlock page scroll whenever no modal is left open (covers every close path)
        function syncBodyScroll() {
            const anyOpen = Array.from(document.querySelectorAll('.modal-overlay')).some(m => m.style.display === 'flex');
            document.body.style.overflow = anyOpen ? 'hidden' : '';
        }
        document.addEventListener('click', () => setTimeout(syncBodyScroll, 0));
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                document.querySelectorAll('.modal-overlay').forEach(m => m.style.display = 'none');
                syncBodyScroll();
            }
        });

        // --- PATIENT PORTAL ---
        const DB_KEY = 'chandrawati_patients_db';
        // Token number, time slot and daily capacity are all decided by the
        // HIS backend — there is intentionally no client-side token logic here.

        let currentUser = null;
        function getDB() { return JSON.parse(localStorage.getItem(DB_KEY)) || {}; }
        // YYYY-MM-DD in India (UTC+5:30), n days from today, whatever the device clock zone
        function indiaDate(n) {
            return new Date(Date.now() + 5.5 * 3600000 + n * 86400000).toISOString().slice(0, 10);
        }
        // "+91 98765 43210", "09876543210" and "9876543210" are the same patient.
        // Returns '' when it is not an Indian mobile number.
        function tenDigitPhone(raw) {
            const d = String(raw).replace(/\D/g, '');
            const ten = d.length === 12 && d.startsWith('91') ? d.slice(2)
                : d.length === 11 && d.startsWith('0') ? d.slice(1) : d;
            return /^[6-9]\d{9}$/.test(ten) ? ten : '';
        }
        // The key a patient is saved under (older records may use the number as typed)
        function findPatientKey(db, raw) {
            const ten = tenDigitPhone(raw);
            if (db[raw]) return raw;
            return ten ? Object.keys(db).find(k => tenDigitPhone(k) === ten) : undefined;
        }
        function saveDB(db) { localStorage.setItem(DB_KEY, JSON.stringify(db)); }

        function openPatientPortal() {
            document.getElementById('patientPortalModal').style.display = 'flex';
            document.body.style.overflow = 'hidden';
            // Same window the booking Worker accepts: today (India time) to 60 days ahead
            const dateEl = document.getElementById('book-date');
            dateEl.min = indiaDate(0);
            dateEl.max = indiaDate(60);
            hideBookingFallback();
            if (currentUser) showDashboard();
            else { showAuthView(); switchPortalTab('register'); }
        }
        function closePortal() {
            document.getElementById('patientPortalModal').style.display = 'none';
            document.body.style.overflow = 'auto';
        }
        function switchPortalTab(tab) {
            const isReg = tab === 'register';
            document.getElementById('form-register').style.display = isReg ? 'block' : 'none';
            document.getElementById('form-login').style.display = isReg ? 'none' : 'block';
            document.getElementById('tab-register').classList.toggle('active', isReg);
            document.getElementById('tab-login').classList.toggle('active', !isReg);
            document.getElementById('reg-error').style.display = 'none';
            document.getElementById('login-error').style.display = 'none';
        }
        function showAuthView() {
            document.getElementById('portal-auth-view').style.display = 'block';
            document.getElementById('portal-dashboard-view').style.display = 'none';
        }
        function showDashboard() {
            document.getElementById('portal-auth-view').style.display = 'none';
            document.getElementById('portal-dashboard-view').style.display = 'block';
            document.getElementById('dash-name').innerText = currentUser.name;
            renderHistory();
        }
        function handleRegister() {
            const name = document.getElementById('reg-name').value.trim();
            const typedPhone = document.getElementById('reg-phone').value.trim();
            const age = document.getElementById('reg-age').value.trim();
            const email = document.getElementById('reg-email').value.trim();
            const showError = msg => {
                const el = document.getElementById('reg-error');
                el.textContent = msg; el.style.display = 'block';
            };
            if (!name || !typedPhone || !age) { showError('Please fill in the name, phone number and age.'); return; }
            if (!tenDigitPhone(typedPhone)) { showError('Please enter a valid 10-digit mobile number.'); return; }
            if (email && !document.getElementById('reg-email').checkValidity()) { showError('Please check the email address, or leave it empty.'); return; }
            document.getElementById('reg-error').style.display = 'none';
            let db = getDB();
            const phone = findPatientKey(db, typedPhone) || tenDigitPhone(typedPhone);
            if (db[phone]) {
                // Existing patient — ask if they want to update their details
                const update = confirm('A record already exists for this phone number (' + db[phone].name + '). Update your details?');
                if (update) {
                    db[phone].name  = name;
                    db[phone].age   = age;
                    db[phone].email = email;
                    saveDB(db);
                }
            } else {
                db[phone] = { name, phone, age, email, visits: [] };
                saveDB(db);
            }
            currentUser = db[phone];
            showDashboard();
        }
        function handleLogin() {
            let db = getDB();
            const phone = findPatientKey(db, document.getElementById('login-phone').value.trim());
            if (phone) { currentUser = db[phone]; showDashboard(); }
            else { document.getElementById('login-error').style.display = 'block'; }
        }
        function handleLogout() {
            if (!confirm('Log out of the patient portal?')) return;
            // Shared devices: offer to remove this patient's saved details.
            if (currentUser && confirm('Also forget your details on this device? (Recommended on a shared phone or computer.)')) {
                const db = getDB();
                delete db[currentUser.phone];
                saveDB(db);
            }
            currentUser = null; showAuthView(); switchPortalTab('login');
        }
        function renderHistory() {
            const tbody = document.getElementById('history-tbody');
            tbody.innerHTML = '';
            if (!currentUser.visits.length) {
                tbody.innerHTML = '<tr><td colspan="4" style="text-align:center; color:var(--text-light); padding:20px;">No visits recorded.</td></tr>';
                return;
            }
            // Safe DOM creation — prevents XSS from crafted patient data
            [...currentUser.visits].reverse().forEach(v => {
                const tr = document.createElement('tr');

                const tdDate = document.createElement('td');
                const strong = document.createElement('strong');
                strong.textContent = v.date;
                tdDate.appendChild(strong);

                const tdDept = document.createElement('td');
                tdDept.textContent = v.dept;

                const tdToken = document.createElement('td');
                const badge = document.createElement('span');
                badge.className = 'token-badge';
                badge.textContent = '#' + v.token;
                const br = document.createElement('br');
                const small = document.createElement('small');
                small.style.color = 'var(--text-light)';
                small.textContent = v.time;
                tdToken.appendChild(badge);
                tdToken.appendChild(br);
                tdToken.appendChild(small);

                const tdStatus = document.createElement('td');
                const statusBadge = document.createElement('span');
                statusBadge.className = 'status-badge';
                statusBadge.textContent = v.status;
                tdStatus.appendChild(statusBadge);

                tr.appendChild(tdDate);
                tr.appendChild(tdDept);
                tr.appendChild(tdToken);
                tr.appendChild(tdStatus);
                tbody.appendChild(tr);
            });
        }
        // Hospital WhatsApp number — change to your actual number
        const HOSPITAL_WA_NUMBER = '917779970332'; // format: countrycode + number, no +

        function hideBookingFallback() {
            document.getElementById('booking-fallback').style.display = 'none';
        }
        // The booking was not made: say so on the page. When the cause is on the
        // hospital's side (no reason the family can correct), offer a call or a
        // ready-written WhatsApp request instead of leaving them stuck.
        function showBookingFallback(reason, dept, date, offerCall) {
            document.getElementById('booking-fallback-text').textContent = reason ||
                'Online booking is not working right now, so your appointment is NOT booked yet. Please call us, or send this request on WhatsApp and wait for our reply.';
            document.getElementById('booking-fallback-actions').style.display = reason && !offerCall ? 'none' : 'flex';
            document.getElementById('booking-fallback-wa').href =
                `https://wa.me/${HOSPITAL_WA_NUMBER}?text=` + encodeURIComponent(
                    `*Appointment request (not yet confirmed)*\n\n` +
                    `Patient: ${currentUser.name}\n` +
                    `Age: ${currentUser.age}\n` +
                    `Phone: ${currentUser.phone}\n` +
                    `Department: ${dept}\n` +
                    `Preferred date: ${date}\n\n` +
                    `Online booking was not working. Please confirm a time.`);
            const box = document.getElementById('booking-fallback');
            box.style.display = 'block';
            box.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }

        async function handleBookVisit() {
            const dept = document.getElementById('book-dept').value;
            const date = document.getElementById('book-date').value;
            const btn = document.getElementById('dash-book-btn');
            if (!dept || !date) { alert('Please select a department and date.'); return; }

            hideBookingFallback();
            btn.innerHTML = 'Processing...';
            btn.disabled = true;

            // Wait for the HIS backend — it assigns the token number and slot.
            // Nothing is confirmed to the patient until the server responds.
            let booking;
            try {
                booking = await recordBooking(
                    currentUser.email, currentUser.name, dept, date, currentUser.phone, currentUser.age
                );
            } catch (err) {
                btn.innerHTML = 'Confirm Booking';
                btn.disabled = false;
                showBookingFallback(err && err.userMessage, dept, date, err && err.offerCall);
                return;
            }

            // Server-assigned, authoritative values — used everywhere below.
            const token = booking.token_number;
            const slot  = booking.slot;

            // HTML-escape helper for any patient-supplied value that gets
            // dropped into innerHTML below. Defence in depth — there's no
            // cross-user vector (localStorage is per-device) but a name with
            // angle brackets should still render as text.
            const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({
                '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'
            }[c]));

            // Cache in the local visit history (display only — not a token source).
            // Guard against localStorage being cleared mid-session — without this
            // a successful server booking would crash the UI on the line below.
            let db = getDB();
            if (!db[currentUser.phone]) {
                db[currentUser.phone] = {
                    name:  currentUser.name,
                    phone: currentUser.phone,
                    age:   currentUser.age,
                    email: currentUser.email,
                    visits: [],
                };
            }
            db[currentUser.phone].visits.push({ date, dept, status: 'Confirmed', token: token, time: slot });
            saveDB(db);
            currentUser = db[currentUser.phone];

            // The booking-edge Worker sends the confirmation email itself, from a
            // fixed template, for a newly created booking with an email address.
            const emailOk = !!booking.email_queued;
            const emailEl = document.getElementById('confirm-email');
            if (emailOk) {
                emailEl.textContent = 'A confirmation email is on its way to ' + currentUser.email + '.';
                emailEl.style.color = '';
            } else {
                emailEl.textContent = 'Please note your token number below.';
                emailEl.style.color = '#b45309';
            }

            // Booking summary box — every patient-supplied value goes through
            // esc(); dept/date/slot/token are server- or select-controlled but
            // escaping them too keeps this safe under any future change.
            document.getElementById('booking-summary').innerHTML =
                `<strong>Patient:</strong> ${esc(currentUser.name)}<br>
                 <strong>Department:</strong> ${esc(dept)}<br>
                 <strong>Date:</strong> ${esc(date)}<br>
                 <strong>Time Slot:</strong> ${esc(slot)}<br>
                 <strong>Token No.:</strong> #${esc(token)}`;

            // Build WhatsApp message with the same server token
            const waMsg = encodeURIComponent(
                `*Chandrawati Hospital — Appointment Confirmed*\n\n` +
                `Patient: ${currentUser.name}\n` +
                `Department: ${dept}\n` +
                `Date: ${date}\n` +
                `Time Slot: ${slot}\n` +
                `Token No.: #${token}\n\n` +
                `📍 GT Road, Barwadda, Dhanbad — 826004\n` +
                `📞 +91 77799 70332`
            );
            document.getElementById('wa-link').href = `https://wa.me/${HOSPITAL_WA_NUMBER}?text=${waMsg}`;

            document.getElementById('bookingModal').style.display = 'flex';
            btn.innerHTML = 'Confirm Booking';
            btn.disabled = false;
            document.getElementById('book-dept').value = '';
            document.getElementById('book-date').value = '';
            renderHistory();
        }
        // ============ NEW PEDIATRIC SCENE — cursor parallax ============
        (function initPediatricScene() {
            const el = document.getElementById('psScene');
            if (!el) return;
            let rafId = 0, targetX = 0, targetY = 0, currentX = 0, currentY = 0, active = false;

            function tick() {
                const dx = targetX - currentX, dy = targetY - currentY;
                currentX += dx * 0.08; currentY += dy * 0.08;
                el.style.setProperty('--mx', currentX.toFixed(4));
                el.style.setProperty('--my', currentY.toFixed(4));
                if (Math.abs(dx) < 0.0008 && Math.abs(dy) < 0.0008 && targetX === 0 && targetY === 0) {
                    active = false; return;
                }
                rafId = requestAnimationFrame(tick);
            }
            el.addEventListener('mousemove', (e) => {
                const r = el.getBoundingClientRect();
                const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
                targetX = Math.max(-1, Math.min(1, (e.clientX - cx) / (r.width / 2)));
                targetY = Math.max(-1, Math.min(1, (e.clientY - cy) / (r.height / 2)));
                if (!active) { active = true; rafId = requestAnimationFrame(tick); }
            });
            el.addEventListener('mouseleave', () => {
                targetX = 0; targetY = 0;
                if (!active) { active = true; rafId = requestAnimationFrame(tick); }
            });
        })();

        // ============ HERO ILLUSTRATION — parallax + tweakable controls (legacy) ============
        (function initHeroAndTweaks() {
            // -------------------- TWEAK DEFAULTS (persisted via host) --------------------
            const TWEAK_DEFAULTS = /*EDITMODE-BEGIN*/{
              "heroImage": "illustration",
              "title": "Chandrawati Hospital",
              "subtitle": "NICU & Neonatal Ventilation",
              "accent": "teal",
              "showLive": true,
              "liveLabel": "LIVE • NICU",
              "showWave": true,
              "showFloaters": true,
              "imageFit": "cover",
              "enableParallax": true
            }/*EDITMODE-END*/;

            // Hero image options
            const IMG_OPTIONS = {
                ventilator: {
                    src: 'ventilator.jpg',
                    label: 'Ventilator',
                    alt: 'Hamilton-C1 Neonatal Ventilator',
                    monitorOverlay: true,   // LIVE chip + waveform make sense here
                    listenPulse: false      // not a stethoscope context
                },
                illustration: {
                    src: 'pediatric-scene.png',
                    label: 'Illustration',
                    alt: 'Paediatrician examining a child with their mother',
                    monitorOverlay: false,  // doctor's hand already holds the steth in artwork
                    listenPulse: false,     // pulse rings are baked into the animated scene
                    scene: true             // render the layered animated scene instead of the flat img
                },
                cpap: {
                    src: 'cpap.jpg',
                    label: 'CPAP',
                    alt: 'CPAP machine for respiratory support',
                    monitorOverlay: true,
                    listenPulse: false
                }
            };

            // Accent colors
            const ACCENTS = {
                teal:  { main: '#22d3ee', soft: 'rgba(34,211,238,0.5)' },
                gold:  { main: '#d4b878', soft: 'rgba(212,184,120,0.5)' },
                green: { main: '#7ce4a4', soft: 'rgba(124,228,164,0.5)' },
                rose:  { main: '#ff8aa6', soft: 'rgba(255,138,166,0.5)' }
            };

            // -------------------- STATE --------------------
            const state = Object.assign({}, TWEAK_DEFAULTS);

            // -------------------- DOM REFS --------------------
            const wrap = document.getElementById('heroIllustWrap');
            const img = document.getElementById('heroIllustImg');
            const sceneEl = document.getElementById('heroScene');
            const liveEl = document.getElementById('heroLive');
            const liveLabelEl = document.getElementById('heroLiveLabel');
            const waveEl = document.getElementById('heroWave');
            const listenEl = document.getElementById('heroListen');
            const floatersEl = document.getElementById('heroFloaters');
            const capTitleEl = document.getElementById('heroCapTitle');
            const capSubEl = document.getElementById('heroCapSub');

            // -------------------- APPLY STATE --------------------
            function applyState() {
                // Image
                const opt = IMG_OPTIONS[state.heroImage] || IMG_OPTIONS.ventilator;
                if (img && img.getAttribute('src') !== opt.src) {
                    img.setAttribute('src', opt.src);
                    img.setAttribute('alt', opt.alt);
                }
                if (img) img.style.objectFit = state.imageFit;

                // Animated pediatric scene (base + hand overlay)
                const sceneActive = opt.scene === true;
                if (sceneEl) sceneEl.classList.toggle('is-active', sceneActive);
                if (wrap) wrap.classList.toggle('scene-active', sceneActive);

                // Accent color
                const accent = ACCENTS[state.accent] || ACCENTS.teal;
                document.documentElement.style.setProperty('--accent-pulse', accent.main);
                document.documentElement.style.setProperty('--accent-pulse-soft', accent.soft);

                // Monitor overlay (LIVE + waveform) — only shows when monitorOverlay true AND user enabled
                const monitorAllowed = opt.monitorOverlay !== false;
                if (liveEl) liveEl.style.display = (state.showLive && monitorAllowed) ? '' : 'none';
                if (waveEl) waveEl.style.display = (state.showWave && monitorAllowed) ? '' : 'none';
                if (liveLabelEl) liveLabelEl.textContent = state.liveLabel || 'LIVE';

                // Listen pulse — rings emanate from steth-in-hand in the illustration
                const listenAllowed = opt.listenPulse === true;
                if (listenEl) listenEl.style.display = listenAllowed ? '' : 'none';

                // Floaters
                if (floatersEl) floatersEl.style.display = state.showFloaters ? '' : 'none';

                // Caption
                if (capTitleEl && state.title !== undefined) capTitleEl.textContent = state.title;
                if (capSubEl && state.subtitle !== undefined) capSubEl.textContent = state.subtitle;
            }
            applyState();

            // -------------------- PARALLAX --------------------
            let targetX = 0, targetY = 0;
            let currentX = 0, currentY = 0;

            if (wrap) {
                wrap.addEventListener('mousemove', (e) => {
                    if (!state.enableParallax) { targetX = 0; targetY = 0; return; }
                    const rect = wrap.getBoundingClientRect();
                    targetX = ((e.clientX - rect.left) / rect.width  - 0.5) * 2;
                    targetY = ((e.clientY - rect.top)  / rect.height - 0.5) * 2;
                });
                wrap.addEventListener('mouseleave', () => { targetX = 0; targetY = 0; });
            }

            function loop() {
                currentX += (targetX - currentX) * 0.08;
                currentY += (targetY - currentY) * 0.08;
                if (img) {
                    img.style.transform =
                        'perspective(1200px) rotateY(' + (currentX * 3.0) + 'deg) rotateX(' + (-currentY * 2.0) + 'deg) translate3d(' +
                        (currentX * -7) + 'px,' + (currentY * -5) + 'px,0)';
                }
                if (floatersEl) {
                    floatersEl.querySelectorAll('.hf').forEach((f, i) => {
                        const depth = 12 + i * 4;
                        f.style.translate = (currentX * depth) + 'px ' + (currentY * depth) + 'px';
                    });
                }
                requestAnimationFrame(loop);
            }
            loop();

            // -------------------- TWEAKS PANEL --------------------
            // Build the panel DOM
            const panel = document.createElement('div');
            panel.className = 'tweaks-panel';
            panel.id = 'tweaksPanel';
            panel.innerHTML = `
                <div class="tweaks-head" id="tweaksHead">
                    <h4>Tweaks</h4>
                    <button class="tweaks-close" id="tweaksClose" aria-label="Close tweaks">\u00D7</button>
                </div>
                <div class="tweaks-body">
                    <div class="tweak-section">
                        <div class="tweak-section-title">Hero Image</div>
                        <div class="tweak-imgs" id="tw-images">
                            ${Object.entries(IMG_OPTIONS).map(([key, o]) => `
                                <button class="tweak-img-btn" data-image="${key}">
                                    <img src="${o.src}" alt="${o.label}" />
                                    <span>${o.label}</span>
                                </button>
                            `).join('')}
                        </div>
                    </div>
                    <div class="tweak-section">
                        <div class="tweak-section-title">Caption</div>
                        <div class="tweak-row">
                            <label class="tweak-label">Title</label>
                            <input class="tweak-input" type="text" id="tw-title" />
                        </div>
                        <div class="tweak-row">
                            <label class="tweak-label">Subtitle</label>
                            <input class="tweak-input" type="text" id="tw-subtitle" />
                        </div>
                    </div>
                    <div class="tweak-section">
                        <div class="tweak-section-title">Monitor Overlay</div>
                        <label class="tweak-toggle">
                            <span class="tweak-label">Show LIVE chip</span>
                            <input type="checkbox" id="tw-showLive" />
                            <span class="tweak-toggle-switch"></span>
                        </label>
                        <div class="tweak-row">
                            <label class="tweak-label">LIVE label</label>
                            <input class="tweak-input" type="text" id="tw-liveLabel" />
                        </div>
                        <label class="tweak-toggle">
                            <span class="tweak-label">Show waveform</span>
                            <input type="checkbox" id="tw-showWave" />
                            <span class="tweak-toggle-switch"></span>
                        </label>
                        <div class="tweak-row">
                            <label class="tweak-label">Accent color</label>
                            <div class="tweak-swatches" id="tw-accents">
                                ${Object.entries(ACCENTS).map(([key, c]) => `
                                    <button class="tweak-sw" data-accent="${key}" title="${key}" style="background:${c.main}"></button>
                                `).join('')}
                            </div>
                        </div>
                    </div>
                    <div class="tweak-section">
                        <div class="tweak-section-title">Composition</div>
                        <label class="tweak-toggle">
                            <span class="tweak-label">Floating accents</span>
                            <input type="checkbox" id="tw-showFloaters" />
                            <span class="tweak-toggle-switch"></span>
                        </label>
                        <label class="tweak-toggle">
                            <span class="tweak-label">Hover parallax</span>
                            <input type="checkbox" id="tw-parallax" />
                            <span class="tweak-toggle-switch"></span>
                        </label>
                        <div class="tweak-row">
                            <label class="tweak-label">Image fit</label>
                            <div class="tweak-radio-group" id="tw-fit">
                                <button class="tweak-radio-btn" data-fit="cover">Cover</button>
                                <button class="tweak-radio-btn" data-fit="contain">Contain</button>
                            </div>
                        </div>
                    </div>
                </div>
            `;
            document.body.appendChild(panel);

            // Sync UI from state
            function syncPanelFromState() {
                panel.querySelectorAll('.tweak-img-btn').forEach(b =>
                    b.classList.toggle('is-active', b.dataset.image === state.heroImage));
                panel.querySelectorAll('.tweak-sw').forEach(b =>
                    b.classList.toggle('is-active', b.dataset.accent === state.accent));
                panel.querySelectorAll('#tw-fit .tweak-radio-btn').forEach(b =>
                    b.classList.toggle('is-active', b.dataset.fit === state.imageFit));
                panel.querySelector('#tw-title').value = state.title || '';
                panel.querySelector('#tw-subtitle').value = state.subtitle || '';
                panel.querySelector('#tw-liveLabel').value = state.liveLabel || '';
                panel.querySelector('#tw-showLive').checked = !!state.showLive;
                panel.querySelector('#tw-showWave').checked = !!state.showWave;
                panel.querySelector('#tw-showFloaters').checked = !!state.showFloaters;
                panel.querySelector('#tw-parallax').checked = !!state.enableParallax;
            }
            syncPanelFromState();

            // Persistence helper — apply state + tell host to rewrite the EDITMODE block
            function setTweak(key, value) {
                state[key] = value;
                applyState();
                try {
                    window.parent.postMessage({ type: '__edit_mode_set_keys', edits: { [key]: value } }, '*');
                } catch (e) {}
            }

            // Wire controls
            panel.querySelectorAll('.tweak-img-btn').forEach(btn => {
                btn.addEventListener('click', () => { setTweak('heroImage', btn.dataset.image); syncPanelFromState(); });
            });
            panel.querySelectorAll('.tweak-sw').forEach(btn => {
                btn.addEventListener('click', () => { setTweak('accent', btn.dataset.accent); syncPanelFromState(); });
            });
            panel.querySelectorAll('#tw-fit .tweak-radio-btn').forEach(btn => {
                btn.addEventListener('click', () => { setTweak('imageFit', btn.dataset.fit); syncPanelFromState(); });
            });
            panel.querySelector('#tw-title').addEventListener('input', e => setTweak('title', e.target.value));
            panel.querySelector('#tw-subtitle').addEventListener('input', e => setTweak('subtitle', e.target.value));
            panel.querySelector('#tw-liveLabel').addEventListener('input', e => setTweak('liveLabel', e.target.value));
            panel.querySelector('#tw-showLive').addEventListener('change', e => setTweak('showLive', e.target.checked));
            panel.querySelector('#tw-showWave').addEventListener('change', e => setTweak('showWave', e.target.checked));
            panel.querySelector('#tw-showFloaters').addEventListener('change', e => setTweak('showFloaters', e.target.checked));
            panel.querySelector('#tw-parallax').addEventListener('change', e => setTweak('enableParallax', e.target.checked));

            // Close → dismiss + notify host
            panel.querySelector('#tweaksClose').addEventListener('click', () => {
                panel.classList.remove('is-open');
                try { window.parent.postMessage({ type: '__edit_mode_dismissed' }, '*'); } catch (e) {}
            });

            // Drag the panel by its head
            (function makeDraggable() {
                const head = panel.querySelector('#tweaksHead');
                let dragging = false, dx = 0, dy = 0;
                head.addEventListener('pointerdown', (e) => {
                    dragging = true;
                    const rect = panel.getBoundingClientRect();
                    dx = e.clientX - rect.left; dy = e.clientY - rect.top;
                    panel.style.right = 'auto'; panel.style.bottom = 'auto';
                    panel.style.left = rect.left + 'px'; panel.style.top = rect.top + 'px';
                    e.preventDefault();
                });
                window.addEventListener('pointermove', (e) => {
                    if (!dragging) return;
                    panel.style.left = Math.max(8, Math.min(window.innerWidth - panel.offsetWidth - 8, e.clientX - dx)) + 'px';
                    panel.style.top  = Math.max(8, Math.min(window.innerHeight - panel.offsetHeight - 8, e.clientY - dy)) + 'px';
                });
                window.addEventListener('pointerup', () => dragging = false);
            })();

            // -------------------- HOST PROTOCOL (Tweaks toolbar toggle) --------------------
            window.addEventListener('message', (e) => {
                if (!e || !e.data || typeof e.data !== 'object') return;
                if (e.data.type === '__activate_edit_mode') {
                    panel.classList.add('is-open');
                } else if (e.data.type === '__deactivate_edit_mode') {
                    panel.classList.remove('is-open');
                }
            });
            // Announce availability AFTER listener is registered
            try { window.parent.postMessage({ type: '__edit_mode_available' }, '*'); } catch (e) {}
        })();

        // ============ REVEAL ON SCROLL ============
        (function initReveal() {
            const targets = document.querySelectorAll('.care-card, .facility-card, .doc-card, .guide-card, .blog-card-pro, .tracker-panel, .section-header');
            targets.forEach(el => el.classList.add('reveal'));
            if (!('IntersectionObserver' in window)) {
                targets.forEach(el => el.classList.add('is-visible'));
                return;
            }
            const io = new IntersectionObserver(entries => {
                entries.forEach((e, i) => {
                    if (e.isIntersecting) {
                        const delay = (i % 4) * 80;
                        setTimeout(() => e.target.classList.add('is-visible'), delay);
                        io.unobserve(e.target);
                    }
                });
            }, { threshold: 0.12, rootMargin: '0px 0px -60px 0px' });
            targets.forEach(el => io.observe(el));
        })();

        // --- CLICK DISPATCH (no inline handlers: lets the page's Content
        // Security Policy forbid inline script, the main defence against XSS).
        // Elements declare data-act='[["fnName",["arg",...]], ...]'; "$event"
        // passes the click (with currentTarget = the element, as an inline
        // handler would see it). Only functions defined in this file can run.
        (function () {
            var builtins = {
                __scroll: function (id) { var el = document.getElementById(id); if (el) el.scrollIntoView({ behavior: 'smooth' }); },
                __hide: function (id) { var el = document.getElementById(id); if (el) el.style.display = 'none'; syncBodyScroll(); }
            };
            var allowed = { closeModal: closeModal, closeMenu: closeMenu, openPatientPortal: openPatientPortal,
                toggleMenu: toggleMenu, switchPortalTab: switchPortalTab, openTab: openTab, openModal: openModal,
                handleRegister: handleRegister, handleLogout: handleLogout, handleLogin: handleLogin,
                handleBookVisit: handleBookVisit, closePortal: closePortal };
            document.addEventListener('click', function (e) {
                var el = e.target.closest && e.target.closest('[data-act]');
                if (!el) return;
                var steps;
                try { steps = JSON.parse(el.getAttribute('data-act')); } catch (_) { return; }
                var ev = { target: e.target, currentTarget: el,
                    stopPropagation: function () { e.stopPropagation(); },
                    preventDefault: function () { e.preventDefault(); } };
                steps.forEach(function (st) {
                    var fn = builtins[st[0]] || allowed[st[0]];
                    if (typeof fn !== 'function') return;
                    fn.apply(null, (st[1] || []).map(function (x) { return x === '$event' ? ev : x; }));
                });
            }, true);   // capture: runs before the page's own document listeners
        })();
