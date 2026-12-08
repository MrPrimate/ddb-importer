import BottledBomb from "./BottledBomb";

/** Enhanced Bottled Bomb (Obojima: Tales from the Tall Grass): DC 16, 3d8 Force in a 5-foot radius. */
export default class EnhancedBottledBomb extends BottledBomb {

  static override BOMB = { dc: "16", number: 3, denomination: 8, radius: "5" };

}
