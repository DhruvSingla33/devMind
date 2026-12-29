(function () {
  "use strict";
  var API = "/api/v1";
  var TOKEN_KEY = "aarambh_admin_token";
  var token = null;
  try { token = localStorage.getItem(TOKEN_KEY); } catch (e) {}

  // ---------- helpers ----------
  function $(id) { return document.getElementById(id); }
  function esc(s) {
    if (s === null || s === undefined) return "";
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function fmtDate(d) {
    if (!d) return '<span class="muted">—</span>';
    try { return new Date(d).toLocaleString(); } catch (e) { return esc(d); }
  }
  function money(n) {
    var v = Number(n || 0);
    return "₹" + v.toLocaleString("en-IN");
  }
  function pill(text, cls) { return '<span class="pill ' + cls + '">' + esc(text) + "</span>"; }
  // Current Aarambh Pro prices for the WhatsApp messages below. This is a
  // static admin file, so it can't import the server's constants. Keep it in
  // sync with src/constants/plans.js (PRO_PLANS) and coupons.js (COUPONS).
  var PRO_PRICING_MSG =
    "🎉 YEARLY SALE IS LIVE\n" +
    "Yearly: ❌₹699 ✅₹499 with code NEWYEAR2027\n" +
    "6 months: ₹399\n" +
    "Monthly: ₹99\n\n" +
    "https://aarambhstudy.in/";

  // Build a click-to-chat wa.me link (opens WhatsApp with a prefilled message).
  function waUrl(phone, text) {
    var digits = String(phone || "").replace(/\D/g, "");
    if (!digits) return null;
    if (digits.length === 10) digits = "91" + digits; // bare Indian 10-digit -> +91
    return "https://wa.me/" + digits + "?text=" + encodeURIComponent(text);
  }

  function api(path) {
    return fetch(API + path, { headers: { Authorization: "Bearer " + token } }).then(function (r) {
      if (r.status === 401 || r.status === 403) { doLogout(); throw new Error("Session expired or not authorized."); }
      return r.json().then(function (j) {
        if (!r.ok) throw new Error((j && j.message) || "Request failed");
        return j.data;
      });
    });
  }

  // ---------- auth ----------
  function submitLogin(e) {
    if (e && e.preventDefault) e.preventDefault();
    var btn = $("loginBtn"), msg = $("loginMsg");
    var email = $("email").value.trim();
    var password = $("password").value.trim();
    msg.textContent = "";
    if (!email || !password) { msg.textContent = "Enter both email and password."; return; }
    btn.disabled = true; btn.textContent = "Signing in…";
    fetch(API + "/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: email, password: password }),
    })
      .then(function (r) { return r.json().then(function (j) { return { ok: r.ok, j: j }; }); })
      .then(function (res) {
        if (!res.ok) throw new Error((res.j && res.j.message) || "Login failed");
        var data = res.j.data || {};
        if (!data.user || data.user.role !== "admin") {
          throw new Error("This account is not an admin. Access denied.");
        }
        token = data.accessToken;
        try { localStorage.setItem(TOKEN_KEY, token); } catch (e) {}
        showApp(data.user);
      })
      .catch(function (err) { msg.textContent = err.message; })
      .finally(function () { btn.disabled = false; btn.textContent = "Sign in"; });
  }
  // Attach to both the button click and Enter-key form submit, and never let
  // the form navigate (which would reload the page and wipe the inputs).
  $("loginBtn").addEventListener("click", submitLogin);
  $("loginForm").addEventListener("submit", function (e) { e.preventDefault(); submitLogin(e); });

  function doLogout() {
    token = null;
    try { localStorage.removeItem(TOKEN_KEY); } catch (e) {}
    $("app").classList.add("hidden");
    $("login").classList.remove("hidden");
  }
  $("logoutBtn").addEventListener("click", doLogout);

  function showApp(user) {
    $("login").classList.add("hidden");
    $("app").classList.remove("hidden");
    if (user) $("who").textContent = user.name + " · " + user.email;
    loadOverview();
    loadUsers();
    loadPayments();
    loadVisitors();
  }

  // ---------- tabs ----------
  var tabs = document.querySelectorAll(".tab");
  tabs.forEach(function (t) {
    t.addEventListener("click", function () {
      tabs.forEach(function (x) { x.classList.remove("active"); });
      t.classList.add("active");
      ["overview", "users", "payments", "visitors"].forEach(function (name) {
        $("view-" + name).classList.toggle("hidden", name !== t.dataset.tab);
      });
    });
  });

  // ---------- overview ----------
  function statCard(k, v, d) {
    return '<div class="card stat"><div class="k">' + esc(k) + '</div><div class="v">' + esc(v) +
      '</div>' + (d ? '<div class="d">' + esc(d) + "</div>" : "") + "</div>";
  }
  function chartHtml(series) {
    var max = 1;
    series.forEach(function (s) { if (s.count > max) max = s.count; });
    var bars = series.map(function (s) {
      var h = Math.round((s.count / max) * 90);
      var day = s.date.slice(5); // MM-DD
      return '<div class="col"><div class="cval">' + s.count + '</div>' +
        '<div class="bar ' + (s.count ? "" : "zero") + '" style="height:' + (s.count ? h : 2) + 'px"></div>' +
        '<div class="clabel">' + esc(day) + "</div></div>";
    }).join("");
    return '<div class="card"><div class="chart">' + bars + "</div></div>";
  }
  function modelTable(title, subtitle, rows) {
    var h = '<div class="section-title">' + esc(title) + "</div>";
    if (subtitle) {
      h += '<div class="muted" style="font-size:12.5px;margin:-6px 0 10px;max-width:760px">' + esc(subtitle) + "</div>";
    }
    if (!rows || !rows.length) {
      return h + '<div class="card" style="padding:16px;color:var(--muted)">No lab activity in this period.</div>';
    }
    var body = rows.map(function (m, i) {
      var people = m.users || 0;
      var finished = m.plays || 0;
      // finished === 0 => people opened the lab but nobody completed a full run.
      var finishedCell = finished === 0
        ? '<span class="pill created">0 finished</span>'
        : finished;
      // How deeply each person engages: average completed runs per person.
      var avgCell = finished === 0
        ? '<span class="muted">—</span>'
        : (finished / people).toFixed(1) + "×";
      return "<tr><td>" + (i + 1) + "</td><td>" + esc(m.name) + "</td><td>" +
        people + "</td><td>" + finishedCell + "</td><td>" + avgCell + "</td></tr>";
    }).join("");
    return h + '<div class="table-wrap"><table><thead><tr>' +
      "<th>#</th><th>Lab / activity</th><th>People</th><th>Times finished</th><th>Avg per person</th>" +
      "</tr></thead><tbody>" + body + "</tbody></table></div>";
  }
  // Re-renders both model tables (used on overview load and on period change).
  function renderModelTables(models) {
    models = models || {};
    $("m-tables").innerHTML =
      modelTable(
        "Most used labs",
        "Ranked by how many different students opened each lab. “People” = distinct users who opened it. “Times finished” = total completed runs across everyone.",
        models.top
      ) +
      modelTable(
        "Labs used by Pro (paying) users",
        "The same numbers, but counting only users on an active paid Pro plan — so you can see what your paying students actually use.",
        models.proUsers
      );
  }
  function loadModels(period) {
    $("m-tables").innerHTML = '<div class="center">Loading…</div>';
    api("/admin/dashboard/models?period=" + encodeURIComponent(period))
      .then(function (d) { renderModelTables(d); })
      .catch(function (e) { $("m-tables").innerHTML = '<div class="center">' + esc(e.message) + "</div>"; });
  }
  function loadOverview() {
    api("/admin/dashboard/overview").then(function (d) {
      var u = d.users, p = d.payments, e = d.engagement || {}, rt = p.revenueByType || {};
      var prov = u.byProvider || {};
      var html = '<div class="section-title" style="margin-top:0">Users</div><div class="grid">';
      html += statCard("Total users", u.total, u.students + " students · " + u.mentors + " mentors");
      html += statCard("Active Pro", u.proActive, u.free + " on free");
      html += statCard("New today", u.newToday, u.new7d + " in 7d · " + u.new30d + " in 30d");
      html += statCard("Active users", u.active7d, "7d · " + u.active30d + " in 30d (by last login)");
      html += statCard("Email verified", u.emailVerified, u.phoneVerified + " phone verified");
      html += statCard("Profiles completed", u.profilesCompleted || 0, "of " + u.students + " students");
      html += statCard("Admins", u.admins, "");
      html += statCard("By signup method",
        (prov.local || 0) + " / " + (prov.google || 0) + " / " + (prov.phone || 0),
        "email·pwd / google / phone");
      html += "</div>";

      var v = d.visitors || {};
      html += '<div class="section-title">Visitors (site traffic)</div><div class="grid">';
      html += statCard("Total visitors", v.total || 0, (v.newToday || 0) + " new today");
      html += statCard("Not signed up", v.anonymousTotal || 0, "visited but no account");
      html += statCard("New (not signed up) today", v.anonymousToday || 0, (v.anonymous7d || 0) + " in last 7 days");
      html += statCard("Signed up", v.converted || 0, (v.conversionRate || 0) + "% conversion");
      html += "</div>";
      html += '<div class="section-title">New visitors · last 14 days</div>';
      html += chartHtml(v.newVisitors14d || []);

      html += '<div class="section-title">New signups · last 14 days</div>';
      html += chartHtml(d.signups14d || []);

      html += '<div class="section-title">Payments</div><div class="grid">';
      html += statCard("Total revenue", money(p.totalRevenue), p.paidCount + " paid orders");
      html += statCard("Pro revenue", money((rt.pro || {}).revenue || 0), ((rt.pro || {}).count || 0) + " orders");
      html += statCard("Batch revenue", money((rt.batch || {}).revenue || 0), ((rt.batch || {}).count || 0) + " orders");
      html += statCard("Paid today", p.paidToday, p.paid7d + " in last 7 days");
      html += statCard("Failed", p.failedCount, "");
      html += statCard("Pending", p.pendingCount, "created, not paid");
      html += "</div>";

      html += '<div class="section-title">Engagement</div><div class="grid">';
      html += statCard("Test attempts", e.testAttemptsTotal || 0, (e.testAttemptsCompleted || 0) + " completed");
      html += statCard("Doubts asked", e.doubtsTotal || 0, (e.doubtsPending || 0) + " pending · " + (e.doubtsResolved || 0) + " resolved");
      html += statCard("Enrollments", e.enrollmentsTotal || 0, (e.enrollmentsPaid || 0) + " paid");
      html += statCard("Mentor bookings", e.mentorBookings || 0, "");
      html += statCard("3D model plays", e.modelPlays || 0, "");
      html += "</div>";

      html += '<div class="section-title">Lab / model usage</div>';
      html += '<div class="muted" style="font-size:13px;margin:-6px 0 14px;max-width:760px">' +
        'Each row below is one interactive lab on the site (Diagnose the Patient, ABG Lab, ECG Lab, and so on). ' +
        '<b>People</b> = how many different students opened that lab. <b>Times finished</b> = how many full runs were completed. ' +
        'A lab that shows people but <b>“0 finished”</b> means students started it but nobody completed a run yet — worth a look.' +
        "</div>";
      html += '<div style="margin-bottom:12px"><label style="margin:0 8px 0 0;color:var(--muted);font-size:13px">Period</label>' +
        '<select id="m-period" style="width:auto;display:inline-block;min-width:150px">' +
        '<option value="all">All time</option><option value="today">Today</option>' +
        '<option value="7d">Last 7 days</option><option value="30d">Last 30 days</option></select></div>';
      html += '<div id="m-tables"></div>';

      $("ovBody").innerHTML = html;

      renderModelTables(d.models);
      var mp = $("m-period");
      if (mp) mp.addEventListener("change", function () { loadModels(this.value); });
    }).catch(function (e) { $("ovBody").innerHTML = '<div class="center">' + esc(e.message) + "</div>"; });
  }

  // ---------- users ----------
  // Labels for the "Complete your profile" answers (keys match the backend's
  // USER_TYPES / YEARS_OF_STUDY in src/constants/app.constants.js).
  var USER_TYPE_LABELS = {
    medical_student: "Medical Student (MBBS/MD)", nursing_student: "Nursing Student",
    doctor: "Doctor / Medical Professional", allied_health: "Allied Health Student", other: "Other",
  };
  var YEAR_LABELS = {
    "1st": "1st Year", "2nd": "2nd Year", "3rd": "3rd Year", "4th": "4th Year", "5th": "5th Year",
    internship: "Internship", postgraduate: "Postgraduate", na: "Not Applicable",
  };
  function userTypeLabel(u) { return u.userType ? (USER_TYPE_LABELS[u.userType] || u.userType) : ""; }
  function yearLabel(u) { return u.yearOfStudy ? (YEAR_LABELS[u.yearOfStudy] || u.yearOfStudy) : ""; }
  function orDash(v) { return v ? esc(v) : '<span class="muted">—</span>'; }
  var uPage = 1;
  function userQuery() {
    var q = "?page=" + uPage + "&limit=20";
    var map = { search: "u-search", role: "u-role", plan: "u-plan", authProvider: "u-auth",
      profile: "u-profile", userType: "u-type", yearOfStudy: "u-year",
      verified: "u-verified", from: "u-from", to: "u-to" };
    Object.keys(map).forEach(function (key) {
      var v = $(map[key]).value.trim();
      if (v) q += "&" + key + "=" + encodeURIComponent(v);
    });
    return q;
  }
  var lastUsers = [];
  function loadUsers() {
    var tb = $("u-table").querySelector("tbody");
    tb.innerHTML = '<tr><td colspan="13" class="center">Loading…</td></tr>';
    api("/admin/dashboard/users" + userQuery()).then(function (d) {
      lastUsers = d.items || [];
      if (!d.items.length) { tb.innerHTML = '<tr><td colspan="13" class="center">No users match these filters.</td></tr>'; }
      else {
        tb.innerHTML = d.items.map(function (u) {
          var planCls = u.plan === "pro" ? "pro" : "free";
          var ver = u.isEmailVerified ? pill("yes", "yes") : pill("no", "no");
          // Manual Pro-plan upsell on WhatsApp. Offered only to non-pro users
          // who have a phone number; opens WhatsApp with the message prefilled.
          var proWa = "";
          if (u.plan !== "pro" && u.phone) {
            var uwa = waUrl(u.phone,
              "Hi " + (u.name || "there") + ", welcome to Aarambh Study! 🎉\n\n" +
              "Upgrade to Aarambh Pro to unlock everything.\n\n" +
              PRO_PRICING_MSG);
            if (uwa) proWa = ' <a class="row-btn" style="text-decoration:none" href="' + uwa + '" target="_blank" rel="noopener">WhatsApp</a>';
          }
          return "<tr>" +
            "<td>" + esc(u.name) + "</td>" +
            "<td>" + (u.email ? esc(u.email) : '<span class="muted">—</span>') + "</td>" +
            "<td>" + (u.phone ? esc(u.phone) : '<span class="muted">—</span>') + "</td>" +
            "<td>" + orDash(userTypeLabel(u)) + "</td>" +
            "<td>" + orDash(yearLabel(u)) + "</td>" +
            "<td>" + orDash(u.country) + "</td>" +
            "<td>" + pill(u.role, u.role) + "</td>" +
            "<td>" + pill(u.plan || "free", planCls) + "</td>" +
            "<td>" + esc(u.authProvider) + "</td>" +
            "<td>" + ver + "</td>" +
            "<td>" + fmtDate(u.createdAt) + "</td>" +
            "<td>" + fmtDate(u.lastLoginAt) + "</td>" +
            '<td><button class="row-btn" data-id="' + esc(u._id) + '">View</button>' + proWa + '</td>' +
            "</tr>";
        }).join("");
      }
      $("u-count").textContent = d.total + " users";
      $("u-page").textContent = "Page " + d.page + " / " + d.pages;
      $("u-prev").disabled = d.page <= 1;
      $("u-next").disabled = d.page >= d.pages;
    }).catch(function (e) { tb.innerHTML = '<tr><td colspan="13" class="center">' + esc(e.message) + "</td></tr>"; });
  }
  // Delegated handler for the per-row "View" buttons.
  $("u-table").addEventListener("click", function (e) {
    var btn = e.target.closest(".row-btn");
    if (btn && btn.dataset.id) openUserDetail(btn.dataset.id);
  });
  $("u-apply").addEventListener("click", function () { uPage = 1; loadUsers(); });
  $("u-reset").addEventListener("click", function () {
    ["u-search", "u-role", "u-plan", "u-auth", "u-profile", "u-type", "u-year", "u-verified", "u-from", "u-to"].forEach(function (id) { $(id).value = ""; });
    uPage = 1; loadUsers();
  });
  $("u-search").addEventListener("keydown", function (e) { if (e.key === "Enter") { uPage = 1; loadUsers(); } });
  $("u-prev").addEventListener("click", function () { if (uPage > 1) { uPage--; loadUsers(); } });
  $("u-next").addEventListener("click", function () { uPage++; loadUsers(); });

  // ---------- payments ----------
  var pPage = 1;
  function payQuery() {
    var q = "?page=" + pPage + "&limit=20";
    var map = { search: "p-search", status: "p-status", type: "p-type", method: "p-method", from: "p-from", to: "p-to" };
    Object.keys(map).forEach(function (key) {
      var v = $(map[key]).value.trim();
      if (v) q += "&" + key + "=" + encodeURIComponent(v);
    });
    return q;
  }
  var lastPayments = [];
  function loadPayments() {
    var tb = $("p-table").querySelector("tbody");
    tb.innerHTML = '<tr><td colspan="10" class="center">Loading…</td></tr>';
    api("/admin/dashboard/payments" + payQuery()).then(function (d) {
      lastPayments = d.items || [];
      $("p-revenue").textContent = "Revenue (filtered, paid): " + money(d.filteredRevenue);
      if (!d.items.length) { tb.innerHTML = '<tr><td colspan="10" class="center">No payments match these filters.</td></tr>'; }
      else {
        tb.innerHTML = d.items.map(function (p) {
          var user = p.user || {};
          var item = p.type === "batch" ? (p.batch && p.batch.title ? p.batch.title : "Batch")
            : ("Pro" + (p.plan ? " (" + p.plan + ")" : ""));
          // Only abandoned orders (created, not paid) get a WhatsApp reminder.
          var remind = '<span class="muted">—</span>';
          if (p.status === "created") {
            var phone = user.phone || p.contact || "";
            var firstName = (user.name || "").trim().split(/\s+/)[0];
            var wa = waUrl(phone,
              "Hi " + (firstName || "there") + ",\n\n" +
              "I am Mukul Singla, founder of Aarambh study.\n" +
              "You created payment for aarambh pro subscription, but didn't complete.\n\n" +
              "Is there was any problem related to payment, then let me know, I will help you.\n\n" +
              "And also...\n" +
              PRO_PRICING_MSG);
            remind = wa
              ? '<a class="row-btn" style="text-decoration:none" href="' + wa + '" target="_blank" rel="noopener">WhatsApp</a>'
              : '<span class="muted">no phone</span>';
          }
          return "<tr>" +
            "<td>" + fmtDate(p.createdAt) + "</td>" +
            "<td>" + (user.name ? esc(user.name) : '<span class="muted">—</span>') + "</td>" +
            "<td>" + esc(user.email || p.email || "") + "</td>" +
            "<td>" + esc(p.type) + "</td>" +
            "<td>" + esc(item) + "</td>" +
            "<td>" + money(p.amount) + "</td>" +
            "<td>" + (p.method ? esc(p.method) : '<span class="muted">—</span>') + "</td>" +
            "<td>" + pill(p.status, p.status) + "</td>" +
            '<td class="muted">' + esc(p.razorpayOrderId || "") + "</td>" +
            "<td>" + remind + "</td>" +
            "</tr>";
        }).join("");
      }
      $("p-count").textContent = d.total + " payments";
      $("p-page").textContent = "Page " + d.page + " / " + d.pages;
      $("p-prev").disabled = d.page <= 1;
      $("p-next").disabled = d.page >= d.pages;
    }).catch(function (e) { tb.innerHTML = '<tr><td colspan="10" class="center">' + esc(e.message) + "</td></tr>"; });
  }
  $("p-apply").addEventListener("click", function () { pPage = 1; loadPayments(); });
  $("p-reset").addEventListener("click", function () {
    ["p-search", "p-status", "p-type", "p-method", "p-from", "p-to"].forEach(function (id) { $(id).value = ""; });
    pPage = 1; loadPayments();
  });
  $("p-search").addEventListener("keydown", function (e) { if (e.key === "Enter") { pPage = 1; loadPayments(); } });
  $("p-prev").addEventListener("click", function () { if (pPage > 1) { pPage--; loadPayments(); } });
  $("p-next").addEventListener("click", function () { pPage++; loadPayments(); });

  // ---------- visitors ----------
  var vPage = 1;
  var lastVisitors = [];
  function visitorQuery() {
    var q = "?page=" + vPage + "&limit=20";
    var map = { search: "v-search", converted: "v-converted", from: "v-from", to: "v-to" };
    Object.keys(map).forEach(function (key) {
      var val = $(map[key]).value.trim();
      if (val) q += "&" + key + "=" + encodeURIComponent(val);
    });
    return q;
  }
  function loadVisitors() {
    var tb = $("v-table").querySelector("tbody");
    tb.innerHTML = '<tr><td colspan="7" class="center">Loading…</td></tr>';
    api("/admin/dashboard/visitors" + visitorQuery()).then(function (d) {
      lastVisitors = d.items || [];
      if (!d.items.length) { tb.innerHTML = '<tr><td colspan="7" class="center">No visitors tracked yet.</td></tr>'; }
      else {
        tb.innerHTML = d.items.map(function (v) {
          var acct = v.user ? esc(v.user.name || v.user.email || "account") : '<span class="muted">—</span>';
          var signed = v.user ? pill("yes", "yes") : pill("no", "no");
          var vid = String(v.visitorId || "");
          return "<tr>" +
            '<td class="muted" title="' + esc(vid) + '">' + esc(vid.slice(0, 10)) + "…</td>" +
            "<td>" + fmtDate(v.firstSeenAt) + "</td>" +
            "<td>" + fmtDate(v.lastSeenAt) + "</td>" +
            "<td>" + (v.visits || 1) + "</td>" +
            "<td>" + signed + "</td>" +
            "<td>" + acct + "</td>" +
            "<td>" + (v.lastPath ? esc(v.lastPath) : '<span class="muted">—</span>') + "</td>" +
            "</tr>";
        }).join("");
      }
      $("v-count").textContent = d.total + " visitors";
      $("v-page").textContent = "Page " + d.page + " / " + d.pages;
      $("v-prev").disabled = d.page <= 1;
      $("v-next").disabled = d.page >= d.pages;
    }).catch(function (e) { tb.innerHTML = '<tr><td colspan="7" class="center">' + esc(e.message) + "</td></tr>"; });
  }
  $("v-apply").addEventListener("click", function () { vPage = 1; loadVisitors(); });
  $("v-reset").addEventListener("click", function () {
    ["v-search", "v-converted", "v-from", "v-to"].forEach(function (id) { $(id).value = ""; });
    vPage = 1; loadVisitors();
  });
  $("v-search").addEventListener("keydown", function (e) { if (e.key === "Enter") { vPage = 1; loadVisitors(); } });
  $("v-prev").addEventListener("click", function () { if (vPage > 1) { vPage--; loadVisitors(); } });
  $("v-next").addEventListener("click", function () { vPage++; loadVisitors(); });

  // ---------- user detail modal ----------
  function box(k, v) { return '<div class="box"><div class="k">' + esc(k) + '</div><div class="v">' + esc(v) + "</div></div>"; }
  function openModal() { $("modal").classList.remove("hidden"); }
  function closeModal() { $("modal").classList.add("hidden"); }
  $("modal-close").addEventListener("click", closeModal);
  $("modal-backdrop").addEventListener("click", closeModal);

  function openUserDetail(id) {
    $("modal-title").textContent = "User";
    $("modal-body").className = "modal-body center";
    $("modal-body").innerHTML = "Loading…";
    openModal();
    api("/admin/dashboard/users/" + encodeURIComponent(id)).then(function (d) {
      var u = d.user, t = d.totals, s = d.streak;
      $("modal-title").textContent = u.name || "User";
      var h = '<div class="kv">';
      h += box("Email", u.email || "—");
      h += box("Phone", u.phone || "—");
      h += box("Role", u.role);
      h += box("Plan", (u.plan || "free"));
      h += box("Signed up", u.createdAt ? new Date(u.createdAt).toLocaleDateString() : "—");
      h += box("Last login", u.lastLoginAt ? new Date(u.lastLoginAt).toLocaleString() : "—");
      h += "</div>";
      h += '<div class="section-title">Profile details</div><div class="kv">';
      h += box("Describes them", userTypeLabel(u) || "—");
      h += box("Year of study", yearLabel(u) || "—");
      h += box("Country", u.country || "—");
      h += box("Profile completed", u.profileCompletedAt ? new Date(u.profileCompletedAt).toLocaleString() : "Not yet");
      h += "</div>";
      h += '<div class="section-title">Activity</div><div class="kv">';
      h += box("Total paid", money(t.totalPaid));
      h += box("Payments", t.payments);
      h += box("Enrollments", t.enrollments);
      h += box("Test attempts", t.testAttempts + " (" + t.testCompleted + " done)");
      h += box("Doubts", t.doubts);
      h += box("Mentor bookings", t.bookings);
      h += box("3D model plays", t.modelPlays);
      h += box("Streak", s ? (s.current + "d · today " + s.todayMcqCount + " MCQ") : "—");
      h += "</div>";
      if (d.payments && d.payments.length) {
        h += '<div class="section-title">Recent payments</div><div class="table-wrap"><table><thead><tr><th>Date</th><th>Type</th><th>Amount</th><th>Status</th></tr></thead><tbody>';
        h += d.payments.map(function (p) {
          return "<tr><td>" + fmtDate(p.createdAt) + "</td><td>" + esc(p.type) + "</td><td>" +
            money(p.amount) + "</td><td>" + pill(p.status, p.status) + "</td></tr>";
        }).join("");
        h += "</tbody></table></div>";
      }
      $("modal-body").className = "modal-body";
      $("modal-body").innerHTML = h;
    }).catch(function (e) {
      $("modal-body").className = "modal-body center";
      $("modal-body").innerHTML = esc(e.message);
    });
  }

  // ---------- CSV export (current page) ----------
  function downloadCsv(filename, headers, rows) {
    var cell = function (v) {
      var s = v === null || v === undefined ? "" : String(v);
      return '"' + s.replace(/"/g, '""') + '"';
    };
    var csv = headers.map(cell).join(",") + "\n" +
      rows.map(function (r) { return r.map(cell).join(","); }).join("\n");
    var blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url; a.download = filename;
    document.body.appendChild(a); a.click();
    document.body.removeChild(a); URL.revokeObjectURL(url);
  }
  $("u-export").addEventListener("click", function () {
    if (!lastUsers.length) return;
    downloadCsv("users.csv",
      ["Name", "Email", "Phone", "Describes", "YearOfStudy", "Country", "ProfileCompleted",
        "Role", "Plan", "Auth", "EmailVerified", "SignedUp", "LastLogin"],
      lastUsers.map(function (u) {
        return [u.name, u.email || "", u.phone || "", userTypeLabel(u), yearLabel(u), u.country || "",
          u.profileCompletedAt || "", u.role, u.plan || "free", u.authProvider,
          u.isEmailVerified ? "yes" : "no", u.createdAt || "", u.lastLoginAt || ""];
      }));
  });
  $("p-export").addEventListener("click", function () {
    if (!lastPayments.length) return;
    downloadCsv("payments.csv",
      ["Date", "User", "Email", "Type", "Amount", "Method", "Status", "OrderId"],
      lastPayments.map(function (p) {
        var u = p.user || {};
        return [p.createdAt || "", u.name || "", u.email || p.email || "", p.type, p.amount,
          p.method || "", p.status, p.razorpayOrderId || ""];
      }));
  });
  $("v-export").addEventListener("click", function () {
    if (!lastVisitors.length) return;
    downloadCsv("visitors.csv",
      ["VisitorId", "FirstSeen", "LastSeen", "Visits", "SignedUp", "Account", "LastPath", "Device"],
      lastVisitors.map(function (v) {
        var u = v.user || {};
        return [v.visitorId, v.firstSeenAt || "", v.lastSeenAt || "", v.visits || 1,
          v.user ? "yes" : "no", u.email || u.name || "", v.lastPath || "", v.userAgent || ""];
      }));
  });

  // ---------- boot: if we already have a token, try to use it ----------
  if (token) {
    api("/admin/dashboard/overview").then(function () {
      $("login").classList.add("hidden");
      $("app").classList.remove("hidden");
      loadOverview(); loadUsers(); loadPayments(); loadVisitors();
    }).catch(function () { doLogout(); });
  }
})();
