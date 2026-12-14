// fills the hevy card from hevy.json (a github action updates that file daily)
function daysAgo(dateString) {
  const days = Math.floor((Date.now() - new Date(dateString)) / 86400000);
  if (days <= 0) return "today";
  if (days === 1) return "yesterday";
  return days + "d ago";
}

const recentBox = document.getElementById("hevy-recent");

if (recentBox) {
  fetch("hevy.json")
    .then((res) => res.json())
    .then((data) => {
      document.getElementById("hevy-total").textContent = data.workout_count;
      document.getElementById("hevy-week").textContent = data.this_week;
      document.getElementById("hevy-streak").textContent = data.streak_weeks;
      document.getElementById("hevy-updated").textContent = "from hevy | updated " + daysAgo(data.updated);

      recentBox.innerHTML = "";
      data.recent.forEach((w) => {
        const row = document.createElement("div");
        row.className = "workout";
        row.innerHTML = "<div><b></b><span></span></div><small></small>";
        row.querySelector("b").textContent = w.title.toLowerCase();
        row.querySelector("span").textContent = w.exercises + " exercises | " + w.minutes + " min";
        row.querySelector("small").textContent = daysAgo(w.date);
        recentBox.appendChild(row);
      });
    })
    .catch(() => {
      recentBox.innerHTML = '<div class="workout"><div><b>stats load once the site is online</b><span>see the readme</span></div></div>';
    });
}

// fills the brawl stars card from brawl.json (a github action updates it every few hours)
function timeAgo(dateString) {
  const mins = Math.floor((Date.now() - new Date(dateString)) / 60000);
  if (mins < 60) return Math.max(mins, 1) + "m ago";
  if (mins < 1440) return Math.floor(mins / 60) + "h ago";
  return Math.floor(mins / 1440) + "d ago";
}

// puts the animated rank icon next to the rank name, e.g. "legendary i" -> images/ranks/legendary.webp
function showRank(id, name) {
  const el = document.getElementById(id);
  if (!name) { el.textContent = "-"; return; }
  const tier = name.split(" ")[0];
  el.innerHTML = '<img class="rank-icon" alt=""><span></span>';
  el.querySelector("img").src = "images/ranks/" + tier + ".webp";
  el.querySelector("img").alt = tier + " rank icon";
  el.querySelector("span").textContent = name;
}

const battleBox = document.getElementById("brawl-battles");

if (battleBox) {
  fetch("brawl.json")
    .then((res) => res.json())
    .then((data) => {
      document.getElementById("brawl-trophies").textContent = data.trophies.toLocaleString();
      document.getElementById("brawl-best").textContent = data.highest_trophies.toLocaleString();
      document.getElementById("brawl-updated").textContent = "from brawl stars | updated " + timeAgo(data.updated);

      // the api may not give ranked info, so hide those boxes if it's missing
      if (data.rank == null && data.peak_rank == null) {
        document.querySelectorAll(".brawl-rank").forEach((el) => el.remove());
        document.querySelector(".stats.four").style.gridTemplateColumns = "1fr 1fr";
      } else {
        showRank("brawl-rank", data.rank);
        showRank("brawl-peak", data.peak_rank);
      }

      battleBox.innerHTML = "";
      data.battles.forEach((b) => {
        const row = document.createElement("div");
        row.className = "workout";
        row.innerHTML = "<div><b></b><span></span></div><small><em></em><i></i></small>";
        row.querySelector("b").textContent = b.mode;
        row.querySelector("span").textContent = b.brawler + " | " + b.map;
        const res = row.querySelector("em");
        const change = b.trophy_change == null ? "" : " " + (b.trophy_change > 0 ? "+" : "") + b.trophy_change;
        res.textContent = b.result + change;
        res.className = b.result === "win" || b.trophy_change > 0 ? "win" : b.result === "loss" || b.trophy_change < 0 ? "loss" : "";
        row.querySelector("i").textContent = " | " + timeAgo(b.time);
        battleBox.appendChild(row);
      });
    })
    .catch(() => {
      battleBox.innerHTML = '<div class="workout"><div><b>stats load once the site is online</b><span>see the readme</span></div></div>';
    });
}

// pill tabs that swap a chart (used on the cofair page)
document.querySelectorAll("[data-tabs]").forEach((tabs) => {
  const block = tabs.parentElement;
  const img = block.querySelector("[data-tab-img]");
  const cap = block.querySelector("[data-tab-cap]");
  tabs.querySelectorAll(".tab").forEach((btn) => {
    btn.addEventListener("click", () => {
      tabs.querySelectorAll(".tab").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      img.src = btn.dataset.src;
      img.alt = btn.dataset.alt;
      cap.textContent = btn.dataset.cap;
    });
  });
});

// click a chart to see it full screen
const zoomables = document.querySelectorAll(".frame.plot img");
if (zoomables.length) {
  const box = document.createElement("div");
  box.className = "lightbox";
  box.innerHTML = '<button class="lightbox-close" aria-label="close">&times;</button><img alt="">';
  document.body.appendChild(box);
  const big = box.querySelector("img");
  const close = () => box.classList.remove("open");
  zoomables.forEach((img) => {
    img.classList.add("zoomable");
    img.addEventListener("click", () => {
      big.src = img.src;
      big.alt = img.alt;
      box.classList.add("open");
    });
  });
  box.addEventListener("click", close);
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") close(); });
}
