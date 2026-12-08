import LightningBreath from "./LightningBreath";

/** Enhanced Lightning Breath (Obojima: Tales from the Tall Grass): DC 16 and 3d10 Lightning. */
export default class EnhancedLightningBreath extends LightningBreath {

  static override POTION = { name: "Enhanced Lightning Breath", dc: "16", number: 3 };

}
