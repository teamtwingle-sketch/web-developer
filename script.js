const header = document.querySelector("header");
const menu = header.querySelector("button");
const nav = header.querySelector("nav");
const links = [...nav.querySelectorAll("a")];
const sections = [...document.querySelectorAll("main > section")];

function toggleMenu(open) {
  menu.setAttribute("aria-expanded", String(open));
  nav.classList.toggle("open", open);
}

menu.addEventListener("click", () => toggleMenu(!nav.classList.contains("open")));
document.addEventListener("click", (event) => {
  if (!menu.contains(event.target)) toggleMenu(false);
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && nav.classList.contains("open")) {
    toggleMenu(false);
    menu.focus();
  }
});
header.addEventListener("focusout", (event) => {
  if (event.relatedTarget && !header.contains(event.relatedTarget)) toggleMenu(false);
});
window.matchMedia("(max-width:760px)").addEventListener("change", () => toggleMenu(false));

function openLinkedService() {
  const service = document.getElementById(location.hash.slice(1));
  if (service?.matches("#services details")) service.open = true;
}
window.addEventListener("hashchange", openLinkedService);
openLinkedService();

function updateHeader() {
  header.classList.toggle("scrolled", window.scrollY > 5);
  const active = sections.findLast(
    (section) => section.getBoundingClientRect().top <= header.offsetHeight + 80,
  );
  for (const link of links) {
    if (link.hash === "#" + active?.id) link.setAttribute("aria-current", "location");
    else link.removeAttribute("aria-current");
  }
}

window.addEventListener("scroll", updateHeader, { passive: true });
window.addEventListener("resize", updateHeader);
updateHeader();

const form = document.querySelector("form");
for (const link of document.querySelectorAll("[data-service]")) {
  link.addEventListener("click", () => {
    form.elements.service.value = link.dataset.service;
  });
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const data = new FormData(form);
  const message = [
    "Hi Adarsh, I’m " + data.get("name").trim() + ".",
    data.get("service") === "Not sure yet"
      ? "Could you help me choose a service?"
      : "I’d like to discuss " + data.get("service") + ".",
    data.get("text").trim(),
  ]
    .filter(Boolean)
    .join("\n");
  const target = new URL(form.action);
  target.searchParams.set("text", message);
  window.location.assign(target);
});

const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

// Track the stationary wrapper so the card's movement doesn't move its hit area.
for (const plan of document.querySelectorAll(".plan")) {
  function resetCard() {
    plan.classList.remove("tracking", "pressed");
    plan.style.removeProperty("--rx");
    plan.style.removeProperty("--ry");
  }

  plan.addEventListener("pointermove", (event) => {
    if (reducedMotion.matches || event.pointerType !== "mouse") return;
    const bounds = plan.getBoundingClientRect();
    const x = (event.clientX - bounds.left) / bounds.width - 0.5;
    const y = (event.clientY - bounds.top) / bounds.height - 0.5;
    plan.style.setProperty("--rx", `${-6 * y}deg`);
    plan.style.setProperty("--ry", `${8 * x}deg`);
    plan.classList.add("tracking");
  });

  plan.addEventListener("pointerdown", () => plan.classList.add("pressed"));
  plan.addEventListener("pointerup", () => plan.classList.remove("pressed"));
  plan.addEventListener("pointerleave", resetCard);
  plan.addEventListener("pointercancel", resetCard);
  reducedMotion.addEventListener("change", resetCard);
}

