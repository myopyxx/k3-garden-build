function camTo(view, sheet){ if (view) camTo.view = view; if (sheet !== undefined) camTo.sheet = sheet; $("#world").dataset.cam = camTo.sheet || camTo.view || "v-home"; }

// Both layouts share the same live nodes, including smoke, window state and roof guests.
const gardenLayout = matchMedia("(min-width: 760px) and (orientation: landscape)");
function frameGarden(){
  const wide = gardenLayout.matches;
  app.classList.toggle("panoramic", wide);
  for (const ridge of document.querySelectorAll("#world .ridge")){
    const near = ridge.classList.contains("near");
    const span = wide ? "-740 0 1920 " : "0 0 440 ";
    ridge.setAttribute("viewBox", span + (near ? 130 : 200));
    ridge.setAttribute("preserveAspectRatio", wide ? "xMidYMax slice" : near ? "xMidYMax meet" : "none");
  }
}
gardenLayout.addEventListener("change", frameGarden);
frameGarden();
