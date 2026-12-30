const B = window.BOOKS,
  T = window.TEXT;
const $ = (i) => document.getElementById(i),
  SOON = "በቅርቡ";
let b = B[0],
  c = 1,
  pickB = b,
  size = innerWidth < 600 ? 20 : 24,
  old = false;
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
function show() {
  location.hash = b.id + "-" + c;
  try {
    localStorage.last = b.id + "-" + c;
  } catch (e) {}
  $("pick").textContent = $("title").textContent = b.name + " " + c + " ▾";
  const vs = (T[b.id] || {})[c];
  $("view").innerHTML =
    "<h1><span>ምዕራፍ " +
    c +
    "</span></h1>" +
    (vs
      ? vs
          .map(
            (v) =>
              (v.h || []).map((h) => "<h2>" + esc(h) + "</h2>").join("") +
              '<p><sup data-c="' +
              c +
              '">' +
              v.v +
              "</sup>" +
              esc(v.text) +
              "</p>",
          )
          .join("")
      : "<p>" + SOON + " (coming soon)</p>") +
    '<div class="row"><button id="prev">‹ Previous</button><button id="next">Next ›</button></div>';
  $("prev").onclick = () => step(-1);
  $("next").onclick = () => step(1);
  document.querySelector("main").scrollTop = 0;
}
function step(d) {
  let i = B.indexOf(b);
  c += d;
  if (c < 1) {
    if (!i) {
      c = 1;
      return;
    }
    b = B[i - 1];
    c = b.chapters;
  } else if (c > b.chapters) {
    if (i == B.length - 1) {
      c--;
      return;
    }
    b = B[i + 1];
    c = 1;
  }
  show();
}
function btn(box, text, cls, fn) {
  const e = document.createElement("button");
  e.textContent = text;
  e.className = cls;
  e.onclick = fn;
  $(box).append(e);
}
function lists() {
  $("books").innerHTML = $("chs").innerHTML = "";
  $("ot").className = old ? "sel" : "";
  $("nt").className = old ? "" : "sel";
  if (old) {
    $("books").innerHTML =
      '<p style="padding:16px">' + SOON + " (coming soon)</p>";
    return;
  }
  B.filter(
    (x) =>
      x.name.includes($("q").value) ||
      x.id.includes($("q").value.toLowerCase()),
  ).forEach((x) =>
    btn(
      "books",
      x.name + "  (" + x.available.length + "/" + x.chapters + ")",
      (x == pickB ? "sel" : "") + (x.available.length ? "" : " soon"),
      () => {
        pickB = x;
        lists();
      },
    ),
  );
  for (let n = 1; n <= pickB.chapters; n++)
    btn(
      "chs",
      n,
      (pickB == b && n == c ? "sel" : "") +
        (pickB.available.includes(n) ? "" : " soon"),
      () => {
        b = pickB;
        c = n;
        $("drawer").className = "";
        show();
      },
    );
}
$("menu").onclick = $("pick").onclick = () => {
  pickB = b;
  old = false;
  lists();
  $("drawer").className = "open";
};
$("close").onclick = () => ($("drawer").className = "");
addEventListener("keydown", (e) => {
  if (e.key == "Escape") $("drawer").className = "";
});
$("ot").onclick = () => {
  old = true;
  lists();
};
$("nt").onclick = () => {
  old = false;
  lists();
};
const zoom = (d) => {
  size = Math.min(34, Math.max(15, size + d));
  $("view").style.setProperty("--fs", size + "px");
};
function load(h) {
  const [i, n] = h.split("-"),
    x = B.find((y) => y.id == i);
  if (x && n >= 1 && n <= x.chapters) {
    b = x;
    c = +n;
  }
}
let s = "";
try {
  s = localStorage.last || "";
} catch (e) {}
load(location.hash.slice(1) || s);
show();
addEventListener("hashchange", () => {
  if (location.hash.slice(1) != b.id + "-" + c) {
    load(location.hash.slice(1));
    show();
  }
});
$("q").oninput = lists;
$("lp").onclick = () => step(-1);
$("ln").onclick = () => step(1);
const tabs = document.querySelectorAll("nav button");
const mark = (n) =>
  tabs.forEach((x) => (x.className = x.textContent == n ? "on" : ""));
tabs.forEach(
  (t) =>
    (t.onclick = () => {
      const n = t.textContent;
      if (n == "Books") {
        $("menu").onclick();
        return;
      }
      mark(n);
      if (n == "Bible") {
        show();
        return;
      }
      $("view").innerHTML =
        '<h2>Settings</h2><p>Text size <button id="minus" aria-label="Smaller text">A−</button><button id="plus" aria-label="Larger text">A+</button></p>';
      $("minus").onclick = () => zoom(-2);
      $("plus").onclick = () => zoom(2);
    }),
);
new MutationObserver(() => {
  if ($("view").querySelector("h1")) mark("Bible");
}).observe($("view"), { childList: true });
function hide() {
  $("res").hidden = true;
}
function go(x, n, v) {
  b = x;
  c = n;
  hide();
  $("s").value = "";
  $("s").blur();
  show();
  if (v)
    [...document.querySelectorAll("article sup")]
      .find((e) => e.textContent == v)
      ?.parentNode.scrollIntoView({ block: "center" });
}
function find() {
  const q = $("s").value.trim().toLowerCase(),
    R = $("res");
  R.innerHTML = "";
  R.hidden = !q;
  if (!q) return;
  const add = (title, html, fn) => {
    const e = document.createElement("button");
    e.innerHTML = "<b>" + esc(title) + "</b>" + html;
    e.onclick = fn;
    R.append(e);
  };
  const m = q.match(/^(.*?)\s*(\d*)$/),
    name = m[1],
    num = +m[2];
  if (name)
    B.filter((x) => x.name.includes(name) || x.id.startsWith(name))
      .slice(0, 6)
      .forEach((x) => {
        const n = num >= 1 && num <= x.chapters ? num : x.available[0] || 1;
        add(
          x.name + " " + n,
          x.available.includes(n) ? "" : "<span>" + SOON + "</span>",
          () => go(x, n),
        );
      });
  let count = 0;
  if (q.length > 1)
    B.forEach((x) =>
      Object.entries(T[x.id] || {}).forEach(([n, vs]) =>
        vs.forEach((v) => {
          const i = v.text.toLowerCase().indexOf(q);
          if (i < 0 || count >= 30) return;
          count++;
          const from = Math.max(0, i - 30);
          add(
            x.name + " " + n + ":" + v.v,
            "<span>" +
              (from ? "…" : "") +
              esc(v.text.slice(from, i)) +
              "<mark>" +
              esc(v.text.slice(i, i + q.length)) +
              "</mark>" +
              esc(v.text.slice(i + q.length, i + q.length + 50)) +
              "</span>",
            () => go(x, +n, v.v),
          );
        }),
      ),
    );
  if (!R.children.length) R.innerHTML = "<p>No results</p>";
}
$("s").oninput = $("s").onfocus = find;
$("s").onkeydown = (e) => {
  if (e.key == "Enter") $("res").querySelector("button")?.click();
  if (e.key == "Escape") {
    hide();
    $("s").blur();
  }
};
addEventListener("pointerdown", (e) => {
  if (!e.target.closest("#res,#sbox")) hide();
});
