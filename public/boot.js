// Runs before the page paints: lets the CSS know JavaScript is on, so
// scroll-in effects can start hidden without hiding anything for no-JS visitors.
document.documentElement.classList.add("js");
