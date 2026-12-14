// Map extensions register through the HUD without changing the global layout.
export const features = [{
  id:"map:district-art-credits",
  init({state,hud}){
    if(state.realismAssets!==true || state.districtAssets===false || !globalThis.document) return;
    const action=hud.registerHudAction({id:"district-art-credits",label:"ART CREDITS",onClick(){
      const content=document.createElement("div");
      const credit=document.createElement("p");
      const work=document.createElement("a");
      work.href="https://vinish.dev/free-3d-models/usa-cities/miami-beach-deco-drive";
      work.textContent="Miami Beach Deco Drive";
      work.target="_blank";work.rel="noopener noreferrer";
      const license=document.createElement("a");
      license.href="https://creativecommons.org/licenses/by/4.0/";
      license.textContent="CC BY 4.0";
      license.target="_blank";license.rel="noopener noreferrer";
      credit.append(work," by vinish.dev · ",license,
        ". Adapted for VICE GRID VI: repositioned, rescaled and optimized for rendering.");
      content.append(credit);
      const more=document.createElement("p");
      more.textContent="Additional CC0 scenery, shops, vehicles, and cameos: Tevy, Innerscene, WillItBlender catalog creators, and Mint.";
      content.append(more);
      hud.openPluginModal("Ocean Drive Art Credits",content);
    }});
    return {dispose(){action?.remove?.();}};
  }
}];
