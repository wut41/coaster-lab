// ---- [1110] COASTER SANDBOX 10.11 ------------------------------------------------------------------------
// One self-contained block (inserted right before the final "requestAnimationFrame(animate);" line, after 10.7 POV).
// Older systems are wrapped (call the original, then add), never rewritten. New data lives in coasterlab.v1110.*.
//  1. Light riders: phones, Low quality and weaker computers get the lighter sculpted riders (about a third of the
//     triangles, arms still wave) without rider shadows. Before, makeRider() always asked for the full 36k-triangle rider.
if(window.__coasterDebug)window.__coasterDebug.v1110={scene:()=>scene,renderer:()=>renderer,camera:()=>camera,lr:()=>({...LR1110,light:lightRiders1110()})};
