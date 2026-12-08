import BottledBomb from "./BottledBomb";

/** Epic Bottled Bomb (Obojima: Tales from the Tall Grass): DC 19, 20d6 Force in a 30-foot radius. */
export default class EpicBottledBomb extends BottledBomb {

  static override BOMB = { dc: "19", number: 20, denomination: 6, radius: "30" };

}
