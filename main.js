// Hamburger menu toggle
const menuIcon = document.getElementById("menu-icon");
const navBar = document.querySelector(".nav-bar");

menuIcon.addEventListener("click", () => {
  navBar.classList.toggle("active");
});

// Close menu when a link is clicked
document.querySelectorAll(".nav-bar a, .nav-contact-btn").forEach(link => {
  link.addEventListener("click", () => {
    navBar.classList.remove("active");
  });
});

// Close menu when clicking outside of it
document.addEventListener("click", (e) => {
  if (!navBar.contains(e.target) && !menuIcon.contains(e.target) && navBar.classList.contains("active")) {
    navBar.classList.remove("active");
  }
});

// Smooth scrolling for project cards
const container = document.querySelector('.projects');
const cards = document.querySelectorAll('.project');

cards.forEach(card => {
  // Click: center and mark selected
  card.addEventListener('click', () => {
    clearSelected(cards);
    card.classList.add('selected');
    card.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    card.focus({ preventScroll: true });
  });

  // Keyboard: Enter or Space should behave like click
  card.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      card.click();
    }
  });
});

function clearSelected(list) {
  list.forEach(c => c.classList.remove('selected'));
}

 // Shadow effect for scrollable projects section
const leftShadow = document.querySelector('.shadow-left');
const rightShadow = document.querySelector('.shadow-right');

function updateShadows() {
    const maxScroll = container.scrollWidth - container.clientWidth;

    leftShadow.style.opacity = container.scrollLeft > 0 ? 1 : 0;
    rightShadow.style.opacity = container.scrollLeft < maxScroll ? 1 : 0;
}

container.addEventListener('scroll', updateShadows);
updateShadows();

// Collapsible sections for journey timeline
const collapsibles = document.querySelectorAll('.collapsible');

collapsibles.forEach(button => {
  button.addEventListener('click', function () {
    this.classList.toggle('active');
    const content = this.nextElementSibling;
    content.classList.toggle('is-open');
  });
});


// Parallax effect for skill icons
const icons = document.querySelectorAll('.skill-icon');

document.addEventListener('mousemove', (e) => {
  const x = (e.clientX / window.innerWidth - 0.5) * 4;  // range: -2px to +2px
  const y = (e.clientY / window.innerHeight - 0.5) * 4;

  icons.forEach((icon, index) => {
    const depth = (index % 3 + 1) * 0.4; // gives each icon a slightly different movement
    icon.style.transform = `translate(${x * depth}px, ${y * depth}px)`;
  });
});

//Message me modal
// Open modal
document.getElementById("contact-btn").addEventListener("click", () => {
  document.getElementById("contact-modal").style.display = "flex";
});

// Close modal
document.getElementById("close-modal").addEventListener("click", () => {
  document.getElementById("contact-modal").style.display = "none";
});

// Close modal when clicking outside of modal-content
document.getElementById("contact-modal").addEventListener("click", (e) => {
  const modal = document.getElementById("contact-modal");
  const modalContent = document.querySelector(".modal-content");
  if (e.target === modal) {
    modal.style.display = "none";
  }
});

// Anti-spam check
document.getElementById("spam-check").addEventListener("input", function () {
  const btn = document.getElementById("copy-email");
  if (this.value.trim() === "5") {
  btn.disabled = false;
  btn.classList.add("enabled");

  // reveal email
  document.getElementById("email-hidden").textContent = "garanj@proton.me";
} else {
  btn.disabled = true;
  btn.classList.remove("enabled");

  // hide email again
  document.getElementById("email-hidden").textContent = "[hidden]";
}

});

// Copy email
document.getElementById("copy-email").addEventListener("click", () => {
  navigator.clipboard.writeText("garanj@proton.me");
  alert("Email copied!");
});

document.querySelectorAll('a[href^="http"]').forEach(link => {
  link.setAttribute('target', '_blank');
  link.setAttribute('rel', 'noopener noreferrer');
});

// "Kick it up a notch" popup: shows once per visit, after a short look around
const boost = document.getElementById("boost-modal");

function seenBoost() {
  try { return sessionStorage.getItem("boostSeen") === "yes"; } catch { return false; }
}

function closeBoost() {
  boost.style.display = "none";
}

if (!seenBoost()) {
  setTimeout(() => {
    // Don't interrupt someone who is using the contact form
    if (document.getElementById("contact-modal").style.display === "flex") return;
    boost.style.display = "flex";
    try { sessionStorage.setItem("boostSeen", "yes"); } catch {}
    window.gtag?.("event", "boost_shown");
  }, 6000);
}

document.getElementById("boost-no").addEventListener("click", closeBoost);
document.getElementById("boost-yes").addEventListener("click", () => window.gtag?.("event", "boost_accepted"));
boost.addEventListener("click", (e) => { if (e.target === boost) closeBoost(); });
document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeBoost(); });

// Lift the mode toggle above the footer so it never covers the social links
const modeToggle = document.querySelector(".mode-toggle");
const siteFooter = document.querySelector("footer");

function placeToggle() {
  const overlap = window.innerHeight - siteFooter.getBoundingClientRect().top;
  modeToggle.style.bottom = `${Math.max(0, overlap) + 12}px`;
}

window.addEventListener("scroll", placeToggle, { passive: true });
window.addEventListener("resize", placeToggle);
window.addEventListener("load", placeToggle);
// Sections can open and close, which moves the footer
new ResizeObserver(placeToggle).observe(document.body);