async function rollPrice(price) {
  if (reducedMotion.matches || !price.animate) return;

  // Keep the real price accessible while a decorative copy rolls into place.
  const value = document.createElement("span");
  value.textContent = price.textContent;
  value.style.opacity = "0";
  const roll = document.createElement("span");
  roll.className = "price-roll";
  roll.setAttribute("aria-hidden", "true");
  const animations = [];
  const delay = parseFloat(getComputedStyle(price).getPropertyValue("--plan-delay")) || 0;
  price.replaceChildren(value, roll);

  for (const character of value.textContent) {
    if (!/\d/.test(character)) {
      roll.append(character);
      continue;
    }
    const column = document.createElement("span");
    const digit = document.createElement("span");
    const end = Number(character);
    // Size each column to its final digit so the price doesn't shift at the end.
    column.dataset.final = character;
    digit.textContent = Array.from({ length: end + 1 }, (_, i) => i).join("\n");
    column.append(digit);
    roll.append(column);
    animations.push(digit.animate(
      [{ transform: "translateY(0)" }, { transform: `translateY(-${end * 100}%)` }],
      { duration: 720, delay: delay + animations.length * 55, easing: "cubic-bezier(.2,.65,.25,1)", fill: "both" },
    ));
  }

  const finish = () => animations.forEach(animation => animation.finish());
  reducedMotion.addEventListener("change", finish);
  await Promise.allSettled(animations.map(animation => animation.finished));
  reducedMotion.removeEventListener("change", finish);
  price.textContent = value.textContent;
}

if ("IntersectionObserver" in window) {
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          if (entry.target.matches(".price")) rollPrice(entry.target);
          else entry.target.classList.add("reveal");
          observer.unobserve(entry.target);
        }
      }
    },
    { rootMargin: "0px 0px -30px" },
  );
  document.querySelectorAll(".section > :not(.plans), .plan, .price").forEach(element => observer.observe(element));
}

function setupFlight(flight) {
  const route = flight.querySelector("#route");
  const trace = flight.querySelector("#trace use");
  const plane = flight.querySelector(".plane");
  const length = route.getTotalLength();
  let frame;

  function restoreArtwork() {
    plane.style.removeProperty("transform");
    trace.removeAttribute("stroke-dasharray");
  }

  function fly(start) {
    flight.classList.remove("waiting");
    function advance(now) {
      const time = (now - start) / 2000;
      if (time >= 1) {
        restoreArtwork();
        flight.classList.add("arrived");
        return;
      }

      // Cruise through the loop, then ease to a stop over the final quarter.
      const progress = time < 0.75 ? time / 0.875 : 1 - (1 - time) ** 2 / 0.4375;
      const distance = length * progress;
      const point = route.getPointAtLength(distance);
      const ahead = route.getPointAtLength(distance + 24);
      const angle = Math.atan2(ahead.y - point.y, ahead.x - point.x);
      // Turn the wings edge-on at the top of the loop.
      const fromLoop = (progress - 0.58) / 0.15;
      const bank = Math.exp(-fromLoop * fromLoop);
      const size = 0.53 + 0.47 * progress ** 5 - 0.23 * bank;

      // The mask exposes the dashes up to the tail of the plane.
      trace.setAttribute("stroke-dasharray", `${distance} ${length}`);
      plane.style.transform = `translate(${point.x}px, ${point.y}px) rotate(${angle}rad) scale(${size}, ${size * (1 - bank * 0.45)})`;
      frame = requestAnimationFrame(advance);
    }
    advance(start);
  }

  const observer = new IntersectionObserver((entries) => {
    const entry = entries.at(-1);
    if (!entry.isIntersecting) {
      cancelAnimationFrame(frame);
      flight.classList.remove("arrived");
      flight.classList.add("waiting");
    } else if (entry.intersectionRatio >= 0.4 && flight.classList.contains("waiting")) {
      frame = requestAnimationFrame(fly);
    }
  }, { threshold: [0, 0.4] });

  function updateFlight() {
    cancelAnimationFrame(frame);
    observer.disconnect();
    restoreArtwork();
    flight.classList.remove("arrived");
    flight.classList.toggle("waiting", !reducedMotion.matches);
    if (!reducedMotion.matches) observer.observe(flight);
  }

  reducedMotion.addEventListener("change", updateFlight);
  updateFlight();
}

const flight = document.querySelector(".flight");
if (flight && "IntersectionObserver" in window) setupFlight(flight);
